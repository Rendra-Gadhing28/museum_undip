/**
 * Virtual Lens & Architectural Composition System
 *
 * Translates 35mm full-frame focal lengths (24mm, 35mm, 50mm, 85mm) into
 * Three.js vertical FOV values using a consistent virtual sensor model,
 * enforces level-horizon architectural framing, and validates room/obstacle clearance.
 */

import * as THREE from 'three'
import type { SubRoomDimensions, SubRoomObstacle } from '../Zone1/subRooms'

/** Standard 35mm full-frame virtual sensor (36mm x 24mm) */
export const VIRTUAL_SENSOR = {
  widthMm: 36,
  heightMm: 24,
  cinemaAspect: 2.39,
} as const

export type LensPresetId = '24mm' | '35mm' | '50mm' | '85mm'

export interface LensPreset {
  id: LensPresetId
  focalLengthMm: number
  label: string
  /** Three.js vertical FOV in degrees derived from 24mm sensor height */
  fov: number
  /** Maximum recommended pitch in degrees to preserve architectural verticals */
  maxArchitecturalPitchDeg: number
}

/**
 * Converts a 35mm full-frame focal length (mm) to Three.js vertical FOV (degrees).
 * Formula: 2 * atan(sensorHeightMm / (2 * focalLengthMm)) * (180 / PI)
 */
export function focalLengthToVerticalFov(
  focalLengthMm: number,
  sensorHeightMm: number = VIRTUAL_SENSOR.heightMm,
): number {
  const rad = 2 * Math.atan(sensorHeightMm / (2 * focalLengthMm))
  return Number(THREE.MathUtils.radToDeg(rad).toFixed(2))
}

/**
 * Computes horizontal FOV (degrees) at a given viewport aspect ratio.
 */
export function verticalToHorizontalFov(verticalFovDeg: number, aspect: number): number {
  const safeAspect = Math.max(0.5, aspect)
  const vRad = THREE.MathUtils.degToRad(verticalFovDeg)
  const hRad = 2 * Math.atan(Math.tan(vRad / 2) * safeAspect)
  return Number(THREE.MathUtils.radToDeg(hRad).toFixed(2))
}

/**
 * Computes effective 2.39:1 vertical FOV inside a given viewport aspect ratio.
 * When viewport is narrower than 2.39:1 (e.g. 16:9), letterbox bars crop vertically
 * while horizontal FOV remains unchanged.
 */
export function computeLetterboxedVerticalFov(
  verticalFovDeg: number,
  viewportAspect: number,
  targetAspect: number = VIRTUAL_SENSOR.cinemaAspect,
): number {
  if (viewportAspect >= targetAspect) return verticalFovDeg
  const vRad = THREE.MathUtils.degToRad(verticalFovDeg)
  const visibleHeightRatio = viewportAspect / targetAspect
  const effRad = 2 * Math.atan(Math.tan(vRad / 2) * visibleHeightRatio)
  return Number(THREE.MathUtils.radToDeg(effRad).toFixed(2))
}

export const LENS_PRESETS: Record<LensPresetId, LensPreset> = {
  '24mm': {
    id: '24mm',
    focalLengthMm: 24,
    label: 'Architectural Wide',
    fov: focalLengthToVerticalFov(24), // 53.13 deg
    maxArchitecturalPitchDeg: 14,
  },
  '35mm': {
    id: '35mm',
    focalLengthMm: 35,
    label: 'Natural Documentary',
    fov: focalLengthToVerticalFov(35), // 37.85 deg
    maxArchitecturalPitchDeg: 18,
  },
  '50mm': {
    id: '50mm',
    focalLengthMm: 50,
    label: 'Exhibition & Medium Detail',
    fov: focalLengthToVerticalFov(50), // 26.99 deg
    maxArchitecturalPitchDeg: 22,
  },
  '85mm': {
    id: '85mm',
    focalLengthMm: 85,
    label: 'Selective Close-Up Detail',
    fov: focalLengthToVerticalFov(85), // 16.07 deg
    maxArchitecturalPitchDeg: 25,
  },
}

export type CompositionRule =
  | 'symmetrical'
  | 'rule-of-thirds'
  | 'leading-lines'
  | 'foreground-framing'
  | 'negative-space'

const _worldUp = new THREE.Vector3(0, 1, 0)
const _dir = new THREE.Vector3()
const _lookMatrix = new THREE.Matrix4()
const _clampedTarget = new THREE.Vector3()

/**
 * Applies a level-horizon architectural look-at orientation to a PerspectiveCamera.
 * Enforces zero roll and clamps pitch within the lens preset's architectural tolerance
 * to prevent extreme converging verticals.
 */
export function applyArchitecturalLookAt(
  camera: THREE.PerspectiveCamera,
  position: THREE.Vector3,
  lookAt: THREE.Vector3,
  lens: LensPresetId,
  clampPitch = true,
): void {
  camera.position.copy(position)
  _dir.subVectors(lookAt, position)
  const horizDist = Math.hypot(_dir.x, _dir.z)

  if (clampPitch && horizDist > 1e-4) {
    const maxRad = THREE.MathUtils.degToRad(LENS_PRESETS[lens].maxArchitecturalPitchDeg)
    const currentPitch = Math.atan2(_dir.y, horizDist)
    if (Math.abs(currentPitch) > maxRad) {
      const clampedPitch = THREE.MathUtils.clamp(currentPitch, -maxRad, maxRad)
      _clampedTarget.set(
        position.x + _dir.x,
        position.y + Math.tan(clampedPitch) * horizDist,
        position.z + _dir.z,
      )
      _lookMatrix.lookAt(position, _clampedTarget, _worldUp)
      camera.quaternion.setFromRotationMatrix(_lookMatrix)
      return
    }
  }

  _lookMatrix.lookAt(position, lookAt, _worldUp)
  camera.quaternion.setFromRotationMatrix(_lookMatrix)
}

