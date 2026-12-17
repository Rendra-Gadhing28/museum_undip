import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type * as THREE from 'three'
import type { AvatarGender } from '../shared/RobloxAvatar'
import type { ZoneId } from '../Zone2/types'
import { museumAudio } from '../audio'
import { useGraphicsQuality } from '../graphics'
import {
  SceneLifecycleContext,
  type MoveInputState,
  type RendererStats,
  type SceneLifecycleContextValue,
} from './SceneLifecycleContext'
import { sceneResidencyManager } from './SceneResidencyManager'
import { progressiveLoader } from './ProgressiveLoader'
import { assetLoaderPipeline } from './AssetLoaderPipeline'
import { isDebugHudEnabled, markLoadStage, recordWebGLContextEvent, setTelemetryContext } from './sentryMonitor'

const checkIsMobile = () =>
  typeof window !== 'undefined' &&
  (window.innerWidth <= 820 ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches))

interface SceneLifecycleProviderProps {
  currentZone: ZoneId
  selectedAvatar: AvatarGender | null
  hasEnteredMuseum: boolean
  isIntroActive: boolean
  onCanvasReady?: () => void
  children: ReactNode
}

/**
 * SceneLifecycleProvider
 * Persistent application-level runtime provider holding:
 * - WebGLRenderer / Canvas lifecycle telemetry (single init verification)
 * - Global InputManager refs (moveInputRef, draggedRef)
 * - Global InteractionManager refs & cursor state (hoveredId, panelOpenRef, pointerMissed)
 * - Global AudioManager singleton reference
 * - Responsive mobile detection
 *
 * Lives above <Canvas> and outside room/zone subtrees so room & zone transitions
 * never reset global providers or recreate input/interaction subscriptions.
 */
export function SceneLifecycleProvider({
  currentZone,
  selectedAvatar,
  hasEnteredMuseum,
  isIntroActive,
  onCanvasReady,
  children,
}: SceneLifecycleProviderProps) {
  const { quality } = useGraphicsQuality()
  const [isMobile, setIsMobile] = useState(checkIsMobile)
  const [isCanvasReady, setIsCanvasReady] = useState(false)
  const [hoveredState, setHoveredState] = useState<{ zone: ZoneId; id: string | null }>({
    zone: currentZone,
    id: null,
  })
  const [rendererStats, setRendererStats] = useState<RendererStats>({
    initCount: 0,
    contextLossCount: 0,
    isContextLost: false,
  })

  const hoveredId = hoveredState.zone === currentZone ? hoveredState.id : null
  const moveInputRef = useRef<MoveInputState>({ forward: 0, strafe: 0 })
  const draggedRef = useRef(false)
  const hoveredRef = useRef<string | null>(null)
  const panelOpenRef = useRef(false)
  const pointerMissedHandlerRef = useRef<(() => void) | null>(null)
  const rendererInstanceRef = useRef<THREE.WebGLRenderer | null>(null)

  useEffect(() => {
    const check = () => setIsMobile(checkIsMobile())
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    hoveredRef.current = hoveredId
    document.body.style.cursor = hoveredId ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [hoveredId])

  useEffect(() => {
    sceneResidencyManager.setQuality(quality)
    progressiveLoader.setQualityConcurrency(quality)
  }, [quality])

  useEffect(() => {
    const timer = window.setInterval(() => {
      sceneResidencyManager.enforceBudget()
    }, 5000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    panelOpenRef.current = false
    setTelemetryContext({ zone: currentZone, tier: quality })
  }, [currentZone, quality])

  useEffect(() => {
    if (hasEnteredMuseum && isCanvasReady) {
      const id = window.requestAnimationFrame(() => markLoadStage('first_stable'))
      return () => window.cancelAnimationFrame(id)
    }
  }, [hasEnteredMuseum, isCanvasReady])

  const markCanvasReady = useCallback(() => {
    setIsCanvasReady(true)
    onCanvasReady?.()
  }, [onCanvasReady])

  const resetCanvasReady = useCallback(() => {
    setIsCanvasReady(false)
  }, [])

  const registerRendererInit = useCallback(
    (gl: THREE.WebGLRenderer) => {
      sceneResidencyManager.setRenderer(gl)
      assetLoaderPipeline.initWithRenderer(gl, {
        skipHdriPreload: isMobile || quality === 'low',
      })
      if (rendererInstanceRef.current === gl) return
    rendererInstanceRef.current = gl
    setRendererStats((prev) => {
      const next = {
        ...prev,
        initCount: prev.initCount + 1,
        isContextLost: false,
      }
      if (typeof window !== 'undefined' && isDebugHudEnabled()) {
        ;(window as unknown as Record<string, unknown>).__MUSEUM_RUNTIME__ = {
          rendererInitCount: next.initCount,
          contextLossCount: next.contextLossCount,
          gl,
        }
      }
      return next
    })
  }, [isMobile, quality])

  const registerContextLoss = useCallback(() => {
    recordWebGLContextEvent('lost')
    setRendererStats((prev) => ({
      ...prev,
      contextLossCount: prev.contextLossCount + 1,
      isContextLost: true,
    }))
  }, [])

  const registerContextRestore = useCallback(() => {
    recordWebGLContextEvent('restored')
    if (rendererInstanceRef.current) {
      assetLoaderPipeline.initWithRenderer(rendererInstanceRef.current, {
        skipHdriPreload: isMobile || quality === 'low',
      })
    }
    sceneResidencyManager.handleContextRestored()
    setRendererStats((prev) => ({
      ...prev,
      isContextLost: false,
    }))
  }, [isMobile, quality])

  const setHoveredId = useCallback(
    (id: string | null) => {
      if (id && id !== hoveredRef.current) {
        museumAudio.playHover()
      }
      hoveredRef.current = id
      setHoveredState({ zone: currentZone, id })
    },
    [currentZone],
  )

  const setPanelOpen = useCallback((open: boolean) => {
    panelOpenRef.current = open
  }, [])

  const registerPointerMissedHandler = useCallback((handler: (() => void) | null) => {
    pointerMissedHandlerRef.current = handler
  }, [])

  const triggerPointerMissed = useCallback(() => {
    pointerMissedHandlerRef.current?.()
  }, [])

  const value = useMemo<SceneLifecycleContextValue>(
    () => ({
      currentZone,
      isMobile,
      isCanvasReady,
      markCanvasReady,
      resetCanvasReady,
      rendererStats,
      registerRendererInit,
      registerContextLoss,
      registerContextRestore,
      selectedAvatar,
      hasEnteredMuseum,
      isIntroActive,
      moveInputRef,
      draggedRef,
      hoveredId,
      hoveredRef,
      setHoveredId,
      panelOpenRef,
      setPanelOpen,
      registerPointerMissedHandler,
      triggerPointerMissed,
      audio: museumAudio,
    }),
    [
      currentZone,
      isMobile,
      isCanvasReady,
      markCanvasReady,
      resetCanvasReady,
      rendererStats,
      registerRendererInit,
      registerContextLoss,
      registerContextRestore,
      selectedAvatar,
      hasEnteredMuseum,
      isIntroActive,
      hoveredId,
      setHoveredId,
      setPanelOpen,
      registerPointerMissedHandler,
      triggerPointerMissed,
    ],
  )

  return (
    <SceneLifecycleContext.Provider value={value}>
      {children}
    </SceneLifecycleContext.Provider>
  )
}
