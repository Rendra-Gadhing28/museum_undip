import * as THREE from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { environmentCache } from './EnvironmentCache'
import { recordAssetLoadError } from './sentryMonitor'
import { getCriticalPathBytesForTier, getKtx2VariantBytes } from './AssetCatalog'
import { ZoneGraphicsManager } from '../graphics/ZoneGraphicsManager'

interface GLTFLoaderLike {
  setMeshoptDecoder?: (decoder: unknown) => unknown
  setKTX2Loader?: (loader: unknown) => unknown
}

export interface ByteProgressSnapshot {
  rendererReady: boolean
  loadedBytes: number
  totalBytes: number
  byteRatio: number
  shaderProgress: number
  isSlowNetwork: boolean
}

type ByteProgressListener = (snap: ByteProgressSnapshot) => void

const RETRY_DELAYS_MS = [500, 1500] as const

function detectSlowNetwork(): boolean {
  if (typeof navigator === 'undefined') return false
  const nav = navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number } }
  const eff = nav.connection?.effectiveType
  if (eff === 'slow-2g' || eff === '2g' || eff === '3g') return true
  if (typeof nav.connection?.downlink === 'number' && nav.connection.downlink > 0 && nav.connection.downlink < 1.5) {
    return true
  }
  return false
}

/**
 * AssetLoaderPipeline
 * Configures KTX2Loader (Basis Universal, matched to three@0.187.0 transcoder in /basis/)
 * and MeshoptDecoder for GLTFLoader / useGLTF, plus byte-weighted progress & retry backoff (O-3).
 */
class AssetLoaderPipelineClass {
  private ktx2Loader: KTX2Loader | null = null
  private ktx2Supported = false
  private supportDetected = false
  private supportResolvers: Array<() => void> = []

  private rendererReady = false
  private loadedBytes = 584_862 // basis transcoder baseline
  private totalBytes = 0
  private shaderProgress = 0
  private measuredSlowNetwork = false
  private countedUrls = new Set<string>()
  private listeners = new Set<ByteProgressListener>()

  private ensureTotalInitialized() {
    if (this.totalBytes <= 0) {
      this.totalBytes = getCriticalPathBytesForTier(ZoneGraphicsManager.getQualityMode())
    }
  }

  private emitProgress() {
    this.ensureTotalInitialized()
    const snap = this.getByteProgressSnapshot()
    this.listeners.forEach((l) => l(snap))
  }

  public getByteProgressSnapshot(): ByteProgressSnapshot {
    this.ensureTotalInitialized()
    const total = Math.max(1, this.totalBytes)
    return {
      rendererReady: this.rendererReady,
      loadedBytes: Math.min(this.loadedBytes, total),
      totalBytes: total,
      byteRatio: Math.min(1, this.loadedBytes / total),
      shaderProgress: this.shaderProgress,
      isSlowNetwork: this.measuredSlowNetwork || detectSlowNetwork(),
    }
  }

  public subscribeByteProgress(listener: ByteProgressListener): () => void {
    this.listeners.add(listener)
    listener(this.getByteProgressSnapshot())
    return () => this.listeners.delete(listener)
  }

  public setShaderWarmupProgress(progress: number) {
    this.shaderProgress = Math.max(this.shaderProgress, Math.min(1, progress))
    this.emitProgress()
  }

  private markUrlBytesLoaded(url: string, bytes: number, durationMs: number) {
    if (this.countedUrls.has(url)) return
    this.countedUrls.add(url)
    this.loadedBytes += bytes
    if (durationMs > 0 && bytes > 50_000) {
      const mbps = (bytes * 8) / (durationMs * 1000)
      if (mbps < 1.2) {
        this.measuredSlowNetwork = true
      }
    }
    this.emitProgress()
  }

  public initWithRenderer(
    gl: THREE.WebGLRenderer,
    options?: { skipHdriPreload?: boolean },
  ) {
    this.ensureTotalInitialized()
    if (!this.ktx2Loader) {
      this.ktx2Loader = new KTX2Loader()
      this.ktx2Loader.setTranscoderPath('/basis/')
    }
    if (!this.supportDetected) {
      try {
        this.ktx2Loader.detectSupport(gl)
        this.ktx2Supported = true
      } catch {
        this.ktx2Supported = false
        recordAssetLoadError({ assetType: 'transcoder', url: '/basis/basis_transcoder.wasm' })
      }
      this.supportDetected = true
      this.rendererReady = true
      const resolvers = this.supportResolvers.splice(0)
      resolvers.forEach((r) => r())
      this.emitProgress()
    }
    environmentCache.preloadInPreloader(gl, { skipHdri: options?.skipHdriPreload })
  }

  public whenSupportDetected(): Promise<boolean> {
    if (this.supportDetected) return Promise.resolve(this.ktx2Supported)
    return new Promise((resolve) => {
      this.supportResolvers.push(() => resolve(this.ktx2Supported))
    })
  }

  public isKTX2Supported(): boolean {
    return this.ktx2Supported && this.ktx2Loader !== null
  }

  public getKTX2Loader(): KTX2Loader | null {
    return this.ktx2Loader
  }

  public configureGLTFLoader = (loader: THREE.Loader) => {
    const gltfLoader = loader as unknown as GLTFLoaderLike
    gltfLoader.setMeshoptDecoder?.(MeshoptDecoder)
    if (this.ktx2Loader) {
      gltfLoader.setKTX2Loader?.(this.ktx2Loader)
    }
  }

  /**
   * Loads a KTX2 texture with exponential backoff retry (500ms, 1500ms) and byte tracking.
   */
  public async loadKTX2WithColorSpace(
    ktx2Url: string,
    isColor: boolean,
  ): Promise<THREE.CompressedTexture | null> {
    if (!this.isKTX2Supported() || !this.ktx2Loader) return null
    const startedAt = performance.now()
    const estBytes = getKtx2VariantBytes(ktx2Url)

    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      try {
        const tex = await this.ktx2Loader.loadAsync(ktx2Url)
        tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace
        tex.needsUpdate = true
        this.markUrlBytesLoaded(ktx2Url, estBytes, performance.now() - startedAt)
        return tex
      } catch {
        if (attempt < RETRY_DELAYS_MS.length) {
          await new Promise((r) => window.setTimeout(r, RETRY_DELAYS_MS[attempt]))
        }
      }
    }

    recordAssetLoadError({
      assetType: 'ktx2',
      url: ktx2Url,
      bytes: estBytes,
      durationMs: performance.now() - startedAt,
      retryCount: RETRY_DELAYS_MS.length,
    })
    return null
  }
}

export const assetLoaderPipeline = new AssetLoaderPipelineClass()
