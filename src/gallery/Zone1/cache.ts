import * as THREE from 'three'
import { QUALITY } from '../graphics/MaterialLibrary'
import { assetLoaderPipeline } from '../runtime/AssetLoaderPipeline'
import ktx2Manifest from '../runtime/ktx2Manifest.json'

type Ktx2ManifestEntry =
  | string
  | {
      url?: string
      variants?: {
        low?: { url: string; bytes?: number }
        mid?: { url: string; bytes?: number }
        high?: { url: string; bytes?: number }
      }
    }

function resolveKtx2ManifestUrl(
  url: string,
  tier: 'low' | 'medium' | 'high' = 'high',
): string | undefined {
  const entry = (ktx2Manifest as Record<string, Ktx2ManifestEntry>)[url]
  if (!entry) return undefined
  if (typeof entry === 'string') return entry
  const v = entry.variants
  if (!v) return entry.url
  if (tier === 'low') return v.low?.url ?? v.mid?.url ?? v.high?.url ?? entry.url
  if (tier === 'medium') return v.mid?.url ?? v.high?.url ?? entry.url
  return v.high?.url ?? entry.url
}

function getLowConstantPbrProps(pbrType: PBRTextureType): { roughness: number; metalness: number } {
  if (pbrType.includes('brass') || pbrType.includes('gold') || pbrType.includes('bronze') || pbrType.includes('metal-anodized')) {
    return { roughness: 0.32, metalness: 0.82 }
  }
  if (pbrType.includes('wood') || pbrType.includes('walnut') || pbrType === 'coffee-table') {
    return { roughness: 0.52, metalness: 0.04 }
  }
  if (pbrType.includes('fabric') || pbrType.includes('wicker')) {
    return { roughness: 0.9, metalness: 0.0 }
  }
  // Batu, marmer, travertine, plester, beton, ubin
  return { roughness: 0.78, metalness: 0.02 }
}

const LOW_PBR_FALLBACK_COLORS: Record<PBRTextureType, string> = {
  'marble-light': '#efe8dc',
  'marble-accent': '#d8cdbb',
  'marble-undip': '#d8cdbb',
  'wood-dark': '#4a382b',
  'wood-light': '#6b4f35',
  'wood-oak-natural': '#d6b892',
  'metal-gold': '#b89438',
  'metal-anodized-black': '#1d2024',
  'coffee-table': '#5a4231',
  'plaster-white': '#e9e1d3',
  'granite-dark': '#444444',
  'fabric-velvet': '#2e568d',
  'zona2-tiles': '#D9CBB5',
  'zona2-wood': '#49372C',
  'zona2-fabric': '#673C38',
  'zona2-wicker': '#8B765D',
  'zona3-fabric-dark': '#2b2e36',
  'atrium-travertine-primary': '#e4dcd0',
  'atrium-travertine-secondary': '#dcd3c4',
  'atrium-marble-floor': '#e6dfd4',
  'atrium-marble-emperador': '#57483d',
  'atrium-marble-accent': '#cfc5b6',
  'atrium-plaster': '#ede7dd',
  'atrium-bronze-dark': '#453e38',
  'atrium-brass-aged': '#b0915a',
  'atrium-walnut': '#4a3525',
  'subroom-concrete-charcoal': '#4a4c50',
  'subroom-slate-floor': '#3a3d42',
  'subroom-marble-black': '#2c2f34',
  'subroom-brass-antique': '#a89262',
}

/**
 * Museum Virtual Undip - Master Memory Cache
 * Prevents redundant object/texture/geometry re-renders and GPU re-allocations.
 * Caches all canvas textures, external PBR maps, shared geometries, and materials in memory.
 */

export type PBRTextureType =
  | 'marble-light'
  | 'marble-accent'
  | 'marble-undip'
  | 'wood-dark'
  | 'wood-light'
  | 'wood-oak-natural'
  | 'metal-gold'
  | 'metal-anodized-black'
  | 'coffee-table'
  | 'plaster-white'
  | 'granite-dark'
  | 'fabric-velvet'
  | 'zona2-tiles'
  | 'zona2-wood'
  | 'zona2-fabric'
  | 'zona2-wicker'
  | 'zona3-fabric-dark'
  | 'atrium-travertine-primary'
  | 'atrium-travertine-secondary'
  | 'atrium-marble-floor'
  | 'atrium-marble-emperador'
  | 'atrium-marble-accent'
  | 'atrium-plaster'
  | 'atrium-bronze-dark'
  | 'atrium-brass-aged'
  | 'atrium-walnut'
  | 'subroom-concrete-charcoal'
  | 'subroom-slate-floor'
  | 'subroom-marble-black'
  | 'subroom-brass-antique'

