import type { Zone1PortalDoor, Zone1RoomId } from '../subRooms'

/**
 * PHASE 01 — SPATIAL ARCHITECTURE & LAYOUT FOR THE 5 ROOM ENTRANCES
 *
 * Establishes deterministic coordinates, proportions, and clearances for all
 * five neoclassical open semicircular archway entrances (Ruang 01–05) inside
 * the Zone 1 Main Atrium without modifying room contents or CeremonialPodium.
 *
 * Coordinate convention (local to each portal group, facing +Z into the Atrium):
 * - X: [-halfSpan, +halfSpan] centered at portal centerline
 * - Y: 0 at floor/mezzanine deck level up to crownHeight
 * - Z: 0 at wall plane; negative Z = recessed archway soffit depth, positive Z = Atrium projection
 */
export const ARCHWAY_DIMENSIONS = {
  /** Clear open passage width between inner jamb faces */
  clearWidth: 3.1,
  halfClearWidth: 1.55,
  /** Height of vertical jambs up to the semicircular springing / impost line */
  springingY: 3.25,
  /** Semicircular arch radius (= halfClearWidth) */
  archRadius: 1.55,
  /** Arch crown apex height (springingY + archRadius) */
  apexY: 4.8,
  /** Masonry reveal / soffit depth recessed behind the wall plane */
  revealDepth: 0.72,
  /** Outer architectural surround envelope width (columns + entablature) */
  surroundWidth: 5.4,
  /** Flanking Corinthian column X offset from portal center */
  columnOffsetX: 2.15,
  /** Column pedestal, shaft, and capital heights */
  pedestalHeight: 0.92,
  columnBaseHeight: 0.28,
  columnShaftHeight: 3.35,
  columnCapitalHeight: 0.65,
  /** Entablature & cornice crown heights */
  entablatureY: 5.55,
  corniceTopY: 6.25,
  /** Minimum clear approach floor space in front of each archway */
  clearApproachDepth: 2.6,
} as const

export interface ArchwayWallOpening {
  xMin: number
  xMax: number
  yMin: number
  yMax: number
  springingY: number
  archRadius: number
}

export interface NeoclassicalEntranceSpec {
  id: Zone1RoomId
  doorNumber: string
  title: string
  wall: 'left' | 'right'
  level: 'ground' | 'mezzanine'
  position: [number, number, number]
  rotationY: number
  /** World-space Z center of the portal along the side wall */
  wallZ: number
  /** Local-space bounding opening for wall cut-out & unobstructed passage */
  opening: ArchwayWallOpening
  /** Local-space X coordinates of the symmetrical flanking column pair */
  flankingColumnXs: readonly [number, number]
}

/**
 * Builds deterministic spatial specifications for all 5 Room entrances (Ruang 01–05)
 * directly from ZONE1_PORTAL_DOORS so coordinates remain single-source-of-truth.
 */
export function buildNeoclassicalEntranceSpecs(
  portals: readonly Zone1PortalDoor[],
): NeoclassicalEntranceSpec[] {
  return portals.map((portal) => ({
    id: portal.id,
    doorNumber: portal.doorNumber,
    title: portal.title,
    wall: portal.wall,
    level: portal.position[1] > 2.0 ? 'mezzanine' : 'ground',
    position: portal.position,
    rotationY: portal.rotationY,
    wallZ: portal.position[2],
    opening: {
      xMin: -ARCHWAY_DIMENSIONS.halfClearWidth,
      xMax: ARCHWAY_DIMENSIONS.halfClearWidth,
      yMin: 0,
      yMax: ARCHWAY_DIMENSIONS.apexY,
      springingY: ARCHWAY_DIMENSIONS.springingY,
      archRadius: ARCHWAY_DIMENSIONS.archRadius,
    },
    flankingColumnXs: [
      -ARCHWAY_DIMENSIONS.columnOffsetX,
      ARCHWAY_DIMENSIONS.columnOffsetX,
    ] as const,
  }))
}
