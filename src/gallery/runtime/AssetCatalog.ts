import type { MuseumRoomSceneId } from './SceneResidencyManager'
import assetManifest from './manifest.json'
import ktx2Manifest from './ktx2Manifest.json'

const CDN_BASE_URL = (
  (typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_CDN_BASE_URL) ||
  ''
).replace(/\/+$/, '')

export const ASSET_MANIFEST_VERSION = '2026.12.1'

export type AssetCategory = 'glb' | 'pbr-set' | 'hdri' | 'texture' | 'archive' | 'video'
export type AssetCompression = 'meshopt+webp' | 'meshopt+ktx2' | 'webp' | 'png' | 'ktx2+basis' | 'hdr' | 'exr' | 'jpg' | 'mp4'
export type ResolutionTier = 'hero' | 'architecture' | 'secondary' | 'distant'

export interface ResolutionPolicyRule {
  tier: ResolutionTier
  maxDimensionPx: number
  preferredFormat: AssetCompression
  fallbackFormat: AssetCompression
  rationale: string
}

export const ASSET_RESOLUTION_POLICY: Record<ResolutionTier, ResolutionPolicyRule> = {
  hero: {
    tier: 'hero',
    maxDimensionPx: 2048,
    preferredFormat: 'meshopt+webp',
    fallbackFormat: 'webp',
    rationale: 'Close-up exhibits and primary historical documents retain high detail up to 2K.',
  },
  architecture: {
    tier: 'architecture',
    maxDimensionPx: 2048,
    preferredFormat: 'ktx2+basis',
    fallbackFormat: 'webp',
    rationale: 'Large floor/wall surfaces use 1K-2K tiled maps; 4K maps (>2MB) flagged for KTX2/2K downscale.',
  },
  secondary: {
    tier: 'secondary',
    maxDimensionPx: 1024,
    preferredFormat: 'ktx2+basis',
    fallbackFormat: 'webp',
    rationale: 'Trim, brass accents, walnut cabinetry, and secondary props use 512px-1K maps.',
  },
  distant: {
    tier: 'distant',
    maxDimensionPx: 512,
    preferredFormat: 'ktx2+basis',
    fallbackFormat: 'webp',
    rationale: 'Distant ceiling/backdrop elements use <=512px or procedural/flat shading.',
  },
}

export interface AssetCatalogEntry {
  id: string
  url: string
  /** Optional KTX2 Basis Universal URI when transcoded asset is deployed */
  ktx2Url?: string
  category: AssetCategory
  owner: MuseumRoomSceneId | 'shared'
  sharedWith: MuseumRoomSceneId[]
  estimatedSizeKB: number
  compression: AssetCompression
  resolutionTier: ResolutionTier
  qualityVariants: {
    high: string
    medium: string
    low: string
  }
  priority: 1 | 2 | 3 | 4
  essential: boolean
}

/**
 * Appends stable manifest version query parameter for predictable cache invalidation
 * on mutable public/ assets while keeping Vite-hashed /assets/* URLs untouched.
 */
