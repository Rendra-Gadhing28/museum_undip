import { useEffect, useState } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js'

let cachedExrTexture: THREE.DataTexture | null = null

interface MuseumHDRIEnvironmentProps {
  /** Intensitas pencahayaan IBL dari HDRI (Default 0.72 untuk keseimbangan museum hangat) */
  intensity?: number
  /** Rotasi Y lingkungan dalam radian untuk menyelaraskan arah cahaya jendela HDRI */
  rotationY?: number
}

/**
 * MuseumHDRIEnvironment
 * Memuat tekstur 32-bit float HDRI 'sculpture_exhibition_2k.exr' dari Poly Haven / ambientCG.
 * Menyediakan Image-Based Lighting (IBL) fisik realistis untuk material marmer, emas, kayu, dan kaca.
 */
export function MuseumHDRIEnvironment({
  intensity = 0.72,
  rotationY = -Math.PI / 3,
}: MuseumHDRIEnvironmentProps) {
  const { scene } = useThree()
  const [, setLoaded] = useState(Boolean(cachedExrTexture))

  useEffect(() => {
    let isMounted = true

    if (cachedExrTexture) {
      cachedExrTexture.mapping = THREE.EquirectangularReflectionMapping
      scene.environment = cachedExrTexture
      scene.environmentIntensity = intensity
      scene.environmentRotation.set(0, rotationY, 0)
      setLoaded(true)
      return
    }

    const loader = new EXRLoader()
    loader.load(
      '/textures/hdri/sculpture_exhibition_2k.exr',
      (texture) => {
        if (!isMounted) return
        texture.mapping = THREE.EquirectangularReflectionMapping
        cachedExrTexture = texture
        scene.environment = texture
        scene.environmentIntensity = intensity
        scene.environmentRotation.set(0, rotationY, 0)
        setLoaded(true)
      },
      undefined,
      (err) => {
        console.warn('Info: HDRI EXR loading fallback to warm gallery ambient:', err)
      },
    )

    return () => {
      isMounted = false
    }
  }, [intensity, rotationY, scene])

  useEffect(() => {
    if (scene.environment) {
      scene.environmentIntensity = intensity
      scene.environmentRotation.set(0, rotationY, 0)
    }
  }, [intensity, rotationY, scene])

  return null
}
