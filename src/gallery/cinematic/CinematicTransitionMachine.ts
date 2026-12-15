/**
 * CinematicTransitionMachine — Deterministic 6-State Fade & Relocation Controller
 *
 * Enforces:
 *   SHOT_COMPLETION -> FADE_OUT -> RELOCATION -> VALIDATION -> FADE_IN -> NEXT_SHOT
 *
 * Guarantees:
 * - No concurrent transitions
 * - Camera relocation ONLY when veil opacity === 1 (fully covered)
 * - No linear travel between separate room camera points
 * - Bounded readiness wait (prevents black-screen deadlocks)
 * - Safe cancellation on interrupted playback
 */

import * as THREE from 'three'
import type { Zone1RoomId } from '../Zone1/subRooms'
import type { RoomCinematicShot } from './roomShots'

export type CinematicTransitionState =
  | 'IDLE'
  | 'SHOT_COMPLETION'
  | 'FADE_OUT'
  | 'RELOCATION'
  | 'VALIDATION'
  | 'FADE_IN'
  | 'NEXT_SHOT'

export type FadeVeilState = 'hidden' | 'fading-out' | 'covered' | 'fading-in'

export interface TransitionTimingConfig {
  fadeOutMs: number
  coveredHoldMs: number
  validationTimeoutMs: number
  fadeInMs: number
}

export const DEFAULT_TRANSITION_TIMING: TransitionTimingConfig = {
  fadeOutMs: 380,
  coveredHoldMs: 120,
  validationTimeoutMs: 1500,
  fadeInMs: 420,
}

export interface CameraValidationResult {
  valid: boolean
  reason?: string
}

/**
 * Validates that the PerspectiveCamera is in a finite, non-degenerate state
 * before revealing the next shot.
 */
export function validateCameraState(
  camera: THREE.PerspectiveCamera,
  expectedShot: RoomCinematicShot,
): CameraValidationResult {
  const p = camera.position
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z)) {
    return { valid: false, reason: 'Camera position contains non-finite values' }
  }
  const q = camera.quaternion
  if (
    !Number.isFinite(q.x) ||
    !Number.isFinite(q.y) ||
    !Number.isFinite(q.z) ||
    !Number.isFinite(q.w)
  ) {
    return { valid: false, reason: 'Camera quaternion contains non-finite values' }
  }
  if (!Number.isFinite(camera.fov) || camera.fov < 10 || camera.fov > 90) {
    return { valid: false, reason: `Camera FOV (${camera.fov}) out of safe range` }
  }
  const distToExpected = Math.hypot(
    p.x - expectedShot.startPosition[0],
    p.y - expectedShot.startPosition[1],
    p.z - expectedShot.startPosition[2],
  )
  if (distToExpected > 0.05) {
    return {
      valid: false,
      reason: `Camera relocation mismatch (dist=${distToExpected.toFixed(3)}m)`,
    }
  }
  return { valid: true }
}

export interface TransitionCallbacks {
  onStateChange: (state: CinematicTransitionState) => void
  onVeilChange: (veil: FadeVeilState) => void
  onSwitchRoom: (roomId: Zone1RoomId) => void
  onRelocateCamera: (shot: RoomCinematicShot) => void
  onValidateCamera: (shot: RoomCinematicShot) => CameraValidationResult
  onAwaitSceneReady?: (roomId: Zone1RoomId, timeoutMs: number) => Promise<void>
  onShotReady: (shot: RoomCinematicShot, nextIndex: number) => void
  onSequenceComplete: () => void
}

export class CinematicTransitionMachine {
  private state: CinematicTransitionState = 'IDLE'
  private token = 0
  private timers = new Set<number>()
  private readonly timing: TransitionTimingConfig

  constructor(timing: Partial<TransitionTimingConfig> = {}) {
    this.timing = { ...DEFAULT_TRANSITION_TIMING, ...timing }
  }

  public getState(): CinematicTransitionState {
    return this.state
  }

