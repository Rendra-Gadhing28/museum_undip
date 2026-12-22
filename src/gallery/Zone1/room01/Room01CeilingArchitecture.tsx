import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { assetCache } from '../cache'
import { createCeilingRosetteGeometry } from '../atrium/geometry/ornaments'
import { ClassicalPerimeterCornice } from '../shared/ClassicalArchitecturalDetails'
import { getRoom01PBRMaterials } from './room01Materials'

interface Room01CeilingArchitectureProps {
  roomW: number
  roomL: number
  roomH: number
  halfW: number
  zFront: number
  zBack: number
  isMobile?: boolean
}

const BEAM_ZS = [10.0, 5.0, 0.0, -5.0, -10.0]
const COFFER_BAY_ZS = [7.5, 2.5, -2.5, -7.5]
const COFFER_COL_XS = [-4.2, 0.0, 4.2]

function applyMatrices(mesh: THREE.InstancedMesh | null, list: THREE.Matrix4[]) {
  if (!mesh) return
  list.forEach((m, i) => mesh.setMatrixAt(i, m))
  mesh.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere()
}

/**
 * Phase 06 — Optimized Monumental Coffered Museum Ceiling (y = 7.60m -> 8.20m):
 * Uses InstancedMesh for transverse beams, coffer borders, rosettes, and mount plates
 * (reducing ~82 ceiling draw calls to ~17).
 */
