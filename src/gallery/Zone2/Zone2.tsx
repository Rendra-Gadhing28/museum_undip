import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import type { SelectedExhibit, SectionType } from '../Zone1/types'
import { ThirdPersonControls } from '../Zone1/ThirdPersonControls'
import { DesktopHints } from '../Zone1/DesktopHints'
import { MobileControls } from '../Zone1/MobileControls'
import { ExhibitInformationPanel } from '../Zone1/ExhibitInformationPanel'
import { WayfindingPrompt } from '../Zone1/WayfindingPrompt'
import type { AvatarGender } from '../shared/RobloxAvatar'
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
  type Zone2RoomId,
} from './subRooms'
import type { Zone2Exhibit, ZoneId } from './types'
import { ZoneGraphicsController, useGraphicsQuality } from '../graphics'
import { museumAudio } from '../audio'
import { getPersistedMuseumState, savePersistedMuseumState } from '../shared/sessionTimeout'
import '../Zone1/gallery.css'

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const check = () =>
      setIsMobile(window.innerWidth <= 820 || window.matchMedia('(pointer: coarse)').matches)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])
  return isMobile
}

interface Zone2Props {
  onSwitchZone?: (zoneId: ZoneId) => void
  selectedAvatar?: AvatarGender
  onCanvasReady?: () => void
}

/**
 * Museum Virtual Undip — Zone 2: Historical Knowledge & Research Heritage Hall
 * - Base Zone: Open central Javanese floor medallion (no central pedestal),
 *   3-layer historical walls, 5 rounded-arch portals, orientation area.
 * - 5 Enterable Sub-Rooms (Ruang 01 – Ruang 05) with CampusTransformationDiorama in Ruang 03.
 */
export function Zone2({ onSwitchZone: _onSwitchZone, selectedAvatar = 'male', onCanvasReady }: Zone2Props) {
  const isMobile = useIsMobile()
  const { isLowQuality } = useGraphicsQuality()
  const [initialSaved] = useState(() => getPersistedMuseumState())
  const isRestoringZone2 = initialSaved?.zone === 'zone2'
  const restoredRoomId =
    isRestoringZone2 &&
    initialSaved?.zone2RoomId &&
    ZONE2_PORTAL_DOORS.some((p) => p.id === initialSaved.zone2RoomId)
      ? (initialSaved.zone2RoomId as Zone2RoomId)
      : null

  const [selectedExhibit, setSelectedExhibit] = useState<SelectedExhibit | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [activeRoomId, setActiveRoomId] = useState<Zone2RoomId | null>(restoredRoomId)
  const [spawnPosition, setSpawnPosition] = useState<[number, number, number]>(() =>
    isRestoringZone2 && initialSaved?.position ? initialSaved.position : ZONE2_START_POSITION,
  )
  const [spawnYaw, setSpawnYaw] = useState<number>(() =>
    isRestoringZone2 && initialSaved?.yaw !== undefined ? initialSaved.yaw : Math.PI,
  )
  const [resetSignal, setResetSignal] = useState(0)
  const [targetPosition, setTargetPosition] = useState<[number, number, number] | null>(null)
  const [isNearDirectory, setIsNearDirectory] = useState(false)

  useEffect(() => {
    if (!onCanvasReady) return
    const timer = window.setTimeout(() => onCanvasReady(), 350)
    return () => window.clearTimeout(timer)
  }, [onCanvasReady])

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
    panelOpenRef.current = selectedExhibit !== null
  }, [selectedExhibit])

  const activePortal = useMemo(
    () => ZONE2_PORTAL_DOORS.find((p) => p.id === activeRoomId) ?? null,
    [activeRoomId],
  )

  const activeRoomDims = useMemo(() => {
    if (!activePortal) return null
    const exhibits = getZone2RoomExhibits(activePortal)
    return computeZone2SubRoomDimensions(exhibits.length, activePortal.id)
  }, [activePortal])

  const handleSelectExhibit = useCallback((exhibit: Zone2Exhibit) => {
    if (draggedRef.current) return
    museumAudio.unlock()
    museumAudio.playModalOpen()
    setSelectedExhibit({
      type: exhibit.category as any,
      data: exhibit,
    })
  }, [])

  const handleEnterRoom = useCallback((portal: Zone2PortalDoor) => {
    if (draggedRef.current) return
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
  }, [])

  const handleExitRoom = useCallback(() => {
    if (draggedRef.current) return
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
  }, [activeRoomId])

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

  const handleClose = useCallback(() => {
    museumAudio.playModalClose()
    setSelectedExhibit(null)
  }, [])

  const handleTeleport = useCallback((section: SectionType) => {
    if (activeRoomId !== null) return
    if (section === 'entrance') setTargetPosition(ZONE2_TARGETS.entrance)
    else if (section === 'founders' || section === 'history') setTargetPosition(ZONE2_TARGETS.faculties)
    else if (section === 'map') setTargetPosition(ZONE2_TARGETS.transformation)
    else if (section === 'podium' || section === 'prasasti') setTargetPosition(ZONE2_TARGETS.monument)
  }, [activeRoomId])

  const selectedExhibitId = selectedExhibit?.data?.id ?? null

  return (
    <div className={`gr-root${isMobile ? ' is-mobile' : ''}`}>
      <Canvas
        shadows={!isMobile && !isLowQuality}
        dpr={isLowQuality ? [1, 1] : [1, isMobile ? 1.0 : 1.5]}
        gl={{ antialias: !isMobile && !isLowQuality, powerPreference: 'high-performance' }}
        onPointerMissed={() => setSelectedExhibit(null)}
      >
        <ZoneGraphicsController zone="zone2" />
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
              onHover={handleHover}
              onExitRoom={handleExitRoom}
            />
          ) : (
            <Zone2Environment
              hoveredId={hoveredId}
              isNearDirectory={isNearDirectory}
              isMobile={isMobile}
              onSelectMonument={handleSelectExhibit}
              onSelectPortal={handleEnterRoom}
              onHover={handleHover}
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
            avatarId={selectedAvatar}
            moveInputRef={moveInputRef}
            hoveredRef={hoveredRef}
            panelOpenRef={panelOpenRef}
            draggedRef={draggedRef}
            onProximityChange={setIsNearDirectory}
            onPositionChange={handlePositionChange}
          />
        </Suspense>
      </Canvas>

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
      <ExhibitInformationPanel
        selected={selectedExhibit}
        onClose={handleClose}
      />
    </div>
  )
}
