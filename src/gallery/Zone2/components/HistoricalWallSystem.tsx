import { useMemo } from 'react'
import * as THREE from 'three'
import { Text } from '@react-three/drei'
import { assetCache } from '../../Zone1/cache'
import { ZONE2_PALETTE } from '../layout'
import type { Zone2Exhibit } from '../types'

/**
 * Shared cached PBR materials for the 3-layer historical wall system.
 */
export function useHistoricalWallMaterials() {
  return useMemo(() => {
    return {
      walnut: assetCache.getPBRMaterial('z2-wall-walnut-v2', 'zona2-wood', {
        color: '#8c725e', // Tinted to Heritage Walnut (#49372C) over Wood013
        repeat: [4, 2],
        roughness: 0.5,
        metalness: 0.04,
        normalScale: 0.35,
      }),
      walnutTrim: assetCache.getMaterial('z2-walnut-trim', () => new THREE.MeshStandardMaterial({
        color: ZONE2_PALETTE.heritageWalnutDark,
        roughness: 0.52,
        metalness: 0.04,
      })),
      agedIvoryPlaster: assetCache.getPBRMaterial('z2-wall-aged-ivory', 'plaster-white', {
        color: ZONE2_PALETTE.agedIvory,
        repeat: [4, 4],
        roughness: 0.86,
        metalness: 0.02,
        normalScale: 0.2,
      }),
      limestoneTrim: assetCache.getPBRMaterial('z2-wall-limestone', 'marble-accent', {
        color: ZONE2_PALETTE.agedIvoryLight,
        repeat: [2, 2],
        roughness: 0.45,
        metalness: 0.04,
        normalScale: 0.25,
      }),
      antiqueTaupe: assetCache.getMaterial('z2-wall-taupe', () => new THREE.MeshStandardMaterial({
        color: ZONE2_PALETTE.antiqueTaupe,
        roughness: 0.72,
        metalness: 0.04,
      })),
      antiqueBrass: assetCache.getPBRMaterial('z2-antique-brass', 'metal-gold', {
        color: ZONE2_PALETTE.antiqueBrass,
        roughness: 0.34,
        metalness: 0.84,
        normalScale: 0.25,
      }),
      deepNavyNiche: assetCache.getPBRMaterial('z2-niche-navy-v2', 'zona2-fabric', {
        color: '#524b60', // Deep Heritage Navy over Fabric026
        repeat: [2, 2],
        roughness: 0.88,
        metalness: 0.02,
      }),
      burgundyNiche: assetCache.getPBRMaterial('z2-niche-burgundy-v2', 'zona2-fabric', {
        color: '#9c4e48', // Vintage Burgundy (#673C38) over Fabric026
        repeat: [2, 2],
        roughness: 0.88,
        metalness: 0.02,
      }),
    }
  }, [])
}

interface HistoricalWallBayProps {
  width: number
  height?: number
  position: [number, number, number]
  rotationY?: number
  panelCount?: number
  hasPilasters?: boolean
}

/**
 * Reusable 3-Layer Historical Wall Bay:
 * 1. Lower Wall (0 - 1.45m): Heritage Walnut wainscoting with classical rectangular panels & brass trim
 * 2. Middle Wall (1.45 - 6.45m): Aged Ivory plaster with classical pilasters & recessed panel frames
 * 3. Upper Wall (6.45 - 7.8m): Layered Antique Taupe & Aged Ivory cornices with brass moulding
 */
