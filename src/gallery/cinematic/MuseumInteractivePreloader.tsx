import React, { useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { museumAudio } from '../audio'
import './heritagePreloader.css'

interface MuseumInteractivePreloaderProps {
  isReady?: boolean
  onLoaded?: () => void
  minimumDisplayTime?: number
}

function getStatusStepText(pct: number): string {
  if (pct < 35) return 'Menyiapkan Suasana Galeri Warisan...'
  if (pct < 70) return 'Mengalirkan Model Artefak & Tekstur Sejarah...'
  if (pct < 99) return 'Menata Tata Cahaya & Akustik Museum...'
  return 'Ruang Pameran Virtual Siap Dikunjungi!'
}

export function MuseumInteractivePreloader({
  isReady = false,
  onLoaded,
  minimumDisplayTime = 600,
}: MuseumInteractivePreloaderProps) {
  const { active, progress, item, loaded, total, errors } = useProgress()
  const isFullyLoaded = isReady && !active

  const [isDismissed, setIsDismissed] = useState(false)
  const [canEnter, setCanEnter] = useState(false)
  const [stallReason, setStallReason] = useState<string | null>(null)

  // Refs untuk mutasi langsung DOM/GPU compositor tanpa React re-render 20-60x/detik
  const glowRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const percentTextRef = useRef<HTMLSpanElement>(null)
  const statusStepRef = useRef<HTMLDivElement>(null)

  const stateRef = useRef({
    smoothProgress: 18,
    lastRoundedPct: 18,
    lastStatusText: getStatusStepText(18),
    isFullyLoaded,
    active,
    progress,
    readyTriggered: false,
    targetCursorX: 0,
    targetCursorY: 0,
    curCursorX: 0,
    curCursorY: 0,
  })

  useEffect(() => {
    stateRef.current.isFullyLoaded = isFullyLoaded
    stateRef.current.active = active
    stateRef.current.progress = progress

    if (typeof window !== 'undefined') {
      ;(window as unknown as Record<string, unknown>).__PRELOADER_DIAG__ = {
        isReady,
        active,
        progress: Math.round(progress),
        loaded,
        total,
        item,
        errorsCount: errors.length,
        isFullyLoaded,
      }
    }
  }, [isFullyLoaded, isReady, active, progress, loaded, total, item, errors.length])

  useEffect(() => {
    if (isFullyLoaded) {
      setStallReason(null)
      return
    }
    const timer = window.setTimeout(() => {
      const shortItem = item ? item.split('/').pop() : ''
      const reason = active
        ? `Memuat aset (${loaded}/${total})${shortItem ? `: ${shortItem}` : '...'}`
        : !isReady
          ? 'Menunggu inisialisasi 3D Canvas / WebGL...'
          : 'Menyelesaikan pemuatan...'
      console.warn('[MuseumInteractivePreloader] Stall >10s:', {
        isReady,
        active,
        progress,
        loaded,
        total,
        item,
        errors,
      })
      setStallReason(reason)
    }, 10_000)
    return () => window.clearTimeout(timer)
  }, [isFullyLoaded, isReady, active, progress, loaded, total, item, errors])

  // Loop rAF tunggal berbasis delta-time: progress bar via GPU scaleX + gyro parallax mulus
  useEffect(() => {
    let rafId = 0
    let readyTimer: number | null = null
    let lastTime = performance.now()

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      const st = stateRef.current

      // 1. Progres halus berbasis waktu (tidak bergantung timer interval kasar)
      if (st.isFullyLoaded) {
        st.smoothProgress += (100 - st.smoothProgress) * Math.min(1, dt * 7.5)
        if (st.smoothProgress > 99.6) st.smoothProgress = 100
      } else {
        const targetCap = st.active
          ? Math.max(20, Math.min(92, st.progress * 0.92))
          : 90
        if (st.smoothProgress < targetCap) {
          st.smoothProgress = Math.min(targetCap, st.smoothProgress + dt * 22)
        }
      }

      const pct = Math.min(100, Math.round(st.smoothProgress))

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0.02, st.smoothProgress / 100).toFixed(4)})`
      }

      if (pct !== st.lastRoundedPct) {
        st.lastRoundedPct = pct
        if (percentTextRef.current) {
          percentTextRef.current.textContent = `${pct}%`
        }
        const nextStatus = getStatusStepText(pct)
        if (nextStatus !== st.lastStatusText) {
          st.lastStatusText = nextStatus
          if (statusStepRef.current) {
            statusStepRef.current.textContent = nextStatus
          }
        }
      }

      // 2. Gate siap masuk museum
      if (st.smoothProgress >= 98.5 && st.isFullyLoaded && !st.readyTriggered) {
        st.readyTriggered = true
        readyTimer = window.setTimeout(() => {
          setCanEnter(true)
        }, minimumDisplayTime)
      }

      // 3. Interpolasi parallax kursor mulus di GPU compositor
      const lerpAlpha = Math.min(1, dt * 10)
      st.curCursorX += (st.targetCursorX - st.curCursorX) * lerpAlpha
      st.curCursorY += (st.targetCursorY - st.curCursorY) * lerpAlpha

      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${(st.curCursorX * 36).toFixed(2)}px, ${(st.curCursorY * 36).toFixed(2)}px, 0)`
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `perspective(600px) rotateY(${(st.curCursorX * 22).toFixed(2)}deg) rotateX(${(-st.curCursorY * 22).toFixed(2)}deg)`
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(rafId)
      if (readyTimer !== null) window.clearTimeout(readyTimer)
    }
  }, [minimumDisplayTime])

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const cx = window.innerWidth * 0.5 || 1
    const cy = window.innerHeight * 0.5 || 1
    stateRef.current.targetCursorX = (e.clientX - cx) / cx
    stateRef.current.targetCursorY = (e.clientY - cy) / cy
  }

  const handleEnterMuseum = () => {
    museumAudio.unlock()
    museumAudio.playUiClick()
    setIsDismissed(true)
    window.setTimeout(() => {
      if (onLoaded) onLoaded()
    }, 680)
  }

  return (
    <div
      className={`heritage-preloader-root ${canEnter ? 'loading-done ' : ''}${isDismissed ? 'fade-out' : ''}`}
      onMouseMove={handleMouseMove}
    >
      <div ref={glowRef} className="heritage-ambient-glow" />

      <div className="heritage-title">Museum Virtual Undip</div>
      <div className="heritage-subtitle">Gerbang Warisan & Transformasi Sejarah</div>

      {/* Interactive Gyro Ring */}
      <div ref={ringRef} className="heritage-ring-container">
        <div className="heritage-outer-ring" />
        <div className="heritage-inner-ring" />
        <div className="heritage-compass-core">
          <span ref={percentTextRef} className="heritage-percent-text">0%</span>
          <span className="heritage-percent-label">MEMUAT...</span>
        </div>
      </div>

      <div className="heritage-progress-wrapper">
        <div ref={progressBarRef} className="heritage-progress-bar" />
      </div>

      <div ref={statusStepRef} className="heritage-status-step">
        Menyiapkan Suasana Galeri Warisan...
      </div>

      <div className="heritage-enter-slot">
        {canEnter ? (
          <button
            type="button"
            className="heritage-enter-btn"
            onClick={handleEnterMuseum}
          >
            Masuk Museum
          </button>
        ) : (
          stallReason && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.78rem',
                color: '#cbd5e1',
                textAlign: 'center',
                padding: '0 16px',
              }}
            >
              <span>{stallReason}</span>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  padding: '6px 14px',
                  borderRadius: '999px',
                  border: '1px solid rgba(212, 175, 55, 0.55)',
                  background: 'rgba(212, 175, 55, 0.14)',
                  color: '#fae19c',
                  fontSize: '0.76rem',
                  cursor: 'pointer',
                }}
              >
                Muat Ulang
              </button>
            </div>
          )
        )}
      </div>
    </div>
  )
}
