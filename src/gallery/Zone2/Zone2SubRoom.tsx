import { useMemo } from 'react'
import * as THREE from 'three'
import { Text } from '@react-three/drei'
import { assetCache } from '../Zone1/cache'
import { GlassDisplayCabinet } from '../shared/GlassDisplayCabinet'
import { GlassCabinetExhibitionCollection } from '../shared/GlassCabinetExhibitionCollection'
import { ZONE2_PALETTE } from './layout'
import {
  computeZone2SubRoomDimensions,
  getZone2RoomExhibits,
  type Zone2PortalDoor,
} from './subRooms'
import { createFacultyTexture, createResearchTexture } from './textures'
import { HistoricalWallBay } from './components/HistoricalWallSystem'
import { HistoricalPortalDoor } from './components/HistoricalPortalDoor'
import { HistoricalWallSconce } from './components/HistoricalDecor'
import { CampusTransformationDiorama } from './CampusTransformationDiorama'
import type { Zone2Exhibit } from './types'

interface Zone2SubRoomProps {
  portal: Zone2PortalDoor
  selectedId: string | null
  hoveredId: string | null
  isMobile?: boolean
  onSelectExhibit: (exhibit: Zone2Exhibit) => void
  onHover: (id: string | null) => void
  onExitRoom: () => void
}

/**
 * Zone 2 Enterable Exhibition Sub-Room (Ruang 01 – Ruang 05)
 * Shares the Historical Research Palette & optimized zona2 PBR assets:
 * - Warm beige limestone tiles (zona2-tiles)
 * - Dark walnut wainscoting & doors (zona2-wood)
 * - Aged Ivory plaster walls & Ivory ceiling trim
 * - Burgundy fabric runner & accents (zona2-fabric)
 * - Antique Brass frames & responsive room header signage
 */
