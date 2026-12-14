import { useMemo } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import type { Founder } from '../data/exhibits'
import { TheFoundersPrasasti } from '../TheFoundersPrasasti'
import { RoomIntroBoard } from '../RoomIntroBoard'
import { assetCache } from '../cache'
import { createLaurelMedallionGeometry } from '../atrium/geometry/ornaments'
import { createMoldedFrameGeometry, createPilasterCapitalGeometry } from './room01Geometry'
import { getRoom01NeutralMaterials } from './room01Materials'

interface Room01ExhibitionIntegrationProps {
  halfW: number
  zBack: number
  founders: Founder[]
  selectedFounderId: string | null
  hoveredId: string | null
  isMobile?: boolean
  onSelectFounder: (founder: Founder, event?: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
}

/**
 * Phase 02 — Exhibition Architectural Integration for Room 01:
 * - Center of room kept completely open and unobstructed (no central monuments).
 * - Right Wall (x = +halfW, z = 0): TheFoundersPrasasti framed as a monumental wall sanctuary.
 * - Rear Center Wall (z = zBack, x = 0): RoomIntroBoard ("Ruang Prakarsa Undip For All")
 *   framed as the central focal composition.
 */
export function Room01ExhibitionIntegration({
  halfW,
  zBack,
  founders,
  selectedFounderId,
  hoveredId,
  isMobile = false,
  onSelectFounder,
  onHover,
}: Room01ExhibitionIntegrationProps) {
  const mats = useMemo(() => getRoom01NeutralMaterials(), [])

  const geoms = useMemo(() => {
    return {
      // Rear Center Board Framing
      rearStep1: assetCache.getGeometry('r1-p2-rear-s1', () => new THREE.BoxGeometry(7.8, 0.16, 1.2)),
      rearStep2: assetCache.getGeometry('r1-p2-rear-s2', () => new THREE.BoxGeometry(7.2, 0.14, 0.9)),
      rearFrame: assetCache.getGeometry('r1-p2-rear-frame', () =>
        createMoldedFrameGeometry(5.55, 2.75, 0.16, 0.10),
      ),
      rearPilCap: assetCache.getGeometry('r1-p2-rear-cap', () =>
        createPilasterCapitalGeometry(0.66, 0.58, 0.34),
      ),
      rearMedallion: assetCache.getGeometry('r1-p2-rear-med', () =>
        createLaurelMedallionGeometry(0.36),
      ),
      // Right Wall Prasasti Sanctuary Podium
      rightStep1: assetCache.getGeometry('r1-p2-right-s1', () => new THREE.BoxGeometry(1.1, 0.18, 10.2)),
      rightStep1Trim: assetCache.getGeometry('r1-p2-right-s1t', () => new THREE.BoxGeometry(1.16, 0.04, 10.3)),
      rightMedallion: assetCache.getGeometry('r1-p2-right-med', () =>
        createLaurelMedallionGeometry(0.34),
      ),
    }
  }, [])

  return (
    <group name="Room01ExhibitionIntegration">
      {/* ================================================================
          A. CENTER/REAR WALL FOCAL COMPOSITION (z = zBack = -14.0m)
          RoomIntroBoard ("Ruang Prakarsa Undip For All")
          ================================================================ */}
      <group position={[0, 0, zBack]}>
        {/* Stepped Classical Podium Base */}
        <mesh position={[0, 0.08, 0.6]} geometry={geoms.rearStep1} material={mats.plinthDark} receiveShadow />
        <mesh position={[0, 0.23, 0.45]} geometry={geoms.rearStep2} material={mats.plinthMid} receiveShadow />

        {/* Flanking Monumental Corinthian Pilasters (x = ±3.8m) */}
        {[-3.8, 3.8].map((px) => (
          <group key={`r1-rear-pil-${px}`} position={[px, 0, 0.24]}>
            <mesh position={[0, 0.62, 0]} material={mats.plinthDark} castShadow receiveShadow>
              <boxGeometry args={[0.84, 1.24, 0.44]} />
            </mesh>
            <mesh position={[0, 1.27, 0]} material={mats.stoneWarm} castShadow receiveShadow>
              <boxGeometry args={[0.90, 0.08, 0.50]} />
            </mesh>
            <mesh position={[0, 3.62, 0]} material={mats.stoneLight} castShadow receiveShadow>
              <boxGeometry args={[0.66, 4.62, 0.34]} />
            </mesh>
            <mesh position={[0, 3.62, 0.175]} material={mats.stoneMid}>
              <boxGeometry args={[0.34, 4.05, 0.02]} />
            </mesh>
            <mesh
              position={[0, 5.93, 0]}
              geometry={geoms.rearPilCap}
              material={mats.stoneLight}
              castShadow
              receiveShadow
            />
          </group>
        ))}

        {/* Molded Dark Walnut Surround Framing the RoomIntroBoard */}
        <mesh position={[0, 2.95, 0.18]} geometry={geoms.rearFrame} material={mats.walnutPanel} castShadow receiveShadow />

        {/* Centered Frieze Laurel Medallion Above Board */}
        {!isMobile && (
          <mesh
            position={[0, 7.01, 0.32]}
            geometry={geoms.rearMedallion}
            material={mats.accentMutedBrass}
            castShadow
          />
        )}

        {/* RoomIntroBoard Mounted on Center Rear Wall */}
        <RoomIntroBoard
          roomId="yayasan-pendiri"
          position={[0, 2.95, 0.24]}
          rotationY={0}
          width={5.4}
          height={2.6}
          wallTheme="cobalt-ivory"
          isMobile={isMobile}
        />
      </group>

      {/* ================================================================
          B. RIGHT WALL HERO EXHIBITION (x = +halfW, z = 0)
          TheFoundersPrasasti Mounted on Right Wall Between z = ±5.0m
          ================================================================ */}
      <group position={[halfW, 0, 0]}>
        {/* Stepped Classical Wall Podium (clear of side pilaster bases) */}
        <mesh position={[-0.58, 0.09, 0]} geometry={geoms.rightStep1} material={mats.plinthDark} receiveShadow />
        <mesh position={[-0.58, 0.19, 0]} geometry={geoms.rightStep1Trim} material={mats.stoneWarm} receiveShadow />

        {/* Centered Frieze Laurel Medallion Above Prasasti */}
        {!isMobile && (
          <mesh
            position={[-0.32, 7.01, 0]}
            rotation={[0, -Math.PI / 2, 0]}
            geometry={geoms.rightMedallion}
            material={mats.accentMutedBrass}
            castShadow
          />
        )}

        {/* Preserved TheFoundersPrasasti Monument (8 Interactive Gold Medallions) */}
        <TheFoundersPrasasti
          founders={founders}
          position={[-0.46, 0.20, 0]}
          rotationY={-Math.PI / 2}
          selectedFounderId={selectedFounderId}
          hoveredId={hoveredId}
          isMobile={isMobile}
          onSelectFounder={onSelectFounder}
          onHover={onHover}
        />
      </group>
    </group>
  )
}
