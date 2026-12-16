import { useMemo } from 'react'
import * as THREE from 'three'
import { assetCache } from './cache'
import { ROOM02_FOOTPRINTS } from './room02Layout'

function createLatheCeilingRing(
  points: Array<[number, number]>,
  segments = 64,
): THREE.BufferGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(r, y))
  const geom = new THREE.LatheGeometry(vecs, segments)
  geom.computeVertexNormals()
  return geom
}

function createPerimeterCeilingGeometry(roomW: number, roomL: number, holeRadius: number): THREE.BufferGeometry {
  const hw = roomW / 2
  const hl = roomL / 2
  const shape = new THREE.Shape()
  shape.moveTo(-hw, -hl)
  shape.lineTo(hw, -hl)
  shape.lineTo(hw, hl)
  shape.lineTo(-hw, hl)
  shape.closePath()

  const hole = new THREE.Path()
  hole.absarc(0, 0, holeRadius, 0, Math.PI * 2, true)
  shape.holes.push(hole)

  const geom = new THREE.ShapeGeometry(shape, 48)
  const uv = geom.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) + hw) / 4.0, (uv.getY(i) + hl) / 4.0)
  }
  uv.needsUpdate = true
  return geom
}

/**
 * CircularOculusCeiling (Phase 02.5):
 * Sculpted Contemporary Circular Oculus Ceiling untuk Room 02.
 * - Layer A: Primary Ceiling Ring (Warm Ivory Sculpted Limestone, R = 5.8..8.0m)
 * - Layer B: Secondary Architectural Ring (Soft Neutral Stone, R = 4.1..5.8m) + 6 titik suspensi R=5.2m
 * - Layer C: Inner Oculus Transition (Limestone + Dark Warm Bronze + Matte Charcoal, R = 3.4..4.1m)
 * - Concealed soft indirect illumination tanpa glare dan tanpa dynamic PointLights.
 */
