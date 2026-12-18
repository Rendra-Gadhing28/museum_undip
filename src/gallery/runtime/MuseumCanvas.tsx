import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ZoneGraphicsController, useGraphicsQuality } from '../graphics'
import { useSceneLifecycle } from './SceneLifecycleContext'

function RendererLifecycleMonitor() {
  const { gl } = useThree()
  const { registerRendererInit, registerContextLoss, registerContextRestore } = useSceneLifecycle()
  const { quality, fallbackToSafeQuality } = useGraphicsQuality()

  useEffect(() => {
    registerRendererInit(gl)
    const canvas = gl.domElement
    const handleLost = (e: Event) => {
      e.preventDefault()
      if (quality !== 'low') {
        fallbackToSafeQuality(true)
      }
      registerContextLoss()
    }
    const handleRestored = () => {
      registerContextRestore()
    }
    canvas.addEventListener('webglcontextlost', handleLost)
    canvas.addEventListener('webglcontextrestored', handleRestored)
    return () => {
      canvas.removeEventListener('webglcontextlost', handleLost)
      canvas.removeEventListener('webglcontextrestored', handleRestored)
    }
  }, [gl, quality, fallbackToSafeQuality, registerRendererInit, registerContextLoss, registerContextRestore])

  return null
}

interface MuseumCanvasProps {
  /** Active 3D zone scene content rendered inside the persistent Canvas */
  sceneContent: ReactNode
  /** Persistent / active zone HUD overlays rendered alongside Canvas */
  overlayContent?: ReactNode
}

/**
 * MuseumCanvas
 * Single persistent React Three Fiber <Canvas> & WebGLRenderer for the entire museum session.
 * Never unmounts when transitioning between Main Atrium and Room 01-05, or across Zone 1-3.
 */
export function MuseumCanvas({ sceneContent, overlayContent }: MuseumCanvasProps) {
  const { isLowQuality, isMediumQuality } = useGraphicsQuality()
  const {
    currentZone,
    isMobile,
    isCanvasReady,
    hasEnteredMuseum,
    draggedRef,
    triggerPointerMissed,
    registerRendererInit,
  } = useSceneLifecycle()

  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  )

  useEffect(() => {
    const onVisibilityChange = () => {
      setIsTabHidden(document.hidden)
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [])

  const activeFrameloop = isTabHidden
    ? 'never'
    : !hasEnteredMuseum && isCanvasReady && currentZone === 'zone1'
      ? 'demand'
      : 'always'

  return (
    <div
      className={`gr-root${currentZone === 'zone3' ? ' gr-zone3-root' : ''}${isMobile ? ' is-mobile' : ''}`}
    >
      <Canvas
        frameloop={activeFrameloop}
        shadows={!isMobile && !isLowQuality}
        dpr={isLowQuality ? [1, 1] : isMobile || isMediumQuality ? [1, 1.25] : [1, 1.5]}
        gl={{
          antialias: !isMobile,
          powerPreference: isMobile ? 'default' : 'high-performance',
          stencil: false,
        }}
        style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true
          registerRendererInit(gl)
        }}
        onPointerDown={() => {
          draggedRef.current = false
        }}
        onPointerMissed={triggerPointerMissed}
      >
        <RendererLifecycleMonitor />
        <ZoneGraphicsController zone={currentZone} />
        <Suspense fallback={null}>{sceneContent}</Suspense>
      </Canvas>

      {overlayContent}
    </div>
  )
}
