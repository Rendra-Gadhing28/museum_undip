import { Suspense, useCallback, useEffect } from 'react'
import { PerspectiveCamera } from '@react-three/drei'

import { Zone3Lighting } from './Zone3Lighting'
import { Zone3Controls } from './Zone3Controls'
import { HeritageArchitecture } from './components/HeritageArchitecture'
import { CurvedProjectionScreen } from './components/CurvedProjectionScreen'
import { TieredSeating } from './components/TieredSeating'
import { InteractiveKiosk } from './components/InteractiveKiosk'
import { HistoricalTimeline } from './components/HistoricalTimeline'
import { ArtifactDisplay } from './components/ArtifactDisplay'
import { CinemaControls, HeritageKioskModal } from './components/CinemaControls'
import { Zone3InfoPanel } from './Zone3InfoPanel'
import { DesktopHints } from '../Zone1/DesktopHints'
import { MobileControls } from '../Zone1/MobileControls'
import { WayfindingPrompt } from '../Zone1/WayfindingPrompt'
import { ZONE3_START_POSITION, ZONE3_TARGETS } from './layout'
import type { TimelinePeriodEntry } from './data/heritageTimeline'
import type { ZoneId } from '../Zone2/types'
import { useGraphicsQuality } from '../graphics'
import { museumAudio } from '../audio'
import { useTapProtect } from '../shared/tapProtect'
import { savePersistedMuseumState } from '../shared/sessionTimeout'
import { ResidencySceneGroup, sceneResidencyManager, useSceneLifecycle } from '../runtime'
import { useZone3Store } from './useZone3Store'
import '../Zone1/gallery.css'
import './zone3.css'

interface Zone3SceneProps {
  onSwitchZone?: (zoneId: ZoneId) => void
}

/**
 * Zone3Scene — 3D Scene Content for Zone 3 (rendered inside persistent <MuseumCanvas>).
 */
export function Zone3Scene({ onSwitchZone }: Zone3SceneProps) {
  const {
    isMobile,
    selectedAvatar,
    markCanvasReady,
    moveInputRef,
    hoveredId,
    hoveredRef,
    setHoveredId,
    panelOpenRef,
    setPanelOpen,
    draggedRef,
    registerPointerMissedHandler,
  } = useSceneLifecycle()
  const { canProceed: canTap } = useTapProtect(500)
  const { isLowQuality } = useGraphicsQuality()
  const isHighQuality = !isMobile && !isLowQuality

  const {
    initialSpawnPos,
    initialSpawnYaw,
    selectedItem,
    resetSignal,
    toggleSitSignal,
    targetPosition,
    isNearDirectory,
    kioskOpen,
    playbackState,
    playbackCommand,
    setSelectedItem,
    setIsNearDirectory,
    setSeatState,
    setKioskOpen,
    setKioskPeriod,
    setPlaybackState,
    sendPlaybackCommand,
  } = useZone3Store()

  useEffect(() => {
    const timer = window.setTimeout(() => markCanvasReady(), 350)
    return () => window.clearTimeout(timer)
  }, [markCanvasReady])

  useEffect(() => {
    setPanelOpen(selectedItem !== null || kioskOpen)
  }, [selectedItem, kioskOpen, setPanelOpen])

  useEffect(() => {
    registerPointerMissedHandler(() => setSelectedItem(null))
    return () => registerPointerMissedHandler(null)
  }, [registerPointerMissedHandler, setSelectedItem])

  const handlePositionChange = useCallback((position: [number, number, number], yaw: number) => {
    savePersistedMuseumState({
      zone: 'zone3',
      position,
      yaw,
    })
  }, [])

  const handleSeatStateChange = useCallback(
    (canSit: boolean, isSeated: boolean) => {
      setSeatState({ canSit, isSeated })
    },
    [setSeatState],
  )

  const handleToggleScreenPlayback = useCallback(() => {
    if (draggedRef.current || !canTap('playback')) return
    museumAudio.unlock()
    sendPlaybackCommand(playbackState.isPlaying ? 'pause' : 'play')
  }, [canTap, draggedRef, playbackState.isPlaying, sendPlaybackCommand])

  const handleSelectItem = useCallback(
    (item: any) => {
      if (draggedRef.current || !canTap('interact')) return
      museumAudio.unlock()
      museumAudio.playModalOpen()
      setSelectedItem(item)
    },
    [canTap, draggedRef, setSelectedItem],
  )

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

  const handleOpenKiosk = useCallback(
    (period: '1956–1961' | '1962–1979' | '1980–1995' = '1956–1961') => {
      if (draggedRef.current || !canTap('interact')) return
      museumAudio.unlock()
      museumAudio.playModalOpen()
      setKioskPeriod(period)
      setKioskOpen(true)
    },
    [canTap, draggedRef, setKioskOpen, setKioskPeriod],
  )

  const selectedItemId = selectedItem?.data?.id ?? null

  useEffect(() => {
    sceneResidencyManager.activateScene('zone3-theater')
  }, [])

  return (
    <ResidencySceneGroup sceneId="zone3-theater" active={true} mounted={true}>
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
          avatarId={selectedAvatar ?? 'male'}
        />

        <HeritageArchitecture
          isHighQuality={isHighQuality}
          isNearDirectory={isNearDirectory}
          hoveredId={hoveredId}
          onExitZone={() => onSwitchZone?.('zone2')}
          onHover={setHoveredId}
        />

        <CurvedProjectionScreen
          playbackCommand={playbackCommand}
          isHighQuality={isHighQuality}
          onStateChange={setPlaybackState}
          onClickScreen={handleToggleScreenPlayback}
          onHover={setHoveredId}
        />

        <TieredSeating isHighQuality={isHighQuality} />

        <InteractiveKiosk
          hoveredId={hoveredId}
          onOpenKiosk={handleOpenKiosk}
          onHover={setHoveredId}
        />

        <HistoricalTimeline
          hoveredId={hoveredId}
          onSelectTimelineEntry={handleSelectTimelineEntry}
          onHover={setHoveredId}
        />

        <ArtifactDisplay
          selectedId={selectedItemId}
          hoveredId={hoveredId}
          isHighQuality={isHighQuality}
          onSelectArtifact={handleSelectItem}
          onHover={setHoveredId}
        />
      </Suspense>
    </ResidencySceneGroup>
  )
}

