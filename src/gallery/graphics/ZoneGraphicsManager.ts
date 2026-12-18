import * as THREE from 'three'
import {
  ZONE_GFX,
  getQualityPreset,
  type GFXMode,
  type ZoneId,
} from './zoneGfxConfig'
import { estimateSceneVRAMBytes } from '../runtime/GPUResourceRegistry'
import { isDebugHudEnabled, recordFramePerformance } from '../runtime/sentryMonitor'

export function vramReport(scene: THREE.Scene) {
  const seen = new Map<THREE.Texture, string>()
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material
    const mats = Array.isArray(m) ? m : m ? [m] : []
    for (const mat of mats) {
      for (const [k, v] of Object.entries(mat)) {
        if (v && (v as THREE.Texture).isTexture) {
          seen.set(v as THREE.Texture, `${mat.name || mat.type}.${k}`)
        }
      }
    }
  })
  const rows = [...seen]
    .map(([t, name]) => {
      const img = t.image as { width?: number; height?: number } | undefined
      const w = img?.width ?? 0
      const h = img?.height ?? 0
      return { name, size: `${w}x${h}`, MB: +((w * h * 4 * 1.33) / 1048576).toFixed(1) }
    })
    .sort((a, b) => b.MB - a.MB)
  console.table(rows.slice(0, 15))
  console.log('total MB:', rows.reduce((s, r) => s + r.MB, 0).toFixed(1))
  return { top15: rows.slice(0, 15), totalMB: Number(rows.reduce((s, r) => s + r.MB, 0).toFixed(1)) }
}

export interface GfxMetrics {
  activeZone: ZoneId
  mode: GFXMode
  qualityMode: 'high' | 'medium' | 'low'
  lightCount: number
  shadowCastersCount: number
  shadowReceiversCount: number
  shadowMapSize: number
  shadowFilterType: string
  pbrMaterialsCount: number
  textureCount: number
  geometryCount: number
  drawCalls: number
  triangles: number
  fps: number
  frameTimeMs: number
  exposure: number
  pixelRatio: number
  vramEstimatedMB: number
  vramBudgetMB: number
}

type MetricsListener = (metrics: GfxMetrics) => void

/**
 * ZoneGraphicsManager — Single Source of Truth Pengendali Grafis Multi-Zona
 * Mengontrol renderer, shadow camera frustum Box3, PMREM environment per-zona,
 * alokasi/deallokasi lampu zona aktif, dan live telemetry untuk Debug HUD.
 */
class ZoneGraphicsManagerClass {
  private activeZoneId: ZoneId = 'zone1'
  private currentMode: GFXMode = 'ULTRA'
  private qualityMode: 'high' | 'medium' | 'low' = 'high'
  private currentEnvTexture: THREE.WebGLRenderTarget | null = null
  private listeners: Set<MetricsListener> = new Set()

  private metrics: GfxMetrics = {
    activeZone: 'zone1',
    mode: 'ULTRA',
    qualityMode: 'high',
    lightCount: 0,
    shadowCastersCount: 0,
    shadowReceiversCount: 0,
    shadowMapSize: 2048,
    shadowFilterType: 'PCFSoft',
    pbrMaterialsCount: 0,
    textureCount: 0,
    geometryCount: 0,
    drawCalls: 0,
    triangles: 0,
    fps: 60,
    frameTimeMs: 16.67,
    exposure: 1.15,
    pixelRatio: 1.0,
    vramEstimatedMB: 0,
    vramBudgetMB: 500,
  }

  private vramSampleCounter = 0

  private detectVramBudgetMB(): number {
    if (typeof window === 'undefined') return 500
    const isMobileLike =
      window.innerWidth <= 820 ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
    return isMobileLike ? 250 : 500
  }

  public getMode(): GFXMode {
    return this.currentMode
  }

  public getQualityMode(): 'high' | 'medium' | 'low' {
    return this.qualityMode
  }

  public setQualityMode(mode: 'high' | 'medium' | 'low') {
    this.qualityMode = mode
  }

