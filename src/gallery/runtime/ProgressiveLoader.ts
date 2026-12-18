import type * as THREE from 'three'
import { assetCache } from '../Zone1/cache'
import { getRoom01NeutralMaterials } from '../Zone1/room01/room01Materials'
import { QUALITY, type GraphicsQualityMode } from '../graphics'
import { sceneResidencyManager, type MuseumRoomSceneId } from './SceneResidencyManager'
import { PILOT_ASSET_CATALOG } from './AssetCatalog'
import { isDebugHudEnabled } from './sentryMonitor'

export type ParseState = 'idle' | 'parsing' | 'parsed' | 'error'

export interface RoomLoadProgress {
  sceneId: MuseumRoomSceneId
  networkProgress: number
  parseState: ParseState
  essentialReady: boolean
  optionalReady: boolean
  shaderReady: boolean
  activeReady: boolean
  isPrefetching: boolean
  error: string | null
  retryCount: number
  metrics: {
    essentialMs: number | null
    optionalMs: number | null
    shaderPrepMs: number | null
    cancelledCount: number
  }
}

interface AssetSpec {
  url: string
  isColor: boolean
  repeat?: [number, number]
  priority: 1 | 2 | 3 | 4
}

const ROOM01_ESSENTIAL_ASSETS: AssetSpec[] = [
  { url: '/textures/pbr/subroom-slate-floor/color.webp', isColor: true, repeat: [5, 7], priority: 1 },
  { url: '/textures/pbr/subroom-slate-floor/normal.webp', isColor: false, repeat: [5, 7], priority: 1 },
  { url: '/textures/pbr/subroom-slate-floor/roughness.webp', isColor: false, repeat: [5, 7], priority: 1 },
  { url: '/textures/pbr/subroom-slate-floor/ao.webp', isColor: false, repeat: [5, 7], priority: 1 },
  { url: '/textures/pbr/subroom-concrete-charcoal/color.webp', isColor: true, repeat: [7, 2], priority: 1 },
  { url: '/textures/pbr/subroom-concrete-charcoal/normal.webp', isColor: false, repeat: [7, 2], priority: 1 },
  { url: '/textures/pbr/subroom-concrete-charcoal/roughness.webp', isColor: false, repeat: [7, 2], priority: 1 },
  { url: '/textures/pbr/subroom-marble-black/color.webp', isColor: true, repeat: [2, 6], priority: 1 },
  { url: '/textures/pbr/subroom-marble-black/normal.webp', isColor: false, repeat: [2, 6], priority: 1 },
  { url: '/textures/pbr/subroom-marble-black/roughness.webp', isColor: false, repeat: [2, 6], priority: 1 },
]

const ROOM01_OPTIONAL_ASSETS: AssetSpec[] = [
  { url: '/textures/pbr/subroom-brass-antique/color.webp', isColor: true, repeat: [2, 2], priority: 2 },
  { url: '/textures/pbr/subroom-brass-antique/normal.webp', isColor: false, repeat: [2, 2], priority: 2 },
  { url: '/textures/pbr/subroom-brass-antique/roughness.webp', isColor: false, repeat: [2, 2], priority: 2 },
  { url: '/textures/pbr/subroom-brass-antique/metalness.webp', isColor: false, repeat: [2, 2], priority: 2 },
  { url: PILOT_ASSET_CATALOG['emblem-undip'].url, isColor: true, priority: 2 },
  { url: PILOT_ASSET_CATALOG['archive-akta-notaris-1'].url, isColor: true, priority: 3 },
  { url: PILOT_ASSET_CATALOG['archive-sk-mendikbud-1'].url, isColor: true, priority: 3 },
  { url: PILOT_ASSET_CATALOG['archive-pp7-1961-1'].url, isColor: true, priority: 3 },
]

type ProgressListener = (state: Record<MuseumRoomSceneId, RoomLoadProgress>) => void

class ProgressiveLoaderClass {
  private states: Record<MuseumRoomSceneId, RoomLoadProgress>
  private listeners = new Set<ProgressListener>()
  private activePrefetches = new Map<MuseumRoomSceneId, Promise<void>>()
  private cancelledTokens = new Set<MuseumRoomSceneId>()
  private shaderPrepared = new Set<MuseumRoomSceneId>()

