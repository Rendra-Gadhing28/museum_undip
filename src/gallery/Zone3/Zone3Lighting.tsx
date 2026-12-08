import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js'
import { useGraphicsQuality } from '../graphics'

interface Zone3LightingProps {
  castShadows?: boolean
  isMobile?: boolean
}

let cachedZ3Hdr: THREE.DataTexture | null = null

/**
 * Zone 3 Lighting & Atmosphere — Curved Immersive Heritage Theater
 * - Ambient / Environment: low intensity warm neutral (keeps screen dominant)
 * - HDRI (desktop HIGH quality only): subtle reflections on Marble 014, Travertine, and Brass
 *   (Curved Screen explicitly sets envMapIntensity = 0 so HDRI never reflects on it)
 * - Warm Ceiling Lights: 3000K soft downward illumination
 * - Wall-mounted Spotlights: accent fill on side Timeline & Artifact wings
 */
export function Zone3Lighting({ isMobile = false }: Zone3LightingProps) {
  const { scene } = useThree()
  const { isLowQuality } = useGraphicsQuality()
  const isHigh = !isMobile && !isLowQuality

  useEffect(() => {
    if (!isHigh) {
      scene.environment = null
      return
    }

    let mounted = true
    if (cachedZ3Hdr) {
      cachedZ3Hdr.mapping = THREE.EquirectangularReflectionMapping
      scene.environment = cachedZ3Hdr
      scene.environmentIntensity = 0.28
      return
    }

    const loader = new EXRLoader()
    loader.load(
      '/textures/hdri/zona3_indoor_1k.exr',
      (tex) => {
        if (!mounted) {
          tex.dispose()
          return
        }
        tex.mapping = THREE.EquirectangularReflectionMapping
        cachedZ3Hdr = tex
        scene.environment = tex
        scene.environmentIntensity = 0.28
      },
      undefined,
      () => {
        // Ignore if HDRI fails; scene lights remain sufficient
      },
    )

    return () => {
      mounted = false
      scene.environment = null
    }
  }, [isHigh, scene])

  return (
    <group>
      {/* Low-intensity warm ambient balanced for dark fabric walls & navy floor */}
      <ambientLight color="#fff2de" intensity={0.78} />

      {/* Warm 3000K hemisphere bounce (ceiling ivory to travertine floor) */}
      <hemisphereLight args={['#ffe3b8', '#604735', 0.55]} />

      {/* 3000K Warm Ceiling Key Light angled toward auditorium & stage */}
      <directionalLight position={[0, 8.6, 4.5]} color="#ffe0b2" intensity={0.65} />

      {/* Subtle accent lights for West & East exhibition wings (HIGH quality only) */}
      {isHigh && (
        <>
          <pointLight position={[-9.2, 5.2, -1.5]} color="#fff5e6" intensity={2.2} distance={11} decay={1.6} />
          <pointLight position={[9.2, 5.2, -1.5]} color="#fff5e6" intensity={2.2} distance={11} decay={1.6} />
        </>
      )}
    </group>
  )
}
