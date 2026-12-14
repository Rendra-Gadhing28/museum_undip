/**
 * Museum Virtual Undip — Zone 3 Layout & Spatial Dimensions
 * Curved Immersive Heritage Theater: "The Heritage of UNDIP"
 *
 * Room: 28m wide × 34m deep × 10m tall
 * Screen: ~21m arc width × 6.0m tall, 115° gentle curve (>= 15.5m from front seating)
 * Seating: 4 elevated tiers with continuous connected rows & central/side aisles
 */

export const ZONE3_PALETTE = {
  warmIvory: '#E9E0D0',
  heritageTaupe: '#A89579',
  walnutBrown: '#604735',
  darkWalnut: '#3E2A1E',
  mutedNavy: '#26394C',
  deepNavy: '#152333',
  antiqueGold: '#B39459',
  warmGoldLight: '#E5B85C',
  acousticDark: '#1E2026',
  travertine: '#DDD2BE',
} as const

export const ZONE3_HALL = {
  halfWidth: 14.0, // 28.0m width
  height: 10.0,    // 10.0m ceiling height
  zFront: 17.0,    // Entrance concourse & exit wall
  zBack: -17.0,    // Curved screen wall
} as const

export const ZONE3_HALL_LENGTH = ZONE3_HALL.zFront - ZONE3_HALL.zBack // 34.0m
export const ZONE3_HALL_CENTER_Z = (ZONE3_HALL.zFront + ZONE3_HALL.zBack) / 2 // 0.0m

export const ZONE3_THEATER = {
  screenCenter: [0, 0, -5.8] as [number, number, number],
  screenRadius: 10.5,
  screenArcRad: (115 * Math.PI) / 180,
  screenHeight: 6.0,
  screenBottomY: 1.75,
  screenSegments: 64,
  stageCenter: [0, 0, -10.8] as [number, number, number],
  stageRadius: 4.5,
  stageHeight: 0.36,
  tiers: [
    { index: 0, zMin: -0.8, zMax: 1.4, y: 0.0 },
    { index: 1, zMin: 1.4, zMax: 3.6, y: 0.34 },
    { index: 2, zMin: 3.6, zMax: 5.8, y: 0.68 },
    { index: 3, zMin: 5.8, zMax: 8.0, y: 1.02 },
  ],
  concourseY: 1.02,
  concourseZStart: 8.0,
  centralAisleHalfW: 1.65,
  sideAisleStartX: 7.4,
} as const

export const ZONE3_EYE_HEIGHT = 1.65
export const ZONE3_START_POSITION: [number, number, number] = [0, ZONE3_THEATER.concourseY + ZONE3_EYE_HEIGHT, 14.5]
export const ZONE3_WALK_SPEED = 3.8
export const ZONE3_RUN_SPEED = 7.6

export const ZONE3_BOUNDS = {
  minX: -(ZONE3_HALL.halfWidth - 1.3),
  maxX: ZONE3_HALL.halfWidth - 1.3,
  minZ: -15.0,
  maxZ: ZONE3_HALL.zFront - 1.3,
  maxY: ZONE3_HALL.height - 0.5,
} as const

export const ZONE3_DIRECTORY_POS: [number, number, number] = [4.2, ZONE3_THEATER.concourseY, 13.6]
export const ZONE3_DIRECTORY_PROXIMITY_RADIUS = 3.0

/** Waypoints Teleportasi & Navigasi */
export const ZONE3_TARGETS = {
  entrance: [0, ZONE3_THEATER.concourseY + ZONE3_EYE_HEIGHT, 14.5] as [number, number, number],
  prasasti: [0, ZONE3_THEATER.stageHeight + ZONE3_EYE_HEIGHT, -8.0] as [number, number, number],
  photos: [-10.2, ZONE3_EYE_HEIGHT, -2.5] as [number, number, number],
  artifacts: [10.2, ZONE3_EYE_HEIGHT, -2.5] as [number, number, number],
  legacy: [-8.6, ZONE3_EYE_HEIGHT, -6.5] as [number, number, number],
  documents: [8.6, ZONE3_EYE_HEIGHT, -6.5] as [number, number, number],
  cinema: [0, ZONE3_EYE_HEIGHT, 0.3] as [number, number, number],
} as const

/**
 * Computes exact floor elevation (y) at any (x, z) inside the tiered theater.
 */
export function getZone3FloorHeight(x: number, z: number): number {
  const absX = Math.abs(x)

  if (z >= ZONE3_THEATER.concourseZStart) {
    if (absX >= ZONE3_THEATER.sideAisleStartX && z < 10.0) {
      const t = (z - ZONE3_THEATER.concourseZStart) / (10.0 - ZONE3_THEATER.concourseZStart)
      return Math.max(0, Math.min(1, t)) * ZONE3_THEATER.concourseY
    }
    return ZONE3_THEATER.concourseY
  }

  if (absX >= ZONE3_THEATER.sideAisleStartX) {
    return 0
  }

  const dxStage = x - ZONE3_THEATER.stageCenter[0]
  const dzStage = z - ZONE3_THEATER.stageCenter[2]
  if (Math.hypot(dxStage, dzStage) <= ZONE3_THEATER.stageRadius) {
    return ZONE3_THEATER.stageHeight
  }

  for (const tier of ZONE3_THEATER.tiers) {
    if (z >= tier.zMin && z < tier.zMax) {
      return tier.y
    }
  }

  return 0
}