  constructor() {
    this.states = {
      'main-atrium': this.createInitial('main-atrium', true),
      'yayasan-pendiri': this.createInitial('yayasan-pendiri', false),
      'penegerian-soekarno': this.createInitial('penegerian-soekarno', false),
      'rektorat-pimpinan': this.createInitial('rektorat-pimpinan', false),
      'pembangunan-kampus': this.createInitial('pembangunan-kampus', false),
      'muladi-dome': this.createInitial('muladi-dome', false),
      'zone2-hub': this.createInitial('zone2-hub', true),
      'zone3-theater': this.createInitial('zone3-theater', true),
    }
  }

  private createInitial(sceneId: MuseumRoomSceneId, ready: boolean): RoomLoadProgress {
    return {
      sceneId,
      networkProgress: ready ? 100 : 0,
      parseState: ready ? 'parsed' : 'idle',
      essentialReady: ready,
      optionalReady: ready,
      shaderReady: ready,
      activeReady: ready,
      isPrefetching: false,
      error: null,
      retryCount: 0,
      metrics: {
        essentialMs: null,
        optionalMs: null,
        shaderPrepMs: null,
        cancelledCount: 0,
      },
    }
  }

  public setQualityConcurrency(quality: GraphicsQualityMode) {
    const limit = quality === 'high' ? 4 : quality === 'medium' ? 3 : 2
    assetCache.setMaxConcurrentLoads(limit)
  }

  public getProgress(sceneId: MuseumRoomSceneId): RoomLoadProgress {
    return { ...this.states[sceneId], metrics: { ...this.states[sceneId].metrics } }
  }

  public subscribe(listener: ProgressListener): () => void {
    this.listeners.add(listener)
    listener(this.getAll())
    return () => this.listeners.delete(listener)
  }

  private getAll(): Record<MuseumRoomSceneId, RoomLoadProgress> {
    const copy = {} as Record<MuseumRoomSceneId, RoomLoadProgress>
    for (const k of Object.keys(this.states) as MuseumRoomSceneId[]) {
      copy[k] = this.getProgress(k)
    }
    return copy
  }

  private emit() {
    const snap = this.getAll()
    if (typeof window !== 'undefined' && isDebugHudEnabled()) {
      ;(window as unknown as Record<string, unknown>).__MUSEUM_LOADING__ = snap
    }
    this.listeners.forEach((l) => l(snap))
  }

  /**
   * Starts tiered progressive prefetch for Room 01 ('yayasan-pendiri').
   * Deduplicates concurrent calls and respects cancellation if visitor turns away.
   */
  public prefetchRoom(sceneId: MuseumRoomSceneId): Promise<void> {
    if (sceneId !== 'yayasan-pendiri') {
      const st = this.states[sceneId]
      if (st && !st.essentialReady) {
        st.essentialReady = true
        st.optionalReady = true
        st.parseState = 'parsed'
        st.networkProgress = 100
        st.activeReady = st.shaderReady
        sceneResidencyManager.markSceneReady(sceneId)
        this.emit()
      }
      return Promise.resolve()
    }

    const st = this.states[sceneId]
    this.cancelledTokens.delete(sceneId)

    if (st.essentialReady && st.optionalReady) {
      return Promise.resolve()
    }

    const existing = this.activePrefetches.get(sceneId)
    if (existing) return existing

    const task = this.runRoom01Prefetch(sceneId).finally(() => {
      this.activePrefetches.delete(sceneId)
    })
    this.activePrefetches.set(sceneId, task)
    return task
  }

