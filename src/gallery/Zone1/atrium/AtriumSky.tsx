import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { environmentCache } from '../../runtime'

interface AtriumSkyProps {
  active?: boolean
}

/**
 * Physical daylight sky dome baked once via PMREMGenerator.fromScene,
 * applied as scene.background (and fallback scene.environment), with the
 * temporary Sky mesh disposed immediately after baking.
 */
export function AtriumSky({ active = true }: AtriumSkyProps) {
  const { gl, scene } = useThree()

  useEffect(() => {
    if (!active) return
    const skyEnv = environmentCache.getOrBakeSkyPMREM(gl)
    const prevBackground = scene.background
    scene.background = skyEnv
    if (!scene.environment) {
      scene.environment = skyEnv
    }
    return () => {
      scene.background = prevBackground === skyEnv ? null : prevBackground
      if (scene.environment === skyEnv) {
        scene.environment = null
      }
    }
  }, [active, gl, scene])

  return null
}
