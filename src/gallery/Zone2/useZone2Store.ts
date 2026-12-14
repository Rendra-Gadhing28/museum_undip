import { create } from 'zustand'
import type { SelectedExhibit } from '../Zone1/types'
import { ZONE2_START_POSITION } from './layout'
import { ZONE2_PORTAL_DOORS, type Zone2RoomId } from './subRooms'
import { getPersistedMuseumState } from '../shared/sessionTimeout'

interface Zone2StoreState {
  selectedExhibit: SelectedExhibit | null
  activeRoomId: Zone2RoomId | null
  spawnPosition: [number, number, number]
  spawnYaw: number
  resetSignal: number
  targetPosition: [number, number, number] | null
  isNearDirectory: boolean

  setSelectedExhibit: (exhibit: SelectedExhibit | null) => void
  setActiveRoomId: (roomId: Zone2RoomId | null) => void
  setSpawnPosition: (pos: [number, number, number]) => void
  setSpawnYaw: (yaw: number) => void
  incrementResetSignal: () => void
  setTargetPosition: (pos: [number, number, number] | null) => void
  setIsNearDirectory: (near: boolean) => void
}

function getInitialZone2Persisted() {
  const initialSaved = getPersistedMuseumState()
  const isRestoringZone2 = initialSaved?.zone === 'zone2'
  const restoredRoomId =
    isRestoringZone2 &&
    initialSaved?.zone2RoomId &&
    ZONE2_PORTAL_DOORS.some((p) => p.id === initialSaved.zone2RoomId)
      ? (initialSaved.zone2RoomId as Zone2RoomId)
      : null
  const spawnPosition: [number, number, number] =
    isRestoringZone2 && initialSaved?.position ? initialSaved.position : ZONE2_START_POSITION
  const spawnYaw = isRestoringZone2 && initialSaved?.yaw !== undefined ? initialSaved.yaw : Math.PI
  return { restoredRoomId, spawnPosition, spawnYaw }
}

const initialPersisted = getInitialZone2Persisted()

export const useZone2Store = create<Zone2StoreState>((set) => ({
  selectedExhibit: null,
  activeRoomId: initialPersisted.restoredRoomId,
  spawnPosition: initialPersisted.spawnPosition,
  spawnYaw: initialPersisted.spawnYaw,
  resetSignal: 0,
  targetPosition: null,
  isNearDirectory: false,

  setSelectedExhibit: (selectedExhibit) => set({ selectedExhibit }),
  setActiveRoomId: (activeRoomId) => set({ activeRoomId }),
  setSpawnPosition: (spawnPosition) => set({ spawnPosition }),
  setSpawnYaw: (spawnYaw) => set({ spawnYaw }),
  incrementResetSignal: () => set((s) => ({ resetSignal: s.resetSignal + 1 })),
  setTargetPosition: (targetPosition) => set({ targetPosition }),
  setIsNearDirectory: (isNearDirectory) => set({ isNearDirectory }),
}))
