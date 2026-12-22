import { create } from 'zustand'
import type * as THREE from 'three'
import type { SelectedExhibit } from './types'
import { BOUNDS, START_POSITION } from './layout'
import { ZONE1_PORTAL_DOORS, type Zone1RoomId } from './subRooms'
import { getPersistedMuseumState } from '../shared/sessionTimeout'
import type { FrameCameraFocusTarget } from '../shared/frameCameraFocus'
import type { CameraViewMode, HallBounds } from '../shared/thirdPersonCamera'
import {
  CHAPTERS,
  ROOM_CINEMATIC_SHOTS,
  type CinematicStateUpdate,
  type CinematicTransitionState,
  type FadeVeilState,
  type IntroPhase,
} from '../cinematic'

export const zone1SharedRefs = {
  pendingExhibit: null as SelectedExhibit | null,
  avatarPos: [...START_POSITION] as [number, number, number],
  currentBounds: BOUNDS as HallBounds,
}

export type DoorTransitionPhase =
  | 'IDLE'
  | 'PRELOADING'
  | 'APPROACHING'
  | 'DOOR_OPENING'
  | 'TRAVERSING'
  | 'SWITCHING'
  | 'ARRIVING'
  | 'FAILED'

export type DoorTransitionTarget = Zone1RoomId | 'main-atrium' | null

interface Zone1StoreState {
  selectedExhibit: SelectedExhibit | null
  focusTarget: FrameCameraFocusTarget | null
  activeRoomId: Zone1RoomId | null
  targetRoomId: DoorTransitionTarget
  visibleRoomId: Zone1RoomId | 'main-atrium'
  transitionPhase: DoorTransitionPhase
  transitionError: string | null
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
  roomCinematicActive: boolean
  roomCinematicTargetRoom: Zone1RoomId | null
  roomCinematicShotIndex: number
  roomCinematicVeil: FadeVeilState
  roomCinematicTransitionState: CinematicTransitionState
  roomCinematicStatus: Record<Zone1RoomId, RoomCinematicStatus>
  readyRooms: Partial<Record<Zone1RoomId, boolean>>
  roomDoorTransitionPending: boolean
  cameraMode: CameraViewMode

  setSelectedExhibit: (exhibit: SelectedExhibit | null) => void
  setFocusTarget: (target: FrameCameraFocusTarget | null) => void
  setActiveRoomId: (roomId: Zone1RoomId | null) => void
  setTargetRoomId: (targetRoomId: DoorTransitionTarget) => void
  setVisibleRoomId: (visibleRoomId: Zone1RoomId | 'main-atrium') => void
  setTransitionPhase: (phase: DoorTransitionPhase) => void
  setTransitionError: (error: string | null) => void
  cancelDoorTransition: () => void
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
  setRoomCinematicActive: (active: boolean) => void
  setRoomCinematicTargetRoom: (roomId: Zone1RoomId | null) => void
  setRoomCinematicShotIndex: (index: number) => void
  setRoomCinematicVeil: (veil: FadeVeilState) => void
  setRoomCinematicTransitionState: (state: CinematicTransitionState) => void
  setRoomCinematicStatus: (roomId: Zone1RoomId, status: RoomCinematicStatus) => void
  markRoomReady: (roomId: Zone1RoomId) => void
  clearRoomReady: (roomId: Zone1RoomId) => void
  setRoomDoorTransitionPending: (pending: boolean) => void
  setCameraMode: (mode: CameraViewMode) => void
}

export type RoomCinematicStatus =
  | 'NOT_VISITED'
  | 'RESERVED'
  | 'WAITING_FOR_READY'
  | 'PLAYING'
  | 'COMPLETED'

const INITIAL_ROOM_CINEMATIC_STATUS: Record<Zone1RoomId, RoomCinematicStatus> = {
  'yayasan-pendiri': 'NOT_VISITED',
  'penegerian-soekarno': 'NOT_VISITED',
  'rektorat-pimpinan': 'NOT_VISITED',
  'pembangunan-kampus': 'NOT_VISITED',
  'muladi-dome': 'NOT_VISITED',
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
  targetRoomId: null,
  visibleRoomId: initialPersisted.restoredRoomId ?? 'main-atrium',
  transitionPhase: 'IDLE',
  transitionError: null,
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
  roomCinematicActive: false,
  roomCinematicTargetRoom: null,
  roomCinematicShotIndex: 0,
  roomCinematicVeil: 'hidden',
  roomCinematicTransitionState: 'IDLE',
  roomCinematicStatus: { ...INITIAL_ROOM_CINEMATIC_STATUS },
  readyRooms: {},
  roomDoorTransitionPending: false,
  cameraMode: 'first',

  setSelectedExhibit: (selectedExhibit) => set({ selectedExhibit }),
  setFocusTarget: (focusTarget) => set({ focusTarget }),
  setActiveRoomId: (activeRoomId) =>
    set((s) => ({
      activeRoomId,
      visibleRoomId: s.transitionPhase === 'IDLE' ? (activeRoomId ?? 'main-atrium') : s.visibleRoomId,
    })),
  setTargetRoomId: (targetRoomId) => set({ targetRoomId }),
  setVisibleRoomId: (visibleRoomId) => set({ visibleRoomId }),
  setTransitionPhase: (transitionPhase) => set({ transitionPhase }),
  setTransitionError: (transitionError) => set({ transitionError }),
  cancelDoorTransition: () =>
    set((s) => ({
      targetRoomId: null,
      transitionPhase: 'IDLE',
      transitionError: null,
      roomDoorTransitionPending: false,
      visibleRoomId: s.activeRoomId ?? 'main-atrium',
    })),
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
  setRoomCinematicActive: (roomCinematicActive) => set({ roomCinematicActive }),
  setRoomCinematicTargetRoom: (roomCinematicTargetRoom) => set({ roomCinematicTargetRoom }),
  setRoomCinematicShotIndex: (roomCinematicShotIndex) =>
    set({
      roomCinematicShotIndex: Math.max(
        0,
        Math.min(roomCinematicShotIndex, ROOM_CINEMATIC_SHOTS.length - 1),
      ),
    }),
  setRoomCinematicVeil: (roomCinematicVeil) => set({ roomCinematicVeil }),
  setRoomCinematicTransitionState: (roomCinematicTransitionState) =>
    set({ roomCinematicTransitionState }),
  setRoomCinematicStatus: (roomId, status) =>
    set((s) => ({
      roomCinematicStatus: { ...s.roomCinematicStatus, [roomId]: status },
    })),
  markRoomReady: (roomId) =>
    set((s) => (s.readyRooms[roomId] ? s : { readyRooms: { ...s.readyRooms, [roomId]: true } })),
  clearRoomReady: (roomId) =>
    set((s) => {
      if (!s.readyRooms[roomId]) return s
      const next = { ...s.readyRooms }
      delete next[roomId]
      return { readyRooms: next }
    }),
  setRoomDoorTransitionPending: (roomDoorTransitionPending) => set({ roomDoorTransitionPending }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
}))

export type Zone1BoundsType = typeof BOUNDS
export type Zone1ThreeObj = THREE.Object3D
