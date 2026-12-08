import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js'
import { useGraphicsQuality } from '../graphics'

let cachedZ2Hdr: THREE.DataTexture | null = null

interface Zone2LightingProps {
  isMobile?: boolean
}

/**
 * Zone 2 Lighting — Warm Historical Museum Illumination (3200K–3500K)
 * + Lightweight 1K Indoor HDRI (desktop HIGH quality only) for realistic brass & walnut reflections.
 */
export function Zone2Lighting({ isMobile = false }: Zone2LightingProps) {
  const { scene } = useThree()
  const { isLowQuality } = useGraphicsQuality()
  const isHigh = !isMobile && !isLowQuality

  useEffect(() => {
    if (!isHigh) {
      scene.environment = null
      return
    }

    let mounted = true
    if (cachedZ2Hdr) {
      cachedZ2Hdr.mapping = THREE.EquirectangularReflectionMapping
      scene.environment = cachedZ2Hdr
      scene.environmentIntensity = 0.28
      return
    }

    const loader = new EXRLoader()
    loader.load(
      '/textures/hdri/indoor_heritage_1k.exr',
      (tex) => {
        if (!mounted) {
          tex.dispose()
          return
        }
        tex.mapping = THREE.EquirectangularReflectionMapping
        cachedZ2Hdr = tex
        scene.environment = tex
        scene.environmentIntensity = 0.28
      },
      undefined,
      () => {},
    )

    return () => {
      mounted = false
      scene.environment = null
    }
  }, [isHigh, scene])

  return (
    <group>
      {/* Warm neutral ambient (approx. 3400K) */}
      <ambientLight color="#fff6ea" intensity={1.55} />
      {/* Hemisphere bounce: warm ivory ceiling to warm limestone floor */}
      <hemisphereLight args={['#fff8ee', '#b8a892', 0.85]} />
      {/* Soft architectural key light */}
      <directionalLight position={[5, 11, 6]} color="#fff3e0" intensity={0.75} />
      {/* Subtle fill from opposite diagonal to keep all 5 portals clearly visible */}
      <directionalLight position={[-6, 9, -5]} color="#f7ecdc" intensity={0.45} />
    </group>
  )
}
