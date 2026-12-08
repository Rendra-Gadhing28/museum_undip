import { useMemo } from 'react'
import * as THREE from 'three'
import { Text } from '@react-three/drei'
import { assetCache } from '../../Zone1/cache'
import { ZONE2_PALETTE } from '../layout'
import { createZone2DirectoryTexture } from '../textures'
import type { Zone2Exhibit } from '../types'

interface WallSconceProps {
  position: [number, number, number]
  rotationY?: number
  isMobile?: boolean
}

/**
 * Antique Brass Wall Sconce with warm decorative lantern glow.
 */
export function HistoricalWallSconce({ position, rotationY = 0, isMobile = false }: WallSconceProps) {
  const mats = useMemo(() => {
    return {
      brass: assetCache.getPBRMaterial('z2-antique-brass', 'metal-gold', {
        color: ZONE2_PALETTE.antiqueBrass,
        roughness: 0.3,
        metalness: 0.86,
      }),
      shade: assetCache.getMaterial('z2-sconce-shade', () => new THREE.MeshStandardMaterial({
        color: '#fff6e4',
        emissive: '#f5d293',
        emissiveIntensity: 2.0,
        roughness: 0.25,
      })),
    }
  }, [])

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Wall Backplate */}
      <mesh position={[0, 0, 0.02]}>
        <boxGeometry args={[0.16, 0.34, 0.04]} />
        <primitive object={mats.brass} attach="material" />
      </mesh>
      {/* Curved Arm */}
      <mesh position={[0, -0.02, 0.12]}>
        <boxGeometry args={[0.04, 0.04, 0.2]} />
        <primitive object={mats.brass} attach="material" />
      </mesh>
      {/* Warm Frosted Glass Shade */}
      <mesh position={[0, 0.1, 0.2]}>
        <cylinderGeometry args={[0.11, 0.075, 0.22, 12]} />
        <primitive object={mats.shade} attach="material" />
      </mesh>
      <mesh position={[0, 0.22, 0.2]}>
        <cylinderGeometry args={[0.04, 0.12, 0.05, 12]} />
        <primitive object={mats.brass} attach="material" />
      </mesh>
      {!isMobile && (
        <pointLight
          position={[0, 0.05, 0.35]}
          color="#ffebca"
          intensity={1.2}
          distance={6.5}
          decay={1.8}
        />
      )}
    </group>
  )
}

interface Zone2DirectoryStandProps {
  position: [number, number, number]
  rotationY?: number
  isNear?: boolean
}

/**
 * Historical Museum Directory Board for Zone 2 Orientation Area.
 * Displays the 5 gallery portals and prompts "Mau kemana??" when approached.
 */
export function Zone2DirectoryStand({
  position,
  rotationY = -0.35,
  isNear = false,
}: Zone2DirectoryStandProps) {
  const dirTexture = useMemo(() => createZone2DirectoryTexture(), [])

  const mats = useMemo(() => {
    return {
      walnut: assetCache.getPBRMaterial('z2-desk-walnut-v2', 'zona2-wood', {
        color: '#8c725e',
        repeat: [2, 2],
        roughness: 0.45,
        metalness: 0.05,
      }),
      brass: assetCache.getPBRMaterial('z2-antique-brass', 'metal-gold', {
        color: ZONE2_PALETTE.antiqueBrass,
        roughness: 0.32,
        metalness: 0.85,
      }),
      limestone: assetCache.getPBRMaterial('z2-portal-stone', 'marble-accent', {
        color: ZONE2_PALETTE.agedIvory,
        repeat: [2, 2],
        roughness: 0.45,
      }),
    }
  }, [])

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Stepped Base */}
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.42, 0.18, 0.56]} />
        <primitive object={mats.limestone} attach="material" />
      </mesh>
      {/* Walnut Pedestal */}
      <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.94, 0.36]} />
        <primitive object={mats.walnut} attach="material" />
      </mesh>
      {/* Brass Frame */}
      <mesh position={[0, 1.82, 0]} castShadow>
        <boxGeometry args={[1.38, 1.72, 0.12]} />
        <primitive object={mats.brass} attach="material" />
      </mesh>
      {/* Directory Face Front */}
      <mesh position={[0, 1.82, 0.065]}>
        <planeGeometry args={[1.28, 1.62]} />
        <meshStandardMaterial map={dirTexture} roughness={0.35} />
      </mesh>
      {/* Directory Face Back */}
      <mesh position={[0, 1.82, -0.065]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.28, 1.62]} />
        <meshStandardMaterial map={dirTexture} roughness={0.35} />
      </mesh>

      {isNear && (
        <Text
          position={[0, 2.86, 0]}
          fontSize={0.14}
          color={ZONE2_PALETTE.antiqueBrassBright}
          anchorX="center"
          anchorY="middle"
        >
          PANDUAN ARAH AKTIF
        </Text>
      )}
    </group>
  )
}

