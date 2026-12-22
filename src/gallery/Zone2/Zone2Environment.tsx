import { useMemo } from 'react'
import * as THREE from 'three'
import { Text } from '@react-three/drei'
import { GlassDisplayCabinet } from '../shared/GlassDisplayCabinet'
import { GlassCabinetExhibitionCollection } from '../shared/GlassCabinetExhibitionCollection'
import { assetCache } from '../Zone1/cache'
import {
  ZONE2_DIRECTORY_POS,
  ZONE2_HALL,
  ZONE2_HALL_CENTER_Z,
  ZONE2_HALL_LENGTH,
  ZONE2_ORIENTATION_DESK_POS,
  ZONE2_PALETTE,
} from './layout'
import { ZONE2_PORTAL_DOORS, type Zone2PortalDoor } from './subRooms'
import { createJavaneseMedallionTexture } from './textures'
import {
  ACHIEVEMENT_EXHIBITS,
  FACULTY_EXHIBITS,
  RESEARCH_EXHIBITS,
  TRANSFORMATION_EXHIBITS,
  ZONE2_MONUMENT,
} from './data/zone2Exhibits'
import type { Zone2Exhibit } from './types'
import { HistoricalWallBay, RecessedWallNiche } from './components/HistoricalWallSystem'
import { HistoricalColumn } from './components/HistoricalColumns'
import { HistoricalCofferedCeiling } from './components/HistoricalCofferedCeiling'
import { HistoricalPortalDoor } from './components/HistoricalPortalDoor'
import {
  HistoricalOrientationDesk,
  HistoricalWallSconce,
  Zone2DirectoryStand,
} from './components/HistoricalDecor'

interface Zone2EnvironmentProps {
  hoveredId?: string | null
  isNearDirectory?: boolean
  isMobile?: boolean
  onSelectMonument?: (exhibit: Zone2Exhibit) => void
  onSelectPortal?: (portal: Zone2PortalDoor) => void
  onHover?: (id: string | null) => void
}

const ZONE2_INTRO_EXHIBIT: Zone2Exhibit = {
  id: 'zone2-heritage-hall-intro',
  title: 'Historical Knowledge & Research Heritage Hall',
  category: 'monument',
  period: 'Era Ekspansi & Inovasi',
  shortLabel: 'Zona 2 • The Growth of Knowledge',
  subtitle: 'Mekarnya Fakultas, Transformasi Kampus & Riset Kelautan Undip',
  description:
    'Aula utama Zona 2 memetakan perjalanan intelektual Universitas Diponegoro melalui lima ruang galeri: Fakultas Perintis, Ekspansi Keilmuan, Transformasi Kampus, Riset & Inovasi Kelautan, serta Pengabdian & Reputasi Dunia.',
  fullContent:
    'Zona 2 ("The Growth of Knowledge") menghadirkan kisah pertumbuhan Universitas Diponegoro dari empat fakultas perintis (FH, FEB, FT, FK) hingga menjadi universitas riset bereputasi global dengan 11 fakultas dan sekolah vokasi.\n\nDari pusat aula ini, pengunjung dapat mengamati Diorama Transformasi Kampus (Pleburan, Tembalang, dan Jepara) serta memasuki lima pintu galeri tematik di sekeliling ruangan.',
  highlights: [
    'Ruang 01 & 02: Sejarah 11 Fakultas Universitas Diponegoro',
    'Ruang 03: Transformasi Kampus Pleburan, Tembalang & Jepara',
    'Ruang 04 & 05: Riset PIP Bina Kelautan, Paten, KKN Tematik & Reputasi Global',
  ],
  badge: 'Orientasi Zona 2',
}

/**
 * Zone 2 Base Zone — Historical Knowledge & Research Heritage Hall
 *
 * Architectural composition:
 * - 24m × 20m × 7.8m symmetrical Grand Historical Hall
 * - Aged limestone flooring with walnut perimeter border, brass inlay & Javanese geometric medallion
 * - Three-layer historical walls (walnut wainscoting, aged ivory plaster + pilasters, layered cornice)
 * - Selected recessed wall niches displaying verified UNDIP exhibits
 * - Perimeter fluted limestone columns with Ionic-inspired capitals
 * - Historic coffered ceiling with warm cove lighting & central chandelier
 * - 5 consistent rounded-arch Historical Portal Doors (2 Left, 2 Right, 1 Rear)
 */