  private async runRoom01Prefetch(sceneId: MuseumRoomSceneId): Promise<void> {
    const st = this.states[sceneId]
    st.isPrefetching = true
    st.error = null
    st.parseState = 'parsing'
    this.emit()

    const tag = `${sceneId}-prefetch`
    const essentialStart = performance.now()

    try {
      // Priority 1: Material instances + Essential structural PBR textures
      getRoom01NeutralMaterials()

      const essentialList = QUALITY.current.physicalMaterials ? ROOM01_ESSENTIAL_ASSETS : []
      const optionalList = QUALITY.current.physicalMaterials
        ? ROOM01_OPTIONAL_ASSETS
        : ROOM01_OPTIONAL_ASSETS.filter((a) => !a.url.includes('/textures/pbr/'))
      const totalCount = Math.max(1, essentialList.length + optionalList.length)
      let completedCount = 0

      const trackAsset = async (spec: AssetSpec) => {
        if (this.cancelledTokens.has(sceneId)) return
        try {
          await assetCache.prefetchTexture(spec.url, spec.isColor, spec.repeat, spec.priority, tag)
        } catch {
          if (this.cancelledTokens.has(sceneId)) return
        }
        if (this.cancelledTokens.has(sceneId)) return
        completedCount += 1
        st.networkProgress = Math.min(100, Math.round((completedCount / totalCount) * 100))
        this.emit()
      }

      if (essentialList.length > 0) {
        await Promise.allSettled(essentialList.map(trackAsset))
      } else {
        st.networkProgress = Math.round((1 / totalCount) * 100)
      }

      if (this.cancelledTokens.has(sceneId)) {
        st.isPrefetching = false
        st.parseState = st.essentialReady ? 'parsed' : 'idle'
        this.emit()
        return
      }

      st.essentialReady = true
      st.parseState = 'parsed'
      st.metrics.essentialMs = Math.round(performance.now() - essentialStart)
      st.activeReady = st.essentialReady && st.shaderReady
      sceneResidencyManager.markSceneReady(sceneId)
      this.emit()

      // Priority 2-4: Optional exhibition & archive assets (non-blocking background stream)
      const optionalStart = performance.now()
      void Promise.allSettled(optionalList.map(trackAsset)).then(() => {
        if (!this.cancelledTokens.has(sceneId)) {
          st.optionalReady = true
          st.networkProgress = 100
          st.metrics.optionalMs = Math.round(performance.now() - optionalStart)
        }
        st.isPrefetching = false
        this.emit()
      })
    } catch (err) {
      if (this.cancelledTokens.has(sceneId)) {
        st.isPrefetching = false
        this.emit()
        return
      }
      const msg = err instanceof Error ? err.message : 'Gagal memuat aset ruangan'
      st.isPrefetching = false
      st.parseState = 'error'
      st.error = msg
      // Only mark ERROR if this scene is not currently resident/active, preserving active room
      if (!sceneResidencyManager.isSceneActive(sceneId)) {
        sceneResidencyManager.markSceneError(sceneId, msg)
      }
      this.emit()
    }
  }

  /**
   * Safely cancels queued prefetch work when visitor walks away from portal.
   * Does not abort shared in-flight requests needed by other scenes.
   */
  public cancelPrefetch(sceneId: MuseumRoomSceneId) {
    if (sceneResidencyManager.isSceneActive(sceneId)) return
    this.cancelledTokens.add(sceneId)
    this.activePrefetches.delete(sceneId)
    const removed = assetCache.cancelQueuedByTag(`${sceneId}-prefetch`)
    const st = this.states[sceneId]
    if (st) {
      st.isPrefetching = false
      st.metrics.cancelledCount += removed
      if (!st.essentialReady && st.parseState === 'parsing') {
        st.parseState = 'idle'
      }
      this.emit()
    }
  }

  /**
   * Evaluates renderer.compileAsync(scene, camera) once materials & lighting are mounted.
   */
  public async prepareShaders(
    sceneId: MuseumRoomSceneId,
    gl: THREE.WebGLRenderer,
    scene: THREE.Object3D,
    camera: THREE.Camera,
  ): Promise<void> {
    const st = this.states[sceneId]
    if (!st) return
    if (this.shaderPrepared.has(sceneId)) {
      st.shaderReady = true
      st.activeReady = st.essentialReady
      this.emit()
      return
    }

    const start = performance.now()
    const rendererAny = gl as THREE.WebGLRenderer & {
      compileAsync?: (s: THREE.Object3D, c: THREE.Camera) => Promise<unknown>
    }

    try {
      if (typeof rendererAny.compileAsync === 'function') {
        await Promise.race([
          rendererAny.compileAsync(scene, camera),
          new Promise((resolve) => window.setTimeout(resolve, 2500)),
        ])
      }
    } catch {
      // Fallback: WebGL compiles lazily on first draw
    } finally {
      this.shaderPrepared.add(sceneId)
      st.shaderReady = true
      st.metrics.shaderPrepMs = Math.round(performance.now() - start)
      st.activeReady = st.essentialReady && st.shaderReady
      this.emit()
    }
  }

  public retryScene(sceneId: MuseumRoomSceneId): Promise<void> {
    const st = this.states[sceneId]
    if (!st) return Promise.resolve()
    st.error = null
    st.parseState = 'idle'
    st.retryCount += 1
    this.cancelledTokens.delete(sceneId)
    this.emit()
    return this.prefetchRoom(sceneId)
  }
}

export const progressiveLoader = new ProgressiveLoaderClass()