export interface SeatSnapTarget {
  seatPos: [number, number, number]
  seatYaw: number
  standPos: [number, number, number]
}

/**
 * Finds the nearest continuous seating spot within 2.1m of (x, z) so the user can press E to sit.
 */
export function findNearestSeat(x: number, z: number): SeatSnapTarget | null {
  let best: SeatSnapTarget | null = null
  let bestDist = 2.15

  for (const tier of ZONE3_THEATER.tiers) {
    const rowZ = (tier.zMin + tier.zMax) / 2
    for (const side of [-1, 1] as const) {
      for (let c = 0; c < 8; c++) {
        const sx = side * (2.25 + c * 0.62)
        const curveOffsetZ = -Math.pow((Math.abs(sx) - 2.25) / 6.0, 2) * 0.25
        const sz = rowZ + curveOffsetZ
        const d = Math.hypot(x - sx, z - sz)
        if (d < bestDist) {
          bestDist = d
          // Face toward the curved screen center (0, -16.3)
          const yawToScreen = Math.atan2(-sx, -16.3 - sz)
          // Stand back in the nearest aisle (central aisle or side aisle)
          const standX = Math.abs(sx) < 4.5 ? side * 1.15 : side * 7.85
          best = {
            seatPos: [sx, tier.y + 0.36, sz],
            seatYaw: yawToScreen,
            standPos: [standX, Math.abs(sx) < 4.5 ? tier.y : 0, sz],
          }
        }
      }
    }
  }

  return best
}

interface AABBCollider {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

const ZONE3_OBSTACLES: AABBCollider[] = [
  // Left & right continuous seating banks
  { minX: -7.15, maxX: -1.85, minZ: -0.65, maxZ: 7.85 },
  { minX: 1.85, maxX: 7.15, minZ: -0.65, maxZ: 7.85 },
  // 4 Interactive Heritage Kiosks
  { minX: -9.6, maxX: -8.3, minZ: -8.5, maxZ: -7.3 },
  { minX: 8.3, maxX: 9.6, minZ: -8.5, maxZ: -7.3 },
  { minX: -9.8, maxX: -8.5, minZ: 12.2, maxZ: 13.4 },
  { minX: 8.5, maxX: 9.8, minZ: 12.2, maxZ: 13.4 },
  // Side Artifact Display Vitrines
  { minX: -13.2, maxX: -11.6, minZ: -8.2, maxZ: -6.4 },
  { minX: -13.2, maxX: -11.6, minZ: 2.2, maxZ: 4.0 },
  { minX: 11.6, maxX: 13.2, minZ: -8.2, maxZ: -6.4 },
  { minX: 11.6, maxX: 13.2, minZ: 2.2, maxZ: 4.0 },
]

export function resolveZone3Collisions(x: number, z: number, radius = 0.35): [number, number] {
  let resX = Math.max(ZONE3_BOUNDS.minX, Math.min(ZONE3_BOUNDS.maxX, x))
  let resZ = Math.max(ZONE3_BOUNDS.minZ, Math.min(ZONE3_BOUNDS.maxZ, z))

  for (const obs of ZONE3_OBSTACLES) {
    const minX = obs.minX - radius
    const maxX = obs.maxX + radius
    const minZ = obs.minZ - radius
    const maxZ = obs.maxZ + radius

    if (resX > minX && resX < maxX && resZ > minZ && resZ < maxZ) {
      const overlapLeft = resX - minX
      const overlapRight = maxX - resX
      const overlapBack = resZ - minZ
      const overlapFront = maxZ - resZ
      const minOverlap = Math.min(overlapLeft, overlapRight, overlapBack, overlapFront)

      if (minOverlap === overlapLeft) resX = minX
      else if (minOverlap === overlapRight) resX = maxX
      else if (minOverlap === overlapBack) resZ = minZ
      else resZ = maxZ
    }
  }

  // Keep player in front of the 115° curved screen arc
  const scX = resX - ZONE3_THEATER.screenCenter[0]
  const scZ = resZ - ZONE3_THEATER.screenCenter[2]
  if (scZ < -4.0) {
    const dist = Math.hypot(scX, scZ)
    const maxSafeDist = ZONE3_THEATER.screenRadius - 0.7
    if (dist > maxSafeDist && dist > 0.001) {
      const scale = maxSafeDist / dist
      resX = ZONE3_THEATER.screenCenter[0] + scX * scale
      resZ = ZONE3_THEATER.screenCenter[2] + scZ * scale
    }
  }

  return [resX, resZ]
}

/** Legacy exports preserved for compatibility */
export const PRASASTI_HERO_POS: [number, number, number] = [0, 0, -10.8]
export const PHOTO_WALL_Z = ZONE3_HALL.zBack + 0.3
export const HERITAGE_TABLE_POS: [number, number, number] = [0, 0, -5.8]
export const ARTIFACTS_WALL_X = -(ZONE3_HALL.halfWidth - 0.25)
export const DOCUMENTS_WALL_X = ZONE3_HALL.halfWidth - 0.25