export function CircularOculusCeiling({
  roomWidth,
  roomLength,
  roomHeight,
}: {
  roomWidth: number
  roomLength: number
  roomHeight: number
}) {
  const outerR = ROOM02_FOOTPRINTS.circularCeiling.outerRadius // 8.0m
  const oculusR = ROOM02_FOOTPRINTS.circularCeiling.innerOculusRadius // 3.4m
  const suspensionR = ROOM02_FOOTPRINTS.suspendedPanels.radialDistance // 5.2m
  const suspensionAngles = ROOM02_FOOTPRINTS.suspendedPanels.anglesRad

  const mats = useMemo(() => {
    return {
      limestone: assetCache.getPBRMaterial('r2-hero-limestone', 'atrium-travertine-primary', {
        color: '#efe8dc',
        repeat: [4, 2],
        roughness: 0.82,
        metalness: 0.0,
        roughnessMap: false,
        normalScale: 0.35,
        envMapIntensity: 0.38,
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
      darkBronze: assetCache.getPBRMaterial('r2-hero-dark-bronze', 'atrium-bronze-dark', {
        color: '#3b3026',
        repeat: [1, 1],
        roughness: 0.48,
        metalness: 0.72,
        normalScale: 0.25,
        envMapIntensity: 0.42,
      }),
      matteCharcoal: assetCache.getPBRMaterial('r2-hero-matte-charcoal', 'subroom-concrete-charcoal', {
        color: '#2b2927',
        repeat: [2, 2],
        roughness: 0.88,
        metalness: 0.04,
        normalScale: 0.28,
        envMapIntensity: 0.22,
      }),
      indirectCoveOuter: assetCache.getMaterial('r2-ceil-cove-outer', () =>
        new THREE.MeshStandardMaterial({
          color: '#fff6e6',
          emissive: '#ffe4b8',
          emissiveIntensity: 0.55,
          roughness: 0.4,
        }),
      ),
      indirectCoveInner: assetCache.getMaterial('r2-ceil-cove-inner', () =>
        new THREE.MeshStandardMaterial({
          color: '#fff6e6',
          emissive: '#ffe4b8',
          emissiveIntensity: 0.62,
          roughness: 0.4,
        }),
      ),
      oculusDiffuser: assetCache.getMaterial('r2-ceil-oculus-diffuser', () =>
        new THREE.MeshStandardMaterial({
          color: '#f3ece0',
          emissive: '#fff4df',
          emissiveIntensity: 0.24,
          roughness: 0.9,
          metalness: 0.0,
        }),
      ),
    }
  }, [])

  const geoms = useMemo(() => {
    const dimKey = `${roomWidth}x${roomLength}x${roomHeight}`
    return {
      // Perimeter flat ceiling around the 8.0m outer circular opening
      perimeter: assetCache.getGeometry(`r2-ceil-perim-${dimKey}`, () =>
        createPerimeterCeilingGeometry(roomWidth, roomLength, outerR - 0.05),
      ),
      // Layer A: Primary Ceiling Ring (R: 5.80 -> 8.00m, Y: 6.42..6.80)
      // Winding verified: (+dPhi x +dR) = -Y (downward), (+dPhi x +dY) = -R (inward), (+dPhi x -dY) = +R (outward)
      primaryRing: assetCache.getGeometry('r2-ceil-primary-ring-v1', () =>
        createLatheCeilingRing([
          [5.80, 6.62],
          [5.80, 6.42],
          [8.00, 6.42],
          [8.00, 6.80],
        ]),
      ),
      // Layer B: Secondary Architectural Ring (R: 4.10 -> 5.80m, Y: 6.50..6.78)
      secondaryRing: assetCache.getGeometry('r2-ceil-secondary-ring-v1', () =>
        createLatheCeilingRing([
          [4.10, 6.64],
          [4.10, 6.50],
          [5.80, 6.50],
          [5.80, 6.62],
        ]),
      ),
      // Layer C1: Inner Oculus Limestone Transition (R: 3.55 -> 4.10m, Y: 6.38..6.64)
      oculusLimestone: assetCache.getGeometry('r2-ceil-oculus-stone-v1', () =>
        createLatheCeilingRing([
          [3.55, 6.38],
          [4.10, 6.38],
          [4.10, 6.64],
        ]),
      ),
      // Layer C2: Selective Dark Warm Bronze Oculus Lip (R: 3.40 -> 3.55m, Y: 6.36..6.66)
      oculusBronzeLip: assetCache.getGeometry('r2-ceil-oculus-bronze-v1', () =>
        createLatheCeilingRing([
          [oculusR, 6.66],
          [oculusR, 6.36],
          [3.55, 6.36],
          [3.55, 6.38],
        ]),
      ),
      // Layer C3: Matte Charcoal Recessed Oculus Throat (R: 3.40m, Y: 6.66..6.84)
      oculusThroat: assetCache.getGeometry('r2-ceil-oculus-throat-v1', () =>
        createLatheCeilingRing([
          [oculusR, 6.84],
          [oculusR, 6.66],
        ]),
      ),
      // Soft Indirect Lighting Rings (facing downward -Y)
      coveOuter: assetCache.getGeometry('r2-ceil-cove-outer-geo', () =>
        new THREE.RingGeometry(7.88, 7.96, 64),
      ),
      coveMid: assetCache.getGeometry('r2-ceil-cove-mid-geo', () =>
        new THREE.RingGeometry(5.72, 5.79, 64),
      ),
      coveOculus: assetCache.getGeometry('r2-ceil-cove-oculus-geo', () =>
        new THREE.RingGeometry(3.43, 3.50, 64),
      ),
      // Luminous Sky-Well Diffuser above Oculus
      oculusDiffuser: assetCache.getGeometry('r2-ceil-oculus-diffuser-geo', () =>
        new THREE.CircleGeometry(3.52, 48),
      ),
      // Flush bronze anchor plates at R = 5.2m for Phase 02.7 Suspended Panels
      anchorPlate: assetCache.getGeometry('r2-ceil-anchor-plate', () =>
        new THREE.CylinderGeometry(0.14, 0.14, 0.02, 16),
      ),
    }
  }, [roomWidth, roomLength, roomHeight, outerR, oculusR])

  return (
    <group>
      {/* Perimeter Ceiling */}
      <mesh
        position={[0, roomHeight, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={geoms.perimeter}
        material={mats.neutralStone}
        receiveShadow
      />

      {/* Layer A: Primary Ceiling Ring */}
      <mesh geometry={geoms.primaryRing} material={mats.limestone} receiveShadow />

      {/* Layer B: Secondary Architectural Ring */}
      <mesh geometry={geoms.secondaryRing} material={mats.neutralStone} receiveShadow />

      {/* Layer C: Inner Oculus Transition */}
      <mesh geometry={geoms.oculusLimestone} material={mats.limestone} receiveShadow />
      <mesh geometry={geoms.oculusBronzeLip} material={mats.darkBronze} />
      <mesh geometry={geoms.oculusThroat} material={mats.matteCharcoal} />

      {/* Soft Indirect Concealed Lighting Rings */}
      <mesh
        position={[0, 6.76, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={geoms.coveOuter}
        material={mats.indirectCoveOuter}
      />
      <mesh
        position={[0, 6.59, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={geoms.coveMid}
        material={mats.indirectCoveOuter}
      />
      <mesh
        position={[0, 6.64, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={geoms.coveOculus}
        material={mats.indirectCoveInner}
      />

      {/* Luminous Oculus Diffuser Disc */}
      <mesh
        position={[0, 6.82, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={geoms.oculusDiffuser}
        material={mats.oculusDiffuser}
      />

      {/* 6 Radial Suspension Anchor Points at R = 5.2m (Prepared for Phase 02.7) */}
      {suspensionAngles.map((angle, idx) => (
        <mesh
          key={`ceil-anchor-${idx}`}
          position={[Math.cos(angle) * suspensionR, 6.49, Math.sin(angle) * suspensionR]}
          geometry={geoms.anchorPlate}
          material={mats.darkBronze}
        />
      ))}
    </group>
  )
}