interface HistoricalOrientationDeskProps {
  position: [number, number, number]
  rotationY?: number
  onSelectIntro?: (exhibit: Zone2Exhibit) => void
  introExhibit: Zone2Exhibit
  isHovered?: boolean
  onHover?: (id: string | null) => void
}

/**
 * Classical Heritage Walnut Orientation Desk with Zone 2 Historical Introduction Plaque.
 */
export function HistoricalOrientationDesk({
  position,
  rotationY = 0.35,
  onSelectIntro,
  introExhibit,
  isHovered = false,
  onHover,
}: HistoricalOrientationDeskProps) {
  const mats = useMemo(() => {
    return {
      walnut: assetCache.getPBRMaterial('z2-desk-walnut-v2', 'zona2-wood', {
        color: '#8c725e',
        repeat: [2, 2],
        roughness: 0.45,
        metalness: 0.05,
      }),
      brass: assetCache.getPBRMaterial('z2-antique-brass', 'metal-gold', {
        color: ZONE2_PALETTE.antiqueBrass,
        roughness: 0.32,
        metalness: 0.85,
      }),
      navyPanel: assetCache.getMaterial('z2-desk-navy', () => new THREE.MeshStandardMaterial({
        color: ZONE2_PALETTE.deepNavy,
        roughness: 0.65,
      })),
    }
  }, [])

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onSelectIntro?.(introExhibit)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover?.('zone2-orientation-desk')
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        onHover?.(null)
      }}
    >
      {/* Plinth Base */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.16, 0.92]} />
        <primitive object={mats.walnut} attach="material" />
      </mesh>
      {/* Main Desk Body */}
      <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.8, 0.78]} />
        <primitive object={mats.walnut} attach="material" />
      </mesh>
      {/* Brass Trim & Navy Front Insert */}
      <mesh position={[0, 0.56, 0.4]}>
        <boxGeometry args={[1.56, 0.54, 0.02]} />
        <primitive object={mats.navyPanel} attach="material" />
      </mesh>
      <mesh position={[0, 0.98, 0]}>
        <boxGeometry args={[2.08, 0.06, 0.9]} />
        <primitive object={mats.walnut} attach="material" />
      </mesh>
      <mesh position={[0, 1.015, 0]}>
        <boxGeometry args={[2.1, 0.02, 0.92]} />
        <primitive object={mats.brass} attach="material" />
      </mesh>

      {/* Slanted Brass-Framed Information Lectern */}
      <group position={[0, 1.12, 0]} rotation={[0.35, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.92, 0.05, 0.58]} />
          <primitive object={isHovered ? mats.brass : mats.walnut} attach="material" />
        </mesh>
        <mesh position={[0, 0.032, 0]}>
          <boxGeometry args={[0.84, 0.015, 0.5]} />
          <primitive object={mats.navyPanel} attach="material" />
        </mesh>
        <Text
          position={[0, 0.045, -0.1]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.055}
          color={ZONE2_PALETTE.antiqueBrassBright}
          anchorX="center"
          anchorY="middle"
        >
          PENGANTAR ZONA 2
        </Text>
        <Text
          position={[0, 0.045, 0.04]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.045}
          color="#F2E7D5"
          anchorX="center"
          anchorY="middle"
          maxWidth={0.76}
          textAlign="center"
        >
          The Growth of Knowledge — Klik untuk Ringkasan Kuratorial
        </Text>
      </group>

      {/* Front Desk Signage */}
      <Text
        position={[0, 0.62, 0.42]}
        fontSize={0.085}
        color={ZONE2_PALETTE.antiqueBrassBright}
        anchorX="center"
        anchorY="middle"
      >
        MEJA INFORMASI & KURASI
      </Text>
      <Text
        position={[0, 0.47, 0.42]}
        fontSize={0.062}
        color={ZONE2_PALETTE.agedIvory}
        anchorX="center"
        anchorY="middle"
      >
        Historical Knowledge & Research Hall
      </Text>
    </group>
  )
}
