import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGraphicsQuality, type GraphicsQualityMode } from '../graphics'
import { progressiveLoader, sceneResidencyManager } from '../runtime'
import { recordRoomTransition } from '../runtime/sentryMonitor'
import { ZONE1_PORTAL_DOORS, type Zone1RoomId } from './subRooms'
import { getRoomResidencyFlags } from './roomResidencyFlags'

export type RoomResidencyPhase =
  | 'PROXY'
  | 'PRELOADING'
  | 'MOUNTED_PREVIEW'
  | 'ACTIVE'
  | 'COOLDOWN'

interface TierThresholds {
  preloadRadius: number
  preloadCancelRadius: number
  mountRadius: number
  unmountRadius: number
  maxPreviewMounted: number
  graceMs: number
}

const TIER_THRESHOLDS: Record<GraphicsQualityMode, TierThresholds> = {
  low: {
    preloadRadius: 0,
    preloadCancelRadius: 0,
    mountRadius: 0,
    unmountRadius: 0,
    maxPreviewMounted: 0,
    graceMs: 5_000,
  },
  medium: {
    preloadRadius: 22,
    preloadCancelRadius: 25,
    mountRadius: 12,
    unmountRadius: 15,
    maxPreviewMounted: 1,
    graceMs: 25_000,
  },
  high: {
    preloadRadius: 28,
    preloadCancelRadius: 31,
    mountRadius: 16,
    unmountRadius: 19,
    maxPreviewMounted: 2,
    graceMs: 60_000,
  },
}

const INITIAL_PHASES: Record<Zone1RoomId, RoomResidencyPhase> = {
  'yayasan-pendiri': 'PROXY',
  'penegerian-soekarno': 'PROXY',
  'rektorat-pimpinan': 'PROXY',
  'pembangunan-kampus': 'PROXY',
  'muladi-dome': 'PROXY',
}

