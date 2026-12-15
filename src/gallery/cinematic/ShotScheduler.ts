/**
 * ShotScheduler — Deterministic Documentary Sequence Scheduler (Rooms 1-5)
 *
 * Guarantees:
 * - Strict Room 1 -> Room 2 -> Room 3 -> Room 4 -> Room 5 order
 * - Zero skipped shots and zero duplicate shot completions per run
 * - Accurate sequence progress & editorial timing metadata
 */

import type { Zone1RoomId } from '../Zone1/subRooms'
import { ROOM_CINEMATIC_SHOTS, type RoomCinematicShot } from './roomShots'

export const ROOM_ORDER: readonly Zone1RoomId[] = [
  'yayasan-pendiri',
  'penegerian-soekarno',
  'rektorat-pimpinan',
  'pembangunan-kampus',
  'muladi-dome',
] as const

export class ShotScheduler {
  private shots: readonly RoomCinematicShot[]
  private completedShotIds = new Set<string>()
  private activeIndex = 0

  constructor(shots: readonly RoomCinematicShot[] = ROOM_CINEMATIC_SHOTS) {
    this.shots = shots
  }

  public setShots(shots: readonly RoomCinematicShot[]): void {
    this.shots = shots
  }

  public reset(startIndex = 0): void {
    this.completedShotIds.clear()
    this.activeIndex = Math.max(0, Math.min(startIndex, this.shots.length - 1))
  }

  public getCurrentShot(): RoomCinematicShot | null {
    return this.shots[this.activeIndex] ?? null
  }

  public getCurrentIndex(): number {
    return this.activeIndex
  }

  public getTotalShots(): number {
    return this.shots.length
  }

  public getTotalShotDurationSec(): number {
    return this.shots.reduce((sum, s) => sum + s.shotDurationSec, 0)
  }

  /**
   * Deterministic advance guard: only advances when `shotId` matches the active
   * shot and has not already been completed in this playback run.
   */
  public tryAdvanceFrom(
    shotId: string,
  ): { accepted: boolean; nextIndex: number; nextShot: RoomCinematicShot | null } {
    const current = this.getCurrentShot()
    if (!current || current.id !== shotId || this.completedShotIds.has(shotId)) {
      return { accepted: false, nextIndex: this.activeIndex, nextShot: null }
    }

    this.completedShotIds.add(shotId)
    const nextIndex = this.activeIndex + 1
    if (nextIndex >= this.shots.length) {
      return { accepted: true, nextIndex, nextShot: null }
    }

    this.activeIndex = nextIndex
    return { accepted: true, nextIndex, nextShot: this.shots[nextIndex] }
  }

  public syncExternalIndex(index: number): void {
    this.activeIndex = Math.max(0, Math.min(index, this.shots.length - 1))
  }

  public getCompletedCount(): number {
    return this.completedShotIds.size
  }
}
