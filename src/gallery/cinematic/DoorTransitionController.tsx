import { useEffect, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { museumAudio } from '../audio'
import { progressiveLoader } from '../runtime'
import {
  ZONE1_PORTAL_DOORS,
  computeSubRoomDimensions,
  getRoomExhibits,
  type Zone1PortalDoor,
  type Zone1RoomId,
} from '../Zone1/subRooms'
import type { ScriptedAvatarPose } from '../Zone1/types'
import { useZone1Store } from '../Zone1/useZone1Store'
import { quinticEaseInOut } from './CameraMotionEngine'

const PRELOAD_TIMEOUT_MS = 12000
const TRIGGER_ZONE_DIST_M = 1.85 // Rentang 1.5–2.0m sebelum pintu
const APPROACH_WALK_SPEED = 2.35
const TRAVERSAL_DURATION_SEC = 0.68
const EXIT_SETTLE_MS = 380
const VEIL_REVEAL_MS = 220

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function portalLocalToWorld(
  portal: Zone1PortalDoor,
  lx: number,
  lyOffset: number,
  lz: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const sinY = Math.sin(portal.rotationY)
  const cosY = Math.cos(portal.rotationY)
  const wx = portal.position[0] + lx * cosY + lz * sinY
  const wy = portal.position[1] + lyOffset
  const wz = portal.position[2] - lx * sinY + lz * cosY
  return out.set(wx, wy, wz)
}

function resolveTransitionDoor(
  targetRoomId: Zone1RoomId | 'main-atrium' | null,
  activeRoomId: Zone1RoomId | null,
): { portal: Zone1PortalDoor; isExiting: boolean } | null {
  if (!targetRoomId) return null
  if (targetRoomId === 'main-atrium') {
    if (!activeRoomId) return null
    const roomMeta = ZONE1_PORTAL_DOORS.find((p) => p.id === activeRoomId)
    if (!roomMeta) return null
    const { founders, histories } = getRoomExhibits(roomMeta)
    const dims = computeSubRoomDimensions(founders.length + histories.length, roomMeta.id)
    return {
      isExiting: true,
      portal: {
        ...roomMeta,
        position: [0, 0, dims.zFront - 0.04],
        rotationY: Math.PI,
      },
    }
  }
  const portal = ZONE1_PORTAL_DOORS.find((p) => p.id === targetRoomId)
  return portal ? { portal, isExiting: false } : null
}

interface DoorTransitionControllerProps {
  scriptedAvatarPoseRef: RefObject<ScriptedAvatarPose | null>
  onCompleteEntry: (roomId: Zone1RoomId) => void
  onCompleteExit: () => void
}

/**
 * DoorTransitionController — Sekuens Masuk Pintu Sinematik (Phase 08–10):
 * 1. PRELOADING: Memastikan aset ruangan tujuan siap (dengan timeout & recovery).
 * 2. APPROACHING: Kamera mengambil sudut samping kanan bawah menghadap pintu;
 *    avatar berjalan dari sisi kiri layar menuju pintu.
 * 3. Trigger Zone (~1.85m): Pintu otomatis mulai membuka sebelum avatar berhenti.
 * 4. DOOR_OPENING: Pintu membuka perlahan & lebar dengan camera shake kecil.
 * 5. TRAVERSING: Setelah pintu terbuka lebar penuh, avatar melangkah masuk melewati ambang pintu.
 */
export function DoorTransitionController({
  scriptedAvatarPoseRef,
  onCompleteEntry,
  onCompleteExit,
}: DoorTransitionControllerProps) {
  const { camera } = useThree()
  const activeRoomId = useZone1Store((s) => s.activeRoomId)
  const targetRoomId = useZone1Store((s) => s.targetRoomId)
  const transitionPhase = useZone1Store((s) => s.transitionPhase)
  const setTransitionPhase = useZone1Store((s) => s.setTransitionPhase)
  const setTransitionError = useZone1Store((s) => s.setTransitionError)
  const setRoomDoorTransitionPending = useZone1Store((s) => s.setRoomDoorTransitionPending)
  const setRoomCinematicVeil = useZone1Store((s) => s.setRoomCinematicVeil)

  const tokenRef = useRef(0)
  const doorOpenElapsedRef = useRef(0)
  const traversalElapsedRef = useRef(0)
  const veilTriggeredRef = useRef(false)
  const traversalDoneRef = useRef(false)
  const completeEntryRef = useRef(onCompleteEntry)
  const completeExitRef = useRef(onCompleteExit)

  const avatarStartWorldRef = useRef(new THREE.Vector3())
  const avatarWaitWorldRef = useRef(new THREE.Vector3())
  const avatarEndWorldRef = useRef(new THREE.Vector3())
  const avatarCurrWorldRef = useRef(new THREE.Vector3())

  const camRightLowWorldRef = useRef(new THREE.Vector3())
  const camTraverseEndWorldRef = useRef(new THREE.Vector3())
  const lookDoorWorldRef = useRef(new THREE.Vector3())
  const lookInsideWorldRef = useRef(new THREE.Vector3())
  const currentLookRef = useRef(new THREE.Vector3())

  const tempCamPosRef = useRef(new THREE.Vector3())
  const tempCamLookRef = useRef(new THREE.Vector3())

  useEffect(() => {
    completeEntryRef.current = onCompleteEntry
  }, [onCompleteEntry])

  useEffect(() => {
    completeExitRef.current = onCompleteExit
  }, [onCompleteExit])

  const deactivateScriptedAvatar = () => {
    if (scriptedAvatarPoseRef.current) {
      scriptedAvatarPoseRef.current.active = false
      scriptedAvatarPoseRef.current.animState = 'idle'
    }
    museumAudio.setMovementSfx('idle')
  }

  // Cleanup saat unmount
  useEffect(() => {
    const poseRef = scriptedAvatarPoseRef
    return () => {
      tokenRef.current += 1
      if (poseRef.current) {
        poseRef.current.active = false
        poseRef.current.animState = 'idle'
      }
      museumAudio.stopDoorCreak()
      museumAudio.setMovementSfx('idle')
      useZone1Store.getState().setRoomCinematicVeil('hidden')
    }
  }, [scriptedAvatarPoseRef])

  // Matikan scripted avatar ketika kembali ke IDLE atau FAILED
  useEffect(() => {
    if (transitionPhase === 'IDLE' || transitionPhase === 'FAILED') {
      if (scriptedAvatarPoseRef.current) {
        scriptedAvatarPoseRef.current.active = false
        scriptedAvatarPoseRef.current.animState = 'idle'
      }
      museumAudio.setMovementSfx('idle')
    }
  }, [transitionPhase, scriptedAvatarPoseRef])

  // 1. PRELOADING Gate
  useEffect(() => {
    if (transitionPhase !== 'PRELOADING' || !targetRoomId || targetRoomId === 'main-atrium') {
      return
    }

    const activeToken = ++tokenRef.current
    const roomId = targetRoomId

    const runPreload = async () => {
      const wasReady = Boolean(useZone1Store.getState().readyRooms[roomId])
      const usedVeil = !wasReady
      if (usedVeil) {
        setRoomCinematicVeil('covered')
      }
      try {
        await Promise.race([
          progressiveLoader.prefetchRoom(roomId),
          new Promise<never>((_, reject) =>
            window.setTimeout(
              () => reject(new Error('Waktu muat ruangan habis.')),
              PRELOAD_TIMEOUT_MS,
            ),
          ),
        ])
        if (tokenRef.current !== activeToken) return

        const loadProgress = progressiveLoader.getProgress(roomId)
        if (loadProgress.error) {
          throw new Error(loadProgress.error)
        }

        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()))
        if (tokenRef.current !== activeToken) return

        if (usedVeil) {
          setRoomCinematicVeil('hidden')
        }
        setTransitionPhase('APPROACHING')
      } catch (err) {
        if (tokenRef.current !== activeToken) return
        if (usedVeil) {
          setRoomCinematicVeil('hidden')
        }
        const msg = err instanceof Error ? err.message : 'Gagal memuat aset ruangan.'
        setTransitionError(msg)
        setRoomDoorTransitionPending(false)
        setTransitionPhase('FAILED')
      }
    }

    void runPreload()
  }, [
    transitionPhase,
    targetRoomId,
    setTransitionPhase,
    setTransitionError,
    setRoomDoorTransitionPending,
  ])

  // 2. Setup koordinat pendekatan kiri layar, kamera kanan-bawah, dan traversal
  useEffect(() => {
    const resolved = resolveTransitionDoor(targetRoomId, activeRoomId)
    if (!resolved) return
    const { portal, isExiting } = resolved

    // Pastikan Y kaki avatar tepat (lantai dasar 0 atau dek mezzanine 4.94)
    const floorYOffset = portal.position[1] > 2.0 ? 0.14 : 0
    const waitZ = isExiting ? 1.75 : 1.15

    // Kamera di samping kanan bawah (+X, Y=1.02m, Z=+3.85m) menghadap pintu
    portalLocalToWorld(portal, 1.55, 1.02, 3.85, camRightLowWorldRef.current)
    portalLocalToWorld(portal, -0.22, 1.85, -0.55, lookDoorWorldRef.current)
    portalLocalToWorld(portal, 0.35, 1.68, 0.45, camTraverseEndWorldRef.current)
    portalLocalToWorld(portal, 0, 1.72, -3.6, lookInsideWorldRef.current)

    // Avatar berjalan dari sisi kiri layar (-X=-1.25m, Z=+3.55m) ke titik tunggu dekat pintu
    portalLocalToWorld(portal, -1.25, floorYOffset, 3.55, avatarStartWorldRef.current)
    portalLocalToWorld(portal, -0.12, floorYOffset, waitZ, avatarWaitWorldRef.current)
    portalLocalToWorld(portal, 0, floorYOffset, -1.05, avatarEndWorldRef.current)

    if (transitionPhase === 'APPROACHING') {
      avatarCurrWorldRef.current.copy(avatarStartWorldRef.current)
      currentLookRef.current.copy(lookDoorWorldRef.current)

      const dx = avatarWaitWorldRef.current.x - avatarStartWorldRef.current.x
      const dz = avatarWaitWorldRef.current.z - avatarStartWorldRef.current.z
      const walkYaw = Math.atan2(dx, dz)

      if (scriptedAvatarPoseRef.current) {
        scriptedAvatarPoseRef.current.active = true
        scriptedAvatarPoseRef.current.position = [
          avatarCurrWorldRef.current.x,
          avatarCurrWorldRef.current.y,
          avatarCurrWorldRef.current.z,
        ]
        scriptedAvatarPoseRef.current.yaw = walkYaw
        scriptedAvatarPoseRef.current.animState = 'walk'
      }

      if (prefersReducedMotion()) {
        camera.position.copy(camRightLowWorldRef.current)
        camera.lookAt(lookDoorWorldRef.current)
        setTransitionPhase('DOOR_OPENING')
      }
    }

    if (transitionPhase === 'DOOR_OPENING') {
      doorOpenElapsedRef.current = 0
    }

    if (transitionPhase === 'TRAVERSING') {
      traversalElapsedRef.current = 0
      veilTriggeredRef.current = false
      traversalDoneRef.current = false

      const dx = avatarEndWorldRef.current.x - avatarCurrWorldRef.current.x
      const dz = avatarEndWorldRef.current.z - avatarCurrWorldRef.current.z
      const enterYaw = Math.atan2(dx, dz)
      if (scriptedAvatarPoseRef.current) {
        scriptedAvatarPoseRef.current.active = true
        scriptedAvatarPoseRef.current.yaw = enterYaw
        scriptedAvatarPoseRef.current.animState = 'walk'
      }

      if (prefersReducedMotion()) {
        traversalDoneRef.current = true
        deactivateScriptedAvatar()
        if (isExiting) {
          completeExitRef.current()
          setRoomCinematicVeil('hidden')
        } else {
          const isFirstVisit =
            useZone1Store.getState().roomCinematicStatus[portal.id] === 'NOT_VISITED'
          completeEntryRef.current(portal.id)
          if (!isFirstVisit) {
            setRoomCinematicVeil('hidden')
          }
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transitionPhase, targetRoomId, activeRoomId])

  // 3. Per-frame Update: Camera Samping Kanan-Bawah, Avatar Walk Kiri, Trigger 1.8m, Shake & Traversal
  useFrame(({ clock }, delta) => {
    const resolved = resolveTransitionDoor(targetRoomId, activeRoomId)
    if (!resolved) return
    const { portal, isExiting } = resolved

    const dt = Math.min(delta, 0.05)

    if (transitionPhase === 'APPROACHING' || transitionPhase === 'DOOR_OPENING') {
      // Kamera mengambil sudut samping kanan bawah menghadap pintu
      const camAlpha = 1 - Math.exp(-6.0 * dt)
      tempCamPosRef.current.copy(camera.position).lerp(camRightLowWorldRef.current, camAlpha)
      currentLookRef.current.lerp(lookDoorWorldRef.current, camAlpha)

      // Camera shake kecil saat pintu berat mulai bergerak & saat hampir terbuka penuh
      if (transitionPhase === 'DOOR_OPENING' && !prefersReducedMotion()) {
        doorOpenElapsedRef.current += dt
        const e = doorOpenElapsedRef.current
        const startPulse = e >= 0.22 && e <= 0.85 ? Math.sin(((e - 0.22) / 0.63) * Math.PI) : 0
        const settlePulse = e >= 1.95 && e <= 2.25 ? Math.sin(((e - 1.95) / 0.3) * Math.PI) : 0
        const shakeEnv = Math.max(startPulse * 0.9, settlePulse * 0.7)
        if (shakeEnv > 0.01) {
          const t = clock.elapsedTime
          tempCamPosRef.current.x += Math.sin(t * 31) * 0.014 * shakeEnv
          tempCamPosRef.current.y += Math.cos(t * 24) * 0.011 * shakeEnv
        }
      }

      camera.position.copy(tempCamPosRef.current)
      camera.lookAt(currentLookRef.current)

      // Gerakkan avatar berjalan di sisi kiri layar menuju titik tunggu pintu
      const targetPos = avatarWaitWorldRef.current
      const curr = avatarCurrWorldRef.current
      const dx = targetPos.x - curr.x
      const dz = targetPos.z - curr.z
      const remDist = Math.hypot(dx, dz)

      if (remDist > 0.04) {
        const step = Math.min(remDist, APPROACH_WALK_SPEED * dt)
        curr.x += (dx / remDist) * step
        curr.z += (dz / remDist) * step
        if (scriptedAvatarPoseRef.current) {
          scriptedAvatarPoseRef.current.position = [curr.x, curr.y, curr.z]
          scriptedAvatarPoseRef.current.yaw = Math.atan2(dx, dz)
          scriptedAvatarPoseRef.current.animState = 'walk'
        }
      } else if (scriptedAvatarPoseRef.current) {
        // Menghadap tepat ke pintu sembari menunggu pintu terbuka lebar
        scriptedAvatarPoseRef.current.yaw = portal.rotationY + Math.PI
        scriptedAvatarPoseRef.current.animState = 'idle'
      }

      // Trigger Zone (1.5–2.0m dari pusat pintu): mulai buka pintu tanpa menunggu avatar berhenti
      if (transitionPhase === 'APPROACHING') {
        const distToDoor = Math.hypot(curr.x - portal.position[0], curr.z - portal.position[2])
        const triggerDist = isExiting ? 2.0 : TRIGGER_ZONE_DIST_M
        if (distToDoor <= triggerDist) {
          setTransitionPhase('DOOR_OPENING')
        }
      }
      return
    }

    if (transitionPhase === 'TRAVERSING' && !traversalDoneRef.current) {
      traversalElapsedRef.current += dt
      const t = Math.min(1, traversalElapsedRef.current / TRAVERSAL_DURATION_SEC)
      const eased = quinticEaseInOut(t)

      // Avatar melangkah masuk melewati pintu yang sudah terbuka lebar
      tempCamPosRef.current.lerpVectors(
        avatarCurrWorldRef.current,
        avatarEndWorldRef.current,
        eased,
      )
      if (scriptedAvatarPoseRef.current) {
        scriptedAvatarPoseRef.current.position = [
          tempCamPosRef.current.x,
          tempCamPosRef.current.y,
          tempCamPosRef.current.z,
        ]
        scriptedAvatarPoseRef.current.animState = 'walk'
      }

      // Kamera meluncur masuk mengikuti dari sudut kanan-bawah
      tempCamPosRef.current.lerpVectors(
        camRightLowWorldRef.current,
        camTraverseEndWorldRef.current,
        eased,
      )
      tempCamLookRef.current.lerpVectors(
        lookDoorWorldRef.current,
        lookInsideWorldRef.current,
        eased,
      )
      camera.position.copy(tempCamPosRef.current)
      camera.lookAt(tempCamLookRef.current)

      if (t >= 0.7 && !veilTriggeredRef.current) {
        veilTriggeredRef.current = true
        setRoomCinematicVeil('fading-out')
      }

      if (t >= 1) {
        traversalDoneRef.current = true
        deactivateScriptedAvatar()
        const activeToken = ++tokenRef.current

        setRoomCinematicVeil('covered')
        if (isExiting) {
          completeExitRef.current()
          // Beri jeda di balik layar hitam agar Main Atrium selesai re-render & shader stabil sebelum veil dibuka
          window.setTimeout(() => {
            if (tokenRef.current !== activeToken) return
            setRoomCinematicVeil('fading-in')
            window.setTimeout(() => {
              if (tokenRef.current !== activeToken) return
              setRoomCinematicVeil('hidden')
            }, VEIL_REVEAL_MS)
          }, EXIT_SETTLE_MS)
        } else {
          const roomId = portal.id
          const isFirstVisit =
            useZone1Store.getState().roomCinematicStatus[roomId] === 'NOT_VISITED'
          completeEntryRef.current(roomId)

          if (!isFirstVisit) {
            setRoomCinematicVeil('fading-in')
            window.setTimeout(() => {
              if (tokenRef.current !== activeToken) return
              setRoomCinematicVeil('hidden')
            }, VEIL_REVEAL_MS)
          }
        }
      }
    }
  })

  return null
}
