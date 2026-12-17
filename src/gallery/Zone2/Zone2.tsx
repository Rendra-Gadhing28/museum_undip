import { Suspense, useCallback, useEffect, useMemo } from 'react'
import { PerspectiveCamera } from '@react-three/drei'
import type { SectionType } from '../Zone1/types'
import { ThirdPersonControls } from '../Zone1/ThirdPersonControls'
import { DesktopHints } from '../Zone1/DesktopHints'
import { MobileControls } from '../Zone1/MobileControls'
import { ExhibitInformationPanel } from '../Zone1/ExhibitInformationPanel'
import { WayfindingPrompt } from '../Zone1/WayfindingPrompt'
import { Zone2Lighting } from './Zone2Lighting'
import { Zone2Environment } from './Zone2Environment'
import { Zone2SubRoom } from './Zone2SubRoom'
import {
  ZONE2_BOUNDS,
  ZONE2_START_POSITION,
  ZONE2_TARGETS,
} from './layout'
import {
  ZONE2_PORTAL_DOORS,
  computeZone2SubRoomDimensions,
  getZone2RoomExhibits,
  type Zone2PortalDoor,
} from './subRooms'
import type { Zone2Exhibit } from './types'
import { museumAudio } from '../audio'
import { savePersistedMuseumState } from '../shared/sessionTimeout'
import { useTapProtect } from '../shared/tapProtect'
import { ResidencySceneGroup, sceneResidencyManager, useSceneLifecycle } from '../runtime'
import { useZone2Store } from './useZone2Store'
import '../Zone1/gallery.css'

/**
 * Zone2Scene — 3D Scene Content for Zone 2 (rendered inside persistent <MuseumCanvas>).
 */
