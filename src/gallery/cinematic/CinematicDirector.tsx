/**
 * CinematicDirector — R3F Camera Ownership, Balanced Motion & Fade-Relocation Orchestrator
 *
 * Runs inside <Canvas> when Room 1-5 cinematic playback is active.
 * - Owns camera transform & FOV exclusively during playback
 * - Drives CameraMotionEngine during active shots
 * - Uses CinematicTransitionMachine for fade-to-black + instant relocation across rooms
 * - Guarantees zero linear travel between separate camera points and no black-screen deadlocks
 */

import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type * as THREE from 'three'
import type { SubRoomDimensions, SubRoomObstacle, Zone1RoomId } from '../Zone1/subRooms'
import { sceneResidencyManager } from '../runtime/SceneResidencyManager'
import { CameraMotionEngine } from './CameraMotionEngine'
import {
  CinematicTransitionMachine,
  DEFAULT_TRANSITION_TIMING,
  validateCameraState,
  type CinematicTransitionState,
  type FadeVeilState,
} from './CinematicTransitionMachine'
import { ROOM_CINEMATIC_SHOTS, type RoomCinematicShot } from './roomShots'
import { ShotScheduler } from './ShotScheduler'

interface CinematicDirectorProps {
  active: boolean
  shots?: readonly RoomCinematicShot[]
  shotIndex: number
  activeRoomId: Zone1RoomId | null
  baseFov: number
  roomDims?: SubRoomDimensions | null
  obstacles?: readonly SubRoomObstacle[]
  onShotIndexChange: (index: number) => void
  onSwitchRoom: (roomId: Zone1RoomId) => void
  onVeilChange: (veil: FadeVeilState) => void
  onTransitionStateChange: (state: CinematicTransitionState) => void
  onSequenceComplete: () => void
  onProgress?: (progress: number) => void
}

function awaitTwoAnimationFrames(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve())
    })
  })
}

