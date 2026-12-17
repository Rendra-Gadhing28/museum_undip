import type * as THREE from 'three'
import type { GraphicsQualityMode } from '../graphics'
import type { Zone1RoomId } from '../Zone1/subRooms'
import { gpuResourceRegistry } from './GPUResourceRegistry'
import { assetCache } from '../Zone1/cache'
import { isDebugHudEnabled } from './sentryMonitor'

export type SceneLifecycleState =
  | 'UNLOADED'
  | 'LOADING'
  | 'READY'
  | 'ACTIVE'
  | 'RESIDENT'
  | 'EVICTING'
  | 'ERROR'

export type MuseumRoomSceneId = 'main-atrium' | Zone1RoomId | 'zone2-hub' | 'zone3-theater'

export interface ScenePolicyConfig {
  /** Higher priority scenes (e.g. Main Atrium) are retained longer than exhibition rooms */
  priority: number
  /** Whether this scene should be preferred for retention on Medium/High */
  highReusePriority: boolean
}

export interface ResidencyBudgetPolicy {
  quality: GraphicsQualityMode
  maxResidentScenes: number
  /** Thresholds based on THREE.WebGLInfo.memory counters (not exact VRAM bytes) */
  maxGeometries: number
  maxTextures: number
  gracePeriodMs: number
}

export const RESIDENCY_POLICIES: Record<GraphicsQualityMode, ResidencyBudgetPolicy> = {
  high: {
    quality: 'high',
    maxResidentScenes: 3,
    maxGeometries: 900,
    maxTextures: 220,
    gracePeriodMs: 60_000,
  },
  medium: {
    quality: 'medium',
    maxResidentScenes: 2,
    maxGeometries: 650,
    maxTextures: 160,
    gracePeriodMs: 25_000,
  },
  low: {
    quality: 'low',
    maxResidentScenes: 1,
    maxGeometries: 450,
    maxTextures: 110,
    gracePeriodMs: 5_000,
  },
}

export interface SceneEntry {
  id: MuseumRoomSceneId
  state: SceneLifecycleState
  priority: number
  highReusePriority: boolean
  mountCount: number
  lastActiveAt: number
  residentSince: number | null
  error: string | null
}

export interface ResidencySnapshot {
  activeSceneId: MuseumRoomSceneId
  quality: GraphicsQualityMode
  policy: ResidencyBudgetPolicy
  scenes: Record<MuseumRoomSceneId, SceneEntry>
  evictionCount: number
  rendererMemory: { geometries: number; textures: number } | null
}

const DEFAULT_SCENE_CONFIGS: Record<MuseumRoomSceneId, ScenePolicyConfig> = {
  'main-atrium': { priority: 100, highReusePriority: true },
  'yayasan-pendiri': { priority: 10, highReusePriority: false },
  'penegerian-soekarno': { priority: 10, highReusePriority: false },
  'rektorat-pimpinan': { priority: 10, highReusePriority: false },
  'pembangunan-kampus': { priority: 10, highReusePriority: false },
  'muladi-dome': { priority: 10, highReusePriority: false },
  'zone2-hub': { priority: 60, highReusePriority: true },
  'zone3-theater': { priority: 60, highReusePriority: true },
}

type ResidencyListener = (snapshot: ResidencySnapshot) => void

/**
 * SceneResidencyManager
 * Centralized state machine & LRU residency/eviction controller for Zone 1–3 scenes
 * (Main Atrium, Room 01–05, Zone 2 Hub, Zone 3 Theater).
 */
class SceneResidencyManagerClass {
  private activeSceneId: MuseumRoomSceneId = 'main-atrium'
  private quality: GraphicsQualityMode = 'high'
  private evictionCount = 0
  private glRef: THREE.WebGLRenderer | null = null
  private listeners = new Set<ResidencyListener>()

  private scenes: Record<MuseumRoomSceneId, SceneEntry>
  /** Resource ownership tracking: resourceKey -> set of sceneIds holding a reference */
  private resourceOwners = new Map<string, Set<MuseumRoomSceneId>>()
  private sharedResources = new Set<string>()
  private sceneRoots = new Map<MuseumRoomSceneId, THREE.Object3D>()

  constructor() {
    const now = Date.now()
    this.scenes = {
      'main-atrium': {
        id: 'main-atrium',
        state: 'ACTIVE',
        ...DEFAULT_SCENE_CONFIGS['main-atrium'],
        mountCount: 0,
        lastActiveAt: now,
        residentSince: null,
        error: null,
      },
      'yayasan-pendiri': this.createInitialEntry('yayasan-pendiri'),
      'penegerian-soekarno': this.createInitialEntry('penegerian-soekarno'),
      'rektorat-pimpinan': this.createInitialEntry('rektorat-pimpinan'),
      'pembangunan-kampus': this.createInitialEntry('pembangunan-kampus'),
      'muladi-dome': this.createInitialEntry('muladi-dome'),
      'zone2-hub': this.createInitialEntry('zone2-hub'),
      'zone3-theater': this.createInitialEntry('zone3-theater'),
    }
  }

