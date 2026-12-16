import type { SubRoomObstacle } from './subRooms'
import { EYE_HEIGHT } from './layout'

/**
 * PHASE 02.1 — SPATIAL LAYOUT & ZONING CONSTANTS
 * Room 02: Contemporary Circular Heritage Gallery (penegerian-soekarno)
 *
 * Single source of truth for room envelope, spatial zones, object footprints,
 * circulation clearances, and collision obstacles.
 */

export const ROOM02_ENVELOPE = {
  width: 22.0,
  length: 28.0,
  height: 6.8,
  halfWidth: 11.0,
  zFront: 14.0,
  zBack: -14.0,
  entranceClearWidth: 3.1,
  spawnPosition: [0, EYE_HEIGHT, 11.6] as [number, number, number],
  spawnYaw: Math.PI,
  exitDoorPosition: [0, 0, 13.96] as [number, number, number],
  heroWallZ: -13.85,
  bounds: {
    minX: -10.1,
    maxX: 10.1,
    minZ: -13.1,
    maxZ: 13.1,
  },
} as const

export interface Room02ZoneBounds {
  id: string
  label: string
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  minY?: number
  maxY?: number
}

export const ROOM02_ZONES: Record<
  'entrance' | 'centralCircular' | 'leftWavyWall' | 'rightWavyWall' | 'rearHero' | 'overhead',
  Room02ZoneBounds
> = {
  entrance: {
    id: 'zone-a-entrance',
    label: 'Entrance & Orientation Zone',
    minX: -11.0,
    maxX: 11.0,
    minZ: 8.5,
    maxZ: 14.0,
  },
  centralCircular: {
    id: 'zone-b-central-circular',
    label: 'Central Circular Exhibition Zone',
    minX: -2.6,
    maxX: 2.6,
    minZ: -2.6,
    maxZ: 2.6,
    minY: 0.0,
    maxY: 1.15, // Low-profile to preserve Entrance -> Hero Wall axial sightline
  },
  leftWavyWall: {
    id: 'zone-c-left-wavy-wall',
    label: 'Left Wavy Wall Zone (Chronological Narrative)',
    minX: -11.0,
    maxX: -9.8,
    minZ: -12.0,
    maxZ: 12.0,
  },
  rightWavyWall: {
    id: 'zone-d-right-wavy-wall',
    label: 'Right Wavy Wall Zone (Dynamic Historical Highlights)',
    minX: 9.8,
    maxX: 11.0,
    minZ: -12.0,
    maxZ: 12.0,
  },
  rearHero: {
    id: 'zone-e-rear-hero',
    label: 'Rear Hero Exhibition Zone',
    minX: -11.0,
    maxX: 11.0,
    minZ: -14.0,
    maxZ: -8.5,
  },
  overhead: {
    id: 'zone-f-overhead',
    label: 'Overhead Architectural Zone (Circular Ceiling & 6 Radial Panels)',
    minX: -8.0,
    maxX: 8.0,
    minZ: -8.0,
    maxZ: 8.0,
    minY: 4.4,
    maxY: 6.8,
  },
}

/**
 * Planned footprints for Phase 02.2+ architectural & exhibition elements.
 * Coordinates are verified against circulation clearances (>= 2.8m viewing aprons).
 */
