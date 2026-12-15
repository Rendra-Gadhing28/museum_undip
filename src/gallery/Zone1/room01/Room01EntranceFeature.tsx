import { useMemo } from 'react'
import { Text } from '@react-three/drei'
import { assetCache } from '../cache'
import { PortalDoor } from '../PortalDoor'
import { createLaurelMedallionGeometry } from '../atrium/geometry/ornaments'
import {
  createMoldedFrameGeometry,
  createPilasterCapitalGeometry,
  createTriangularPedimentGeometry,
} from './room01Geometry'
import { getRoom01NeutralMaterials } from './room01Materials'

interface Room01EntranceFeatureProps {
  zFront: number
  hoveredId: string | null
  isMobile?: boolean
  active?: boolean
  onExitRoom: () => void
  onHover: (id: string | null) => void
}

/**
 * Phase 02 — Monumental Entrance Architectural Feature for Room 01 (z = +14.0m):
 * - Preserves the exact PortalDoor position, ID ("exit-to-base-zone"), rotation, and trigger.
 * - Layered door surround strictly outside the 3.70m x 5.40m PortalDoor envelope.
 * - Engaged Corinthian pilasters, stepped architrave jambs, 3-part entablature,
 *   integrated room identification plaque, and triangular pediment with laurel medallion.
 */
export function Room01EntranceFeature({
  zFront,
  hoveredId,
  isMobile = false,
  active = true,
  onExitRoom,
  onHover,
}: Room01EntranceFeatureProps) {
  const mats = useMemo(() => getRoom01NeutralMaterials(), [])

  const geoms = useMemo(() => {
    return {
      pilasterCap: assetCache.getGeometry('r1-p2-ent-cap', () =>
        createPilasterCapitalGeometry(0.58, 0.52, 0.30),
      ),
      pediment: assetCache.getGeometry('r1-p2-ent-ped', () =>
        createTriangularPedimentGeometry(5.5, 0.98, 0.40),
      ),
      medallion: assetCache.getGeometry('r1-p2-ent-med', () =>
        createLaurelMedallionGeometry(0.30),
      ),
      sidePanelFrame: assetCache.getGeometry('r1-p2-ent-sideframe', () =>
        createMoldedFrameGeometry(2.2, 3.8, 0.14, 0.08),
      ),
    }
  }, [])

  return (
    <group name="Room01EntranceFeature">
      {/* Monumental Surround (facing -Z into Room 01) */}
      <group position={[0, 0, zFront - 0.14]} rotation={[0, Math.PI, 0]}>
        {/* 1. Stepped Stone Architrave Jambs (strictly outside ±1.56m door frame) */}
        {[-1.72, 1.72].map((jx) => (
          <mesh
            key={`r1-ent-jamb-${jx}`}
            position={[jx, 2.08, 0.10]}
            material={mats.stoneLight}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.28, 4.16, 0.22]} />
          </mesh>
        ))}

        {/* 2. Flanking Engaged Classical Pilasters (x = ±2.28m, clear of ±1.85m plaque) */}
        {[-2.28, 2.28].map((px) => (
          <group key={`r1-ent-pil-${px}`} position={[px, 0, 0.20]}>
            {/* Pedestal Base */}
            <mesh position={[0, 0.56, 0]} material={mats.plinthDark} castShadow receiveShadow>
              <boxGeometry args={[0.74, 1.12, 0.40]} />
            </mesh>
            <mesh position={[0, 1.15, 0]} material={mats.stoneWarm} castShadow receiveShadow>
              <boxGeometry args={[0.78, 0.08, 0.44]} />
            </mesh>
            {/* Pilaster Shaft */}
            <mesh position={[0, 3.04, 0]} material={mats.stoneLight} castShadow receiveShadow>
              <boxGeometry args={[0.58, 3.72, 0.30]} />
            </mesh>
            {/* Recessed Vertical Panel */}
            <mesh position={[0, 3.04, 0.155]} material={mats.stoneMid}>
              <boxGeometry args={[0.30, 3.24, 0.02]} />
            </mesh>
            {/* Corinthian-Inspired Capital */}
            <mesh
              position={[0, 4.90, 0]}
              geometry={geoms.pilasterCap}
              material={mats.stoneLight}
              castShadow
              receiveShadow
            />
          </group>
        ))}

        {/* 3. Overhead Entablature & Cornice (y = 6.24 -> 7.08m, clear above 5.78m PortalDoor header) */}
        <group position={[0, 6.24, 0.22]}>
          {/* Architrave */}
          <mesh position={[0, 0.10, 0]} material={mats.stoneLight} castShadow receiveShadow>
            <boxGeometry args={[5.32, 0.20, 0.38]} />
          </mesh>
          {/* Frieze */}
          <mesh position={[0, 0.38, 0]} material={mats.stoneMid} receiveShadow>
            <boxGeometry args={[5.20, 0.36, 0.34]} />
          </mesh>
          {/* Integrated Room Identification Plaque */}
          <group position={[0, 0.38, 0.18]}>
            <mesh material={mats.plinthDark}>
              <boxGeometry args={[3.55, 0.26, 0.04]} />
            </mesh>
            <Text
              position={[0, 0, 0.025]}
              fontSize={0.13}
              color="#e6decb"
              anchorX="center"
              anchorY="middle"
              letterSpacing={0.05}
            >
              RUANG 01 • PRAKARSA UNDIP FOR ALL
            </Text>
          </group>
          {/* Projecting Cornice */}
          <mesh position={[0, 0.68, 0.06]} material={mats.stoneLight} castShadow receiveShadow>
            <boxGeometry args={[5.76, 0.24, 0.52]} />
          </mesh>
        </group>

        {/* 4. Classical Triangular Pediment & Laurel Medallion (y = 7.04 -> 8.02m) */}
        <group position={[0, 7.04, 0.24]}>
          <mesh geometry={geoms.pediment} material={mats.stoneLight} castShadow receiveShadow />
          {!isMobile && (
            <mesh position={[0, 0.38, 0.22]} geometry={geoms.medallion} material={mats.accentMutedBrass} castShadow />
          )}
        </group>

        {/* 5. Flanking Vestibule Wall Framing Panels (clear of RoomIntroBoard) */}
        {[-4.4, 4.4].map((vx) => (
          <group key={`r1-ent-vframe-${vx}`} position={[vx, 3.6, -0.02]}>
            <mesh geometry={geoms.sidePanelFrame} material={mats.walnutPanel} receiveShadow />
          </group>
        ))}
      </group>

      {/* Preserved Exit Portal Door to Base Zone (hidden when previewed from Atrium to avoid double-door occlusion) */}
      {active && (
        <PortalDoor
          id="exit-to-base-zone"
          doorNumber="KELUAR"
          title="Kembali ke Aula Utama"
          position={[0, 0, zFront - 0.04]}
          rotationY={Math.PI}
          isHovered={hoveredId === 'exit-to-base-zone'}
          onSelect={onExitRoom}
          onHover={onHover}
          variant="exit"
        />
      )}
    </group>
  )
}
