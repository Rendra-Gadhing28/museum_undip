import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { useGraphicsQuality } from '../graphics'
import { ZONE2_HDRI_URL, environmentCache } from '../runtime'

interface Zone2LightingProps {
  isMobile?: boolean
}

/**
 * Zone 2 Lighting — Warm Historical Museum Illumination (3200K–3500K)
 * + Lightweight 512px Indoor HDRI PMREM (desktop HIGH quality only) for brass & walnut reflections.
 */
export function Zone2Lighting({ isMobile = false }: Zone2LightingProps) {
  const { gl, scene } = useThree()
  const { isLowQuality } = useGraphicsQuality()
  const isHigh = !isMobile && !isLowQuality

  useEffect(() => {
    if (!isHigh) {
      scene.environment = null
      return
    }

    let mounted = true
    void environmentCache
      .loadHdrPMREM(gl, ZONE2_HDRI_URL)
      .then((pmremTex) => {
        if (!mounted) return
        scene.environment = pmremTex
        scene.environmentIntensity = 0.28
      })
      .catch(() => {})

    return () => {
      mounted = false
      scene.environment = null
    }
  }, [isHigh, gl, scene])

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
