import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { assetCache } from '../cache'
import { ARCHWAY_DIMENSIONS } from '../atrium/archwayLayout'
import { createLaurelMedallionGeometry } from '../atrium/geometry/ornaments'
import {
  createArchivoltGeometry,
  createKeystoneGeometry,
  createMoldedFrameGeometry,
  createPilasterCapitalGeometry,
} from './room01Geometry'
import { getRoom01PBRMaterials } from './room01Materials'

interface Room01WallArchitectureProps {
  roomW: number
  roomL: number
  roomH: number
  halfW: number
  zFront: number
  zBack: number
  isMobile?: boolean
}

const LEFT_BAY_ZS = [7.5, 2.5, -2.5, -7.5]
const RIGHT_BAY_ZS = [7.5, -7.5]
const LEFT_PILASTER_ZS = [10.0, 5.0, 0.0, -5.0, -10.0]
const RIGHT_PILASTER_ZS = [10.0, 5.0, -5.0, -10.0]
const CORNER_ZS = [13.55, -13.55]

function applyMatrices(mesh: THREE.InstancedMesh | null, list: THREE.Matrix4[]) {
  if (!mesh) return
  list.forEach((m, i) => mesh.setMatrixAt(i, m))
  mesh.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere()
}

/**
 * Phase 06 — Optimized Monumental Classical Wall Architecture for Room 01:
 * Uses InstancedMesh for repeated pilasters (78 -> 6 draw calls), arched bays (36 -> 6),
 * frieze medallions (6 -> 1), archival cases (12 -> 3), and dentils.
 */
