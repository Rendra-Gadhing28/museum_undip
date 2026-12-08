import * as THREE from 'three'
import { assetCache, type PBRTextureType } from '../Zone1/cache'
import { QUALITY } from '../graphics'
import { ZONE3_PALETTE } from './layout'

export interface Zone3MaterialSet {
  mainFloor: THREE.MeshStandardMaterial        // Fabric Navy (fabric-velvet)
  stageFloor: THREE.MeshStandardMaterial       // Dark Granite (granite-dark)
  mainWalls: THREE.MeshStandardMaterial        // Dark Fabric (zona3-fabric-dark / Fabric039)
  sideWallPanels: THREE.MeshStandardMaterial   // Dark Walnut (zona2-wood)
  screenFrame: THREE.MeshStandardMaterial      // Dark Wood Frame (wood-dark)
  auditoriumSeats: THREE.MeshStandardMaterial  // Navy Fabric (fabric-velvet)
  acousticPanels: THREE.MeshStandardMaterial   // Dark Fabric Acoustic (zona3-fabric-dark)
  decorativeStone: THREE.MeshStandardMaterial  // Dark Stone Pilasters (granite-dark)
  antiqueBrass: THREE.MeshStandardMaterial     // Antique Brass accents
  aisleGoldGlow: THREE.MeshStandardMaterial    // Warm gold aisle step strips
}

function getSlotMaterial(
  key: string,
  fallbackType: PBRTextureType,
  options: {
    color: string
    repeat?: [number, number]
    roughness: number
    metalness?: number
    normalScale?: number
    envMapIntensity?: number
  },
): THREE.MeshStandardMaterial {
  const mat = assetCache.getPBRMaterial(key, fallbackType, {
    color: options.color,
    repeat: options.repeat,
    roughness: options.roughness,
    metalness: options.metalness ?? 0.04,
    normalScale: options.normalScale ?? 0.25,
  })
  if (options.envMapIntensity !== undefined) {
    mat.envMapIntensity = options.envMapIntensity
  }
  return mat
}

/**
 * Zone 3 Dark Theater Material Registry:
 * - Main Floor: Fabric Navy (public/textures/pbr/fabric-velvet)
 * - Main Walls & Acoustic Ceiling: Fabric Gelap (Fabric039 -> public/textures/pbr/zona3-fabric-dark)
 * - Stage & Decorative Stone: Dark Granite (public/textures/pbr/granite-dark)
 * - Wainscoting & Screen Frame: Dark Wood (public/textures/pbr/zona2-wood & wood-dark)
 * - Curved Screen remains strictly non-reflective (envMapIntensity = 0)
 */
export function getZone3Materials(): Zone3MaterialSet {
  const isHigh = QUALITY.current.physicalMaterials

  return {
    // 1. Main floor -> Fabric Navy
    mainFloor: getSlotMaterial('z3-floor-fabric-navy', 'fabric-velvet', {
      color: '#283f5c',
      repeat: [12, 14],
      roughness: 0.92,
      metalness: 0.02,
      normalScale: 0.35,
      envMapIntensity: 0.06,
    }),

    // 2. Stage floor -> Dark Granite
    stageFloor: getSlotMaterial('z3-stage-granite-dark', 'granite-dark', {
      color: '#464952',
      repeat: [4, 4],
      roughness: 0.34,
      metalness: 0.08,
      normalScale: 0.25,
      envMapIntensity: isHigh ? 0.45 : 0,
    }),

    // 3. Main walls -> Fabric Gelap (Fabric039_1K-JPG optimized WebP)
    mainWalls: getSlotMaterial('z3-walls-fabric-dark', 'zona3-fabric-dark', {
      color: '#5c606b',
      repeat: [10, 4],
      roughness: 0.92,
      metalness: 0.02,
      normalScale: 0.32,
      envMapIntensity: 0.06,
    }),

    // 4. Side wall panels -> Dark Walnut
    sideWallPanels: getSlotMaterial('z3-wood-084a', 'zona2-wood', {
      color: '#8f715b',
      repeat: [6, 2],
      roughness: 0.48,
      metalness: 0.04,
      normalScale: 0.32,
      envMapIntensity: isHigh ? 0.25 : 0,
    }),

    // 5. Screen frame -> Dark Wood
    screenFrame: getSlotMaterial('z3-wood-020', 'wood-dark', {
      color: '#6b4d3a',
      repeat: [3, 2],
      roughness: 0.45,
      metalness: 0.05,
      normalScale: 0.35,
      envMapIntensity: isHigh ? 0.25 : 0,
    }),

    // 6. Auditorium seats -> Deep Navy Fabric
    auditoriumSeats: getSlotMaterial('z3-fabric-084', 'fabric-velvet', {
      color: '#345273',
      repeat: [2, 2],
      roughness: 0.9,
      metalness: 0.02,
      normalScale: 0.28,
      envMapIntensity: 0.08,
    }),

    // 7. Acoustic ceiling panels -> Fabric Gelap (Fabric039)
    acousticPanels: getSlotMaterial('z3-ceil-fabric-dark', 'zona3-fabric-dark', {
      color: '#3b3e47',
      repeat: [8, 8],
      roughness: 0.94,
      metalness: 0.02,
      normalScale: 0.28,
      envMapIntensity: 0.05,
    }),

    // 8. Decorative stone pilasters -> Dark Granite
    decorativeStone: getSlotMaterial('z3-pilaster-granite-dark', 'granite-dark', {
      color: '#52555e',
      repeat: [2, 4],
      roughness: 0.54,
      metalness: 0.05,
      normalScale: 0.26,
      envMapIntensity: isHigh ? 0.22 : 0,
    }),

    // Antique Brass hardware & architectural trim
    antiqueBrass: getSlotMaterial('z3-antique-brass', 'metal-gold', {
      color: ZONE3_PALETTE.antiqueGold,
      repeat: [2, 2],
      roughness: 0.32,
      metalness: 0.86,
      normalScale: 0.22,
      envMapIntensity: isHigh ? 0.85 : 0.2,
    }),

    // Warm gold aisle step illumination
    aisleGoldGlow: assetCache.getMaterial('z3-aisle-gold-glow', () =>
      new THREE.MeshStandardMaterial({
        color: '#ffe0a3',
        emissive: '#e5b85c',
        emissiveIntensity: 1.85,
        roughness: 0.35,
        metalness: 0.1,
        envMapIntensity: 0,
      }),
    ),
  }
}