export interface PBRMaterialOptions {
  color?: string | number
  repeat?: [number, number]
  roughness?: number
  metalness?: number
  normalScale?: number
  envMapIntensity?: number
  ao?: boolean
  aoMapIntensity?: number
  roughnessMap?: boolean
  metalnessMap?: boolean
}

class AssetCache {
  private textureLoader = new THREE.TextureLoader()
  private textures = new Map<string, THREE.CanvasTexture>()
  private externalTextures = new Map<string, THREE.Texture>()
  private geometries = new Map<string, THREE.BufferGeometry>()
  private materials = new Map<string, THREE.Material>()
  private geometryInstances = new Set<THREE.BufferGeometry>()
  private materialInstances = new Set<THREE.Material>()
  private resourceOwners = new Map<string, Set<string>>()
  private sharedPrefixes = [
    'atrium-',
    'subroom-',
    'marble-',
    'wood-',
    'metal-',
    'fabric-',
    'plaster-',
    'granite-',
    'pod-',
    'shared-',
  ]

  private isSharedKey(key: string): boolean {
    const lower = key.toLowerCase()
    return this.sharedPrefixes.some((p) => lower.includes(p))
  }

  acquireSceneResource(key: string, sceneId: string) {
    let owners = this.resourceOwners.get(key)
    if (!owners) {
      owners = new Set()
      this.resourceOwners.set(key, owners)
    }
    owners.add(sceneId)
  }

