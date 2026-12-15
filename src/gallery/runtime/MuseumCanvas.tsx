import { Suspense, useEffect, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { ZoneGraphicsController, useGraphicsQuality, type GraphicsQualityMode } from '../graphics'
import { useSceneLifecycle } from './SceneLifecycleContext'

function RendererLifecycleMonitor() {
  const { gl } = useThree()
  const { registerRendererInit, registerContextLoss, registerContextRestore } = useSceneLifecycle()

  useEffect(() => {
    registerRendererInit(gl)
    const canvas = gl.domElement
    const handleLost = (e: Event) => {
      e.preventDefault()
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
  }, [gl, registerRendererInit, registerContextLoss, registerContextRestore])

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
  const { quality, isLowQuality, isMediumQuality, isManualOverride, deviceCeiling, setAutoQuality } =
    useGraphicsQuality()
  const {
    currentZone,
    isMobile,
    isCanvasReady,
    hasEnteredMuseum,
    draggedRef,
    triggerPointerMissed,
    registerRendererInit,
  } = useSceneLifecycle()

  const rank = (m: GraphicsQualityMode) => (m === 'low' ? 0 : m === 'medium' ? 1 : 2)

  return (
    <div
      className={`gr-root${currentZone === 'zone3' ? ' gr-zone3-root' : ''}${isMobile ? ' is-mobile' : ''}`}
    >
      <Canvas
        frameloop={!hasEnteredMuseum && isCanvasReady && currentZone === 'zone1' ? 'demand' : 'always'}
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
        <PerformanceMonitor
          flipflops={3}
          onDecline={() => {
            if (isManualOverride || !hasEnteredMuseum) return
            const next: GraphicsQualityMode | null =
              quality === 'high' ? 'medium' : quality === 'medium' ? 'low' : null
            if (next) setAutoQuality(next)
          }}
          onIncline={() => {
            if (isManualOverride || !hasEnteredMuseum) return
            const next: GraphicsQualityMode | null =
              quality === 'low' ? 'medium' : quality === 'medium' ? 'high' : null
            if (next && rank(next) <= rank(deviceCeiling)) {
              setAutoQuality(next)
            }
          }}
        />
        <ZoneGraphicsController zone={currentZone} />
        <Suspense fallback={null}>{sceneContent}</Suspense>
      </Canvas>

      {overlayContent}
    </div>
  )
}
