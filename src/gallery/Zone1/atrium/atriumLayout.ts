import { HALL, HALL_CENTER_Z, HALL_LENGTH, MEZZANINE_HEIGHT, MEZZANINE_Z_BACK, MEZZANINE_Z_BRIDGE } from '../layout'
import { ZONE1_PORTAL_DOORS } from '../subRooms'

/**
 * Grand Museum Atrium — Single Source of Truth Spatial Constants
 * Derived directly from the existing Base Zone (Zone 1) coordinates.
 */

export const NAVE = {
  halfWidth: 11.0, // 22.0m central nave between colonnades
  width: 22.0,
} as const

/** Structural bay lines along Z (8.0m module for Bays A0, A1, A2, B, C; 14.0m Great Bay D) */
export const BAY_Z = [32.0, 24.0, 16.0, 8.0, 0.0, -8.0] as const

/** Free-standing giant Corinthian column Z positions (Bay D spans via Great Arch) */
export const COLUMN_Z = [24.0, 16.0, 8.0, 0.0, -8.0] as const

/** Engaged wall respond Z positions at Front & Back walls */
export const RESPOND_Z = [HALL.zFront - 0.4, HALL.zBack + 0.4] as const

/** Giant Corinthian Order vertical proportions */
export const ORDER = {
  plinthHeight: 1.9,
  plinthWidth: 1.75,
  baseHeight: 0.38,
  shaftDiam: 1.3,
  capitalHeight: 1.65,
  entabBottom: 13.0,
  entabTop: 14.5,
} as const

/** Side aisle & visual-only upper loggia elevations */
export const AISLE = {
  innerX: NAVE.halfWidth,
  outerX: HALL.halfWidth,
  width: HALL.halfWidth - NAVE.halfWidth, // 7.0m
  lowerCeilingY: 9.0,
  loggiaRailHeight: 1.1,
  upperCeilingY: 14.5,
} as const

/** Attic story & elliptical barrel vault with integrated skylight */
export const VAULT = {
  atticBottomY: 14.5,
  springY: 16.0,
  a: NAVE.halfWidth, // 11.0m semi-major horizontal radius
  b: 6.5, // 6.5m vertical rise -> crownY = 22.5m
  crownY: 22.5,
  shellThickness: 0.35,
  skylightHalfWidth: 6.0,
} as const

/** Great Bay Arch framing twin staircases & Mezzanine (Bay D: z = -8 -> -21.6) */
export const GREAT_ARCH = {
  zFrom: -8.0,
  zTo: HALL.zBack + 0.4,
  springY: 7.7,
  crownY: 14.45,
} as const

/** Mezzanine deck derived from layout.ts */
export const MEZZANINE = {
  slabY: MEZZANINE_HEIGHT, // 4.8m
  walkY: MEZZANINE_HEIGHT + 0.14, // 4.94m
  zBridge: MEZZANINE_Z_BRIDGE, // -14.0m
  zBack: MEZZANINE_Z_BACK, // -21.8m
  depth: Math.abs(MEZZANINE_Z_BACK - MEZZANINE_Z_BRIDGE), // 7.8m
  pierX: [-11.0, -4.0, 4.0, 11.0] as const,
} as const

/** Protected TV / Display Board world exclusion volume */
export const PROTECTED_BOARD_BOX = {
  minX: -4.75,
  maxX: 4.75,
  minY: 7.1,
  maxY: 13.15,
  minZ: -22.0,
  maxZ: -20.8,
} as const

/** Protected Portal envelopes (each 3.7m W x 5.4m H) */
export const PORTAL_ENVELOPES = ZONE1_PORTAL_DOORS.map((p) => ({
  id: p.id,
  doorNumber: p.doorNumber,
  position: p.position,
  rotationY: p.rotationY,
  width: 3.7,
  height: 5.4,
}))

/** 6 AABB colliders for the free-standing giant nave columns (x = ±11.0, z = 8, 0, -8) */
export const COLUMN_COLLIDERS = [-1, 1].flatMap((side) =>
  COLUMN_Z.map((z) => ({
    minX: side * NAVE.halfWidth - 0.95,
    maxX: side * NAVE.halfWidth + 0.95,
    minZ: z - 0.95,
    maxZ: z + 0.95,
    maxY: MEZZANINE_HEIGHT,
  })),
)

/** 6 Circle obstacles for SpatialWayfinding3D Floor 1 path routing */
export const COLUMN_CIRCLE_OBSTACLES = [-1, 1].flatMap((side) =>
  COLUMN_Z.map((z) => ({
    x: side * NAVE.halfWidth,
    z,
    r: 1.25,
  })),
)

export { HALL, HALL_CENTER_Z, HALL_LENGTH }
