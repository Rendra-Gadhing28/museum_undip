import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { getQualityPreset } from '../../graphics/zoneGfxConfig'

interface AtriumLightingProps {
  castShadows?: boolean
  isMobile?: boolean
  isMediumQuality?: boolean
  isLowQuality?: boolean
  isPreviewMode?: boolean
}

/**
 * AtriumLighting — Consolidated 7-Light Architectural Museum Lighting System (Fase 1)
 * - Total 7 light tetap konstan di semua tier (High / Medium / Low) tanpa mount/unmount:
 *   1 directionalLight (sun, 2048² shadow), 1 hemisphereLight, 1 ambientLight,
 *   1 spotLight (statue key), dan 3 pointLight fill strategis.
 * - 4 RectAreaLight diganti dengan strip emissive di ArchitecturalCornice + HDRI environment.
 * - Point light chandelier & sconce diganti oleh bulb emissive pada masing-masing fixture.
 */
export function AtriumLighting({
  castShadows = true,
  isMobile = false,
  isMediumQuality = false,
  isLowQuality = false,
  isPreviewMode = false,
}: AtriumLightingProps) {
  const sunLightRef = useRef<THREE.DirectionalLight>(null)
  const statueKeyLightRef = useRef<THREE.SpotLight>(null)

  const sunTargetRef = useRef<THREE.Object3D>(null)
  const statueKeyTargetRef = useRef<THREE.Object3D>(null)

  const preset = getQualityPreset(isLowQuality ? 'low' : isMediumQuality ? 'medium' : 'high')
  const sunDim = isMobile ? Math.min(preset.sunShadowMapSize, 1024) : preset.sunShadowMapSize
  const spotDim = isMobile ? Math.min(preset.spotShadowMapSize, 512) : preset.spotShadowMapSize
  const sunShadowSize: [number, number] = [sunDim, sunDim]
  const spotShadowSize: [number, number] = [spotDim, spotDim]
  const fillScale = isLowQuality ? 0 : isMediumQuality || isMobile ? 0.9 : 1.0

  useEffect(() => {
    if (sunLightRef.current && sunTargetRef.current) {
      sunLightRef.current.target = sunTargetRef.current
      if (sunLightRef.current.shadow.map) {
        sunLightRef.current.shadow.map.dispose()
        sunLightRef.current.shadow.map = null
      }
      sunLightRef.current.shadow.needsUpdate = true
    }
    if (statueKeyLightRef.current && statueKeyTargetRef.current) {
      statueKeyLightRef.current.target = statueKeyTargetRef.current
    }
  }, [isMediumQuality, isLowQuality, isMobile])

  return (
    <group name="AtriumLighting">
      <object3D ref={sunTargetRef} position={[0, 0, 2]} />
      <object3D ref={statueKeyTargetRef} position={[0, 2.2, -8.0]} />

      {!isPreviewMode && (
        <>
          {/* 1. NATURAL DAYLIGHT SUN (2048² desktop, 1024² mobile) */}
          <directionalLight
            key={`sun-${sunShadowSize[0]}`}
            ref={sunLightRef}
            position={[18, 42, 8]}
            color="#fff5e8"
            intensity={isLowQuality ? 1.55 : 1.85}
            castShadow={castShadows && !isLowQuality}
            shadow-mapSize={sunShadowSize}
            shadow-camera-near={10.0}
            shadow-camera-far={66.0}
            shadow-camera-left={-24}
            shadow-camera-right={24}
            shadow-camera-top={34}
            shadow-camera-bottom={-24}
            shadow-bias={-0.00018}
            shadow-normalBias={0.024}
          />

          {/* 2 & 3. ENVIRONMENTAL & AMBIENT */}
          <hemisphereLight args={['#eef4ff', '#cfc2ad', isLowQuality ? 0.68 : 0.48]} />
          <ambientLight color="#fff8ee" intensity={isLowQuality ? 0.58 : 0.22} />
        </>
      )}

      {/* 4. MONUMENT FOCAL KEY SPOT */}
      <spotLight
        ref={statueKeyLightRef}
        position={[5.5, 11.5, -2.5]}
        color="#fff1de"
        intensity={14 * fillScale}
        angle={0.42}
        penumbra={0.65}
        decay={1.5}
        castShadow={castShadows && !isLowQuality}
        shadow-mapSize={spotShadowSize}
        shadow-bias={-0.0002}
      />

      {/* 5, 6, 7. STRATEGIC WARM ARCHITECTURAL FILL POINTS (konstan di semua tier) */}
      <pointLight
        position={[0, 10.5, 18.0]}
        color="#ffe8c8"
        intensity={2.8 * fillScale}
        distance={30}
        decay={2}
      />
      <pointLight
        position={[-8.0, 4.2, -15.0]}
        color="#fff1de"
        intensity={2.0 * fillScale}
        distance={22}
        decay={2}
      />
      <pointLight
        position={[8.0, 4.2, -15.0]}
        color="#fff1de"
        intensity={2.0 * fillScale}
        distance={22}
        decay={2}
      />
    </group>
  )
}