export function Room01CeilingArchitecture({
  roomW,
  roomL,
  roomH,
  halfW,
  zFront,
  zBack,
  isMobile = false,
}: Room01CeilingArchitectureProps) {
  const mats = useMemo(() => getRoom01PBRMaterials(), [])

  const geoms = useMemo(() => {
    return {
      ceilFull: assetCache.getGeometry('r1-p2-ceil-full', () => new THREE.PlaneGeometry(roomW, roomL)),
      sideSoffit: assetCache.getGeometry('r1-p2-ceil-side', () => new THREE.BoxGeometry(3.8, 0.60, roomL)),
      endSoffit: assetCache.getGeometry('r1-p2-ceil-end', () => new THREE.BoxGeometry(roomW - 7.6, 0.60, 3.6)),
      crossBeam: assetCache.getGeometry('r1-p2-ceil-xbeam', () => new THREE.BoxGeometry(12.4, 0.46, 0.62)),
      crossBeamCap: assetCache.getGeometry('r1-p2-ceil-xbeam-cap', () => new THREE.BoxGeometry(12.4, 0.08, 0.78)),
      longRib: assetCache.getGeometry('r1-p2-ceil-lrib', () => new THREE.BoxGeometry(0.48, 0.44, 20.0)),
      longRibCap: assetCache.getGeometry('r1-p2-ceil-lrib-cap', () => new THREE.BoxGeometry(0.64, 0.08, 20.0)),
      borderH: assetCache.getGeometry('r1-p6-ceil-bh', () => new THREE.BoxGeometry(3.5, 0.12, 0.14)),
      borderV: assetCache.getGeometry('r1-p6-ceil-bv', () => new THREE.BoxGeometry(0.14, 0.12, 3.92)),
      trackSlot: assetCache.getGeometry('r1-p2-ceil-slot', () => new THREE.BoxGeometry(0.20, 0.06, 20.4)),
      rosetteCenter: assetCache.getGeometry('r1-p2-rosette-ctr', () => createCeilingRosetteGeometry(0.52)),
      rosetteSide: assetCache.getGeometry('r1-p2-rosette-side', () => createCeilingRosetteGeometry(0.34)),
      mountPlate: assetCache.getGeometry('r1-p2-mount-plate', () => new THREE.CylinderGeometry(0.22, 0.26, 0.06, 16)),
    }
  }, [roomW, roomL])

  const instances = useMemo(() => {
    const dummy = new THREE.Object3D()
    const makeM = (x: number, y: number, z: number) => {
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      return dummy.matrix.clone()
    }

    const beams: THREE.Matrix4[] = []
    const beamCaps: THREE.Matrix4[] = []
    for (const bz of BEAM_ZS) {
      beams.push(makeM(0, -0.23, bz))
      beamCaps.push(makeM(0, -0.44, bz))
    }

    const borderHs: THREE.Matrix4[] = []
    const borderVs: THREE.Matrix4[] = []
    const rosettesCtr: THREE.Matrix4[] = []
    const rosettesSide: THREE.Matrix4[] = []
    const mountPlates: THREE.Matrix4[] = []

    const cellL = 4.2
    for (const bz of COFFER_BAY_ZS) {
      for (const cx of COFFER_COL_XS) {
        const isCenterCol = cx === 0
        const cellW = isCenterCol ? 3.55 : 3.45
        borderHs.push(makeM(cx, -0.06, bz + cellL / 2 - 0.08))
        borderHs.push(makeM(cx, -0.06, bz - cellL / 2 + 0.08))
        borderVs.push(makeM(cx - cellW / 2 + 0.08, -0.06, bz))
        borderVs.push(makeM(cx + cellW / 2 - 0.08, -0.06, bz))

        if (isCenterCol) {
          rosettesCtr.push(makeM(cx, -0.04, bz))
          mountPlates.push(makeM(cx, -0.10, bz))
        } else {
          rosettesSide.push(makeM(cx, -0.04, bz))
        }
      }
    }

    return { beams, beamCaps, borderHs, borderVs, rosettesCtr, rosettesSide, mountPlates }
  }, [])

  const beamRef = useRef<THREE.InstancedMesh>(null)
  const beamCapRef = useRef<THREE.InstancedMesh>(null)
  const borderHRef = useRef<THREE.InstancedMesh>(null)
  const borderVRef = useRef<THREE.InstancedMesh>(null)
  const rosetteCtrRef = useRef<THREE.InstancedMesh>(null)
  const rosetteSideRef = useRef<THREE.InstancedMesh>(null)
  const mountPlateRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    applyMatrices(beamRef.current, instances.beams)
    applyMatrices(beamCapRef.current, instances.beamCaps)
    applyMatrices(borderHRef.current, instances.borderHs)
    applyMatrices(borderVRef.current, instances.borderVs)
    applyMatrices(mountPlateRef.current, instances.mountPlates)
    if (!isMobile) {
      applyMatrices(rosetteCtrRef.current, instances.rosettesCtr)
      applyMatrices(rosetteSideRef.current, instances.rosettesSide)
    }
  }, [instances, isMobile])

  return (
    <group name="Room01CeilingArchitecture" position={[0, roomH, 0]}>
      {/* 1. Upper Structural Coffer Tray (y = 8.20m) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} geometry={geoms.ceilFull} material={mats.ceilingTray} receiveShadow />

      {/* 2. Perimeter Dropped Soffits (7.60m -> 8.20m) */}
      {[-halfW + 1.9, halfW - 1.9].map((sx) => (
        <group key={`r1-csoffit-x-${sx}`} position={[sx, -0.30, 0]}>
          <mesh geometry={geoms.sideSoffit} material={mats.ceilingSoffit} receiveShadow />
          <mesh position={[sx < 0 ? 1.94 : -1.94, -0.24, 0]} material={mats.stoneLight}>
            <boxGeometry args={[0.14, 0.12, 21.2]} />
          </mesh>
        </group>
      ))}
      {[zFront - 1.8, zBack + 1.8].map((sz) => (
        <group key={`r1-csoffit-z-${sz}`} position={[0, -0.30, sz]}>
          <mesh geometry={geoms.endSoffit} material={mats.ceilingSoffit} receiveShadow />
          <mesh position={[0, -0.24, sz > 0 ? -1.84 : 1.84]} material={mats.stoneLight}>
            <boxGeometry args={[12.56, 0.12, 0.14]} />
          </mesh>
        </group>
      ))}

      {/* 3. Longitudinal Coffer Ribs (x = ±2.1m) */}
      {[-2.1, 2.1].map((rx) => (
        <group key={`r1-crib-${rx}`} position={[rx, -0.22, 0]}>
          <mesh geometry={geoms.longRib} material={mats.stoneWarm} receiveShadow />
          <mesh position={[0, -0.20, 0]} geometry={geoms.longRibCap} material={mats.stoneLight} receiveShadow />
        </group>
      ))}

      {/* 4. Instanced Transverse Beams, Coffer Borders, Rosettes & Mount Plates */}
      <instancedMesh ref={beamRef} args={[geoms.crossBeam, mats.stoneWarm, instances.beams.length]} receiveShadow />
      <instancedMesh ref={beamCapRef} args={[geoms.crossBeamCap, mats.stoneLight, instances.beamCaps.length]} receiveShadow />
      <instancedMesh ref={borderHRef} args={[geoms.borderH, mats.stoneLight, instances.borderHs.length]} />
      <instancedMesh ref={borderVRef} args={[geoms.borderV, mats.stoneLight, instances.borderVs.length]} />
      <instancedMesh ref={mountPlateRef} args={[geoms.mountPlate, mats.ceilingSlot, instances.mountPlates.length]} />

      {!isMobile && (
        <>
          <instancedMesh ref={rosetteCtrRef} args={[geoms.rosetteCenter, mats.stoneWarm, instances.rosettesCtr.length]} />
          <instancedMesh ref={rosetteSideRef} args={[geoms.rosetteSide, mats.stoneWarm, instances.rosettesSide.length]} />
        </>
      )}

      {/* 5. Reserved Track-Lighting Channels Along Aisles */}
      {[-3.2, 3.2].map((tx) => (
        <mesh
          key={`r1-p2-slot-${tx}`}
          position={[tx, -0.58, 0]}
          geometry={geoms.trackSlot}
          material={mats.ceilingSlot}
        />
      ))}

      {/* 6. Layered Perimeter Cornice along coffered bay opening */}
      <ClassicalPerimeterCornice
        roomWidth={roomW - 7.6}
        roomLength={roomL - 7.2}
        yTop={-0.60}
        includeFrontBack={true}
      />
    </group>
  )
}
