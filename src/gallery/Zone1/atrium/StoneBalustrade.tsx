import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { assetCache } from '../cache'
import { AISLE, HALL, MEZZANINE, NAVE } from './atriumLayout'
import { computeAtriumStairSteps, STAIR_PARAMS } from './stairPath'
import { getBalusterProfile } from './geometry/profiles'
import { applyWorldBoxUVs } from './geometry/uvUtils'
import { StaticMergeGroup } from './geometry/StaticMergeGroup'
import { WorldUVBox } from './geometry/WorldUVBox'
import { getAtriumPBRMaterials } from './materials'

/**
 * Detailed Classical Stone Balustrades, Mezzanine Gallery & Twin Curved Staircases:
 * - Lathe-turned double-pear stone balusters (InstancedMesh)
 * - Molded stone base plinths, continuous profiled top handrails & paneled newel posts
 * - Twin S-curve staircases preserving exact ThirdPersonControls step height & curve
 * - Continuous swept aged-brass handrails along both stair curves
 */
export function StoneBalustrade({ isLowQuality = false }: { isLowQuality?: boolean }) {
  const mats = useMemo(() => {
    const pbr = getAtriumPBRMaterials()
    return {
      marbleTread: pbr.marbleTread,
      limestone: pbr.limestoneBalustrade,
      stoneDark: pbr.marblePedestal,
      agedBrass: pbr.brassAged,
      soffit: pbr.plasterCeiling,
    }
  }, [])

  const stairData = useMemo(() => computeAtriumStairSteps(), [])

  const geoms = useMemo(() => {
    // 1. Turned classical stone baluster
    const baluster = assetCache.getGeometry('p2-stone-baluster', () => {
      const g = new THREE.LatheGeometry(getBalusterProfile(), 14)
      g.computeVertexNormals()
      return g
    })

    // 2. Merged solid stair body + overhanging bullnose marble treads (1:1 walk height!)
    const mergedStairBody = assetCache.getGeometry('p2-merged-stair-body', () => {
      const parts: THREE.BufferGeometry[] = []
      const m = new THREE.Matrix4()
      const q = new THREE.Quaternion()
      const pos = new THREE.Vector3()
      const scl = new THREE.Vector3(1, 1, 1)

      stairData.allSteps.forEach((step) => {
        // Under-riser block (slightly recessed)
        const riserH = Math.max(0.08, step.topY - 0.06)
        const riser = new THREE.BoxGeometry(STAIR_PARAMS.stairWidth - 0.08, riserH, STAIR_PARAMS.treadDepth - 0.04)
        q.setFromEuler(new THREE.Euler(0, step.rotY, 0))
        pos.set(step.cx, riserH / 2, step.cz)
        m.compose(pos, q, scl)
        riser.applyMatrix4(m)
        parts.push(riser)
      })

      const merged = mergeGeometries(parts, false)
      parts.forEach((p) => p.dispose())
      return applyWorldBoxUVs(merged, 1.5)
    })

    const mergedTreads = assetCache.getGeometry('p2-merged-stair-treads', () => {
      const parts: THREE.BufferGeometry[] = []
      const m = new THREE.Matrix4()
      const q = new THREE.Quaternion()
      const pos = new THREE.Vector3()
      const scl = new THREE.Vector3(1, 1, 1)

      stairData.allSteps.forEach((step) => {
        const tread = new THREE.BoxGeometry(STAIR_PARAMS.stairWidth + 0.08, 0.065, STAIR_PARAMS.treadDepth + 0.05)
        q.setFromEuler(new THREE.Euler(0, step.rotY, 0))
        pos.set(step.cx, step.topY - 0.0325, step.cz + 0.015)
        m.compose(pos, q, scl)
        tread.applyMatrix4(m)
        parts.push(tread)
      })

      const merged = mergeGeometries(parts, false)
      parts.forEach((p) => p.dispose())
      return applyWorldBoxUVs(merged, 1.5)
    })

    // 3. Swept Aged-Brass Handrails along Left & Right S-Curve Stairs (inner & outer)
    const buildStairRailTube = (steps: typeof stairData.leftSteps, sideOffsetX: number) => {
      const pts = steps.map((st) => {
        const dx = Math.cos(st.rotY) * sideOffsetX
        const dz = -Math.sin(st.rotY) * sideOffsetX
        return new THREE.Vector3(st.cx + dx, st.topY + 1.02, st.cz + dz)
      })
      const curve = new THREE.CatmullRomCurve3(pts)
      return new THREE.TubeGeometry(curve, 36, 0.042, 8, false)
    }

    const stairHandrails = assetCache.getGeometry('p2-stair-handrails', () => {
      const half = STAIR_PARAMS.stairWidth / 2 - 0.14
      const tubes = [
        buildStairRailTube(stairData.leftSteps, -half),
        buildStairRailTube(stairData.leftSteps, half),
        buildStairRailTube(stairData.rightSteps, -half),
        buildStairRailTube(stairData.rightSteps, half),
      ]
      const merged = mergeGeometries(tubes, false)
      tubes.forEach((t) => t.dispose())
      return merged
    })

    return { baluster, mergedStairBody, mergedTreads, stairHandrails }
  }, [stairData])

  // Compute all instanced baluster positions: Mezzanine + Loggias + Staircases
  const balusterMatrices = useMemo(() => {
    const dummy = new THREE.Object3D()
    const list: THREE.Matrix4[] = []
    const stepSpacing = 0.34

    // A. Mezzanine Center Bridge (x = -11.0 .. +11.0, z = -14.0, base y = 4.94 + 0.16)
    for (let x = -10.8; x <= 10.81; x += stepSpacing) {
      dummy.position.set(x, MEZZANINE.walkY + 0.16, MEZZANINE.zBridge)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      list.push(dummy.matrix.clone())
    }

    // B. Mezzanine Outer Wings (|x| = 15.0 .. HALL.halfWidth - 0.3)
    for (const side of [-1, 1]) {
      for (let ax = 15.0; ax <= HALL.halfWidth - 0.35; ax += stepSpacing) {
        dummy.position.set(side * ax, MEZZANINE.walkY + 0.16, MEZZANINE.zBridge)
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        list.push(dummy.matrix.clone())
      }
    }

    // C. Visual-Only Upper Loggias (x = ±11.0, y = 9.16 + 0.16, between nave columns)
    const loggiaSpans: [number, number][] = [
      [24.75, 31.85],
      [16.7, 23.3],
      [8.7, 15.3],
      [0.7, 7.3],
      [-7.3, -0.7],
    ]
    for (const side of [-1, 1]) {
      for (const [z0, z1] of loggiaSpans) {
        for (let z = z0; z <= z1; z += 0.38) {
          dummy.position.set(side * NAVE.halfWidth, AISLE.lowerCeilingY + 0.32, z)
          dummy.rotation.set(0, 0, 0)
          dummy.updateMatrix()
          list.push(dummy.matrix.clone())
        }
      }
    }

    // D. Twin Curved Staircases (every step on both inner & outer edges)
    const half = STAIR_PARAMS.stairWidth / 2 - 0.14
    stairData.allSteps.forEach((st) => {
      for (const sideOffset of [-half, half]) {
        const dx = Math.cos(st.rotY) * sideOffset
        const dz = -Math.sin(st.rotY) * sideOffset
        dummy.position.set(st.cx + dx, st.topY + 0.12, st.cz + dz)
        dummy.rotation.set(0, st.rotY, 0)
        dummy.updateMatrix()
        list.push(dummy.matrix.clone())
      }
    })

    return list
  }, [stairData])

  const balusterInstRef = useRef<THREE.InstancedMesh>(null)
  useEffect(() => {
    if (isLowQuality) return
    if (balusterInstRef.current) {
      balusterMatrices.forEach((m, i) => balusterInstRef.current!.setMatrixAt(i, m))
      balusterInstRef.current.instanceMatrix.needsUpdate = true
      balusterInstRef.current.computeBoundingSphere()
    }
  }, [balusterMatrices, isLowQuality])

  // Newel post positions (ground stair foot & mezzanine corners)
  const newelPosts: [number, number, number][] = [
    [-11.3, MEZZANINE.walkY, MEZZANINE.zBridge],
    [-4.0, MEZZANINE.walkY, MEZZANINE.zBridge],
    [4.0, MEZZANINE.walkY, MEZZANINE.zBridge],
    [11.3, MEZZANINE.walkY, MEZZANINE.zBridge],
    [-14.7, MEZZANINE.walkY, MEZZANINE.zBridge],
    [14.7, MEZZANINE.walkY, MEZZANINE.zBridge],
    [-22.25, MEZZANINE.walkY, MEZZANINE.zBridge],
    [22.25, MEZZANINE.walkY, MEZZANINE.zBridge],
    [-6.5 - (STAIR_PARAMS.stairWidth / 2 - 0.14), 0.24, -6.5],
    [-6.5 + (STAIR_PARAMS.stairWidth / 2 - 0.14), 0.24, -6.5],
    [6.5 - (STAIR_PARAMS.stairWidth / 2 - 0.14), 0.24, -6.5],
    [6.5 + (STAIR_PARAMS.stairWidth / 2 - 0.14), 0.24, -6.5],
  ]

  return (
    <group name="StoneBalustradeAndStairs">
      <StaticMergeGroup name="StoneBalustradeMerged" chunkSize={8}>
      {/* 1. Mezzanine Deck & Coffered Soffit (z = -14.0 -> -21.8, walkY = 4.94m) */}
      <group position={[0, MEZZANINE.slabY, (MEZZANINE.zBridge + MEZZANINE.zBack) / 2]}>
        <mesh receiveShadow material={mats.marbleTread}>
          <WorldUVBox args={[HALL.halfWidth * 2 - 0.2, 0.28, MEZZANINE.depth]} metersPerTile={2.5} />
        </mesh>
        <mesh position={[0, -0.2, 0]} material={mats.soffit}>
          <WorldUVBox args={[HALL.halfWidth * 2 - 0.3, 0.12, MEZZANINE.depth - 0.1]} metersPerTile={3.0} />
        </mesh>
        {/* Moulded Mezzanine Fascia Cornice */}
        <mesh position={[0, 0.04, MEZZANINE.depth / 2 + 0.05]} castShadow material={mats.limestone}>
          <WorldUVBox args={[HALL.halfWidth * 2 - 0.2, 0.36, 0.14]} metersPerTile={2.5} />
        </mesh>
      </group>

      {/* 2. Re-clad Tuscan Stone Piers Supporting Mezzanine (x = ±11, ±4 at z = -14.0) */}
      {MEZZANINE.pierX.map((colX) => (
        <group key={`tuscan-pier-${colX}`} position={[colX, 0, MEZZANINE.zBridge]}>
          <mesh position={[0, 0.35, 0]} castShadow receiveShadow material={mats.stoneDark}>
            <WorldUVBox args={[1.38, 0.70, 1.38]} metersPerTile={2.0} />
          </mesh>
          <mesh position={[0, MEZZANINE.slabY / 2, 0]} castShadow receiveShadow material={mats.limestone}>
            <WorldUVBox args={[1.14, MEZZANINE.slabY - 0.4, 1.14]} metersPerTile={2.5} />
          </mesh>
          <mesh position={[0, MEZZANINE.slabY - 0.24, 0]} castShadow receiveShadow material={mats.stoneDark}>
            <WorldUVBox args={[1.42, 0.24, 1.42]} metersPerTile={2.0} />
          </mesh>
        </group>
      ))}

      {/* 4. Mezzanine Balustrade Base Plinths & Top Handrails (exact ThirdPersonControls spans) */}
      <group position={[0, MEZZANINE.walkY, MEZZANINE.zBridge]}>
        {/* Center span: -11.3 .. +11.3 */}
        <mesh position={[0, 0.08, 0]} castShadow receiveShadow material={mats.stoneDark}>
          <WorldUVBox args={[22.6, 0.16, 0.32]} metersPerTile={2.0} />
        </mesh>
        <mesh position={[0, 1.01, 0]} castShadow receiveShadow material={mats.limestone}>
          <WorldUVBox args={[22.7, 0.14, 0.36]} metersPerTile={2.5} />
        </mesh>
        <mesh position={[0, 1.10, 0]} material={mats.agedBrass}>
          <WorldUVBox args={[22.7, 0.035, 0.14]} metersPerTile={1.5} />
        </mesh>

        {/* Outer wings: ±14.7 .. ±(halfWidth - 0.1) */}
        {[-1, 1].map((side) => {
          const wingWidth = HALL.halfWidth - 14.7 - 0.1
          const wingCenterX = side * (14.7 + wingWidth / 2)
          return (
            <group key={`wing-bal-${side}`} position={[wingCenterX, 0, 0]}>
              <mesh position={[0, 0.08, 0]} castShadow receiveShadow material={mats.stoneDark}>
                <WorldUVBox args={[wingWidth, 0.16, 0.32]} metersPerTile={2.0} />
              </mesh>
              <mesh position={[0, 1.01, 0]} castShadow receiveShadow material={mats.limestone}>
                <WorldUVBox args={[wingWidth, 0.14, 0.36]} metersPerTile={2.5} />
              </mesh>
              <mesh position={[0, 1.10, 0]} material={mats.agedBrass}>
                <WorldUVBox args={[wingWidth, 0.035, 0.14]} metersPerTile={1.5} />
              </mesh>
            </group>
          )
        })}
      </group>

      {/* 5. Visual-Only Upper Loggia Balustrade Rails (y = 9.16m, between nave columns) */}
      {[-1, 1].flatMap((side) =>
        [28.3, 20.0, 12.0, 4.0, -4.0].map((bz, bi) => (
          <group key={`loggia-rails-${side}-${bi}`} position={[side * NAVE.halfWidth, AISLE.lowerCeilingY + 0.16, bz]}>
            <mesh position={[0, 0.08, 0]} castShadow material={mats.stoneDark}>
              <WorldUVBox args={[0.32, 0.16, 6.9]} metersPerTile={2.0} />
            </mesh>
            <mesh position={[0, 1.01, 0]} castShadow material={mats.limestone}>
              <WorldUVBox args={[0.36, 0.14, 7.0]} metersPerTile={2.5} />
            </mesh>
          </group>
        )),
      )}

      {/* 6. Paneled Stone Newel Posts with Brass Finials */}
      {newelPosts.map(([nx, ny, nz], idx) => (
        <group key={`newel-${idx}`} position={[nx, ny, nz]}>
          <mesh position={[0, 0.58, 0]} castShadow receiveShadow material={mats.limestone}>
            <WorldUVBox args={[0.36, 1.16, 0.36]} metersPerTile={2.0} />
          </mesh>
          <mesh position={[0, 1.18, 0]} castShadow material={mats.stoneDark}>
            <WorldUVBox args={[0.42, 0.08, 0.42]} metersPerTile={2.0} />
          </mesh>
          <mesh position={[0, 1.32, 0]} material={mats.agedBrass}>
            <sphereGeometry args={[0.11, 12, 10]} />
          </mesh>
        </group>
      ))}
      </StaticMergeGroup>

      {/* 3. Twin Curved Staircases (Preserved step physics + marble bullnose treads + brass rails) */}
      <mesh geometry={geoms.mergedStairBody} material={mats.limestone} castShadow receiveShadow />
      <mesh geometry={geoms.mergedTreads} material={mats.marbleTread} castShadow receiveShadow />
      <mesh geometry={geoms.stairHandrails} material={mats.agedBrass} castShadow />

      {/* 7. Instanced Turned Classical Stone Balusters (Mezzanine + Loggias + Stairs) */}
      {!isLowQuality && (
        <instancedMesh
          ref={balusterInstRef}
          args={[geoms.baluster, mats.limestone, balusterMatrices.length]}
          castShadow
          receiveShadow
        />
      )}

    </group>
  )
}
