import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import {
  ZONE3_BOUNDS,
  ZONE3_DIRECTORY_POS,
  ZONE3_DIRECTORY_PROXIMITY_RADIUS,
  ZONE3_RUN_SPEED,
  ZONE3_START_POSITION,
  ZONE3_WALK_SPEED,
  findNearestSeat,
  getZone3FloorHeight,
  resolveZone3Collisions,
  type SeatSnapTarget,
} from './layout'
import { RobloxAvatar, type AvatarAnimState } from '../shared/RobloxAvatar'
import { MobileCenterInteractScanner } from '../shared/MobileCenterInteractScanner'
import {
  DEFAULT_CAM_DISTANCE,
  DEFAULT_CAM_PITCH,
  GRAVITY,
  JUMP_VELOCITY,
  MAX_CAM_DISTANCE,
  MAX_CAM_PITCH,
  MIN_CAM_DISTANCE,
  MIN_CAM_PITCH,
  lerpAngle,
  updateThirdPersonCamera,
} from '../shared/thirdPersonCamera'
import { museumAudio } from '../audio'

interface Zone3ControlsProps {
  resetSignal: number
  toggleSitSignal?: number
  targetPosition: [number, number, number] | null
  spawnPosition?: [number, number, number]
  spawnYaw?: number
  moveInputRef: React.MutableRefObject<{ forward: number; strafe: number; sprint?: boolean; jump?: boolean }>
  hoveredRef: React.MutableRefObject<string | null>
  panelOpenRef: React.MutableRefObject<boolean>
  draggedRef: React.MutableRefObject<boolean>
  onProximityChange?: (isNear: boolean) => void
  onSeatStateChange?: (canSit: boolean, isSeated: boolean) => void
  onPositionChange?: (pos: [number, number, number], yaw: number) => void
  avatarId?: 'male' | 'female'
}

const FORWARD_KEYS = new Set(['KeyW', 'ArrowUp'])
const BACKWARD_KEYS = new Set(['KeyS', 'ArrowDown'])
const LEFT_KEYS = new Set(['KeyA', 'ArrowLeft'])
const RIGHT_KEYS = new Set(['KeyD', 'ArrowRight'])
const SPRINT_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'Shift'])

const DRAG_THRESHOLD = 5
const DRAG_SENSITIVITY = 0.004
const LOOK_SENSITIVITY = 0.0022

/**
 * Zone 3 Third-Person Avatar Controls:
 * - Tiered floor elevation (concourse -> 4 tiers -> circular stage)
 * - Press E near any connected auditorium seat to sit facing the curved screen, press E again to stand
 */
