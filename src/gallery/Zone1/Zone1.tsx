import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import type { Founder, HistoryExhibit } from './data/exhibits'
import type { ScriptedAvatarPose } from './types'
import { UNDIP_LEADERSHIP_13, HISTORY_EXHIBITS } from './data/exhibits'
import { BOUNDS, PODIUM_POS, START_POSITION } from './layout'
import { GalleryEnvironment } from './GalleryEnvironment'
import { AtriumLighting } from './atrium/AtriumLighting'
import { AtriumSky } from './atrium/AtriumSky'
import { MuseumHDRIEnvironment } from './MuseumHDRIEnvironment'
import { GodRaysShader } from './GodRaysShader'
import { VolumetricFogShader } from './VolumetricFogShader'
import { SSAOShader } from './SSAOShader'
import { Zone1PostProcessing } from './Zone1PostProcessing'
import { CeremonialPodium } from './CeremonialPodium'
import { DiponegoroStatue } from './DiponegoroStatue'
import { ThirdPersonControls } from './ThirdPersonControls'
import { DesktopHints } from './DesktopHints'
import { MobileControls } from './MobileControls'
import { ExhibitInformationPanel } from './ExhibitInformationPanel'
import { Room05HUD, type Room05Theme } from './Room05HUD'
import { useGraphicsQuality, ZoneGraphicsManager } from '../graphics'
import { AudioToggleButton, museumAudio } from '../audio'
import { Zone1SubRoom } from './Zone1SubRoom'
import { RoomPreviewProxy } from './RoomPreviewProxy'
import { useZone1RoomResidency } from './useZone1RoomResidency'
import { isDebugHudEnabled } from '../runtime/sentryMonitor'
import { SpatialWayfinding3D } from './wayfinding/SpatialWayfinding3D'
import { WayfindingHUD } from './wayfinding/WayfindingHUD'
import { useWayfindingStore } from './wayfinding/useWayfindingStore'
import {
  ZONE1_PORTAL_DOORS,
  computeSubRoomDimensions,
  getRoomExhibits,
  type Zone1RoomId,
} from './subRooms'
import {
  CaptionUI,
  CinematicColorGrading,
  CinematicDirector,
  CinematicFadeVeil,
  CinematicIntro,
  CinematicLetterbox,
  CinematicLightingRig,
  DoorTransitionController,
  ROOM_CINEMATIC_SHOTS,
  RoomEntryCinematicController,
  getShotsForRoom,
} from '../cinematic'
import {
  assetLoaderPipeline,
  PredictivePrefetcher,
  progressiveLoader,
  ResidencySceneGroup,
  sceneResidencyManager,
  useProgressiveLoading,
  useSceneLifecycle,
  useSceneResidency,
} from '../runtime'
import { useZone1Store, zone1SharedRefs } from './useZone1Store'
import { useZone1Actions } from './useZone1Actions'
import { ROOM04_PALETTE } from './room04Materials'
import './gallery.css'

/** Menyelaraskan exposure antara Base Zone (HDRI + Sun Glare) dan sub-ruangan */
function Zone1ExposureSync({
  isInSubRoom,
  isLowQuality,
  activeRoomId,
}: {
  isInSubRoom: boolean
  isLowQuality: boolean
  activeRoomId: string | null
}) {
  const { gl } = useThree()
  useEffect(() => {
    if (isInSubRoom && activeRoomId === 'penegerian-soekarno') {
      gl.toneMappingExposure = isLowQuality ? 0.96 : 0.90
      return
    }
    if (isInSubRoom && activeRoomId === 'pembangunan-kampus') {
      gl.toneMappingExposure = ROOM04_PALETTE.exposure
      return
    }
    if (isInSubRoom && activeRoomId === 'muladi-dome') {
      gl.toneMappingExposure = isLowQuality ? 1.0 : 0.96
      return
    }
    gl.toneMappingExposure = isInSubRoom ? 1.14 : isLowQuality ? 0.98 : 0.92
  }, [gl, isInSubRoom, isLowQuality, activeRoomId])
  return null
}

/**
 * Menandakan bahwa Suspense 3D di dalam <Canvas> telah selesai dimuat,
 * mengompilasi shader secara asinkron bila didukung, dan siap sebelum animasi judul dimulai.
 */
function CanvasReadyNotifier({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let cancelled = false
    let raf1 = 0
    let raf2 = 0
    let timer = 0

    const finalize = () => {
      if (cancelled) return
      assetLoaderPipeline.setShaderWarmupProgress(1)
      raf1 = window.requestAnimationFrame(() => {
        if (cancelled) return
        raf2 = window.requestAnimationFrame(() => {
          if (cancelled) return
          ZoneGraphicsManager.requestShadowUpdate(gl)
          timer = window.setTimeout(() => {
            if (!cancelled) onReady()
          }, 180)
        })
      })
    }

    assetLoaderPipeline.setShaderWarmupProgress(0.25)
    const rendererAny = gl as THREE.WebGLRenderer & {
      compileAsync?: (s: THREE.Object3D, c: THREE.Camera) => Promise<unknown>
    }
    if (typeof rendererAny.compileAsync === 'function') {
      Promise.race([
        rendererAny.compileAsync(scene, camera),
        new Promise((resolve) => window.setTimeout(resolve, 2500)),
      ])
        .catch(() => {})
        .finally(() => {
          finalize()
          // Tahap B: warm-up program sekunder di latar saat idle (tidak memblokir Masuk)
          const win = window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
          }
          const runBgWarmup = () => {
            if (cancelled) return
            void rendererAny.compileAsync?.(scene, camera).catch(() => {})
          }
          if (typeof win.requestIdleCallback === 'function') {
            win.requestIdleCallback(runBgWarmup, { timeout: 3000 })
          } else {
            window.setTimeout(runBgWarmup, 600)
          }
        })
    } else {
      finalize()
    }

    return () => {
      cancelled = true
      if (raf1) window.cancelAnimationFrame(raf1)
      if (raf2) window.cancelAnimationFrame(raf2)
      if (timer) window.clearTimeout(timer)
    }
  }, [gl, scene, camera, onReady])
  return null
}

