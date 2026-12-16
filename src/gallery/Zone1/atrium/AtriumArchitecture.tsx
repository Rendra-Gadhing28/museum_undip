import { useMemo } from 'react'
import * as THREE from 'three'
import { assetCache } from '../cache'
import { BAY_Z, HALL, HALL_CENTER_Z, HALL_LENGTH, NAVE } from './atriumLayout'
import { ClassicalColumns } from './ClassicalColumn'
import { ArchitecturalCornice, DecorativeArches } from './ArchitecturalCornice'
import { ClassicalWallPanel } from './ClassicalWallPanel'
import { MonumentalDoorSurround } from './MonumentalDoorSurround'
import { StoneBalustrade } from './StoneBalustrade'
import { VaultedCeiling } from './VaultedCeiling'
import { ClassicalChandeliers } from './ClassicalChandeliers'
import { AisleSconces } from './AisleSconces'
import { getAtriumPBRMaterials } from './materials'
import { StaticMergeGroup } from './geometry/StaticMergeGroup'
import type { Zone1PortalDoor } from '../subRooms'

interface AtriumArchitectureProps {
  isMobile?: boolean
  isLowQuality?: boolean
  portals?: Zone1PortalDoor[]
}

/**
 * Phase 02 — Grand Museum Architectural Detailing.
 * Composes all classical architectural subsystems while preserving the Phase 01
 * 45m x 55m spatial envelope, all 5 room entrances, protected TV/display board,
 * twin staircase/mezzanine navigation, and existing museum furnishings.
 */
export function AtriumArchitecture({
  isMobile = false,
  isLowQuality = false,
  portals = [],
}: AtriumArchitectureProps) {
  const floorMats = useMemo(() => {
    const pbr = getAtriumPBRMaterials()
    return {
      floor: pbr.marbleFloor,
      floorBand: pbr.marbleEmperador,
      medallionOuter: pbr.marbleEmperadorMedallion,
      medallionMid: pbr.marbleFloor,
      medallionCore: pbr.navyScagliola,
      medallionGold: pbr.brassAged,
    }
  }, [])

  const floorGeoms = useMemo(() => ({
    medallionOuter: assetCache.getGeometry('p2-med-outer-g', () => new THREE.CylinderGeometry(5.2, 5.2, 0.008, 40)),
    medallionMid: assetCache.getGeometry('p2-med-mid-g', () => new THREE.CylinderGeometry(4.8, 4.8, 0.008, 40)),
    medallionRay: assetCache.getGeometry('p2-med-ray-g', () => new THREE.CylinderGeometry(4.3, 4.3, 0.008, 3, 1, false, 0, Math.PI / 16)),
    medallionCore: assetCache.getGeometry('p2-med-core-g', () => new THREE.CylinderGeometry(1.5, 1.5, 0.01, 28)),
    medallionGold: assetCache.getGeometry('p2-med-gold-g', () => new THREE.CylinderGeometry(0.9, 0.9, 0.012, 28)),
  }), [])

  return (
    <group name="AtriumBlockout">
      {/* 1. Floor & Preserved Radial Sunburst Medallion */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, HALL_CENTER_Z]}
        receiveShadow
        material={floorMats.floor}
      >
        <planeGeometry args={[HALL.halfWidth * 2, HALL_LENGTH]} />
      </mesh>
      <StaticMergeGroup name="AtriumFloorBandsMerged" chunkSize={16}>
      {[-1, 1].map((s) => (
        <mesh
          key={`floor-long-${s}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[s * NAVE.halfWidth, 0.003, HALL_CENTER_Z]}
          receiveShadow
          material={floorMats.floorBand}
        >
          <planeGeometry args={[1.45, HALL_LENGTH]} />
        </mesh>
      ))}
      {BAY_Z.map((bz) =>
        bz === 0 ? (
          [-13.9, 13.9].map((fx) => (
            <mesh
              key={`floor-trans-0-${fx}`}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[fx, 0.002, 0]}
              receiveShadow
              material={floorMats.floorBand}
            >
              <planeGeometry args={[17.2, 0.72]} />
            </mesh>
          ))
        ) : (
          <mesh
            key={`floor-trans-${bz}`}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.002, bz]}
            receiveShadow
            material={floorMats.floorBand}
          >
            <planeGeometry args={[HALL.halfWidth * 2, 0.72]} />
          </mesh>
        ),
      )}

      <group position={[0, 0.005, 0]}>
        <mesh position={[0, 0.004, 0]} receiveShadow material={floorMats.medallionOuter} geometry={floorGeoms.medallionOuter} />
        <mesh position={[0, 0.007, 0]} receiveShadow material={floorMats.medallionMid} geometry={floorGeoms.medallionMid} />
        {Array.from({ length: 16 }).map((_, i) => (
          <mesh
            key={`p2-ray-${i}`}
            position={[0, 0.009, 0]}
            rotation={[0, (i / 16) * Math.PI * 2, 0]}
            receiveShadow
            material={i % 2 === 0 ? floorMats.medallionOuter : floorMats.medallionGold}
            geometry={floorGeoms.medallionRay}
          />
        ))}
        <mesh position={[0, 0.012, 0]} receiveShadow material={floorMats.medallionCore} geometry={floorGeoms.medallionCore} />
        <mesh position={[0, 0.015, 0]} receiveShadow material={floorMats.medallionGold} geometry={floorGeoms.medallionGold} />
      </group>
      </StaticMergeGroup>

      {/* 2. Giant Corinthian Colonnade & Engaged Wall Responds */}
      <ClassicalColumns isLowQuality={isLowQuality} />

      {/* 3. Layered Entablature, Dentils, Modillions & Frieze Reliefs */}
      <ArchitecturalCornice isLowQuality={isLowQuality} />

      {/* 4. Great Bay Arches & Mezzanine Segmental Arches (Voussoirs & Keystones) */}
      <DecorativeArches />

      {/* 5. Classical Wall Paneling, Wainscoting, Front Portal & Back Board Aedicule */}
      <ClassicalWallPanel isLowQuality={isLowQuality} />

      {/* 6. Five Monumental Room Entrance Surrounds */}
      <MonumentalDoorSurround portals={portals} isLowQuality={isLowQuality} />

      {/* 7. Mezzanine Balustrades, Loggia Balustrades & Twin Curved Staircases */}
      <StoneBalustrade isLowQuality={isLowQuality} />

      {/* 8. Elliptical Barrel Vault, Coffers, Rosettes, Ribs & Skylight Structure */}
      <VaultedCeiling isLowQuality={isLowQuality} />

      {/* 9. Decorative Practical Fixtures (Chandeliers & Aisle Sconces) */}
      {!isLowQuality && (
        <>
          <ClassicalChandeliers isMobile={isMobile} />
          <AisleSconces />
        </>
      )}
    </group>
  )
}
