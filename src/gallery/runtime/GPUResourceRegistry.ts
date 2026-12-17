import * as THREE from 'three'
import type { MuseumRoomSceneId } from './SceneResidencyManager'
import { isDebugHudEnabled } from './sentryMonitor'

export type ResourceOwnershipCategory =
  | 'global-shared'
  | 'multi-room-shared'
  | 'main-atrium'
  | 'room-owned'
  | 'temporary'

export type GPUResourceType =
  | 'geometry'
  | 'material'
  | 'texture'
  | 'render-target'
  | 'gltf-scene'
  | 'shadow-map'

export interface DisposableResource {
  dispose?: () => void
}

export interface TrackedResourceEntry {
  key: string
  type: GPUResourceType
  category: ResourceOwnershipCategory
  owners: Set<MuseumRoomSceneId>
  resource: DisposableResource
  estimatedBytes: number
  createdAt: number
}

export interface TransitionCycleSnapshot {
  cycle: number
  activeScene: MuseumRoomSceneId
  geometries: number
  textures: number
  calls: number
  triangles: number
  estimatedTextureMemoryMB: number
  disposedCount: number
  timestamp: number
}

export interface GPUDiagnosticsSnapshot {
  trackedCount: number
  disposedCount: number
  renderTargetCreations: number
  estimatedTextureMemoryMB: number
  /** Clearly labeled: Three.js WebGLInfo counters + dimension-based estimates, not exact VRAM bytes */
  isEstimate: true
  leakSuspected: boolean
  leakReason: string | null
  warnings: string[]
  recentCycles: TransitionCycleSnapshot[]
}

export function estimateTextureBytes(tex: THREE.Texture): number {
  const img = tex.image as { width?: number; height?: number } | undefined
  const w = img?.width ?? 0
  const h = img?.height ?? 0
  if (w <= 0 || h <= 0) return 0
  const isCompressed = (tex as THREE.CompressedTexture).isCompressedTexture === true
  let bytesPerPixel = 4
  if (isCompressed) {
    bytesPerPixel = 1
  } else if (tex.type === THREE.FloatType) {
    bytesPerPixel = 16
  } else if (tex.type === THREE.HalfFloatType) {
    bytesPerPixel = 8
  } else if (tex.format === THREE.RedFormat || tex.format === THREE.AlphaFormat) {
    bytesPerPixel = 1
  }
  const mipFactor = tex.generateMipmaps ? 1.33 : 1.0
  return Math.round(w * h * bytesPerPixel * mipFactor)
}

const TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'alphaMap',
  'envMap',
] as const

export interface SceneVRAMBreakdown {
  texturesBytes: number
  renderTargetsBytes: number
  shadowMapsBytes: number
  geometriesBytes: number
  totalBytes: number
}

/**
 * Estimates total GPU VRAM usage (textures: dimension × format + mipmaps,
 * render targets/environments, geometries: vertex/index buffers, and active shadow maps)
 * for the current scene with separated category totals.
 */
