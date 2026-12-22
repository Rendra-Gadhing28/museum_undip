import { Suspense, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import type { ThirdPersonControlsProps } from './types'
import {
  BOUNDS,
  DIRECTORY_BOARD_POS,
  DIRECTORY_PROXIMITY_RADIUS,
  DRAG_SENSITIVITY,
  DRAG_THRESHOLD,
  LOOK_SENSITIVITY,
  RUN_SPEED,
  START_POSITION,
  WALK_SPEED,
} from './layout'
import { RobloxAvatar, type AvatarAnimState } from '../shared/RobloxAvatar'
import { MobileCenterInteractScanner } from '../shared/MobileCenterInteractScanner'
import {
  DEFAULT_CAM_DISTANCE,
  DEFAULT_CAM_PITCH,
  FIRST_PERSON_MAX_PITCH,
  FIRST_PERSON_MIN_PITCH,
  FIRST_PERSON_TRANSITION_THRESHOLD,
  GRAVITY,
  MAX_CAM_DISTANCE,
  MAX_CAM_PITCH,
  MIN_CAM_DISTANCE,
  MIN_CAM_PITCH,
  computeFirstPersonCameraPose,
  computeThirdPersonCameraPose,
  lerpAngle,
} from '../shared/thirdPersonCamera'
import { useZone1Store } from './useZone1Store'
import { FrameFocusAnimator } from '../shared/frameCameraFocus'
import { museumAudio } from '../audio'
import { COLUMN_COLLIDERS } from './atrium/atriumLayout'

interface AABBCollider {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  minY?: number
  maxY?: number
}

// Roster Obstacle 3D Furniture & Monumen di Zona 1
const ZONE1_FURNITURE_OBSTACLES: AABBCollider[] = [
  // 1. Pedestal Patung Kuda Diponegoro Sentral (Lantai 1)
  { minX: -1.45, maxX: 1.45, minZ: -9.8, maxZ: -6.2, maxY: 3.5 },
  // 2. Stand Bendera Upacara (Lantai 1)
  { minX: 2.8, maxX: 5.2, minZ: -10.4, maxZ: -9.2, maxY: 3.0 },
  // 3. Papan Informasi Direktori Museum (Lantai 1)
  { minX: 3.6, maxX: 5.4, minZ: 8.6, maxZ: 10.4, maxY: 3.0 },
  // 4. Rak Buku & Lemari Kaca Display Sayap Kiri & Kanan (Lantai 1, mengikuti HALL.halfWidth)
  { minX: 20.7, maxX: 22.5, minZ: 10.0, maxZ: 13.0, maxY: 3.5 },
  { minX: -22.5, maxX: -20.7, minZ: 10.0, maxZ: 13.0, maxY: 3.5 },
  { minX: 21.45, maxX: 22.15, minZ: 25.95, maxZ: 29.05, maxY: 4.0 },
  { minX: -22.15, maxX: -21.45, minZ: 25.95, maxZ: 29.05, maxY: 4.0 },
  // 5. Empat Pilar Jembatan Mezzanine (Lantai 1)
  { minX: -11.7, maxX: -10.3, minZ: -14.7, maxZ: -13.3, maxY: 4.8 },
  { minX: -4.7, maxX: -3.3, minZ: -14.7, maxZ: -13.3, maxY: 4.8 },
  { minX: 3.3, maxX: 4.7, minZ: -14.7, maxZ: -13.3, maxY: 4.8 },
  { minX: 10.3, maxX: 11.7, minZ: -14.7, maxZ: -13.3, maxY: 4.8 },
  // 6. Enam Kolom Raksasa Atrium (x = ±11.0, z = +8, 0, -8)
  ...COLUMN_COLLIDERS,
]

function resolveObstacleCollisions(
  x: number,
  z: number,
  y: number,
  obstacles: readonly AABBCollider[] = ZONE1_FURNITURE_OBSTACLES,
  radius = 0.35,
): [number, number] {
  let resX = x
  let resZ = z

  for (const obs of obstacles) {
    if (obs.minY !== undefined && y < obs.minY) continue
    if (obs.maxY !== undefined && y > obs.maxY) continue

    const minX = obs.minX - radius
    const maxX = obs.maxX + radius
    const minZ = obs.minZ - radius
    const maxZ = obs.maxZ + radius

    if (resX > minX && resX < maxX && resZ > minZ && resZ < maxZ) {
      const overlapLeft = resX - minX
      const overlapRight = maxX - resX
      const overlapBack = resZ - minZ
      const overlapFront = maxZ - resZ

      const minOverlapX = Math.min(overlapLeft, overlapRight)
      const minOverlapZ = Math.min(overlapBack, overlapFront)

      if (minOverlapX < minOverlapZ) {
        resX = overlapLeft < overlapRight ? minX : maxX
      } else {
        resZ = overlapBack < overlapFront ? minZ : maxZ
      }
    }
  }

  return [resX, resZ]
}

const FORWARD_KEYS = new Set(['KeyW', 'ArrowUp'])
const BACKWARD_KEYS = new Set(['KeyS', 'ArrowDown'])
const LEFT_KEYS = new Set(['KeyA', 'ArrowLeft'])
const RIGHT_KEYS = new Set(['KeyD', 'ArrowRight'])
const SPRINT_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'Shift'])

