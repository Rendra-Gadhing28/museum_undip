import * as THREE from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { environmentCache } from './EnvironmentCache'

interface GLTFLoaderLike {
  setMeshoptDecoder?: (decoder: unknown) => unknown
  setKTX2Loader?: (loader: unknown) => unknown
}

/**
 * AssetLoaderPipeline
 * Configures KTX2Loader (Basis Universal, matched to three@0.187.0 transcoder in /basis/)
 * and MeshoptDecoder for GLTFLoader / useGLTF, plus renderer capability detection.
 */
class AssetLoaderPipelineClass {
  private ktx2Loader: KTX2Loader | null = null
  private ktx2Supported = false
  private supportDetected = false
  private supportResolvers: Array<() => void> = []

  public initWithRenderer(
    gl: THREE.WebGLRenderer,
    options?: { skipHdriPreload?: boolean },
  ) {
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
      }
      this.supportDetected = true
      const resolvers = this.supportResolvers.splice(0)
      resolvers.forEach((r) => r())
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

  /**
   * Extension hook compatible with `@react-three/drei`'s `useGLTF(url, false, undefined, configureGLTFLoader)`.
   */
  public configureGLTFLoader = (loader: THREE.Loader) => {
    const gltfLoader = loader as unknown as GLTFLoaderLike
    gltfLoader.setMeshoptDecoder?.(MeshoptDecoder)
    if (this.ktx2Loader) {
      gltfLoader.setKTX2Loader?.(this.ktx2Loader)
    }
  }

  /**
   * Loads a KTX2 texture preserving color space semantics, or returns null so callers
   * can fall back cleanly to WebP/JPG.
   */
  public async loadKTX2WithColorSpace(
    ktx2Url: string,
    isColor: boolean,
  ): Promise<THREE.CompressedTexture | null> {
    if (!this.isKTX2Supported() || !this.ktx2Loader) return null
    try {
      const tex = await this.ktx2Loader.loadAsync(ktx2Url)
      tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace
      tex.needsUpdate = true
      return tex
    } catch {
      return null
    }
  }
}

export const assetLoaderPipeline = new AssetLoaderPipelineClass()
