import { useMemo } from 'react'
import * as THREE from 'three'
import { assetCache } from '../../Zone1/cache'
import { ZONE2_HALL, ZONE2_HALL_CENTER_Z, ZONE2_HALL_LENGTH, ZONE2_PALETTE } from '../layout'

interface HistoricalCofferedCeilingProps {
  isMobile?: boolean
}

/**
 * Historic Coffered Ceiling System for Zone 2 Base Zone (y = 7.8m)
 * - Dark walnut structural beam grid
 * - Recessed Aged Ivory ceiling panels
 * - Antique Brass decorative inner borders
 * - Warm architectural cove strips (3200K-3500K)
 * - Restrained central decorative medallion & historical chandelier
 */
export function HistoricalCofferedCeiling({ isMobile = false }: HistoricalCofferedCeilingProps) {
  const halfW = ZONE2_HALL.halfWidth
  const width = halfW * 2
  const length = ZONE2_HALL_LENGTH
  const height = ZONE2_HALL.height
  const centerZ = ZONE2_HALL_CENTER_Z

  const mats = useMemo(() => {
    return {
      walnutBeam: assetCache.getPBRMaterial('z2-ceil-walnut-v2', 'zona2-wood', {
        color: '#8c725e',
        repeat: [4, 4],
        roughness: 0.48,
        metalness: 0.04,
        normalScale: 0.3,
      }),
      agedIvoryCoffer: assetCache.getPBRMaterial('z2-ceil-ivory', 'plaster-white', {
        color: ZONE2_PALETTE.agedIvoryLight,
        repeat: [6, 6],
        roughness: 0.85,
        metalness: 0.02,
      }),
      antiqueBrass: assetCache.getPBRMaterial('z2-antique-brass', 'metal-gold', {
        color: ZONE2_PALETTE.antiqueBrass,
        roughness: 0.32,
        metalness: 0.85,
      }),
      coveGlow: assetCache.getMaterial('z2-ceil-cove-glow', () => new THREE.MeshStandardMaterial({
        color: '#fff6e3',
        emissive: '#f5dcac',
        emissiveIntensity: 1.35,
        roughness: 0.3,
      })),
      chandelierGlass: assetCache.getMaterial('z2-chand-glass', () => new THREE.MeshStandardMaterial({
        color: '#fff9ec',
        emissive: '#ffe7ba',
        emissiveIntensity: 2.1,
        roughness: 0.18,
      })),
    }
  }, [])

  // 4 columns along X (-9, -3, +3, +9) and 4 rows along Z (-7.5, -2.5, +2.5, +7.5)
  const xBeamPositions = [-12, -6, 0, 6, 12]
  const zBeamPositions = [-10, -5, 0, 5, 10]
  const cofferCentersX = [-9, -3, 3, 9]
  const cofferCentersZ = [-7.5, -2.5, 2.5, 7.5]

  return (
    <group position={[0, height, centerZ]}>
      {/* Upper Slab (Aged Ivory Coffer Backing) */}
      <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, length]} />
        <primitive object={mats.agedIvoryCoffer} attach="material" />
      </mesh>

      {/* Longitudinal Walnut Structural Beams (along Z) */}
      {xBeamPositions.map((bx) => (
        <mesh key={`xbeam-${bx}`} position={[bx, 0.06, 0]}>
          <boxGeometry args={[0.42, 0.34, length]} />
          <primitive object={mats.walnutBeam} attach="material" />
        </mesh>
      ))}

      {/* Transverse Walnut Structural Beams (along X) */}
      {zBeamPositions.map((bz) => (
        <mesh key={`zbeam-${bz}`} position={[0, 0.06, bz]}>
          <boxGeometry args={[width, 0.34, 0.42]} />
          <primitive object={mats.walnutBeam} attach="material" />
        </mesh>
      ))}

      {/* Recessed Coffer Frames with Antique Brass Border & Warm Cove Strips */}
      {cofferCentersX.map((cx) =>
        cofferCentersZ.map((cz) => {
          const isCenterBay = Math.abs(cx) === 3 && Math.abs(cz) === 2.5
          return (
            <group key={`coffer-${cx}-${cz}`} position={[cx, 0.14, cz]}>
              {/* Brass inner border */}
              <mesh position={[0, -0.02, 2.2]}>
                <boxGeometry args={[5.3, 0.04, 0.06]} />
                <primitive object={mats.antiqueBrass} attach="material" />
              </mesh>
              <mesh position={[0, -0.02, -2.2]}>
                <boxGeometry args={[5.3, 0.04, 0.06]} />
                <primitive object={mats.antiqueBrass} attach="material" />
              </mesh>
              <mesh position={[2.65, -0.02, 0]}>
                <boxGeometry args={[0.06, 0.04, 4.4]} />
                <primitive object={mats.antiqueBrass} attach="material" />
              </mesh>
              <mesh position={[-2.65, -0.02, 0]}>
                <boxGeometry args={[0.06, 0.04, 4.4]} />
                <primitive object={mats.antiqueBrass} attach="material" />
              </mesh>

              {/* Subtle warm cove light strip on selected inner bays */}
              {isCenterBay && (
                <mesh position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[1.05, 1.18, 24]} />
                  <primitive object={mats.coveGlow} attach="material" />
                </mesh>
              )}
            </group>
          )
        }),
      )}

      {/* Restrained Central Decorative Medallion & Historical Chandelier */}
      <group position={[0, -0.08, -0.5]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.55, 1.7, 0.14, 24]} />
          <primitive object={mats.agedIvoryCoffer} attach="material" />
        </mesh>
        <mesh position={[0, -0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.38, 0.05, 10, 28]} />
          <primitive object={mats.antiqueBrass} attach="material" />
        </mesh>

        {/* Suspension Rod */}
        <mesh position={[0, -0.85, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 1.5, 10]} />
          <primitive object={mats.antiqueBrass} attach="material" />
        </mesh>

        {/* Main Brass Ring */}
        <mesh position={[0, -1.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.92, 0.045, 10, 28]} />
          <primitive object={mats.antiqueBrass} attach="material" />
        </mesh>

        {/* 8 Warm Lantern Globes */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
          const angle = (idx * Math.PI * 2) / 8
          const lx = Math.cos(angle) * 0.92
          const lz = Math.sin(angle) * 0.92
          return (
            <group key={`lamp-${idx}`} position={[lx, -1.48, lz]}>
              <mesh>
                <cylinderGeometry args={[0.075, 0.095, 0.18, 12]} />
                <primitive object={mats.chandelierGlass} attach="material" />
              </mesh>
            </group>
          )
        })}

        {!isMobile && (
          <pointLight
            position={[0, -1.8, 0]}
            color="#fff0d4"
            intensity={4.5}
            distance={18}
            decay={1.4}
          />
        )}
      </group>
    </group>
  )
}
