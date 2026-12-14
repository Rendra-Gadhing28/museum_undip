import { create } from 'zustand'
import { ZONE3_START_POSITION } from './layout'
import { getPersistedMuseumState } from '../shared/sessionTimeout'
import type { VideoPlaybackState } from './components/CurvedProjectionScreen'

export interface Zone3PlaybackCommand {
  action: 'play' | 'pause' | 'restart' | 'seek' | 'mute' | 'unmute'
  value?: number
  nonce: number
}

interface Zone3StoreState {
  initialSpawnPos: [number, number, number]
  initialSpawnYaw: number
  selectedItem: any | null
  resetSignal: number
  toggleSitSignal: number
  targetPosition: [number, number, number] | null
  isNearDirectory: boolean
  seatState: { canSit: boolean; isSeated: boolean }
  kioskOpen: boolean
  kioskPeriod: '1956–1961' | '1962–1979' | '1980–1995'
  playbackState: VideoPlaybackState
  playbackCommand: Zone3PlaybackCommand | null

  setSelectedItem: (item: any | null) => void
  incrementResetSignal: () => void
  incrementToggleSitSignal: () => void
  setTargetPosition: (pos: [number, number, number] | null) => void
  setIsNearDirectory: (near: boolean) => void
  setSeatState: (seatState: { canSit: boolean; isSeated: boolean }) => void
  setKioskOpen: (open: boolean) => void
  setKioskPeriod: (period: '1956–1961' | '1962–1979' | '1980–1995') => void
  setPlaybackState: (state: VideoPlaybackState) => void
  sendPlaybackCommand: (
    action: 'play' | 'pause' | 'restart' | 'seek' | 'mute' | 'unmute',
    value?: number,
  ) => void
}

function getInitialZone3Persisted() {
  const initialSaved = getPersistedMuseumState()
  const isRestoringZone3 = initialSaved?.zone === 'zone3'
  const initialSpawnPos: [number, number, number] =
    isRestoringZone3 && initialSaved?.position ? initialSaved.position : ZONE3_START_POSITION
  const initialSpawnYaw =
    isRestoringZone3 && initialSaved?.yaw !== undefined ? initialSaved.yaw : Math.PI
  return { initialSpawnPos, initialSpawnYaw }
}

const initialPersisted = getInitialZone3Persisted()

export const useZone3Store = create<Zone3StoreState>((set) => ({
  initialSpawnPos: initialPersisted.initialSpawnPos,
  initialSpawnYaw: initialPersisted.initialSpawnYaw,
  selectedItem: null,
  resetSignal: 0,
  toggleSitSignal: 0,
  targetPosition: null,
  isNearDirectory: false,
  seatState: { canSit: false, isSeated: false },
  kioskOpen: false,
  kioskPeriod: '1956–1961',
  playbackState: {
    isPlaying: false,
    isMuted: false,
    currentTime: 0,
    duration: 0,
    hasStarted: false,
    hasError: false,
  },
  playbackCommand: null,

  setSelectedItem: (selectedItem) => set({ selectedItem }),
  incrementResetSignal: () => set((s) => ({ resetSignal: s.resetSignal + 1 })),
  incrementToggleSitSignal: () => set((s) => ({ toggleSitSignal: s.toggleSitSignal + 1 })),
  setTargetPosition: (targetPosition) => set({ targetPosition }),
  setIsNearDirectory: (isNearDirectory) => set({ isNearDirectory }),
  setSeatState: (seatState) => set({ seatState }),
  setKioskOpen: (kioskOpen) => set({ kioskOpen }),
  setKioskPeriod: (kioskPeriod) => set({ kioskPeriod }),
  setPlaybackState: (playbackState) => set({ playbackState }),
  sendPlaybackCommand: (action, value) =>
    set((s) => ({
      playbackCommand: {
        action,
        value,
        nonce: (s.playbackCommand?.nonce ?? 0) + 1,
      },
    })),
}))