function Room01ShaderPreparer({
  active,
  essentialReady,
  onReady,
  onRoomReady,
}: {
  active: boolean
  essentialReady: boolean
  onReady: () => void
  onRoomReady: () => void
}) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    if (!active || !essentialReady) return
    let cancelled = false
    void progressiveLoader.prepareShaders('yayasan-pendiri', gl, scene, camera).then(() => {
      if (!cancelled) {
        onReady()
        onRoomReady()
      }
    })
    return () => {
      cancelled = true
    }
  }, [active, essentialReady, gl, scene, camera, onReady, onRoomReady])
  return null
}

function Room01SuspenseFallback() {
  return (
    <group name="room01-suspense-fallback">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[20, 28]} />
        <meshStandardMaterial color="#2a2d34" roughness={0.7} />
      </mesh>
      <ambientLight intensity={0.85} />
    </group>
  )
}

interface Zone1SceneProps {
  onIntroStateChange?: (isActive: boolean) => void
  skipPreloader?: boolean
}

/**
 * Zone1Scene — 3D Scene Content for Zone 1 (rendered inside persistent <MuseumCanvas>).
 */
export function Zone1Scene({ onIntroStateChange, skipPreloader = false }: Zone1SceneProps) {
  const {
    isMobile,
    selectedAvatar,
    hasEnteredMuseum,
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
  const { isLowQuality, isMediumQuality, quality } = useGraphicsQuality()
  const isLightMode = isMobile || isLowQuality

  const {
    selectedExhibit,
    focusTarget,
    activeRoomId,
    targetRoomId,
    visibleRoomId,
    transitionPhase,
    spawnPosition,
    spawnYaw,
    resetSignal,
    targetPosition,
    isNearDirectory,
    introPhase,
    roomCinematicActive,
    roomCinematicTargetRoom,
    roomCinematicShotIndex,
    readyRooms,
    setActiveRoomId,
    setRoomCinematicShotIndex,
    setRoomCinematicVeil,
    setRoomCinematicTransitionState,
    markRoomReady,
    clearRoomReady,
    setIsNearDirectory,
    initIntroState,
    setCinematicState,
  } = useZone1Store()

  const {
    handleFocusArrived,
    handleSelectFounder,
    handleSelectHistory,
    handleSelectStatue,
    handleClose,
    finishIntro,
    completeRoomCinematic,
    handleEnterRoom,
    handleDoorOpenComplete,
    completeDoorEntry,
    completeDoorExit,
    cancelDoorTransition,
    handleExitRoom,
    handlePositionChange,
  } = useZone1Actions()

  const isIntroActive = introPhase !== 'done'
  const isTourPlaying = introPhase === 'tour'
  const isDoorTransitioning = transitionPhase !== 'IDLE' && transitionPhase !== 'FAILED'
  const scriptedAvatarPoseRef = useRef<ScriptedAvatarPose | null>({
    active: false,
    position: [...START_POSITION],
    yaw: Math.PI,
    animState: 'idle',
  })

  const residency = useSceneResidency()
  const room01Load = useProgressiveLoading('yayasan-pendiri')
  const isAtriumActive = visibleRoomId === 'main-atrium'
  const openingPortalId =
    transitionPhase === 'DOOR_OPENING' || transitionPhase === 'TRAVERSING'
      ? targetRoomId && targetRoomId !== 'main-atrium'
        ? targetRoomId
        : null
      : null
  const room01Portal = useMemo(
    () => ZONE1_PORTAL_DOORS.find((p) => p.id === 'yayasan-pendiri') ?? null,
    [],
  )
  const room02Portal = useMemo(
    () => ZONE1_PORTAL_DOORS.find((p) => p.id === 'penegerian-soekarno') ?? null,
    [],
  )
  const room03Portal = useMemo(
    () => ZONE1_PORTAL_DOORS.find((p) => p.id === 'rektorat-pimpinan') ?? null,
    [],
  )
  const room04Portal = useMemo(
    () => ZONE1_PORTAL_DOORS.find((p) => p.id === 'pembangunan-kampus') ?? null,
    [],
  )
  const room05Portal = useMemo(
    () => ZONE1_PORTAL_DOORS.find((p) => p.id === 'muladi-dome') ?? null,
    [],
  )
  const roomResidency = useZone1RoomResidency({
    activeRoomId,
    targetRoomId,
    isAtriumActive,
    isTourPlaying,
    readyRooms,
  })

  useEffect(() => {
    if (!isDebugHudEnabled()) return
    ;(window as unknown as Record<string, unknown>).__STRESS_TEST_ROOMS__ = async (
      roomId: Zone1RoomId = 'muladi-dome',
      cycles = 10,
    ) => {
      const results: Array<{ cycle: number; geometries: number; textures: number }> = []
      for (let i = 1; i <= cycles; i++) {
        handleEnterRoom(roomId)
        await new Promise((r) => window.setTimeout(r, 900))
        completeDoorEntry(roomId)
        await new Promise((r) => window.setTimeout(r, 600))
        handleExitRoom()
        await new Promise((r) => window.setTimeout(r, 900))
        completeDoorExit()
        await new Promise((r) => window.setTimeout(r, 400))
        const snap = sceneResidencyManager.getSnapshot()
        results.push({
          cycle: i,
          geometries: snap.rendererMemory?.geometries ?? 0,
          textures: snap.rendererMemory?.textures ?? 0,
        })
      }
      console.table(results)
      return results
    }
    return () => {
      delete (window as unknown as Record<string, unknown>).__STRESS_TEST_ROOMS__
    }
  }, [handleEnterRoom, completeDoorEntry, handleExitRoom, completeDoorExit])

  const isAtriumMounted =
    isAtriumActive || Boolean(activeRoomId) || residency.scenes['main-atrium']?.state === 'RESIDENT'
  const isRoom01Active = activeRoomId === 'yayasan-pendiri'
  const isRoom01Mounted = roomResidency.isFlagged('yayasan-pendiri')
    ? roomResidency.isMounted('yayasan-pendiri')
    : isAtriumActive ||
      isRoom01Active ||
      residency.scenes['yayasan-pendiri']?.state === 'RESIDENT'
  const isRoom02Active = activeRoomId === 'penegerian-soekarno'
  const isRoom02Mounted = roomResidency.isFlagged('penegerian-soekarno')
    ? roomResidency.isMounted('penegerian-soekarno')
    : isAtriumActive ||
      isRoom02Active ||
      residency.scenes['penegerian-soekarno']?.state === 'RESIDENT'
  const isRoom03Active = activeRoomId === 'rektorat-pimpinan'
  const isRoom03Mounted = roomResidency.isFlagged('rektorat-pimpinan')
    ? roomResidency.isMounted('rektorat-pimpinan')
    : isAtriumActive ||
      isRoom03Active ||
      residency.scenes['rektorat-pimpinan']?.state === 'RESIDENT'
  const isRoom04Active = activeRoomId === 'pembangunan-kampus'
  const isRoom04Mounted = roomResidency.isFlagged('pembangunan-kampus')
    ? roomResidency.isMounted('pembangunan-kampus')
    : isAtriumActive ||
      isRoom04Active ||
      residency.scenes['pembangunan-kampus']?.state === 'RESIDENT'
  const isRoom05Active = activeRoomId === 'muladi-dome'
  const isRoom05Mounted = roomResidency.isFlagged('muladi-dome')
    ? roomResidency.isMounted('muladi-dome')
    : isAtriumActive ||
      isRoom05Active ||
      residency.scenes['muladi-dome']?.state === 'RESIDENT'

  useEffect(() => {
    sceneResidencyManager.activateScene(activeRoomId ?? 'main-atrium')
  }, [activeRoomId])

  useEffect(() => {
    initIntroState(skipPreloader)
  }, [initIntroState, skipPreloader])

  useEffect(() => {
    onIntroStateChange?.(isIntroActive || roomCinematicActive)
  }, [isIntroActive, roomCinematicActive, onIntroStateChange])

  useEffect(() => {
    setPanelOpen(selectedExhibit !== null || focusTarget !== null)
  }, [selectedExhibit, focusTarget, setPanelOpen])

  useEffect(() => {
    registerPointerMissedHandler(handleClose)
    return () => registerPointerMissedHandler(null)
  }, [handleClose, registerPointerMissedHandler])

  useEffect(() => {
    if (!isIntroActive && hasEnteredMuseum) {
      useWayfindingStore.getState().startTutorial()
    }
  }, [isIntroActive, hasEnteredMuseum])

  useEffect(() => {
    if (activeRoomId) {
      useWayfindingStore.getState().enterRoom(activeRoomId)
    }
  }, [activeRoomId])

  useEffect(() => {
    return () => {
      cancelDoorTransition()
      museumAudio.stopBgm()
    }
  }, [cancelDoorTransition])

  const activePortal = useMemo(
    () => ZONE1_PORTAL_DOORS.find((p) => p.id === activeRoomId) ?? null,
    [activeRoomId],
  )

  const activeRoomDims = useMemo(() => {
    if (!activePortal) return null
    const { founders, histories } = getRoomExhibits(activePortal)
    return computeSubRoomDimensions(founders.length + histories.length, activePortal.id)
  }, [activePortal])

  const activeRoomBounds = useMemo(
    () =>
      activeRoomDims
        ? { ...activeRoomDims.bounds, maxY: activeRoomDims.height - 0.5 }
        : BOUNDS,
    [activeRoomDims],
  )

  useEffect(() => {
    zone1SharedRefs.currentBounds = activeRoomDims?.bounds ?? BOUNDS
  }, [activeRoomDims])

  const selectedFounderId =
    selectedExhibit?.type === 'founder' ? (selectedExhibit.data as Founder).id : null
  const selectedHistoryId =
    selectedExhibit?.type === 'history' ? (selectedExhibit.data as HistoryExhibit).id : null

  const activeRoomShots = useMemo(
    () => (roomCinematicTargetRoom ? getShotsForRoom(roomCinematicTargetRoom) : ROOM_CINEMATIC_SHOTS),
    [roomCinematicTargetRoom],
  )

  const handleRoomMountedReady = useMemo(() => {
    const id = activePortal?.id
    return () => {
      markCanvasReady()
      if (id) markRoomReady(id)
    }
  }, [activePortal?.id, markCanvasReady, markRoomReady])

  useEffect(() => {
    const id = activePortal?.id
    if (!id || id === 'yayasan-pendiri') return
    return () => {
      clearRoomReady(id)
    }
  }, [activePortal?.id, clearRoomReady])

  const atriumPreviewTransform = useMemo(() => {
    switch (activeRoomId) {
      case 'yayasan-pendiri':
        return { pos: [20.0, 0, 37.22] as [number, number, number], ry: -Math.PI / 2 }
      case 'penegerian-soekarno':
        return { pos: [-12.0, 0, 37.22] as [number, number, number], ry: Math.PI / 2 }
      case 'rektorat-pimpinan':
        return { pos: [4.0, 0, 35.22] as [number, number, number], ry: -Math.PI / 2 }
      case 'pembangunan-kampus':
        return { pos: [4.0, 0, 37.22] as [number, number, number], ry: Math.PI / 2 }
      case 'muladi-dome':
        return { pos: [-18.0, -4.8, 36.72] as [number, number, number], ry: -Math.PI / 2 }
      default:
        return { pos: [0, 0, 0] as [number, number, number], ry: 0 }
    }
  }, [activeRoomId])

  const previewClipPlanes = useMemo(
    () => ({
      r1: new THREE.Plane(new THREE.Vector3(0, 0, 1), -9.5),
      r3: new THREE.Plane(new THREE.Vector3(0, 0, -1), 9.8),
      r2: new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.5),
      r4: new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.8),
    }),
    [],
  )

  const [visiblePreviewRooms, setVisiblePreviewRooms] = useState<Record<Zone1RoomId, boolean>>({
    'yayasan-pendiri': true,
    'penegerian-soekarno': false,
    'rektorat-pimpinan': false,
    'pembangunan-kampus': false,
    'muladi-dome': false,
  })
  const visiblePreviewRef = useRef(visiblePreviewRooms)

  useFrame(({ camera }) => {
    if (!isAtriumActive) return
    const cx = camera.position.x
    const cz = camera.position.z
    if (cz >= 12.0) {
      previewClipPlanes.r1.constant = -9.5
      previewClipPlanes.r3.constant = 9.8
    } else {
      previewClipPlanes.r1.constant = -12.2
      previewClipPlanes.r3.constant = 12.5
    }
    if (cz >= 4.0) {
      previewClipPlanes.r2.constant = -0.5
      previewClipPlanes.r4.constant = 0.8
    } else {
      previewClipPlanes.r2.constant = -7.7
      previewClipPlanes.r4.constant = 8.0
    }

    // Proximity culling for Atrium sub-room glass-door previews (22m radius with 2m hysteresis)
    const prev = visiblePreviewRef.current
    let changed = false
    const next: Record<Zone1RoomId, boolean> = { ...prev }
    for (const portal of ZONE1_PORTAL_DOORS) {
      const dx = cx - portal.position[0]
      const dz = cz - portal.position[2]
      const distSq = dx * dx + dz * dz
      const thresholdSq = prev[portal.id] ? 24 * 24 : 22 * 22
      const shouldShow = distSq <= thresholdSq
      if (prev[portal.id] !== shouldShow) {
        next[portal.id] = shouldShow
        changed = true
      }
    }
    if (changed) {
      visiblePreviewRef.current = next
      setVisiblePreviewRooms(next)
    }
  })

  const avatarPosRef = useMemo(
    () => ({
      get current() {
        return zone1SharedRefs.avatarPos
      },
      set current(val: [number, number, number]) {
        zone1SharedRefs.avatarPos = val
      },
    }),
    [],
  )

  return (
    <>
      <Zone1ExposureSync
        isInSubRoom={Boolean(activePortal)}
        isLowQuality={isLowQuality}
        activeRoomId={activeRoomId}
      />
      {activePortal && (
        <color
          attach="background"
          args={[
            isRoom04Active
              ? ROOM04_PALETTE.ceilingDark
              : isRoom05Active
                ? '#1c1815'
                : '#dfd7ca',
          ]}
        />
      )}
      <fog
        attach="fog"
        args={
          isRoom04Active
            ? [ROOM04_PALETTE.ceilingDark, ROOM04_PALETTE.fogNear, ROOM04_PALETTE.fogFar]
            : isRoom05Active
              ? ['#1c1815', 16, 48]
              : activePortal
                ? ['#dfd7ca', 55, 145]
                : ['#dfd7ca', 45, 135]
        }
      />

      <PerspectiveCamera
        makeDefault
        position={START_POSITION}
        fov={isMobile ? 66 : 56}
        near={0.1}
        far={activePortal ? 125 : 105}
      />

      {/* HDRI Lingkungan Nyata (32-bit EXR) untuk Atrium & Ruang 5 (tanpa reload saat transisi) */}
      {!isLowQuality && (
        <MuseumHDRIEnvironment
          intensity={isRoom05Active ? 0.28 : 0.38}
          rotationY={isRoom05Active ? Math.PI / 4 : -Math.PI / 3}
          active={isAtriumActive || (isRoom05Active && !isMobile)}
        />
      )}

      {/* Persistent Main Atrium Scene (stays visible behind glass exit door when inside Rooms 1-5) */}
      <ResidencySceneGroup
        sceneId="main-atrium"
        active={isAtriumActive}
        visible={isAtriumActive || Boolean(activePortal)}
        mounted={isAtriumMounted}
      >
        <Suspense fallback={null}>
          <group position={atriumPreviewTransform.pos} rotation={[0, atriumPreviewTransform.ry, 0]}>

            {/* Baked Sky PMREM visible through the vaulted skylight & fanlight */}
            <AtriumSky active={isAtriumActive && !activePortal} />

            {/* Pipeline Post-Processing HDR / Selective Bloom Halus (khusus Base Zone Desktop High saat Atrium aktif) */}
            {isAtriumActive && !roomCinematicActive && !isLowQuality && !isMediumQuality && !isMobile && (
              <Zone1PostProcessing />
            )}

            {/* Berkas Cahaya Matahari Volumetrik & Kilau Debu Emas Halus */}
            {!isLowQuality && (
              <GodRaysShader
                intensity={isMediumQuality ? 0.16 : 0.22}
                isMobile={isMobile}
                active={isAtriumActive}
              />
            )}

            {/* Atmosfer & Kabut Volumetrik Galeri Museum (Dinonaktifkan pada mode Low & Medium) */}
            {!isLowQuality && !isMediumQuality && (
              <VolumetricFogShader density={0.45} isMobile={isMobile} active={isAtriumActive} />
            )}

            {/* Penguat Bayangan Sudut & Pertemuan Dinding-Lantai (Screen-space GTAO dinonaktifkan saat Zone1PostProcessing aktif agar tidak bentrok double EffectComposer) */}
            {!isLowQuality && <SSAOShader enableScreenSpace={false} isMobile={isMobile} />}

            <AtriumLighting
              castShadows={!isLightMode}
              isMobile={isMobile}
              isMediumQuality={isMediumQuality}
              isLowQuality={isLowQuality}
              isPreviewMode={!isAtriumActive}
            />
            <GalleryEnvironment
              isNearDirectory={isNearDirectory}
              hoveredId={hoveredId}
              isMobile={isMobile}
              isLowQuality={isLowQuality}
              portals={ZONE1_PORTAL_DOORS}
              openingPortalId={openingPortalId}
              activeRoomId={activeRoomId}
              onSelectPortal={handleEnterRoom}
              onDoorOpenComplete={handleDoorOpenComplete}
              onHover={setHoveredId}
            />

            {/* Panduan Spatial Wayfinding Tutorial (Responsif mengikuti avatar, Emas-Champagne Cerah, Zero Camera Lock) */}
            {!isIntroActive && hasEnteredMuseum && (
              <SpatialWayfinding3D
                portals={ZONE1_PORTAL_DOORS}
                avatarPosRef={avatarPosRef}
                active={isAtriumActive}
              />
            )}

            {/* Predictive Prefetcher: Prepares Room 01 only when visitor approaches or hovers its portal */}
            {!isIntroActive && !isTourPlaying && hasEnteredMuseum && (
              <PredictivePrefetcher
                avatarPosRef={avatarPosRef}
                active={isAtriumActive}
                hoveredId={hoveredId}
              />
            )}

            {/* Dinding Monumen Logo UNDIP dengan Lapisan Kayu Futuristik, Garis LED & Bendera */}
            <CeremonialPodium
              position={PODIUM_POS}
              isSelected={selectedExhibit?.type === 'podium'}
              isHovered={hoveredId === 'podium'}
              isMobile={isLightMode}
              showBoardVideo={!isIntroActive}
              isVideoPaused={!isAtriumActive || isLowQuality}
              hideBackdrop
              hidePendant
              onSelect={() => {}}
              onSelectPrasasti={() => {}}
              onHover={setHoveredId}
            />

            {/* Patung Monumental Pangeran Diponegoro di Tengah Antara Kedua Tangga Kembar */}
            <DiponegoroStatue
              position={[0, 0, -8.0]}
              rotationY={0}
              scale={1.15}
              isSelected={selectedExhibit?.type === 'monument'}
              isHovered={hoveredId === 'statue'}
              onSelect={handleSelectStatue}
              onHover={setHoveredId}
            />

            <CinematicIntro
              active={isTourPlaying}
              isIntroOpen={isIntroActive}
              baseFov={isMobile ? 66 : 56}
              onStateUpdate={setCinematicState}
              onComplete={finishIntro}
            />
            <CanvasReadyNotifier onReady={handleRoomMountedReady} />
          </group>
        </Suspense>
      </ResidencySceneGroup>

      {/* Room 01–05 Proxy Previews (O-4: aktif hanya untuk ruang yang flag-nya ON) */}
      {room01Portal && roomResidency.isFlagged('yayasan-pendiri') && (
        <RoomPreviewProxy
          portal={room01Portal}
          quality={quality}
          visible={isAtriumActive && roomResidency.shouldShowProxy('yayasan-pendiri')}
          clipPlane={previewClipPlanes.r1}
        />
      )}
      {room02Portal && roomResidency.isFlagged('penegerian-soekarno') && (
        <RoomPreviewProxy
          portal={room02Portal}
          quality={quality}
          visible={isAtriumActive && roomResidency.shouldShowProxy('penegerian-soekarno')}
          clipPlane={previewClipPlanes.r2}
        />
      )}
      {room03Portal && roomResidency.isFlagged('rektorat-pimpinan') && (
        <RoomPreviewProxy
          portal={room03Portal}
          quality={quality}
          visible={isAtriumActive && roomResidency.shouldShowProxy('rektorat-pimpinan')}
          clipPlane={previewClipPlanes.r3}
        />
      )}
      {room04Portal && roomResidency.isFlagged('pembangunan-kampus') && (
        <RoomPreviewProxy
          portal={room04Portal}
          quality={quality}
          visible={isAtriumActive && roomResidency.shouldShowProxy('pembangunan-kampus')}
          clipPlane={previewClipPlanes.r4}
        />
      )}
      {room05Portal && roomResidency.isFlagged('muladi-dome') && (
        <RoomPreviewProxy
          portal={room05Portal}
          quality={quality}
          visible={isAtriumActive && roomResidency.shouldShowProxy('muladi-dome')}
        />
      )}

      {/* Room 01 Residency Group (real interior visible behind Atrium glass door; zero scene duplication) */}
      {room01Portal && (
        <ResidencySceneGroup
          sceneId="yayasan-pendiri"
          active={isRoom01Active}
          visible={
            roomResidency.isFlagged('yayasan-pendiri')
              ? roomResidency.isVisible('yayasan-pendiri') || targetRoomId === 'yayasan-pendiri'
              : isRoom01Active ||
                targetRoomId === 'yayasan-pendiri' ||
                (isAtriumActive && !isTourPlaying && visiblePreviewRooms['yayasan-pendiri'])
          }
          mounted={isRoom01Mounted}
          clipPlane={previewClipPlanes.r1}
        >
          <Suspense fallback={<Room01SuspenseFallback />}>
            <group
              position={isRoom01Active ? [0, 0, 0] : [-37.22, 0, 20.0]}
              rotation={[0, isRoom01Active ? 0 : Math.PI / 2, 0]}
            >
              <Zone1SubRoom
                portal={room01Portal}
                selectedFounderId={selectedFounderId}
                selectedHistoryId={selectedHistoryId}
                hoveredId={hoveredId}
                isMobile={isLightMode}
                active={isRoom01Active}
                onSelectFounder={handleSelectFounder}
                onSelectHistory={handleSelectHistory}
                onHover={setHoveredId}
                onExitRoom={handleExitRoom}
              />
            </group>
            <Room01ShaderPreparer
              active={isRoom01Active}
              essentialReady={room01Load.essentialReady}
              onReady={markCanvasReady}
              onRoomReady={() => markRoomReady('yayasan-pendiri')}
            />
          </Suspense>
        </ResidencySceneGroup>
      )}

      {/* Room 02 Residency Group (real interior visible behind Atrium glass door; zero scene duplication) */}
      {room02Portal && (
        <ResidencySceneGroup
          sceneId="penegerian-soekarno"
          active={isRoom02Active}
          visible={
            roomResidency.isFlagged('penegerian-soekarno')
              ? roomResidency.isVisible('penegerian-soekarno') || targetRoomId === 'penegerian-soekarno'
              : isRoom02Active ||
                targetRoomId === 'penegerian-soekarno' ||
                (isAtriumActive && !isTourPlaying && visiblePreviewRooms['penegerian-soekarno'])
          }
          mounted={isRoom02Mounted}
          clipPlane={previewClipPlanes.r2}
        >
          <Suspense fallback={null}>
            <group
              position={isRoom02Active ? [0, 0, 0] : [37.22, 0, 12.0]}
              rotation={[0, isRoom02Active ? 0 : -Math.PI / 2, 0]}
            >
              <Zone1SubRoom
                portal={room02Portal}
                selectedFounderId={selectedFounderId}
                selectedHistoryId={selectedHistoryId}
                hoveredId={hoveredId}
                isMobile={isLightMode}
                active={isRoom02Active}
                onSelectFounder={handleSelectFounder}
                onSelectHistory={handleSelectHistory}
                onHover={setHoveredId}
                onExitRoom={handleExitRoom}
              />
            </group>
            {isRoom02Active && <CanvasReadyNotifier onReady={handleRoomMountedReady} />}
          </Suspense>
        </ResidencySceneGroup>
      )}

      {/* Room 03 Residency Group (real interior visible behind Atrium glass door; zero scene duplication) */}
      {room03Portal && (
        <ResidencySceneGroup
          sceneId="rektorat-pimpinan"
          active={isRoom03Active}
          visible={
            roomResidency.isFlagged('rektorat-pimpinan')
              ? roomResidency.isVisible('rektorat-pimpinan') || targetRoomId === 'rektorat-pimpinan'
              : isRoom03Active ||
                targetRoomId === 'rektorat-pimpinan' ||
                (isAtriumActive && !isTourPlaying && visiblePreviewRooms['rektorat-pimpinan'])
          }
          mounted={isRoom03Mounted}
          clipPlane={previewClipPlanes.r3}
        >
          <Suspense fallback={null}>
            <group
              position={isRoom03Active ? [0, 0, 0] : [-35.22, 0, 4.0]}
              rotation={[0, isRoom03Active ? 0 : Math.PI / 2, 0]}
            >
              <Zone1SubRoom
                portal={room03Portal}
                selectedFounderId={selectedFounderId}
                selectedHistoryId={selectedHistoryId}
                hoveredId={hoveredId}
                isMobile={isLightMode}
                active={isRoom03Active}
                onSelectFounder={handleSelectFounder}
                onSelectHistory={handleSelectHistory}
                onHover={setHoveredId}
                onExitRoom={handleExitRoom}
              />
            </group>
            {isRoom03Active && <CanvasReadyNotifier onReady={handleRoomMountedReady} />}
          </Suspense>
        </ResidencySceneGroup>
      )}

      {/* Room 04 Residency Group (real interior visible behind Atrium glass door; zero scene duplication) */}
      {room04Portal && (
        <ResidencySceneGroup
          sceneId="pembangunan-kampus"
          active={isRoom04Active}
          visible={
            roomResidency.isFlagged('pembangunan-kampus')
              ? roomResidency.isVisible('pembangunan-kampus') || targetRoomId === 'pembangunan-kampus'
              : isRoom04Active ||
                targetRoomId === 'pembangunan-kampus' ||
                (isAtriumActive && !isTourPlaying && visiblePreviewRooms['pembangunan-kampus'])
          }
          mounted={isRoom04Mounted}
          clipPlane={previewClipPlanes.r4}
        >
          <Suspense fallback={null}>
            <group
              position={isRoom04Active ? [0, 0, 0] : [37.22, 0, -4.0]}
              rotation={[0, isRoom04Active ? 0 : -Math.PI / 2, 0]}
            >
              <Zone1SubRoom
                portal={room04Portal}
                selectedFounderId={selectedFounderId}
                selectedHistoryId={selectedHistoryId}
                hoveredId={hoveredId}
                isMobile={isLightMode}
                active={isRoom04Active}
                onSelectFounder={handleSelectFounder}
                onSelectHistory={handleSelectHistory}
                onHover={setHoveredId}
                onExitRoom={handleExitRoom}
              />
            </group>
            {isRoom04Active && <CanvasReadyNotifier onReady={handleRoomMountedReady} />}
          </Suspense>
        </ResidencySceneGroup>
      )}

      {/* Room 05 Residency Group (real interior visible behind Atrium Mezzanine glass door; zero scene duplication) */}
      {room05Portal && (
        <ResidencySceneGroup
          sceneId="muladi-dome"
          active={isRoom05Active}
          visible={
            roomResidency.isFlagged('muladi-dome')
              ? roomResidency.isVisible('muladi-dome') || targetRoomId === 'muladi-dome'
              : isRoom05Active ||
                targetRoomId === 'muladi-dome' ||
                (isAtriumActive && !isTourPlaying && visiblePreviewRooms['muladi-dome'])
          }
          mounted={isRoom05Mounted}
        >
          <Suspense fallback={null}>
            <group
              position={isRoom05Active ? [0, 0, 0] : [-36.72, 4.8, -18.0]}
              rotation={[0, isRoom05Active ? 0 : Math.PI / 2, 0]}
            >
              <Zone1SubRoom
                portal={room05Portal}
                selectedFounderId={selectedFounderId}
                selectedHistoryId={selectedHistoryId}
                hoveredId={hoveredId}
                isMobile={isLightMode}
                active={isRoom05Active}
                onSelectFounder={handleSelectFounder}
                onSelectHistory={handleSelectHistory}
                onHover={setHoveredId}
                onExitRoom={handleExitRoom}
              />
            </group>
            {isRoom05Active && <CanvasReadyNotifier onReady={handleRoomMountedReady} />}
          </Suspense>
        </ResidencySceneGroup>
      )}

      <Suspense fallback={null}>
        <ThirdPersonControls
          resetSignal={resetSignal}
          targetPosition={targetPosition}
          spawnPosition={spawnPosition}
          spawnYaw={spawnYaw}
          bounds={activeRoomBounds}
          moveInputRef={moveInputRef}
          hoveredRef={hoveredRef}
          panelOpenRef={panelOpenRef}
          draggedRef={draggedRef}
          onProximityChange={setIsNearDirectory}
          disabled={isIntroActive}
          cinematicLocked={roomCinematicActive || isDoorTransitioning}
          isSubRoom={Boolean(activeRoomId)}
          subRoomObstacles={activeRoomDims?.obstacles}
          focusTarget={focusTarget}
          avatarId={selectedAvatar ?? 'male'}
          onFocusArrived={handleFocusArrived}
          onPositionChange={handlePositionChange}
          externalPosRef={avatarPosRef}
          scriptedAvatarPoseRef={scriptedAvatarPoseRef}
          isScriptedAvatarVisible={isDoorTransitioning}
        />
      </Suspense>

      <DoorTransitionController
        scriptedAvatarPoseRef={scriptedAvatarPoseRef}
        onCompleteEntry={completeDoorEntry}
        onCompleteExit={completeDoorExit}
      />

      <RoomEntryCinematicController />

      <CinematicLightingRig active={roomCinematicActive} roomId={activeRoomId} />

      <CinematicColorGrading
        active={roomCinematicActive}
        roomId={activeRoomId}
        shot={activeRoomShots[roomCinematicShotIndex] ?? null}
      />

      <CinematicDirector
        active={roomCinematicActive}
        shots={activeRoomShots}
        shotIndex={roomCinematicShotIndex}
        activeRoomId={activeRoomId}
        baseFov={isMobile ? 66 : 56}
        roomDims={activeRoomDims}
        obstacles={activeRoomDims?.obstacles}
        onShotIndexChange={setRoomCinematicShotIndex}
        onSwitchRoom={setActiveRoomId}
        onVeilChange={setRoomCinematicVeil}
        onTransitionStateChange={setRoomCinematicTransitionState}
        onSequenceComplete={completeRoomCinematic}
      />
    </>
  )
}

