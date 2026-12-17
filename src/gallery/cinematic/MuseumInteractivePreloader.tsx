import React, { useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { museumAudio } from '../audio'
import { assetLoaderPipeline } from '../runtime/AssetLoaderPipeline'
import { markLoadStage } from '../runtime/sentryMonitor'
import './heritagePreloader.css'

interface MuseumInteractivePreloaderProps {
  isReady?: boolean
  onLoaded?: () => void
  minimumDisplayTime?: number
}

function getStatusStepText(pct: number, isSlowNetwork: boolean): string {
  if (isSlowNetwork && pct < 85) {
    return 'Koneksi lambat terdeteksi — mengoptimalkan pemuatan...'
  }
  if (pct < 15) return 'Menyiapkan galeri & renderer...'
  if (pct < 80) return 'Memuat tekstur & artefak sejarah...'
  if (pct < 99) return 'Menyiapkan cahaya & shader...'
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
    smoothProgress: 5,
    lastRoundedPct: 5,
    lastStatusText: getStatusStepText(5, false),
    isFullyLoaded,
    active,
    progress,
    byteRatio: 0,
    rendererReady: false,
    shaderProgress: 0,
    isSlowNetwork: false,
    reducedMotion:
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
    readyTriggered: false,
    targetCursorX: 0,
    targetCursorY: 0,
    curCursorX: 0,
    curCursorY: 0,
  })

  useEffect(() => {
    return assetLoaderPipeline.subscribeByteProgress((snap) => {
      stateRef.current.byteRatio = snap.byteRatio
      stateRef.current.rendererReady = snap.rendererReady
      stateRef.current.shaderProgress = snap.shaderProgress
      stateRef.current.isSlowNetwork = snap.isSlowNetwork
    })
  }, [])

  useEffect(() => {
    markLoadStage('preloader')
  }, [])

  useEffect(() => {
    if (!active && progress >= 100) {
      markLoadStage('critical')
    }
    if (isFullyLoaded) {
      markLoadStage('ready')
    }
  }, [active, progress, isFullyLoaded])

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

      // 1. Progres berbobot fase & byte (monoton, tidak pernah mundur)
      // Fase 1 (0-15%): renderer/transcoder | Fase 2 (15-80%): byte & GLB | Fase 3 (80-100%): shader warm-up
      const phase1 = st.rendererReady ? 15 : 8
      const dreiRatio = st.active ? Math.min(1, st.progress / 100) : st.isFullyLoaded ? 1 : 0.7
      const combinedTransferRatio = Math.max(st.byteRatio, dreiRatio * 0.85)
      const phase2 = combinedTransferRatio * 65
      const phase3 = st.isFullyLoaded ? 20 : st.shaderProgress * 18
      const targetPct = st.isFullyLoaded ? 100 : Math.min(98, phase1 + phase2 + phase3)

      if (targetPct > st.smoothProgress) {
        if (st.reducedMotion) {
          st.smoothProgress = targetPct
        } else {
          const speed = st.isFullyLoaded ? 7.5 : 5.5
          st.smoothProgress += (targetPct - st.smoothProgress) * Math.min(1, dt * speed)
          if (st.isFullyLoaded && st.smoothProgress > 99.6) st.smoothProgress = 100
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
        const nextStatus = getStatusStepText(pct, st.isSlowNetwork)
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

      // 3. Interpolasi parallax kursor (hormati prefers-reduced-motion)
      if (!st.reducedMotion) {
        const lerpAlpha = Math.min(1, dt * 10)
        st.curCursorX += (st.targetCursorX - st.curCursorX) * lerpAlpha
        st.curCursorY += (st.targetCursorY - st.curCursorY) * lerpAlpha

        if (glowRef.current) {
          glowRef.current.style.transform = `translate3d(${(st.curCursorX * 36).toFixed(2)}px, ${(st.curCursorY * 36).toFixed(2)}px, 0)`
        }
        if (ringRef.current) {
          ringRef.current.style.transform = `perspective(600px) rotateY(${(st.curCursorX * 22).toFixed(2)}deg) rotateX(${(-st.curCursorY * 22).toFixed(2)}deg)`
        }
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
