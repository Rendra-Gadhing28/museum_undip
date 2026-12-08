import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'

import { Zone3Lighting } from './Zone3Lighting'
import { Zone3Controls } from './Zone3Controls'
import { HeritageArchitecture } from './components/HeritageArchitecture'
import {
  CurvedProjectionScreen,
  type VideoPlaybackState,
} from './components/CurvedProjectionScreen'
import { TieredSeating } from './components/TieredSeating'
import { InteractiveKiosk } from './components/InteractiveKiosk'
import { HistoricalTimeline } from './components/HistoricalTimeline'
import { ArtifactDisplay } from './components/ArtifactDisplay'
import { CinemaControls, HeritageKioskModal } from './components/CinemaControls'
import { Zone3InfoPanel } from './Zone3InfoPanel'
import { DesktopHints } from '../Zone1/DesktopHints'
import { MobileControls } from '../Zone1/MobileControls'
import { WayfindingPrompt } from '../Zone1/WayfindingPrompt'
import {
  ZONE3_START_POSITION,
  ZONE3_TARGETS,
} from './layout'
import type { TimelinePeriodEntry } from './data/heritageTimeline'
import type { ZoneId } from '../Zone2/types'
import { ZoneGraphicsController, QUALITY, useGraphicsQuality } from '../graphics'
import { museumAudio } from '../audio'
import { getPersistedMuseumState, savePersistedMuseumState } from '../shared/sessionTimeout'
import '../Zone1/gallery.css'
import './zone3.css'

const checkIsMobile = () =>
  typeof window !== 'undefined' &&
  (window.innerWidth <= 820 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches))

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(checkIsMobile)
  useEffect(() => {
    const check = () => setIsMobile(checkIsMobile())
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])
  return isMobile
}

interface Zone3Props {
  onSwitchZone?: (zoneId: ZoneId) => void
  selectedAvatar?: 'male' | 'female'
  onCanvasReady?: () => void
}

/**
 * Museum Virtual Undip — Zone 3: The Heritage of UNDIP
 * Curved Immersive Heritage Theater (28m × 34m × 10m)
 */
