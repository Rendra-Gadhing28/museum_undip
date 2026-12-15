/**
 * RoomEntryCinematicController — Immediate First-Visit Per-Room Trigger
 *
 * Manages the per-session room-entry lifecycle:
 *   NOT_VISITED -> RESERVED -> WAITING_FOR_READY -> PLAYING -> COMPLETED
 *
 * Responsibilities:
 * - Listens to activeRoomId (triggered by PortalDoor -> handleEnterRoom)
 * - Enforces in-memory first-visit-only policy per session
 * - Claims RESERVED synchronously to ignore duplicate entry events
 * - Waits for per-room readiness AND any pending door-entry animation
 *   (`roomDoorTransitionPending`) before starting CinematicDirector
 * - Reverts status to NOT_VISITED on interruption/error/unmount so the
 *   visitor can retry on next entry
 */

import { useEffect, useRef } from 'react'
import { useZone1Store } from '../Zone1/useZone1Store'
import type { Zone1RoomId } from '../Zone1/subRooms'

export function RoomEntryCinematicController() {
  const activeRoomId = useZone1Store((s) => s.activeRoomId)
  const introPhase = useZone1Store((s) => s.introPhase)
  const roomCinematicActive = useZone1Store((s) => s.roomCinematicActive)
  const roomCinematicTargetRoom = useZone1Store((s) => s.roomCinematicTargetRoom)
  const roomCinematicStatus = useZone1Store((s) => s.roomCinematicStatus)
  const readyRooms = useZone1Store((s) => s.readyRooms)
  const roomDoorTransitionPending = useZone1Store((s) => s.roomDoorTransitionPending)

  const setRoomCinematicStatus = useZone1Store((s) => s.setRoomCinematicStatus)
  const setRoomCinematicTargetRoom = useZone1Store((s) => s.setRoomCinematicTargetRoom)
  const setRoomCinematicShotIndex = useZone1Store((s) => s.setRoomCinematicShotIndex)
  const setRoomCinematicActive = useZone1Store((s) => s.setRoomCinematicActive)
  const setRoomCinematicVeil = useZone1Store((s) => s.setRoomCinematicVeil)
  const setRoomCinematicTransitionState = useZone1Store(
    (s) => s.setRoomCinematicTransitionState,
  )

  const claimedRoomRef = useRef<Zone1RoomId | null>(null)

  // 1. Immediate First-Visit Claim & Readiness Wait
  useEffect(() => {
    // Do not interfere with main Atrium intro
    if (introPhase !== 'done') return

    // If visitor exited the room before playback completed, revert any non-completed claim
    if (!activeRoomId) {
      const prevClaimed = claimedRoomRef.current
      if (prevClaimed && roomCinematicStatus[prevClaimed] !== 'COMPLETED') {
        setRoomCinematicStatus(prevClaimed, 'NOT_VISITED')
      }
      claimedRoomRef.current = null
      if (roomCinematicActive) {
        setRoomCinematicActive(false)
        setRoomCinematicTargetRoom(null)
        setRoomCinematicShotIndex(0)
        setRoomCinematicVeil('hidden')
        setRoomCinematicTransitionState('IDLE')
      }
      return
    }

    // If room switched unexpectedly while another room was claimed/playing, revert the old one
    if (claimedRoomRef.current && claimedRoomRef.current !== activeRoomId) {
      const oldRoom = claimedRoomRef.current
      if (roomCinematicStatus[oldRoom] !== 'COMPLETED') {
        setRoomCinematicStatus(oldRoom, 'NOT_VISITED')
      }
      claimedRoomRef.current = null
      if (roomCinematicActive) {
        setRoomCinematicActive(false)
        setRoomCinematicTargetRoom(null)
        setRoomCinematicShotIndex(0)
        setRoomCinematicVeil('hidden')
        setRoomCinematicTransitionState('IDLE')
      }
    }

    const status = roomCinematicStatus[activeRoomId]

    // Ignore already completed or already playing
    if (status === 'COMPLETED' || status === 'PLAYING') {
      return
    }

    // Synchronous claim on first visit
    if (status === 'NOT_VISITED') {
      claimedRoomRef.current = activeRoomId
      setRoomCinematicStatus(activeRoomId, 'RESERVED')
      return
    }

    // Check readiness: room scene ready + door-entry animation finished
    const isSceneReady = Boolean(readyRooms[activeRoomId])
    const isDoorReady = !roomDoorTransitionPending

    if (!isSceneReady || !isDoorReady) {
      if (status !== 'WAITING_FOR_READY') {
        setRoomCinematicStatus(activeRoomId, 'WAITING_FOR_READY')
      }
      return
    }

    // Scene & door ready -> start single-room cinematic immediately via CinematicDirector
    if (status === 'RESERVED' || status === 'WAITING_FOR_READY') {
      claimedRoomRef.current = activeRoomId
      setRoomCinematicStatus(activeRoomId, 'PLAYING')
      setRoomCinematicTargetRoom(activeRoomId)
      setRoomCinematicShotIndex(0)
      setRoomCinematicActive(true)
    }
  }, [
    activeRoomId,
    introPhase,
    readyRooms,
    roomCinematicActive,
    roomCinematicStatus,
    roomDoorTransitionPending,
    setRoomCinematicActive,
    setRoomCinematicShotIndex,
    setRoomCinematicStatus,
    setRoomCinematicTargetRoom,
    setRoomCinematicTransitionState,
    setRoomCinematicVeil,
  ])

  // 2. Cleanup on unmount (prevents orphaned camera lock or stuck state)
  useEffect(() => {
    return () => {
      const state = useZone1Store.getState()
      const target = state.roomCinematicTargetRoom ?? claimedRoomRef.current
      if (target && state.roomCinematicStatus[target] !== 'COMPLETED') {
        state.setRoomCinematicStatus(target, 'NOT_VISITED')
      }
      if (state.roomCinematicActive) {
        state.setRoomCinematicActive(false)
        state.setRoomCinematicTargetRoom(null)
        state.setRoomCinematicShotIndex(0)
        state.setRoomCinematicVeil('hidden')
        state.setRoomCinematicTransitionState('IDLE')
      }
    }
  }, [])

  // Clear local claim ref once completed
  useEffect(() => {
    if (
      roomCinematicTargetRoom &&
      roomCinematicStatus[roomCinematicTargetRoom] === 'COMPLETED' &&
      claimedRoomRef.current === roomCinematicTargetRoom
    ) {
      claimedRoomRef.current = null
    }
  }, [roomCinematicStatus, roomCinematicTargetRoom])

  return null
}
