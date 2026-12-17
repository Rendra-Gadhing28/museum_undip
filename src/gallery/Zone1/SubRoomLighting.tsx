import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGraphicsQuality, ZoneGraphicsManager } from '../graphics'

interface SubRoomLightingProps {
  variant?: 'bright-ivory' | 'slate-gallery' | 'contemporary-heritage' | 'archeology-gallery'
  ceilingY?: number
  roomWidth?: number
  roomLength?: number
  isMobile?: boolean
  isPreviewMode?: boolean
}

function ArcheologyGalleryLighting({
  isMobile = false,
  isPreviewMode = false,
}: {
  isMobile?: boolean
  isPreviewMode?: boolean
}) {
  const { gl } = useThree()
  const { isLowQuality, isMediumQuality } = useGraphicsQuality()
  const spotRef = useRef<THREE.SpotLight>(null)
  const targetRef = useRef<THREE.Object3D>(null)
  const isHighDesktop = !isMobile && !isLowQuality && !isMediumQuality

  useEffect(() => {
    if (spotRef.current && targetRef.current) {
      spotRef.current.target = targetRef.current
    }
    if (!isPreviewMode && isHighDesktop) {
      ZoneGraphicsManager.requestShadowUpdate(gl)
    }
  }, [gl, isPreviewMode, isHighDesktop])

  return (
    <group>
      <object3D ref={targetRef} position={[0, 0.85, -1.2]} />
      {!isPreviewMode && (
        <>
          <ambientLight color="#fff2de" intensity={isMobile || isLowQuality ? 0.95 : 0.65} />
          <hemisphereLight args={['#ffe8c8', '#4a3b2c', 0.55]} />
          <directionalLight position={[4, 8, 5]} color="#ffe6c2" intensity={0.42} castShadow={false} />
          <spotLight
            ref={spotRef}
            position={[0, 5.45, -1.2]}
            color="#fff1d4"
            intensity={36}
            angle={0.44}
            penumbra={0.62}
            distance={10}
            decay={1.4}
            castShadow={isHighDesktop}
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.00025}
            shadow-normalBias={0.03}
            shadow-camera-near={1.2}
            shadow-camera-far={7.5}
          />
        </>
      )}

      {!isPreviewMode && !isMobile && (
        <>
          <pointLight position={[0, 5.6, -8.5]} color="#ffdfb3" intensity={2.1} distance={16} decay={1.8} />
          <pointLight position={[0, 5.6, 7.5]} color="#ffdfb3" intensity={2.1} distance={16} decay={1.8} />
        </>
      )}
    </group>
  )
}

/**
 * SubRoomLighting — Sistem pencahayaan arsitektural berlapis untuk sub-ruangan Zone 1.
 * Menggantikan ambientLight tunggal yang datar dengan kombinasi ambient, hemisphere,
 * directional key light, dan warm corridor accent point lights yang skalabel mengikuti panjang ruangan.
 */
export function SubRoomLighting({
  variant = 'slate-gallery',
  ceilingY = 5.3,
  roomWidth = 15,
  roomLength = 18,
  isMobile = false,
  isPreviewMode = false,
}: SubRoomLightingProps) {
  if (variant === 'archeology-gallery') {
    return <ArcheologyGalleryLighting isMobile={isMobile} isPreviewMode={isPreviewMode} />
  }

  if (variant === 'contemporary-heritage') {
    return (
      <group>
        {!isPreviewMode && (
          <>
            <ambientLight color="#fff6ea" intensity={1.0} />
            <hemisphereLight args={['#fff8ee', '#8f8b82', 0.58]} />
            <directionalLight
              position={[6.5, 10.5, 5.5]}
              color="#fff2e0"
              intensity={1.1}
              castShadow={false}
            />
          </>
        )}

        {!isPreviewMode && !isMobile && (
          <>
            {/* Central Circular Exhibition & Oculus Focal Accent */}
            <pointLight
              position={[0, Math.min(ceilingY, 5.8), 0]}
              color="#ffefd6"
              intensity={4.2}
              distance={16}
              decay={1.6}
            />
            {/* Rear Hero Wall Plaza Fill */}
            <pointLight
              position={[0, Math.min(ceilingY, 5.6), -9.2]}
              color="#fff0d6"
              intensity={3.6}
              distance={18}
              decay={1.6}
            />
            {/* Forward Entrance Approach Fill */}
            <pointLight
              position={[0, Math.min(ceilingY, 5.6), 8.2]}
              color="#ffefd8"
              intensity={2.6}
              distance={16}
              decay={1.7}
            />
          </>
        )}
      </group>
    )
  }

  const isBrightIvory = variant === 'bright-ivory'

  const ambientIntensity = isBrightIvory ? 3.55 : 3.35
  const hemiSky = '#fffcf5'
  const hemiGround = isBrightIvory ? '#e8dfd0' : '#525866'
  const hemiIntensity = isBrightIvory ? 1.15 : 1.0
  const dirIntensity = isBrightIvory ? 1.2 : 1.08
  const pointIntensity = isBrightIvory ? 3.6 : 3.4
  const isExpanded = roomLength > 22 || roomWidth > 19
  const lightDistance = isExpanded ? 24 : 18
  const zOffsets = isExpanded ? [-roomLength * 0.28, 0, roomLength * 0.28] : [-4.0, 4.0]

  return (
    <group>
      {!isPreviewMode && (
        <>
          <ambientLight color="#fff9f0" intensity={ambientIntensity} />
          <hemisphereLight args={[hemiSky, hemiGround, hemiIntensity]} />
          <directionalLight position={[5, 11, 6]} color="#fff3dc" intensity={dirIntensity} />
        </>
      )}

      {!isPreviewMode && !isMobile &&
        zOffsets.map((lz, idx) => (
          <pointLight
            key={`srl-pt-${idx}`}
            position={[0, ceilingY, lz]}
            color="#ffeccf"
            intensity={pointIntensity}
            distance={lightDistance}
            decay={1.7}
          />
        ))}
    </group>
  )
}