export function Zone2Scene() {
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

  const {
    selectedExhibit,
    activeRoomId,
    spawnPosition,
    spawnYaw,
    resetSignal,
    targetPosition,
    setSelectedExhibit,
    setActiveRoomId,
    setSpawnPosition,
    setSpawnYaw,
    setTargetPosition,
    setIsNearDirectory,
  } = useZone2Store()

  useEffect(() => {
    const timer = window.setTimeout(() => markCanvasReady(), 350)
    return () => window.clearTimeout(timer)
  }, [markCanvasReady])

  useEffect(() => {
    setPanelOpen(selectedExhibit !== null)
  }, [selectedExhibit, setPanelOpen])

  useEffect(() => {
    registerPointerMissedHandler(() => setSelectedExhibit(null))
    return () => registerPointerMissedHandler(null)
  }, [registerPointerMissedHandler, setSelectedExhibit])

  const activePortal = useMemo(
    () => ZONE2_PORTAL_DOORS.find((p) => p.id === activeRoomId) ?? null,
    [activeRoomId],
  )

  const activeRoomDims = useMemo(() => {
    if (!activePortal) return null
    const exhibits = getZone2RoomExhibits(activePortal)
    return computeZone2SubRoomDimensions(exhibits.length, activePortal.id)
  }, [activePortal])

  const handleSelectExhibit = useCallback(
    (exhibit: Zone2Exhibit) => {
      if (draggedRef.current || !canTap('interact')) return
      museumAudio.unlock()
      museumAudio.playModalOpen()
      setSelectedExhibit({
        type: exhibit.category as any,
        data: exhibit,
      })
    },
    [canTap, draggedRef, setSelectedExhibit],
  )

  const handleEnterRoom = useCallback(
    (portal: Zone2PortalDoor) => {
      if (draggedRef.current || !canTap('room')) return
      museumAudio.unlock()
      museumAudio.playDoorTransition()
      const exhibits = getZone2RoomExhibits(portal)
      const dims = computeZone2SubRoomDimensions(exhibits.length, portal.id)
      setSelectedExhibit(null)
      setHoveredId(null)
      setActiveRoomId(portal.id)
      setSpawnPosition(dims.spawnPosition)
      setSpawnYaw(Math.PI)
      setTargetPosition(null)
      savePersistedMuseumState({
        zone: 'zone2',
        zone2RoomId: portal.id,
        position: dims.spawnPosition,
        yaw: Math.PI,
      })
    },
    [
      draggedRef,
      setActiveRoomId,
      setHoveredId,
      setSelectedExhibit,
      setSpawnPosition,
      setSpawnYaw,
      setTargetPosition,
    ],
  )

  const handleExitRoom = useCallback(() => {
    if (draggedRef.current || !canTap('room')) return
    museumAudio.playDoorTransition()
    const lastPortal = ZONE2_PORTAL_DOORS.find((p) => p.id === activeRoomId)
    setSelectedExhibit(null)
    setHoveredId(null)
    setActiveRoomId(null)
    const nextPos = lastPortal?.returnPosition ?? ZONE2_START_POSITION
    const nextYaw = lastPortal?.rotationY ?? Math.PI
    setSpawnPosition(nextPos)
    setSpawnYaw(nextYaw)
    setTargetPosition(null)
    savePersistedMuseumState({
      zone: 'zone2',
      zone2RoomId: null,
      position: nextPos,
      yaw: nextYaw,
    })
  }, [
    activeRoomId,
    draggedRef,
    setActiveRoomId,
    setHoveredId,
    setSelectedExhibit,
    setSpawnPosition,
    setSpawnYaw,
    setTargetPosition,
  ])

  const handlePositionChange = useCallback(
    (position: [number, number, number], yaw: number) => {
      savePersistedMuseumState({
        zone: 'zone2',
        zone2RoomId: activeRoomId,
        position,
        yaw,
      })
    },
    [activeRoomId],
  )

  const selectedExhibitId = selectedExhibit?.data?.id ?? null

  useEffect(() => {
    sceneResidencyManager.activateScene('zone2-hub')
  }, [])

  return (
    <ResidencySceneGroup sceneId="zone2-hub" active={true} mounted={true}>
      {/* Warm Historical Gallery Horizon */}
      <color attach="background" args={['#241d17']} />
      <fog attach="fog" args={['#241d17', 28, 62]} />

      <PerspectiveCamera
        makeDefault
        position={spawnPosition}
        fov={isMobile ? 64 : 55}
        near={0.1}
        far={80}
      />

      <Suspense fallback={null}>
        {/* Warm Historical Lighting (3200K–3500K) + 1K Indoor HDRI */}
        <Zone2Lighting isMobile={isMobile} />

        {activePortal ? (
          <Zone2SubRoom
            portal={activePortal}
            selectedId={selectedExhibitId}
            hoveredId={hoveredId}
            isMobile={isMobile}
            onSelectExhibit={handleSelectExhibit}
            onHover={setHoveredId}
            onExitRoom={handleExitRoom}
          />
        ) : (
          <Zone2Environment
            hoveredId={hoveredId}
            isNearDirectory={useZone2Store.getState().isNearDirectory}
            isMobile={isMobile}
            onSelectMonument={handleSelectExhibit}
            onSelectPortal={handleEnterRoom}
            onHover={setHoveredId}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        <ThirdPersonControls
          resetSignal={resetSignal}
          targetPosition={targetPosition}
          spawnPosition={spawnPosition}
          spawnYaw={spawnYaw}
          bounds={activeRoomDims?.bounds ?? ZONE2_BOUNDS}
          isSubRoom={true}
          avatarId={selectedAvatar ?? 'male'}
          moveInputRef={moveInputRef}
          hoveredRef={hoveredRef}
          panelOpenRef={panelOpenRef}
          draggedRef={draggedRef}
          onProximityChange={setIsNearDirectory}
          onPositionChange={handlePositionChange}
        />
      </Suspense>
    </ResidencySceneGroup>
  )
}

/**
 * Zone2HUD — HTML Overlay Layer for Zone 2 (rendered outside <Canvas>).
 */
export function Zone2HUD() {
  const { isMobile, moveInputRef } = useSceneLifecycle()
  const {
    selectedExhibit,
    activeRoomId,
    isNearDirectory,
    setSelectedExhibit,
    incrementResetSignal,
    setTargetPosition,
  } = useZone2Store()

  const handleReset = useCallback(() => {
    incrementResetSignal()
    setTargetPosition(null)
  }, [incrementResetSignal, setTargetPosition])

  const handleClose = useCallback(() => {
    museumAudio.playModalClose()
    setSelectedExhibit(null)
  }, [setSelectedExhibit])

  const handleTeleport = useCallback(
    (section: SectionType) => {
      if (activeRoomId !== null) return
      if (section === 'entrance') setTargetPosition(ZONE2_TARGETS.entrance)
      else if (section === 'founders' || section === 'history') setTargetPosition(ZONE2_TARGETS.faculties)
      else if (section === 'map') setTargetPosition(ZONE2_TARGETS.transformation)
      else if (section === 'podium' || section === 'prasasti') setTargetPosition(ZONE2_TARGETS.monument)
    },
    [activeRoomId, setTargetPosition],
  )

  return (
    <>
      {/* Subtle Desktop Navigation Hints */}
      {!isMobile && <DesktopHints />}

      {/* Mobile Touch Controls */}
      {isMobile && (
        <MobileControls
          moveInputRef={moveInputRef}
          visible={selectedExhibit === null}
          onReset={handleReset}
          onTeleport={handleTeleport}
        />
      )}

      {/* Interactive Wayfinding Prompt when near directory (Base Zone only) */}
      <WayfindingPrompt
        visible={activeRoomId === null && isNearDirectory && selectedExhibit === null}
        onTeleport={handleTeleport}
      />

      {/* Information Panel Modal */}
      <ExhibitInformationPanel selected={selectedExhibit} onClose={handleClose} />
    </>
  )
}