export function Zone2SubRoom({
  portal,
  selectedId,
  hoveredId,
  isMobile = false,
  onSelectExhibit,
  onHover,
  onExitRoom,
}: Zone2SubRoomProps) {
  const exhibits = useMemo(() => getZone2RoomExhibits(portal), [portal])
  const dims = useMemo(
    () => computeZone2SubRoomDimensions(exhibits.length, portal.id),
    [exhibits.length, portal.id],
  )

  const { halfWidth, length, height, zFront, zBack } = dims
  const width = halfWidth * 2
  const headerW = Math.max(4.4, Math.min(width * 0.56, 9.2))

  const mats = useMemo(() => {
    return {
      floor: assetCache.getPBRMaterial('z2-sub-floor-tiles', 'zona2-tiles', {
        color: '#e5dac6',
        repeat: [6, 8],
        roughness: 0.56,
        metalness: 0.04,
      }),
      walnut: assetCache.getPBRMaterial('z2-wall-walnut-v2', 'zona2-wood', {
        color: '#8c725e',
        repeat: [4, 2],
        roughness: 0.5,
        metalness: 0.04,
      }),
      burgundyRunner: assetCache.getPBRMaterial('z2-sub-runner-burgundy', 'zona2-fabric', {
        color: '#9c4e48',
        repeat: [1, 8],
        roughness: 0.88,
        metalness: 0.02,
      }),
      ceilingIvory: assetCache.getPBRMaterial('z2-ceil-ivory', 'plaster-white', {
        color: ZONE2_PALETTE.agedIvoryLight,
        repeat: [4, 6],
        roughness: 0.85,
      }),
      brass: assetCache.getPBRMaterial('z2-antique-brass', 'metal-gold', {
        color: ZONE2_PALETTE.antiqueBrass,
        roughness: 0.34,
        metalness: 0.84,
      }),
      deepNavy: assetCache.getMaterial('z2-monument-navy', () => new THREE.MeshStandardMaterial({
        color: ZONE2_PALETTE.deepNavy,
        roughness: 0.72,
      })),
    }
  }, [])

  // Split exhibits evenly across Left and Right gallery walls
  const leftExhibits = exhibits.filter((_, idx) => idx % 2 === 0)
  const rightExhibits = exhibits.filter((_, idx) => idx % 2 === 1)

  const computePanelZ = (index: number, count: number) => {
    if (count <= 1) return 0
    const usableLen = length - 6.8
    const step = usableLen / Math.max(1, count - 1)
    return usableLen / 2 - index * step
  }

  return (
    <group>
      {/* 1. Limestone Tiles Floor & Burgundy Heritage Runner */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[width, length]} />
        <primitive object={mats.floor} attach="material" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[2.4, length - 2.4]} />
        <primitive object={mats.burgundyRunner} attach="material" />
      </mesh>
      {/* Brass Runner Borders */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.24, 0.012, 0]}>
        <planeGeometry args={[0.06, length - 2.4]} />
        <primitive object={mats.brass} attach="material" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.24, 0.012, 0]}>
        <planeGeometry args={[0.06, length - 2.4]} />
        <primitive object={mats.brass} attach="material" />
      </mesh>

      {/* 2. Three-Layer Historical Walls */}
      <HistoricalWallBay
        width={length}
        height={height}
        position={[-halfWidth, 0, 0]}
        rotationY={Math.PI / 2}
        panelCount={4}
      />
      <HistoricalWallBay
        width={length}
        height={height}
        position={[halfWidth, 0, 0]}
        rotationY={-Math.PI / 2}
        panelCount={4}
      />
      <HistoricalWallBay
        width={width}
        height={height}
        position={[0, 0, zFront]}
        rotationY={Math.PI}
        panelCount={4}
      />
      <HistoricalWallBay
        width={width}
        height={height}
        position={[0, 0, zBack]}
        rotationY={0}
        panelCount={4}
      />

      {/* 3. Ivory Coffered Ceiling & Walnut Beams */}
      <mesh position={[0, height, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, length]} />
        <primitive object={mats.ceilingIvory} attach="material" />
      </mesh>
      {[-3.2, 0, 3.2].map((bz) => (
        <mesh key={`sub-beam-${bz}`} position={[0, height - 0.1, bz]}>
          <boxGeometry args={[width, 0.22, 0.32]} />
          <primitive object={mats.walnut} attach="material" />
        </mesh>
      ))}

      {/* 4. Responsive Room Header Banner on Rear Focal Wall */}
      <group position={[0, 4.95, zBack + 0.16]}>
        <mesh castShadow>
          <boxGeometry args={[headerW, 1.15, 0.12]} />
          <primitive object={mats.brass} attach="material" />
        </mesh>
        <mesh position={[0, 0, 0.07]}>
          <boxGeometry args={[headerW - 0.18, 0.98, 0.02]} />
          <primitive object={mats.deepNavy} attach="material" />
        </mesh>
        <Text
          position={[0, 0.22, 0.09]}
          fontSize={Math.min(0.18, headerW * 0.026)}
          color={ZONE2_PALETTE.antiqueBrassBright}
          anchorX="center"
          anchorY="middle"
          maxWidth={headerW * 0.88}
          textAlign="center"
        >
          {portal.doorNumber} • ZONA 2 UNIVERSITAS DIPONEGORO
        </Text>
        <Text
          position={[0, -0.14, 0.09]}
          fontSize={Math.min(0.28, headerW * 0.04)}
          color="#F5EBDC"
          anchorX="center"
          anchorY="middle"
          maxWidth={headerW * 0.88}
          textAlign="center"
        >
          {portal.title.toUpperCase()}
        </Text>
      </group>

      {/* 5. Left & Right Wall Exhibition Panels */}
      {leftExhibits.map((exhibit, idx) => (
        <SubRoomExhibitPanel
          key={exhibit.id}
          exhibit={exhibit}
          position={[-(halfWidth - 0.18), 2.85, computePanelZ(idx, leftExhibits.length)]}
          rotationY={Math.PI / 2}
          isSelected={selectedId === exhibit.id}
          isHovered={hoveredId === exhibit.id}
          isMobile={isMobile}
          onSelect={() => onSelectExhibit(exhibit)}
          onHover={(hover) => onHover(hover ? exhibit.id : null)}
        />
      ))}

      {rightExhibits.map((exhibit, idx) => (
        <SubRoomExhibitPanel
          key={exhibit.id}
          exhibit={exhibit}
          position={[halfWidth - 0.18, 2.85, computePanelZ(idx, rightExhibits.length)]}
          rotationY={-Math.PI / 2}
          isSelected={selectedId === exhibit.id}
          isHovered={hoveredId === exhibit.id}
          isMobile={isMobile}
          onSelect={() => onSelectExhibit(exhibit)}
          onHover={(hover) => onHover(hover ? exhibit.id : null)}
        />
      ))}

      {/* 6. Special Centerpiece in Room 03: CampusTransformationDiorama */}
      {portal.id === 'transformasi-kampus' && (
        <CampusTransformationDiorama
          position={[0, 0, -1.0]}
          isSelected={selectedId === 'zone2-centerpiece-diorama'}
          isHovered={hoveredId === 'centerpiece-diorama'}
          onSelect={onSelectExhibit}
          onHover={onHover}
        />
      )}

      {/* 7. Wall Sconces & Glass Display Cabinets */}
      <HistoricalWallSconce position={[-(halfWidth - 0.12), 3.3, zBack + 2.2]} rotationY={Math.PI / 2} isMobile={isMobile} />
      <HistoricalWallSconce position={[halfWidth - 0.12, 3.3, zBack + 2.2]} rotationY={-Math.PI / 2} isMobile={isMobile} />
      <GlassDisplayCabinet
        name={`Zone2SubCabinetWest-${portal.id}`}
        position={[-(halfWidth - 1.85), 0, zBack + 0.72]}
        rotationY={0}
        isHovered={hoveredId === `Zone2SubCabinetWest-${portal.id}`}
        onHover={onHover}
      >
        <GlassCabinetExhibitionCollection />
      </GlassDisplayCabinet>
      <GlassDisplayCabinet
        name={`Zone2SubCabinetEast-${portal.id}`}
        position={[halfWidth - 1.85, 0, zBack + 0.72]}
        rotationY={0}
        isHovered={hoveredId === `Zone2SubCabinetEast-${portal.id}`}
        onHover={onHover}
      >
        <GlassCabinetExhibitionCollection />
      </GlassDisplayCabinet>

      {/* 8. Exit Historical Portal Door (Back to Zone 2 Base Zone Hall) */}
      <HistoricalPortalDoor
        id="zone2-exit-door"
        doorNumber="KELUAR"
        title="Aula Utama Zona 2"
        subtitle="Kembali ke Historical Heritage Hall"
        position={[0, 0, zFront - 0.06]}
        rotationY={Math.PI}
        variant="exit"
        isHovered={hoveredId === 'zone2-exit-door'}
        onSelect={onExitRoom}
        onHover={onHover}
      />
    </group>
  )
}