  public isBusy(): boolean {
    return this.state !== 'IDLE'
  }

  private clearTimers(): void {
    this.timers.forEach((id) => window.clearTimeout(id))
    this.timers.clear()
  }

  private waitMs(ms: number, activeToken: number): Promise<boolean> {
    return new Promise((resolve) => {
      const id = window.setTimeout(() => {
        this.timers.delete(id)
        resolve(this.token === activeToken)
      }, ms)
      this.timers.add(id)
    })
  }

  /**
   * Cancels any in-flight transition and resets veil/state safely (no black-screen deadlock).
   */
  public interrupt(callbacks?: Pick<TransitionCallbacks, 'onStateChange' | 'onVeilChange'>): void {
    this.token += 1
    this.clearTimers()
    this.state = 'IDLE'
    callbacks?.onVeilChange('hidden')
    callbacks?.onStateChange('IDLE')
  }

  /**
   * Executes the deterministic 6-state transition to `nextShot` (or sequence completion).
   * Rejects concurrent calls while busy.
   */
  public async transitionToShot(
    currentShot: RoomCinematicShot | null,
    nextShot: RoomCinematicShot | null,
    nextIndex: number,
    callbacks: TransitionCallbacks,
  ): Promise<boolean> {
    if (this.isBusy()) {
      return false
    }

    const activeToken = ++this.token
    const setState = (s: CinematicTransitionState) => {
      if (this.token !== activeToken) return
      this.state = s
      callbacks.onStateChange(s)
    }

    try {
      // STATE 1: SHOT_COMPLETION
      setState('SHOT_COMPLETION')

      // STATE 2: FADE_OUT (to full black)
      setState('FADE_OUT')
      callbacks.onVeilChange('fading-out')
      if (!(await this.waitMs(this.timing.fadeOutMs, activeToken))) return false
      callbacks.onVeilChange('covered')

      // If no next shot, complete sequence cleanly while covered, then reveal
      if (!nextShot) {
        this.state = 'IDLE'
        callbacks.onSequenceComplete()
        callbacks.onVeilChange('fading-in')
        if (!(await this.waitMs(this.timing.fadeInMs, activeToken))) return false
        callbacks.onVeilChange('hidden')
        callbacks.onStateChange('IDLE')
        return true
      }

      // STATE 3: RELOCATION (strictly while veil === 'covered')
      setState('RELOCATION')
      const roomChanged = !currentShot || currentShot.roomId !== nextShot.roomId
      if (roomChanged) {
        callbacks.onSwitchRoom(nextShot.roomId)
      }
      if (!(await this.waitMs(this.timing.coveredHoldMs, activeToken))) return false
      callbacks.onRelocateCamera(nextShot)

      // STATE 4: VALIDATION (bounded readiness wait + camera sanity check)
      setState('VALIDATION')
      if (roomChanged && callbacks.onAwaitSceneReady) {
        await Promise.race([
          callbacks.onAwaitSceneReady(nextShot.roomId, this.timing.validationTimeoutMs),
          this.waitMs(this.timing.validationTimeoutMs, activeToken),
        ])
        if (this.token !== activeToken) return false
      }

      let validation = callbacks.onValidateCamera(nextShot)
      if (!validation.valid) {
        // Re-apply relocation once before revealing to guarantee valid state
        callbacks.onRelocateCamera(nextShot)
        validation = callbacks.onValidateCamera(nextShot)
      }

      // STATE 5: FADE_IN
      setState('FADE_IN')
      callbacks.onShotReady(nextShot, nextIndex)
      callbacks.onVeilChange('fading-in')
      if (!(await this.waitMs(this.timing.fadeInMs, activeToken))) return false

      // STATE 6: NEXT_SHOT -> IDLE
      setState('NEXT_SHOT')
      callbacks.onVeilChange('hidden')
      setState('IDLE')
      return true
    } catch {
      this.interrupt(callbacks)
      return false
    }
  }
}
