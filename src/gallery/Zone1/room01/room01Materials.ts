import * as THREE from 'three'
import { assetCache } from '../cache'
import { QUALITY } from '../../graphics/MaterialLibrary'

export interface Room01PBRMaterials {
  floorBase: THREE.MeshStandardMaterial
  floorAisle: THREE.MeshStandardMaterial
  floorBorder: THREE.MeshStandardMaterial
  stoneLight: THREE.MeshStandardMaterial
  stoneWarm: THREE.MeshStandardMaterial
  stoneMid: THREE.MeshStandardMaterial
  wallField: THREE.MeshStandardMaterial
  wallRecess: THREE.MeshStandardMaterial
  walnutPanel: THREE.MeshStandardMaterial
  walnutCase: THREE.MeshStandardMaterial
  plinthDark: THREE.MeshStandardMaterial
  plinthMid: THREE.MeshStandardMaterial
  ceilingSoffit: THREE.MeshStandardMaterial
  ceilingTray: THREE.MeshStandardMaterial
  ceilingSlot: THREE.MeshStandardMaterial
  accentMutedBrass: THREE.MeshStandardMaterial
  glassBlockout: THREE.Material
}

/**
 * Phase 03 — Realistic PBR Material Palette for Room 01.
 * Uses cached 2K CC0 ambientCG & Poly Haven texture sets via assetCache.getPBRMaterial:
 * - Main Walls: Warm Charcoal Concrete (Concrete036, 2K)
 * - Floor: Polished Dark Slate (Poly Haven Slate Floor, 2K + AO)
 * - Selected Panels & Cabinetry: Dark Walnut (Wood084A, 2K)
 * - Hero Podiums & Baseboards: Black Marble (Marble013, 2K)
 * - Architectural Stone & Reliefs: Refined Travertine/Limestone (Travertine007, 2K + AO)
 * - Ceiling & Coffer Trays: Architectural Plaster (Plaster001, 2K)
 * - Accents: Antique Brass (Metal048A, 2K + Metalness)
 * - Display Cases: MeshPhysicalMaterial glass (with Low Quality fallback)
 */
