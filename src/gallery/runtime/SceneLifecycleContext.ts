import { createContext, useContext, type MutableRefObject } from 'react'
import type * as THREE from 'three'
import type { AvatarGender } from '../shared/RobloxAvatar'
import type { ZoneId } from '../Zone2/types'
import type { museumAudio } from '../audio'

export interface MoveInputState {
  forward: number
  strafe: number
}

export interface RendererStats {
  initCount: number
  contextLossCount: number
  isContextLost: boolean
}

export interface SceneLifecycleContextValue {
  // Zone & Canvas Lifecycle
  currentZone: ZoneId
  isMobile: boolean
  isCanvasReady: boolean
  markCanvasReady: () => void
  resetCanvasReady: () => void
  rendererStats: RendererStats
  registerRendererInit: (gl: THREE.WebGLRenderer) => void
  registerContextLoss: () => void
  registerContextRestore: () => void

  // Global Player & Session State
  selectedAvatar: AvatarGender | null
  hasEnteredMuseum: boolean
  isIntroActive: boolean

  // Persistent InputManager
  moveInputRef: MutableRefObject<MoveInputState>
  draggedRef: MutableRefObject<boolean>

  // Persistent InteractionManager
  hoveredId: string | null
  hoveredRef: MutableRefObject<string | null>
  setHoveredId: (id: string | null) => void
  panelOpenRef: MutableRefObject<boolean>
  setPanelOpen: (open: boolean) => void
  registerPointerMissedHandler: (handler: (() => void) | null) => void
  triggerPointerMissed: () => void

  // Persistent AudioManager reference
  audio: typeof museumAudio
}

export const SceneLifecycleContext = createContext<SceneLifecycleContextValue | null>(null)

export function useSceneLifecycle(): SceneLifecycleContextValue {
  const ctx = useContext(SceneLifecycleContext)
  if (!ctx) {
    throw new Error('useSceneLifecycle must be used within SceneLifecycleProvider')
  }
  return ctx
}
