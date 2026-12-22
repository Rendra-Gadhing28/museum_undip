import { useMemo } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import type { Founder, HistoryExhibit } from './data/exhibits'
import { SalonItem } from './HistoryArchivesWing'
import { GlassDisplayCabinet } from '../shared/GlassDisplayCabinet'
import { GlassCabinetExhibitionCollection } from '../shared/GlassCabinetExhibitionCollection'
import { computeSubRoomDimensions } from './subRooms'
import { assetCache } from './cache'
import { getRoom01NeutralMaterials } from './room01/room01Materials'
import { createMoldedFrameGeometry } from './room01/room01Geometry'
import { Room01WallArchitecture } from './room01/Room01WallArchitecture'
import { Room01CeilingArchitecture } from './room01/Room01CeilingArchitecture'
import { Room01EntranceFeature } from './room01/Room01EntranceFeature'
import { Room01ExhibitionIntegration } from './room01/Room01ExhibitionIntegration'
import { Room01Lighting } from './room01/Room01Lighting'

interface GalleryRoom01Props {
  founders: Founder[]
  histories: HistoryExhibit[]
  selectedFounderId: string | null
  selectedHistoryId: string | null
  hoveredId: string | null
  isMobile?: boolean
  active?: boolean
  onSelectFounder: (founder: Founder, event?: ThreeEvent<MouseEvent>) => void
  onSelectHistory: (exhibit: HistoryExhibit, event?: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
  onExitRoom: () => void
}

/**
 * PHASE 02 — ROOM 01 CLASSICAL MUSEUM ARCHITECTURAL DETAILING
 * Ruang 01: Ruang Prakarsa Undip For All (yayasan-pendiri)
 *
 * Dimensions derived from single source of truth (computeSubRoomDimensions):
 * - Width: 20.0m (halfW = 10.0m, X in [-10.0, +10.0])
 * - Length: 28.0m (Z in [-14.0, +14.0])
 * - Clear Ceiling Height: 8.2m (7.6m dropped coffer soffit, 8.2m upper coffer bays)
 * - Open central ceremonial hall:
 *   - Center/Rear Wall (-Z): RoomIntroBoard ("Ruang Prakarsa Undip For All")
 *   - Right Wall (+X): TheFoundersPrasasti (center) + Info Panels (outer bays)
 *   - Left Wall (-X): 4 Historical Archive Frames in arched bays
 */
export function GalleryRoom01({
  founders,
  histories,
  selectedFounderId,
  selectedHistoryId,
  hoveredId,
  isMobile = false,
  active = true,
  onSelectFounder,
  onSelectHistory,
  onHover,
  onExitRoom,
}: GalleryRoom01Props) {
  const dims = useMemo(
    () => computeSubRoomDimensions(founders.length + histories.length, 'yayasan-pendiri'),
    [founders.length, histories.length],
  )

  const roomW = dims.halfWidth * 2 // 20.0m
  const roomL = dims.length // 28.0m
  const roomH = dims.height // 8.2m
  const halfW = dims.halfWidth // 10.0m
  const zFront = dims.zFront // +14.0m
  const zBack = dims.zBack // -14.0m

  const mats = useMemo(() => getRoom01NeutralMaterials(), [])

  const geoms = useMemo(() => {
    return {
      floor: assetCache.getGeometry('r1-blk-floor-geo', () => new THREE.PlaneGeometry(roomW, roomL)),
      centerRunner: assetCache.getGeometry('r1-p2-center-runner', () => new THREE.PlaneGeometry(4.8, 22.0)),
      centerBorder: assetCache.getGeometry('r1-p2-center-border', () => new THREE.PlaneGeometry(5.16, 22.36)),
      infoBacking: assetCache.getGeometry('r1-p2-info-back', () => new THREE.BoxGeometry(3.0, 2.0, 0.06)),
      infoFrame: assetCache.getGeometry('r1-p2-info-frame', () =>
        createMoldedFrameGeometry(3.0, 2.0, 0.12, 0.09),
      ),
    }
  }, [roomW, roomL])

  const leftBayZs = [7.5, 2.5, -2.5, -7.5]

  const rightInfoPanels = [
    {
      z: 7.5,
      title: 'AKTA PENDIRIAN 1956',
      body: '21 Desember 1956 • Akta Notaris R.M. Soeprapto No. 59 sebagai landasan hukum Yayasan Universitas Semarang.',
    },
    {
      z: -7.5,
      title: 'PERESMIAN 9 JANUARI 1957',
      body: 'Pembukaan kuliah perdana Universitas Semarang dengan Mr. Imam Bardjo sebagai Presiden pertama.',
    },
  ]

  return (
    <group>
      {/* Layered Cinematic Museum Lighting & Atmosphere (High / Medium / Low) */}
      <Room01Lighting
        zFront={zFront}
        zBack={zBack}
        halfW={halfW}
        isMobile={isMobile}
        isPreviewMode={!active}
      />

      {/* ============================================================
          A. OPEN CEREMONIAL FLOOR & CENTRAL RUNNER (20m x 28m)
          ============================================================ */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        geometry={geoms.floor}
        material={mats.floorBase}
        receiveShadow
      />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.004, 0]}
        geometry={geoms.centerBorder}
        material={mats.floorBorder}
        receiveShadow
      />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.008, 0]}
        geometry={geoms.centerRunner}
        material={mats.floorAisle}
        receiveShadow
      />

      {/* ============================================================
          B. MONUMENTAL WALL ARCHITECTURE (Pilasters, Arches, Entablature)
          ============================================================ */}
      <Room01WallArchitecture
        roomW={roomW}
        roomL={roomL}
        roomH={roomH}
        halfW={halfW}
        zFront={zFront}
        zBack={zBack}
        isMobile={isMobile}
      />

      {/* ============================================================
          C. COFFERED CEILING ARCHITECTURE (8.2m Clear Height, 7.6m Soffit)
          ============================================================ */}
      <Room01CeilingArchitecture
        roomW={roomW}
        roomL={roomL}
        roomH={roomH}
        halfW={halfW}
        zFront={zFront}
        zBack={zBack}
        isMobile={isMobile}
      />

      {/* ============================================================
          D. MONUMENTAL ENTRANCE ARCHITECTURAL FEATURE (z = +14.0m)
          ============================================================ */}
      <Room01EntranceFeature
        zFront={zFront}
        hoveredId={hoveredId}
        isMobile={isMobile}
        active={active}
        onExitRoom={onExitRoom}
        onHover={onHover}
      />

      {/* ============================================================
          E. EXHIBITION INTEGRATION (Center Wall Board & Right Wall Prasasti)
          ============================================================ */}
      <Room01ExhibitionIntegration
        halfW={halfW}
        zBack={zBack}
        founders={founders}
        selectedFounderId={selectedFounderId}
        hoveredId={hoveredId}
        isMobile={isMobile}
        onSelectFounder={onSelectFounder}
        onHover={onHover}
      />

      {/* Glass Display Cabinets Flanking Rear Center Wall (clear of pilasters & dado rail) */}
      <GlassDisplayCabinet
        name="Room01DisplayCabinetWest"
        position={[-7.0, 0, zBack + 0.65]}
        rotationY={0}
        isHovered={hoveredId === 'Room01DisplayCabinetWest'}
        onHover={onHover}
      >
        <GlassCabinetExhibitionCollection />
      </GlassDisplayCabinet>
      <GlassDisplayCabinet
        name="Room01DisplayCabinetEast"
        position={[7.0, 0, zBack + 0.65]}
        rotationY={0}
        isHovered={hoveredId === 'Room01DisplayCabinetEast'}
        onHover={onHover}
      >
        <GlassCabinetExhibitionCollection />
      </GlassDisplayCabinet>

      {/* ============================================================
          F. LEFT WALL EXHIBITION (4 Historical Archive Frames in Arched Bays)
          ============================================================ */}
      {histories.map((item, idx) => {
        const bayZ = leftBayZs[idx] ?? 0
        return (
          <group key={item.id}>
            <SalonItem
              config={{
                exhibitId: item.id,
                z: bayZ,
                y: 2.85,
                width: 2.2,
                height: 1.75,
                frameColor: '#b2935d',
              }}
              exhibit={item}
              position={[-halfW + 0.14, 2.85, bayZ]}
              rotationY={Math.PI / 2}
              isSelected={selectedHistoryId === item.id}
              isHovered={hoveredId === item.id}
              isMobile={isMobile}
              onSelect={onSelectHistory}
              onHover={onHover}
            />
          </group>
        )
      })}

      {/* ============================================================
          G. RIGHT WALL OUTER BAYS (Historical Info Panels at z = ±7.5m)
          ============================================================ */}
      {rightInfoPanels.map((panel) => (
        <group
          key={panel.title}
          position={[halfW - 0.14, 2.85, panel.z]}
          rotation={[0, -Math.PI / 2, 0]}
        >
          <mesh geometry={geoms.infoBacking} material={mats.walnutCase} />
          <mesh position={[0, 0, 0.02]} geometry={geoms.infoFrame} material={mats.accentMutedBrass} />
          <Text
            position={[0, 0.42, 0.06]}
            fontSize={0.19}
            maxWidth={2.6}
            textAlign="center"
            color="#e5d7b8"
            anchorX="center"
            anchorY="middle"
          >
            {panel.title}
          </Text>
          <Text
            position={[0, -0.18, 0.06]}
            fontSize={0.125}
            maxWidth={2.6}
            textAlign="center"
            color="#d8d4cc"
            anchorX="center"
            anchorY="middle"
          >
            {panel.body}
          </Text>
        </group>
      ))}
    </group>
  )
}