  private createInitialEntry(id: MuseumRoomSceneId): SceneEntry {
    return {
      id,
      state: 'UNLOADED',
      ...DEFAULT_SCENE_CONFIGS[id],
      mountCount: 0,
      lastActiveAt: 0,
      residentSince: null,
      error: null,
    }
  }

  public setRenderer(gl: THREE.WebGLRenderer | null) {
    this.glRef = gl
  }

  public setQuality(quality: GraphicsQualityMode) {
    if (this.quality === quality) return
    this.quality = quality
    this.enforceBudget()
    this.emit()
  }

  public getPolicy(): ResidencyBudgetPolicy {
    return RESIDENCY_POLICIES[this.quality]
  }

  public registerSceneMount(id: MuseumRoomSceneId) {
    const entry = this.scenes[id]
    if (!entry) return
    entry.mountCount += 1
    if (entry.state === 'UNLOADED' || entry.state === 'LOADING') {
      entry.state = id === this.activeSceneId ? 'ACTIVE' : 'RESIDENT'
    }
    this.emit()
  }

  public markSceneReady(id: MuseumRoomSceneId) {
    const entry = this.scenes[id]
    if (!entry) return
    if (entry.state === 'LOADING' || entry.state === 'UNLOADED') {
      entry.state = id === this.activeSceneId ? 'ACTIVE' : 'READY'
      this.emit()
    }
  }

  public markSceneError(id: MuseumRoomSceneId, error: string) {
    const entry = this.scenes[id]
    if (!entry) return
    entry.state = 'ERROR'
    entry.error = error
    this.emit()
  }

  /**
   * Transitions to target scene, keeping previous scene RESIDENT when budget permits.
   */
  public activateScene(nextId: MuseumRoomSceneId) {
    const now = Date.now()
    const prevId = this.activeSceneId

    if (prevId !== nextId) {
      const prev = this.scenes[prevId]
      if (prev && prev.state === 'ACTIVE') {
        prev.state = 'RESIDENT'
        prev.residentSince = now
        prev.lastActiveAt = now
      }
    }

    const next = this.scenes[nextId]
    if (next) {
      if (next.state === 'UNLOADED') {
        next.state = 'LOADING'
      }
      next.state = 'ACTIVE'
      next.lastActiveAt = now
      next.residentSince = null
      next.error = null
    }

    this.activeSceneId = nextId
    this.enforceBudget()
    gpuResourceRegistry.recordTransitionSnapshot(this.glRef, nextId)
    this.emit()
  }

  public handleContextRestored() {
    // Keep active scene active; mark inactive resident scenes as READY so they re-upload cleanly if needed
    for (const entry of Object.values(this.scenes)) {
      if (entry.id !== this.activeSceneId && entry.state === 'RESIDENT') {
        entry.state = 'READY'
      }
    }
    gpuResourceRegistry.recordTransitionSnapshot(this.glRef, this.activeSceneId)
    this.emit()
  }

  /**
   * Evicts least-recently-used eligible RESIDENT scenes when resident count or
   * WebGLRenderer memory counters exceed the active quality policy.
   */
  public enforceBudget() {
    const policy = this.getPolicy()
    const now = Date.now()

    const getMountedScenes = () =>
      Object.values(this.scenes).filter(
        (s) => s.state === 'ACTIVE' || s.state === 'RESIDENT' || s.state === 'READY',
      )

    const isOverMemoryBudget = () => {
      if (!this.glRef) return false
      const { geometries, textures } = this.glRef.info.memory
      return geometries > policy.maxGeometries || textures > policy.maxTextures
    }

    // 1. Evict expired RESIDENT scenes past grace period (except active scene)
    for (const entry of Object.values(this.scenes)) {
      if (
        entry.id !== this.activeSceneId &&
        entry.state === 'RESIDENT' &&
        entry.residentSince !== null &&
        now - entry.residentSince >= policy.gracePeriodMs
      ) {
        // Keep Main Atrium resident in High/Medium unless over memory budget
        if (entry.highReusePriority && this.quality !== 'low' && !isOverMemoryBudget()) {
          continue
        }
        this.evictScene(entry.id)
      }
    }

    // 2. Evict LRU eligible RESIDENT scenes while over scene count or memory budget
    while (getMountedScenes().length > policy.maxResidentScenes || isOverMemoryBudget()) {
      const candidates = Object.values(this.scenes)
        .filter((s) => s.id !== this.activeSceneId && (s.state === 'RESIDENT' || s.state === 'READY'))
        .sort((a, b) => {
          if (a.priority !== b.priority) return a.priority - b.priority
          return a.lastActiveAt - b.lastActiveAt
        })

      if (candidates.length === 0) break
      this.evictScene(candidates[0].id)
    }
  }

