import { create } from 'zustand'
import type * as THREE from 'three'
import type { SelectedExhibit } from './types'
import { BOUNDS, START_POSITION } from './layout'
import { ZONE1_PORTAL_DOORS, type Zone1RoomId } from './subRooms'
import { getPersistedMuseumState } from '../shared/sessionTimeout'
import type { FrameCameraFocusTarget } from '../shared/frameCameraFocus'
import type { HallBounds } from '../shared/thirdPersonCamera'
import { CHAPTERS, type CinematicStateUpdate, type IntroPhase } from '../cinematic'

export const zone1SharedRefs = {
  pendingExhibit: null as SelectedExhibit | null,
  avatarPos: [...START_POSITION] as [number, number, number],
  currentBounds: BOUNDS as HallBounds,
}

interface Zone1StoreState {
  selectedExhibit: SelectedExhibit | null
  focusTarget: FrameCameraFocusTarget | null
  activeRoomId: Zone1RoomId | null
  spawnPosition: [number, number, number]
  spawnYaw: number
  resetSignal: number
  targetPosition: [number, number, number] | null
  isNearDirectory: boolean
  hasVisitedInitial: boolean
  introPhase: IntroPhase
  narrativeSlideIndex: number
  isIntroFading: boolean
  cinematicState: CinematicStateUpdate

  setSelectedExhibit: (exhibit: SelectedExhibit | null) => void
  setFocusTarget: (target: FrameCameraFocusTarget | null) => void
  setActiveRoomId: (roomId: Zone1RoomId | null) => void
  setSpawnPosition: (pos: [number, number, number]) => void
  setSpawnYaw: (yaw: number) => void
  incrementResetSignal: () => void
  setTargetPosition: (pos: [number, number, number] | null) => void
  setIsNearDirectory: (near: boolean) => void
  initIntroState: (skipPreloader: boolean) => void
  setIntroPhase: (phase: IntroPhase) => void
  setNarrativeSlideIndex: (idx: number) => void
  setIsIntroFading: (fading: boolean) => void
  setCinematicState: (state: CinematicStateUpdate) => void
}

function getInitialZone1Persisted() {
  const initialSaved = getPersistedMuseumState()
  const isRestoringZone1 = initialSaved?.zone === 'zone1'
  const restoredRoomId =
    isRestoringZone1 &&
    initialSaved?.zone1RoomId &&
    ZONE1_PORTAL_DOORS.some((p) => p.id === initialSaved.zone1RoomId)
      ? (initialSaved.zone1RoomId as Zone1RoomId)
      : null
  const spawnPosition: [number, number, number] =
    isRestoringZone1 && initialSaved?.position ? initialSaved.position : START_POSITION
  const spawnYaw = isRestoringZone1 && initialSaved?.yaw !== undefined ? initialSaved.yaw : Math.PI
  const introDone = Boolean(initialSaved?.introDone)
  zone1SharedRefs.avatarPos = [...spawnPosition]
  return { restoredRoomId, spawnPosition, spawnYaw, introDone }
}

const initialPersisted = getInitialZone1Persisted()

export const useZone1Store = create<Zone1StoreState>((set) => ({
  selectedExhibit: null,
  focusTarget: null,
  activeRoomId: initialPersisted.restoredRoomId,
  spawnPosition: initialPersisted.spawnPosition,
  spawnYaw: initialPersisted.spawnYaw,
  resetSignal: 0,
  targetPosition: null,
  isNearDirectory: false,
  hasVisitedInitial: initialPersisted.introDone,
  introPhase: initialPersisted.introDone ? 'done' : 'title',
  narrativeSlideIndex: 0,
  isIntroFading: false,
  cinematicState: {
    chapter: CHAPTERS[0],
    telemetry: {
      chapterId: CHAPTERS[0].id,
      primaryValue: 'Initializing...',
      secondaryValue: 'Checking runtime assets',
    },
    progressPercent: 0,
  },

  setSelectedExhibit: (selectedExhibit) => set({ selectedExhibit }),
  setFocusTarget: (focusTarget) => set({ focusTarget }),
  setActiveRoomId: (activeRoomId) => set({ activeRoomId }),
  setSpawnPosition: (spawnPosition) => set({ spawnPosition }),
  setSpawnYaw: (spawnYaw) => set({ spawnYaw }),
  incrementResetSignal: () => set((s) => ({ resetSignal: s.resetSignal + 1 })),
  setTargetPosition: (targetPosition) => set({ targetPosition }),
  setIsNearDirectory: (isNearDirectory) => set({ isNearDirectory }),
  initIntroState: (skipPreloader) =>
    set((s) => {
      const shouldSkip = skipPreloader || initialPersisted.introDone
      if (shouldSkip && s.introPhase !== 'done') {
        return { hasVisitedInitial: true, introPhase: 'done' }
      }
      return s
    }),
  setIntroPhase: (introPhase) => set({ introPhase }),
  setNarrativeSlideIndex: (narrativeSlideIndex) => set({ narrativeSlideIndex }),
  setIsIntroFading: (isIntroFading) => set({ isIntroFading }),
  setCinematicState: (cinematicState) => set({ cinematicState }),
}))

export type Zone1BoundsType = typeof BOUNDS
export type Zone1ThreeObj = THREE.Object3D
