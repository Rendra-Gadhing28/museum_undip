import { useCallback } from 'react'
import type * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import {
  computeFrameCameraFocus,
  resolveFrameObject,
} from '../shared/frameCameraFocus'
import { savePersistedMuseumState, touchPreloaderSession } from '../shared/sessionTimeout'
import { useTapProtect } from '../shared/tapProtect'
import { museumAudio } from '../audio'
import { progressiveLoader, useSceneLifecycle } from '../runtime'
import { HISTORY_EXHIBITS, type Founder, type HistoryExhibit } from './data/exhibits'
import { SECTION_TARGETS, START_POSITION } from './layout'
import {
  ZONE1_PORTAL_DOORS,
  computeSubRoomDimensions,
  getRoomExhibits,
  type Zone1RoomId,
} from './subRooms'
import type { SectionType, SelectedExhibit } from './types'
import { INTRO_STORAGE_KEY } from '../cinematic'
import { useWayfindingStore } from './wayfinding/useWayfindingStore'
import { useZone1Store, zone1SharedRefs } from './useZone1Store'

const markIntroSeen = () => {
  try {
    window.localStorage.setItem(INTRO_STORAGE_KEY, 'true')
  } catch {
    // Ignore storage restriction errors
  }
}

export function useZone1Actions() {
  const { draggedRef, setHoveredId } = useSceneLifecycle()
  const { canProceed: canTap } = useTapProtect(500)
  const {
    activeRoomId,
    selectedExhibit,
    focusTarget,
    introPhase,
    setSelectedExhibit,
    setFocusTarget,
    setActiveRoomId,
    setSpawnPosition,
    setSpawnYaw,
    incrementResetSignal,
    setTargetPosition,
    setIntroPhase,
    setNarrativeSlideIndex,
    setIsIntroFading,
    setRoomCinematicActive,
    setRoomCinematicTargetRoom,
    setRoomCinematicShotIndex,
    setRoomCinematicVeil,
    setRoomCinematicTransitionState,
    setRoomCinematicStatus,
    setTargetRoomId,
    setVisibleRoomId,
    setTransitionPhase,
    setTransitionError,
    setRoomDoorTransitionPending,
    cancelDoorTransition,
  } = useZone1Store()

  const openExhibitWithCameraFocus = useCallback(
    (exhibit: SelectedExhibit, source?: ThreeEvent<MouseEvent> | THREE.Object3D | null) => {
      if (draggedRef.current || !canTap('interact')) return
      museumAudio.unlock()

      const targetObj = resolveFrameObject(source)
      if (targetObj) {
        const focus = computeFrameCameraFocus(targetObj, zone1SharedRefs.currentBounds)
        museumAudio.playZoom()
        zone1SharedRefs.pendingExhibit = exhibit
        setSelectedExhibit(null)
        setFocusTarget(focus)
      } else {
        museumAudio.playModalOpen()
        zone1SharedRefs.pendingExhibit = null
        setFocusTarget(null)
        setSelectedExhibit(exhibit)
      }
    },
    [canTap, draggedRef, setFocusTarget, setSelectedExhibit],
  )

  const handleFocusArrived = useCallback(() => {
    if (zone1SharedRefs.pendingExhibit) {
      museumAudio.playModalOpen()
      setSelectedExhibit(zone1SharedRefs.pendingExhibit)
      zone1SharedRefs.pendingExhibit = null
    }
  }, [setSelectedExhibit])

  const handleSelectFounder = useCallback(
    (founder: Founder, event?: ThreeEvent<MouseEvent>) => {
      openExhibitWithCameraFocus({ type: 'founder', data: founder }, event)
    },
    [openExhibitWithCameraFocus],
  )

  const handleSelectHistory = useCallback(
    (exhibit: HistoryExhibit, event?: ThreeEvent<MouseEvent> | THREE.Object3D | null) => {
      openExhibitWithCameraFocus({ type: 'history', data: exhibit }, event)
    },
    [openExhibitWithCameraFocus],
  )

  const handleSelectPodium = useCallback(() => {
    if (draggedRef.current || !canTap('interact')) return
    museumAudio.unlock()
    museumAudio.playModalOpen()
    setSelectedExhibit({
      type: 'podium',
      data: {
        id: 'ceremonial-podium',
        title: 'Podium Kehormatan Universitas Diponegoro',
        subtitle: 'Simbol Wibawa & Tradisi Dies Natalis',
        description: 'Podium resmi upacara akademik dan orasi ilmiah universitas.',
      },
    })
  }, [canTap, draggedRef, setSelectedExhibit])

  const handleSelectPrasasti = useCallback(() => {
    if (draggedRef.current || !canTap('interact')) return
    museumAudio.unlock()
    museumAudio.playModalOpen()
    setSelectedExhibit({
      type: 'prasasti',
      data: {
        id: 'prasasti-undip',
        title: 'Prasasti Pendirian & Peresmian Universitas Diponegoro',
        subtitle: 'Batu Marmer Hitam Obsidian • 9 Januari 1957',
        description: 'Prasasti bersejarah peresmian Universitas Diponegoro oleh Presiden Sukarno.',
      },
    })
  }, [canTap, draggedRef, setSelectedExhibit])

  const handleSelectStatue = useCallback(
    (_statueId = 'diponegoro-statue') => {
      if (draggedRef.current || !canTap('interact')) return
      museumAudio.unlock()
      museumAudio.playModalOpen()
      const diponegoroData = HISTORY_EXHIBITS.find((e) => e.id === 'artwork-diponegoro-center')
      setSelectedExhibit({
        type: 'monument',
        data: {
          id: 'monumen-pangeran-diponegoro',
          title: 'Monumen Agung Pangeran Diponegoro & Kuda Putih',
          category: 'Monumen Bersejarah',
          period: 'Simbol Kejuangan Undip',
          description:
            diponegoroData?.description ||
            'Patung ikonik Pangeran Diponegoro menunggangi kuda putih perkasa sebagai perlambang kejujuran, keberanian, dan keadilan.',
          fullContent:
            diponegoroData?.fullContent ||
            'Pangeran Diponegoro adalah pahlawan nasional yang memimpin Perang Jawa (1825–1830) melawan penindasan kolonialisme. Kepribadian beliau yang jujur, berani, adil, dan membela rakyat kecil menjadi teladan luhur bagi seluruh sivitas akademika Universitas Diponegoro.\n\nMonumen ini menggambarkan sang Pangeran menunggangi kuda putih perkasa di tengah kancah perjuangan, melambangkan kepemimpinan yang pantang menyerah dan berakar kuat pada nilai spiritual bangsa.',
          highlights: diponegoroData?.highlights || [
            'Simbol kepahlawanan patriotik bagi sivitas akademika',
            'Pemberian nama langsung oleh Presiden Sukarno pada 9 Januari 1960',
            'Nilai luhur: Kejujuran, Keberanian, dan Kepedulian Sosial',
          ],
          imagePath: '/textures/undip-emblem.png',
        },
      })
    },
    [canTap, draggedRef, setSelectedExhibit],
  )

  const handleReset = useCallback(() => {
    incrementResetSignal()
    setTargetPosition(null)
    zone1SharedRefs.pendingExhibit = null
    setFocusTarget(null)
    setSelectedExhibit(null)
  }, [incrementResetSignal, setFocusTarget, setSelectedExhibit, setTargetPosition])

  const handleClose = useCallback(() => {
    if (draggedRef.current || !canTap('interact')) return
    if (
      selectedExhibit !== null ||
      focusTarget !== null ||
      zone1SharedRefs.pendingExhibit !== null
    ) {
      museumAudio.playModalClose()
    }
    zone1SharedRefs.pendingExhibit = null
    setSelectedExhibit(null)
    setFocusTarget(null)
  }, [canTap, draggedRef, focusTarget, selectedExhibit, setFocusTarget, setSelectedExhibit])

  const completeRoomCinematic = useCallback(() => {
    const targetRoom = useZone1Store.getState().roomCinematicTargetRoom
    if (targetRoom) {
      setRoomCinematicStatus(targetRoom, 'COMPLETED')
    }
    setRoomCinematicActive(false)
    setRoomCinematicTargetRoom(null)
    setRoomCinematicShotIndex(0)
    setRoomCinematicVeil('hidden')
    setRoomCinematicTransitionState('IDLE')
  }, [
    setRoomCinematicActive,
    setRoomCinematicShotIndex,
    setRoomCinematicStatus,
    setRoomCinematicTargetRoom,
    setRoomCinematicTransitionState,
    setRoomCinematicVeil,
  ])

  const stopRoomCinematic = useCallback(() => {
    const state = useZone1Store.getState()
    const targetRoom = state.roomCinematicTargetRoom
    if (targetRoom && state.roomCinematicStatus[targetRoom] !== 'COMPLETED') {
      setRoomCinematicStatus(targetRoom, 'COMPLETED')
    }
    setRoomCinematicActive(false)
    setRoomCinematicTargetRoom(null)
    setRoomCinematicShotIndex(0)
    setRoomCinematicVeil('hidden')
    setRoomCinematicTransitionState('IDLE')
  }, [
    setRoomCinematicActive,
    setRoomCinematicShotIndex,
    setRoomCinematicStatus,
    setRoomCinematicTargetRoom,
    setRoomCinematicTransitionState,
    setRoomCinematicVeil,
  ])

  const finishIntro = useCallback(() => {
    markIntroSeen()
    touchPreloaderSession()
    savePersistedMuseumState({ zone: 'zone1', introDone: true })
    setIsIntroFading(true)
    setTimeout(() => {
      setIntroPhase('done')
      setIsIntroFading(false)
    }, 550)
  }, [setIntroPhase, setIsIntroFading])

  const handleAdvancePhase = useCallback(() => {
    touchPreloaderSession()
    if (introPhase === 'title') {
      setNarrativeSlideIndex(0)
      setIntroPhase('statement')
      return
    }
    if (introPhase === 'statement') {
      setIsIntroFading(false)
      setIntroPhase('tour')
    }
  }, [introPhase, setIntroPhase, setIsIntroFading, setNarrativeSlideIndex])

  const handleTeleport = useCallback(
    (section: SectionType) => {
      setTargetPosition(SECTION_TARGETS[section])
    },
    [setTargetPosition],
  )

  const completeDoorEntry = useCallback(
    (roomId: Zone1RoomId) => {
      const portal = ZONE1_PORTAL_DOORS.find((p) => p.id === roomId)
      if (!portal) {
        cancelDoorTransition()
        return
      }
      const { founders, histories } = getRoomExhibits(portal)
      const dims = computeSubRoomDimensions(founders.length + histories.length, portal.id)
      zone1SharedRefs.pendingExhibit = null
      setFocusTarget(null)
      setSelectedExhibit(null)
      setHoveredId(null)
      setVisibleRoomId(roomId)
      setActiveRoomId(roomId)
      useWayfindingStore.getState().enterRoom(roomId)
      setSpawnPosition(dims.spawnPosition)
      setSpawnYaw(Math.PI)
      setTargetPosition(null)
      setRoomDoorTransitionPending(false)
      setTransitionPhase('IDLE')
      setTargetRoomId(null)
      setTransitionError(null)
      savePersistedMuseumState({
        zone: 'zone1',
        zone1RoomId: roomId,
        position: dims.spawnPosition,
        yaw: Math.PI,
        introDone: true,
      })
    },
    [
      cancelDoorTransition,
      setActiveRoomId,
      setFocusTarget,
      setHoveredId,
      setRoomDoorTransitionPending,
      setSelectedExhibit,
      setSpawnPosition,
      setSpawnYaw,
      setTargetPosition,
      setTargetRoomId,
      setTransitionError,
      setTransitionPhase,
      setVisibleRoomId,
    ],
  )

  const handleEnterRoom = useCallback(
    (roomId: Zone1RoomId) => {
      draggedRef.current = false
      if (!canTap('room')) return
      if (useZone1Store.getState().transitionPhase !== 'IDLE') return
      const portal = ZONE1_PORTAL_DOORS.find((p) => p.id === roomId)
      if (!portal) return

      museumAudio.unlock()
      if (roomId === 'yayasan-pendiri') {
        void progressiveLoader.prefetchRoom('yayasan-pendiri')
      }
      zone1SharedRefs.pendingExhibit = null
      setFocusTarget(null)
      setSelectedExhibit(null)
      setHoveredId(null)
      setTransitionError(null)
      setTargetRoomId(roomId)
      setRoomDoorTransitionPending(true)
      setTransitionPhase('PRELOADING')
    },
    [
      canTap,
      draggedRef,
      setFocusTarget,
      setHoveredId,
      setRoomDoorTransitionPending,
      setSelectedExhibit,
      setTargetRoomId,
      setTransitionError,
      setTransitionPhase,
    ],
  )

  const handleDoorOpenComplete = useCallback(
    (roomId: Zone1RoomId) => {
      const state = useZone1Store.getState()
      if (state.transitionPhase !== 'DOOR_OPENING' || state.targetRoomId !== roomId) {
        return
      }
      setTransitionPhase('TRAVERSING')
    },
    [setTransitionPhase],
  )

  const completeDoorExit = useCallback(() => {
    museumAudio.stopDoorCreak()
    const currentRoom = useZone1Store.getState().activeRoomId
    const lastPortal = ZONE1_PORTAL_DOORS.find((p) => p.id === currentRoom)
    zone1SharedRefs.pendingExhibit = null
    setFocusTarget(null)
    setSelectedExhibit(null)
    setHoveredId(null)
    setVisibleRoomId('main-atrium')
    setActiveRoomId(null)
    useWayfindingStore.getState().exitRoom()
    const nextPos = lastPortal?.returnPosition ?? START_POSITION
    const nextYaw = lastPortal?.rotationY ?? Math.PI
    setSpawnPosition(nextPos)
    setSpawnYaw(nextYaw)
    setTargetPosition(null)
    setRoomDoorTransitionPending(false)
    setTransitionPhase('IDLE')
    setTargetRoomId(null)
    setTransitionError(null)
    savePersistedMuseumState({
      zone: 'zone1',
      zone1RoomId: null,
      position: nextPos,
      yaw: nextYaw,
      introDone: true,
    })
  }, [
    setActiveRoomId,
    setFocusTarget,
    setHoveredId,
    setRoomDoorTransitionPending,
    setSelectedExhibit,
    setSpawnPosition,
    setSpawnYaw,
    setTargetPosition,
    setTargetRoomId,
    setTransitionError,
    setTransitionPhase,
    setVisibleRoomId,
  ])

  const handleExitRoom = useCallback(() => {
    draggedRef.current = false
    if (!canTap('room')) return
    const state = useZone1Store.getState()
    if (state.transitionPhase !== 'IDLE') return
    if (!state.activeRoomId) {
      completeDoorExit()
      return
    }
    museumAudio.unlock()
    zone1SharedRefs.pendingExhibit = null
    setFocusTarget(null)
    setSelectedExhibit(null)
    setHoveredId(null)
    setTransitionError(null)
    setTargetRoomId('main-atrium')
    setRoomDoorTransitionPending(true)
    setTransitionPhase('APPROACHING')
  }, [
    completeDoorExit,
    draggedRef,
    setFocusTarget,
    setHoveredId,
    setRoomDoorTransitionPending,
    setSelectedExhibit,
    setTargetRoomId,
    setTransitionError,
    setTransitionPhase,
  ])

  const handlePositionChange = useCallback(
    (position: [number, number, number], yaw: number) => {
      savePersistedMuseumState({
        zone: 'zone1',
        zone1RoomId: activeRoomId,
        position,
        yaw,
        introDone: true,
      })
    },
    [activeRoomId],
  )

  return {
    handleFocusArrived,
    handleSelectFounder,
    handleSelectHistory,
    handleSelectPodium,
    handleSelectPrasasti,
    handleSelectStatue,
    handleReset,
    handleClose,
    finishIntro,
    completeRoomCinematic,
    stopRoomCinematic,
    handleAdvancePhase,
    handleTeleport,
    handleEnterRoom,
    handleDoorOpenComplete,
    completeDoorEntry,
    completeDoorExit,
    cancelDoorTransition,
    handleExitRoom,
    handlePositionChange,
  }
}