/**
 * Zone1HUD — HTML Overlay & Accessibility Layer for Zone 1 (rendered outside <Canvas>).
 */
export function Zone1HUD() {
  const { isMobile, isCanvasReady, hasEnteredMuseum, moveInputRef } = useSceneLifecycle()
  const {
    selectedExhibit,
    activeRoomId,
    hasVisitedInitial,
    introPhase,
    narrativeSlideIndex,
    isIntroFading,
    cinematicState,
    roomCinematicActive,
    roomCinematicTargetRoom,
    roomCinematicShotIndex,
    roomCinematicVeil,
    transitionPhase,
    targetRoomId,
    transitionError,
    cameraMode,
    setCameraMode,
  } = useZone1Store()
  const {
    handleSelectFounder,
    handleSelectHistory,
    handleSelectPodium,
    handleSelectPrasasti,
    handleClose,
    handleReset,
    handleTeleport,
    handleEnterRoom,
    cancelDoorTransition,
    handleExitRoom,
    handleAdvancePhase,
    finishIntro,
    stopRoomCinematic,
  } = useZone1Actions()

  const isIntroActive = introPhase !== 'done'
  const isDoorTransitioning = useZone1Store(
    (s) => s.transitionPhase !== 'IDLE' && s.transitionPhase !== 'FAILED',
  )
  const room01Load = useProgressiveLoading('yayasan-pendiri')
  const activePortal = useMemo(
    () => ZONE1_PORTAL_DOORS.find((p) => p.id === activeRoomId) ?? null,
    [activeRoomId],
  )
  const { isLowQuality } = useGraphicsQuality()
  const isRoom05HudActive = activePortal?.id === 'muladi-dome'
  const [r5Theme] = useState<Room05Theme>(() => {
    if (typeof window === 'undefined') return 'dark'
    try {
      const saved = window.localStorage.getItem('undip_r5_ui_theme')
      return saved === 'light' ? 'light' : 'dark'
    } catch {
      return 'dark'
    }
  })

  return (
    <>
      {/* Accessible Screen-Reader & Keyboard Traversal for 3D Exhibits */}
      <nav aria-label="Navigasi Aksesibilitas Koleksi Pameran Zona 1" className="gr-sr-only-nav">
        <a href="#zone1-exhibits" className="gr-skip-nav">
          Loncat ke Daftar Aksesibel Koleksi Pameran Zona 1
        </a>
        <div id="zone1-exhibits" className="sr-only">
          <h3>Daftar Pameran Tokoh Pendiri &amp; Dokumen Sejarah Undip</h3>
          <ul>
            {UNDIP_LEADERSHIP_13.map((founder) => (
              <li key={founder.id}>
                <button type="button" onClick={() => handleSelectFounder(founder)}>
                  Buka Informasi Tokoh: {founder.name} ({founder.title})
                </button>
              </li>
            ))}
            {HISTORY_EXHIBITS.map((hist) => (
              <li key={hist.id}>
                <button type="button" onClick={() => handleSelectHistory(hist)}>
                  Buka Arsip Sejarah: {hist.title} ({hist.period})
                </button>
              </li>
            ))}
            <li>
              <button type="button" onClick={handleSelectPodium}>
                Buka Informasi Podium Kehormatan Universitas Diponegoro
              </button>
            </li>
            <li>
              <button type="button" onClick={handleSelectPrasasti}>
                Buka Informasi Prasasti Pendirian 1957
              </button>
            </li>
          </ul>
        </div>
      </nav>

      {/* Cinematic Intro Title, Editorial Statement, Letterbox & Captions (Canvas Judul & Tur Kamera) */}
      {introPhase !== 'done' && (hasVisitedInitial || hasEnteredMuseum || introPhase !== 'title') && (
        <CaptionUI
          phase={introPhase}
          isCanvasReady={isCanvasReady}
          narrativeSlideIndex={narrativeSlideIndex}
          chapter={cinematicState.chapter}
          telemetry={cinematicState.telemetry}
          progressPercent={cinematicState.progressPercent}
          isFadingOut={isIntroFading}
          onAdvancePhase={handleAdvancePhase}
          onSkip={finishIntro}
        />
      )}

      {/* Top Bar Kembali ke Aula Utama (1 komponen tunggal untuk Ruang 1–5) */}
      {!isIntroActive && !roomCinematicActive && !isDoorTransitioning && activePortal && (
        <Room05HUD
          roomNumber={activePortal.doorNumber}
          roomTitle={activePortal.title}
          theme={isRoom05HudActive ? r5Theme : 'dark'}
          isLowQuality={isLowQuality}
          isMobile={isMobile}
          loadingProgress={
            activePortal.id === 'yayasan-pendiri' && !room01Load.activeReady && !room01Load.error
              ? room01Load.networkProgress
              : null
          }
          loadError={activePortal.id === 'yayasan-pendiri' ? room01Load.error : null}
          onRetryLoad={() => void progressiveLoader.retryScene('yayasan-pendiri')}
          onExitRoom={handleExitRoom}
        />
      )}

      {/* Petunjuk Wayfinding Spasial Minimalis */}
      <WayfindingHUD
        portals={ZONE1_PORTAL_DOORS}
        visible={!isIntroActive && !roomCinematicActive && hasEnteredMuseum && !activePortal}
      />

      {/* Tombol Efek Suara (SFX) & Mode Kamera POV di Pojok Kanan Atas */}
      {!isIntroActive && !roomCinematicActive && (
        <>
          <button
            type="button"
            onClick={() => setCameraMode(cameraMode === 'first' ? 'third' : 'first')}
            title="Ganti Mode Kamera (V)"
            aria-label="Ganti Mode Kamera First-POV atau Third-Person"
            style={{
              position: 'fixed',
              top: '16px',
              right: '70px',
              zIndex: 60,
              background: 'rgba(15, 23, 42, 0.78)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(212, 175, 55, 0.45)',
              color: '#f8fafc',
              borderRadius: '999px',
              padding: '8px 14px',
              fontSize: '0.78rem',
              fontWeight: 600,
              letterSpacing: '0.03em',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>{cameraMode === 'first' ? '1st POV' : '3rd POV'}</span>
            <kbd
              style={{
                fontSize: '0.68rem',
                padding: '1px 5px',
                borderRadius: '4px',
                background: 'rgba(212, 175, 55, 0.2)',
                color: '#fde68a',
              }}
            >
              V
            </kbd>
          </button>
          <AudioToggleButton />
        </>
      )}

      {/* Subtle Desktop Hints */}
      {!isIntroActive && !roomCinematicActive && !isMobile && <DesktopHints />}

      {/* Mobile Touch Controls */}
      {!isIntroActive && !roomCinematicActive && isMobile && (
        <MobileControls
          moveInputRef={moveInputRef}
          visible={selectedExhibit === null}
          onReset={handleReset}
          onTeleport={handleTeleport}
        />
      )}

      {/* Information Panel: Default right sidebar/modal, or Ruang 5 Glassmorphism panel */}
      <ExhibitInformationPanel
        selected={selectedExhibit}
        onClose={handleClose}
        variant={isRoom05HudActive ? 'room05' : 'default'}
        theme={r5Theme}
        isLowQuality={isLowQuality}
        isMobile={isMobile}
      />

      {/* 2.39:1 Letterbox (Active strictly during Room 1-5 Cinematic Playback) */}
      <CinematicLetterbox active={roomCinematicActive} />

      {/* Room 1-5 Cinematic Caption & Skip Control */}
      {roomCinematicActive && (() => {
        const hudShots = roomCinematicTargetRoom
          ? getShotsForRoom(roomCinematicTargetRoom)
          : ROOM_CINEMATIC_SHOTS
        const currentShot = hudShots[roomCinematicShotIndex]
        const roomMeta = currentShot
          ? ZONE1_PORTAL_DOORS.find((p) => p.id === currentShot.roomId)
          : null
        return (
          <div
            className="cinematic-overlay-root"
            role="region"
            aria-label="Tur Sinematik Ruang 1 hingga 5"
          >
            <button
              type="button"
              className="cinematic-skip-btn"
              onClick={stopRoomCinematic}
              aria-label="Lewati tur sinematik ruangan"
            >
              <span>SKIP TUR</span>
              <kbd>KELUAR</kbd>
            </button>
            {currentShot && (
              <div className="cinematic-caption-wrap" key={currentShot.id}>
                <div className="cinematic-caption-meta">
                  <span className="cinematic-chapter-badge">
                    {roomMeta?.doorNumber ?? 'GALLERY 1'}
                  </span>
                </div>
                <h2 className="cinematic-caption-title">
                  {roomMeta ? roomMeta.title : currentShot.title}
                </h2>
              </div>
            )}
          </div>
        )
      })()}

      {/* Fullscreen Obsidian Black Fade Veil for Safe Camera Relocation */}
      <CinematicFadeVeil veil={roomCinematicVeil} />

      {/* Transition Failure Recovery Toast */}
      {transitionPhase === 'FAILED' && (
        <div
          role="alert"
          style={{
            position: 'fixed',
            bottom: '24px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 110,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            background: 'rgba(15, 23, 42, 0.94)',
            border: '1px solid rgba(239, 68, 68, 0.65)',
            borderRadius: '999px',
            padding: '10px 18px',
            color: '#f8fafc',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
          }}
        >
          <span style={{ fontSize: '0.85rem', color: '#fecaca' }}>
            {transitionError || 'Gagal memuat ruangan tujuan.'}
          </span>
          {targetRoomId && targetRoomId !== 'main-atrium' && (
            <button
              type="button"
              onClick={() => {
                const retryId = targetRoomId
                cancelDoorTransition()
                handleEnterRoom(retryId)
              }}
              style={{
                background: 'rgba(212, 175, 55, 0.22)',
                border: '1px solid #d4af37',
                color: '#fde68a',
                borderRadius: '999px',
                padding: '4px 12px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Coba Lagi
            </button>
          )}
          <button
            type="button"
            onClick={cancelDoorTransition}
            style={{
              background: 'transparent',
              border: '1px solid rgba(148, 163, 184, 0.5)',
              color: '#cbd5e1',
              borderRadius: '999px',
              padding: '4px 10px',
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            Tutup
          </button>
        </div>
      )}
    </>
  )
}
