import { Suspense, useMemo } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { assetLoaderPipeline, PILOT_ASSET_CATALOG } from '../runtime'

interface MuseumClockProps {
  position?: [number, number, number]
  rotationY?: number
  scale?: number
}

const CLOCK_GLB_URL = PILOT_ASSET_CATALOG['atrium-clock'].url

function ClockModel({ scale = 2.4 }: { scale: number }) {
  const { scene } = useGLTF(
    CLOCK_GLB_URL,
    false,
    undefined,
    assetLoaderPipeline.configureGLTFLoader,
  )

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true
        child.receiveShadow = true
      }
    })
    return clone
  }, [scene])

  // bboxMin.y ~ -0.5002, so offset Y by 0.5002 * scale to sit flush on floor y=0
  return (
    <primitive
      object={clonedScene}
      dispose={null}
      position={[0, 0.5002 * scale, 0]}
      scale={scale}
    />
  )
}

/**
 * Jam Antik Museum (jam.glb) untuk interior Central Orientation Hall.
 */
export function MuseumClock({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 2.4,
}: MuseumClockProps) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Suspense fallback={null}>
        <ClockModel scale={scale} />
      </Suspense>
    </group>
  )
}

useGLTF.preload(CLOCK_GLB_URL, false, undefined, assetLoaderPipeline.configureGLTFLoader)
