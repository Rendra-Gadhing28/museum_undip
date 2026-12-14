import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { useGraphicsQuality } from '../graphics'
import { ATRIUM_HDRI_URL, environmentCache } from '../runtime'

interface MuseumHDRIEnvironmentProps {
  /** Intensitas pencahayaan IBL dari HDRI (Default 0.72 untuk keseimbangan museum hangat) */
  intensity?: number
  /** Rotasi Y lingkungan dalam radian untuk menyelaraskan arah cahaya jendela HDRI */
  rotationY?: number
  /** Whether the parent scene is currently active */
  active?: boolean
}

/**
 * MuseumHDRIEnvironment
 * Memuat tekstur HDRI RGBE (.hdr) 1K yang telah di-bake ke PMREM sekali di preloader.
 * Menyediakan Image-Based Lighting (IBL) fisik realistis untuk material marmer, emas, kayu, dan kaca.
 */
export function MuseumHDRIEnvironment({
  intensity = 0.72,
  rotationY = -Math.PI / 3,
  active = true,
}: MuseumHDRIEnvironmentProps) {
  const { gl, scene } = useThree()
  const { isLowQuality } = useGraphicsQuality()

  useEffect(() => {
    if (isLowQuality || !active) {
      return
    }

    let isMounted = true
    void environmentCache
      .loadHdrPMREM(gl, ATRIUM_HDRI_URL)
      .then((pmremTex) => {
        if (!isMounted) return
        scene.environment = pmremTex
        scene.environmentIntensity = intensity
        scene.environmentRotation.set(0, rotationY, 0)
      })
      .catch((err) => {
        console.warn('Info: HDRI loading fallback to baked sky / gallery ambient:', err)
      })

    return () => {
      isMounted = false
      scene.environment = null
      scene.environmentIntensity = 1
    }
  }, [intensity, isLowQuality, rotationY, gl, scene, active])

  useEffect(() => {
    if (!isLowQuality && active && scene.environment) {
      scene.environmentIntensity = intensity
      scene.environmentRotation.set(0, rotationY, 0)
    }
  }, [intensity, isLowQuality, rotationY, scene, active])

  return null
}
