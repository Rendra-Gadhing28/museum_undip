import { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react'
import { ZoneTransitionLoader, type ZoneDisplayInfo } from './shared/ZoneTransitionLoader'
import { useZoneTransition } from './shared/useZoneTransition'
import { CharacterSelectScreen } from './shared/CharacterSelectScreen'
import { AccessibilityTTSBar } from './shared/AccessibilityTTSBar'
import { WebGLErrorBoundary } from './shared/WebGLErrorBoundary'
import { MuseumInteractivePreloader } from './cinematic/MuseumInteractivePreloader'
import type { AvatarGender } from './shared/RobloxAvatar'
import { museumAudio } from './audio'
import { GraphicsDebugHUD, GraphicsQualityProvider, useGraphicsQuality } from './graphics'
import { MuseumCanvas, SceneLifecycleProvider } from './runtime'
import { isDebugHudEnabled } from './runtime/sentryMonitor'
import { toggleUiHidden } from './shared/hideUi'
import {
  SESSION_IDLE_TIMEOUT_MS,
  clearPreloaderSession,
  hasValidPreloaderSession,
  savePersistedMuseumState,
  touchPreloaderSession,
} from './shared/sessionTimeout'
import './Zone1/gallery.css'

// Dynamic code-splitting for each 3D zone (Zona 1, Zona 2, Zona 3)
const Zone1Scene = lazy(() => import('./Zone1/Zone1').then((m) => ({ default: m.Zone1Scene })))
const Zone1HUD = lazy(() => import('./Zone1/Zone1').then((m) => ({ default: m.Zone1HUD })))
const Zone2Scene = lazy(() => import('./Zone2/Zone2').then((m) => ({ default: m.Zone2Scene })))
const Zone2HUD = lazy(() => import('./Zone2/Zone2').then((m) => ({ default: m.Zone2HUD })))
const Zone3Scene = lazy(() => import('./Zone3/Zone3').then((m) => ({ default: m.Zone3Scene })))
const Zone3HUD = lazy(() => import('./Zone3/Zone3').then((m) => ({ default: m.Zone3HUD })))

export const ZONES_DATA: ZoneDisplayInfo[] = [
  { id: 'zone1', title: 'Zona 1', subtitle: 'Sejarah & Rektor', icon: '' },
  { id: 'zone2', title: 'Zona 2', subtitle: 'Riset & Transformasi', icon: '' },
  { id: 'zone3', title: 'Zona 3', subtitle: 'Inovasi & Masa Depan', icon: '' },
]

/**
 * Museum Virtual Undip — Master Multi-Zone Orchestrator
 * Menggunakan sistem transisi loading antar-zona yang mulus & elegan.
 */
export function MasterMuseum() {
  return (
    <GraphicsQualityProvider>
      <MasterMuseumContent />
    </GraphicsQualityProvider>
  )
}

function MasterMuseumContent() {
  const { quality, setQuality } = useGraphicsQuality()
  const isSkipPreloader =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('skipPreloader')
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarGender | null>(
    isSkipPreloader ? 'male' : null,
  )
  const [hasEnteredMuseum, setHasEnteredMuseum] = useState(isSkipPreloader)
  const [canMountViewport, setCanMountViewport] = useState(false)
  const [isZone1CanvasReady, setIsZone1CanvasReady] = useState(false)
  const [isIntroActive, setIsIntroActive] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  )
  const [isFullscreen, setIsFullscreen] = useState(false)
  const lastTouchWriteRef = useRef(0)

  useEffect(() => {
    const syncFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null }
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement))
    }
    document.addEventListener('fullscreenchange', syncFullscreen)
    document.addEventListener('webkitfullscreenchange', syncFullscreen)
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen)
      document.removeEventListener('webkitfullscreenchange', syncFullscreen)
    }
  }, [])

  const toggleFullscreen = useCallback(async () => {
    museumAudio.unlock()
    museumAudio.playUiClick()
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null
      webkitExitFullscreen?: () => Promise<void> | void
    }
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void
    }
    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) await doc.exitFullscreen()
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen()
      } else {
        if (el.requestFullscreen) await el.requestFullscreen()
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen()
      }
    } catch {
      // Ignore fullscreen permission errors on restricted browsers
    }
  }, [])

  const handleZone1CanvasReady = useCallback(() => {
    setIsZone1CanvasReady(true)
  }, [])

  const handlePreloaderLoaded = useCallback(() => {
    touchPreloaderSession()
    setHasEnteredMuseum(true)
  }, [])

  // Preload Zone1 chunk in background while user is on character select
  useEffect(() => {
    void import('./Zone1/Zone1')
  }, [])

  useEffect(() => {
    let prevDesktop = window.innerWidth >= 768
    const handleResize = () => {
      const nextDesktop = window.innerWidth >= 768
      if (nextDesktop !== prevDesktop) {
        prevDesktop = nextDesktop
        setIsSidebarOpen(nextDesktop)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Tunda mounting Canvas 3D selama ~340ms setelah pilih karakter agar animasi masuk preloader berjalan mulus 60 FPS
  useEffect(() => {
    if (selectedAvatar === null) {
      setCanMountViewport(false)
      return
    }
    if (hasEnteredMuseum) {
      setCanMountViewport(true)
      return
    }
    const timer = window.setTimeout(() => {
      setCanMountViewport(true)
    }, 340)
    return () => window.clearTimeout(timer)
  }, [selectedAvatar, hasEnteredMuseum])

  // Jika tidak ada aktivitas selama 30 menit, reset sesi dan kembalikan ke layar awal
  useEffect(() => {
    if (selectedAvatar === null) return

    touchPreloaderSession()

    const resetToCharacterSelect = () => {
      clearPreloaderSession()
      setSelectedAvatar(null)
      setHasEnteredMuseum(false)
      setIsZone1CanvasReady(false)
    }

    let idleTimer = window.setTimeout(resetToCharacterSelect, SESSION_IDLE_TIMEOUT_MS)

    const resetIdleTimer = () => {
      window.clearTimeout(idleTimer)
      const now = Date.now()
      if (now - lastTouchWriteRef.current > 10_000) {
        lastTouchWriteRef.current = now
        touchPreloaderSession()
      }
      idleTimer = window.setTimeout(resetToCharacterSelect, SESSION_IDLE_TIMEOUT_MS)
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !hasValidPreloaderSession()) {
        resetToCharacterSelect()
      }
    }

    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart', 'wheel']
    events.forEach((evt) => window.addEventListener(evt, resetIdleTimer, { passive: true }))
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.clearTimeout(idleTimer)
      events.forEach((evt) => window.removeEventListener(evt, resetIdleTimer))
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [selectedAvatar])

  const initialSavedZone = 'zone1' as const

  const {
    currentZone,
    targetZone,
    phase,
    isTransitioning,
    transitionToZone,
  } = useZoneTransition({
    initialZone: initialSavedZone,
    zones: ZONES_DATA,
    coverDurationMs: 380,
    switchBufferMs: 320,
    revealDurationMs: 450,
  })

  const handleSwitchZone = useCallback(
    (nextZone: 'zone1' | 'zone2' | 'zone3') => {
      if (nextZone === 'zone2' || nextZone === 'zone3') return
      if (nextZone !== currentZone) {
        savePersistedMuseumState({
          zone: nextZone,
          zone1RoomId: null,
          zone2RoomId: null,
          position: undefined,
          yaw: undefined,
        })
      }
      transitionToZone(nextZone)
    },
    [currentZone, transitionToZone],
  )

  if (selectedAvatar === null) {
    return (
      <>
        <CharacterSelectScreen onSelect={setSelectedAvatar} />
        <AccessibilityTTSBar />
      </>
    )
  }

  return (
    <div className="gr-master-museum-root">
      {/* Interactive Heritage Preloader: Dirender di luar Suspense agar tidak pernah berkedip/hilang saat chunk/aset 3D dimuat */}
      {!hasEnteredMuseum && (
        <MuseumInteractivePreloader
          isReady={isZone1CanvasReady}
          onLoaded={handlePreloaderLoaded}
        />
      )}
      {/* Kontrol Aksesibilitas Suara (TTS) Global untuk Disabilitas */}
      <AccessibilityTTSBar />
      {/* Tombol tampilkan-ulang UI (hanya tampil saat semua bilah tersembunyi) */}
      <button
        type="button"
        className="gr-ui-reveal-btn"
        onClick={() => {
          museumAudio.unlock()
          museumAudio.playUiClick()
          toggleUiHidden()
        }}
        aria-label="Tampilkan kembali bilah kontrol"
      >
        <span aria-hidden="true">👁</span>
        <span>Tampilkan UI</span>
      </button>
      {/* HUD Diagnostik Grafis (Hanya aktif di DEV atau ?hud=1) */}
      {hasEnteredMuseum && isDebugHudEnabled() && <GraphicsDebugHUD />}
      {/* Loading Overlay Transisi Antar-Zona Elegan */}
      <ZoneTransitionLoader phase={phase} targetZone={targetZone} />

      {/* Bilah Sisi Navigasi 3 Zona — Bisa dibuka/tutup & responsif (Tersembunyi saat preloading & sinematik intro) */}
      {hasEnteredMuseum && !isIntroActive && (
        <aside className="gr-zone-sidebar-wrap" aria-label="Navigasi Zona Museum">
          {!isSidebarOpen ? (
            <div className="gr-zone-collapsed-row">
              <button
                type="button"
                className="gr-zone-toggle-btn"
                onClick={() => {
                  museumAudio.unlock()
                  museumAudio.playUiClick()
                  setIsSidebarOpen(true)
                }}
                aria-expanded={false}
                aria-label="Buka menu zona museum"
              >
                <span className="gr-zone-toggle-icon">
                  {ZONES_DATA.find((z) => z.id === currentZone)?.icon ?? '-'}
                </span>
                <span className="gr-zone-toggle-label">Zona</span>
                <span className="gr-zone-toggle-chevron" aria-hidden="true">▾</span>
              </button>
              <button
                type="button"
                className={`gr-fullscreen-pill${isFullscreen ? ' is-active' : ''}`}
                onClick={toggleFullscreen}
                aria-pressed={isFullscreen}
                aria-label={isFullscreen ? 'Keluar dari layar penuh' : 'Masuk ke layar penuh'}
                title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
              >
                <span aria-hidden="true">{isFullscreen ? '🗗' : '⛶'}</span>
                <span className="gr-fullscreen-pill-label">
                  {isFullscreen ? 'Keluar' : 'Layar Penuh'}
                </span>
              </button>
            </div>
          ) : (
            <div className="gr-zone-sidebar-panel">
              <div className="gr-zone-sidebar-header">
                <span className="gr-zone-sidebar-title">Zona Museum</span>
                <button
                  type="button"
                  className="gr-zone-close-btn"
                  onClick={() => {
                    museumAudio.unlock()
                    museumAudio.playUiClick()
                    setIsSidebarOpen(false)
                  }}
                  aria-expanded={true}
                  aria-label="Tutup menu zona museum"
                  title="Tutup menu zona"
                >
                  ✕
                </button>
              </div>
              <div className="gr-zone-sidebar-list">
                {ZONES_DATA.map((z) => {
                  const isActive = currentZone === z.id
                  const isZoneDisabled = z.id === 'zone2' || z.id === 'zone3'
                  return (
                    <button
                      key={z.id}
                      type="button"
                      disabled={isTransitioning || isZoneDisabled}
                      aria-disabled={isZoneDisabled || undefined}
                      title={isZoneDisabled ? 'Segera hadir' : undefined}
                      onClick={() => {
                        if (isZoneDisabled) return
                        museumAudio.unlock()
                        museumAudio.playUiClick()
                        handleSwitchZone(z.id as 'zone1' | 'zone2' | 'zone3')
                        if (window.innerWidth < 768) {
                          setIsSidebarOpen(false)
                        }
                      }}
                      className={`gr-zone-item-btn ${isActive ? 'is-active' : ''}`}
                      style={
                        isZoneDisabled
                          ? { opacity: 0.45, cursor: 'not-allowed', pointerEvents: 'none' }
                          : undefined
                      }
                    >
                      <span className="gr-zone-item-icon">{z.icon}</span>
                      <div className="gr-zone-item-text">
                        <div className="gr-zone-item-title">{z.title}</div>
                        <div className="gr-zone-item-subtitle">
                          {isZoneDisabled ? `${z.subtitle} (Segera Hadir)` : z.subtitle}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
              <div className="gr-zone-gfx-section" role="group" aria-label="Pengaturan Kualitas Grafis">
                <span className="gr-zone-gfx-title">Kualitas Grafis</span>
                <div className="gr-zone-gfx-row">
                  <button
                    type="button"
                    className={`gr-zone-gfx-btn ${quality === 'high' ? 'is-active' : ''}`}
                    onClick={() => {
                      museumAudio.unlock()
                      museumAudio.playUiClick()
                      setQuality('high')
                    }}
                    aria-pressed={quality === 'high'}
                  >
                    Tinggi
                  </button>
                  <button
                    type="button"
                    className={`gr-zone-gfx-btn ${quality === 'medium' ? 'is-active' : ''}`}
                    onClick={() => {
                      museumAudio.unlock()
                      museumAudio.playUiClick()
                      setQuality('medium')
                    }}
                    aria-pressed={quality === 'medium'}
                  >
                    Sedang
                  </button>
                  <button
                    type="button"
                    className={`gr-zone-gfx-btn ${quality === 'low' ? 'is-active' : ''}`}
                    onClick={() => {
                      museumAudio.unlock()
                      museumAudio.playUiClick()
                      setQuality('low')
                    }}
                    aria-pressed={quality === 'low'}
                  >
                    Rendah
                  </button>
                </div>
              </div>
              <div className="gr-zone-gfx-section">
                <button
                  type="button"
                  className={`gr-zone-fullscreen-btn ${isFullscreen ? 'is-active' : ''}`}
                  onClick={toggleFullscreen}
                  aria-pressed={isFullscreen}
                >
                  <span aria-hidden="true">{isFullscreen ? '🗗' : '⛶'}</span>
                  <span>{isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}</span>
                </button>
                <button
                  type="button"
                  className="gr-zone-fullscreen-btn"
                  onClick={() => {
                    museumAudio.unlock()
                    museumAudio.playUiClick()
                    toggleUiHidden()
                  }}
                  title="Sembunyikan semua bilah kontrol"
                >
                  <span aria-hidden="true">👁</span>
                  <span>Sembunyikan UI</span>
                </button>
              </div>
            </div>
          )}
        </aside>
      )}

      {/* Render Viewport: Persistent Canvas & WebGLRenderer across all zones and sub-rooms */}
      <main className="gr-zone-viewport">
        {canMountViewport && (
          <SceneLifecycleProvider
            currentZone={currentZone}
            selectedAvatar={selectedAvatar}
            hasEnteredMuseum={hasEnteredMuseum}
            isIntroActive={isIntroActive}
            onCanvasReady={handleZone1CanvasReady}
          >
            <WebGLErrorBoundary
              retryLabel={quality !== 'low' ? 'Turunkan ke Grafis Rendah & Coba Lagi' : 'Muat Ulang'}
              onRetry={quality !== 'low' ? () => setQuality('low') : undefined}
            >
              <MuseumCanvas
                sceneContent={
                  <>
                    {currentZone === 'zone1' && (
                      <Zone1Scene
                        onIntroStateChange={setIsIntroActive}
                        skipPreloader={isSkipPreloader}
                      />
                    )}
                    {currentZone === 'zone2' && <Zone2Scene />}
                    {currentZone === 'zone3' && <Zone3Scene onSwitchZone={handleSwitchZone} />}
                  </>
                }
                overlayContent={
                  <Suspense fallback={null}>
                    {currentZone === 'zone1' && <Zone1HUD />}
                    {currentZone === 'zone2' && <Zone2HUD />}
                    {currentZone === 'zone3' && <Zone3HUD />}
                  </Suspense>
                }
              />
            </WebGLErrorBoundary>
          </SceneLifecycleProvider>
        )}
      </main>
    </div>
  )
}
