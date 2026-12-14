import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { assetCache } from '../cache'
import { BAY_Z, GREAT_ARCH, HALL, HALL_CENTER_Z, HALL_LENGTH, MEZZANINE, NAVE, VAULT } from './atriumLayout'
import { createLaurelMedallionGeometry, createModillionBracketGeometry } from './geometry/ornaments'
import { applyWorldBoxUVs } from './geometry/uvUtils'
import { StaticMergeGroup } from './geometry/StaticMergeGroup'
import { WorldUVBox } from './geometry/WorldUVBox'
import { getAtriumPBRMaterials } from './materials'

/**
 * Continuous 3-part Classical Entablature & Projecting Modillion Cornice (y = 13.0 -> 14.5m)
 * plus Attic Springing Cornice (15.75 -> 16.05m) along both colonnades and nave ends.
 */
export function ArchitecturalCornice({ isLowQuality = false }: { isLowQuality?: boolean }) {
  const mats = useMemo(() => {
    const pbr = getAtriumPBRMaterials()
    return {
      stoneLight: pbr.travertineEntablature,
      friezeStone: pbr.limestoneTrim,
      dentilStone: pbr.travertineEntablature,
      reliefStone: pbr.travertineCapital,
      coveEmissive: assetCache.getMaterial('atr-cornice-cove-strip', () =>
        new THREE.MeshStandardMaterial({
          color: '#fff6e8',
          emissive: '#ffe4bc',
          emissiveIntensity: 1.65,
          roughness: 0.3,
        }),
      ),
    }
  }, [])

  const geoms = useMemo(() => ({
    dentil: assetCache.getGeometry('p2-dentil-block', () => new THREE.BoxGeometry(0.16, 0.14, 0.14)),
    modillion: assetCache.getGeometry('p2-modillion-bracket', () => createModillionBracketGeometry(0.16, 0.22, 0.36)),
    medallion: assetCache.getGeometry('p2-frieze-medallion', () => createLaurelMedallionGeometry(0.24)),
  }), [])

  const dentilRef = useRef<THREE.InstancedMesh>(null)
  const modillionRef = useRef<THREE.InstancedMesh>(null)
  const medallionRef = useRef<THREE.InstancedMesh>(null)

  // Bay center Z positions for frieze laurel medallions
  const friezeMedallionZs = useMemo(() => [28.0, 20.0, 12.0, 4.0, -4.0, -14.8], [])

  const instanceMatrices = useMemo(() => {
    const dummy = new THREE.Object3D()
    const dentils: THREE.Matrix4[] = []
    const modillions: THREE.Matrix4[] = []
    const medallions: THREE.Matrix4[] = []

    // Along both nave colonnades (x = ±11.0, facing inward toward nave AND outward toward aisle)
    for (const side of [-1, 1]) {
      const inwardX = side * NAVE.halfWidth - side * 0.84
      const rotY = side === -1 ? Math.PI / 2 : -Math.PI / 2

      for (let z = HALL.zBack + 0.6; z <= HALL.zFront - 0.6; z += 0.36) {
        dummy.position.set(inwardX, 14.06, z)
        dummy.rotation.set(0, rotY, 0)
        dummy.updateMatrix()
        dentils.push(dummy.matrix.clone())
      }

      for (let z = HALL.zBack + 1.0; z <= HALL.zFront - 1.0; z += 1.0) {
        dummy.position.set(inwardX - side * 0.12, 14.24, z)
        dummy.rotation.set(0, rotY, 0)
        dummy.updateMatrix()
        modillions.push(dummy.matrix.clone())
      }

      for (const mz of friezeMedallionZs) {
        dummy.position.set(side * NAVE.halfWidth - side * 0.69, 13.72, mz)
        dummy.rotation.set(0, -side * (Math.PI / 2), 0)
        dummy.updateMatrix()
        medallions.push(dummy.matrix.clone())
      }
    }

    return { dentils, modillions, medallions }
  }, [friezeMedallionZs])

  useEffect(() => {
    if (medallionRef.current) {
      instanceMatrices.medallions.forEach((m, i) => medallionRef.current!.setMatrixAt(i, m))
      medallionRef.current.instanceMatrix.needsUpdate = true
      medallionRef.current.computeBoundingSphere()
    }
    if (isLowQuality) return
    if (dentilRef.current) {
      instanceMatrices.dentils.forEach((m, i) => dentilRef.current!.setMatrixAt(i, m))
      dentilRef.current.instanceMatrix.needsUpdate = true
      dentilRef.current.computeBoundingSphere()
    }
    if (modillionRef.current) {
      instanceMatrices.modillions.forEach((m, i) => modillionRef.current!.setMatrixAt(i, m))
      modillionRef.current.instanceMatrix.needsUpdate = true
      modillionRef.current.computeBoundingSphere()
    }
  }, [instanceMatrices, isLowQuality])

  return (
    <group name="ArchitecturalCornice">
      <StaticMergeGroup name="ArchitecturalCorniceMerged" chunkSize={8}>
      {[-1, 1].map((side) => (
        <group key={`entab-side-${side}`} position={[side * NAVE.halfWidth, 0, HALL_CENTER_Z]}>
          {/* 1. Three-Fascia Stepped Architrave (13.00 -> 13.44m) */}
          <mesh position={[0, 13.08, 0]} castShadow receiveShadow material={mats.stoneLight}>
            <WorldUVBox args={[1.38, 0.16, HALL_LENGTH]} metersPerTile={2.5} />
          </mesh>
          <mesh position={[0, 13.23, 0]} castShadow receiveShadow material={mats.stoneLight}>
            <WorldUVBox args={[1.46, 0.14, HALL_LENGTH]} metersPerTile={2.5} />
          </mesh>
          <mesh position={[0, 13.38, 0]} castShadow receiveShadow material={mats.dentilStone}>
            <WorldUVBox args={[1.56, 0.14, HALL_LENGTH]} metersPerTile={2.5} />
          </mesh>

          {/* 2. Recessed Classical Frieze (13.44 -> 14.00m) */}
          <mesh position={[0, 13.72, 0]} castShadow receiveShadow material={mats.friezeStone}>
            <WorldUVBox args={[1.36, 0.56, HALL_LENGTH]} metersPerTile={2.5} />
          </mesh>

          {/* 3. Cornice Corona & Cyma Recta Cap (14.00 -> 14.50m) */}
          <mesh position={[0, 14.04, 0]} castShadow receiveShadow material={mats.stoneLight}>
            <WorldUVBox args={[1.64, 0.12, HALL_LENGTH]} metersPerTile={2.5} />
          </mesh>
          <mesh position={[0, 14.36, 0]} castShadow receiveShadow material={mats.dentilStone}>
            <WorldUVBox args={[2.06, 0.22, HALL_LENGTH]} metersPerTile={2.5} />
          </mesh>
          <mesh position={[0, 14.48, 0]} castShadow receiveShadow material={mats.stoneLight}>
            <WorldUVBox args={[2.16, 0.08, HALL_LENGTH]} metersPerTile={2.5} />
          </mesh>

          {/* 4. Attic Wall & Vault Springing Cornice (14.50 -> 16.05m) */}
          <mesh position={[side * 0.22, 15.22, 0]} castShadow receiveShadow material={mats.friezeStone}>
            <WorldUVBox args={[0.48, 1.44, HALL_LENGTH]} metersPerTile={2.5} />
          </mesh>
          <mesh position={[-side * 0.08, VAULT.springY - 0.18, 0]} castShadow receiveShadow material={mats.stoneLight}>
            <WorldUVBox args={[0.62, 0.16, HALL_LENGTH]} metersPerTile={2.5} />
          </mesh>
          <mesh position={[-side * 0.16, VAULT.springY - 0.04, 0]} castShadow receiveShadow material={mats.dentilStone}>
            <WorldUVBox args={[0.78, 0.14, HALL_LENGTH]} metersPerTile={2.5} />
          </mesh>
          {/* Emissive cove strip replacing cornice RectAreaLight */}
          <mesh position={[-side * 0.55, 14.55, 0]} material={mats.coveEmissive}>
            <boxGeometry args={[0.14, 0.05, HALL_LENGTH - 1.2]} />
          </mesh>
        </group>
      ))}

      {/* Front & Back Nave End Entablatures (z = +32.65 & -21.65) */}
      {[HALL.zFront - 0.35, HALL.zBack + 0.35].map((ez, idx) => (
        <group key={`end-entab-${idx}`} position={[0, 0, ez]}>
          <mesh position={[0, 13.22, 0]} castShadow receiveShadow material={mats.stoneLight}>
            <WorldUVBox args={[NAVE.width, 0.44, 0.72]} metersPerTile={2.5} />
          </mesh>
          <mesh position={[0, 13.72, 0]} castShadow receiveShadow material={mats.friezeStone}>
            <WorldUVBox args={[NAVE.width, 0.56, 0.66]} metersPerTile={2.5} />
          </mesh>
          <mesh position={[0, 14.34, 0]} castShadow receiveShadow material={mats.dentilStone}>
            <WorldUVBox args={[NAVE.width, 0.36, 0.94]} metersPerTile={2.5} />
          </mesh>
          <mesh position={[0, 15.22, 0]} castShadow receiveShadow material={mats.friezeStone}>
            <WorldUVBox args={[NAVE.width, 1.44, 0.5]} metersPerTile={2.5} />
          </mesh>
          <mesh position={[0, VAULT.springY - 0.08, 0]} castShadow receiveShadow material={mats.dentilStone}>
            <WorldUVBox args={[NAVE.width, 0.24, 0.78]} metersPerTile={2.5} />
          </mesh>
        </group>
      ))}
      </StaticMergeGroup>

      {/* Instanced Frieze Medallions Centered Over Each Structural Bay */}
      <instancedMesh
        ref={medallionRef}
        args={[geoms.medallion, mats.reliefStone, instanceMatrices.medallions.length]}
      />

      {/* Instanced 3D Dentils & Modillion Brackets */}
      {!isLowQuality && (
        <>
          <instancedMesh
            ref={dentilRef}
            args={[geoms.dentil, mats.dentilStone, instanceMatrices.dentils.length]}
          />
          <instancedMesh
            ref={modillionRef}
            args={[geoms.modillion, mats.dentilStone, instanceMatrices.modillions.length]}
          />
        </>
      )}
    </group>
  )
}

