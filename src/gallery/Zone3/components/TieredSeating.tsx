import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { assetCache } from '../../Zone1/cache'
import { ZONE3_HALL, ZONE3_THEATER } from '../layout'
import { getZone3Materials } from '../zone3Materials'

interface SeatTransform {
  x: number
  y: number
  z: number
  rotY: number
}

/**
 * Generates seamless, gap-free continuous curved bench-style auditorium seats
 * across 4 elevated tiers (8 connected units per side per tier = 64 units total).
 */
function buildConnectedSeatTransforms(): SeatTransform[] {
  const seats: SeatTransform[] = []
  const screenFocalZ = -16.3

  for (const tier of ZONE3_THEATER.tiers) {
    const rowZ = (tier.zMin + tier.zMax) / 2
    for (const side of [-1, 1] as const) {
      for (let c = 0; c < 8; c++) {
        const x = side * (2.25 + c * 0.62)
        const curveOffsetZ = -Math.pow((Math.abs(x) - 2.25) / 6.0, 2) * 0.25
        const z = rowZ + curveOffsetZ
        const rotY = Math.atan2(-x, screenFocalZ - z)

        seats.push({ x, y: tier.y, z, rotY })
      }
    }
  }

  return seats
}

interface TieredSeatingProps {
  isHighQuality?: boolean
}

/**
 * 4-Tier Auditorium Risers, Warm Gold Aisle Lighting & Continuous Connected Seating
 * Uses THREE.InstancedMesh (4 draw calls total) with slightly overlapping 0.64m segment width
 * at 0.62m spacing so each row forms a continuous, gapless theater bench.
 */
