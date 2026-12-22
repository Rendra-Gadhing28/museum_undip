import * as THREE from 'three'

export const DEFAULT_CAM_DISTANCE = 4.2
export const MIN_CAM_DISTANCE = 1.8
export const MAX_CAM_DISTANCE = 20
export const DEFAULT_CAM_PITCH = 0.28
export const MIN_CAM_PITCH = -0.22
export const MAX_CAM_PITCH = 1.15
export const FIRST_PERSON_MIN_PITCH = -1.05
export const FIRST_PERSON_MAX_PITCH = 0.95
export const FIRST_PERSON_EYE_OFFSET = 1.65
export const FIRST_PERSON_TRANSITION_THRESHOLD = 0.7
export const CAM_PIVOT_HEIGHT = 1.35
export const JUMP_VELOCITY = 6.8
export const GRAVITY = 20.0

export type CameraViewMode = 'first' | 'third'

export interface HallBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  maxY?: number
}

const _pivot = new THREE.Vector3()
const _camPos = new THREE.Vector3()

/**
 * Computes the desired third-person camera position and look-at pivot
 * with Roblox-style wall-clamping (PopperCam) so the camera never clips outside hall bounds.
 */
export function computeThirdPersonCameraPose(
  charPos: readonly [number, number, number],
  yaw: number,
  pitch: number,
  distance: number,
  bounds: HallBounds,
  outPosition = new THREE.Vector3(),
  outLookAt = new THREE.Vector3(),
): { position: THREE.Vector3; lookAt: THREE.Vector3 } {
  const px = charPos[0]
  const py = charPos[1] + CAM_PIVOT_HEIGHT
  const pz = charPos[2]
  outLookAt.set(px, py, pz)

  const hDist = distance * Math.cos(pitch)
  const vDist = distance * Math.sin(pitch)

  const offsetX = hDist * Math.sin(yaw)
  const offsetZ = hDist * Math.cos(yaw)

  // Clamp along ray from pivot to desired camera position so it stays inside walls
  let t = 1
  const pad = 0.25
  const minX = bounds.minX - pad
  const maxX = bounds.maxX + pad
  const minZ = bounds.minZ - pad
  const maxZ = bounds.maxZ + pad

  if (offsetX > 0 && px + offsetX > maxX) {
    t = Math.min(t, Math.max(0.15, (maxX - px) / offsetX))
  } else if (offsetX < 0 && px + offsetX < minX) {
    t = Math.min(t, Math.max(0.15, (minX - px) / offsetX))
  }

  if (offsetZ > 0 && pz + offsetZ > maxZ) {
    t = Math.min(t, Math.max(0.15, (maxZ - pz) / offsetZ))
  } else if (offsetZ < 0 && pz + offsetZ < minZ) {
    t = Math.min(t, Math.max(0.15, (minZ - pz) / offsetZ))
  }

  const camX = px + offsetX * t
  const camZ = pz + offsetZ * t
  // Clamp ke plafon (jika maxY diberikan) supaya zoom-out jauh tidak menembus langit-langit
  const camY = Math.min(bounds.maxY ?? Infinity, Math.max(0.25, py + vDist * t))

  outPosition.set(camX, camY, camZ)
  return { position: outPosition, lookAt: outLookAt }
}

/**
 * Computes the First-Person (First-POV) camera pose at avatar eye height,
 * clamped safely inside hall/room bounds.
 */
export function computeFirstPersonCameraPose(
  charPos: readonly [number, number, number],
  yaw: number,
  pitch: number,
  bounds: HallBounds,
  outPosition = new THREE.Vector3(),
  outLookAt = new THREE.Vector3(),
): { position: THREE.Vector3; lookAt: THREE.Vector3 } {
  const pad = 0.25
  const px = THREE.MathUtils.clamp(charPos[0], bounds.minX - pad, bounds.maxX + pad)
  const pz = THREE.MathUtils.clamp(charPos[2], bounds.minZ - pad, bounds.maxZ + pad)
  const py = Math.min(bounds.maxY ?? Infinity, charPos[1] + FIRST_PERSON_EYE_OFFSET)

  outPosition.set(px, py, pz)

  const cosPitch = Math.cos(pitch)
  const dirX = -Math.sin(yaw) * cosPitch
  const dirY = -Math.sin(pitch)
  const dirZ = -Math.cos(yaw) * cosPitch

  outLookAt.set(px + dirX * 10, py + dirY * 10, pz + dirZ * 10)
  return { position: outPosition, lookAt: outLookAt }
}

/**
 * Shortest-angle linear interpolation (radians).
 */
export function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current
  while (diff > Math.PI) diff -= Math.PI * 2
  while (diff < -Math.PI) diff += Math.PI * 2
  return current + diff * alpha
}

/**
 * Positions the third-person camera behind the character with Roblox-style
 * wall-clamping (PopperCam) so the camera never clips outside the hall bounds.
 */
export function updateThirdPersonCamera(
  camera: THREE.Camera,
  charPos: readonly [number, number, number],
  yaw: number,
  pitch: number,
  distance: number,
  bounds: HallBounds,
): void {
  computeThirdPersonCameraPose(charPos, yaw, pitch, distance, bounds, _camPos, _pivot)
  camera.position.copy(_camPos)
  camera.lookAt(_pivot)
}