/**
 * Zone3HUD — HTML Overlay Layer for Zone 3 (rendered outside <Canvas>).
 */
export function Zone3HUD() {
  const { isMobile, moveInputRef } = useSceneLifecycle()
  const {
    selectedItem,
    isNearDirectory,
    seatState,
    kioskOpen,
    kioskPeriod,
    playbackState,
    setSelectedItem,
    incrementResetSignal,
    incrementToggleSitSignal,
    setTargetPosition,
    setKioskOpen,
    setKioskPeriod,
    sendPlaybackCommand,
  } = useZone3Store()

  const handleReset = useCallback(() => {
    incrementResetSignal()
    setTargetPosition(null)
  }, [incrementResetSignal, setTargetPosition])

  const handleClosePanel = useCallback(() => {
    museumAudio.playModalClose()
    setSelectedItem(null)
  }, [setSelectedItem])

  const handleTeleport = useCallback(
    (targetKey: keyof typeof ZONE3_TARGETS) => {
      setTargetPosition(ZONE3_TARGETS[targetKey])
      setTimeout(() => setTargetPosition(null), 1200)
    },
    [setTargetPosition],
  )

  const handleOpenKiosk = useCallback(
    (period: '1956–1961' | '1962–1979' | '1980–1995' = '1956–1961') => {
      museumAudio.unlock()
      museumAudio.playModalOpen()
      setKioskPeriod(period)
      setKioskOpen(true)
    },
    [setKioskOpen, setKioskPeriod],
  )

  const handleSelectTimelineEntry = useCallback(
    (entry: TimelinePeriodEntry) => {
      museumAudio.unlock()
      museumAudio.playModalOpen()
      setSelectedItem({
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
    [setSelectedItem],
  )

  const dispatchCommand = useCallback(
    (action: 'play' | 'pause' | 'restart' | 'seek' | 'mute' | 'unmute', value?: number) => {
      museumAudio.unlock()
      sendPlaybackCommand(action, value)
    },
    [sendPlaybackCommand],
  )

  return (
    <>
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
          onClick={incrementToggleSitSignal}
        >
          {seatState.isSeated
            ? 'Sedang Duduk • Tekan [E] atau Klik untuk Berdiri'
            : 'Tekan [E] atau Klik untuk Duduk di Kursi Teater'}
        </button>
      )}

      {/* On-Demand Cinema Playback Controls Dock */}
      <CinemaControls
        playback={playbackState}
        onCommand={dispatchCommand}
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
      <Zone3InfoPanel selectedItem={selectedItem} onClose={handleClosePanel} />
    </>
  )
}