export function getRoom01PBRMaterials(): Room01PBRMaterials {
  return {
    // 1. Floor — Polished Black Veined Marble (Marble013, 2K)
    floorBase: assetCache.getPBRMaterial('r1-p3-floor-marble-black', 'subroom-marble-black', {
      color: '#ffffff',
      repeat: [5, 7], // ~4m x 4m real-world slab rhythm across 20m x 28m
      roughness: 0.24,
      metalness: 0.0,
      normalScale: 0.20,
      envMapIntensity: 0.62,
    }),
    floorAisle: assetCache.getPBRMaterial('r1-p3-floor-runner-marble', 'subroom-marble-black', {
      color: '#e2e5ea',
      repeat: [1.5, 6],
      roughness: 0.20,
      metalness: 0.0,
      normalScale: 0.16,
      envMapIntensity: 0.65,
    }),
    floorBorder: assetCache.getPBRMaterial('r1-p3-floor-border', 'atrium-travertine-secondary', {
      color: '#c9b796',
      repeat: [2, 6],
      roughness: 0.34,
      metalness: 0.0,
      normalScale: 0.16,
      envMapIntensity: 0.55,
    }),

    // 2. Main Walls — Warm Charcoal Concrete (Concrete036, 2K)
    wallField: assetCache.getPBRMaterial('r1-p3-wall-concrete', 'subroom-concrete-charcoal', {
      color: '#a8abb0',
      repeat: [7, 2],
      roughness: 0.84,
      metalness: 0.0,
      normalScale: 0.32,
      envMapIntensity: 0.35,
    }),
    wallRecess: assetCache.getPBRMaterial('r1-p3-wall-recess', 'subroom-concrete-charcoal', {
      color: '#85888e',
      repeat: [2, 2],
      roughness: 0.86,
      metalness: 0.0,
      normalScale: 0.28,
      envMapIntensity: 0.32,
    }),

    // 3. Classical Stone — Pilasters, Capitals, Archivolts, Cornices (Travertine007, 2K + AO)
    stoneLight: assetCache.getPBRMaterial('r1-p3-stone-light', 'atrium-travertine-secondary', {
      color: '#d8d0c3',
      repeat: [1.5, 3],
      roughness: 0.74,
      metalness: 0.0,
      normalScale: 0.34,
      envMapIntensity: 0.40,
      ao: true,
      aoMapIntensity: 0.28,
    }),
    stoneWarm: assetCache.getPBRMaterial('r1-p3-stone-warm', 'atrium-travertine-secondary', {
      color: '#c4bcb0',
      repeat: [2, 2],
      roughness: 0.76,
      metalness: 0.0,
      normalScale: 0.32,
      envMapIntensity: 0.38,
    }),
    stoneMid: assetCache.getPBRMaterial('r1-p3-stone-mid', 'atrium-travertine-secondary', {
      color: '#918c84',
      repeat: [6, 1],
      roughness: 0.80,
      metalness: 0.0,
      normalScale: 0.30,
      envMapIntensity: 0.35,
    }),

    // 4. Dark Walnut — Recessed Panels, Cabinetry & Info Frames (Wood084A, 2K)
    walnutPanel: assetCache.getPBRMaterial('r1-p3-walnut-panel', 'atrium-walnut', {
      color: '#b89c86',
      repeat: [1.5, 2],
      roughness: 0.48,
      metalness: 0.0,
      normalScale: 0.34,
      envMapIntensity: 0.42,
    }),
    walnutCase: assetCache.getPBRMaterial('r1-p3-walnut-case', 'atrium-walnut', {
      color: '#a68a74',
      repeat: [2, 1],
      roughness: 0.46,
      metalness: 0.0,
      normalScale: 0.32,
      envMapIntensity: 0.44,
    }),

    // 5. Black Marble — Hero Exhibition Podiums, Baseboards & Dado Plinths (Marble013, 2K)
    plinthDark: assetCache.getPBRMaterial('r1-p3-marble-black', 'subroom-marble-black', {
      color: '#e2e4e8',
      repeat: [2, 1.5],
      roughness: 0.28,
      metalness: 0.0,
      normalScale: 0.18,
      envMapIntensity: 0.62,
    }),
    plinthMid: assetCache.getPBRMaterial('r1-p3-marble-black-matte', 'subroom-marble-black', {
      color: '#c8ccd2',
      repeat: [3, 1],
      roughness: 0.42,
      metalness: 0.0,
      normalScale: 0.22,
      envMapIntensity: 0.48,
    }),

    // 6. Ceiling — Architectural Plaster (Plaster001, 2K) & Bronze Track Slots (Metal013)
    ceilingSoffit: assetCache.getPBRMaterial('r1-p3-ceil-soffit', 'atrium-plaster', {
      color: '#e2dcd2',
      repeat: [6, 8],
      roughness: 0.88,
      metalness: 0.0,
      normalScale: 0.22,
      envMapIntensity: 0.28,
    }),
    ceilingTray: assetCache.getPBRMaterial('r1-p3-ceil-tray', 'atrium-plaster', {
      color: '#aba59c',
      repeat: [5, 7],
      roughness: 0.90,
      metalness: 0.0,
      normalScale: 0.24,
      envMapIntensity: 0.25,
    }),
    ceilingSlot: assetCache.getPBRMaterial('r1-p3-ceil-slot', 'atrium-bronze-dark', {
      color: '#423c36',
      repeat: [1, 6],
      roughness: 0.52,
      metalness: 0.82,
      metalnessMap: true,
      normalScale: 0.20,
      envMapIntensity: 0.50,
    }),

    // 7. Antique Brass Accents (Metal048A, 2K + Metalness)
    accentMutedBrass: assetCache.getPBRMaterial('r1-p3-antique-brass', 'subroom-brass-antique', {
      color: '#d8c59e',
      repeat: [1.5, 1.5],
      roughness: 0.36,
      metalness: 0.88,
      metalnessMap: true,
      normalScale: 0.24,
      envMapIntensity: 0.72,
    }),

    // 8. Glass Display Cases — Physically Based Clearcoat Glass (avoids heavy extra transmission pass)
    glassBlockout: QUALITY.current.physicalMaterials
      ? assetCache.getMaterial(
          'r1-p6-glass-physical',
          () =>
            new THREE.MeshPhysicalMaterial({
              color: '#e8f0f2',
              roughness: 0.08,
              metalness: 0.05,
              ior: 1.5,
              reflectivity: 0.85,
              clearcoat: 1.0,
              clearcoatRoughness: 0.08,
              transparent: true,
              opacity: 0.24,
              envMapIntensity: 0.75,
              depthWrite: false,
            }),
        )
      : assetCache.getMaterial(
          'r1-p3-glass-low',
          () =>
            new THREE.MeshStandardMaterial({
              color: '#cfd8df',
              transparent: true,
              opacity: 0.22,
              roughness: 0.15,
              metalness: 0.05,
              depthWrite: false,
            }),
        ),
  }
}

/** Backwards-compatible alias for Phase 02 callers */
export const getRoom01NeutralMaterials = getRoom01PBRMaterials
