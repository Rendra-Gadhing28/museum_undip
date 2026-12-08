import { useMemo } from 'react'
import * as THREE from 'three'
import { assetCache } from '../../Zone1/cache'
import { ZONE2_PALETTE } from '../layout'

interface HistoricalColumnProps {
  position: [number, number, number]
  height?: number
}

/**
 * Historical Fluted Limestone Column with Stepped Base & Simplified Ionic-Inspired Capital.
 * Shares geometries and PBR materials via assetCache for optimal draw-call performance.
 */
export function HistoricalColumn({ position, height = 7.8 }: HistoricalColumnProps) {
  const mats = useMemo(() => {
    return {
      limestone: assetCache.getPBRMaterial('z2-col-limestone', 'marble-accent', {
        color: ZONE2_PALETTE.agedIvory,
        repeat: [2, 4],
        roughness: 0.42,
        metalness: 0.04,
        normalScale: 0.25,
      }),
      taupeBase: assetCache.getMaterial('z2-col-taupe-base', () => new THREE.MeshStandardMaterial({
        color: ZONE2_PALETTE.antiqueTaupe,
        roughness: 0.65,
        metalness: 0.05,
      })),
      brass: assetCache.getPBRMaterial('z2-antique-brass', 'metal-gold', {
        color: ZONE2_PALETTE.antiqueBrass,
        roughness: 0.34,
        metalness: 0.84,
      }),
    }
  }, [])

  const shaftHeight = height - 0.95
  const geoms = useMemo(() => {
    return {
      plinthBottom: assetCache.getGeometry('z2-col-plinth-1', () => new THREE.BoxGeometry(0.96, 0.22, 0.96)),
      plinthMid: assetCache.getGeometry('z2-col-plinth-2', () => new THREE.BoxGeometry(0.82, 0.18, 0.82)),
      torusBase: assetCache.getGeometry('z2-col-torus-base', () => new THREE.CylinderGeometry(0.36, 0.4, 0.14, 16)),
      shaft: assetCache.getGeometry(`z2-col-shaft-${shaftHeight.toFixed(2)}`, () => new THREE.CylinderGeometry(0.28, 0.32, shaftHeight, 16)),
      neckRing: assetCache.getGeometry('z2-col-neck', () => new THREE.CylinderGeometry(0.33, 0.3, 0.08, 16)),
      abacus: assetCache.getGeometry('z2-col-abacus', () => new THREE.BoxGeometry(0.86, 0.16, 0.86)),
      echinus: assetCache.getGeometry('z2-col-echinus', () => new THREE.CylinderGeometry(0.4, 0.29, 0.18, 16)),
      volute: assetCache.getGeometry('z2-col-volute', () => new THREE.CylinderGeometry(0.11, 0.11, 0.78, 12)),
    }
  }, [shaftHeight])

  return (
    <group position={position}>
      {/* Stepped Stone Base */}
      <mesh geometry={geoms.plinthBottom} position={[0, 0.11, 0]} castShadow receiveShadow>
        <primitive object={mats.taupeBase} attach="material" />
      </mesh>
      <mesh geometry={geoms.plinthMid} position={[0, 0.31, 0]} castShadow receiveShadow>
        <primitive object={mats.limestone} attach="material" />
      </mesh>
      <mesh geometry={geoms.torusBase} position={[0, 0.47, 0]}>
        <primitive object={mats.limestone} attach="material" />
      </mesh>

      {/* Fluted-Proportion Cylindrical Shaft */}
      <mesh geometry={geoms.shaft} position={[0, 0.54 + shaftHeight / 2, 0]} castShadow receiveShadow>
        <primitive object={mats.limestone} attach="material" />
      </mesh>

      {/* Antique Brass Necking Collar */}
      <mesh geometry={geoms.neckRing} position={[0, height - 0.38, 0]}>
        <primitive object={mats.brass} attach="material" />
      </mesh>

      {/* Simplified Ionic-Inspired Capital */}
      <mesh geometry={geoms.echinus} position={[0, height - 0.25, 0]}>
        <primitive object={mats.limestone} attach="material" />
      </mesh>
      {/* Ionic Volute Scrolls (left & right) */}
      <mesh geometry={geoms.volute} position={[-0.32, height - 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <primitive object={mats.limestone} attach="material" />
      </mesh>
      <mesh geometry={geoms.volute} position={[0.32, height - 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <primitive object={mats.limestone} attach="material" />
      </mesh>
      <mesh geometry={geoms.abacus} position={[0, height - 0.08, 0]}>
        <primitive object={mats.taupeBase} attach="material" />
      </mesh>
    </group>
  )
}
