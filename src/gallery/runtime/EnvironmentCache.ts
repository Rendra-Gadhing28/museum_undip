import * as THREE from 'three'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'
import { Sky } from 'three/examples/jsm/objects/Sky.js'

export const ATRIUM_HDRI_URL = '/textures/hdri/sculpture_exhibition_1k.hdr'
export const ZONE2_HDRI_URL = '/textures/hdri/indoor_heritage_512.hdr'
export const ZONE3_HDRI_URL = '/textures/hdri/zona3_indoor_512.hdr'

/**
 * EnvironmentCache
 * Generates PMREM cubemaps once (from Sky scene or .hdr RGBE files),
 * caches the resulting WebGLRenderTarget textures, and immediately disposes
 * source geometries, shaders, equirectangular textures, and PMREMGenerator instances.
 */
class EnvironmentCacheClass {
  private rendererRef: THREE.WebGLRenderer | null = null
  private skyTarget: THREE.WebGLRenderTarget | null = null
  private hdrTargets = new Map<string, THREE.WebGLRenderTarget>()
  private pendingHdrLoads = new Map<string, Promise<THREE.Texture>>()

  private ensureRenderer(gl: THREE.WebGLRenderer) {
    if (this.rendererRef && this.rendererRef !== gl) {
      this.disposeAll()
    }
    this.rendererRef = gl
  }

  /**
   * Renders the physical Sky dome once via PMREMGenerator.fromScene,
   * caches the PMREM texture, and disposes the Sky mesh immediately.
   */
  public getOrBakeSkyPMREM(gl: THREE.WebGLRenderer): THREE.Texture {
    this.ensureRenderer(gl)
    if (this.skyTarget) {
      return this.skyTarget.texture
    }

    const skyScene = new THREE.Scene()
    const sky = new Sky()
    sky.scale.setScalar(450)
    const uniforms = sky.material.uniforms
    uniforms.turbidity.value = 3.6
    uniforms.rayleigh.value = 1.1
    uniforms.mieCoefficient.value = 0.004
    uniforms.mieDirectionalG.value = 0.82
    uniforms.sunPosition.value.copy(new THREE.Vector3(18, 42, 8).normalize())
    skyScene.add(sky)

    const pmrem = new THREE.PMREMGenerator(gl)
    pmrem.compileCubemapShader()
    const rt = pmrem.fromScene(skyScene, 0.04)

    // Dispose Sky source & PMREMGenerator immediately
    skyScene.remove(sky)
    sky.geometry.dispose()
    if (Array.isArray(sky.material)) {
      sky.material.forEach((m) => m.dispose())
    } else {
      sky.material.dispose()
    }
    pmrem.dispose()

    this.skyTarget = rt
    return rt.texture
  }

  /**
   * Loads an .hdr (RGBE) texture once, bakes its PMREM cubemap,
   * caches the PMREM texture, and immediately disposes the source DataTexture.
   */
  public loadHdrPMREM(gl: THREE.WebGLRenderer, url: string): Promise<THREE.Texture> {
    this.ensureRenderer(gl)
    const cached = this.hdrTargets.get(url)
    if (cached) {
      return Promise.resolve(cached.texture)
    }

    const existing = this.pendingHdrLoads.get(url)
    if (existing) {
      return existing
    }

    const promise = new Promise<THREE.Texture>((resolve, reject) => {
      const loader = new HDRLoader()
      loader.load(
        url,
        (hdrTex) => {
          try {
            if (this.rendererRef !== gl) {
              hdrTex.dispose()
              reject(new Error('Renderer changed during HDR load'))
              return
            }
            const pmrem = new THREE.PMREMGenerator(gl)
            pmrem.compileEquirectangularShader()
            const rt = pmrem.fromEquirectangular(hdrTex)
            // Dispose source equirectangular texture and generator immediately
            hdrTex.dispose()
            pmrem.dispose()
            this.hdrTargets.set(url, rt)
            resolve(rt.texture)
          } catch (err) {
            hdrTex.dispose()
            reject(err)
          } finally {
            this.pendingHdrLoads.delete(url)
          }
        },
        undefined,
        (err) => {
          this.pendingHdrLoads.delete(url)
          reject(err)
        },
      )
    })

    this.pendingHdrLoads.set(url, promise)
    return promise
  }

  /**
   * Called once during renderer initialization / preloader phase to pre-bake
   * Sky PMREM and warm the primary Atrium HDRI PMREM before entering the scene.
   */
  public preloadInPreloader(gl: THREE.WebGLRenderer, options?: { skipHdri?: boolean }) {
    this.ensureRenderer(gl)
    try {
      this.getOrBakeSkyPMREM(gl)
    } catch {
      // Ignore if context is not ready yet
    }
    if (options?.skipHdri) return
    void this.loadHdrPMREM(gl, ATRIUM_HDRI_URL).catch(() => {
      // Fallback handled by scene lighting
    })
  }

  public disposeAll() {
    if (this.skyTarget) {
      this.skyTarget.dispose()
      this.skyTarget = null
    }
    for (const rt of this.hdrTargets.values()) {
      rt.dispose()
    }
    this.hdrTargets.clear()
    this.pendingHdrLoads.clear()
  }
}

export const environmentCache = new EnvironmentCacheClass()