export function Room01WallArchitecture({
  roomW,
  roomL,
  roomH,
  halfW,
  zFront,
  zBack,
  isMobile = false,
}: Room01WallArchitectureProps) {
  const mats = useMemo(() => getRoom01PBRMaterials(), [])

  const geoms = useMemo(() => {
    return {
      sideWallBack: assetCache.getGeometry('r1-p2-side-wall', () => new THREE.PlaneGeometry(roomL, roomH)),
      endWallBack: assetCache.getGeometry('r1-p2-end-wall', () => new THREE.PlaneGeometry(roomW, roomH)),
      frontWallCutout: assetCache.getGeometry('r1-front-wall-cutout', () => {
        const hw = roomW / 2
        const halfOpen = ARCHWAY_DIMENSIONS.clearWidth / 2
        const springY = ARCHWAY_DIMENSIONS.springingY
        const archR = ARCHWAY_DIMENSIONS.archRadius
        const shape = new THREE.Shape()
        shape.moveTo(-hw, 0)
        shape.lineTo(hw, 0)
        shape.lineTo(hw, roomH)
        shape.lineTo(-hw, roomH)
        shape.closePath()
        const hole = new THREE.Path()
        hole.moveTo(-halfOpen, 0)
        hole.lineTo(halfOpen, 0)
        hole.lineTo(halfOpen, springY)
        hole.absarc(0, springY, archR, 0, Math.PI, false)
        hole.closePath()
        shape.holes.push(hole)
        const geom = new THREE.ShapeGeometry(shape, 24)
        const uv = geom.attributes.uv
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, (uv.getX(i) + hw) / roomW, uv.getY(i) / roomH)
        }
        uv.needsUpdate = true
        return geom
      }),
      pilBase: assetCache.getGeometry('r1-p6-pil-base', () => new THREE.BoxGeometry(0.34, 0.28, 0.78)),
      pilPed: assetCache.getGeometry('r1-p6-pil-ped', () => new THREE.BoxGeometry(0.30, 0.84, 0.70)),
      pilPedCap: assetCache.getGeometry('r1-p6-pil-pcap', () => new THREE.BoxGeometry(0.36, 0.10, 0.78)),
      pilShaft: assetCache.getGeometry('r1-p6-pil-shaft', () => new THREE.BoxGeometry(0.24, 4.73, 0.60)),
      pilFlute: assetCache.getGeometry('r1-p6-pil-flute', () => new THREE.BoxGeometry(0.02, 4.20, 0.32)),
      pilasterCapital: assetCache.getGeometry('r1-p2-pil-cap', () =>
        createPilasterCapitalGeometry(0.60, 0.56, 0.24),
      ),
      archivolt: assetCache.getGeometry('r1-p2-archivolt', () =>
        createArchivoltGeometry(1.75, 2.04, 0.16, 28),
      ),
      keystone: assetCache.getGeometry('r1-p2-keystone', () =>
        createKeystoneGeometry(0.22, 0.34, 0.42, 0.22),
      ),
      bayFrame: assetCache.getGeometry('r1-p2-bay-frame', () =>
        createMoldedFrameGeometry(3.2, 2.75, 0.14, 0.08),
      ),
      bayRecess: assetCache.getGeometry('r1-p6-bay-recess', () => new THREE.BoxGeometry(0.06, 5.2, 4.2)),
      wainscotFrame: assetCache.getGeometry('r1-p2-wainscot-frame', () =>
        createMoldedFrameGeometry(3.4, 0.56, 0.08, 0.04),
      ),
      medallionBay: assetCache.getGeometry('r1-p2-med-bay', () =>
        createLaurelMedallionGeometry(0.30),
      ),
      medallionFrieze: assetCache.getGeometry('r1-p2-med-frieze', () =>
        createLaurelMedallionGeometry(0.16),
      ),
      dentil: assetCache.getGeometry('r1-p2-dentil', () => new THREE.BoxGeometry(0.11, 0.10, 0.10)),
      slopedCaseBase: assetCache.getGeometry('r1-p2-sloped-base', () => new THREE.BoxGeometry(0.64, 0.78, 3.6)),
      slopedCaseTop: assetCache.getGeometry('r1-p2-sloped-top', () => new THREE.BoxGeometry(0.68, 0.06, 3.66)),
      slopedCaseGlass: assetCache.getGeometry('r1-p2-sloped-glass', () => new THREE.BoxGeometry(0.64, 0.20, 3.54)),
    }
  }, [roomW, roomL, roomH])

  // Compute all instanced transform matrices once
  const instances = useMemo(() => {
    const dummy = new THREE.Object3D()
    const makeM = (x: number, y: number, z: number, ry = 0, rz = 0) => {
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, ry, rz)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      return dummy.matrix.clone()
    }

    const pilBase: THREE.Matrix4[] = []
    const pilPed: THREE.Matrix4[] = []
    const pilPedCap: THREE.Matrix4[] = []
    const pilShaft: THREE.Matrix4[] = []
    const pilFlute: THREE.Matrix4[] = []
    const pilCap: THREE.Matrix4[] = []

    const bayWainscot: THREE.Matrix4[] = []
    const bayRecess: THREE.Matrix4[] = []
    const bayFrame: THREE.Matrix4[] = []
    const bayArchivolt: THREE.Matrix4[] = []
    const bayKeystone: THREE.Matrix4[] = []
    const bayMedallion: THREE.Matrix4[] = []
    const friezeMedallion: THREE.Matrix4[] = []

    const caseBase: THREE.Matrix4[] = []
    const caseTop: THREE.Matrix4[] = []
    const caseGlass: THREE.Matrix4[] = []
    const dentils: THREE.Matrix4[] = []

    for (const side of [-1, 1]) {
      const wallX = side * halfW
      const inward = -side
      const faceRotY = side === -1 ? Math.PI / 2 : -Math.PI / 2
      const sidePilZs = side === -1 ? LEFT_PILASTER_ZS : RIGHT_PILASTER_ZS
      const sideBayZs = side === -1 ? LEFT_BAY_ZS : RIGHT_BAY_ZS

      for (const pz of [...sidePilZs, ...CORNER_ZS]) {
        const px = wallX + inward * 0.12
        pilBase.push(makeM(px, 0.14, pz))
        pilPed.push(makeM(px, 0.70, pz))
        pilPedCap.push(makeM(px, 1.17, pz))
        pilShaft.push(makeM(px, 3.585, pz))
        pilFlute.push(makeM(px + inward * 0.125, 3.585, pz))
        pilCap.push(makeM(px, 5.95, pz, faceRotY))
      }

      for (const bz of sideBayZs) {
        const bx = wallX + inward * 0.05
        bayWainscot.push(makeM(bx + inward * 0.04, 0.68, bz, faceRotY))
        bayRecess.push(makeM(bx + inward * 0.01, 3.85, bz))
        bayFrame.push(makeM(bx + inward * 0.05, 2.85, bz, faceRotY))
        bayArchivolt.push(makeM(bx + inward * 0.08, 4.35, bz, faceRotY))
        bayKeystone.push(makeM(bx + inward * 0.11, 6.24, bz, faceRotY))
        bayMedallion.push(makeM(bx + inward * 0.04, 5.15, bz, faceRotY))
        friezeMedallion.push(makeM(wallX + inward * 0.32, 7.01, bz, faceRotY))
      }
    }

    // Left wall archival cases
    for (const bz of LEFT_BAY_ZS) {
      const cx = -halfW + 0.42
      caseBase.push(makeM(cx, 0.39, bz))
      caseTop.push(makeM(cx, 0.80, bz))
      caseGlass.push(makeM(cx, 0.91, bz, 0, -0.12))
    }

    // Dentils along side & end walls
    const step = 0.28
    for (const side of [-1, 1]) {
      const x = side * (halfW - 0.34)
      const ry = side === -1 ? Math.PI / 2 : -Math.PI / 2
      for (let z = zBack + 0.5; z <= zFront - 0.5; z += step) {
        dentils.push(makeM(x, 7.26, z, ry))
      }
    }
    for (const end of [-1, 1]) {
      const z = end === -1 ? zBack + 0.34 : zFront - 0.34
      const ry = end === -1 ? 0 : Math.PI
      for (let x = -halfW + 0.6; x <= halfW - 0.6; x += step) {
        dentils.push(makeM(x, 7.26, z, ry))
      }
    }

    return {
      pilBase,
      pilPed,
      pilPedCap,
      pilShaft,
      pilFlute,
      pilCap,
      bayWainscot,
      bayRecess,
      bayFrame,
      bayArchivolt,
      bayKeystone,
      bayMedallion,
      friezeMedallion,
      caseBase,
      caseTop,
      caseGlass,
      dentils,
    }
  }, [halfW, zBack, zFront])

  const pilBaseRef = useRef<THREE.InstancedMesh>(null)
  const pilPedRef = useRef<THREE.InstancedMesh>(null)
  const pilPedCapRef = useRef<THREE.InstancedMesh>(null)
  const pilShaftRef = useRef<THREE.InstancedMesh>(null)
  const pilFluteRef = useRef<THREE.InstancedMesh>(null)
  const pilCapRef = useRef<THREE.InstancedMesh>(null)

  const bayWainscotRef = useRef<THREE.InstancedMesh>(null)
  const bayRecessRef = useRef<THREE.InstancedMesh>(null)
  const bayFrameRef = useRef<THREE.InstancedMesh>(null)
  const bayArchRef = useRef<THREE.InstancedMesh>(null)
  const bayKeyRef = useRef<THREE.InstancedMesh>(null)
  const bayMedRef = useRef<THREE.InstancedMesh>(null)
  const friezeMedRef = useRef<THREE.InstancedMesh>(null)

  const caseBaseRef = useRef<THREE.InstancedMesh>(null)
  const caseTopRef = useRef<THREE.InstancedMesh>(null)
  const caseGlassRef = useRef<THREE.InstancedMesh>(null)
  const dentilRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    applyMatrices(pilBaseRef.current, instances.pilBase)
    applyMatrices(pilPedRef.current, instances.pilPed)
    applyMatrices(pilPedCapRef.current, instances.pilPedCap)
    applyMatrices(pilShaftRef.current, instances.pilShaft)
    applyMatrices(pilFluteRef.current, instances.pilFlute)
    applyMatrices(pilCapRef.current, instances.pilCap)

    applyMatrices(bayWainscotRef.current, instances.bayWainscot)
    applyMatrices(bayRecessRef.current, instances.bayRecess)
    applyMatrices(bayFrameRef.current, instances.bayFrame)
    applyMatrices(bayArchRef.current, instances.bayArchivolt)
    applyMatrices(bayKeyRef.current, instances.bayKeystone)

    applyMatrices(caseBaseRef.current, instances.caseBase)
    applyMatrices(caseTopRef.current, instances.caseTop)
    applyMatrices(caseGlassRef.current, instances.caseGlass)

    if (!isMobile) {
      applyMatrices(bayMedRef.current, instances.bayMedallion)
      applyMatrices(friezeMedRef.current, instances.friezeMedallion)
      applyMatrices(dentilRef.current, instances.dentils)
    }
  }, [instances, isMobile])

  return (
    <group name="Room01WallArchitecture">
      {/* ================================================================
          1. OUTER STRUCTURAL WALL ENVELOPE (20.0m x 28.0m x 8.2m)
          ================================================================ */}
      <mesh
        position={[-halfW, roomH / 2, 0]}
        rotation={[0, Math.PI / 2, 0]}
        geometry={geoms.sideWallBack}
        material={mats.wallField}
        receiveShadow
      />
      <mesh
        position={[halfW, roomH / 2, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        geometry={geoms.sideWallBack}
        material={mats.wallField}
        receiveShadow
      />
      <mesh
        position={[0, 0, zFront]}
        rotation={[0, Math.PI, 0]}
        geometry={geoms.frontWallCutout}
        material={mats.wallField}
        receiveShadow
      />
      <mesh
        position={[0, roomH / 2, zBack]}
        geometry={geoms.endWallBack}
        material={mats.wallField}
        receiveShadow
      />

      {/* ================================================================
          2. CONTINUOUS SIDE WALL DADO & ENTABLATURE
          ================================================================ */}
      {[-1, 1].map((side) => {
        const wallX = side * halfW
        const inward = -side
        return (
          <group key={`r1-side-${side}`}>
            <mesh position={[wallX + inward * 0.08, 0.12, 0]} material={mats.plinthDark} receiveShadow>
              <boxGeometry args={[0.16, 0.24, roomL]} />
            </mesh>
            <mesh position={[wallX + inward * 0.04, 0.68, 0]} material={mats.plinthMid} receiveShadow>
              <boxGeometry args={[0.08, 0.88, roomL]} />
            </mesh>
            <mesh position={[wallX + inward * 0.10, 1.17, 0]} material={mats.stoneWarm} receiveShadow>
              <boxGeometry args={[0.20, 0.10, roomL]} />
            </mesh>

            <group position={[wallX + inward * 0.16, 0, 0]}>
              <mesh position={[0, 6.62, 0]} material={mats.stoneLight} receiveShadow>
                <boxGeometry args={[0.32, 0.14, roomL]} />
              </mesh>
              <mesh position={[inward * 0.03, 6.75, 0]} material={mats.stoneWarm} receiveShadow>
                <boxGeometry args={[0.38, 0.12, roomL]} />
              </mesh>
              <mesh position={[0, 7.01, 0]} material={mats.stoneMid} receiveShadow>
                <boxGeometry args={[0.30, 0.40, roomL]} />
              </mesh>
              <mesh position={[inward * 0.10, 7.36, 0]} material={mats.stoneLight} receiveShadow>
                <boxGeometry args={[0.52, 0.14, roomL]} />
              </mesh>
              <mesh position={[inward * 0.18, 7.51, 0]} material={mats.stoneLight} receiveShadow>
                <boxGeometry args={[0.68, 0.16, roomL]} />
              </mesh>
            </group>
          </group>
        )
      })}

      {/* ================================================================
          3. INSTANCED PILASTERS, ARCHED BAYS, CASES & DENTILS
          ================================================================ */}
      <instancedMesh ref={pilBaseRef} args={[geoms.pilBase, mats.plinthDark, instances.pilBase.length]} receiveShadow />
      <instancedMesh ref={pilPedRef} args={[geoms.pilPed, mats.plinthMid, instances.pilPed.length]} receiveShadow />
      <instancedMesh ref={pilPedCapRef} args={[geoms.pilPedCap, mats.stoneLight, instances.pilPedCap.length]} receiveShadow />
      <instancedMesh ref={pilShaftRef} args={[geoms.pilShaft, mats.stoneLight, instances.pilShaft.length]} castShadow receiveShadow />
      <instancedMesh ref={pilFluteRef} args={[geoms.pilFlute, mats.stoneMid, instances.pilFlute.length]} />
      <instancedMesh ref={pilCapRef} args={[geoms.pilasterCapital, mats.stoneLight, instances.pilCap.length]} castShadow receiveShadow />

      <instancedMesh ref={bayWainscotRef} args={[geoms.wainscotFrame, mats.walnutPanel, instances.bayWainscot.length]} receiveShadow />
      <instancedMesh ref={bayRecessRef} args={[geoms.bayRecess, mats.wallRecess, instances.bayRecess.length]} receiveShadow />
      <instancedMesh ref={bayFrameRef} args={[geoms.bayFrame, mats.walnutPanel, instances.bayFrame.length]} receiveShadow />
      <instancedMesh ref={bayArchRef} args={[geoms.archivolt, mats.stoneLight, instances.bayArchivolt.length]} castShadow receiveShadow />
      <instancedMesh ref={bayKeyRef} args={[geoms.keystone, mats.stoneWarm, instances.bayKeystone.length]} />

      <instancedMesh ref={caseBaseRef} args={[geoms.slopedCaseBase, mats.walnutCase, instances.caseBase.length]} castShadow receiveShadow />
      <instancedMesh ref={caseTopRef} args={[geoms.slopedCaseTop, mats.accentMutedBrass, instances.caseTop.length]} receiveShadow />
      <instancedMesh ref={caseGlassRef} args={[geoms.slopedCaseGlass, mats.glassBlockout, instances.caseGlass.length]} />

      {!isMobile && (
        <>
          <instancedMesh ref={bayMedRef} args={[geoms.medallionBay, mats.accentMutedBrass, instances.bayMedallion.length]} />
          <instancedMesh ref={friezeMedRef} args={[geoms.medallionFrieze, mats.accentMutedBrass, instances.friezeMedallion.length]} />
          <instancedMesh ref={dentilRef} args={[geoms.dentil, mats.stoneLight, instances.dentils.length]} />
        </>
      )}

      {/* ================================================================
          4. FRONT & REAR END WALLS (z = ±14.0m): CONTINUOUS ENTABLATURE & DADO
          ================================================================ */}
      {[-1, 1].map((end) => {
        const wallZ = end === -1 ? zBack : zFront
        const inward = end === -1 ? 1 : -1

        return (
          <group key={`r1-end-${end}`} position={[0, 0, wallZ]}>
            {[-7.8, 7.8].map((dx) => (
              <group key={`r1-edado-${dx}`} position={[dx, 0, inward * 0.08]}>
                <mesh position={[0, 0.12, 0]} material={mats.plinthDark} receiveShadow>
                  <boxGeometry args={[4.4, 0.24, 0.16]} />
                </mesh>
                <mesh position={[0, 0.68, -inward * 0.04]} material={mats.plinthMid} receiveShadow>
                  <boxGeometry args={[4.4, 0.88, 0.08]} />
                </mesh>
                <mesh position={[0, 1.17, inward * 0.02]} material={mats.stoneWarm} receiveShadow>
                  <boxGeometry args={[4.4, 0.10, 0.20]} />
                </mesh>
              </group>
            ))}

            <group position={[0, 0, inward * 0.16]}>
              <mesh position={[0, 6.62, 0]} material={mats.stoneLight} receiveShadow>
                <boxGeometry args={[roomW - 0.64, 0.14, 0.32]} />
              </mesh>
              <mesh position={[0, 6.75, inward * 0.03]} material={mats.stoneWarm} receiveShadow>
                <boxGeometry args={[roomW - 0.72, 0.12, 0.38]} />
              </mesh>
              <mesh position={[0, 7.01, 0]} material={mats.stoneMid} receiveShadow>
                <boxGeometry args={[roomW - 0.60, 0.40, 0.30]} />
              </mesh>
              <mesh position={[0, 7.36, inward * 0.10]} material={mats.stoneLight} receiveShadow>
                <boxGeometry args={[roomW - 0.84, 0.14, 0.52]} />
              </mesh>
              <mesh position={[0, 7.51, inward * 0.18]} material={mats.stoneLight} receiveShadow>
                <boxGeometry args={[roomW - 1.00, 0.16, 0.68]} />
              </mesh>
            </group>
          </group>
        )
      })}
    </group>
  )
}
