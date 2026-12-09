import { useMemo } from 'react'
import * as THREE from 'three'
import { assetCache } from '../cache'
import { HALL } from './atriumLayout'
import { getAtriumPBRMaterials } from './materials'

const AISLE_SCONCE_ZS = [28.0, 20.0, 12.0] as const

/**
 * Six classical bronze wall sconces mounted on the main aisle wall pilasters
 * (x = ±22.15, y = 3.2m, z = 28, 20, 12) matching the MonumentalDoorSurround sconces.
 */
export function AisleSconces() {
  const mats = useMemo(() => {
    const pbr = getAtriumPBRMaterials()
    return {
      bronze: pbr.bronzeDark,
      brass: pbr.brassAged,
      bulbGlow: assetCache.getMaterial('atr-sconce-bulb', () =>
        new THREE.MeshStandardMaterial({
          color: '#fff8ec',
          emissive: '#ffe0b5',
          emissiveIntensity: 2.1,
          roughness: 0.25,
        }),
      ),
    }
  }, [])

  return (
    <group name="AisleSconces">
      {[-1, 1].flatMap((side) => {
        const x = side * (HALL.halfWidth - 0.28)
        const rotY = side === -1 ? Math.PI / 2 : -Math.PI / 2
        return AISLE_SCONCE_ZS.map((sz) => (
          <group key={`aisle-sc-${side}-${sz}`} position={[x, 3.2, sz]} rotation={[0, rotY, 0]}>
            <mesh material={mats.bronze}>
              <cylinderGeometry args={[0.10, 0.12, 0.05, 12]} />
            </mesh>
            <mesh position={[0, 0.06, 0.11]} rotation={[0.45, 0, 0]} material={mats.brass}>
              <cylinderGeometry args={[0.022, 0.028, 0.24, 8]} />
            </mesh>
            <mesh position={[0, 0.20, 0.19]} material={mats.bulbGlow}>
              <sphereGeometry args={[0.085, 10, 8]} />
            </mesh>
          </group>
        ))
      })}
    </group>
  )
}