  public getActiveZone(): ZoneId {
    return this.activeZoneId
  }

  public getMetrics(): GfxMetrics {
    return { ...this.metrics }
  }

  public subscribe(listener: MetricsListener): () => void {
    this.listeners.add(listener)
    listener(this.metrics)
    return () => this.listeners.delete(listener)
  }

  private notify() {
    const snapshot = { ...this.metrics }
    if (typeof window !== 'undefined' && isDebugHudEnabled()) {
      ;(window as unknown as Record<string, unknown>).__ZONE_GFX_METRICS__ = snapshot
    }
    this.listeners.forEach((l) => l(snapshot))
  }

  /**
   * Setel mode grafis (ORIGINAL vs ULTRA vs EXAGGERATE)
   */
  public setMode(mode: GFXMode, gl?: THREE.WebGLRenderer, scene?: THREE.Scene, camera?: THREE.Camera) {
    this.currentMode = mode
    this.metrics.mode = mode
    if (gl && scene && camera) {
      this.applyZone(this.activeZoneId, gl, scene, camera, mode)
    } else {
      this.notify()
    }
  }

  /**
   * Menerapkan konfigurasi zona aktif pada WebGLRenderer dan Scene.
   * Mengembalikan `true` jika tier aktif berhasil diterapkan, atau `false` jika fallback ke `low`.
   */
  public applyZone(
    zoneId: ZoneId,
    gl: THREE.WebGLRenderer,
    scene: THREE.Scene,
    _camera: THREE.Camera,
    overrideMode?: GFXMode
  ): boolean {
    if (typeof window !== 'undefined' && isDebugHudEnabled()) {
      ;(window as unknown as Record<string, unknown>).__THREE_SCENE__ = scene
      ;(window as unknown as Record<string, unknown>).__VRAM_REPORT__ = () => vramReport(scene)
    }
    this.activeZoneId = zoneId
    const mode = overrideMode || this.currentMode
    this.currentMode = mode
    const cfg = ZONE_GFX[zoneId]

    let appliedOk = true
    try {
      const isLow = this.qualityMode === 'low'
      const preset = getQualityPreset(this.qualityMode)

      // 1. Konfigurasi Renderer Utama (Khusus Zona 1: high-fidelity HDR ACES Filmic + pixel ratio tajam)
      gl.outputColorSpace = THREE.SRGBColorSpace
      gl.toneMapping = zoneId === 'zone1' ? THREE.ACESFilmicToneMapping : cfg.toneMapping
      gl.toneMappingExposure = zoneId === 'zone1' && !isLow ? 0.92 : 1.0
      gl.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, zoneId === 'zone1' ? preset.pixelRatioMax : Math.min(preset.pixelRatioMax, 1.25)),
      )

