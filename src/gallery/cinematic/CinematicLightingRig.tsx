/**
 * CinematicLightingRig — Temporary Warm Soft Lighting Overlay
 *
 * Mounts strictly during active Room 1-5 cinematic playback (`active === true`).
 * Never mutates existing room lights, casts zero duplicate shadow maps,
 * adapts to High / Medium / Low quality presets, and restores exposure on exit.
 */

import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import type * as THREE from 'three'
import type { Zone1RoomId } from '../Zone1/subRooms'
import { useGraphicsQuality } from '../graphics'
import { useSceneLifecycle } from '../runtime'
import { CINEMATIC_LIGHTING_PROFILES } from './lightingProfiles'

interface CinematicLightingRigProps {
  active: boolean
  roomId: Zone1RoomId | null
}

export function CinematicLightingRig({ active, roomId }: CinematicLightingRigProps) {
  const { gl } = useThree()
  const { isLowQuality, isMediumQuality } = useGraphicsQuality()
  const { isMobile } = useSceneLifecycle()

  const keyRef = useRef<THREE.DirectionalLight>(null)
  const keyTargetRef = useRef<THREE.Object3D>(null)
  const accentRef = useRef<THREE.SpotLight>(null)
  const accentTargetRef = useRef<THREE.Object3D>(null)

  const profile = roomId ? CINEMATIC_LIGHTING_PROFILES[roomId] : null
  const isLowTier = isLowQuality || isMobile
  const isHighTier = !isLowTier && !isMediumQuality

  useEffect(() => {
    if (!active || !profile) return

    const prevExposure = gl.toneMappingExposure
    gl.toneMappingExposure = Math.max(0.8, prevExposure + profile.exposureDelta)

    return () => {
      gl.toneMappingExposure = prevExposure
    }
  }, [active, profile, gl])

  useEffect(() => {
    if (!active || !profile) return
    if (keyRef.current && keyTargetRef.current) {
      keyRef.current.target = keyTargetRef.current
    }
    if (accentRef.current && accentTargetRef.current) {
      accentRef.current.target = accentTargetRef.current
    }
  }, [active, profile, isHighTier, isMediumQuality])

  if (!active || !profile) return null

  return (
    <group name={`CinematicLightingRig-${profile.roomId}`}>
      <object3D ref={keyTargetRef} position={profile.keyTarget} />
      <object3D ref={accentTargetRef} position={profile.accentTarget} />

      {/* 1. Ambient Foundation & Neutral Shadow Balance (All Quality Tiers) */}
      <ambientLight color={profile.ambientColor} intensity={profile.ambientIntensity} />
      <hemisphereLight
        args={[profile.hemiSkyColor, profile.hemiGroundColor, profile.hemiIntensity]}
      />

      {/* 2. Soft Directional Key (Medium & High; zero duplicate shadow maps) */}
      {!isLowTier && (
        <directionalLight
          ref={keyRef}
          position={profile.keyPosition}
          color={profile.keyColor}
          intensity={profile.keyIntensity}
          castShadow={false}
        />
      )}

      {/* 3. Controlled Exhibition Accent Spot (High Desktop only; zero shadow map) */}
      {isHighTier && (
        <spotLight
          ref={accentRef}
          position={profile.accentPosition}
          color={profile.accentColor}
          intensity={profile.accentIntensity}
          angle={profile.accentAngle}
          penumbra={profile.accentPenumbra}
          distance={22}
          decay={1.4}
          castShadow={false}
        />
      )}
    </group>
  )
}