export function CinematicDirector({
  active,
  shots = ROOM_CINEMATIC_SHOTS,
  shotIndex,
  activeRoomId,
  baseFov,
  roomDims,
  obstacles = [],
  onShotIndexChange,
  onSwitchRoom,
  onVeilChange,
  onTransitionStateChange,
  onSequenceComplete,
  onProgress,
}: CinematicDirectorProps) {
  const { camera, gl, scene } = useThree()
  const engine = useMemo(() => new CameraMotionEngine(), [])
  const machine = useMemo(() => new CinematicTransitionMachine(), [])
  const scheduler = useMemo(() => new ShotScheduler(shots), [])

  const elapsedRef = useRef(0)
  const completedShotIdRef = useRef<string | null>(null)
  const reducedMotionRef = useRef(false)
  const wasActiveRef = useRef(false)
  const shotsRef = useRef(shots)
  const shotIndexRef = useRef(shotIndex)
  const activeRoomIdRef = useRef(activeRoomId)
  const callbacksRef = useRef({
    onShotIndexChange,
    onSwitchRoom,
    onVeilChange,
    onTransitionStateChange,
    onSequenceComplete,
  })

  useEffect(() => {
    shotsRef.current = shots
    shotIndexRef.current = shotIndex
    activeRoomIdRef.current = activeRoomId
    callbacksRef.current = {
      onShotIndexChange,
      onSwitchRoom,
      onVeilChange,
      onTransitionStateChange,
      onSequenceComplete,
    }
  }, [
    shots,
    shotIndex,
    activeRoomId,
    onShotIndexChange,
    onSwitchRoom,
    onVeilChange,
    onTransitionStateChange,
    onSequenceComplete,
  ])

  const shot: RoomCinematicShot | null = shots[shotIndex] ?? null

  useEffect(() => {
    scheduler.setShots(shots)
  }, [scheduler, shots])

  const interruptSafely = useCallback(() => {
    machine.interrupt({
      onStateChange: onTransitionStateChange,
      onVeilChange,
    })
  }, [machine, onTransitionStateChange, onVeilChange])

  useEffect(() => {
    if (!active) {
      if (wasActiveRef.current) {
        wasActiveRef.current = false
        interruptSafely()
        engine.clear()
        const persp = camera as THREE.PerspectiveCamera
        if (Math.abs(persp.fov - baseFov) > 0.05) {
          persp.fov = baseFov
          persp.updateProjectionMatrix()
        }
      }
      return
    }

    wasActiveRef.current = true
    scheduler.setShots(shotsRef.current)
    scheduler.reset(shotIndexRef.current)
    const mql = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    reducedMotionRef.current = Boolean(mql?.matches)

    if (document.pointerLockElement) {
      try {
        document.exitPointerLock()
      } catch {
        // Ignore restricted pointer lock exit errors
      }
    }

    // If we are starting from outside the first shot's room (e.g. Atrium -> Room 01),
    // run the fade-to-black + relocation transition immediately so there is no pop-in.
    const initialShot = shotsRef.current[shotIndexRef.current] ?? null
    let revealTimer = 0
    if (initialShot && activeRoomIdRef.current !== initialShot.roomId) {
      const cb = callbacksRef.current
      void machine.transitionToShot(null, initialShot, shotIndexRef.current, {
        onStateChange: cb.onTransitionStateChange,
        onVeilChange: cb.onVeilChange,
        onSwitchRoom: (roomId) => {
          cb.onSwitchRoom(roomId)
          sceneResidencyManager.activateScene(roomId)
        },
        onRelocateCamera: (targetShot) => {
          engine.resetForShot(targetShot, camera as THREE.PerspectiveCamera)
        },
        onValidateCamera: (targetShot) =>
          validateCameraState(camera as THREE.PerspectiveCamera, targetShot),
        onAwaitSceneReady: async (_roomId, timeoutMs) => {
          await awaitTwoAnimationFrames()
          const rendererAny = gl as THREE.WebGLRenderer & {
            compileAsync?: (s: THREE.Object3D, c: THREE.Camera) => Promise<unknown>
          }
          if (typeof rendererAny.compileAsync === 'function') {
            await Promise.race([
              rendererAny.compileAsync(scene, camera).catch(() => {}),
              new Promise((resolve) => window.setTimeout(resolve, Math.max(200, timeoutMs - 150))),
            ])
          }
        },
        onShotReady: (_targetShot, idx) => {
          cb.onShotIndexChange(idx)
        },
        onSequenceComplete: () => {
          engine.clear()
          cb.onSequenceComplete()
        },
      })
    } else if (initialShot) {
      // Ruangan sudah aktif dari transisi pintu: pastikan kamera terpasang & veil hitam dibuka
      const cb = callbacksRef.current
      let cancelled = false
      engine.resetForShot(initialShot, camera as THREE.PerspectiveCamera)
      void (async () => {
        await awaitTwoAnimationFrames()
        if (cancelled) return
        cb.onVeilChange('fading-in')
        revealTimer = window.setTimeout(() => {
          if (!cancelled) cb.onVeilChange('hidden')
        }, DEFAULT_TRANSITION_TIMING.fadeInMs)
      })()
      return () => {
        cancelled = true
        if (revealTimer) window.clearTimeout(revealTimer)
        interruptSafely()
      }
    }

    return () => {
      if (revealTimer) window.clearTimeout(revealTimer)
      interruptSafely()
    }
  }, [active, baseFov, camera, engine, gl, interruptSafely, machine, scene, scheduler])

  // Snap camera immediately whenever the active shot changes (never interpolate between shots)
  useEffect(() => {
    if (!active || !shot) return
    scheduler.syncExternalIndex(shotIndex)
    elapsedRef.current = 0
    completedShotIdRef.current = null
    engine.resetForShot(shot, camera as THREE.PerspectiveCamera)
  }, [active, shot, shotIndex, camera, engine, scheduler])

  useFrame((_, delta) => {
    if (!active || !shot) return
    if (machine.isBusy()) return
    if (completedShotIdRef.current === shot.id) return

    const dt = Math.min(delta, 0.05)
    elapsedRef.current += dt

    const progress = engine.step(
      camera as THREE.PerspectiveCamera,
      shot,
      elapsedRef.current,
      dt,
      reducedMotionRef.current,
      roomDims,
      obstacles,
    )

    onProgress?.(progress)

    if (progress >= 1) {
      const advance = scheduler.tryAdvanceFrom(shot.id)
      if (!advance.accepted) return

      completedShotIdRef.current = shot.id
      const { nextIndex, nextShot } = advance

      // Seamless handoff to avatar camera when final shot ends with 'cut' (no black fade)
      if (!nextShot && shot.transitionOut !== 'fade-to-black') {
        engine.clear()
        callbacksRef.current.onSequenceComplete()
        return
      }

      // Same-room direct cut (no fade needed unless shot explicitly fades out or room changes)
      const needsFade =
        shot.transitionOut === 'fade-to-black' ||
        !nextShot ||
        nextShot.roomId !== shot.roomId

      if (!needsFade && nextShot) {
        onShotIndexChange(nextIndex)
        return
      }

      void machine.transitionToShot(shot, nextShot, nextIndex, {
        onStateChange: onTransitionStateChange,
        onVeilChange,
        onSwitchRoom: (roomId) => {
          onSwitchRoom(roomId)
          sceneResidencyManager.activateScene(roomId)
        },
        onRelocateCamera: (targetShot) => {
          engine.resetForShot(targetShot, camera as THREE.PerspectiveCamera)
        },
        onValidateCamera: (targetShot) =>
          validateCameraState(camera as THREE.PerspectiveCamera, targetShot),
        onAwaitSceneReady: async (_roomId, timeoutMs) => {
          await awaitTwoAnimationFrames()
          const rendererAny = gl as THREE.WebGLRenderer & {
            compileAsync?: (s: THREE.Object3D, c: THREE.Camera) => Promise<unknown>
          }
          if (typeof rendererAny.compileAsync === 'function') {
            await Promise.race([
              rendererAny.compileAsync(scene, camera).catch(() => {}),
              new Promise((resolve) => window.setTimeout(resolve, Math.max(200, timeoutMs - 150))),
            ])
          }
        },
        onShotReady: (_targetShot, idx) => {
          onShotIndexChange(idx)
        },
        onSequenceComplete: () => {
          engine.clear()
          onSequenceComplete()
        },
      })
    }
  })

  return null
}