export function useZone1RoomResidency({
  activeRoomId,
  targetRoomId,
  isAtriumActive,
  isTourPlaying = false,
  readyRooms,
}: {
  activeRoomId: Zone1RoomId | null
  targetRoomId: Zone1RoomId | 'main-atrium' | null
  isAtriumActive: boolean
  isTourPlaying?: boolean
  readyRooms: Partial<Record<Zone1RoomId, boolean>>
}) {
  const { quality } = useGraphicsQuality()
  const flags = useMemo(() => getRoomResidencyFlags(), [])
  const [phases, setPhases] = useState<Record<Zone1RoomId, RoomResidencyPhase>>(INITIAL_PHASES)
  const phasesRef = useRef(phases)
  phasesRef.current = phases

  const cooldownStartRef = useRef<Partial<Record<Zone1RoomId, number>>>({})
  const mountStartRef = useRef<Partial<Record<Zone1RoomId, number>>>({})
  const mountedQueueThisFrameRef = useRef(false)

  // Sync ACTIVE / COOLDOWN transitions when entering/leaving a flagged room
  useEffect(() => {
    const now = performance.now()
    setPhases((prev) => {
      let changed = false
      const next = { ...prev }
      for (const portal of ZONE1_PORTAL_DOORS) {
        const id = portal.id
        if (!flags[id]) continue

        const isTarget = targetRoomId === id
        const isActive = activeRoomId === id

        if (isActive || isTarget) {
          if (next[id] !== 'ACTIVE') {
            next[id] = 'ACTIVE'
            delete cooldownStartRef.current[id]
            mountStartRef.current[id] = now
            changed = true
          }
        } else if (next[id] === 'ACTIVE') {
          next[id] = 'COOLDOWN'
          cooldownStartRef.current[id] = now
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [activeRoomId, targetRoomId, flags])

  // Record mount duration telemetry when a room becomes ready
  useEffect(() => {
    for (const portal of ZONE1_PORTAL_DOORS) {
      const id = portal.id
      if (!flags[id]) continue
      if (readyRooms[id] && mountStartRef.current[id]) {
        const mountMs = Math.round(performance.now() - mountStartRef.current[id]!)
        delete mountStartRef.current[id]
        const snap = sceneResidencyManager.getSnapshot()
        recordRoomTransition({
          roomId: id,
          mountMs,
          geometries: snap.rendererMemory?.geometries,
          textures: snap.rendererMemory?.textures,
        })
      }
    }
  }, [readyRooms, flags])

  useFrame(({ camera }) => {
    mountedQueueThisFrameRef.current = false
    const cfg = TIER_THRESHOLDS[quality]
    const now = performance.now()
    const prev = phasesRef.current
    let changed = false
    const next = { ...prev }

    let currentPreviewMountedCount = 0
    for (const portal of ZONE1_PORTAL_DOORS) {
      const id = portal.id
      if (flags[id] && next[id] === 'MOUNTED_PREVIEW') {
        currentPreviewMountedCount += 1
      }
    }

    for (const portal of ZONE1_PORTAL_DOORS) {
      const id = portal.id
      if (!flags[id]) continue
      const phase = next[id]
      if (phase === 'ACTIVE') continue

      if (phase === 'COOLDOWN') {
        const started = cooldownStartRef.current[id] ?? now
        if (now - started >= cfg.graceMs) {
          next[id] = 'PROXY'
          delete cooldownStartRef.current[id]
          changed = true
        }
        continue
      }

      if (!isAtriumActive || isTourPlaying || cfg.preloadRadius <= 0) {
        if (phase === 'PRELOADING') {
          progressiveLoader.cancelPrefetch(id)
          next[id] = 'PROXY'
          changed = true
        } else if (phase === 'MOUNTED_PREVIEW') {
          next[id] = 'COOLDOWN'
          cooldownStartRef.current[id] = now
          changed = true
        }
        continue
      }

      const dx = camera.position.x - portal.position[0]
      const dy = camera.position.y - portal.position[1]
      const dz = camera.position.z - portal.position[2]
      const distSq = dx * dx + dy * dy + dz * dz

      if (phase === 'PROXY') {
        if (distSq <= cfg.preloadRadius * cfg.preloadRadius) {
          next[id] = 'PRELOADING'
          void progressiveLoader.prefetchRoom(id)
          changed = true
        }
      } else if (phase === 'PRELOADING') {
        if (distSq > cfg.preloadCancelRadius * cfg.preloadCancelRadius) {
          progressiveLoader.cancelPrefetch(id)
          next[id] = 'PROXY'
          changed = true
        } else if (
          distSq <= cfg.mountRadius * cfg.mountRadius &&
          !mountedQueueThisFrameRef.current &&
          currentPreviewMountedCount < cfg.maxPreviewMounted
        ) {
          const prog = progressiveLoader.getProgress(id)
          if (prog.essentialReady) {
            mountedQueueThisFrameRef.current = true
            currentPreviewMountedCount += 1
            mountStartRef.current[id] = now
            next[id] = 'MOUNTED_PREVIEW'
            changed = true
          }
        }
      } else if (phase === 'MOUNTED_PREVIEW') {
        if (distSq > cfg.unmountRadius * cfg.unmountRadius) {
          next[id] = 'COOLDOWN'
          cooldownStartRef.current[id] = now
          changed = true
        }
      }
    }

    if (changed) {
      phasesRef.current = next
      setPhases(next)
    }
  })

  return {
    flags,
    phases,
    isFlagged: (id: Zone1RoomId) => flags[id],
    isMounted: (id: Zone1RoomId) => {
      const p = phases[id]
      return p === 'MOUNTED_PREVIEW' || p === 'ACTIVE' || p === 'COOLDOWN'
    },
    isVisible: (id: Zone1RoomId) => {
      const p = phases[id]
      return p === 'MOUNTED_PREVIEW' || p === 'ACTIVE'
    },
    shouldShowProxy: (id: Zone1RoomId) => {
      const p = phases[id]
      if (p === 'ACTIVE') return false
      if (p === 'MOUNTED_PREVIEW' && readyRooms[id]) return false
      return true
    },
  }
}
