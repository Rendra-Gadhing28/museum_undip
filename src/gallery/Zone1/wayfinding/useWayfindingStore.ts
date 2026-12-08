import { create } from 'zustand'
import type { Zone1RoomId } from '../subRooms'

export const ZONE1_WAYFINDING_SEQUENCE: Zone1RoomId[] = [
  'yayasan-pendiri',
  'penegerian-soekarno',
  'rektorat-pimpinan',
  'pembangunan-kampus',
  'muladi-dome',
]

const VISITED_STORAGE_KEY = 'undip_z1_wayfinding_visited'

function readInitialVisited(): Zone1RoomId[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.sessionStorage.getItem(VISITED_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id): id is Zone1RoomId =>
      ZONE1_WAYFINDING_SEQUENCE.includes(id as Zone1RoomId),
    )
  } catch {
    return []
  }
}

function persistVisited(visited: Zone1RoomId[]) {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(VISITED_STORAGE_KEY, JSON.stringify(visited))
  } catch {
    // Ignore storage restriction errors
  }
}

export interface WayfindingState {
  tutorialStarted: boolean
  visitedRooms: Zone1RoomId[]
  activeRoomId: Zone1RoomId | null
  justCompletedAll: boolean
  startTutorial: () => void
  enterRoom: (roomId: Zone1RoomId) => void
  exitRoom: () => void
  dismissCompletion: () => void
}

export const useWayfindingStore = create<WayfindingState>((set, get) => ({
  tutorialStarted: false,
  visitedRooms: readInitialVisited(),
  activeRoomId: null,
  justCompletedAll: false,

  startTutorial: () => {
    if (!get().tutorialStarted) {
      set({ tutorialStarted: true })
    }
  },

  enterRoom: (roomId: Zone1RoomId) => {
    const prev = get().visitedRooms
    const nextVisited = prev.includes(roomId) ? prev : [...prev, roomId]
    persistVisited(nextVisited)
    set({
      activeRoomId: roomId,
      visitedRooms: nextVisited,
      justCompletedAll: false,
    })
  },

  exitRoom: () => {
    const { visitedRooms } = get()
    const allVisited = ZONE1_WAYFINDING_SEQUENCE.every((id) => visitedRooms.includes(id))
    set({
      activeRoomId: null,
      justCompletedAll: allVisited,
    })
  },

  dismissCompletion: () => {
    set({ justCompletedAll: false })
  },
}))

export function getCurrentTargetRoomId(visitedRooms: Zone1RoomId[]): Zone1RoomId | null {
  for (const id of ZONE1_WAYFINDING_SEQUENCE) {
    if (!visitedRooms.includes(id)) {
      return id
    }
  }
  return null
}
