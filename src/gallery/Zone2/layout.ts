/**
 * Zone 2 Layout & Dimensions — Historical Knowledge & Research Heritage Hall
 *
 * Rectangular Grand Historical Hall (24m wide × 20m long × 7.8m ceiling)
 * Symmetrical composition with 5 independent gallery portals:
 * - Left Wall: Portal 01 & Portal 02
 * - Right Wall: Portal 03 & Portal 04
 * - Rear Feature Wall: Portal 05 (centered) + Monument Header
 * - Center Axis: CampusTransformationDiorama & Orientation Area
 */

export const ZONE2_PALETTE = {
  agedIvory: '#D9CBB5',
  agedIvoryLight: '#E5DAC7',
  agedIvoryWarm: '#CFC1AA',
  antiqueTaupe: '#8B765D',
  heritageWalnut: '#49372C',
  heritageWalnutDark: '#36281F',
  deepNavy: '#302C38',
  antiqueBrass: '#A88650',
  antiqueBrassBright: '#C4A269',
  vintageBurgundy: '#673C38',
} as const

export const ZONE2_HALL = {
  halfWidth: 12.0, // 24.0m wide grand historical hall
  height: 7.8,     // 7.8m coffered ceiling height
  zFront: 10.0,    // Front entrance wall
  zBack: -10.0,    // Rear feature wall
} as const

export const ZONE2_HALL_LENGTH = ZONE2_HALL.zFront - ZONE2_HALL.zBack // 20.0m
export const ZONE2_HALL_CENTER_Z = (ZONE2_HALL.zFront + ZONE2_HALL.zBack) / 2 // 0.0m

export const ZONE2_EYE_HEIGHT = 1.65
export const ZONE2_START_POSITION: [number, number, number] = [0, ZONE2_EYE_HEIGHT, 8.0]
export const ZONE2_WALK_SPEED = 3.6
export const ZONE2_RUN_SPEED = 7.2

export const ZONE2_BOUNDS = {
  minX: -(ZONE2_HALL.halfWidth - 1.35),
  maxX: ZONE2_HALL.halfWidth - 1.35,
  minZ: ZONE2_HALL.zBack + 1.45,
  maxZ: ZONE2_HALL.zFront - 1.35,
} as const

/** Center Axis: Diorama, Monument & Orientation */
export const DIORAMA_POS: [number, number, number] = [0, 0, -0.5]
export const MONUMENT_POS: [number, number, number] = [0, 4.95, ZONE2_HALL.zBack + 0.22]
export const ZONE2_DIRECTORY_POS: [number, number, number] = [4.2, 0, 6.2]
export const ZONE2_ORIENTATION_DESK_POS: [number, number, number] = [-4.2, 0, 6.2]
export const ZONE2_DIRECTORY_PROXIMITY_RADIUS = 3.2

/** Quick Waypoint Teleport Targets */
export const ZONE2_TARGETS = {
  entrance: [0, ZONE2_EYE_HEIGHT, 8.0] as [number, number, number],
  faculties: [-6.5, ZONE2_EYE_HEIGHT, 0.0] as [number, number, number],
  transformation: [0, ZONE2_EYE_HEIGHT, 3.2] as [number, number, number],
  research: [6.5, ZONE2_EYE_HEIGHT, 0.0] as [number, number, number],
  achievements: [6.5, ZONE2_EYE_HEIGHT, -4.2] as [number, number, number],
  monument: [0, ZONE2_EYE_HEIGHT, -6.2] as [number, number, number],
}

/** Legacy Wing Constants (preserved for Phase 2 sub-room reuse) */
export const FACULTY_WALL_X = -(ZONE2_HALL.halfWidth - 0.2)
export const FACULTY_START_Z = 8.8
export const FACULTY_SPACING = 3.1
export const FACULTY_PANEL_Y = 2.9

export const RESEARCH_WALL_X = ZONE2_HALL.halfWidth - 0.2
export const RESEARCH_START_Z = 6.5
export const RESEARCH_SPACING = 6.2
export const RESEARCH_PANEL_Y = 2.8
