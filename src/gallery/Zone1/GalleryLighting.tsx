import { useRef } from 'react'
import * as THREE from 'three'
import { HALL } from './layout'
import { museumPalette } from '../graphics'

interface GalleryLightingProps {
  castShadows?: boolean
  isMobile?: boolean
  isLowQuality?: boolean
}

/**
 * GalleryLighting — Sistem Pencahayaan Hibrida Galeri Museum:
 * - Cahaya Matahari Utama (Directional Light R3F) dengan PCF Soft Shadows
 * - Cahaya Langit Sekunder (Diffuse Sky Fill)
 * - Pencahayaan Suasana Lembut (Ambient & Hemisphere) seimbang dengan HDRI
 * - Point Light Plafon Strategis untuk aksen kristal & lorong
 */
export function GalleryLighting({
  castShadows = true,
  isMobile = false,
  isLowQuality = false,
}: GalleryLightingProps) {
  const sunTargetRef = useRef<THREE.Object3D>(null)

  return (
    <group>
      {/* Target Arah Sinar Matahari (Mengarah ke area tengah aula & patung monumental) */}
      <object3D ref={sunTargetRef} position={[-2.0, 0.8, -5.0]} />

      {/* 1. CAHAYA MATAHARI UTAMA (Halus & tidak menyilaukan mata) */}
      <directionalLight
        position={[18, 22, 6]}
        target={sunTargetRef.current || undefined}
        color="#fff2dc"
        intensity={isLowQuality ? 1.25 : 1.35}
        castShadow={castShadows && !isLowQuality}
        shadow-mapSize={isMobile ? [1024, 1024] : [2048, 2048]}
        shadow-camera-near={1.0}
        shadow-camera-far={54.0}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-bias={-0.00012}
        shadow-normalBias={0.022}
      />

      {/* 1B. KILAU SPEKULAR MATAHARI SUDUT RENDAH (Halus di marmer & pilaster) */}
      {!isLowQuality && (
        <directionalLight
          position={[16, 9, -2]}
          color="#ffe7bd"
          intensity={0.1}
        />
      )}

      {/* 2. CAHAYA PANTULAN LANGIT (Cool Sky Dome Fill) */}
      <directionalLight
        position={[-14, 15, -8]}
        color="#c6dcfb"
        intensity={0.4}
      />

      {/* 3. AMBIENT & HEMISPHERE (Dinaikkan pada mode Low untuk kompensasi tanpa HDRI) */}
      <ambientLight color="#fff6eb" intensity={isLowQuality ? 0.78 : 0.42} />
      <hemisphereLight args={['#f4f8ff', museumPalette.floor, isLowQuality ? 0.75 : 0.45]} />

      {/* 4. POIN AKSEN PLAFON (Pendaran lampu hangat lembut di bawah langit-langit atrium) */}
      {!isMobile && !isLowQuality && (
        <>
          <pointLight
            position={[0, HALL.height - 1.2, 4.0]}
            color="#fff2db"
            intensity={2.2}
            distance={26}
            decay={2.0}
          />
          <pointLight
            position={[0, HALL.height - 1.2, -12.0]}
            color="#fff2db"
            intensity={2.2}
            distance={26}
            decay={2.0}
          />
        </>
      )}
    </group>
  )
}