export function estimateSceneVRAMBreakdown(scene: THREE.Scene, gl: THREE.WebGLRenderer): SceneVRAMBreakdown {
  const seenTex = new WeakSet<THREE.Texture>()
  const seenGeo = new WeakSet<THREE.BufferGeometry>()
  let texturesBytes = 0
  let renderTargetsBytes = 0
  let shadowMapsBytes = 0
  let geometriesBytes = 0

  const addTex = (tex: THREE.Texture | null | undefined, isRenderTarget = false) => {
    if (!tex || seenTex.has(tex)) return
    seenTex.add(tex)
    const bytes = estimateTextureBytes(tex)
    if (isRenderTarget || (tex as THREE.Texture & { isRenderTargetTexture?: boolean }).isRenderTargetTexture) {
      renderTargetsBytes += bytes
    } else {
      texturesBytes += bytes
    }
  }

  if (scene.environment) addTex(scene.environment, true)
  if (scene.background && (scene.background as THREE.Texture).isTexture) {
    addTex(scene.background as THREE.Texture)
  }

  scene.traverse((obj) => {
    if (!obj.visible) return
    const mesh = obj as THREE.Mesh
    if (mesh.geometry && !seenGeo.has(mesh.geometry)) {
      seenGeo.add(mesh.geometry)
      for (const attr of Object.values(mesh.geometry.attributes)) {
        if (attr && attr.array) geometriesBytes += attr.array.byteLength
      }
      if (mesh.geometry.index?.array) {
        geometriesBytes += mesh.geometry.index.array.byteLength
      }
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []
    for (const mat of mats) {
      const rec = mat as unknown as Record<string, THREE.Texture | null | undefined>
      for (const slot of TEXTURE_SLOTS) {
        addTex(rec[slot], slot === 'envMap')
      }
    }
    const light = obj as THREE.Light & { shadow?: THREE.LightShadow }
    if (gl.shadowMap.enabled && light.castShadow && light.shadow?.mapSize) {
      const sw = light.shadow.mapSize.width || 1024
      const sh = light.shadow.mapSize.height || 1024
      shadowMapsBytes += sw * sh * 4
    }
  })

  return {
    texturesBytes,
    renderTargetsBytes,
    shadowMapsBytes,
    geometriesBytes,
    totalBytes: texturesBytes + renderTargetsBytes + shadowMapsBytes + geometriesBytes,
  }
}

export function estimateSceneVRAMBytes(scene: THREE.Scene, gl: THREE.WebGLRenderer): number {
  return estimateSceneVRAMBreakdown(scene, gl).totalBytes
}

class GPUResourceRegistryClass {
  private entries = new Map<string, TrackedResourceEntry>()
  private disposedObjects = new WeakSet<object>()
  private disposedCount = 0
  private renderTargetCreations = 0
  private warnings: string[] = []
  private cycles: TransitionCycleSnapshot[] = []
  private cycleCounter = 0

  public acquire(
    key: string,
    resource: DisposableResource,
    options: {
      type: GPUResourceType
      category: ResourceOwnershipCategory
      owner: MuseumRoomSceneId
      estimatedBytes?: number
    },
  ) {
    if (options.type === 'render-target') {
      this.renderTargetCreations += 1
    }

    const existing = this.entries.get(key)
    if (existing) {
      existing.owners.add(options.owner)
      if (options.category === 'global-shared' || options.category === 'multi-room-shared') {
        existing.category = options.category
      }
      return
    }

    let bytes = options.estimatedBytes ?? 0
    if (bytes === 0 && options.type === 'texture' && (resource as THREE.Texture).isTexture) {
      bytes = estimateTextureBytes(resource as THREE.Texture)
    }

    this.entries.set(key, {
      key,
      type: options.type,
      category: options.category,
      owners: new Set([options.owner]),
      resource,
      estimatedBytes: bytes,
      createdAt: Date.now(),
    })
  }

  /**
   * Releases ownership for `sceneId`. Disposes only scene-owned / temporary resources
   * whose owner set becomes empty, never disposing global-shared or still-referenced assets.
   */
  public releaseScene(sceneId: MuseumRoomSceneId): number {
    let released = 0
    for (const [key, entry] of this.entries.entries()) {
      if (!entry.owners.has(sceneId)) continue
      entry.owners.delete(sceneId)

      if (entry.owners.size === 0 && entry.category !== 'global-shared') {
        this.safeDisposeEntry(entry)
        this.entries.delete(key)
        released += 1
      }
    }
    this.syncGlobal()
    return released
  }

  public releaseResource(key: string, owner: MuseumRoomSceneId): boolean {
    const entry = this.entries.get(key)
    if (!entry) return false
    entry.owners.delete(owner)
    if (entry.owners.size === 0 && entry.category !== 'global-shared') {
      this.safeDisposeEntry(entry)
      this.entries.delete(key)
      this.syncGlobal()
      return true
    }
    this.syncGlobal()
    return false
  }

  public safeDisposeResource(key: string): boolean {
    const entry = this.entries.get(key)
    if (!entry) return false
    if (entry.owners.size > 0) {
      this.pushWarning(`Blocked disposal of "${key}" while still referenced by ${entry.owners.size} scene(s).`)
      return false
    }
    this.safeDisposeEntry(entry)
    this.entries.delete(key)
    this.syncGlobal()
    return true
  }

  private safeDisposeEntry(entry: TrackedResourceEntry) {
    const res = entry.resource as object
    if (this.disposedObjects.has(res)) {
      this.pushWarning(`Prevented duplicate disposal of "${entry.key}".`)
      return
    }
    this.disposedObjects.add(res)

    if (entry.type === 'texture' && (entry.resource as THREE.Texture).isTexture) {
      const tex = entry.resource as THREE.Texture
      const img = tex.image as unknown
      if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
        try {
          img.close()
        } catch {
          // Ignore already-closed ImageBitmap
        }
      }
      tex.dispose()
    } else if (typeof entry.resource.dispose === 'function') {
      entry.resource.dispose()
    }
    this.disposedCount += 1
  }

  public recordTransitionSnapshot(gl: THREE.WebGLRenderer | null, activeScene: MuseumRoomSceneId) {
    if (!gl) return
    this.cycleCounter += 1
    const snap: TransitionCycleSnapshot = {
      cycle: this.cycleCounter,
      activeScene,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      estimatedTextureMemoryMB: this.getEstimatedTextureMemoryMB(),
      disposedCount: this.disposedCount,
      timestamp: Date.now(),
    }
    this.cycles.push(snap)
    if (this.cycles.length > 30) {
      this.cycles.shift()
    }
    this.syncGlobal()
  }

  public getEstimatedTextureMemoryMB(): number {
    let totalBytes = 0
    for (const entry of this.entries.values()) {
      if (entry.type === 'texture') {
        totalBytes += entry.estimatedBytes
      }
    }
    return Math.round((totalBytes / (1024 * 1024)) * 100) / 100
  }

  public detectLeakTrend(): { leakSuspected: boolean; leakReason: string | null } {
    const atriumCycles = this.cycles.filter((c) => c.activeScene === 'main-atrium')
    if (atriumCycles.length < 4) {
      return { leakSuspected: false, leakReason: null }
    }
    const last4 = atriumCycles.slice(-4)
    const geomGrowing =
      last4[1].geometries > last4[0].geometries &&
      last4[2].geometries > last4[1].geometries &&
      last4[3].geometries > last4[2].geometries
    const texGrowing =
      last4[1].textures > last4[0].textures &&
      last4[2].textures > last4[1].textures &&
      last4[3].textures > last4[2].textures

    if (geomGrowing || texGrowing) {
      return {
        leakSuspected: true,
        leakReason: `Monotonic growth detected across 4 Main Atrium returns (geometries: ${last4.map((c) => c.geometries).join('->')}, textures: ${last4.map((c) => c.textures).join('->')})`,
      }
    }
    return { leakSuspected: false, leakReason: null }
  }

  public getSnapshot(): GPUDiagnosticsSnapshot {
    const { leakSuspected, leakReason } = this.detectLeakTrend()
    return {
      trackedCount: this.entries.size,
      disposedCount: this.disposedCount,
      renderTargetCreations: this.renderTargetCreations,
      estimatedTextureMemoryMB: this.getEstimatedTextureMemoryMB(),
      isEstimate: true,
      leakSuspected,
      leakReason,
      warnings: [...this.warnings],
      recentCycles: [...this.cycles],
    }
  }

  private pushWarning(msg: string) {
    if (this.warnings.length > 20) this.warnings.shift()
    this.warnings.push(msg)
    if (import.meta.env?.DEV) {
      console.warn('[GPUResourceRegistry]', msg)
    }
  }

  private syncGlobal() {
    if (typeof window !== 'undefined' && isDebugHudEnabled()) {
      ;(window as unknown as Record<string, unknown>).__MUSEUM_GPU__ = this.getSnapshot()
    }
  }
}

export const gpuResourceRegistry = new GPUResourceRegistryClass()
