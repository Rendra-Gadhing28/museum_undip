/**
 * CameraMotionEngine — Balanced Cinematic Motion Evaluator
 *
 * Supports:
 * 1. LOCKED-OFF (static-hero)
 * 2. SLOW PAN (horizontal rotation around camera position or target)
 * 3. CONTROLLED TILT (vertical rotation preserving architectural verticals)
 * 4. DOLLY IN / OUT & LATERAL TRACK (smooth translation)
 * 5. SUBTLE ORBIT (true arc around target without chord flattening)
 *
 * Uses quintic ease-in-out + critically damped spring smoothing (zero overshoot,
 * frame-rate independent across 30/60/120+ FPS, zero per-frame allocations).
 */

import * as THREE from 'three'
import type { SubRoomDimensions, SubRoomObstacle } from '../Zone1/subRooms'
import type { RoomCinematicShot } from './roomShots'
import {
  applyArchitecturalLookAt,
  clampCameraToRoomBounds,
} from './virtualLens'

/** Quintic smootherstep: zero 1st & 2nd derivatives at t=0 and t=1 (no sudden start/stop) */
export function quinticEaseInOut(t: number): number {
  const c = THREE.MathUtils.clamp(t, 0, 1)
  return c * c * c * (c * (c * 6 - 15) + 10)
}

/**
 * Critically damped spring step for a scalar value (zero overshoot).
 * Based on Game Programming Gems 4 / Unity SmoothDamp formulation.
 */
function dampScalar(
  current: number,
  target: number,
  velocity: number,
  smoothTime: number,
  dt: number,
): [number, number] {
  const omega = 2 / Math.max(0.001, smoothTime)
  const x = omega * dt
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  const change = current - target
  const temp = (velocity + omega * change) * dt
  const nextVel = (velocity - omega * temp) * exp
  const nextVal = target + (change + temp) * exp
  return [nextVal, nextVel]
}

export class CameraMotionEngine {
  private readonly desiredPos = new THREE.Vector3()
  private readonly desiredLook = new THREE.Vector3()
  private readonly currentPos = new THREE.Vector3()
  private readonly currentLook = new THREE.Vector3()
  private readonly posVel = new THREE.Vector3()
  private readonly lookVel = new THREE.Vector3()

  private readonly startVec = new THREE.Vector3()
  private readonly endVec = new THREE.Vector3()
  private readonly centerVec = new THREE.Vector3()

  private initializedShotId: string | null = null

  /**
   * Resets internal damper state so the next shot begins cleanly at its exact start pose
   * without linear interpolation from a previous room/shot.
   */
  public resetForShot(shot: RoomCinematicShot, camera: THREE.PerspectiveCamera): void {
    this.initializedShotId = shot.id
    this.currentPos.set(...shot.startPosition)
    this.currentLook.set(...shot.startLookAt)
    this.desiredPos.copy(this.currentPos)
    this.desiredLook.copy(this.currentLook)
    this.posVel.set(0, 0, 0)
    this.lookVel.set(0, 0, 0)

    if (Math.abs(camera.fov - shot.fov) > 0.02) {
      camera.fov = shot.fov
      camera.updateProjectionMatrix()
    }
    applyArchitecturalLookAt(camera, this.currentPos, this.currentLook, shot.lens, true)
  }

  public clear(): void {
    this.initializedShotId = null
    this.posVel.set(0, 0, 0)
    this.lookVel.set(0, 0, 0)
  }