  releaseSceneAssets(sceneId: string): number {
    let released = 0
    for (const [key, owners] of this.resourceOwners.entries()) {
      if (!owners.has(sceneId)) continue
      owners.delete(sceneId)
      if (owners.size === 0) {
        this.resourceOwners.delete(key)
        if (this.isSharedKey(key)) continue

        const tex = this.externalTextures.get(key)
        if (tex) {
          const img = tex.image as unknown
          if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
            try {
              img.close()
            } catch {
              // Ignore already closed
            }
          }
          tex.dispose()
          this.externalTextures.delete(key)
          released += 1
        }
        const mat = this.materials.get(key)
        if (mat) {
          mat.dispose()
          this.materials.delete(key)
          this.materialInstances.delete(mat)
          released += 1
        }
        const geom = this.geometries.get(key)
        if (geom) {
          geom.dispose()
          this.geometries.delete(key)
          this.geometryInstances.delete(geom)
          released += 1
        }
      }
    }
    return released
  }

  // Antrean loader bertahap dengan prioritas, deduplikasi in-flight, dan pembatalan aman
  private loadQueue: Array<{
    cacheKey: string
    url: string
    isColor: boolean
    repeat?: [number, number]
    priority: 1 | 2 | 3 | 4
    tag?: string
  }> = []
  private inFlightCallbacks = new Map<
    string,
    {
      callbacks: Array<(tex: THREE.Texture) => void>
      errorCallbacks: Array<(err: unknown) => void>
    }
  >()
  private activeLoads = 0
  private maxConcurrentLoads = 3
  private sessionTextureTier: 'low' | 'medium' | 'high' | null = null

  getSessionTextureTier(): 'low' | 'medium' | 'high' {
    if (this.sessionTextureTier) return this.sessionTextureTier
    const tier: 'low' | 'medium' | 'high' = QUALITY.current.pbrColorOnly
      ? 'low'
      : QUALITY.current.sheen
        ? 'high'
        : 'medium'
    this.sessionTextureTier = tier
    return tier
  }

  /**
   * Kebijakan perubahan tier selama sesi (O-3):
   * - Turun tier: JANGAN muat ulang tekstur.
   * - Naik tier: boleh izinkan upgrade bertahap di latar bila idle & VRAM aman.
   */
  allowBackgroundTierUpgrade(nextTier: 'medium' | 'high') {
    const current = this.getSessionTextureTier()
    const rank = (t: 'low' | 'medium' | 'high') => (t === 'low' ? 0 : t === 'medium' ? 1 : 2)
    if (rank(nextTier) > rank(current)) {
      this.sessionTextureTier = nextTier
    }
  }

  setMaxConcurrentLoads(limit: number) {
    this.maxConcurrentLoads = Math.max(1, Math.min(6, limit))
    this.pumpQueue()
  }

  cancelQueuedByTag(tag: string): number {
    let removed = 0
    this.loadQueue = this.loadQueue.filter((item) => {
      if (item.tag === tag) {
        removed++
        const entry = this.inFlightCallbacks.get(item.cacheKey)
        this.inFlightCallbacks.delete(item.cacheKey)
        if (entry) {
          const cancelErr = new Error('Prefetch cancelled')
          entry.errorCallbacks.forEach((cb) => cb(cancelErr))
        }
        return false
      }
      return true
    })
    return removed
  }

  /**
   * Get or create a cached CanvasTexture.
   * Ensures canvas drawing and GPU texture upload happen strictly once.
   */
  getTexture(key: string, factory: () => THREE.CanvasTexture): THREE.CanvasTexture {
    let tex = this.textures.get(key)
    if (!tex) {
      tex = factory()
      this.textures.set(key, tex)
    }
    return tex
  }

  private pumpQueue() {
    if (this.loadQueue.length > 1) {
      this.loadQueue.sort((a, b) => a.priority - b.priority)
    }
    while (this.activeLoads < this.maxConcurrentLoads && this.loadQueue.length > 0) {
      const item = this.loadQueue.shift()!
      const cached = this.externalTextures.get(item.cacheKey)
      if (cached) {
        const entry = this.inFlightCallbacks.get(item.cacheKey)
        if (entry) {
          this.inFlightCallbacks.delete(item.cacheKey)
          entry.callbacks.forEach((cb) => cb(cached))
        }
        continue
      }

      this.activeLoads++
      const ktx2Url = resolveKtx2ManifestUrl(item.url, this.getSessionTextureTier())

      const finalizeTexture = (tex: THREE.Texture) => {
        tex.colorSpace = item.isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace
        tex.anisotropy = QUALITY.current.anisotropy
        if (item.repeat) {
          tex.wrapS = THREE.RepeatWrapping
          tex.wrapT = THREE.RepeatWrapping
          tex.repeat.set(item.repeat[0], item.repeat[1])
        }
        if (!(tex as THREE.CompressedTexture).isCompressedTexture) {
          tex.generateMipmaps = true
        }
        tex.minFilter = THREE.LinearMipmapLinearFilter
        tex.needsUpdate = true

        this.externalTextures.set(item.cacheKey, tex)
        const entry = this.inFlightCallbacks.get(item.cacheKey)
        if (entry) {
          this.inFlightCallbacks.delete(item.cacheKey)
          entry.callbacks.forEach((cb) => cb(tex))
        }
        this.activeLoads--
        this.pumpQueue()
      }

      const failSilentlyWithout404 = (err?: unknown) => {
        const entry = this.inFlightCallbacks.get(item.cacheKey)
        if (entry) {
          this.inFlightCallbacks.delete(item.cacheKey)
          entry.errorCallbacks.forEach((cb) => cb(err ?? new Error('Texture unavailable')))
        }
        this.activeLoads--
        this.pumpQueue()
      }

      if (ktx2Url) {
        void assetLoaderPipeline.whenSupportDetected().then((supported) => {
          if (!supported) {
            failSilentlyWithout404()
            return
          }
          void assetLoaderPipeline.loadKTX2WithColorSpace(ktx2Url, item.isColor).then((ktxTex) => {
            if (ktxTex) {
              finalizeTexture(ktxTex)
            } else {
              failSilentlyWithout404()
            }
          })
        })
      } else if (!item.url.startsWith('/textures/pbr/')) {
        this.textureLoader.load(
          item.url,
          (tex) => finalizeTexture(tex),
          undefined,
          (err) => failSilentlyWithout404(err),
        )
      } else {
        failSilentlyWithout404()
      }
    }
  }

  /**
   * Asynchronously load and cache external image textures with bounded concurrency,
   * in-flight deduplication, and priority queueing.
   */
  loadExternalTexture(
    url: string,
    onLoaded?: (tex: THREE.Texture) => void,
    isColor = true,
    repeat?: [number, number],
    options?: { priority?: 1 | 2 | 3 | 4; tag?: string; onError?: (err: unknown) => void },
  ): THREE.Texture | null {
    const cacheKey = repeat ? `${url}_rep_${repeat[0]}_${repeat[1]}` : url
    const cached = this.externalTextures.get(cacheKey)
    if (cached) {
      if (onLoaded) onLoaded(cached)
      return cached
    }

    const priority = options?.priority ?? 2
    let inFlight = this.inFlightCallbacks.get(cacheKey)
    if (inFlight) {
      if (onLoaded) inFlight.callbacks.push(onLoaded)
      if (options?.onError) inFlight.errorCallbacks.push(options.onError)
      const existingItem = this.loadQueue.find((q) => q.cacheKey === cacheKey)
      if (existingItem && priority < existingItem.priority) {
        existingItem.priority = priority
      }
      return null
    }

    inFlight = {
      callbacks: onLoaded ? [onLoaded] : [],
      errorCallbacks: options?.onError ? [options.onError] : [],
    }
    this.inFlightCallbacks.set(cacheKey, inFlight)
    this.loadQueue.push({
      cacheKey,
      url,
      isColor,
      repeat,
      priority,
      tag: options?.tag,
    })
    this.pumpQueue()
    return null
  }

  prefetchTexture(
    url: string,
    isColor = true,
    repeat?: [number, number],
    priority: 1 | 2 | 3 | 4 = 2,
    tag?: string,
  ): Promise<THREE.Texture> {
    return new Promise((resolve, reject) => {
      const cached = this.loadExternalTexture(
        url,
        (tex) => resolve(tex),
        isColor,
        repeat,
        { priority, tag, onError: reject },
      )
      if (cached) resolve(cached)
    })
  }

  /**
   * Unified PBR Material Factory with Progressive Asset Streaming.
   * Creates a valid MeshStandardMaterial immediately, then streams color, normal,
   * and roughness WebP textures from the cached PBR asset repository.
   */
  getPBRMaterial(
    key: string,
    pbrType: PBRTextureType,
    options: PBRMaterialOptions = {},
  ): THREE.MeshStandardMaterial {
    if (!QUALITY.current.physicalMaterials) {
      return this.getMaterial(`${key}-low-solid`, () => {
        const rawColor = options.color
        let resolvedColor: THREE.ColorRepresentation =
          !rawColor || rawColor === '#ffffff' || rawColor === 0xffffff
            ? LOW_PBR_FALLBACK_COLORS[pbrType]
            : rawColor
        if (pbrType === 'fabric-velvet') {
          resolvedColor = new THREE.Color(resolvedColor).lerp(new THREE.Color('#4d7cc2'), 0.35)
        }
        const constPbr = getLowConstantPbrProps(pbrType)
        return new THREE.MeshStandardMaterial({
          color: resolvedColor,
          roughness: options.roughness ?? constPbr.roughness,
          metalness: options.metalness ?? constPbr.metalness,
        })
      })
    }

    const isLowColorOnly = this.getSessionTextureTier() === 'low' || QUALITY.current.pbrColorOnly
    const matKey = isLowColorOnly ? `${key}-low-color` : key

    return this.getMaterial(matKey, () => {
      const constPbr = getLowConstantPbrProps(pbrType)
      const matColor =
        pbrType === 'fabric-velvet'
          ? new THREE.Color(options.color ?? '#ffffff').lerp(new THREE.Color('#ffffff'), 0.68)
          : (options.color ?? '#ffffff')
      const mat = new THREE.MeshStandardMaterial({
        color: matColor,
        roughness: isLowColorOnly ? constPbr.roughness : (options.roughness ?? 0.5),
        metalness: isLowColorOnly ? constPbr.metalness : (options.metalness ?? 0.05),
        envMapIntensity: isLowColorOnly ? 0.35 : (options.envMapIntensity ?? 1.0),
      })

      const basePath = `/textures/pbr/${pbrType}`

      // 1. Color / Albedo Map (sRGB Color Space — dimuat di semua tier termasuk Low 512)
      this.loadExternalTexture(
        `${basePath}/color.webp`,
        (tex) => {
          mat.map = tex
          mat.needsUpdate = true
        },
        true,
        options.repeat,
      )

      if (isLowColorOnly) {
        return mat
      }

      // 2. Normal Map (NoColorSpace - Linear Data)
      this.loadExternalTexture(
        `${basePath}/normal.webp`,
        (tex) => {
          mat.normalMap = tex
          const ns = options.normalScale ?? 0.5
          mat.normalScale.set(ns, ns)
          mat.needsUpdate = true
        },
        false,
        options.repeat,
      )

      const ormUrl = `${basePath}/orm.webp`
      const hasOrmKtx2 = Boolean(resolveKtx2ManifestUrl(ormUrl))

      if (hasOrmKtx2) {
        if (options.ao) {
          mat.aoMapIntensity = options.aoMapIntensity ?? 0.38
        }
        this.loadExternalTexture(
          ormUrl,
          (tex) => {
            // Three.js aoMap defaults to UV1 in glTF; procedural atrium meshes use UV0
            tex.channel = 0
            if (options.ao) {
              mat.aoMap = tex
            }
            if (options.roughnessMap !== false) {
              mat.roughnessMap = tex
            }
            if (options.metalnessMap) {
              mat.metalnessMap = tex
            }
            mat.needsUpdate = true
          },
          false,
          options.repeat,
        )
      } else {
        // 3. Roughness Map (NoColorSpace - Linear Grayscale, skip when scalar roughness suffices)
        if (options.roughnessMap !== false) {
          this.loadExternalTexture(
            `${basePath}/roughness.webp`,
            (tex) => {
              mat.roughnessMap = tex
              mat.needsUpdate = true
            },
            false,
            options.repeat,
          )
        }

        // 4. Optional Ambient Occlusion Map (NoColorSpace - Linear)
        if (options.ao) {
          mat.aoMapIntensity = options.aoMapIntensity ?? 0.38
          this.loadExternalTexture(
            `${basePath}/ao.webp`,
            (tex) => {
              tex.channel = 0
              mat.aoMap = tex
              mat.needsUpdate = true
            },
            false,
            options.repeat,
          )
        }

        // 5. Optional Metalness Map (NoColorSpace - Linear)
        if (options.metalnessMap) {
          this.loadExternalTexture(
            `${basePath}/metalness.webp`,
            (tex) => {
              mat.metalnessMap = tex
              mat.needsUpdate = true
            },
            false,
            options.repeat,
          )
        }
      }

      return mat
    })
  }

  /**
   * Get or create a cached BufferGeometry.
   */
  getGeometry<T extends THREE.BufferGeometry>(key: string, factory: () => T): T {
    let geom = this.geometries.get(key) as T | undefined
    if (!geom) {
      geom = factory()
      this.geometries.set(key, geom)
      this.geometryInstances.add(geom)
    }
    return geom
  }

  hasGeometryInstance(geom: THREE.BufferGeometry): boolean {
    return this.geometryInstances.has(geom)
  }

  /**
   * Get or create a cached Material.
   */
  getMaterial<T extends THREE.Material>(key: string, factory: () => T): T {
    let mat = this.materials.get(key) as T | undefined
    if (!mat) {
      mat = factory()
      this.materials.set(key, mat)
      this.materialInstances.add(mat)
    }
    return mat
  }

  hasMaterialInstance(mat: THREE.Material): boolean {
    return this.materialInstances.has(mat)
  }

  /**
   * Clear cache if explicitly needed (e.g. on full app reload).
   */
  clear() {
    this.textures.forEach((tex) => tex.dispose())
    this.externalTextures.forEach((tex) => tex.dispose())
    this.geometries.forEach((geom) => geom.dispose())
    this.materials.forEach((mat) => mat.dispose())
    this.textures.clear()
    this.externalTextures.clear()
    this.geometries.clear()
    this.materials.clear()
    this.geometryInstances.clear()
    this.materialInstances.clear()
    this.resourceOwners.clear()
  }
}

export const assetCache = new AssetCache()