export function Zone3Controls({
  resetSignal,
  toggleSitSignal = 0,
  targetPosition,
  spawnPosition = ZONE3_START_POSITION,
  spawnYaw = Math.PI,
  moveInputRef,
  panelOpenRef,
  draggedRef,
  onProximityChange,
  onSeatStateChange,
  onPositionChange,
  avatarId = 'male',
}: Zone3ControlsProps) {
  const { camera, gl } = useThree()
  const keys = useRef(new Set<string>())

  const camYaw = useRef(spawnYaw + Math.PI)
  const camPitch = useRef(DEFAULT_CAM_PITCH)
  const camDistance = useRef(DEFAULT_CAM_DISTANCE)

  const initialFloorY = getZone3FloorHeight(spawnPosition[0], spawnPosition[2])
  const pos = useRef<[number, number, number]>([
    spawnPosition[0],
    initialFloorY,
    spawnPosition[2],
  ])
  const charYaw = useRef(spawnYaw)
  const onPositionChangeRef = useRef(onPositionChange)
  const lastSavedTimeRef = useRef(0)

  useEffect(() => {
    onPositionChangeRef.current = onPositionChange
  }, [onPositionChange])
  const vy = useRef(0)
  const animState = useRef<AvatarAnimState>('idle')

  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const isNearDirectoryRef = useRef(false)
  const seatedTargetRef = useRef<SeatSnapTarget | null>(null)
  const canSitRef = useRef(false)

  const toggleSit = () => {
    if (seatedTargetRef.current) {
      const stand = seatedTargetRef.current.standPos
      pos.current = [stand[0], stand[1], stand[2]]
      seatedTargetRef.current = null
      canSitRef.current = false
      onSeatStateChange?.(false, false)
      museumAudio.playUiClick()
      return
    }

    const nearest = findNearestSeat(pos.current[0], pos.current[2])
    if (nearest) {
      seatedTargetRef.current = nearest
      pos.current = [...nearest.seatPos]
      charYaw.current = nearest.seatYaw
      camYaw.current = 0
      camPitch.current = 0.08
      vy.current = 0
      animState.current = 'idle'
      canSitRef.current = true
      onSeatStateChange?.(true, true)
      museumAudio.playUiClick()
    }
  }

  useEffect(() => {
    if (toggleSitSignal > 0) {
      toggleSit()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toggleSitSignal])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (panelOpenRef.current) return

      if (e.code === 'KeyE' || e.key.toLowerCase() === 'e') {
        e.preventDefault()
        toggleSit()
        return
      }

      if (e.code === 'KeyN' || e.key.toLowerCase() === 'n') {
        e.preventDefault()
        const element = gl.domElement
        if (document.pointerLockElement === element) {
          document.exitPointerLock()
        } else {
          try {
            const res = element.requestPointerLock() as unknown as Promise<void> | undefined
            if (res && typeof res.catch === 'function') res.catch(() => {})
          } catch {
            // ignore pointer lock rejection
          }
        }
        return
      }

      if (e.code === 'Space' && !seatedTargetRef.current) {
        e.preventDefault()
        const groundY = getZone3FloorHeight(pos.current[0], pos.current[2])
        if (pos.current[1] <= groundY + 0.05) {
          vy.current = JUMP_VELOCITY
          museumAudio.unlock()
          museumAudio.playJump()
        }
        return
      }

      keys.current.add(e.code)
      if (e.key === 'Shift') keys.current.add('Shift')
    }
    const onKeyUp = (e: KeyboardEvent) => {
      keys.current.delete(e.code)
      if (e.key === 'Shift') keys.current.delete('Shift')
    }
    const onBlur = () => {
      keys.current.clear()
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, panelOpenRef])

  useEffect(() => {
    if (resetSignal > 0) {
      seatedTargetRef.current = null
      onSeatStateChange?.(false, false)
      const fy = getZone3FloorHeight(ZONE3_START_POSITION[0], ZONE3_START_POSITION[2])
      pos.current = [ZONE3_START_POSITION[0], fy, ZONE3_START_POSITION[2]]
      camYaw.current = 0
      camPitch.current = DEFAULT_CAM_PITCH
      camDistance.current = DEFAULT_CAM_DISTANCE
      charYaw.current = Math.PI
      vy.current = 0
      keys.current.clear()
      if (document.pointerLockElement) document.exitPointerLock()
    }
  }, [resetSignal, onSeatStateChange])

  useEffect(() => {
    if (!targetPosition) return
    seatedTargetRef.current = null
    onSeatStateChange?.(false, false)
    const [tx, tz] = resolveZone3Collisions(targetPosition[0], targetPosition[2])
    const fy = getZone3FloorHeight(tx, tz)
    pos.current = [tx, fy, tz]
    vy.current = 0
    if (tx < -4) camYaw.current = -Math.PI / 2
    else if (tx > 4) camYaw.current = Math.PI / 2
    else camYaw.current = 0
    camPitch.current = DEFAULT_CAM_PITCH
    charYaw.current = camYaw.current + Math.PI
  }, [targetPosition, onSeatStateChange])

  useEffect(() => {
    const el = gl.domElement

    const onPointerDown = (e: PointerEvent) => {
      if (panelOpenRef.current) return
      draggedRef.current = false
      if (e.button !== 0 && e.button !== 2) return
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    }

    const onPointerMove = (e: PointerEvent) => {
      const locked = document.pointerLockElement === el
      if (locked) {
        camYaw.current -= e.movementX * LOOK_SENSITIVITY
        camPitch.current = Math.max(
          MIN_CAM_PITCH,
          Math.min(MAX_CAM_PITCH, camPitch.current + e.movementY * LOOK_SENSITIVITY),
        )
        return
      }
      if (!drag.current || drag.current.id !== e.pointerId) return
      const dx = e.clientX - drag.current.x
      const dy = e.clientY - drag.current.y
      if (Math.hypot(dx, dy) > DRAG_THRESHOLD) {
        draggedRef.current = true
      }
      camYaw.current -= dx * DRAG_SENSITIVITY
      camPitch.current = Math.max(
        MIN_CAM_PITCH,
        Math.min(MAX_CAM_PITCH, camPitch.current + dy * DRAG_SENSITIVITY),
      )
      drag.current.x = e.clientX
      drag.current.y = e.clientY
    }

    const onPointerUp = (e: PointerEvent) => {
      if (drag.current?.id === e.pointerId) drag.current = null
    }

    const onWheel = (e: WheelEvent) => {
      if (panelOpenRef.current) return
      e.preventDefault()
      camDistance.current = Math.max(
        MIN_CAM_DISTANCE,
        Math.min(MAX_CAM_DISTANCE, camDistance.current + e.deltaY * 0.004),
      )
    }

    const onContextMenu = (e: MouseEvent) => e.preventDefault()

    el.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('contextmenu', onContextMenu)
    return () => {
      el.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('contextmenu', onContextMenu)
    }
  }, [gl, panelOpenRef, draggedRef])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)

    if (seatedTargetRef.current) {
      const targetSeat = seatedTargetRef.current
      pos.current[0] = THREE.MathUtils.lerp(pos.current[0], targetSeat.seatPos[0], Math.min(1, dt * 12))
      pos.current[1] = THREE.MathUtils.lerp(pos.current[1], targetSeat.seatPos[1], Math.min(1, dt * 12))
      pos.current[2] = THREE.MathUtils.lerp(pos.current[2], targetSeat.seatPos[2], Math.min(1, dt * 12))
      charYaw.current = lerpAngle(charYaw.current, targetSeat.seatYaw, Math.min(1, dt * 12))
      animState.current = 'idle'
      museumAudio.setMovementSfx('idle')
    } else if (targetPosition) {
      const dx = targetPosition[0] - pos.current[0]
      const dz = targetPosition[2] - pos.current[2]
      const [nx, nz] = resolveZone3Collisions(pos.current[0] + dx * 0.1, pos.current[2] + dz * 0.1)
      pos.current[0] = nx
      pos.current[2] = nz
      pos.current[1] = THREE.MathUtils.lerp(pos.current[1], getZone3FloorHeight(nx, nz), Math.min(1, dt * 14))
      animState.current = Math.hypot(dx, dz) > 0.1 ? 'walk' : 'idle'
    } else {
      let forward = 0
      let strafe = 0

      if (!panelOpenRef.current) {
        FORWARD_KEYS.forEach((k) => { if (keys.current.has(k)) forward += 1 })
        BACKWARD_KEYS.forEach((k) => { if (keys.current.has(k)) forward -= 1 })
        LEFT_KEYS.forEach((k) => { if (keys.current.has(k)) strafe -= 1 })
        RIGHT_KEYS.forEach((k) => { if (keys.current.has(k)) strafe += 1 })

        forward += moveInputRef.current.forward
        strafe += moveInputRef.current.strafe
      }

      let isRunning = Boolean(moveInputRef.current?.sprint)
      SPRINT_KEYS.forEach((k) => { if (keys.current.has(k)) isRunning = true })

      if (moveInputRef.current?.jump) {
        moveInputRef.current.jump = false
        if (!panelOpenRef.current && !seatedTargetRef.current) {
          const groundY = getZone3FloorHeight(pos.current[0], pos.current[2])
          if (pos.current[1] <= groundY + 0.08) {
            vy.current = JUMP_VELOCITY
            museumAudio.unlock()
            museumAudio.playJump()
          }
        }
      }

      const speed = (isRunning ? ZONE3_RUN_SPEED : ZONE3_WALK_SPEED) * dt
      const len = Math.hypot(forward, strafe)

      if (len > 0.01) {
        if (len > 1) {
          forward /= len
          strafe /= len
        }

        const sinY = Math.sin(camYaw.current)
        const cosY = Math.cos(camYaw.current)

        const moveX = strafe * cosY - forward * sinY
        const moveZ = -forward * cosY - strafe * sinY

        const [resolvedX, resolvedZ] = resolveZone3Collisions(
          pos.current[0] + moveX * speed,
          pos.current[2] + moveZ * speed,
        )
        pos.current[0] = resolvedX
        pos.current[2] = resolvedZ

        const targetYaw = Math.atan2(moveX, moveZ)
        charYaw.current = lerpAngle(charYaw.current, targetYaw, Math.min(1, dt * 14))

        animState.current = isRunning ? 'run' : 'walk'
      } else {
        animState.current = 'idle'
      }

      const targetFloorY = getZone3FloorHeight(pos.current[0], pos.current[2])
      if (pos.current[1] > targetFloorY + 0.02 || vy.current > 0) {
        vy.current -= GRAVITY * dt
        pos.current[1] += vy.current * dt
        if (pos.current[1] <= targetFloorY) {
          pos.current[1] = targetFloorY
          vy.current = 0
        }
      } else {
        pos.current[1] = THREE.MathUtils.lerp(pos.current[1], targetFloorY, Math.min(1, dt * 16))
      }

      const isGrounded = Math.abs(pos.current[1] - targetFloorY) <= 0.1 && vy.current <= 0.05
      museumAudio.setMovementSfx(!panelOpenRef.current && isGrounded ? animState.current : 'idle')

      // Check seat proximity for "Tekan E untuk Duduk" prompt
      const nearSeat = findNearestSeat(pos.current[0], pos.current[2]) !== null
      if (nearSeat !== canSitRef.current) {
        canSitRef.current = nearSeat
        onSeatStateChange?.(nearSeat, false)
      }
    }

    updateThirdPersonCamera(camera, pos.current, camYaw.current, camPitch.current, camDistance.current, ZONE3_BOUNDS)

    const distToDir = Math.hypot(pos.current[0] - ZONE3_DIRECTORY_POS[0], pos.current[2] - ZONE3_DIRECTORY_POS[2])
    const isNear = distToDir < ZONE3_DIRECTORY_PROXIMITY_RADIUS
    if (isNear !== isNearDirectoryRef.current) {
      isNearDirectoryRef.current = isNear
      onProximityChange?.(isNear)
    }

    if (onPositionChangeRef.current && !seatedTargetRef.current) {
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
      />
      <RobloxAvatar
        positionRef={pos}
        rotationYRef={charYaw}
        animStateRef={animState}
        avatarId={avatarId}
        visible={true}
      />
    </>
  )
}
