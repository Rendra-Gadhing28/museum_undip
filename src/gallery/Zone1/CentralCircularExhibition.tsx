import { useMemo } from 'react'
import * as THREE from 'three'
import { assetCache } from './cache'
import { ROOM02_FOOTPRINTS } from './room02Layout'

function createIslandLatheGeometry(
  points: Array<[number, number]>,
  segments = 64,
): THREE.BufferGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(r, y))
  const geom = new THREE.LatheGeometry(vecs, segments)
  geom.computeVertexNormals()
  return geom
}

/**
 * CentralCircularExhibition (Phase 02.6):
 * Sculptural Circular Heritage Exhibition Island pada pusat Room 02 ([0, 0, 0]).
 * - Radius luar: 2.60m (diameter 5.20m), tinggi maksimal: 0.92m (< 1.15m batas sightline)
 * - 4 lapisan komposisi: Lower Foundation, Middle Exhibition Band, Upper Display Surface, & Selective Bronze Details.
 */
export function CentralCircularExhibition() {
  const center = ROOM02_FOOTPRINTS.centralCircularExhibition.center
  const outerR = ROOM02_FOOTPRINTS.centralCircularExhibition.outerRadius // 2.60m

  const mats = useMemo(() => {
    return {
      darkBronze: assetCache.getPBRMaterial('r2-hero-dark-bronze', 'atrium-bronze-dark', {
        color: '#3b3026',
        repeat: [1, 1],
        roughness: 0.48,
        metalness: 0.72,
        normalScale: 0.25,
        envMapIntensity: 0.42,
      }),
      neutralStone: assetCache.getPBRMaterial('r2-hero-neutral-stone', 'atrium-travertine-secondary', {
        color: '#ded5c7',
        repeat: [3, 2],
        roughness: 0.85,
        metalness: 0.0,
        roughnessMap: false,
        normalScale: 0.3,
        envMapIntensity: 0.32,
      }),
      displayStone: assetCache.getPBRMaterial('r2-hero-limestone', 'atrium-travertine-primary', {
        color: '#efe8dc',
        repeat: [4, 2],
        roughness: 0.82,
        metalness: 0.0,
        roughnessMap: false,
        normalScale: 0.35,
        envMapIntensity: 0.38,
      }),
      champagneBronze: assetCache.getPBRMaterial('r2-hero-champagne-bronze', 'subroom-brass-antique', {
        color: '#c4ab82',
        repeat: [1, 1],
        roughness: 0.38,
        metalness: 0.78,
        normalScale: 0.2,
        envMapIntensity: 0.48,
      }),
      matteCharcoal: assetCache.getPBRMaterial('r2-hero-matte-charcoal', 'subroom-concrete-charcoal', {
        color: '#2b2927',
        repeat: [2, 2],
        roughness: 0.88,
        metalness: 0.04,
        normalScale: 0.28,
        envMapIntensity: 0.22,
      }),
      subtleGlow: assetCache.getMaterial('r2-island-subtle-glow', () =>
        new THREE.MeshStandardMaterial({
          color: '#fff5e0',
          emissive: '#ffe0ab',
          emissiveIntensity: 0.55,
          roughness: 0.4,
        }),
      ),
    }
  }, [])

  const geoms = useMemo(() => {
    return {
      // A. Lower Circular Foundation (Matte Charcoal shadow base + Matte Neutral Stone stepped ring)
      shadowBase: assetCache.getGeometry('r2-island-shadow-base', () =>
        createIslandLatheGeometry([
          [2.52, 0.0],
          [2.52, 0.05],
          [2.48, 0.05],
        ]),
      ),
      foundationRing: assetCache.getGeometry('r2-island-foundation', () =>
        createIslandLatheGeometry([
          [outerR, 0.05],
          [outerR, 0.16],
          [2.05, 0.16],
          [2.05, 0.20],
          [1.85, 0.20],
        ]),
      ),
      foundationInlay: assetCache.getGeometry('r2-island-foundation-inlay', () =>
        new THREE.RingGeometry(2.55, 2.59, 64),
      ),

      // B. Middle Exhibition Band (Dark Warm Bronze sculptural drum + Matte Charcoal reveal)
      middleDrum: assetCache.getGeometry('r2-island-middle-drum', () =>
        createIslandLatheGeometry([
          [1.98, 0.16],
          [1.98, 0.34],
          [1.88, 0.34],
          [1.88, 0.44],
          [1.94, 0.44],
          [1.94, 0.72],
          [1.70, 0.72],
        ]),
      ),
      middleRevealRing: assetCache.getGeometry('r2-island-middle-reveal', () =>
        createIslandLatheGeometry([
          [1.90, 0.34],
          [1.90, 0.44],
        ]),
      ),
      // Radial Dark Warm Bronze architectural fins (8 units)
      radialFin: assetCache.getGeometry('r2-island-radial-fin', () =>
        new THREE.BoxGeometry(0.05, 0.52, 0.14),
      ),

      // C. Upper Display Surface (Warm Neutral Stone deck + Champagne Bronze rim + Charcoal centerpiece)
      upperDeck: assetCache.getGeometry('r2-island-upper-deck', () =>
        createIslandLatheGeometry([
          [1.74, 0.72],
          [1.74, 0.88],
          [0.0, 0.88],
        ]),
      ),
      upperRim: assetCache.getGeometry('r2-island-upper-rim', () =>
        new THREE.RingGeometry(1.66, 1.74, 64),
      ),
      centerMedallion: assetCache.getGeometry('r2-island-center-medallion', () =>
        createIslandLatheGeometry([
          [0.82, 0.88],
          [0.82, 0.92],
          [0.0, 0.92],
        ]),
      ),
      centerRim: assetCache.getGeometry('r2-island-center-rim', () =>
        new THREE.RingGeometry(0.77, 0.82, 48),
      ),
      underLipGlow: assetCache.getGeometry('r2-island-under-glow', () =>
        new THREE.RingGeometry(1.89, 1.95, 64),
      ),
    }
  }, [outerR])

  const finAngles = useMemo(
    () => Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4),
    [],
  )

  return (
    <group position={center}>
      {/* A. Lower Circular Foundation */}
      <mesh geometry={geoms.shadowBase} material={mats.matteCharcoal} receiveShadow />
      <mesh geometry={geoms.foundationRing} material={mats.neutralStone} castShadow receiveShadow />
      <mesh
        position={[0, 0.162, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={geoms.foundationInlay}
        material={mats.champagneBronze}
      />

      {/* B. Middle Exhibition Band */}
      <mesh geometry={geoms.middleDrum} material={mats.darkBronze} castShadow receiveShadow />
      <mesh geometry={geoms.middleRevealRing} material={mats.matteCharcoal} />
      <mesh
        position={[0, 0.435, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={geoms.underLipGlow}
        material={mats.subtleGlow}
      />

      {/* Selective Radial Bronze Fins */}
      {finAngles.map((angle, i) => (
        <mesh
          key={`island-fin-${i}`}
          position={[Math.sin(angle) * 1.94, 0.44, Math.cos(angle) * 1.94]}
          rotation={[0, angle, 0]}
          geometry={geoms.radialFin}
          material={mats.darkBronze}
          castShadow
        />
      ))}

      {/* C. Upper Display Surface (Tinggi maksimal 0.92m, menjaga sightline horizontal) */}
      <mesh geometry={geoms.upperDeck} material={mats.displayStone} castShadow receiveShadow />
      <mesh
        position={[0, 0.882, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={geoms.upperRim}
        material={mats.champagneBronze}
      />
      <mesh geometry={geoms.centerMedallion} material={mats.matteCharcoal} receiveShadow />
      <mesh
        position={[0, 0.922, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={geoms.centerRim}
        material={mats.champagneBronze}
      />
    </group>
  )
}
