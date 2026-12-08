import { useMemo } from 'react'
import * as THREE from 'three'
import { assetCache } from '../../Zone1/cache'
import { ZONE2_PALETTE } from '../layout'
import { createHistoricalSignageTexture } from '../textures'

interface HistoricalPortalDoorProps {
  id: string
  doorNumber: string
  title: string
  subtitle: string
  position: [number, number, number]
  rotationY: number
  isHovered: boolean
  onSelect: () => void
  onHover: (id: string | null) => void
  variant?: 'portal' | 'exit'
}

/**
 * Historical Gallery Portal Door for Zone 2 Base Zone:
 * - Rounded-arch Aged Ivory limestone portal frame (2.2m × 3.8m opening proportion)
 * - Double-leaf Heritage Walnut wooden doors with classical recessed panels
 * - Antique Brass handles & geometric keystone ornament
 * - Deep Heritage Navy signage plate with Antique Brass border & gold typography
 */
export function HistoricalPortalDoor({
  id,
  doorNumber,
  title,
  subtitle,
  position,
  rotationY,
  isHovered,
  onSelect,
  onHover,
  variant = 'portal',
}: HistoricalPortalDoorProps) {
  const mats = useMemo(() => {
    return {
      stonePortal: assetCache.getPBRMaterial('z2-portal-stone', 'marble-accent', {
        color: ZONE2_PALETTE.agedIvory,
        repeat: [2, 2],
        roughness: 0.44,
        metalness: 0.04,
        normalScale: 0.25,
      }),
      walnutDoor: assetCache.getPBRMaterial('z2-portal-walnut-v2', 'zona2-wood', {
        color: '#8a6f5b', // Heritage Walnut (#49372C) over Wood013
        repeat: [1, 2],
        roughness: 0.46,
        metalness: 0.05,
        normalScale: 0.4,
      }),
      walnutPanel: assetCache.getMaterial('z2-walnut-trim', () => new THREE.MeshStandardMaterial({
        color: ZONE2_PALETTE.heritageWalnutDark,
        roughness: 0.52,
        metalness: 0.04,
      })),
      brass: assetCache.getPBRMaterial('z2-antique-brass', 'metal-gold', {
        color: ZONE2_PALETTE.antiqueBrass,
        roughness: 0.3,
        metalness: 0.86,
      }),
      brassHighlight: assetCache.getMaterial('z2-brass-highlight', () => new THREE.MeshStandardMaterial({
        color: ZONE2_PALETTE.antiqueBrassBright,
        emissive: ZONE2_PALETTE.antiqueBrass,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.9,
      })),
      tympanumNavy: assetCache.getMaterial('z2-portal-tympanum', () => new THREE.MeshStandardMaterial({
        color: variant === 'exit' ? ZONE2_PALETTE.vintageBurgundy : ZONE2_PALETTE.deepNavy,
        roughness: 0.78,
        metalness: 0.08,
      })),
    }
  }, [variant])

  const signageTexture = useMemo(
    () => createHistoricalSignageTexture(doorNumber, title, subtitle),
    [doorNumber, title, subtitle],
  )

  // Cached Rounded-Arch Limestone Portal ExtrudeGeometry
  const archFrameGeo = useMemo(() => {
    return assetCache.getGeometry('z2-portal-arch-frame-geo', () => {
      const outerW = 3.05
      const outerH = 4.35
      const innerR = 1.12
      const springY = 2.75

      const shape = new THREE.Shape()
      shape.moveTo(-outerW / 2, 0)
      shape.lineTo(outerW / 2, 0)
      shape.lineTo(outerW / 2, outerH)
      shape.lineTo(-outerW / 2, outerH)
      shape.closePath()

      // Inner rounded arch opening
      const hole = new THREE.Path()
      hole.moveTo(-innerR, 0)
      hole.lineTo(-innerR, springY)
      hole.absarc(0, springY, innerR, Math.PI, 0, true)
      hole.lineTo(innerR, 0)
      hole.closePath()
      shape.holes.push(hole)

      return new THREE.ExtrudeGeometry(shape, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 2,
        curveSegments: 24,
      })
    })
  }, [])

  // Cached semicircular arch tympanum backing
  const tympanumGeo = useMemo(() => {
    return assetCache.getGeometry('z2-portal-tympanum-geo', () => {
      const shape = new THREE.Shape()
      const r = 1.12
      shape.moveTo(-r, 0)
      shape.absarc(0, 0, r, Math.PI, 0, true)
      shape.closePath()
      return new THREE.ShapeGeometry(shape, 24)
    })
  }, [])

  const brassMat = isHovered ? mats.brassHighlight : mats.brass

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover(id)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        onHover(null)
      }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
    >
      {/* 1. Aged Ivory Limestone Rounded-Arch Portal Frame */}
      <mesh geometry={archFrameGeo} position={[0, 0, 0.02]} castShadow receiveShadow>
        <primitive object={mats.stonePortal} attach="material" />
      </mesh>

      {/* Stepped Limestone Pilaster Bases flanking doorway */}
      <mesh position={[-1.34, 0.18, 0.16]}>
        <boxGeometry args={[0.52, 0.36, 0.32]} />
        <primitive object={mats.stonePortal} attach="material" />
      </mesh>
      <mesh position={[1.34, 0.18, 0.16]}>
        <boxGeometry args={[0.52, 0.36, 0.32]} />
        <primitive object={mats.stonePortal} attach="material" />
      </mesh>

      {/* Top Architrave Cornice & Geometric Keystone Ornament */}
      <mesh position={[0, 4.44, 0.16]} castShadow>
        <boxGeometry args={[3.36, 0.18, 0.36]} />
        <primitive object={mats.stonePortal} attach="material" />
      </mesh>
      <mesh position={[0, 4.34, 0.28]}>
        <boxGeometry args={[3.26, 0.04, 0.08]} />
        <primitive object={brassMat} attach="material" />
      </mesh>
      {/* Central Geometric Keystone */}
      <mesh position={[0, 3.92, 0.28]}>
        <boxGeometry args={[0.26, 0.42, 0.08]} />
        <primitive object={mats.stonePortal} attach="material" />
      </mesh>
      <mesh position={[0, 3.92, 0.33]}>
        <boxGeometry args={[0.14, 0.24, 0.03]} />
        <primitive object={brassMat} attach="material" />
      </mesh>

      {/* 2. Arch Tympanum (Deep Heritage Navy + Geometric Brass Transom Bar) */}
      <mesh geometry={tympanumGeo} position={[0, 2.75, 0.1]}>
        <primitive object={mats.tympanumNavy} attach="material" />
      </mesh>
      <mesh position={[0, 2.75, 0.16]}>
        <boxGeometry args={[2.26, 0.1, 0.12]} />
        <primitive object={mats.stonePortal} attach="material" />
      </mesh>
      <mesh position={[0, 2.81, 0.22]}>
        <boxGeometry args={[2.2, 0.03, 0.04]} />
        <primitive object={brassMat} attach="material" />
      </mesh>
      {/* Subtle Geometric Indonesian-inspired fan bars in tympanum */}
      {[-0.45, 0, 0.45].map((angle, i) => (
        <mesh key={i} position={[Math.sin(angle) * 0.48, 2.75 + Math.cos(angle) * 0.48, 0.12]} rotation={[0, 0, -angle]}>
          <boxGeometry args={[0.04, 0.9, 0.03]} />
          <primitive object={brassMat} attach="material" />
        </mesh>
      ))}

      {/* 3. Double-Leaf Dark Walnut Doors (Left & Right Leaves) */}
      {([-0.55, 0.55] as const).map((leafX, idx) => (
        <group key={`leaf-${idx}`} position={[leafX, 1.35, 0.1]}>
          {/* Main Walnut Door Leaf */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.07, 2.7, 0.08]} />
            <primitive object={mats.walnutDoor} attach="material" />
          </mesh>
          {/* Upper & Lower Classical Recessed Panels */}
          <mesh position={[0, 0.58, 0.045]}>
            <boxGeometry args={[0.74, 1.05, 0.025]} />
            <primitive object={mats.walnutPanel} attach="material" />
          </mesh>
          <mesh position={[0, 0.58, 0.06]}>
            <boxGeometry args={[0.62, 0.92, 0.01]} />
            <primitive object={brassMat} attach="material" />
          </mesh>
          <mesh position={[0, 0.58, 0.067]}>
            <boxGeometry args={[0.58, 0.88, 0.012]} />
            <primitive object={mats.walnutDoor} attach="material" />
          </mesh>

          <mesh position={[0, -0.62, 0.045]}>
            <boxGeometry args={[0.74, 0.92, 0.025]} />
            <primitive object={mats.walnutPanel} attach="material" />
          </mesh>
          <mesh position={[0, -0.62, 0.06]}>
            <boxGeometry args={[0.62, 0.8, 0.01]} />
            <primitive object={brassMat} attach="material" />
          </mesh>
          <mesh position={[0, -0.62, 0.067]}>
            <boxGeometry args={[0.58, 0.76, 0.012]} />
            <primitive object={mats.walnutDoor} attach="material" />
          </mesh>

          {/* Antique Brass Door Handle & Escutcheon Plate */}
          <group position={[idx === 0 ? 0.41 : -0.41, -0.05, 0.07]}>
            <mesh>
              <boxGeometry args={[0.065, 0.28, 0.02]} />
              <primitive object={brassMat} attach="material" />
            </mesh>
            <mesh position={[0, 0, 0.045]}>
              <cylinderGeometry args={[0.018, 0.018, 0.22, 10]} />
              <primitive object={brassMat} attach="material" />
            </mesh>
          </group>
        </group>
      ))}

      {/* Center Brass Astragal Strip */}
      <mesh position={[0, 1.35, 0.145]}>
        <boxGeometry args={[0.045, 2.7, 0.03]} />
        <primitive object={brassMat} attach="material" />
      </mesh>

      {/* 4. Deep Heritage Navy Nameplate with Antique Brass Border & Gold Typography */}
      <group position={[0, 4.98, 0.18]}>
        <mesh castShadow>
          <boxGeometry args={[2.56, 0.86, 0.08]} />
          <primitive object={brassMat} attach="material" />
        </mesh>
        <mesh position={[0, 0, 0.046]}>
          <planeGeometry args={[2.46, 0.78]} />
          <meshStandardMaterial
            map={signageTexture}
            roughness={0.35}
            metalness={0.12}
          />
        </mesh>
      </group>
    </group>
  )
}