function SubRoomExhibitPanel({
  exhibit,
  position,
  rotationY,
  isSelected,
  isHovered,
  isMobile,
  onSelect,
  onHover,
}: {
  exhibit: Zone2Exhibit
  position: [number, number, number]
  rotationY: number
  isSelected: boolean
  isHovered: boolean
  isMobile: boolean
  onSelect: () => void
  onHover: (hover: boolean) => void
}) {
  const texture = useMemo(() => {
    return exhibit.category === 'faculty'
      ? createFacultyTexture(exhibit)
      : createResearchTexture(exhibit)
  }, [exhibit])

  const brassMat = useMemo(
    () =>
      assetCache.getPBRMaterial('z2-antique-brass', 'metal-gold', {
        color: ZONE2_PALETTE.antiqueBrass,
        roughness: 0.34,
        metalness: 0.84,
      }),
    [],
  )

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover(true)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        onHover(false)
      }}
    >
      {/* Heritage Walnut Outer Frame */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.85, 2.15, 0.1]} />
        <meshStandardMaterial
          color={isSelected ? '#673C38' : isHovered ? '#5d4638' : ZONE2_PALETTE.heritageWalnut}
          roughness={0.48}
        />
      </mesh>
      {/* Antique Brass Inner Trim */}
      <mesh position={[0, 0, 0.055]}>
        <boxGeometry args={[2.72, 2.02, 0.02]} />
        <primitive object={brassMat} attach="material" />
      </mesh>
      {/* Exhibit Canvas Face */}
      <mesh position={[0, 0, 0.072]}>
        <planeGeometry args={[2.62, 1.92]} />
        <meshStandardMaterial map={texture} roughness={0.42} metalness={0.04} />
      </mesh>
      {/* Warm Picture Accent Lamp */}
      <mesh position={[0, 1.22, 0.14]}>
        <boxGeometry args={[0.9, 0.06, 0.14]} />
        <primitive object={brassMat} attach="material" />
      </mesh>
      {!isMobile && (
        <pointLight
          position={[0, 1.05, 0.45]}
          color="#ffebc7"
          intensity={1.3}
          distance={4.2}
          decay={1.8}
        />
      )}
    </group>
  )
}