/**
 * Builds radial beveled voussoirs + projecting carved keystone for an elliptical arch in YZ plane.
 */
function createArchVoussoirsAndKeystone(
  halfSpan: number,
  rise: number,
  springY: number,
  centerZ: number,
  archWidthX: number,
  voussoirCount = 21,
): { voussoirs: THREE.BufferGeometry; keystone: THREE.BufferGeometry } {
  const parts: THREE.BufferGeometry[] = []
  const mat = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const pos = new THREE.Vector3()
  const scl = new THREE.Vector3(1, 1, 1)

  const midIdx = Math.floor(voussoirCount / 2)
  let keystoneGeom: THREE.BufferGeometry | null = null

  for (let i = 0; i < voussoirCount; i++) {
    const t = ((i + 0.5) / voussoirCount) * Math.PI
    const u = halfSpan * Math.cos(t)
    const v = springY + rise * Math.sin(t)
    // Tangent along ellipse
    const du = -halfSpan * Math.sin(t)
    const dv = rise * Math.cos(t)
    const angle = Math.atan2(dv, du)

    const isKey = i === midIdx
    const blockH = isKey ? 1.18 : 0.86
    const blockW = isKey ? 0.62 : (Math.PI * halfSpan) / voussoirCount * 0.84
    const blockD = isKey ? archWidthX + 0.26 : archWidthX + (i % 2 === 0 ? 0.08 : 0.02)

    // Offset outward along radial normal
    const nx = Math.cos(t)
    const ny = Math.sin(t)
    const cz = centerZ + u + nx * (blockH * 0.48)
    const cy = v + ny * (blockH * 0.48)

    const box = new THREE.BoxGeometry(blockD, blockH, blockW)
    q.setFromEuler(new THREE.Euler(angle - Math.PI / 2, 0, 0))
    pos.set(0, cy, cz)
    mat.compose(pos, q, scl)

    if (isKey) {
      box.applyMatrix4(mat)
      keystoneGeom = box
    } else {
      const nonIdx = box.toNonIndexed()
      nonIdx.applyMatrix4(mat)
      nonIdx.deleteAttribute('uv')
      parts.push(nonIdx)
      box.dispose()
    }
  }

  const voussoirs = mergeGeometries(parts, false)
  parts.forEach((p) => p.dispose())
  voussoirs.computeVertexNormals()
  return {
    voussoirs: applyWorldBoxUVs(voussoirs, 2.0),
    keystone: applyWorldBoxUVs(keystoneGeom ?? new THREE.BoxGeometry(1, 1, 1), 1.5),
  }
}

