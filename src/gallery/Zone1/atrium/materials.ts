import * as THREE from 'three'
import { assetCache } from '../cache'

/**
 * Centralized PBR Material Palette for the Grand Museum Atrium (Phase 03).
 * Uses authentic CC0 ambientCG 2K/4K texture sets via assetCache.getPBRMaterial
 * with real-world meter-calibrated UV repeat tiling, controlled roughness,
 * restrained normal intensities, and zero plastic/over-glossy stone response.
 */
export function getAtriumPBRMaterials() {
  return {
    // 1. Primary Architectural Stone — Warm Ivory Travertine (Travertine001, 4K)
    travertineColumn: assetCache.getPBRMaterial('atr-pbr-travertine-col', 'atrium-travertine-primary', {
      color: '#f2ece2',
      repeat: [2, 3],
      roughness: 0.72,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.42,
      envMapIntensity: 0.45,
      ao: true,
      aoMapIntensity: 0.32,
    }),
    travertineCapital: assetCache.getPBRMaterial('atr-pbr-travertine-cap', 'atrium-travertine-primary', {
      color: '#f4efe6',
      repeat: [1, 1],
      roughness: 0.76,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.35,
      envMapIntensity: 0.40,
    }),
    travertineEntablature: assetCache.getPBRMaterial('atr-pbr-travertine-entab', 'atrium-travertine-primary', {
      color: '#efe8dd',
      repeat: [1, 1],
      roughness: 0.76,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.38,
      envMapIntensity: 0.42,
    }),
    travertineArch: assetCache.getPBRMaterial('atr-pbr-travertine-arch', 'atrium-travertine-primary', {
      color: '#efe8dd',
      repeat: [1, 1],
      roughness: 0.76,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.38,
      envMapIntensity: 0.42,
    }),
    travertineDoor: assetCache.getPBRMaterial('atr-pbr-travertine-door', 'atrium-travertine-primary', {
      color: '#f0e9df',
      repeat: [1, 1],
      roughness: 0.74,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.38,
      envMapIntensity: 0.44,
    }),

    // 2. Secondary Architectural Stone — Warm Limestone / Travertine007 (2K)
    limestoneWall: assetCache.getPBRMaterial('atr-pbr-limestone-wall', 'atrium-travertine-secondary', {
      color: '#ede6db',
      repeat: [1, 1],
      roughness: 0.84,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.36,
      envMapIntensity: 0.35,
      ao: true,
      aoMapIntensity: 0.28,
    }),
    limestoneTrim: assetCache.getPBRMaterial('atr-pbr-limestone-trim', 'atrium-travertine-secondary', {
      color: '#f2ece2',
      repeat: [1, 1],
      roughness: 0.78,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.34,
      envMapIntensity: 0.38,
    }),
    limestoneBalustrade: assetCache.getPBRMaterial('atr-pbr-limestone-bal', 'atrium-travertine-secondary', {
      color: '#efe8dd',
      repeat: [1, 1],
      roughness: 0.76,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.32,
      envMapIntensity: 0.38,
    }),

    // 3. Refined Marble — Main Floor, Stair Treads & Medallion (4K & 2K)
    marbleFloor: assetCache.getPBRMaterial('atr-pbr-marble-floor', 'atrium-marble-floor', {
      color: '#f3ede3',
      repeat: [11, 14], // ~4m x 4m real-world slab rhythm across 45m x 55m
      roughness: 0.34,
      metalness: 0.0,
      normalScale: 0.16,
      envMapIntensity: 0.55,
    }),
    marbleTread: assetCache.getPBRMaterial('atr-pbr-marble-tread', 'atrium-marble-floor', {
      color: '#f4efe6',
      repeat: [2, 1],
      roughness: 0.38,
      metalness: 0.0,
      normalScale: 0.16,
      envMapIntensity: 0.50,
    }),
    marbleEmperador: assetCache.getPBRMaterial('atr-pbr-marble-emperador', 'atrium-marble-emperador', {
      color: '#ffffff',
      repeat: [6, 8],
      roughness: 0.28,
      metalness: 0.0,
      normalScale: 0.18,
      envMapIntensity: 0.58,
    }),
    marbleEmperadorMedallion: assetCache.getPBRMaterial('atr-pbr-marble-emp-med', 'atrium-marble-emperador', {
      color: '#ffffff',
      repeat: [3, 3],
      roughness: 0.26,
      metalness: 0.0,
      normalScale: 0.18,
      envMapIntensity: 0.60,
    }),
    marbleAccent: assetCache.getPBRMaterial('atr-pbr-marble-accent', 'atrium-marble-accent', {
      color: '#efe8dd',
      repeat: [1, 1],
      roughness: 0.44,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.22,
      envMapIntensity: 0.48,
    }),
    marblePedestal: assetCache.getPBRMaterial('atr-pbr-marble-ped', 'atrium-marble-accent', {
      color: '#ded5c7',
      repeat: [1, 1],
      roughness: 0.54,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.26,
      envMapIntensity: 0.42,
    }),

    // 4. Architectural Plaster — Vaulted Ceiling, Coffers, Rosettes & Wall Recesses (2K)
    plasterCeiling: assetCache.getPBRMaterial('atr-pbr-plaster-ceil', 'atrium-plaster', {
      color: '#f2ece2',
      repeat: [1, 1],
      roughness: 0.90,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.20,
      envMapIntensity: 0.25,
    }),
    plasterOrnament: assetCache.getPBRMaterial('atr-pbr-plaster-orn', 'atrium-plaster', {
      color: '#f5f0e7',
      repeat: [1, 1],
      roughness: 0.86,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.22,
      envMapIntensity: 0.28,
    }),
    plasterWallRecess: assetCache.getPBRMaterial('atr-pbr-plaster-wall', 'atrium-plaster', {
      color: '#e6dfd3',
      repeat: [1, 1],
      roughness: 0.88,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.20,
      envMapIntensity: 0.28,
    }),

    // 5. Restrained Antique Bronze & Aged Brass (2K)
    bronzeDark: assetCache.getPBRMaterial('atr-pbr-bronze-dark', 'atrium-bronze-dark', {
      color: '#5a5047',
      repeat: [1, 1],
      roughness: 0.46,
      metalness: 0.88,
      normalScale: 0.24,
      envMapIntensity: 0.85,
      metalnessMap: true,
    }),
    brassAged: assetCache.getPBRMaterial('atr-pbr-brass-aged', 'atrium-brass-aged', {
      color: '#c9ae79',
      repeat: [1, 1],
      roughness: 0.36,
      metalness: 0.92,
      normalScale: 0.22,
      envMapIntensity: 0.90,
      metalnessMap: true,
    }),

    // 6. Selective Dark Walnut Wood (2K)
    walnutWood: assetCache.getPBRMaterial('atr-pbr-walnut', 'atrium-walnut', {
      color: '#ffffff',
      repeat: [1, 1],
      roughness: 0.48,
      metalness: 0.0,
      normalScale: 0.38,
      envMapIntensity: 0.45,
      ao: true,
      aoMapIntensity: 0.30,
    }),

    // 7. Subtle Navy Scagliola Stone Accent (Medallion Core)
    navyScagliola: assetCache.getPBRMaterial('atr-pbr-navy-scag', 'atrium-marble-accent', {
      color: '#344966',
      repeat: [2, 2],
      roughness: 0.38,
      metalness: 0.0,
      roughnessMap: false,
      normalScale: 0.16,
      envMapIntensity: 0.50,
    }),

    // 8. Architectural Skylight Glass (Standard transparent PBR)
    skylightGlass: assetCache.getMaterial('atr-pbr-skylight-glass', () =>
      new THREE.MeshStandardMaterial({
        color: '#dceaf6',
        transparent: true,
        opacity: 0.30,
        roughness: 0.08,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    ),
  }
}
