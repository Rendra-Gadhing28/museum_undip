import { HALL } from './layout'
import { PortalDoor } from './PortalDoor'
import { GlassDisplayCabinet } from '../shared/GlassDisplayCabinet'
import { GlassCabinetExhibitionCollection } from '../shared/GlassCabinetExhibitionCollection'
import { MuseumClock } from './MuseumClock'
import { DirectoryBoard } from './DirectoryBoard'
import { AtriumArchitecture } from './atrium/AtriumArchitecture'
import { AtriumValidator } from './atrium/AtriumValidator'
import type { Zone1PortalDoor, Zone1RoomId } from './subRooms'

interface BaseZoneHallProps {
  isNearDirectory?: boolean
  hoveredId?: string | null
  isMobile?: boolean
  isLowQuality?: boolean
  portals?: Zone1PortalDoor[]
  openingPortalId?: Zone1RoomId | null
  activeRoomId?: Zone1RoomId | null
  onSelectPortal?: (roomId: Zone1RoomId) => void
  onDoorOpenComplete?: (roomId: Zone1RoomId) => void
  onHover?: (id: string | null) => void
}

/**
 * BaseZoneHall: Arsitektur Utama Base Zone (Central Orientation Hall)
 * Performa Teroptimasi:
 * - Menggunakan Central AssetCache untuk seluruh material (Zero material churn per frame)
 * - Shadow casting dimatikan untuk dekorasi kecil sekunder untuk menghemat fill rate GPU
 * - Geometri silinder Ionic & Medallion disederhanakan segmennya (16-20 seg)
 * - Menggunakan CeilingRoof bawaan untuk visual megah tanpa stuttering
 */
export function BaseZoneHall({
  isNearDirectory = false,
  hoveredId = null,
  isMobile = false,
  isLowQuality = false,
  portals = [],
  openingPortalId = null,
  activeRoomId = null,
  onSelectPortal,
  onDoorOpenComplete,
  onHover,
}: BaseZoneHallProps) {
  const halfW = HALL.halfWidth

  return (
    <group>
      {/* Grand Museum Atrium Architecture (Phase 01 Structural Blockout) */}
      <AtriumArchitecture
        isMobile={isMobile}
        isLowQuality={isLowQuality}
        portals={portals}
      />
      {import.meta.env.DEV && <AtriumValidator />}

      {/* 16. Fasilitas & Papan Direktori Museum (Jam & Lemari disembunyikan pada mode Low) */}
      {!isLowQuality && (
        <>
          <GlassDisplayCabinet
            name="GlassDisplayCabinetEast"
            position={[halfW - 0.72, 0, 27.5]}
            rotationY={-Math.PI / 2}
            isHovered={hoveredId === 'GlassDisplayCabinetEast'}
            onHover={onHover}
          >
            <GlassCabinetExhibitionCollection />
          </GlassDisplayCabinet>
          <GlassDisplayCabinet
            name="GlassDisplayCabinetWest"
            position={[-halfW + 0.72, 0, 27.5]}
            rotationY={Math.PI / 2}
            isHovered={hoveredId === 'GlassDisplayCabinetWest'}
            onHover={onHover}
          >
            <GlassCabinetExhibitionCollection />
          </GlassDisplayCabinet>
          <MuseumClock position={[-4.2, 0, HALL.zFront - 0.35]} rotationY={Math.PI} scale={2.4} />
        </>
      )}
      <DirectoryBoard
        position={[4.5, 0, 9.5]}
        rotationY={-Math.PI / 4}
        isNear={isNearDirectory}
      />

      {/* 18. 5 Portal Pintu Masuk Interaktif ke Sub-Ruang Galeri */}
      {portals.map((portal) => (
        <PortalDoor
          key={portal.id}
          variant="atrium"
          id={`portal-${portal.id}`}
          doorNumber={portal.doorNumber}
          title={portal.title}
          position={portal.position}
          rotationY={portal.rotationY}
          isHovered={hoveredId === `portal-${portal.id}`}
          isOpen={openingPortalId === portal.id}
          disableVistaBay={
            portal.id === 'yayasan-pendiri' ||
            portal.id === 'penegerian-soekarno' ||
            portal.id === 'rektorat-pimpinan' ||
            portal.id === 'pembangunan-kampus' ||
            portal.id === 'muladi-dome'
          }
          hideDoorLeaves={activeRoomId === portal.id}
          onSelect={() => onSelectPortal?.(portal.id)}
          onOpenComplete={() => onDoorOpenComplete?.(portal.id)}
          onHover={(id) => onHover?.(id)}
        />
      ))}
    </group>
  )
}