export function HistoricalWallBay({
  width,
  height = 7.8,
  position,
  rotationY = 0,
  panelCount = 3,
  hasPilasters = true,
}: HistoricalWallBayProps) {
  const mats = useHistoricalWallMaterials()

  const lowerH = 1.45
  const upperH = 1.35
  const middleH = height - lowerH - upperH
  const middleY = lowerH + middleH / 2
  const upperY = height - upperH / 2

  const panelWidth = (width - 0.8) / Math.max(1, panelCount)
  const panelIndices = useMemo(
    () => Array.from({ length: panelCount }, (_, i) => i),
    [panelCount],
  )

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* === 1. LOWER WALL: Heritage Walnut Wainscoting === */}
      <mesh position={[0, lowerH / 2, 0]} receiveShadow>
        <boxGeometry args={[width, lowerH, 0.14]} />
        <primitive object={mats.walnut} attach="material" />
      </mesh>
      {/* Baseboard skirting */}
      <mesh position={[0, 0.09, 0.08]}>
        <boxGeometry args={[width, 0.18, 0.05]} />
        <primitive object={mats.walnutTrim} attach="material" />
      </mesh>
      {/* Dado rail (Walnut + Antique Brass trim) */}
      <mesh position={[0, lowerH - 0.04, 0.09]}>
        <boxGeometry args={[width, 0.08, 0.07]} />
        <primitive object={mats.walnutTrim} attach="material" />
      </mesh>
      <mesh position={[0, lowerH + 0.015, 0.095]}>
        <boxGeometry args={[width, 0.03, 0.05]} />
        <primitive object={mats.antiqueBrass} attach="material" />
      </mesh>

      {/* Classical rectangular wainscoting panels */}
      {panelIndices.map((idx) => {
        const px = -width / 2 + 0.4 + panelWidth * (idx + 0.5)
        const innerW = Math.max(0.6, panelWidth - 0.34)
        return (
          <group key={idx} position={[px, lowerH / 2 + 0.02, 0.08]}>
            <mesh>
              <boxGeometry args={[innerW, 0.86, 0.025]} />
              <primitive object={mats.walnutTrim} attach="material" />
            </mesh>
            {/* Subtle geometric inner brass fillet */}
            <mesh position={[0, 0, 0.016]}>
              <boxGeometry args={[innerW - 0.14, 0.72, 0.008]} />
              <primitive object={mats.antiqueBrass} attach="material" />
            </mesh>
            <mesh position={[0, 0, 0.022]}>
              <boxGeometry args={[innerW - 0.18, 0.68, 0.01]} />
              <primitive object={mats.walnut} attach="material" />
            </mesh>
          </group>
        )
      })}

      {/* === 2. MIDDLE WALL: Aged Ivory Plaster & Classical Pilasters === */}
      <mesh position={[0, middleY, 0]} receiveShadow>
        <boxGeometry args={[width, middleH, 0.12]} />
        <primitive object={mats.agedIvoryPlaster} attach="material" />
      </mesh>

      {hasPilasters && (
        <>
          <WallPilaster position={[-width / 2 + 0.28, middleY, 0.09]} height={middleH} mats={mats} />
          <WallPilaster position={[width / 2 - 0.28, middleY, 0.09]} height={middleH} mats={mats} />
        </>
      )}

      {/* === 3. UPPER WALL: Layered Cornices & Frieze === */}
      <mesh position={[0, upperY, 0]} receiveShadow>
        <boxGeometry args={[width, upperH, 0.16]} />
        <primitive object={mats.agedIvoryPlaster} attach="material" />
      </mesh>
      {/* Lower architrave band */}
      <mesh position={[0, height - upperH + 0.08, 0.1]}>
        <boxGeometry args={[width, 0.14, 0.08]} />
        <primitive object={mats.antiqueTaupe} attach="material" />
      </mesh>
      {/* Frieze brass line */}
      <mesh position={[0, height - upperH + 0.17, 0.11]}>
        <boxGeometry args={[width, 0.035, 0.06]} />
        <primitive object={mats.antiqueBrass} attach="material" />
      </mesh>
      {/* Stepped upper cornice */}
      <mesh position={[0, height - 0.26, 0.14]}>
        <boxGeometry args={[width, 0.22, 0.16]} />
        <primitive object={mats.limestoneTrim} attach="material" />
      </mesh>
      <mesh position={[0, height - 0.09, 0.19]}>
        <boxGeometry args={[width, 0.16, 0.24]} />
        <primitive object={mats.antiqueTaupe} attach="material" />
      </mesh>
    </group>
  )
}

function WallPilaster({
  position,
  height,
  mats,
}: {
  position: [number, number, number]
  height: number
  mats: ReturnType<typeof useHistoricalWallMaterials>
}) {
  return (
    <group position={position}>
      {/* Base */}
      <mesh position={[0, -height / 2 + 0.14, 0.02]}>
        <boxGeometry args={[0.42, 0.28, 0.1]} />
        <primitive object={mats.antiqueTaupe} attach="material" />
      </mesh>
      {/* Shaft */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.34, height - 0.56, 0.07]} />
        <primitive object={mats.limestoneTrim} attach="material" />
      </mesh>
      {/* Capital with brass necking */}
      <mesh position={[0, height / 2 - 0.24, 0.02]}>
        <boxGeometry args={[0.4, 0.06, 0.09]} />
        <primitive object={mats.antiqueBrass} attach="material" />
      </mesh>
      <mesh position={[0, height / 2 - 0.12, 0.03]}>
        <boxGeometry args={[0.46, 0.2, 0.12]} />
        <primitive object={mats.limestoneTrim} attach="material" />
      </mesh>
    </group>
  )
}