      // 2. Aktifkan PCFShadowMap saat High/Medium, matikan sepenuhnya saat Low.
      // Gunakan autoUpdate = false agar shadow map statis dirender ulang hanya saat needsUpdate = true.
      gl.shadowMap.enabled = !isLow
      if (!isLow) {
        gl.shadowMap.type = zoneId === 'zone1' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap
        gl.shadowMap.autoUpdate = false
        gl.shadowMap.needsUpdate = true
      } else {
        gl.shadowMap.autoUpdate = false
        gl.setRenderTarget(null)
      }
      if (isLow && scene.environment) {
        scene.environment = null
      }
    } catch (err) {
      console.warn('[ZoneGraphicsManager] Gagal menerapkan preset grafis, fallback ke low:', err)
      appliedOk = false
      this.qualityMode = 'low'
      gl.shadowMap.enabled = false
      gl.shadowMap.autoUpdate = false
      gl.setPixelRatio(1)
      gl.setRenderTarget(null)
      if (scene.environment) {
        scene.environment = null
      }
    }

    const isLow = this.qualityMode === 'low'
    const preset = getQualityPreset(this.qualityMode)

    // 3. Refresh Telemetry Metrik ringan (tanpa scene.traverse needsUpdate = true)
    const counts = this.collectSceneCounts(scene)
    const vramEstimatedMB = Number((estimateSceneVRAMBytes(scene, gl) / 1048576).toFixed(1))
    const vramBudgetMB = this.detectVramBudgetMB()
    this.metrics = {
      activeZone: zoneId,
      mode: mode,
      qualityMode: this.qualityMode,
      lightCount: counts.lights,
      shadowCastersCount: counts.shadowCasters,
      shadowReceiversCount: counts.shadowReceivers,
      shadowMapSize: !preset.shadows ? 0 : zoneId === 'zone1' ? preset.sunShadowMapSize : Math.min(preset.sunShadowMapSize, cfg.shadowMapSize),
      shadowFilterType: isLow ? 'None (Off)' : zoneId === 'zone1' ? 'PCF' : 'PCFSoft',
      pbrMaterialsCount: 0,
      textureCount: gl.info.memory.textures,
      geometryCount: gl.info.memory.geometries,
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      fps: this.metrics.fps,
      frameTimeMs: this.metrics.frameTimeMs,
      exposure: gl.toneMappingExposure,
      pixelRatio: gl.getPixelRatio(),
      vramEstimatedMB,
      vramBudgetMB,
    }

    this.notify()
    return appliedOk
  }

  private collectSceneCounts(scene: THREE.Scene): {
    lights: number
    shadowCasters: number
    shadowReceivers: number
  } {
    let lights = 0
    let shadowCasters = 0
    let shadowReceivers = 0
    scene.traverse((obj) => {
      if (!obj.visible) return
      if (obj instanceof THREE.Light) lights++
      if (obj instanceof THREE.Mesh) {
        if (obj.castShadow) shadowCasters++
        if (obj.receiveShadow) shadowReceivers++
      }
    })
    return { lights, shadowCasters, shadowReceivers }
  }

  /**
   * Release zona yang tidak aktif untuk membebaskan VRAM
   */
  public releaseZone(_zoneId: ZoneId) {
    if (this.currentEnvTexture) {
      this.currentEnvTexture.dispose()
      this.currentEnvTexture = null
    }
  }

  /**
   * Perbarui FPS dan metrik dinamis tiap jendela sampling
   */
  public sampleFrame(gl: THREE.WebGLRenderer, avgDelta: number, scene?: THREE.Scene) {
    this.metrics.drawCalls = gl.info.render.calls
    this.metrics.triangles = gl.info.render.triangles
    this.metrics.textureCount = gl.info.memory.textures
    this.metrics.geometryCount = gl.info.memory.geometries
    this.metrics.qualityMode = this.qualityMode
    this.metrics.pixelRatio = gl.getPixelRatio()
    if (scene && ++this.vramSampleCounter % 4 === 0) {
      this.metrics.vramEstimatedMB = Number((estimateSceneVRAMBytes(scene, gl) / 1048576).toFixed(1))
      this.metrics.vramBudgetMB = this.detectVramBudgetMB()
    }
    if (avgDelta > 0) {
      this.metrics.fps = Math.round(1 / avgDelta)
      this.metrics.frameTimeMs = Number((avgDelta * 1000).toFixed(2))
      recordFramePerformance({
        zone: this.activeZoneId,
        quality: this.qualityMode,
        fps: this.metrics.fps,
        frameTimeMs: this.metrics.frameTimeMs,
        vramEstimatedMB: this.metrics.vramEstimatedMB,
      })
    }
    this.notify()
  }

  /**
   * Meminta shadow map untuk di-update sekali (saat ada objek bergerak atau perpindahan zona)
   */
  public requestShadowUpdate(gl: THREE.WebGLRenderer) {
    if (this.currentMode !== 'ORIGINAL' && gl.shadowMap.enabled) {
      gl.shadowMap.needsUpdate = true
    }
  }
}

export const ZoneGraphicsManager = new ZoneGraphicsManagerClass()