  public registerSceneRoot(id: MuseumRoomSceneId, root: THREE.Object3D | null) {
    if (root) {
      this.sceneRoots.set(id, root)
    } else {
      this.sceneRoots.delete(id)
    }
  }

  private disposeUncachedSceneTree(root: THREE.Object3D) {
    const disposedGeoms = new Set<THREE.BufferGeometry>()
    const disposedMats = new Set<THREE.Material>()
    root.traverse((obj) => {
      const troikaLike = obj as THREE.Object3D & { textRenderInfo?: unknown; dispose?: () => void }
      if (troikaLike.textRenderInfo && typeof troikaLike.dispose === 'function') {
        try {
          troikaLike.dispose()
        } catch {
          // Ignore troika dispose error
        }
      }
      const mesh = obj as THREE.Mesh
      if (mesh.geometry && !assetCache.hasGeometryInstance(mesh.geometry) && !disposedGeoms.has(mesh.geometry)) {
        disposedGeoms.add(mesh.geometry)
        mesh.geometry.dispose()
      }
      const matProp = mesh.material
      const mats = Array.isArray(matProp) ? matProp : matProp ? [matProp] : []
      for (const m of mats) {
        if (!assetCache.hasMaterialInstance(m) && !disposedMats.has(m)) {
          disposedMats.add(m)
          m.dispose()
        }
      }
    })
  }

  private evictScene(id: MuseumRoomSceneId) {
    const entry = this.scenes[id]
    if (!entry || id === this.activeSceneId) return
    if (entry.state === 'UNLOADED' || entry.state === 'EVICTING') return

    entry.state = 'EVICTING'
    const releasable = this.releaseSceneResources(id)
    for (const key of releasable) {
      gpuResourceRegistry.safeDisposeResource(key)
    }
    gpuResourceRegistry.releaseScene(id)
    assetCache.releaseSceneAssets(id)
    const root = this.sceneRoots.get(id)
    if (root) {
      this.disposeUncachedSceneTree(root)
      this.sceneRoots.delete(id)
    }
    entry.state = 'UNLOADED'
    entry.residentSince = null
    this.evictionCount += 1
    this.emit()
  }

  public acquireResource(sceneId: MuseumRoomSceneId, resourceKey: string, isShared: boolean) {
    if (isShared) {
      this.sharedResources.add(resourceKey)
    }
    let owners = this.resourceOwners.get(resourceKey)
    if (!owners) {
      owners = new Set()
      this.resourceOwners.set(resourceKey, owners)
    }
    owners.add(sceneId)
  }

  /**
   * Releases scene ownership of resources. Returns only scene-owned keys
   * that have zero remaining owners (never disposes shared resources still referenced).
   */
  public releaseSceneResources(sceneId: MuseumRoomSceneId): string[] {
    const releasable: string[] = []
    for (const [key, owners] of this.resourceOwners.entries()) {
      if (owners.has(sceneId)) {
        owners.delete(sceneId)
        if (owners.size === 0) {
          this.resourceOwners.delete(key)
          if (!this.sharedResources.has(key)) {
            releasable.push(key)
          }
        }
      }
    }
    return releasable
  }

  public isSceneMounted(id: MuseumRoomSceneId): boolean {
    const st = this.scenes[id]?.state
    return st === 'ACTIVE' || st === 'RESIDENT' || st === 'READY' || st === 'LOADING'
  }

  public isSceneActive(id: MuseumRoomSceneId): boolean {
    return this.activeSceneId === id && this.scenes[id]?.state === 'ACTIVE'
  }

  public getSnapshot(): ResidencySnapshot {
    const scenesCopy = {} as Record<MuseumRoomSceneId, SceneEntry>
    for (const key of Object.keys(this.scenes) as MuseumRoomSceneId[]) {
      scenesCopy[key] = { ...this.scenes[key] }
    }
    return {
      activeSceneId: this.activeSceneId,
      quality: this.quality,
      policy: this.getPolicy(),
      scenes: scenesCopy,
      evictionCount: this.evictionCount,
      rendererMemory: this.glRef
        ? {
            geometries: this.glRef.info.memory.geometries,
            textures: this.glRef.info.memory.textures,
          }
        : null,
    }
  }

  public subscribe(listener: ResidencyListener): () => void {
    this.listeners.add(listener)
    listener(this.getSnapshot())
    return () => this.listeners.delete(listener)
  }

  private emit() {
    const snap = this.getSnapshot()
    if (typeof window !== 'undefined' && isDebugHudEnabled()) {
      ;(window as unknown as Record<string, unknown>).__MUSEUM_RESIDENCY__ = snap
    }
    this.listeners.forEach((l) => l(snap))
  }
}

export const sceneResidencyManager = new SceneResidencyManagerClass()
