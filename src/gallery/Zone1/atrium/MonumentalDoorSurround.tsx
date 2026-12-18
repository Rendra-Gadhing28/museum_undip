import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { assetCache } from '../cache'
import type { Zone1PortalDoor } from '../subRooms'
import { ARCHWAY_DIMENSIONS } from './archwayLayout'
import { createCorinthianCapitalGeometry } from './geometry/corinthianOrder'
import { createLaurelMedallionGeometry } from './geometry/ornaments'
import { createFlutedShaftGeometry, getAtticBaseProfile } from './geometry/profiles'
import { applyWorldBoxUVs } from './geometry/uvUtils'
import { WorldUVBox } from './geometry/WorldUVBox'
import { StaticMergeGroup } from './geometry/StaticMergeGroup'
import { createArchivoltGeometry, createKeystoneGeometry } from '../room01/room01Geometry'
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
    const rBot = 0.24
    const rTop = 0.205
    const shaftH = 3.55
    const capH = 0.67

    // Triangular Pediment (5.5m wide x 1.05m rise)
    const triPediment = assetCache.getGeometry('p3-door-tri-pediment', () => {
      const triShape = new THREE.Shape()
      triShape.moveTo(-2.75, 0)
      triShape.lineTo(2.75, 0)
      triShape.lineTo(0, 1.05)
      triShape.closePath()
      const g = new THREE.ExtrudeGeometry(triShape, { depth: 0.46, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 })
      g.translate(0, 0, -0.23)
      g.computeVertexNormals()
      return applyWorldBoxUVs(g, 2.0)
    })

    // Segmental Arched Pediment (5.5m wide x 0.95m rise)
    const segPediment = assetCache.getGeometry('p3-door-seg-pediment', () => {
      const segShape = new THREE.Shape()
      segShape.moveTo(-2.75, 0)
      for (let i = 0; i <= 16; i++) {
        const t = (i / 16) * Math.PI
        segShape.lineTo(-2.75 * Math.cos(t), 0.95 * Math.sin(t))
      }
      segShape.closePath()
      const g = new THREE.ExtrudeGeometry(segShape, { depth: 0.46, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 })
      g.translate(0, 0, -0.23)
      g.computeVertexNormals()
      return applyWorldBoxUVs(g, 2.0)
    })

    const medallion = assetCache.getGeometry('p3-door-medallion', () =>
      createLaurelMedallionGeometry(0.32),
    )
    const spandrelMedallion = assetCache.getGeometry('p3-arch-spandrel-med', () =>
      createLaurelMedallionGeometry(0.22),
    )

    // Layered Semicircular Archivolts & Sculpted Keystone
    const innerArchivolt = assetCache.getGeometry('p3-arch-inner-archivolt', () =>
      createArchivoltGeometry(
        ARCHWAY_DIMENSIONS.archRadius,
        ARCHWAY_DIMENSIONS.archRadius + 0.16,
        0.22,
        28,
      ),
    )
    const outerArchivolt = assetCache.getGeometry('p3-arch-outer-archivolt', () =>
      createArchivoltGeometry(
        ARCHWAY_DIMENSIONS.archRadius + 0.16,
        ARCHWAY_DIMENSIONS.archRadius + 0.36,
        0.28,
        28,
      ),
    )
    const keystone = assetCache.getGeometry('p3-arch-keystone', () =>
      createKeystoneGeometry(0.24, 0.36, 0.44, 0.32),
    )

    // Instanced Corinthian Column Geometries (for 10 flanking columns across 5 archways)
    const atticBase = assetCache.getGeometry('p3-port-attic-base', () => {
      const g = new THREE.LatheGeometry(getAtticBaseProfile(rBot), 24)
      g.computeVertexNormals()
      return g
    })
    const flutedShaft = assetCache.getGeometry(`p3-port-fluted-shaft-${isLowQuality ? 'low' : 'hi'}`, () =>
      createFlutedShaftGeometry(rBot, rTop, shaftH, isLowQuality ? 16 : 24, 4, 14),
    )
    const corinthianCapital = assetCache.getGeometry('p3-port-corinthian-cap', () =>
      createCorinthianCapitalGeometry(rTop, capH),
    )
    const astragalRing = assetCache.getGeometry('p4-port-astragal-ring', () =>
      new THREE.TorusGeometry(rTop + 0.015, 0.022, 8, 24),
    )
    const dentilBlock = assetCache.getGeometry('p4-port-dentil-block', () =>
      new THREE.BoxGeometry(0.11, 0.10, 0.14),
    )

    return {
      triPediment,
      segPediment,
      medallion,
      spandrelMedallion,
      innerArchivolt,
      outerArchivolt,
      keystone,
      atticBase,
      flutedShaft,
      corinthianCapital,
      astragalRing,
      dentilBlock,
    }
  }, [isLowQuality])

  // Compute world-space matrices for the 10 instanced Corinthian columns (2 per archway)
  const columnMatrices = useMemo(() => {
    const dummy = new THREE.Object3D()
    const colRot = new THREE.Euler()
    const colQuat = new THREE.Quaternion()
    const baseMats: THREE.Matrix4[] = []
    const shaftMats: THREE.Matrix4[] = []
    const capMats: THREE.Matrix4[] = []
    const astragalMats: THREE.Matrix4[] = []
    const dentilMats: THREE.Matrix4[] = []

    const colOffsetX = ARCHWAY_DIMENSIONS.columnOffsetX
    const colOffsetZ = 0.36

    for (const portal of portals) {
      const [px, py, pz] = portal.position
      const ry = portal.rotationY
      colRot.set(0, ry, 0)
      colQuat.setFromEuler(colRot)

      // Dentil molding row beneath the projecting cornice (y = 5.99m, z = 0.44m local)
      const dentilCount = 19
      for (let di = 0; di < dentilCount; di++) {
        const lx = -2.43 + di * 0.27
        const lz = 0.44
        const wx = px + lx * Math.cos(ry) + lz * Math.sin(ry)
        const wz = pz - lx * Math.sin(ry) + lz * Math.cos(ry)
        dummy.position.set(wx, py + 5.99, wz)
        dummy.quaternion.copy(colQuat)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        dentilMats.push(dummy.matrix.clone())
      }

      for (const side of [-1, 1]) {
        const localX = side * colOffsetX
        const worldX = px + localX * Math.cos(ry) + colOffsetZ * Math.sin(ry)
        const worldZ = pz - localX * Math.sin(ry) + colOffsetZ * Math.cos(ry)

        // Attic Base sits on 0.92m pedestal (0.92 -> 1.20m)
        dummy.position.set(worldX, py + 0.92, worldZ)
        dummy.quaternion.copy(colQuat)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        baseMats.push(dummy.matrix.clone())

        // Fluted Shaft (1.20 -> 4.75m, center at 2.975m)
        dummy.position.set(worldX, py + 2.975, worldZ)
        dummy.updateMatrix()
        shaftMats.push(dummy.matrix.clone())

        // Astragal Necking Ring at shaft-to-capital transition (y = 4.75m)
        dummy.position.set(worldX, py + 4.75, worldZ)
        dummy.quaternion.copy(colQuat)
        dummy.rotateX(Math.PI / 2)
        dummy.updateMatrix()
        astragalMats.push(dummy.matrix.clone())

        // Corinthian Capital (4.75 -> 5.42m, connecting directly to Entablature)
        dummy.position.set(worldX, py + 4.75, worldZ)
        dummy.quaternion.copy(colQuat)
        dummy.updateMatrix()
        capMats.push(dummy.matrix.clone())
      }
    }
    return { baseMats, shaftMats, capMats, astragalMats, dentilMats }
  }, [portals])

  const baseInstRef = useRef<THREE.InstancedMesh>(null)
  const shaftInstRef = useRef<THREE.InstancedMesh>(null)
  const capInstRef = useRef<THREE.InstancedMesh>(null)
  const astragalInstRef = useRef<THREE.InstancedMesh>(null)
  const dentilInstRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const apply = (mesh: THREE.InstancedMesh | null, list: THREE.Matrix4[]) => {
      if (!mesh || list.length === 0) return
      list.forEach((m, i) => mesh.setMatrixAt(i, m))
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
    apply(baseInstRef.current, columnMatrices.baseMats)
    apply(shaftInstRef.current, columnMatrices.shaftMats)
    apply(capInstRef.current, columnMatrices.capMats)
    apply(astragalInstRef.current, columnMatrices.astragalMats)
    apply(dentilInstRef.current, columnMatrices.dentilMats)
  }, [columnMatrices, geoms, mats, isLowQuality])

  return (
    <group name="MonumentalDoorSurrounds">
      {/* Instanced Fluted Corinthian Columns & Dentil Cornices (10 columns + 95 dentils) */}
      {portals.length > 0 && (
        <group name="ArchwayCorinthianColumns">
          <instancedMesh
            ref={baseInstRef}
            args={[geoms.atticBase, mats.stone, columnMatrices.baseMats.length]}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={shaftInstRef}
            args={[geoms.flutedShaft, mats.stone, columnMatrices.shaftMats.length]}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={astragalInstRef}
            args={[geoms.astragalRing, mats.frieze, columnMatrices.astragalMats.length]}
            receiveShadow
          />
          <instancedMesh
            ref={capInstRef}
            args={[geoms.corinthianCapital, mats.stone, columnMatrices.capMats.length]}
            castShadow
            receiveShadow
          />
          {!isLowQuality && (
            <instancedMesh
              ref={dentilInstRef}
              args={[geoms.dentilBlock, mats.frieze, columnMatrices.dentilMats.length]}
              receiveShadow
            />
          )}
        </group>
      )}

      <StaticMergeGroup name="MonumentalDoorSurroundMerged" chunkSize={16}>
      {portals.map((portal) => {
        const isTriangular = portal.id === 'yayasan-pendiri' || portal.id === 'rektorat-pimpinan'
        const isMezzanine = portal.id === 'muladi-dome'

        return (
          <group
            key={`surround-${portal.id}`}
            position={portal.position}
            rotation={[0, portal.rotationY, 0]}
          >
            {/* 1. Open Semicircular Archway Jambs, Recessed Moldings, Impost Blocks, Layered Archivolts & Keystone */}
            {[-1.63, 1.63].map((jx) => (
              <group key={`jamb-${jx}`}>
                <mesh position={[jx, 1.625, 0.14]} receiveShadow material={mats.stone}>
                  <WorldUVBox args={[0.18, 3.25, 0.24]} metersPerTile={2.0} />
                </mesh>
                {/* Sculpted Vertical Jamb Panel Bead */}
                <mesh position={[jx, 1.625, 0.265]} receiveShadow material={mats.frieze}>
                  <WorldUVBox args={[0.08, 2.85, 0.025]} metersPerTile={2.0} />
                </mesh>
                {/* Stepped Jamb Base Plinth */}
                <mesh position={[jx, 0.14, 0.16]} receiveShadow material={mats.stoneDark}>
                  <WorldUVBox args={[0.24, 0.28, 0.28]} metersPerTile={2.0} />
                </mesh>
                {/* Molded Impost Block at springing line (y = 3.25m) */}
                <mesh position={[jx, 3.22, 0.16]} receiveShadow material={mats.frieze}>
                  <WorldUVBox args={[0.32, 0.12, 0.30]} metersPerTile={2.0} />
                </mesh>
                <mesh position={[jx, 3.31, 0.17]} receiveShadow material={mats.stone}>
                  <WorldUVBox args={[0.36, 0.08, 0.34]} metersPerTile={2.0} />
                </mesh>
              </group>
            ))}

            {/* Inner & Outer Stepped Semicircular Archivolts */}
            <mesh
              position={[0, ARCHWAY_DIMENSIONS.springingY, 0.14]}
              geometry={geoms.innerArchivolt}
              material={mats.stone}
              castShadow
              receiveShadow
            />
            <mesh
              position={[0, ARCHWAY_DIMENSIONS.springingY, 0.16]}
              geometry={geoms.outerArchivolt}
              material={mats.frieze}
              castShadow
              receiveShadow
            />

            {/* Sculpted Central Keystone at Arch Apex */}
            <mesh
              position={[0, ARCHWAY_DIMENSIONS.apexY + 0.16, 0.20]}
              geometry={geoms.keystone}
              material={mats.stone}
              castShadow
              receiveShadow
            />

            {/* Spandrel Laurel Medallions */}
            {!isLowQuality &&
              [-1.46, 1.46].map((mx) => (
                <mesh
                  key={`spandrel-${mx}`}
                  position={[mx, 4.72, 0.14]}
                  geometry={geoms.spandrelMedallion}
                  material={mats.frieze}
                  castShadow
                />
              ))}

            {/* 2. Symmetrical Column Pedestals (localX = ±2.15m) & Bronze Sconce Brackets */}
            {[-ARCHWAY_DIMENSIONS.columnOffsetX, ARCHWAY_DIMENSIONS.columnOffsetX].map((px) => (
              <group key={`dpil-${px}`} position={[px, 0, 0.36]}>
                {/* Stepped Marble Plinth Base (0 -> 0.92m) */}
                <mesh position={[0, 0.10, 0]} castShadow receiveShadow material={mats.stoneDark}>
                  <WorldUVBox args={[0.84, 0.20, 0.84]} metersPerTile={2.0} />
                </mesh>
                <mesh position={[0, 0.52, 0]} castShadow receiveShadow material={mats.stoneDark}>
                  <WorldUVBox args={[0.70, 0.64, 0.70]} metersPerTile={2.0} />
                </mesh>
                <mesh position={[0, 0.88, 0]} castShadow receiveShadow material={mats.frieze}>
                  <WorldUVBox args={[0.78, 0.08, 0.78]} metersPerTile={2.0} />
                </mesh>

                {/* Bronze Wall Sconce Mounting Bracket */}
                <group position={[0, 2.75, 0.24]}>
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
                <WorldUVBox args={[5.25, 0.24, 0.42]} metersPerTile={2.0} />
              </mesh>
              {/* Carved Frieze */}
              <mesh position={[0, 0.42, 0]} castShadow receiveShadow material={mats.frieze}>
                <WorldUVBox args={[5.15, 0.36, 0.38]} metersPerTile={2.0} />
              </mesh>
              {/* Projecting Dentil Cornice */}
              <mesh position={[0, 0.74, 0.06]} castShadow receiveShadow material={mats.stone}>
                <WorldUVBox args={[5.68, 0.28, 0.56]} metersPerTile={2.0} />
              </mesh>
            </group>

            {/* 4. Restrained Pediment Variations (localY >= 6.30m) */}
            {isTriangular && (
              <group position={[0, 6.30, 0.26]}>
                <mesh geometry={geoms.triPediment} material={mats.stone} castShadow receiveShadow />
              </group>
            )}

            {!isTriangular && !isMezzanine && (
              <group position={[0, 6.30, 0.26]}>
                <mesh geometry={geoms.segPediment} material={mats.stone} castShadow receiveShadow />
                {/* Carved Keystone at Crown */}
                <mesh position={[0, 0.92, 0.06]} castShadow material={mats.stoneDark}>
                  <WorldUVBox args={[0.42, 0.52, 0.56]} metersPerTile={2.0} />
                </mesh>
              </group>
            )}

            {isMezzanine && (
              <group position={[0, 6.30, 0.26]}>
                {/* Broken-scroll pediment flanks + central classical urn finial */}
                {[-1.55, 1.55].map((bx) => (
                  <mesh key={`bped-${bx}`} position={[bx, 0.35, 0]} rotation={[0, 0, bx < 0 ? 0.28 : -0.28]} castShadow material={mats.stone}>
                    <WorldUVBox args={[2.1, 0.34, 0.46]} metersPerTile={2.0} />
                  </mesh>
                ))}
                <mesh position={[0, 0.25, 0]} castShadow material={mats.stoneDark}>
                  <WorldUVBox args={[0.68, 0.5, 0.44]} metersPerTile={2.0} />
                </mesh>
                <mesh position={[0, 0.72, 0]} material={mats.bronze}>
                  <sphereGeometry args={[0.24, 14, 10]} />
                </mesh>
              </group>
            )}
          </group>
        )
      })}
      </StaticMergeGroup>

      {/* Pediment laurel medallions kept outside StaticMergeGroup so quality switches never mutate merged chunks */}
      {!isLowQuality &&
        portals
          .filter((portal) => portal.id === 'yayasan-pendiri' || portal.id === 'rektorat-pimpinan')
          .map((portal) => (
            <group
              key={`surround-medallion-${portal.id}`}
              position={portal.position}
              rotation={[0, portal.rotationY, 0]}
            >
              <mesh position={[0, 6.72, 0.52]} geometry={geoms.medallion} material={mats.stoneDark} />
            </group>
          ))}
    </group>
  )
}