export function Zone2Environment({
  hoveredId = null,
  isNearDirectory = false,
  isMobile = false,
  onSelectMonument,
  onSelectPortal,
  onHover,
}: Zone2EnvironmentProps) {
  const medallionTexture = useMemo(() => createJavaneseMedallionTexture(), [])

  const mats = useMemo(() => {
    return {
      limestoneFloor: assetCache.getPBRMaterial('z2-floor-tiles-v2', 'zona2-tiles', {
        color: '#e5dac6', // Warm beige limestone tiles (Tiles142)
        repeat: [10, 8],
        roughness: 0.56,
        metalness: 0.04,
        normalScale: 0.25,
      }),
      walnutBorder: assetCache.getPBRMaterial('z2-floor-walnut-v2', 'zona2-wood', {
        color: '#8c725e',
        repeat: [10, 1],
        roughness: 0.52,
        metalness: 0.04,
      }),
      brassInlay: assetCache.getPBRMaterial('z2-antique-brass', 'metal-gold', {
        color: ZONE2_PALETTE.antiqueBrass,
        roughness: 0.34,
        metalness: 0.84,
      }),
      deepNavy: assetCache.getMaterial('z2-monument-navy', () => new THREE.MeshStandardMaterial({
        color: ZONE2_PALETTE.deepNavy,
        roughness: 0.7,
        metalness: 0.12,
      })),
    }
  }, [])

  const halfW = ZONE2_HALL.halfWidth
  const width = halfW * 2
  const height = ZONE2_HALL.height
  const length = ZONE2_HALL_LENGTH
  const centerZ = ZONE2_HALL_CENTER_Z

  // Responsive header plate widths scaled to building width
  const frontBannerW = Math.max(4.8, Math.min(width * 0.34, 9.6))
  const rearBannerW = Math.max(4.4, Math.min(width * 0.3, 8.6))

  // Perimeter column coordinates (clear of all 5 portals & central walkway)
  const columnPositions: [number, number, number][] = [
    [-(halfW - 1.15), 0, 8.2],
    [-(halfW - 1.15), 0, 0.0],
    [-(halfW - 1.15), 0, -8.2],
    [halfW - 1.15, 0, 8.2],
    [halfW - 1.15, 0, 0.0],
    [halfW - 1.15, 0, -8.2],
    [-3.1, 0, ZONE2_HALL.zBack + 1.05],
    [3.1, 0, ZONE2_HALL.zBack + 1.05],
  ]

  return (
    <group>
      {/* ================================================================
          1. HISTORICAL LIMESTONE FLOORING & JAVANESE GEOMETRIC MEDALLION
         ================================================================ */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, centerZ]} receiveShadow>
        <planeGeometry args={[width, length]} />
        <primitive object={mats.limestoneFloor} attach="material" />
      </mesh>

      {/* Dark Walnut Perimeter Borders */}
      <mesh position={[0, 0.008, ZONE2_HALL.zFront - 0.38]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width, 0.76]} />
        <primitive object={mats.walnutBorder} attach="material" />
      </mesh>
      <mesh position={[0, 0.008, ZONE2_HALL.zBack + 0.38]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width, 0.76]} />
        <primitive object={mats.walnutBorder} attach="material" />
      </mesh>
      <mesh position={[-(halfW - 0.38), 0.008, centerZ]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[0.76, length - 1.52]} />
        <primitive object={mats.walnutBorder} attach="material" />
      </mesh>
      <mesh position={[halfW - 0.38, 0.008, centerZ]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[0.76, length - 1.52]} />
        <primitive object={mats.walnutBorder} attach="material" />
      </mesh>

      {/* Restrained Antique Brass Floor Inlay Frame */}
      <mesh position={[0, 0.011, ZONE2_HALL.zFront - 0.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width - 1.6, 0.07]} />
        <primitive object={mats.brassInlay} attach="material" />
      </mesh>
      <mesh position={[0, 0.011, ZONE2_HALL.zBack + 0.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width - 1.6, 0.07]} />
        <primitive object={mats.brassInlay} attach="material" />
      </mesh>
      <mesh position={[-(halfW - 0.8), 0.011, centerZ]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.07, length - 1.54]} />
        <primitive object={mats.brassInlay} attach="material" />
      </mesh>
      <mesh position={[halfW - 0.8, 0.011, centerZ]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.07, length - 1.54]} />
        <primitive object={mats.brassInlay} attach="material" />
      </mesh>

      {/* Central Indonesian-Inspired Geometric Floor Medallion */}
      <mesh position={[0, 0.013, -0.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8.4, 8.4]} />
        <meshStandardMaterial
          map={medallionTexture}
          roughness={0.54}
          metalness={0.08}
        />
      </mesh>

      {/* ================================================================
          2. THREE-LAYER HISTORICAL WALLS (4 PERIMETER WALLS)
         ================================================================ */}
      {/* Left Wall */}
      <HistoricalWallBay
        width={length}
        height={height}
        position={[-halfW, 0, centerZ]}
        rotationY={Math.PI / 2}
        panelCount={6}
      />

      {/* Right Wall */}
      <HistoricalWallBay
        width={length}
        height={height}
        position={[halfW, 0, centerZ]}
        rotationY={-Math.PI / 2}
        panelCount={6}
      />

      {/* Front Entrance Wall */}
      <HistoricalWallBay
        width={width}
        height={height}
        position={[0, 0, ZONE2_HALL.zFront]}
        rotationY={Math.PI}
        panelCount={6}
      />

      {/* Rear Feature Wall */}
      <HistoricalWallBay
        width={width}
        height={height}
        position={[0, 0, ZONE2_HALL.zBack]}
        rotationY={0}
        panelCount={6}
      />

      {/* ================================================================
          3. SELECTED RECESSED WALL NICHES (VERIFIED ARCHIVAL CONTENT)
         ================================================================ */}
      {/* Left Wall Center Niche (between Portal 01 & Portal 02) */}
      <RecessedWallNiche
        position={[-(halfW - 0.08), 3.35, 0]}
        rotationY={Math.PI / 2}
        exhibit={FACULTY_EXHIBITS[0]}
        variant="navy"
        isHovered={hoveredId === FACULTY_EXHIBITS[0].id}
        onSelect={onSelectMonument}
        onHover={onHover}
      />

      {/* Right Wall Center Niche (between Portal 03 & Portal 04) */}
      <RecessedWallNiche
        position={[halfW - 0.08, 3.35, 0]}
        rotationY={-Math.PI / 2}
        exhibit={RESEARCH_EXHIBITS[0]}
        variant="burgundy"
        isHovered={hoveredId === RESEARCH_EXHIBITS[0].id}
        onSelect={onSelectMonument}
        onHover={onHover}
      />

      {/* Rear Wall Flanking Niches */}
      <RecessedWallNiche
        position={[-5.9, 3.35, ZONE2_HALL.zBack + 0.08]}
        rotationY={0}
        exhibit={TRANSFORMATION_EXHIBITS[0]}
        variant="navy"
        isHovered={hoveredId === TRANSFORMATION_EXHIBITS[0].id}
        onSelect={onSelectMonument}
        onHover={onHover}
      />
      <RecessedWallNiche
        position={[5.9, 3.35, ZONE2_HALL.zBack + 0.08]}
        rotationY={0}
        exhibit={ACHIEVEMENT_EXHIBITS[0]}
        variant="burgundy"
        isHovered={hoveredId === ACHIEVEMENT_EXHIBITS[0].id}
        onSelect={onSelectMonument}
        onHover={onHover}
      />

      {/* ================================================================
          4. ENTRANCE & REAR FOCAL SIGNAGE
         ================================================================ */}
      {/* Front Entrance Wall Architrave Header (responsive to building width) */}
      <group position={[0, 4.1, ZONE2_HALL.zFront - 0.14]} rotation={[0, Math.PI, 0]}>
        <mesh>
          <boxGeometry args={[frontBannerW, 1.5, 0.14]} />
          <primitive object={mats.brassInlay} attach="material" />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <boxGeometry args={[frontBannerW - 0.2, 1.32, 0.02]} />
          <primitive object={mats.deepNavy} attach="material" />
        </mesh>
        <Text
          position={[0, 0.24, 0.1]}
          fontSize={Math.min(0.22, frontBannerW * 0.028)}
          color={ZONE2_PALETTE.antiqueBrassBright}
          anchorX="center"
          anchorY="middle"
          maxWidth={frontBannerW * 0.88}
          textAlign="center"
        >
          ZONA 2 • HISTORICAL KNOWLEDGE & RESEARCH HERITAGE HALL
        </Text>
        <Text
          position={[0, -0.18, 0.1]}
          fontSize={Math.min(0.32, frontBannerW * 0.042)}
          color="#F5EBDC"
          anchorX="center"
          anchorY="middle"
          maxWidth={frontBannerW * 0.88}
          textAlign="center"
        >
          THE GROWTH OF KNOWLEDGE
        </Text>
      </group>

      {/* Rear Feature Wall Upper Monument Header (above Portal 05, responsive to building width) */}
      <group
        position={[0, 6.08, ZONE2_HALL.zBack + 0.16]}
        onClick={(e) => {
          e.stopPropagation()
          onSelectMonument?.(ZONE2_MONUMENT)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          onHover?.('zone2-monument')
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          onHover?.(null)
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[rearBannerW, 1.02, 0.14]} />
          <primitive object={mats.brassInlay} attach="material" />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <boxGeometry args={[rearBannerW - 0.18, 0.86, 0.02]} />
          <primitive object={mats.deepNavy} attach="material" />
        </mesh>
        <Text
          position={[0, 0.14, 0.1]}
          fontSize={Math.min(0.23, rearBannerW * 0.032)}
          color={ZONE2_PALETTE.antiqueBrassBright}
          anchorX="center"
          anchorY="middle"
          maxWidth={rearBannerW * 0.88}
          textAlign="center"
        >
          MONUMEN THE GROWTH OF KNOWLEDGE
        </Text>
        <Text
          position={[0, -0.18, 0.1]}
          fontSize={Math.min(0.14, rearBannerW * 0.02)}
          color={ZONE2_PALETTE.agedIvory}
          anchorX="center"
          anchorY="middle"
          maxWidth={rearBannerW * 0.88}
          textAlign="center"
        >
          Pena Emas & Kitab Pengetahuan Berkelanjutan UNDIP • Klik untuk Detail
        </Text>
      </group>

      {/* ================================================================
          5. PERIMETER FLUTED LIMESTONE COLUMNS & WALL SCONCES
         ================================================================ */}
      {columnPositions.map((pos, idx) => (
        <HistoricalColumn key={`col-${idx}`} position={pos} height={height} />
      ))}

      {/* Wall Sconces flanking portals & niches */}
      <HistoricalWallSconce position={[-(halfW - 0.12), 3.4, 6.8]} rotationY={Math.PI / 2} isMobile={isMobile} />
      <HistoricalWallSconce position={[-(halfW - 0.12), 3.4, 1.8]} rotationY={Math.PI / 2} isMobile={isMobile} />
      <HistoricalWallSconce position={[-(halfW - 0.12), 3.4, -1.8]} rotationY={Math.PI / 2} isMobile={isMobile} />
      <HistoricalWallSconce position={[-(halfW - 0.12), 3.4, -6.8]} rotationY={Math.PI / 2} isMobile={isMobile} />

      <HistoricalWallSconce position={[halfW - 0.12, 3.4, 6.8]} rotationY={-Math.PI / 2} isMobile={isMobile} />
      <HistoricalWallSconce position={[halfW - 0.12, 3.4, 1.8]} rotationY={-Math.PI / 2} isMobile={isMobile} />
      <HistoricalWallSconce position={[halfW - 0.12, 3.4, -1.8]} rotationY={-Math.PI / 2} isMobile={isMobile} />
      <HistoricalWallSconce position={[halfW - 0.12, 3.4, -6.8]} rotationY={-Math.PI / 2} isMobile={isMobile} />

      {/* ================================================================
          6. FIVE HISTORICAL GALLERY PORTALS (2 LEFT, 2 RIGHT, 1 REAR)
         ================================================================ */}
      {ZONE2_PORTAL_DOORS.map((portal) => (
        <HistoricalPortalDoor
          key={portal.id}
          id={portal.id}
          doorNumber={portal.doorNumber}
          title={portal.title}
          subtitle={portal.subtitle}
          position={portal.position}
          rotationY={portal.rotationY}
          isHovered={hoveredId === portal.id}
          onSelect={() => onSelectPortal?.(portal)}
          onHover={onHover ?? (() => {})}
        />
      ))}

      {/* ================================================================
          7. CENTRAL ORIENTATION AREA & UNIVERSITY LIBRARY FURNITURE
         ================================================================ */}
      <Zone2DirectoryStand
        position={ZONE2_DIRECTORY_POS}
        rotationY={-0.38}
        isNear={isNearDirectory}
      />

      <HistoricalOrientationDesk
        position={ZONE2_ORIENTATION_DESK_POS}
        rotationY={0.38}
        introExhibit={ZONE2_INTRO_EXHIBIT}
        isHovered={hoveredId === 'zone2-orientation-desk'}
        onSelectIntro={onSelectMonument}
        onHover={onHover}
      />

      {/* Glass Display Cabinets in rear corners */}
      <GlassDisplayCabinet
        name="Zone2HallDisplayCabinetWest"
        position={[-9.2, 0, ZONE2_HALL.zBack + 0.72]}
        rotationY={0}
        isHovered={hoveredId === 'Zone2HallDisplayCabinetWest'}
        onHover={onHover}
      >
        <GlassCabinetExhibitionCollection />
      </GlassDisplayCabinet>
      <GlassDisplayCabinet
        name="Zone2HallDisplayCabinetEast"
        position={[9.2, 0, ZONE2_HALL.zBack + 0.72]}
        rotationY={0}
        isHovered={hoveredId === 'Zone2HallDisplayCabinetEast'}
        onHover={onHover}
      >
        <GlassCabinetExhibitionCollection />
      </GlassDisplayCabinet>

      {/* ================================================================
          8. HISTORIC COFFERED CEILING & CHANDELIER
         ================================================================ */}
      <HistoricalCofferedCeiling isMobile={isMobile} />
    </group>
  )
}
