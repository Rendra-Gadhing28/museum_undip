import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ZONE1_PORTAL_DOORS } from '../Zone1/subRooms'
import { progressiveLoader } from './ProgressiveLoader'

const PREFETCH_TRIGGER_DISTANCE = 8.5
const PREFETCH_CANCEL_DISTANCE = 12.5
const CHECK_INTERVAL_SEC = 0.15

interface PredictivePrefetcherProps {
  avatarPosRef: { current: [number, number, number] }
  active: boolean
  hoveredId: string | null
}

/**
 * PredictivePrefetcher
 * Monitors visitor proximity & portal hover in Main Atrium and triggers
 * tiered prefetching for Room 01 ('yayasan-pendiri') only when likely to be entered.
 * Safely cancels queued prefetch work if the visitor moves away before activation.
 */
export function PredictivePrefetcher({
  avatarPosRef,
  active,
  hoveredId,
}: PredictivePrefetcherProps) {
  const timerRef = useRef(0)
  const isNearRef = useRef(false)

  const room01Portal = ZONE1_PORTAL_DOORS[0]

  // Immediate prefetch if visitor hovers over Room 01 portal door
  useEffect(() => {
    if (!active) return
    if (hoveredId === 'portal-yayasan-pendiri') {
      isNearRef.current = true
      void progressiveLoader.prefetchRoom('yayasan-pendiri')
    }
  }, [active, hoveredId])

  useFrame((_, delta) => {
    if (!active || !room01Portal) return
    timerRef.current += delta
    if (timerRef.current < CHECK_INTERVAL_SEC) return
    timerRef.current = 0

    const [ax, , az] = avatarPosRef.current
    const [px, , pz] = room01Portal.position
    const dx = ax - px
    const dz = az - pz
    const dist = Math.hypot(dx, dz)

    if (!isNearRef.current && dist <= PREFETCH_TRIGGER_DISTANCE) {
      isNearRef.current = true
      void progressiveLoader.prefetchRoom('yayasan-pendiri')
    } else if (
      isNearRef.current &&
      dist >= PREFETCH_CANCEL_DISTANCE &&
      hoveredId !== 'portal-yayasan-pendiri'
    ) {
      isNearRef.current = false
      progressiveLoader.cancelPrefetch('yayasan-pendiri')
    }
  })

  return null
}