/**
 * Detailed Great Bay Arches (Bay D: z = -8 -> -21.6) & Mezzanine Segmental Arches.
 * Features molded impost blocks, stepped archivolt moldings, 21 radial voussoirs,
 * and projecting carved keystones.
 */
export function DecorativeArches() {
  const mats = useMemo(() => {
    const pbr = getAtriumPBRMaterials()
    return {
      archStone: pbr.travertineArch,
      voussoirStone: pbr.limestoneTrim,
      keystoneStone: pbr.travertineCapital,
      impostStone: pbr.marblePedestal,
    }
  }, [])

  const geoms = useMemo(() => {
    const halfSpan = Math.abs(GREAT_ARCH.zFrom - GREAT_ARCH.zTo) / 2 // 6.8m
    const centerZ = (GREAT_ARCH.zFrom + GREAT_ARCH.zTo) / 2 // -14.8m
    const rise = GREAT_ARCH.crownY - GREAT_ARCH.springY // 6.75m

    // Inner stepped archivolt ring (cached in assetCache)
    const archivolt = assetCache.getGeometry('p2-great-arch-archivolt', () => {
      const steps = 32
      const shape = new THREE.Shape()
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI
        const u = halfSpan * Math.cos(t)
        const v = GREAT_ARCH.springY + rise * Math.sin(t)
        if (i === 0) shape.moveTo(u, v)
        else shape.lineTo(u, v)
      }
      for (let i = steps; i >= 0; i--) {
        const t = (i / steps) * Math.PI
        const u = (halfSpan + 0.55) * Math.cos(t)
        const v = GREAT_ARCH.springY + (rise + 0.55) * Math.sin(t)
        shape.lineTo(u, v)
      }
      shape.closePath()
      const g = new THREE.ExtrudeGeometry(shape, { depth: 1.38, bevelEnabled: false, curveSegments: 1 })
      g.translate(0, 0, -0.69)
      g.rotateY(Math.PI / 2)
      g.translate(0, 0, centerZ)
      g.computeVertexNormals()
      return applyWorldBoxUVs(g, 2.5)
    })

    // Ensure both voussoirs and keystone are built once and cached in assetCache
    let cachedKeystone = assetCache.getGeometry('p2-great-arch-keystone', () => {
      const built = createArchVoussoirsAndKeystone(halfSpan, rise, GREAT_ARCH.springY, centerZ, 1.48, 21)
      assetCache.getGeometry('p2-great-arch-voussoirs', () => built.voussoirs)
      return built.keystone
    })
    const voussoirs = assetCache.getGeometry('p2-great-arch-voussoirs', () => {
      const built = createArchVoussoirsAndKeystone(halfSpan, rise, GREAT_ARCH.springY, centerZ, 1.48, 21)
      cachedKeystone = built.keystone
      return built.voussoirs
    })

    // Segmental mezzanine pier arch (cached in assetCache)
    const segArch = assetCache.getGeometry('p2-mezz-seg-arch', () => {
      const segSpan = 3.5
      const segRise = 1.15
      const segShape = new THREE.Shape()
      for (let i = 0; i <= 18; i++) {
        const t = (i / 18) * Math.PI
        const x = segSpan * Math.cos(t)
        const y = segRise * Math.sin(t)
        if (i === 0) segShape.moveTo(x, y)
        else segShape.lineTo(x, y)
      }
      for (let i = 18; i >= 0; i--) {
        const t = (i / 18) * Math.PI
        const x = (segSpan + 0.36) * Math.cos(t)
        const y = (segRise + 0.36) * Math.sin(t)
        segShape.lineTo(x, y)
      }
      segShape.closePath()
      const g = new THREE.ExtrudeGeometry(segShape, { depth: 0.92, bevelEnabled: false, curveSegments: 1 })
      g.translate(0, 0, -0.46)
      g.computeVertexNormals()
      return applyWorldBoxUVs(g, 2.0)
    })

    return { archivolt, voussoirs, keystone: cachedKeystone, segArch }
  }, [])

  return (
    <group name="DecorativeArches">
      {/* Great Bay Arches (Left & Right at x = ±11.0, z = -8 -> -21.6) */}
      {[-1, 1].map((side) => (
        <group key={`great-arch-${side}`} position={[side * NAVE.halfWidth, 0, 0]}>
          <mesh geometry={geoms.archivolt} material={mats.archStone} castShadow receiveShadow />
          <mesh geometry={geoms.voussoirs} material={mats.voussoirStone} castShadow receiveShadow />
          <mesh geometry={geoms.keystone} material={mats.keystoneStone} castShadow receiveShadow />

          {/* Molded Impost Blocks at Arch Springing (z = -8.0 & z = -21.6, y = 7.7m) */}
          {[GREAT_ARCH.zFrom, GREAT_ARCH.zTo].map((iz, ii) => (
            <group key={`impost-${ii}`} position={[0, GREAT_ARCH.springY - 0.16, iz]}>
              <mesh castShadow receiveShadow material={mats.impostStone}>
                <WorldUVBox args={[1.65, 0.24, 1.55]} metersPerTile={2.5} />
              </mesh>
              <mesh position={[0, 0.18, 0]} castShadow receiveShadow material={mats.keystoneStone}>
                <WorldUVBox args={[1.82, 0.14, 1.72]} metersPerTile={2.5} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Mezzanine Under-Deck Segmental Arches (spanning x = -11..-4, -4..+4, +4..+11 at z = -14.0) */}
      {[-7.5, 0, 7.5].map((ax) => (
        <group key={`mezz-arch-${ax}`} position={[ax, 3.35, MEZZANINE.zBridge]}>
          <mesh geometry={geoms.segArch} material={mats.archStone} castShadow receiveShadow />
          {/* Keystone */}
          <mesh position={[0, 1.28, 0]} castShadow material={mats.keystoneStone}>
            <WorldUVBox args={[0.38, 0.54, 1.06]} metersPerTile={2.5} />
          </mesh>
        </group>
      ))}

      {/* Upper Bay Grid Transverse Arch Headers across Nave Entrance/End */}
      {BAY_Z.slice(0, 1).map((bz) => (
        <mesh key={`bay-marker-${bz}`} position={[0, 14.48, bz]} material={mats.impostStone}>
          <boxGeometry args={[0.01, 0.01, 0.01]} />
        </mesh>
      ))}
    </group>
  )
}
