import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Sky } from 'three/examples/jsm/objects/Sky.js'

/**
 * Physical daylight sky dome visible through the vaulted skylight and front fanlight.
 * Sun direction matches AtriumLighting's primary 65° ESE directional light.
 * Disposes geometry and shader material cleanly on unmount.
 */
export function AtriumSky() {
  const skyObj = useMemo(() => {
    const sky = new Sky()
    sky.scale.setScalar(450)
    const uniforms = sky.material.uniforms
    uniforms.turbidity.value = 3.6
    uniforms.rayleigh.value = 1.1
    uniforms.mieCoefficient.value = 0.004
    uniforms.mieDirectionalG.value = 0.82
    const sunPos = new THREE.Vector3(18, 42, 8).normalize()
    uniforms.sunPosition.value.copy(sunPos)
    return sky
  }, [])

  useEffect(() => {
    return () => {
      skyObj.geometry.dispose()
      if (Array.isArray(skyObj.material)) {
        skyObj.material.forEach((m) => m.dispose())
      } else {
        skyObj.material.dispose()
      }
    }
  }, [skyObj])

  return <primitive object={skyObj} />
}