export const ROOM02_FOOTPRINTS = {
  centralCircularExhibition: {
    center: [0, 0, 0] as [number, number, number],
    outerRadius: 2.6,
    innerPlinthRadius: 1.4,
    maxSightlineHeight: 1.15,
  },
  circularCeiling: {
    center: [0, ROOM02_ENVELOPE.height, 0] as [number, number, number],
    outerRadius: 8.0,
    innerOculusRadius: 3.4,
  },
  suspendedPanels: {
    count: 6,
    radialDistance: 5.2,
    minBottomY: 4.4,
    anglesRad: [
      Math.PI / 6,
      Math.PI / 2,
      (5 * Math.PI) / 6,
      (7 * Math.PI) / 6,
      (3 * Math.PI) / 2,
      (11 * Math.PI) / 6,
    ] as const,
  },
  wavyWalls: {
    baseWallX: ROOM02_ENVELOPE.halfWidth,
    maxInwardProjection: 0.85,
    bayWallX: 10.65,
    bayWidth: 3.2,
    eyeLevelY: 1.65,
    frameCenterY: 2.05,
  },
  localFlatBays: [
    { id: 'bay-left-1', side: -1 as const, tier: 'supporting' as const, z: 7.2, x: -10.92 },
    { id: 'bay-left-2', side: -1 as const, tier: 'primary' as const, z: 0.0, x: -10.92 },
    { id: 'bay-left-3', side: -1 as const, tier: 'supporting' as const, z: -7.2, x: -10.92 },
    { id: 'bay-right-1', side: 1 as const, tier: 'supporting' as const, z: 7.2, x: 10.92 },
    { id: 'bay-right-2', side: 1 as const, tier: 'primary' as const, z: 0.0, x: 10.92 },
    { id: 'bay-right-3', side: 1 as const, tier: 'supporting' as const, z: -7.2, x: 10.92 },
  ] as const,
  existingExhibits: {
    leftVitrine: { position: [-6.2, 0, -2.0] as [number, number, number], length: 5.6, width: 1.3 },
    rightVitrine: { position: [6.2, 0, -2.0] as [number, number, number], length: 5.6, width: 1.3 },
    kiosk: { position: [6.2, 0, 6.6] as [number, number, number], rotationY: -Math.PI / 5 },
    benches: [
      [-6.2, 6.6] as [number, number],
      [-6.2, -8.6] as [number, number],
    ],
    statueRelativeToHeroWall: [0, 0, 1.9] as [number, number, number],
    introBoardRelativeToHeroWall: [0, 4.55, 0.13] as [number, number, number],
  },
} as const

/**
 * Collision obstacles for currently rendered Room 02 objects.
 */
export const ROOM02_EXISTING_OBSTACLES: SubRoomObstacle[] = [
  // Left GabledArchivalVitrine [-6.2, 0, -2.0] (1.3m x 5.6m + 0.16m plinth)
  { minX: -6.95, maxX: -5.45, minZ: -4.9, maxZ: 0.9 },
  // Right GabledArchivalVitrine [6.2, 0, -2.0]
  { minX: 5.45, maxX: 6.95, minZ: -4.9, maxZ: 0.9 },
  // InteractiveAudiovisualKiosk [6.2, 0, 6.6]
  { minX: 5.4, maxX: 7.0, minZ: 5.9, maxZ: 7.3 },
  // Left Benches [-6.2, 6.6] and [-6.2, -8.6]
  { minX: -6.75, maxX: -5.65, minZ: 5.2, maxZ: 8.0 },
  { minX: -6.75, maxX: -5.65, minZ: -10.0, maxZ: -7.2 },
  // Rear DiponegoroStatue Plaza [0, 0, -11.95] (3.4m x 3.8m * 0.95 scale)
  { minX: -1.7, maxX: 1.7, minZ: -13.85, maxZ: -10.1 },
]

/**
 * Full planned collision obstacles for ThirdPersonControls in Room 02
 * (approximates the R = 2.60m circular island with 3 overlapping AABBs
 * for accurate sliding collision without modifying the movement controller).
 */
export const ROOM02_PLANNED_OBSTACLES: SubRoomObstacle[] = [
  // Central Circular Exhibition Zone footprint (R = 2.60m, 3-AABB circular approximation)
  { minX: -2.6, maxX: 2.6, minZ: -1.15, maxZ: 1.15 },
  { minX: -1.15, maxX: 1.15, minZ: -2.6, maxZ: 2.6 },
  { minX: -1.9, maxX: 1.9, minZ: -1.9, maxZ: 1.9 },
  ...ROOM02_EXISTING_OBSTACLES,
]