export function Zone3({ onSwitchZone, selectedAvatar = 'male', onCanvasReady }: Zone3Props) {
  const isMobile = useIsMobile()
  const { isLowQuality } = useGraphicsQuality()
  const isHighQuality = !isMobile && !isLowQuality

  const [initialSaved] = useState(() => getPersistedMuseumState())
  const isRestoringZone3 = initialSaved?.zone === 'zone3'
  const [initialSpawnPos] = useState<[number, number, number]>(() =>
    isRestoringZone3 && initialSaved?.position ? initialSaved.position : ZONE3_START_POSITION,
  )
  const [initialSpawnYaw] = useState<number>(() =>
    isRestoringZone3 && initialSaved?.yaw !== undefined ? initialSaved.yaw : Math.PI,
  )

  useEffect(() => {
    if (!onCanvasReady) return
    const timer = window.setTimeout(() => onCanvasReady(), 350)
    return () => window.clearTimeout(timer)
  }, [onCanvasReady])

  const handlePositionChange = useCallback(
    (position: [number, number, number], yaw: number) => {
      savePersistedMuseumState({
        zone: 'zone3',
        position,
        yaw,
      })
    },
    [],
  )

  const [selectedItem, setSelectedItem] = useState<any | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [resetSignal, setResetSignal] = useState(0)
  const [toggleSitSignal, setToggleSitSignal] = useState(0)
  const [targetPosition, setTargetPosition] = useState<[number, number, number] | null>(null)
  const [isNearDirectory, setIsNearDirectory] = useState(false)
  const [seatState, setSeatState] = useState<{ canSit: boolean; isSeated: boolean }>({
    canSit: false,
    isSeated: false,
  })

  // Interactive Kiosk Modal state
  const [kioskOpen, setKioskOpen] = useState(false)
  const [kioskPeriod, setKioskPeriod] = useState<'1956–1961' | '1962–1979' | '1980–1995'>('1956–1961')

  // On-Demand Curved Screen Video Playback state
  const [playbackState, setPlaybackState] = useState<VideoPlaybackState>({
    isPlaying: false,
    isMuted: false,
    currentTime: 0,
    duration: 0,
    hasStarted: false,
    hasError: false,
  })
  const [playbackCommand, setPlaybackCommand] = useState<{
    action: 'play' | 'pause' | 'restart' | 'seek' | 'mute' | 'unmute'
    value?: number
    nonce: number
  } | null>(null)

  const moveInputRef = useRef<{ forward: number; strafe: number }>({ forward: 0, strafe: 0 })
  const hoveredRef = useRef<string | null>(null)
  const panelOpenRef = useRef(false)
  const draggedRef = useRef(false)

  useEffect(() => {
    hoveredRef.current = hoveredId
    document.body.style.cursor = hoveredId ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [hoveredId])

  useEffect(() => {
    panelOpenRef.current = selectedItem !== null || kioskOpen
  }, [selectedItem, kioskOpen])

  const handleSeatStateChange = useCallback((canSit: boolean, isSeated: boolean) => {
    setSeatState({ canSit, isSeated })
  }, [])

  const sendPlaybackCommand = useCallback(
    (action: 'play' | 'pause' | 'restart' | 'seek' | 'mute' | 'unmute', value?: number) => {
      museumAudio.unlock()
      setPlaybackCommand((prev) => ({
        action,
        value,
        nonce: (prev?.nonce ?? 0) + 1,
      }))
    },
    [],
  )

  const handleToggleScreenPlayback = useCallback(() => {
    if (draggedRef.current) return
    sendPlaybackCommand(playbackState.isPlaying ? 'pause' : 'play')
  }, [playbackState.isPlaying, sendPlaybackCommand])

  const handleSelectItem = useCallback((item: any) => {
    if (draggedRef.current) return
    museumAudio.unlock()
    museumAudio.playModalOpen()
    setSelectedItem(item)
  }, [])

  const handleSelectTimelineEntry = useCallback(
    (entry: TimelinePeriodEntry) => {
      handleSelectItem({
        type: 'document',
        data: {
          id: entry.id,
          title: entry.title,
          subtitle: `${entry.category} • Periode ${entry.periodGroup}`,
          year: entry.year,
          description: entry.description,
          source: entry.source,
        },
      })
    },
    [handleSelectItem],
  )

  const handleOpenKiosk = useCallback((period: '1956–1961' | '1962–1979' | '1980–1995' = '1956–1961') => {
    if (draggedRef.current) return
    museumAudio.unlock()
    museumAudio.playModalOpen()
    setKioskPeriod(period)
    setKioskOpen(true)
  }, [])

  const handleHover = useCallback((id: string | null) => {
    if (id && id !== hoveredRef.current) {
      museumAudio.playHover()
    }
    setHoveredId(id)
  }, [])

  const handleReset = useCallback(() => {
    setResetSignal((s) => s + 1)
    setTargetPosition(null)
  }, [])

  const handleClosePanel = useCallback(() => {
    museumAudio.playModalClose()
    setSelectedItem(null)
  }, [])

  const handleTeleport = useCallback((targetKey: keyof typeof ZONE3_TARGETS) => {
    setTargetPosition(ZONE3_TARGETS[targetKey])
    setTimeout(() => setTargetPosition(null), 1200)
  }, [])

  const selectedItemId = selectedItem?.data?.id ?? null

  return (
    <div className={`gr-root gr-zone3-root${isMobile ? ' is-mobile' : ''}`}>
      <Canvas
        shadows={false}
        dpr={isLowQuality ? [1, 1] : [1, isMobile ? 1.0 : Math.min(QUALITY.current.pixelRatioMax, 1.5)]}
        gl={{
          antialias: isHighQuality,
          powerPreference: 'high-performance',
          stencil: false,
        }}
        style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}
        onPointerDown={() => {
          draggedRef.current = false
        }}
        onPointerMissed={() => setSelectedItem(null)}
      >
        <ZoneGraphicsController zone="zone3" />
        <color attach="background" args={['#14110f']} />
        <fog attach="fog" args={['#14110f', 32, 72]} />

        <PerspectiveCamera
          makeDefault
          fov={isMobile ? 64 : 56}
          near={0.1}
          far={90}
          position={ZONE3_START_POSITION}
        />

        <Suspense fallback={null}>
          <Zone3Lighting isMobile={isMobile} />

          <Zone3Controls
            resetSignal={resetSignal}
            toggleSitSignal={toggleSitSignal}
            targetPosition={targetPosition}
            spawnPosition={initialSpawnPos}
            spawnYaw={initialSpawnYaw}
            moveInputRef={moveInputRef}
            hoveredRef={hoveredRef}
            panelOpenRef={panelOpenRef}
            draggedRef={draggedRef}
            onProximityChange={setIsNearDirectory}
            onSeatStateChange={handleSeatStateChange}
            onPositionChange={handlePositionChange}
            avatarId={selectedAvatar}
          />

          <HeritageArchitecture
            isHighQuality={isHighQuality}
            isNearDirectory={isNearDirectory}
            hoveredId={hoveredId}
            onExitZone={() => onSwitchZone?.('zone2')}
            onHover={handleHover}
          />

          <CurvedProjectionScreen
            playbackCommand={playbackCommand}
            isHighQuality={isHighQuality}
            onStateChange={setPlaybackState}
            onClickScreen={handleToggleScreenPlayback}
            onHover={handleHover}
          />

          <TieredSeating isHighQuality={isHighQuality} />

          <InteractiveKiosk
            hoveredId={hoveredId}
            onOpenKiosk={handleOpenKiosk}
            onHover={handleHover}
          />

          <HistoricalTimeline
            hoveredId={hoveredId}
            onSelectTimelineEntry={handleSelectTimelineEntry}
            onHover={handleHover}
          />

          <ArtifactDisplay
            selectedId={selectedItemId}
            hoveredId={hoveredId}
            isHighQuality={isHighQuality}
            onSelectArtifact={handleSelectItem}
            onHover={handleHover}
          />
        </Suspense>
      </Canvas>

      {/* Desktop & Mobile Navigation Controls */}
      {!isMobile && <DesktopHints />}
      {isMobile && (
        <MobileControls
          moveInputRef={moveInputRef}
          visible={selectedItem === null && !kioskOpen}
          onReset={handleReset}
          onTeleport={(sec) => {
            if (sec === 'entrance') handleTeleport('entrance')
            else if (sec === 'founders') handleTeleport('legacy')
            else if (sec === 'history') handleTeleport('photos')
            else if (sec === 'map') handleTeleport('artifacts')
            else if (sec === 'podium' || sec === 'prasasti') handleTeleport('prasasti')
          }}
        />
      )}

      {/* Directory Wayfinding Prompt */}
      <WayfindingPrompt
        visible={isNearDirectory && selectedItem === null && !kioskOpen}
        onTeleport={(sec) => {
          if (sec === 'entrance') handleTeleport('entrance')
          else if (sec === 'founders') handleTeleport('legacy')
          else if (sec === 'history') handleTeleport('photos')
          else if (sec === 'map') handleTeleport('artifacts')
          else if (sec === 'podium' || sec === 'prasasti') handleTeleport('prasasti')
        }}
      />

      {/* Press E Sit / Stand Prompt Pill */}
      {(seatState.canSit || seatState.isSeated) && selectedItem === null && !kioskOpen && (
        <button
          type="button"
          className="z3-sit-prompt"
          onClick={() => setToggleSitSignal((s) => s + 1)}
        >
          {seatState.isSeated
            ? 'Sedang Duduk • Tekan [E] atau Klik untuk Berdiri'
            : 'Tekan [E] atau Klik untuk Duduk di Kursi Teater'}
        </button>
      )}

      {/* On-Demand Cinema Playback Controls Dock */}
      <CinemaControls
        playback={playbackState}
        onCommand={sendPlaybackCommand}
        onOpenKiosk={() => handleOpenKiosk('1956–1961')}
        hidden={selectedItem !== null || kioskOpen}
      />

      {/* Interactive Heritage Kiosk Period/Timeline Modal */}
      <HeritageKioskModal
        key={kioskPeriod}
        isOpen={kioskOpen}
        initialPeriod={kioskPeriod}
        onClose={() => setKioskOpen(false)}
        onSelectEntry={handleSelectTimelineEntry}
      />

      {/* Slide-In Artifact & Timeline Detail Modal */}
      <Zone3InfoPanel
        selectedItem={selectedItem}
        onClose={handleClosePanel}
      />
    </div>
  )
}