/**
 * Clamps a camera position safely inside room bounds and away from obstacles/vitrines.
 */
export function clampCameraToRoomBounds(
  pos: THREE.Vector3,
  dims: SubRoomDimensions,
  obstacles: readonly SubRoomObstacle[] = [],
  wallMargin = 0.45,
  obstacleMargin = 0.4,
): THREE.Vector3 {
  const minX = dims.bounds.minX + wallMargin
  const maxX = dims.bounds.maxX - wallMargin
  const minZ = dims.bounds.minZ + wallMargin
  const maxZ = dims.bounds.maxZ - wallMargin

  pos.x = THREE.MathUtils.clamp(pos.x, minX, maxX)
  pos.z = THREE.MathUtils.clamp(pos.z, minZ, maxZ)
  pos.y = THREE.MathUtils.clamp(pos.y, 0.45, dims.height - 0.55)

  for (const obs of obstacles) {
    if (obs.minY !== undefined && pos.y < obs.minY - obstacleMargin) continue
    if (obs.maxY !== undefined && pos.y > obs.maxY + obstacleMargin) continue

    const oMinX = obs.minX - obstacleMargin
    const oMaxX = obs.maxX + obstacleMargin
    const oMinZ = obs.minZ - obstacleMargin
    const oMaxZ = obs.maxZ + obstacleMargin

    if (pos.x > oMinX && pos.x < oMaxX && pos.z > oMinZ && pos.z < oMaxZ) {
      const dLeft = pos.x - oMinX
      const dRight = oMaxX - pos.x
      const dBack = pos.z - oMinZ
      const dFront = oMaxZ - pos.z
      const minD = Math.min(dLeft, dRight, dBack, dFront)
      if (minD === dLeft) pos.x = oMinX
      else if (minD === dRight) pos.x = oMaxX
      else if (minD === dBack) pos.z = oMinZ
      else pos.z = oMaxZ
    }
  }

  return pos
}

export interface FramingValidationIssue {
  shotId: string
  severity: 'error' | 'warning'
  message: string
}

/**
 * Validates a camera pose + lookAt against room bounds, obstacles, vertical pitch,
 * and 2.39:1 viewport aspect safety.
 */
export function validateShotFraming(
  shotId: string,
  position: [number, number, number],
  lookAt: [number, number, number],
  lensId: LensPresetId,
  dims: SubRoomDimensions,
  obstacles: readonly SubRoomObstacle[] = [],
  viewportAspect = 16 / 9,
): FramingValidationIssue[] {
  const issues: FramingValidationIssue[] = []
  const lens = LENS_PRESETS[lensId]

  // 1. Room boundary & ceiling clearance check
  if (
    position[0] < dims.bounds.minX ||
    position[0] > dims.bounds.maxX ||
    position[2] < dims.bounds.minZ ||
    position[2] > dims.bounds.maxZ
  ) {
    issues.push({
      shotId,
      severity: 'error',
      message: `Camera position [${position.join(', ')}] is outside room bounds.`,
    })
  }
  if (position[1] < 0.35 || position[1] > dims.height - 0.35) {
    issues.push({
      shotId,
      severity: 'error',
      message: `Camera Y=${position[1]} violates floor/ceiling clearance (height=${dims.height}).`,
    })
  }

  // 2. Obstacle collision check
  for (const obs of obstacles) {
    const pad = 0.25
    const inY =
      (obs.minY === undefined || position[1] >= obs.minY - pad) &&
      (obs.maxY === undefined || position[1] <= obs.maxY + pad)
    if (
      inY &&
      position[0] > obs.minX - pad &&
      position[0] < obs.maxX + pad &&
      position[2] > obs.minZ - pad &&
      position[2] < obs.maxZ + pad
    ) {
      issues.push({
        shotId,
        severity: 'error',
        message: `Camera position [${position.join(', ')}] clips obstacle (${obs.minX}..${obs.maxX}, ${obs.minZ}..${obs.maxZ}).`,
      })
    }
  }

  // 3. Architectural vertical pitch check
  const dx = lookAt[0] - position[0]
  const dy = lookAt[1] - position[1]
  const dz = lookAt[2] - position[2]
  const horizDist = Math.hypot(dx, dz)
  const dist3d = Math.hypot(dx, dy, dz)

  if (dist3d < 0.5) {
    issues.push({
      shotId,
      severity: 'error',
      message: `Look-at target is too close to camera (${dist3d.toFixed(2)}m).`,
    })
  } else if (horizDist > 1e-4) {
    const pitchDeg = Math.abs(THREE.MathUtils.radToDeg(Math.atan2(dy, horizDist)))
    if (pitchDeg > lens.maxArchitecturalPitchDeg) {
      issues.push({
        shotId,
        severity: 'warning',
        message: `Pitch ${pitchDeg.toFixed(1)} deg exceeds ${lens.id} architectural limit (${lens.maxArchitecturalPitchDeg} deg).`,
      })
    }
  }

  // 4. 2.39:1 effective vertical FOV sanity check
  const effVFov = computeLetterboxedVerticalFov(lens.fov, viewportAspect)
  if (effVFov < 10) {
    issues.push({
      shotId,
      severity: 'warning',
      message: `Effective 2.39:1 vertical FOV (${effVFov} deg) is very tight at aspect ${viewportAspect.toFixed(2)}.`,
    })
  }

  return issues
}