  /**
   * Evaluates one delta-time step for the active shot and updates `camera` in-place.
   * Returns normalized shot progress [0..1].
   */
  public step(
    camera: THREE.PerspectiveCamera,
    shot: RoomCinematicShot,
    elapsedSec: number,
    deltaSec: number,
    reducedMotion: boolean,
    dims?: SubRoomDimensions | null,
    obstacles: readonly SubRoomObstacle[] = [],
  ): number {
    if (this.initializedShotId !== shot.id) {
      this.resetForShot(shot, camera)
    }

    const dt = Math.min(Math.max(deltaSec, 0.0001), 0.05)
    const moveDur = Math.max(0.01, shot.movementDurationSec)
    const shotDur = Math.max(moveDur, shot.shotDurationSec)
    const moveProgress = THREE.MathUtils.clamp(elapsedSec / moveDur, 0, 1)
    const shotProgress = THREE.MathUtils.clamp(elapsedSec / shotDur, 0, 1)

    const easingMode = shot.easing ?? 'quintic-in-out'
    const speedMult = shot.movementSpeed ?? 1.0

    if (reducedMotion || shot.movement === 'static-hero' || easingMode === 'static-hold') {
      this.desiredPos.set(...shot.startPosition)
      this.desiredLook.set(...shot.startLookAt)
    } else {
      const u =
        easingMode === 'critically-damped'
          ? moveProgress
          : quinticEaseInOut(moveProgress)
      this.evaluateDesiredPose(shot, u)
    }

    if (dims) {
      clampCameraToRoomBounds(this.desiredPos, dims, obstacles)
    }

    // Critically damped smoothing eliminates micro-jitter with zero overshoot.
    const baseSmooth = easingMode === 'critically-damped' ? 0.22 : 0.14
    const smoothTime = baseSmooth / Math.max(0.5, speedMult)
    const [px, vx] = dampScalar(this.currentPos.x, this.desiredPos.x, this.posVel.x, smoothTime, dt)
    const [py, vy] = dampScalar(this.currentPos.y, this.desiredPos.y, this.posVel.y, smoothTime, dt)
    const [pz, vz] = dampScalar(this.currentPos.z, this.desiredPos.z, this.posVel.z, smoothTime, dt)
    this.currentPos.set(px, py, pz)
    this.posVel.set(vx, vy, vz)

    if (dims) {
      clampCameraToRoomBounds(this.currentPos, dims, obstacles, 0.45, 0.55)
    }

    const [lx, lvx] = dampScalar(this.currentLook.x, this.desiredLook.x, this.lookVel.x, smoothTime, dt)
    const [ly, lvy] = dampScalar(this.currentLook.y, this.desiredLook.y, this.lookVel.y, smoothTime, dt)
    const [lz, lvz] = dampScalar(this.currentLook.z, this.desiredLook.z, this.lookVel.z, smoothTime, dt)
    this.currentLook.set(lx, ly, lz)
    this.lookVel.set(lvx, lvy, lvz)

    if (Math.abs(camera.fov - shot.fov) > 0.02) {
      camera.fov = shot.fov
      camera.updateProjectionMatrix()
    }

    applyArchitecturalLookAt(camera, this.currentPos, this.currentLook, shot.lens, true)
    return shotProgress
  }

  private evaluateDesiredPose(shot: RoomCinematicShot, u: number): void {
    if (shot.movement === 'subtle-orbit') {
      // Cylindrical arc around startLookAt -> endLookAt
      this.centerVec.set(...shot.startLookAt)
      this.startVec.set(...shot.startPosition).sub(this.centerVec)
      this.endVec.set(...shot.endPosition).sub(this.centerVec)

      const r0 = Math.hypot(this.startVec.x, this.startVec.z)
      const r1 = Math.hypot(this.endVec.x, this.endVec.z)
      const a0 = Math.atan2(this.startVec.x, this.startVec.z)
      const a1 = Math.atan2(this.endVec.x, this.endVec.z)

      let diff = a1 - a0
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2

      const r = THREE.MathUtils.lerp(r0, r1, u)
      const a = a0 + diff * u
      const y = THREE.MathUtils.lerp(shot.startPosition[1], shot.endPosition[1], u)

      this.desiredLook.set(
        THREE.MathUtils.lerp(shot.startLookAt[0], shot.endLookAt[0], u),
        THREE.MathUtils.lerp(shot.startLookAt[1], shot.endLookAt[1], u),
        THREE.MathUtils.lerp(shot.startLookAt[2], shot.endLookAt[2], u),
      )
      this.desiredPos.set(
        this.desiredLook.x + Math.sin(a) * r,
        y,
        this.desiredLook.z + Math.cos(a) * r,
      )
      return
    }

    // Dolly in/out, lateral track, slow pan, controlled tilt
    this.desiredPos.set(
      THREE.MathUtils.lerp(shot.startPosition[0], shot.endPosition[0], u),
      THREE.MathUtils.lerp(shot.startPosition[1], shot.endPosition[1], u),
      THREE.MathUtils.lerp(shot.startPosition[2], shot.endPosition[2], u),
    )
    this.desiredLook.set(
      THREE.MathUtils.lerp(shot.startLookAt[0], shot.endLookAt[0], u),
      THREE.MathUtils.lerp(shot.startLookAt[1], shot.endLookAt[1], u),
      THREE.MathUtils.lerp(shot.startLookAt[2], shot.endLookAt[2], u),
    )
  }
}