interface RecessedWallNicheProps {
  position: [number, number, number]
  rotationY?: number
  exhibit: Zone2Exhibit
  variant?: 'navy' | 'burgundy'
  isHovered?: boolean
  onSelect?: (exhibit: Zone2Exhibit) => void
  onHover?: (id: string | null) => void
}

/**
 * Recessed Wall Niche for verified historical objects & museum information.
 * Framed in Aged Ivory limestone & Antique Brass, backed with Deep Heritage Navy or Vintage Burgundy.
 */
export function RecessedWallNiche({
  position,
  rotationY = 0,
  exhibit,
  variant = 'navy',
  isHovered = false,
  onSelect,
  onHover,
}: RecessedWallNicheProps) {
  const mats = useHistoricalWallMaterials()
  const backMat = variant === 'burgundy' ? mats.burgundyNiche : mats.deepNavyNiche

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onSelect?.(exhibit)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover?.(exhibit.id)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        onHover?.(null)
      }}
    >
      {/* Outer Limestone Frame */}
      <mesh position={[0, 0, 0.04]} castShadow>
        <boxGeometry args={[1.95, 2.55, 0.12]} />
        <primitive object={mats.limestoneTrim} attach="material" />
      </mesh>

      {/* Recessed Backing */}
      <mesh position={[0, 0, 0.09]}>
        <boxGeometry args={[1.62, 2.22, 0.04]} />
        <primitive object={backMat} attach="material" />
      </mesh>

      {/* Antique Brass Inner Trim */}
      <mesh position={[0, 1.13, 0.11]}>
        <boxGeometry args={[1.68, 0.04, 0.04]} />
        <primitive object={mats.antiqueBrass} attach="material" />
      </mesh>
      <mesh position={[0, -1.13, 0.11]}>
        <boxGeometry args={[1.68, 0.04, 0.04]} />
        <primitive object={mats.antiqueBrass} attach="material" />
      </mesh>

      {/* Warm Niche Accent Strip at Top */}
      <mesh position={[0, 1.06, 0.12]}>
        <boxGeometry args={[1.4, 0.03, 0.03]} />
        <meshStandardMaterial
          color="#fff4db"
          emissive="#f5d598"
          emissiveIntensity={isHovered ? 2.6 : 1.6}
          roughness={0.25}
        />
      </mesh>

      {/* Verified Historical Information Plaque */}
      <Text
        position={[0, 0.72, 0.12]}
        fontSize={0.1}
        color={ZONE2_PALETTE.antiqueBrassBright}
        anchorX="center"
        anchorY="middle"
        maxWidth={1.4}
      >
        {exhibit.period.toUpperCase()}
      </Text>
      <Text
        position={[0, 0.34, 0.12]}
        fontSize={0.145}
        color="#F5EBDC"
        anchorX="center"
        anchorY="middle"
        textAlign="center"
        maxWidth={1.38}
      >
        {exhibit.title}
      </Text>
      <Text
        position={[0, -0.22, 0.12]}
        fontSize={0.095}
        color={ZONE2_PALETTE.agedIvory}
        anchorX="center"
        anchorY="middle"
        textAlign="center"
        maxWidth={1.38}
        lineHeight={1.35}
      >
        {exhibit.subtitle}
      </Text>

      {/* Interactive Prompt Pill */}
      <mesh position={[0, -0.82, 0.12]}>
        <boxGeometry args={[1.05, 0.24, 0.02]} />
        <meshStandardMaterial
          color={isHovered ? ZONE2_PALETTE.antiqueBrass : ZONE2_PALETTE.heritageWalnut}
          roughness={0.4}
          metalness={0.3}
        />
      </mesh>
      <Text
        position={[0, -0.82, 0.135]}
        fontSize={0.085}
        color="#F7EFE2"
        anchorX="center"
        anchorY="middle"
      >
        KLIK UNTUK DETAIL ARSIP
      </Text>
    </group>
  )
}