export function getVersionedAssetUrl(url: string): string {
  if (!url.startsWith('/')) return url
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}v=${ASSET_MANIFEST_VERSION}`
}

/**
 * Resolves a logical asset path (e.g. `/assets/patung_kuda.glb`) via `manifest.json`
 * when a CDN (`VITE_CDN_BASE_URL` or full URL in manifest) is active, or falls back
 * to the local versioned `public/` URL.
 */
export function resolveAssetUrl(logicalUrl: string): string {
  const mapped = (assetManifest as Record<string, string>)[logicalUrl]
  if (mapped) {
    if (mapped.startsWith('http://') || mapped.startsWith('https://')) {
      return mapped
    }
    if (CDN_BASE_URL) {
      return `${CDN_BASE_URL}${mapped.startsWith('/') ? '' : '/'}${mapped}`
    }
  }
  return getVersionedAssetUrl(logicalUrl)
}

export function getCatalogAssetUrl(id: keyof typeof PILOT_ASSET_CATALOG): string {
  const entry = PILOT_ASSET_CATALOG[id]
  return entry ? resolveAssetUrl(entry.url) : ''
}

type Ktx2Entry =
  | string
  | {
      url?: string
      variants?: {
        low?: { url: string; bytes?: number }
        mid?: { url: string; bytes?: number }
        high?: { url: string; bytes?: number }
      }
    }

/**
 * Menghitung total byte jalur kritis (Atrium KTX2 + Basis + Avatar + Patung LOD + HDRI)
 * dari manifest sesuai tier kualitas untuk progress bar berbobot byte (O-3).
 */
export function getKtx2VariantBytes(ktx2Url: string): number {
  for (const entry of Object.values(ktx2Manifest as Record<string, Ktx2Entry>)) {
    if (typeof entry === 'object' && entry.variants) {
      for (const v of Object.values(entry.variants)) {
        if (v?.url === ktx2Url && typeof v.bytes === 'number') {
          return v.bytes
        }
      }
    }
  }
  return 250_000
}

export function getCriticalPathBytesForTier(tier: 'low' | 'medium' | 'high'): number {
  let ktx2Bytes = 0
  for (const [logical, entry] of Object.entries(ktx2Manifest as Record<string, Ktx2Entry>)) {
    if (!logical.includes('/atrium-')) continue
    if (tier === 'low' && !logical.includes('/color.')) continue
    if (typeof entry === 'object' && entry.variants) {
      const v =
        tier === 'low'
          ? entry.variants.low
          : tier === 'medium'
            ? entry.variants.mid ?? entry.variants.high
            : entry.variants.high
      ktx2Bytes += v?.bytes ?? (tier === 'low' ? 60_000 : 450_000)
    } else {
      ktx2Bytes += tier === 'low' ? 60_000 : 580_000
    }
  }
  const basisBytes = 584_862
  const avatarBytes = 1_615_616
  const statueBytes = tier === 'low' ? 289_644 : tier === 'medium' ? 400_392 : 1_015_440
  const hdriBytes = tier === 'low' ? 0 : 1_369_633
  return ktx2Bytes + basisBytes + avatarBytes + statueBytes + hdriBytes
}

export const PILOT_ASSET_CATALOG: Record<string, AssetCatalogEntry> = {
  // === Main Atrium Hero & Secondary GLB Assets ===
  'atrium-statue-diponegoro': {
    id: 'atrium-statue-diponegoro',
    url: '/assets/patung_kuda.glb',
    category: 'glb',
    owner: 'main-atrium',
    sharedWith: [],
    estimatedSizeKB: 600.6,
    compression: 'meshopt+webp',
    resolutionTier: 'hero',
    qualityVariants: {
      high: '/assets/patung_kuda.glb',
      medium: '/assets/patung_kuda.glb',
      low: '/assets/patung_kuda.glb',
    },
    priority: 2,
    essential: false,
  },
  'atrium-clock': {
    id: 'atrium-clock',
    url: '/assets/jam.glb',
    category: 'glb',
    owner: 'main-atrium',
    sharedWith: [],
    estimatedSizeKB: 358.9,
    compression: 'meshopt+webp',
    resolutionTier: 'secondary',
    qualityVariants: {
      high: '/assets/jam.glb',
      medium: '/assets/jam.glb',
      low: 'hidden',
    },
    priority: 3,
    essential: false,
  },
  'atrium-hdri-hdr': {
    id: 'atrium-hdri-hdr',
    url: '/textures/hdri/sculpture_exhibition_1k.hdr',
    category: 'hdri',
    owner: 'main-atrium',
    sharedWith: [],
    estimatedSizeKB: 1337.5,
    compression: 'hdr',
    resolutionTier: 'architecture',
    qualityVariants: {
      high: '/textures/hdri/sculpture_exhibition_1k.hdr',
      medium: '/textures/hdri/sculpture_exhibition_1k.hdr',
      low: 'disabled',
    },
    priority: 2,
    essential: false,
  },

  // === Main Atrium PBR Material Sets (Representative Pilot) ===
  'pbr-atrium-marble-floor': {
    id: 'pbr-atrium-marble-floor',
    url: '/textures/pbr/atrium-marble-floor/color.webp',
    category: 'pbr-set',
    owner: 'main-atrium',
    sharedWith: [],
    estimatedSizeKB: 6116.1,
    compression: 'webp',
    resolutionTier: 'architecture',
    qualityVariants: {
      high: '/textures/pbr/atrium-marble-floor/color.webp',
      medium: '/textures/pbr/atrium-marble-floor/color.webp',
      low: 'flat-color-fallback',
    },
    priority: 1,
    essential: true,
  },
  'pbr-atrium-travertine-secondary': {
    id: 'pbr-atrium-travertine-secondary',
    url: '/textures/pbr/atrium-travertine-secondary/color.webp',
    category: 'pbr-set',
    owner: 'shared',
    sharedWith: ['main-atrium', 'yayasan-pendiri'],
    estimatedSizeKB: 1850,
    compression: 'webp',
    resolutionTier: 'architecture',
    qualityVariants: {
      high: '/textures/pbr/atrium-travertine-secondary/color.webp',
      medium: '/textures/pbr/atrium-travertine-secondary/color.webp',
      low: 'flat-color-fallback',
    },
    priority: 1,
    essential: true,
  },
  'pbr-atrium-walnut': {
    id: 'pbr-atrium-walnut',
    url: '/textures/pbr/atrium-walnut/color.webp',
    category: 'pbr-set',
    owner: 'shared',
    sharedWith: ['main-atrium', 'yayasan-pendiri'],
    estimatedSizeKB: 2749.4,
    compression: 'webp',
    resolutionTier: 'secondary',
    qualityVariants: {
      high: '/textures/pbr/atrium-walnut/color.webp',
      medium: '/textures/pbr/atrium-walnut/color.webp',
      low: 'flat-color-fallback',
    },
    priority: 2,
    essential: false,
  },

  // === Room 01 (yayasan-pendiri) Pilot Asset Set ===
  'pbr-subroom-slate-floor': {
    id: 'pbr-subroom-slate-floor',
    url: '/textures/pbr/subroom-slate-floor/color.webp',
    category: 'pbr-set',
    owner: 'yayasan-pendiri',
    sharedWith: ['penegerian-soekarno', 'rektorat-pimpinan', 'pembangunan-kampus', 'muladi-dome'],
    estimatedSizeKB: 3468.8,
    compression: 'webp',
    resolutionTier: 'architecture',
    qualityVariants: {
      high: '/textures/pbr/subroom-slate-floor/color.webp',
      medium: '/textures/pbr/subroom-slate-floor/color.webp',
      low: 'flat-color-fallback',
    },
    priority: 1,
    essential: true,
  },
  'pbr-subroom-concrete-charcoal': {
    id: 'pbr-subroom-concrete-charcoal',
    url: '/textures/pbr/subroom-concrete-charcoal/color.webp',
    category: 'pbr-set',
    owner: 'yayasan-pendiri',
    sharedWith: ['penegerian-soekarno', 'rektorat-pimpinan', 'pembangunan-kampus', 'muladi-dome'],
    estimatedSizeKB: 1850,
    compression: 'webp',
    resolutionTier: 'architecture',
    qualityVariants: {
      high: '/textures/pbr/subroom-concrete-charcoal/color.webp',
      medium: '/textures/pbr/subroom-concrete-charcoal/color.webp',
      low: 'flat-color-fallback',
    },
    priority: 1,
    essential: true,
  },
  'pbr-subroom-marble-black': {
    id: 'pbr-subroom-marble-black',
    url: '/textures/pbr/subroom-marble-black/color.webp',
    category: 'pbr-set',
    owner: 'yayasan-pendiri',
    sharedWith: ['penegerian-soekarno', 'rektorat-pimpinan', 'pembangunan-kampus', 'muladi-dome'],
    estimatedSizeKB: 2100,
    compression: 'webp',
    resolutionTier: 'architecture',
    qualityVariants: {
      high: '/textures/pbr/subroom-marble-black/color.webp',
      medium: '/textures/pbr/subroom-marble-black/color.webp',
      low: 'flat-color-fallback',
    },
    priority: 1,
    essential: true,
  },
  'pbr-subroom-brass-antique': {
    id: 'pbr-subroom-brass-antique',
    url: '/textures/pbr/subroom-brass-antique/color.webp',
    category: 'pbr-set',
    owner: 'yayasan-pendiri',
    sharedWith: ['penegerian-soekarno', 'rektorat-pimpinan', 'pembangunan-kampus', 'muladi-dome'],
    estimatedSizeKB: 950,
    compression: 'webp',
    resolutionTier: 'secondary',
    qualityVariants: {
      high: '/textures/pbr/subroom-brass-antique/color.webp',
      medium: '/textures/pbr/subroom-brass-antique/color.webp',
      low: 'flat-color-fallback',
    },
    priority: 2,
    essential: false,
  },
  'emblem-undip': {
    id: 'emblem-undip',
    url: '/textures/undip-emblem.png',
    category: 'texture',
    owner: 'shared',
    sharedWith: ['main-atrium', 'yayasan-pendiri'],
    estimatedSizeKB: 120,
    compression: 'png',
    resolutionTier: 'hero',
    qualityVariants: {
      high: '/textures/undip-emblem.png',
      medium: '/textures/undip-emblem.png',
      low: '/textures/undip-emblem.png',
    },
    priority: 2,
    essential: false,
  },
  'archive-akta-notaris-1': {
    id: 'archive-akta-notaris-1',
    url: '/assets/archives/akta_notaris_page_1.webp',
    category: 'archive',
    owner: 'yayasan-pendiri',
    sharedWith: [],
    estimatedSizeKB: 109.1,
    compression: 'webp',
    resolutionTier: 'hero',
    qualityVariants: {
      high: '/assets/archives/akta_notaris_page_1.webp',
      medium: '/assets/archives/akta_notaris_page_1.webp',
      low: '/assets/archives/akta_notaris_page_1.webp',
    },
    priority: 3,
    essential: false,
  },
  'archive-sk-mendikbud-1': {
    id: 'archive-sk-mendikbud-1',
    url: '/assets/archives/sk_mendikbud_page_1.webp',
    category: 'archive',
    owner: 'yayasan-pendiri',
    sharedWith: [],
    estimatedSizeKB: 103.9,
    compression: 'webp',
    resolutionTier: 'hero',
    qualityVariants: {
      high: '/assets/archives/sk_mendikbud_page_1.webp',
      medium: '/assets/archives/sk_mendikbud_page_1.webp',
      low: '/assets/archives/sk_mendikbud_page_1.webp',
    },
    priority: 3,
    essential: false,
  },
  'archive-pp7-1961-1': {
    id: 'archive-pp7-1961-1',
    url: '/assets/archives/pp7_1961_page_1.webp',
    category: 'archive',
    owner: 'yayasan-pendiri',
    sharedWith: [],
    estimatedSizeKB: 216.0,
    compression: 'webp',
    resolutionTier: 'hero',
    qualityVariants: {
      high: '/assets/archives/pp7_1961_page_1.webp',
      medium: '/assets/archives/pp7_1961_page_1.webp',
      low: '/assets/archives/pp7_1961_page_1.webp',
    },
    priority: 3,
    essential: false,
  },
}
