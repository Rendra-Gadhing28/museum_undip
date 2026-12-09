import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import { ZONE1_PORTAL_DOORS } from '../subRooms'

interface AtriumLightingProps {
  castShadows?: boolean
  isMobile?: boolean
  isMediumQuality?: boolean
  isLowQuality?: boolean
}

let rectAreaInitDone = false

/**
 * AtriumLighting — 5-Layer Architectural Museum Lighting System
 * Phase 06 (O2+O3+O5): Consolidated 4 cornice RectAreaLights -> 2 wider strips,
 * and added 3-tier quality scaling (High / Medium / Low) without sacrificing the
 * daylight/warm-museum balance.
 */
export function AtriumLighting({
  castShadows = true,
  isMobile = false,
  isMediumQuality = false,
  isLowQuality = false,
}: AtriumLightingProps) {
  const isHighTier = !isLowQuality && !isMediumQuality && !isMobile

  const sunLightRef = useRef<THREE.DirectionalLight>(null)
  const statueKeyLightRef = useRef<THREE.SpotLight>(null)
  const statueRimLightRef = useRef<THREE.SpotLight>(null)
  const stairLeftLightRef = useRef<THREE.SpotLight>(null)
  const stairRightLightRef = useRef<THREE.SpotLight>(null)

  const sunTargetRef = useRef<THREE.Object3D>(null)
  const statueKeyTargetRef = useRef<THREE.Object3D>(null)
  const statueRimTargetRef = useRef<THREE.Object3D>(null)
  const stairLeftTargetRef = useRef<THREE.Object3D>(null)
  const stairRightTargetRef = useRef<THREE.Object3D>(null)

  const skyFillFrontRef = useRef<THREE.RectAreaLight>(null)
  const skyFillBackRef = useRef<THREE.RectAreaLight>(null)
  const coveLeftRef = useRef<THREE.RectAreaLight>(null)
  const coveRightRef = useRef<THREE.RectAreaLight>(null)

  const sunShadowSize: [number, number] = isMobile
    ? [1024, 1024]
    : isMediumQuality
      ? [2048, 2048]
      : [4096, 4096]

  useEffect(() => {
    if (!rectAreaInitDone) {
      RectAreaLightUniformsLib.init()
      rectAreaInitDone = true
    }
    if (sunLightRef.current && sunTargetRef.current) {
      sunLightRef.current.target = sunTargetRef.current
      if (sunLightRef.current.shadow.map) {
        sunLightRef.current.shadow.map.dispose()
        sunLightRef.current.shadow.map = null
      }
      sunLightRef.current.shadow.needsUpdate = true
    }
    if (statueKeyLightRef.current && statueKeyTargetRef.current) statueKeyLightRef.current.target = statueKeyTargetRef.current
    if (statueRimLightRef.current && statueRimTargetRef.current) statueRimLightRef.current.target = statueRimTargetRef.current
    if (stairLeftLightRef.current && stairLeftTargetRef.current) stairLeftLightRef.current.target = stairLeftTargetRef.current
    if (stairRightLightRef.current && stairRightTargetRef.current) stairRightLightRef.current.target = stairRightTargetRef.current

    skyFillFrontRef.current?.lookAt(0, 0, 14)
    skyFillBackRef.current?.lookAt(0, 0, -6)
    coveLeftRef.current?.lookAt(-4, 21, 5.5)
    coveRightRef.current?.lookAt(4, 21, 5.5)
  }, [isHighTier, isMediumQuality, isLowQuality])

  return (
    <group name="AtriumLighting">
      <object3D ref={sunTargetRef} position={[0, 0, 2]} />
      <object3D ref={statueKeyTargetRef} position={[0, 2.2, -8.0]} />
      <object3D ref={statueRimTargetRef} position={[0, 2.2, -8.0]} />
      <object3D ref={stairLeftTargetRef} position={[-6.5, 0.8, -7.2]} />
      <object3D ref={stairRightTargetRef} position={[6.5, 0.8, -7.2]} />

      {/* LAYER 1: NATURAL DAYLIGHT (5400–6200K) */}
      <directionalLight
        key={`sun-${sunShadowSize[0]}`}
        ref={sunLightRef}
        position={[18, 42, 8]}
        color="#fff5e8"
        intensity={isLowQuality ? 1.55 : 1.85}
        castShadow={castShadows && !isLowQuality}
        shadow-mapSize={sunShadowSize}
        shadow-camera-near={5.0}
        shadow-camera-far={75.0}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={36}
        shadow-camera-bottom={-30}
        shadow-bias={-0.00018}
        shadow-normalBias={0.024}
      />

      {!isLowQuality && !isMobile && (
        <>
          <rectAreaLight ref={skyFillFrontRef} position={[0, 20.8, 14]} width={10} height={18} color="#e8f1ff" intensity={2.2} />
          <rectAreaLight ref={skyFillBackRef} position={[0, 20.8, -6]} width={10} height={18} color="#e8f1ff" intensity={2.2} />
        </>
      )}

      {/* LAYER 2: ENVIRONMENTAL & AMBIENT */}
      <hemisphereLight args={['#eef4ff', '#cfc2ad', isLowQuality ? 0.68 : 0.38]} />
      <ambientLight color="#fff8ee" intensity={isLowQuality ? 0.58 : 0.18} />

      {/* LAYER 3: ARCHITECTURAL INDIRECT FILL (Consolidated 2 Cornice RectAreaLights on High) */}
      {isHighTier && (
        <>
          <rectAreaLight ref={coveLeftRef} position={[-10.2, 14.7, 5.5]} width={44} height={1.4} color="#fff0db" intensity={1.7} />
          <rectAreaLight ref={coveRightRef} position={[10.2, 14.7, 5.5]} width={44} height={1.4} color="#fff0db" intensity={1.7} />
          <pointLight position={[-16.5, 4.4, 18.0]} color="#fff3e2" intensity={1.3} distance={18} decay={2} />
          <pointLight position={[16.5, 4.4, 18.0]} color="#fff3e2" intensity={1.3} distance={18} decay={2} />
        </>
      )}
      {!isLowQuality && !isMobile && (
        <>
          <pointLight position={[-8.0, 3.8, -17.5]} color="#fff1de" intensity={1.4} distance={16} decay={2} />
          <pointLight position={[8.0, 3.8, -17.5]} color="#fff1de" intensity={1.4} distance={16} decay={2} />
        </>
      )}

      {/* LAYER 4: DECORATIVE PRACTICALS (2750–2950K) */}
      {!isLowQuality && (
        <>
          {[20.0, 4.0, -10.0].map((cz) => (
            <pointLight key={`chand-light-${cz}`} position={[0, 13.6, cz]} color="#ffdcb5" intensity={4.5} distance={28} decay={2} />
          ))}
          {isHighTier &&
            ZONE1_PORTAL_DOORS.map((portal) => {
              const inwardX = portal.wall === 'left' ? 1.15 : -1.15
              return (
                <pointLight
                  key={`portal-sc-light-${portal.id}`}
                  position={[portal.position[0] + inwardX, portal.position[1] + 3.1, portal.position[2]]}
                  color="#ffdab0"
                  intensity={1.8}
                  distance={9}
                  decay={2}
                />
              )
            })}
        </>
      )}

      {/* LAYER 5: MONUMENT & STAIRCASE FOCAL ACCENTS */}
      <spotLight
        ref={statueKeyLightRef}
        position={[5.5, 11.5, -2.5]}
        color="#fff1de"
        intensity={14}
        angle={0.42}
        penumbra={0.65}
        decay={1.5}
        castShadow={castShadows && !isLowQuality}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0002}
      />
      {isHighTier && (
        <>
          <spotLight ref={statueRimLightRef} position={[-5.0, 9.5, -12.0]} color="#ffe8c8" intensity={7} angle={0.45} penumbra={0.7} decay={1.5} />
          <spotLight ref={stairLeftLightRef} position={[-7.2, 4.2, -5.0]} color="#ffe3be" intensity={5} angle={0.55} penumbra={0.7} decay={1.6} />
          <spotLight ref={stairRightLightRef} position={[7.2, 4.2, -5.0]} color="#ffe3be" intensity={5} angle={0.55} penumbra={0.7} decay={1.6} />
        </>
      )}
    </group>
  )
}