export function TieredSeating({ isHighQuality = true }: TieredSeatingProps) {
  const mats = useMemo(() => getZone3Materials(), [])
  const seatTransforms = useMemo(() => buildConnectedSeatTransforms(), [])
  const seatCount = seatTransforms.length

  const baseRef = useRef<THREE.InstancedMesh>(null)
  const cushionRef = useRef<THREE.InstancedMesh>(null)
  const backrestRef = useRef<THREE.InstancedMesh>(null)
  const brassTrimRef = useRef<THREE.InstancedMesh>(null)

  const geoms = useMemo(() => {
    return {
      // 0.645m width at 0.62m spacing ensures zero gaps along curved rows
      base: assetCache.getGeometry('z3-conn-seat-base-geo', () => new THREE.BoxGeometry(0.645, 0.36, 0.54)),
      cushion: assetCache.getGeometry('z3-conn-seat-cushion-geo', () => new THREE.BoxGeometry(0.64, 0.13, 0.48)),
      backrest: assetCache.getGeometry('z3-conn-seat-backrest-geo', () => new THREE.BoxGeometry(0.64, 0.56, 0.13)),
      brassTrim: assetCache.getGeometry('z3-conn-seat-brass-geo', () => new THREE.BoxGeometry(0.642, 0.035, 0.045)),
    }
  }, [])

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()

    seatTransforms.forEach((s, i) => {
      dummy.position.set(s.x, s.y + 0.18, s.z)
      dummy.rotation.set(0, s.rotY, 0)
      dummy.updateMatrix()
      baseRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(s.x, s.y + 0.4, s.z - 0.02)
      dummy.rotation.set(0, s.rotY, 0)
      dummy.updateMatrix()
      cushionRef.current?.setMatrixAt(i, dummy.matrix)

      const backSin = Math.sin(s.rotY)
      const backCos = Math.cos(s.rotY)
      dummy.position.set(s.x - backSin * 0.21, s.y + 0.7, s.z - backCos * 0.21)
      dummy.rotation.set(-0.08, s.rotY, 0)
      dummy.updateMatrix()
      backrestRef.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(s.x - backSin * 0.24, s.y + 0.98, s.z - backCos * 0.24)
      dummy.rotation.set(0, s.rotY, 0)
      dummy.updateMatrix()
      brassTrimRef.current?.setMatrixAt(i, dummy.matrix)
    })

    if (baseRef.current) baseRef.current.instanceMatrix.needsUpdate = true
    if (cushionRef.current) cushionRef.current.instanceMatrix.needsUpdate = true
    if (backrestRef.current) backrestRef.current.instanceMatrix.needsUpdate = true
    if (brassTrimRef.current) brassTrimRef.current.instanceMatrix.needsUpdate = true
  }, [seatTransforms])

  const roomWidth = ZONE3_HALL.halfWidth * 2
  const riserWidth = 14.8
  const concourseLen = ZONE3_HALL.zFront - ZONE3_THEATER.concourseZStart
  const concourseCenterZ = (ZONE3_HALL.zFront + ZONE3_THEATER.concourseZStart) / 2

  return (
    <group>
      {/* 1. 4 Elevated Auditorium Tiers & Warm Gold Aisle Strips */}
      {ZONE3_THEATER.tiers.map((tier) => {
        const tierLen = tier.zMax - tier.zMin
        const tierCenterZ = (tier.zMin + tier.zMax) / 2
        if (tier.y <= 0.01) {
          return (
            <group key={`tier-${tier.index}`}>
              <mesh position={[-1.66, 0.015, tierCenterZ]}>
                <boxGeometry args={[0.045, 0.02, tierLen]} />
                <primitive object={mats.aisleGoldGlow} attach="material" />
              </mesh>
              <mesh position={[1.66, 0.015, tierCenterZ]}>
                <boxGeometry args={[0.045, 0.02, tierLen]} />
                <primitive object={mats.aisleGoldGlow} attach="material" />
              </mesh>
            </group>
          )
        }

        return (
          <group key={`tier-${tier.index}`}>
            <mesh position={[0, tier.y / 2, tierCenterZ]} receiveShadow>
              <boxGeometry args={[riserWidth, tier.y, tierLen]} />
              <primitive object={mats.mainFloor} attach="material" />
            </mesh>
            <mesh position={[0, tier.y - 0.03, tier.zMin + 0.03]}>
              <boxGeometry args={[riserWidth + 0.02, 0.06, 0.06]} />
              <primitive object={mats.sideWallPanels} attach="material" />
            </mesh>
            <mesh position={[0, tier.y - 0.065, tier.zMin + 0.015]}>
              <boxGeometry args={[3.3, 0.025, 0.03]} />
              <primitive object={mats.aisleGoldGlow} attach="material" />
            </mesh>
            <mesh position={[-1.66, tier.y + 0.01, tierCenterZ]}>
              <boxGeometry args={[0.045, 0.02, tierLen]} />
              <primitive object={mats.aisleGoldGlow} attach="material" />
            </mesh>
            <mesh position={[1.66, tier.y + 0.01, tierCenterZ]}>
              <boxGeometry args={[0.045, 0.02, tierLen]} />
              <primitive object={mats.aisleGoldGlow} attach="material" />
            </mesh>
          </group>
        )
      })}

      {/* Elevated Rear Entrance Concourse (z: 8.0 to 17.0, y = 1.02m) */}
      <mesh position={[0, ZONE3_THEATER.concourseY / 2, concourseCenterZ]} receiveShadow>
        <boxGeometry args={[roomWidth, ZONE3_THEATER.concourseY, concourseLen]} />
        <primitive object={mats.mainFloor} attach="material" />
      </mesh>
      <mesh position={[0, ZONE3_THEATER.concourseY - 0.03, ZONE3_THEATER.concourseZStart + 0.03]}>
        <boxGeometry args={[roomWidth, 0.06, 0.06]} />
        <primitive object={mats.sideWallPanels} attach="material" />
      </mesh>
      <mesh position={[0, ZONE3_THEATER.concourseY - 0.065, ZONE3_THEATER.concourseZStart + 0.015]}>
        <boxGeometry args={[riserWidth, 0.025, 0.03]} />
        <primitive object={mats.aisleGoldGlow} attach="material" />
      </mesh>

      {/* Side Ramps connecting side exhibition wings (y=0) to rear concourse (y=1.02) */}
      {([-10.7, 10.7] as const).map((rx) => (
        <mesh
          key={`ramp-${rx}`}
          position={[rx, ZONE3_THEATER.concourseY / 2 - 0.02, 9.0]}
          rotation={[Math.atan2(ZONE3_THEATER.concourseY, 2.0), 0, 0]}
          receiveShadow
        >
          <boxGeometry args={[6.6, 0.14, 2.25]} />
          <primitive object={mats.mainFloor} attach="material" />
        </mesh>
      ))}

      {/* 2. Continuous Connected Auditorium Seats (4 draw calls total!) */}
      <instancedMesh
        ref={baseRef}
        args={[geoms.base, mats.sideWallPanels, seatCount]}
        castShadow={isHighQuality}
        receiveShadow
      />
      <instancedMesh
        ref={cushionRef}
        args={[geoms.cushion, mats.auditoriumSeats, seatCount]}
        castShadow={isHighQuality}
        receiveShadow
      />
      <instancedMesh
        ref={backrestRef}
        args={[geoms.backrest, mats.auditoriumSeats, seatCount]}
        castShadow={isHighQuality}
        receiveShadow
      />
      <instancedMesh
        ref={brassTrimRef}
        args={[geoms.brassTrim, mats.antiqueBrass, seatCount]}
      />
    </group>
  )
}
