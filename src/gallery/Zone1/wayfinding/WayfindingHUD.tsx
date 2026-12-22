import { useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import type { Zone1PortalDoor } from '../subRooms'
import {
  ZONE1_WAYFINDING_SEQUENCE,
  getCurrentTargetRoomId,
  useWayfindingStore,
} from './useWayfindingStore'

/**
 * WayfindingHUD — Petunjuk Spasial Minimalis Zona 1
 * Menampilkan urutan ruangan aktif dengan teks ringkas dan transisi fade GSAP.
 * Tidak mengunci kamera atau pergerakan pengunjung.
 */
export function WayfindingHUD({
  portals,
  visible,
}: {
  portals: Zone1PortalDoor[]
  visible: boolean
}) {
  const pillRef = useRef<HTMLDivElement>(null)
  const tutorialStarted = useWayfindingStore((s) => s.tutorialStarted)
  const visitedRooms = useWayfindingStore((s) => s.visitedRooms)
  const justCompletedAll = useWayfindingStore((s) => s.justCompletedAll)
  const dismissCompletion = useWayfindingStore((s) => s.dismissCompletion)

  const targetRoomId = useMemo(
    () => (tutorialStarted ? getCurrentTargetRoomId(visitedRooms) : null),
    [tutorialStarted, visitedRooms],
  )

  const targetPortal = useMemo(
    () => (targetRoomId ? portals.find((p) => p.id === targetRoomId) ?? null : null),
    [portals, targetRoomId],
  )

  const stepIndex = targetRoomId
    ? ZONE1_WAYFINDING_SEQUENCE.indexOf(targetRoomId) + 1
    : ZONE1_WAYFINDING_SEQUENCE.length

  const shouldRender = visible && tutorialStarted && (Boolean(targetPortal) || justCompletedAll)

  useEffect(() => {
    if (!shouldRender || !pillRef.current) return
    const el = pillRef.current
    gsap.killTweensOf(el)
    gsap.fromTo(
      el,
      { opacity: 0, y: -8 },
      { opacity: 1, y: 0, duration: 0.75, ease: 'power2.out' },
    )

    if (justCompletedAll) {
      const timer = window.setTimeout(() => {
        if (!pillRef.current) {
          dismissCompletion()
          return
        }
        gsap.to(pillRef.current, {
          opacity: 0,
          y: -6,
          duration: 0.65,
          ease: 'power2.in',
          onComplete: dismissCompletion,
        })
      }, 2800)
      return () => window.clearTimeout(timer)
    }
  }, [shouldRender, targetRoomId, justCompletedAll, dismissCompletion])

  if (!shouldRender) return null

  return (
    <div
      ref={pillRef}
      className="gr-wayfinding-hud"
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        top: 'max(18px, env(safe-area-inset-top))',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 88,
        pointerEvents: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '9px',
        padding: '7px 16px',
        borderRadius: '999px',
        background: 'rgba(11, 20, 36, 0.76)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        border: '1px solid rgba(247, 231, 206, 0.34)',
        color: '#F7E7CE',
        fontSize: '0.82rem',
        fontWeight: 500,
        letterSpacing: '0.015em',
        boxShadow: '0 6px 20px rgba(0, 0, 0, 0.28)',
        whiteSpace: 'nowrap',
        maxWidth: 'calc(100vw - 140px)',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: '7px',
          height: '7px',
          borderRadius: '50%',
          background: '#F7E7CE',
          boxShadow: '0 0 8px rgba(247, 231, 206, 0.7)',
          flex: 'none',
        }}
      />
      {justCompletedAll ? (
        <span>5/5 • Seluruh ruangan telah dijelajahi</span>
      ) : (
        <span>
          {stepIndex}/5 • Ikuti cahaya menuju {targetPortal?.title}
        </span>
      )}
    </div>
  )
}
