import { useMemo } from 'react'
import * as THREE from 'three'
import { assetCache } from '../cache'
import type { Zone1PortalDoor } from '../subRooms'
import { createLaurelMedallionGeometry } from './geometry/ornaments'
import { applyWorldBoxUVs } from './geometry/uvUtils'
import { getAtriumPBRMaterials } from './materials'

interface MonumentalDoorSurroundProps {
  portals: Zone1PortalDoor[]
  isLowQuality?: boolean
}

/**
 * Five Monumental Neo-Renaissance Door Surrounds wrapping ZONE1_PORTAL_DOORS.
 * All geometry sits strictly outside the 3.70m x 5.40m PortalDoor envelope and
 * leaves >= 2.6m clear approach space.
 * Features restrained pediment variation:
 * - Rooms 01 & 03: Triangular classical pediment with laurel medallion
 * - Rooms 02 & 04: Segmental arched pediment with carved keystone
 * - Room 05 (Mezzanine): Broken-scroll pediment with central finial urn
 */
export function MonumentalDoorSurround({ portals, isLowQuality = false }: MonumentalDoorSurroundProps) {
  const mats = useMemo(() => {
    const pbr = getAtriumPBRMaterials()
    return {
      stone: pbr.travertineDoor,
      stoneDark: pbr.marblePedestal,
      frieze: pbr.limestoneTrim,
      bronze: pbr.bronzeDark,
      sconceBulb: assetCache.getMaterial('atr-sconce-bulb', () =>
        new THREE.MeshStandardMaterial({
          color: '#fff8ec',
          emissive: '#ffe0b5',
          emissiveIntensity: 2.1,
          roughness: 0.25,
        }),
      ),
    }
  }, [])

  const geoms = useMemo(() => {
    // Triangular Pediment (5.5m wide x 1.05m rise)
    const triShape = new THREE.Shape()
    triShape.moveTo(-2.75, 0)
    triShape.lineTo(2.75, 0)
    triShape.lineTo(0, 1.05)
    triShape.closePath()
    const triPediment = new THREE.ExtrudeGeometry(triShape, { depth: 0.46, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 })
    triPediment.translate(0, 0, -0.23)
    triPediment.computeVertexNormals()
    applyWorldBoxUVs(triPediment, 2.0)

    // Segmental Arched Pediment (5.5m wide x 0.95m rise)
    const segShape = new THREE.Shape()
    segShape.moveTo(-2.75, 0)
    for (let i = 0; i <= 16; i++) {
      const t = (i / 16) * Math.PI
      segShape.lineTo(-2.75 * Math.cos(t), 0.95 * Math.sin(t))
    }
    segShape.closePath()
    const segPediment = new THREE.ExtrudeGeometry(segShape, { depth: 0.46, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 })
    segPediment.translate(0, 0, -0.23)
    segPediment.computeVertexNormals()
    applyWorldBoxUVs(segPediment, 2.0)

    const medallion = createLaurelMedallionGeometry(0.32)

    return { triPediment, segPediment, medallion }
  }, [])

  return (
    <group name="MonumentalDoorSurrounds">
      {portals.map((portal) => {
        const isTriangular = portal.id === 'yayasan-pendiri' || portal.id === 'rektorat-pimpinan'
        const isMezzanine = portal.id === 'muladi-dome'

        return (
          <group
            key={`surround-${portal.id}`}
            position={portal.position}
            rotation={[0, portal.rotationY, 0]}
          >
            {/* 1. Stepped Stone Architrave Jambs (strictly outside ±1.56m door frame) */}
            {[-1.72, 1.72].map((jx) => (
              <mesh key={`jamb-${jx}`} position={[jx, 2.08, 0.14]} castShadow receiveShadow material={mats.stone}>
                <boxGeometry args={[0.30, 4.16, 0.24]} />
              </mesh>
            ))}

            {/* 2. Flanking Engaged Composite Pilasters (localX = ±2.24m, clear of ±1.85m plaque) */}
            {[-2.24, 2.24].map((px) => (
              <group key={`dpil-${px}`} position={[px, 0, 0.24]}>
                {/* Plinth Base */}
                <mesh position={[0, 0.56, 0]} castShadow receiveShadow material={mats.stoneDark}>
                  <boxGeometry args={[0.74, 1.12, 0.44]} />
                </mesh>
                {/* Fluted Pilaster Shaft */}
                <mesh position={[0, 3.05, 0]} castShadow receiveShadow material={mats.stone}>
                  <boxGeometry args={[0.56, 3.86, 0.34]} />
                </mesh>
                {/* Pilaster Capital */}
                <mesh position={[0, 5.22, 0]} castShadow receiveShadow material={mats.stone}>
                  <boxGeometry args={[0.76, 0.48, 0.44]} />
                </mesh>

                {/* Bronze Wall Sconce Mounting Bracket (light attachment point for Phase 03) */}
                <group position={[0, 2.85, 0.22]}>
                  <mesh material={mats.bronze}>
                    <cylinderGeometry args={[0.09, 0.11, 0.04, 12]} />
                  </mesh>
                  <mesh position={[0, 0.06, 0.10]} rotation={[0.4, 0, 0]} material={mats.bronze}>
                    <cylinderGeometry args={[0.02, 0.025, 0.22, 8]} />
                  </mesh>
                  <mesh position={[0, 0.18, 0.18]} material={mats.sconceBulb}>
                    <sphereGeometry args={[0.08, 10, 8]} />
                  </mesh>
                </group>
              </group>
            ))}

            {/* 3. Overhead Entablature & Cornice (localY = 5.42 -> 6.38m, strictly above 5.32m plaque top) */}
            <group position={[0, 5.42, 0.26]}>
              {/* Architrave */}
              <mesh position={[0, 0.12, 0]} castShadow receiveShadow material={mats.stone}>
                <boxGeometry args={[5.25, 0.24, 0.42]} />
              </mesh>
              {/* Carved Frieze */}
              <mesh position={[0, 0.42, 0]} castShadow receiveShadow material={mats.frieze}>
                <boxGeometry args={[5.15, 0.36, 0.38]} />
              </mesh>
              {/* Projecting Dentil Cornice */}
              <mesh position={[0, 0.74, 0.06]} castShadow receiveShadow material={mats.stone}>
                <boxGeometry args={[5.68, 0.28, 0.56]} />
              </mesh>
            </group>

            {/* 4. Restrained Pediment Variations (localY >= 6.30m) */}
            {isTriangular && (
              <group position={[0, 6.30, 0.26]}>
                <mesh geometry={geoms.triPediment} material={mats.stone} castShadow receiveShadow />
                {!isLowQuality && (
                  <mesh position={[0, 0.42, 0.26]} geometry={geoms.medallion} material={mats.stoneDark} castShadow />
                )}
              </group>
            )}

            {!isTriangular && !isMezzanine && (
              <group position={[0, 6.30, 0.26]}>
                <mesh geometry={geoms.segPediment} material={mats.stone} castShadow receiveShadow />
                {/* Carved Keystone at Crown */}
                <mesh position={[0, 0.92, 0.06]} castShadow material={mats.stoneDark}>
                  <boxGeometry args={[0.42, 0.52, 0.56]} />
                </mesh>
              </group>
            )}

            {isMezzanine && (
              <group position={[0, 6.30, 0.26]}>
                {/* Broken-scroll pediment flanks + central classical urn finial */}
                {[-1.55, 1.55].map((bx) => (
                  <mesh key={`bped-${bx}`} position={[bx, 0.35, 0]} rotation={[0, 0, bx < 0 ? 0.28 : -0.28]} castShadow material={mats.stone}>
                    <boxGeometry args={[2.1, 0.34, 0.46]} />
                  </mesh>
                ))}
                <mesh position={[0, 0.25, 0]} castShadow material={mats.stoneDark}>
                  <boxGeometry args={[0.68, 0.5, 0.44]} />
                </mesh>
                <mesh position={[0, 0.72, 0]} castShadow material={mats.bronze}>
                  <sphereGeometry args={[0.24, 14, 10]} />
                </mesh>
              </group>
            )}
          </group>
        )
      })}
    </group>
  )
}