function hasAnyKey(pressed: Set<string>, target: Set<string>): boolean {
  for (const code of target) {
    if (pressed.has(code)) return true
  }
  return false
}

/**
 * Roblox-Style Third-Person Museum Controls:
 * - Desktop: WASD/Arrows to move relative to camera, Shift to sprint, Space to jump,
 *   Right-click or Left-click drag to orbit camera, Scroll to zoom, N to toggle pointer lock.
 * - Touch: Virtual joystick to move, drag screen to orbit camera.
 */
export function ThirdPersonControls({
  resetSignal,
  targetPosition,
  spawnPosition = START_POSITION,
  spawnYaw = Math.PI,
  bounds = BOUNDS,
  moveInputRef,
  panelOpenRef,
  draggedRef,
  onProximityChange,
  disabled = false,
  cinematicLocked = false,
  isSubRoom = false,
  subRoomObstacles,
  focusTarget = null,
  onFocusArrived,
  onPositionChange,
  externalPosRef,
  scriptedAvatarPoseRef,
  isScriptedAvatarVisible = false,
  avatarId = 'male',
}: ThirdPersonControlsProps) {
  const { camera, gl } = useThree()
  const keys = useRef(new Set<string>())
  const cameraMode = useZone1Store((s) => s.cameraMode)
  const setCameraMode = useZone1Store((s) => s.setCameraMode)
  const cameraModeRef = useRef(cameraMode)
  cameraModeRef.current = cameraMode

  // Camera orbit state
  const camYaw = useRef(0)
  const camPitch = useRef(cameraMode === 'first' ? 0 : DEFAULT_CAM_PITCH)
  const camDistance = useRef(cameraMode === 'first' ? 0 : DEFAULT_CAM_DISTANCE)
  const targetCamDistance = useRef(cameraMode === 'first' ? 0 : DEFAULT_CAM_DISTANCE)
  const thirdPersonZoomRef = useRef(DEFAULT_CAM_DISTANCE)
  const [isAvatarClippedHidden, setIsAvatarClippedHidden] = useState(cameraMode === 'first')
  const isAvatarClippedHiddenRef = useRef(cameraMode === 'first')

  // Character state (feet at y = 0 or 4.94 for Mezzanine)
  const initialFloorY = (spawnPosition[1] && spawnPosition[1] > 2.0) || spawnPosition[2] <= -13.8 ? 4.94 : 0
  const pos = useRef<[number, number, number]>([spawnPosition[0], initialFloorY, spawnPosition[2]])
  const charYaw = useRef(Math.PI)
  const vy = useRef(0)
  const smoothVel = useRef({ x: 0, z: 0 })
  const animState = useRef<AvatarAnimState>('idle')

  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const isNearDirectoryRef = useRef(false)
  const disabledRef = useRef(disabled)
  const cinematicLockedRef = useRef(cinematicLocked)
  const onStairsRef = useRef(false)
  const floorYRef = useRef(initialFloorY)
  const focusAnimatorRef = useRef(new FrameFocusAnimator())
  const onFocusArrivedRef = useRef(onFocusArrived)
  const onPositionChangeRef = useRef(onPositionChange)
  const boundsRef = useRef(bounds)
  boundsRef.current = bounds
  const lastEffectiveDistRef = useRef(DEFAULT_CAM_DISTANCE)
  const lastSavedTimeRef = useRef(0)
  const restCamPosRef = useRef(new THREE.Vector3())
  const restLookAtRef = useRef(new THREE.Vector3())
  const fpCamPosRef = useRef(new THREE.Vector3())
  const fpLookAtRef = useRef(new THREE.Vector3())
  const wasDisabledRef = useRef(disabled)
  const wasCinematicLockedRef = useRef(cinematicLocked)

  useEffect(() => {
    if (cameraMode === 'first') {
      targetCamDistance.current = 0
    } else {
      targetCamDistance.current = Math.max(MIN_CAM_DISTANCE, thirdPersonZoomRef.current)
      camPitch.current = clampThirdPersonPitch(camPitch.current)
    }
  }, [cameraMode])

  useEffect(() => {
    onFocusArrivedRef.current = onFocusArrived
  }, [onFocusArrived])

  useEffect(() => {
    onPositionChangeRef.current = onPositionChange
  }, [onPositionChange])

  useEffect(() => {
    if (focusTarget) {
      if (document.pointerLockElement) document.exitPointerLock()
      keys.current.clear()
      drag.current = null
      const restPose = computeThirdPersonCameraPose(
        pos.current,
        camYaw.current,
        camPitch.current,
        camDistance.current,
        boundsRef.current,
        restCamPosRef.current,
        restLookAtRef.current,
      )
      focusAnimatorRef.current.startFocus(
        camera.position,
        restPose.lookAt,
        focusTarget,
        () => onFocusArrivedRef.current?.(),
      )
    } else {
      focusAnimatorRef.current.startReturn(camera.position)
    }
  }, [focusTarget, camera])

  useEffect(() => {
    const floorY = !isSubRoom && ((spawnPosition[1] && spawnPosition[1] > 2.0) || spawnPosition[2] <= -13.8) ? 4.94 : 0
    let sx = spawnPosition[0]
    let sz = spawnPosition[2]
    if (isSubRoom && subRoomObstacles && subRoomObstacles.length > 0) {
      const nudged = resolveObstacleCollisions(sx, sz, floorY, subRoomObstacles)
      sx = nudged[0]
      sz = nudged[1]
    }
    pos.current = [sx, floorY, sz]
    vy.current = 0
    camYaw.current = spawnYaw + Math.PI
    camPitch.current = cameraModeRef.current === 'first' ? 0 : DEFAULT_CAM_PITCH
    charYaw.current = spawnYaw
    onStairsRef.current = false
    floorYRef.current = floorY
    focusAnimatorRef.current.reset()
    if (externalPosRef) {
      externalPosRef.current[0] = pos.current[0]
      externalPosRef.current[1] = pos.current[1]
      externalPosRef.current[2] = pos.current[2]
    }
  }, [spawnPosition, spawnYaw, isSubRoom, subRoomObstacles, externalPosRef])

  useEffect(() => {
    const wasDisabled = wasDisabledRef.current
    wasDisabledRef.current = disabled
    disabledRef.current = disabled
    if (!disabled && wasDisabled) {
      const floorY = !isSubRoom && ((spawnPosition[1] && spawnPosition[1] > 2.0) || spawnPosition[2] <= -13.8) ? 4.94 : 0
      pos.current = [spawnPosition[0], floorY, spawnPosition[2]]
      vy.current = 0
      camYaw.current = spawnYaw + Math.PI
      camPitch.current = 0
      charYaw.current = spawnYaw
      camDistance.current = 0
      targetCamDistance.current = 0
      setCameraMode('first')
      onStairsRef.current = false
      keys.current.clear()
      drag.current = null
      floorYRef.current = floorY
      focusAnimatorRef.current.reset()
    }
  }, [disabled, spawnPosition, spawnYaw, isSubRoom, setCameraMode])

  useEffect(() => {
    const wasLocked = wasCinematicLockedRef.current
    wasCinematicLockedRef.current = cinematicLocked
    cinematicLockedRef.current = cinematicLocked
    if (cinematicLocked) {
      keys.current.clear()
      drag.current = null
      museumAudio.setMovementSfx('idle')
      if (document.pointerLockElement) {
        try {
          document.exitPointerLock()
        } catch {
          // Ignore restricted pointer lock exit errors
        }
      }
    } else if (wasLocked && !disabledRef.current) {
      // Smoothly hand off into First-POV after all room/door cinematics complete
      camYaw.current = spawnYaw + Math.PI
      camPitch.current = 0
      charYaw.current = spawnYaw
      camDistance.current = 0
      targetCamDistance.current = 0
      setCameraMode('first')
      focusAnimatorRef.current.reset()
    }
  }, [cinematicLocked, spawnYaw, setCameraMode])

  // Keyboard Event Listeners
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (disabledRef.current || cinematicLockedRef.current) return

      // Toggle First-POV / Third-Person on 'KeyV'
      if (event.code === 'KeyV' || event.key.toLowerCase() === 'v') {
        event.preventDefault()
        const nextMode = cameraModeRef.current === 'first' ? 'third' : 'first'
        setCameraMode(nextMode)
        return
      }

      // Toggle pointer lock on 'KeyN'
      if (event.code === 'KeyN' || event.key.toLowerCase() === 'n') {
        event.preventDefault()
        const element = gl.domElement
        if (document.pointerLockElement === element) {
          document.exitPointerLock()
        } else {
          try {
            const res = element.requestPointerLock() as unknown as Promise<void> | undefined
            if (res && typeof res.catch === 'function') res.catch(() => {})
          } catch {
            // pointer lock error handle
          }
        }
        return
      }

      if (
        FORWARD_KEYS.has(event.code) ||
        BACKWARD_KEYS.has(event.code) ||
        LEFT_KEYS.has(event.code) ||
        RIGHT_KEYS.has(event.code) ||
        SPRINT_KEYS.has(event.code) ||
        event.key === 'Shift'
      ) {
        event.preventDefault()
        keys.current.add(event.code)
        if (event.key === 'Shift') keys.current.add('Shift')
      }
    }

    const onKeyUp = (event: KeyboardEvent) => {
      keys.current.delete(event.code)
      if (event.key === 'Shift') keys.current.delete('Shift')
    }

    const onBlur = () => {
      keys.current.clear()
      drag.current = null
      draggedRef.current = false
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        onBlur()
      }
    }

    window.addEventListener('keydown', onKeyDown, { passive: false })
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [gl, panelOpenRef, draggedRef])

  // Pointer Orbit & Wheel Zoom (Left or Right drag on desktop, drag on touch)
  useEffect(() => {
    const element = gl.domElement

    const onPointerDown = (event: PointerEvent) => {
      if (disabledRef.current || cinematicLockedRef.current) return
      draggedRef.current = false
      if (focusAnimatorRef.current.phase !== 'idle') return
      if (event.button !== 0 && event.button !== 2) return
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
      try {
        if (!document.pointerLockElement) {
          element.setPointerCapture?.(event.pointerId)
        }
      } catch {
        // Prevent unhandled InvalidStateError
      }
    }

    const onPointerMove = (event: PointerEvent) => {
      if (disabledRef.current || cinematicLockedRef.current) return
      const clampActivePitch =
        cameraModeRef.current === 'first' ? clampFirstPersonPitch : clampThirdPersonPitch
      const locked = document.pointerLockElement === element
      if (locked) {
        camYaw.current -= event.movementX * LOOK_SENSITIVITY
        camPitch.current = clampActivePitch(camPitch.current + event.movementY * LOOK_SENSITIVITY)
        return
      }
      const active = drag.current
      if (!active || active.id !== event.pointerId) return
      const dx = event.clientX - active.x
      const dy = event.clientY - active.y
      if (Math.abs(dx) + Math.abs(dy) > DRAG_THRESHOLD) draggedRef.current = true
      camYaw.current -= dx * DRAG_SENSITIVITY
      camPitch.current = clampActivePitch(camPitch.current + dy * DRAG_SENSITIVITY)
      active.x = event.clientX
      active.y = event.clientY
    }

    const onPointerUp = (event: PointerEvent) => {
      if (drag.current?.id === event.pointerId) {
        drag.current = null
        try {
          if (element.hasPointerCapture?.(event.pointerId)) {
            element.releasePointerCapture?.(event.pointerId)
          }
        } catch {
          // Prevent unhandled InvalidStateError
        }
      }
    }

    const onWheel = (event: WheelEvent) => {
      if (disabledRef.current || cinematicLockedRef.current || panelOpenRef.current || focusAnimatorRef.current.phase !== 'idle') return
      event.preventDefault()
      if (cameraModeRef.current === 'first') {
        if (event.deltaY > 0) {
          thirdPersonZoomRef.current = MIN_CAM_DISTANCE
          targetCamDistance.current = MIN_CAM_DISTANCE
          setCameraMode('third')
        }
        return
      }

      const baseDist =
        event.deltaY < 0
          ? Math.min(targetCamDistance.current, lastEffectiveDistRef.current)
          : targetCamDistance.current
      const nextDist = baseDist + event.deltaY * 0.004
      if (event.deltaY < 0 && nextDist < MIN_CAM_DISTANCE - 0.15) {
        targetCamDistance.current = 0
        setCameraMode('first')
        return
      }
      const clamped = Math.max(MIN_CAM_DISTANCE, Math.min(MAX_CAM_DISTANCE, nextDist))
      thirdPersonZoomRef.current = clamped
      targetCamDistance.current = clamped
    }

    const onContextMenu = (event: MouseEvent) => {
      event.preventDefault()
    }

    element.addEventListener('pointerdown', onPointerDown)
    element.addEventListener('pointermove', onPointerMove)
    element.addEventListener('pointerup', onPointerUp)
    element.addEventListener('pointercancel', onPointerUp)
    element.addEventListener('wheel', onWheel, { passive: false })
    element.addEventListener('contextmenu', onContextMenu)
    return () => {
      element.removeEventListener('pointerdown', onPointerDown)
      element.removeEventListener('pointermove', onPointerMove)
      element.removeEventListener('pointerup', onPointerUp)
      element.removeEventListener('pointercancel', onPointerUp)
      element.removeEventListener('wheel', onWheel)
      element.removeEventListener('contextmenu', onContextMenu)
    }
  }, [gl, panelOpenRef, draggedRef])

  // Reset View Signal
  useEffect(() => {
    if (resetSignal === 0) return
    camYaw.current = 0
    camPitch.current = 0
    camDistance.current = 0
    targetCamDistance.current = 0
    setCameraMode('first')
    pos.current = [START_POSITION[0], 0, START_POSITION[2]]
    charYaw.current = Math.PI
    vy.current = 0
    onStairsRef.current = false
    floorYRef.current = 0
    keys.current.clear()
    if (moveInputRef.current) {
      moveInputRef.current.forward = 0
      moveInputRef.current.strafe = 0
    }
    drag.current = null
    if (document.pointerLockElement) document.exitPointerLock()
  }, [resetSignal, moveInputRef])

  // Teleport to target position
  useEffect(() => {
    if (!targetPosition) return
    const floorY = (targetPosition[1] && targetPosition[1] > 2.0) || targetPosition[2] <= -13.8 ? 4.94 : 0
    pos.current = [targetPosition[0], floorY, targetPosition[2]]
    vy.current = 0
    onStairsRef.current = false
    floorYRef.current = floorY
    if (targetPosition[0] < -2) camYaw.current = -Math.PI / 2
    else if (targetPosition[0] > 2) camYaw.current = Math.PI / 2
    else camYaw.current = 0
    camPitch.current = DEFAULT_CAM_PITCH
    charYaw.current = camYaw.current + Math.PI
  }, [targetPosition])

  // Frame Loop Movement & Camera Update
  useEffect(() => {
    if (disabled) {
      museumAudio.setMovementSfx('idle')
    }
    return () => {
      museumAudio.setMovementSfx('idle')
    }
  }, [disabled])

  useFrame((_, delta) => {
    if (scriptedAvatarPoseRef?.current?.active) {
      const sp = scriptedAvatarPoseRef.current
      pos.current[0] = sp.position[0]
      pos.current[1] = sp.position[1]
      pos.current[2] = sp.position[2]
      charYaw.current = sp.yaw
      animState.current = sp.animState
      museumAudio.setMovementSfx(sp.animState === 'idle' ? 'idle' : sp.animState)
      if (externalPosRef) {
        externalPosRef.current[0] = sp.position[0]
        externalPosRef.current[1] = sp.position[1]
        externalPosRef.current[2] = sp.position[2]
      }
      return
    }
    if (disabledRef.current || cinematicLockedRef.current) return
    const dt = Math.min(delta, 0.05)

    let forward = 0
    let strafe = 0

    const isCameraFocusing =
      focusAnimatorRef.current.phase === 'focusing' ||
      focusAnimatorRef.current.phase === 'focused'

    if (!panelOpenRef.current && !isCameraFocusing) {
      if (hasAnyKey(keys.current, FORWARD_KEYS)) forward += 1
      if (hasAnyKey(keys.current, BACKWARD_KEYS)) forward -= 1
      if (hasAnyKey(keys.current, RIGHT_KEYS)) strafe += 1
      if (hasAnyKey(keys.current, LEFT_KEYS)) strafe -= 1

      if (moveInputRef.current) {
        forward += moveInputRef.current.forward
        strafe += moveInputRef.current.strafe
      }
    }

    const inputLen = Math.hypot(forward, strafe)
    if (inputLen > 1) {
      forward /= inputLen
      strafe /= inputLen
    }

    const isSprinting =
      keys.current.has('ShiftLeft') ||
      keys.current.has('ShiftRight') ||
      keys.current.has('Shift') ||
      Boolean(moveInputRef.current?.sprint)

    if (moveInputRef.current?.jump) {
      moveInputRef.current.jump = false
    }

    const currentSpeed = isSprinting ? RUN_SPEED : WALK_SPEED
    let targetVelX = 0
    let targetVelZ = 0

    if (inputLen > 0.01) {
      const cosY = Math.cos(camYaw.current)
      const sinY = Math.sin(camYaw.current)

      const moveX = strafe * cosY - forward * sinY
      const moveZ = -forward * cosY - strafe * sinY

      targetVelX = moveX * currentSpeed
      targetVelZ = moveZ * currentSpeed

      // Smoothly rotate character to face movement direction (Roblox-style)
      const targetYaw = Math.atan2(moveX, moveZ)
      charYaw.current = lerpAngle(charYaw.current, targetYaw, 1 - Math.exp(-15 * dt))

      animState.current = isSprinting ? 'run' : 'walk'
    } else {
      animState.current = 'idle'
    }

    const velSmooth = 1 - Math.exp(-(inputLen > 0.01 ? 16 : 14) * dt)
    smoothVel.current.x += (targetVelX - smoothVel.current.x) * velSmooth
    smoothVel.current.z += (targetVelZ - smoothVel.current.z) * velSmooth

    if (Math.hypot(smoothVel.current.x, smoothVel.current.z) > 0.01) {
      pos.current[0] = Math.max(
        bounds.minX,
        Math.min(bounds.maxX, pos.current[0] + smoothVel.current.x * dt),
      )
      pos.current[2] = Math.max(
        bounds.minZ,
        Math.min(bounds.maxZ, pos.current[2] + smoothVel.current.z * dt),
      )

      // Hindari menembus perabotan 3D & monumen (sliding collision response)
      if (!isSubRoom) {
        const resolved = resolveObstacleCollisions(pos.current[0], pos.current[2], pos.current[1])
        pos.current[0] = resolved[0]
        pos.current[2] = resolved[1]
      } else if (subRoomObstacles && subRoomObstacles.length > 0) {
        const resolved = resolveObstacleCollisions(
          pos.current[0],
          pos.current[2],
          pos.current[1],
          subRoomObstacles,
        )
        pos.current[0] = resolved[0]
        pos.current[2] = resolved[1]
      }
    } else {
      smoothVel.current.x = 0
      smoothVel.current.z = 0
    }

    let targetFloorY = 0

    if (!isSubRoom) {
      // 1. Tangga Imperial Melengkung & Dek Mezzanine Lantai 2 (Imperial Curved Stairs & Floor 2 Physics)
      const px = pos.current[0]
      const pz = pos.current[2]
      const py = pos.current[1]

      // Deteksi Masuk Tangga (Stair Entry Detection)
      // A. Masuk dari Lantai 1 Dasar (Z: -6.05 s/d -6.9, mulut tangga |X|: 4.8 s/d 8.2)
      if (!onStairsRef.current && pz <= -6.05 && pz >= -6.9 && Math.abs(Math.abs(px) - 6.5) <= 1.7) {
        onStairsRef.current = true
      }
      // B. Masuk dari Lantai 2 Dek Mezzanine (Z: -14.25 s/d -13.7, mulut tangga |X|: 11.2 s/d 14.8, Y >= 3.6)
      else if (!onStairsRef.current && pz >= -14.25 && pz <= -13.7 && Math.abs(Math.abs(px) - 13.0) <= 1.8 && py >= 3.6) {
        onStairsRef.current = true
      }
      // C. Safety recovery: jika avatar sudah berada di ketinggian tangga (0.3 < Y < 4.8) di zona Z (-13.9 s/d -6.1)
      else if (!onStairsRef.current && pz <= -6.1 && pz >= -13.95 && py > 0.35) {
        const tCheck = Math.max(0, Math.min(1, (-6.16 - pz) / 7.74))
        const sCheck = 0.5 - 0.5 * Math.cos(tCheck * Math.PI)
        const centerCheck = 6.5 + 6.5 * sCheck
        if (Math.abs(Math.abs(px) - centerCheck) <= 1.8) {
          onStairsRef.current = true
        }
      }

      if (onStairsRef.current) {
        // Keluar dari tangga ke lantai 1 di bawah (Z > -6.05)
        if (pz > -6.05) {
          onStairsRef.current = false
          targetFloorY = 0
        }
        // Keluar dari tangga ke dek lantai 2 di atas (Z < -13.95)
        else if (pz < -13.95) {
          onStairsRef.current = false
          targetFloorY = 4.94
        } else {
          // Berada di dalam tangga: hitung kurva S-Curve & ketinggian lereng
          const t = Math.max(0, Math.min(1, (-6.16 - pz) / 7.74))
          const s = 0.5 - 0.5 * Math.cos(t * Math.PI)
          const curveCenter = 6.5 + 6.5 * s

          // Pembatas Fisik Railing Tangga (Membimbing avatar mulus mengikuti lekukan kurva tanpa jatuh)
          const halfUsable = 1.45
          if (px >= 0) {
            pos.current[0] = Math.max(curveCenter - halfUsable, Math.min(curveCenter + halfUsable, pos.current[0]))
          } else {
            pos.current[0] = Math.min(-curveCenter + halfUsable, Math.max(-curveCenter - halfUsable, pos.current[0]))
          }

          // Ketinggian tapak anak tangga yang presisi
          targetFloorY = THREE.MathUtils.lerp(0.235, 4.94, t)
          if (pz > -6.16) {
            // Transisi mulus dari lantai dasar (0) ke anak tangga pertama (0.235)
            targetFloorY = Math.max(0, ((-6.05 - pz) / 0.11) * 0.235)
          }
        }
      }

      // Jika berada di dek Mezzanine Lantai 2 (bukan di tangga)
      if (!onStairsRef.current && pz <= -13.8 && (py >= 2.5 || floorYRef.current >= 4.0)) {
        targetFloorY = 4.94

        // Pembatas Kaca Tempered Lantai 2 (Mencegah jatuh ke void lantai 1)
        // Railing Tengah (X antara -11.3 s/d +11.3) dan Railing Ujung Luar (|X| > 14.7)
        if (pos.current[2] > -14.1) {
          if (Math.abs(pos.current[0]) <= 11.3 || Math.abs(pos.current[0]) >= 14.7) {
            pos.current[2] = -14.1
          }
        }
      }

      // Jika berada di Lantai Dasar (Ground Floor)
      if (!onStairsRef.current && targetFloorY === 0) {
        // Mencegah pengunjung lantai dasar menembus dinding marmer samping tangga
        if (pz <= -6.5 && pz >= -14.0) {
          if (Math.abs(px) < 6.5 && Math.abs(px) > 4.75) {
            pos.current[0] = Math.sign(px) * 4.75
          }
        }
      }
    } else {
      onStairsRef.current = false
      targetFloorY = 0
    }

    floorYRef.current = targetFloorY

    // Vertical Physics & Step Elevation (Bebas bug colision & jatuh)
    if (onStairsRef.current) {
      // Saat berjalan di tangga: kunci posisi vertikal langsung menempel rapat di atas permukaan anak tangga
      if (vy.current <= 0) {
        pos.current[1] = targetFloorY
        vy.current = 0
      } else {
        vy.current -= GRAVITY * dt
        pos.current[1] += vy.current * dt
        if (pos.current[1] <= targetFloorY) {
          pos.current[1] = targetFloorY
          vy.current = 0
        }
      }
    } else if (pos.current[1] > targetFloorY || vy.current > 0) {
      // Saat melompat atau jatuh di lantai datar
      vy.current -= GRAVITY * dt
      pos.current[1] += vy.current * dt
      if (pos.current[1] <= targetFloorY) {
        pos.current[1] = targetFloorY
        vy.current = 0
      }
    } else {
      // Mengikuti permukaan lantai dengan mulus
      pos.current[1] = THREE.MathUtils.lerp(pos.current[1], targetFloorY, Math.min(1, dt * 20))
    }

    // Sinkronkan animasi Jump saat melompat & SFX langkah kaki hanya saat menapak lantai/tangga
    const isAirborne =
      !onStairsRef.current && (vy.current > 0.25 || pos.current[1] - targetFloorY > 0.22)
    if (isAirborne) {
      animState.current = 'jump'
    }

    const isGrounded =
      (onStairsRef.current && vy.current <= 0.05) ||
      (Math.abs(pos.current[1] - targetFloorY) <= 0.14 && vy.current <= 0.05)
    museumAudio.setMovementSfx(
      !panelOpenRef.current && !isCameraFocusing && isGrounded
        ? animState.current === 'jump'
          ? 'idle'
          : animState.current
        : 'idle',
    )

    if (externalPosRef) {
      externalPosRef.current[0] = pos.current[0]
      externalPosRef.current[1] = pos.current[1]
      externalPosRef.current[2] = pos.current[2]
    }

    // Smoothly damp camera distance between First-POV (0) and Third-Person
    camDistance.current = THREE.MathUtils.lerp(
      camDistance.current,
      targetCamDistance.current,
      Math.min(1, dt * 10),
    )

    const shouldHideAvatar = camDistance.current < 0.65
    if (shouldHideAvatar !== isAvatarClippedHiddenRef.current) {
      isAvatarClippedHiddenRef.current = shouldHideAvatar
      setIsAvatarClippedHidden(shouldHideAvatar)
    }

    if (shouldHideAvatar) {
      charYaw.current = lerpAngle(charYaw.current, camYaw.current + Math.PI, Math.min(1, dt * 15))
    }

    // Compute camera pose (First-POV, smooth blend, or Third-Person orbit)
    let restPose: { position: THREE.Vector3; lookAt: THREE.Vector3 }
    if (camDistance.current <= 0.05) {
      restPose = computeFirstPersonCameraPose(
        pos.current,
        camYaw.current,
        camPitch.current,
        bounds,
        restCamPosRef.current,
        restLookAtRef.current,
      )
      lastEffectiveDistRef.current = 0
    } else if (camDistance.current < FIRST_PERSON_TRANSITION_THRESHOLD) {
      const fpPose = computeFirstPersonCameraPose(
        pos.current,
        camYaw.current,
        camPitch.current,
        bounds,
        fpCamPosRef.current,
        fpLookAtRef.current,
      )
      const tpPose = computeThirdPersonCameraPose(
        pos.current,
        camYaw.current,
        camPitch.current,
        camDistance.current,
        bounds,
        restCamPosRef.current,
        restLookAtRef.current,
      )
      const alpha = (camDistance.current - 0.05) / (FIRST_PERSON_TRANSITION_THRESHOLD - 0.05)
      restCamPosRef.current.lerpVectors(fpPose.position, tpPose.position, alpha)
      restLookAtRef.current.lerpVectors(fpPose.lookAt, tpPose.lookAt, alpha)
      restPose = { position: restCamPosRef.current, lookAt: restLookAtRef.current }
      lastEffectiveDistRef.current = restPose.position.distanceTo(restPose.lookAt)
    } else {
      restPose = computeThirdPersonCameraPose(
        pos.current,
        camYaw.current,
        camPitch.current,
        camDistance.current,
        bounds,
        restCamPosRef.current,
        restLookAtRef.current,
      )
      lastEffectiveDistRef.current = restPose.position.distanceTo(restPose.lookAt)
    }

    // Let FrameFocusAnimator glide the camera if focusing on a bingkai or returning
    if (!focusAnimatorRef.current.step(dt, camera, restPose.position, restPose.lookAt)) {
      camera.position.copy(restPose.position)
      camera.lookAt(restPose.lookAt)
    }

    // Proximity check to the Directory Board
    const distToDirectory = Math.hypot(
      pos.current[0] - DIRECTORY_BOARD_POS[0],
      pos.current[2] - DIRECTORY_BOARD_POS[2],
    )
    const isNear = distToDirectory <= DIRECTORY_PROXIMITY_RADIUS
    if (isNear !== isNearDirectoryRef.current) {
      isNearDirectoryRef.current = isNear
      onProximityChange?.(isNear)
    }

    if (!disabledRef.current && onPositionChangeRef.current) {
      const now = performance.now()
      if (now - lastSavedTimeRef.current >= 450) {
        lastSavedTimeRef.current = now
        onPositionChangeRef.current(
          [
            Number(pos.current[0].toFixed(2)),
            Number(pos.current[1].toFixed(2)),
            Number(pos.current[2].toFixed(2)),
          ],
          Number(charYaw.current.toFixed(3)),
        )
      }
    }
  })

  return (
    <>
      <MobileCenterInteractScanner
        playerPosRef={pos}
        avatarYawRef={charYaw}
        panelOpenRef={panelOpenRef}
        draggedRef={draggedRef}
        disabled={disabled || cinematicLocked}
      />
      <Suspense fallback={null}>
        <RobloxAvatar
          positionRef={pos}
          rotationYRef={charYaw}
          animStateRef={animState}
          avatarId={avatarId}
          visible={!disabled && (!cinematicLocked || isScriptedAvatarVisible) && !isAvatarClippedHidden}
        />
      </Suspense>
    </>
  )
}

function clampThirdPersonPitch(value: number): number {
  return Math.max(MIN_CAM_PITCH, Math.min(MAX_CAM_PITCH, value))
}

function clampFirstPersonPitch(value: number): number {
  return Math.max(FIRST_PERSON_MIN_PITCH, Math.min(FIRST_PERSON_MAX_PITCH, value))
}
