import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { assetCache } from '../cache'
import { AISLE, HALL, HALL_CENTER_Z, HALL_LENGTH, VAULT } from './atriumLayout'
import { createCeilingRosetteGeometry, createLaurelMedallionGeometry } from './geometry/ornaments'
import { applyWorldBoxUVs } from './geometry/uvUtils'
import { WorldUVBox } from './geometry/WorldUVBox'
import { getAtriumPBRMaterials } from './materials'

function createVaultHaunchGeometry(side: -1 | 1): THREE.BufferGeometry {
  const { a, b, springY, shellThickness, skylightHalfWidth } = VAULT
  const steps = 20
  const thetaStart = 0
  const thetaEnd = Math.acos(skylightHalfWidth / a)

  const shape = new THREE.Shape()
  for (let i = 0; i <= steps; i++) {
    const t = thetaStart + (i / steps) * (thetaEnd - thetaStart)
    const x = side * a * Math.cos(t)
    const y = springY + b * Math.sin(t)
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  for (let i = steps; i >= 0; i--) {
    const t = thetaStart + (i / steps) * (thetaEnd - thetaStart)
    const x = side * (a + shellThickness) * Math.cos(t)
    const y = springY + (b + shellThickness) * Math.sin(t)
    shape.lineTo(x, y)
  }
  shape.closePath()

  const geom = new THREE.ExtrudeGeometry(shape, { depth: HALL_LENGTH, bevelEnabled: false, curveSegments: 1 })
  geom.translate(0, 0, HALL.zBack)
  geom.computeVertexNormals()
  return applyWorldBoxUVs(geom, 3.0)
}

function createVaultRibGeometry(ribWidth: number, ribDepth: number): THREE.BufferGeometry {
  const { a, b, springY } = VAULT
  const steps = 36
  const shape = new THREE.Shape()
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI
    const x = a * Math.cos(t)
    const y = springY + b * Math.sin(t)
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  for (let i = steps; i >= 0; i--) {
    const t = (i / steps) * Math.PI
    const x = (a - ribDepth) * Math.cos(t)
    const y = springY + (b - ribDepth) * Math.sin(t)
    shape.lineTo(x, y)
  }
  shape.closePath()

  const geom = new THREE.ExtrudeGeometry(shape, { depth: ribWidth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 1, curveSegments: 1 })
  geom.translate(0, 0, -ribWidth / 2)
  geom.computeVertexNormals()
  return applyWorldBoxUVs(geom, 2.5)
}

function createSkylightGlassGeometry(): THREE.BufferGeometry {
  const { a, b, springY, skylightHalfWidth } = VAULT
  const steps = 16
  const thetaMin = Math.acos(skylightHalfWidth / a)
  const thetaMax = Math.PI - thetaMin
  const positions: number[] = []
  const indices: number[] = []
  const z0 = HALL.zBack + 0.4
  const z1 = HALL.zFront - 0.4

  for (let i = 0; i <= steps; i++) {
    const t = thetaMin + (i / steps) * (thetaMax - thetaMin)
    const x = (a + 0.08) * Math.cos(t)
    const y = springY + (b + 0.08) * Math.sin(t)
    positions.push(x, y, z0, x, y, z1)
  }
  for (let i = 0; i < steps; i++) {
    const a0 = i * 2
    indices.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3)
  }

  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  return geom
}

function createLunetteGeometry(withOculus: boolean): THREE.BufferGeometry {
  const { a, b, springY } = VAULT
  const steps = 32
  const shape = new THREE.Shape()
  shape.moveTo(a, springY)
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI
    shape.lineTo(a * Math.cos(t), springY + b * Math.sin(t))
  }
  shape.closePath()

  if (withOculus) {
    const hole = new THREE.Path()
    hole.absarc(0, springY + b * 0.48, 1.85, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  }

  const geom = new THREE.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: false, curveSegments: 1 })
  geom.translate(0, 0, -0.18)
  geom.computeVertexNormals()
  return applyWorldBoxUVs(geom, 3.0)
}

/**
 * Detailed Vaulted Ceiling, Coffered Haunches, Sculpted Rosettes,
 * Rib Intersection Bosses, Coffered Aisle Ceilings & Bronze Skylight Structure.
 */
export function VaultedCeiling({ isLowQuality = false }: { isLowQuality?: boolean }) {
  const mats = useMemo(() => {
    const pbr = getAtriumPBRMaterials()
    return {
      plasterVault: pbr.plasterCeiling,
      cofferFrame: pbr.limestoneTrim,
      ribPlaster: pbr.plasterOrnament,
      rosettePlaster: pbr.plasterOrnament,
      bronzeFrame: pbr.bronzeDark,
      skylightGlass: pbr.skylightGlass,
    }
  }, [])

  const geoms = useMemo(() => ({
    vaultLeft: assetCache.getGeometry('p2-vault-left', () => createVaultHaunchGeometry(-1)),
    vaultRight: assetCache.getGeometry('p2-vault-right', () => createVaultHaunchGeometry(1)),
    vaultMajorRib: assetCache.getGeometry('p2-vault-major-rib', () => createVaultRibGeometry(0.46, 0.38)),
    vaultMinorRib: assetCache.getGeometry('p2-vault-minor-rib', () => createVaultRibGeometry(0.28, 0.24)),
    skylightGlass: assetCache.getGeometry('p2-skylight-glass', createSkylightGlassGeometry),
    lunetteOculus: assetCache.getGeometry('p2-lunette-oculus', () => createLunetteGeometry(true)),
    lunetteSolid: assetCache.getGeometry('p2-lunette-solid', () => createLunetteGeometry(false)),
    rosette: assetCache.getGeometry('p2-ceiling-rosette', () => createCeilingRosetteGeometry(0.46)),
    cofferRim: assetCache.getGeometry('p2-coffer-rim', () => new THREE.BoxGeometry(1.75, 0.14, 2.6)),
    cofferInner: assetCache.getGeometry('p2-coffer-inner', () => new THREE.BoxGeometry(1.35, 0.18, 2.15)),
    intersectionBoss: assetCache.getGeometry('p2-rib-boss', () => new THREE.CylinderGeometry(0.32, 0.38, 0.18, 12)),
    oculusMedallion: assetCache.getGeometry('p2-oculus-medallion', () => createLaurelMedallionGeometry(0.44)),
  }), [])

  const majorRibZs = [32.0, 24.0, 16.0, 8.0, 0.0, -8.0, -14.0, -21.6]
  const minorRibZs = [28.0, 20.0, 12.0, 4.0, -4.0, -11.0, -18.0]
  const skylightLongitudinalXs = [-6.0, -4.0, -2.0, 0.0, 2.0, 4.0, 6.0]
  const skylightTransverseZs = useMemo(() => {
    const zs: number[] = []
    for (let z = -20; z <= 31; z += 2) zs.push(z)
    return zs
  }, [])

  // Compute Instanced Coffer Frames & Rosettes along both elliptical vault haunches AND aisle ceilings
  const cofferData = useMemo(() => {
    const dummy = new THREE.Object3D()
    const rimMats: THREE.Matrix4[] = []
    const innerMats: THREE.Matrix4[] = []
    const rosetteMats: THREE.Matrix4[] = []

    const cofferZs = [30.0, 26.0, 22.0, 18.0, 14.0, 10.0, 6.0, 2.0, -2.0, -6.0, -10.0, -16.0, -19.5]
    const thetaMin = 0.14
    const thetaMax = Math.acos(VAULT.skylightHalfWidth / VAULT.a) - 0.10
    const rowThetas = [
      THREE.MathUtils.lerp(thetaMin, thetaMax, 0.25),
      THREE.MathUtils.lerp(thetaMin, thetaMax, 0.72),
    ]

    for (const side of [-1, 1]) {
      for (const theta of rowThetas) {
        const x = side * VAULT.a * Math.cos(theta)
        const y = VAULT.springY + VAULT.b * Math.sin(theta)
        // Normal pointing inward toward nave center
        const nx = -side * Math.cos(theta) / VAULT.a
        const ny = -Math.sin(theta) / VAULT.b
        const normal = new THREE.Vector3(nx, ny, 0).normalize()
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), normal)

        for (const cz of cofferZs) {
          dummy.position.set(x, y, cz)
          dummy.quaternion.copy(quat)
          dummy.scale.set(1, 1, 1)
          dummy.updateMatrix()
          rimMats.push(dummy.matrix.clone())

          dummy.position.set(x + normal.x * 0.04, y + normal.y * 0.04, cz)
          dummy.updateMatrix()
          innerMats.push(dummy.matrix.clone())

          dummy.position.set(x + normal.x * 0.07, y + normal.y * 0.07, cz)
          dummy.scale.set(0.85, 0.85, 0.85)
          dummy.updateMatrix()
          rosetteMats.push(dummy.matrix.clone())
        }
      }

      // Lower Aisle Ceiling Coffers & Rosettes (y = 8.84m, x = ±16.75m)
      for (const az of [28.0, 20.0, 12.0, 4.0, -4.0]) {
        dummy.position.set(side * (NAVE_AISLE_MID_X), AISLE.lowerCeilingY - 0.16, az)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1.6, 1, 1.4)
        dummy.updateMatrix()
        rimMats.push(dummy.matrix.clone())

        dummy.position.set(side * (NAVE_AISLE_MID_X), AISLE.lowerCeilingY - 0.22, az)
        dummy.scale.set(1.15, 1.15, 1.15)
        dummy.updateMatrix()
        rosetteMats.push(dummy.matrix.clone())
      }
    }

    return { rimMats, innerMats, rosetteMats }
  }, [])

  const rimInstRef = useRef<THREE.InstancedMesh>(null)
  const innerInstRef = useRef<THREE.InstancedMesh>(null)
  const rosetteInstRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    if (isLowQuality) return
    if (rimInstRef.current) {
      cofferData.rimMats.forEach((m, i) => rimInstRef.current!.setMatrixAt(i, m))
      rimInstRef.current.instanceMatrix.needsUpdate = true
      rimInstRef.current.computeBoundingSphere()
    }
    if (innerInstRef.current) {
      cofferData.innerMats.forEach((m, i) => innerInstRef.current!.setMatrixAt(i, m))
      innerInstRef.current.instanceMatrix.needsUpdate = true
      innerInstRef.current.computeBoundingSphere()
    }
    if (rosetteInstRef.current) {
      cofferData.rosetteMats.forEach((m, i) => rosetteInstRef.current!.setMatrixAt(i, m))
      rosetteInstRef.current.instanceMatrix.needsUpdate = true
      rosetteInstRef.current.computeBoundingSphere()
    }
  }, [cofferData, isLowQuality])

  const curbY = VAULT.springY + VAULT.b * Math.sin(Math.acos(VAULT.skylightHalfWidth / VAULT.a))

  return (
    <group name="VaultedCeilingAndOrnaments">
      {/* 1. Elliptical Barrel Vault Plaster Haunches */}
      <mesh geometry={geoms.vaultLeft} material={mats.plasterVault} castShadow receiveShadow />
      <mesh geometry={geoms.vaultRight} material={mats.plasterVault} castShadow receiveShadow />

      {/* 2. Transverse Structural Ribs + Rib-Intersection Bosses */}
      {majorRibZs.map((rz) => (
        <group key={`maj-rib-g-${rz}`} position={[0, 0, rz]}>
          <mesh geometry={geoms.vaultMajorRib} material={mats.ribPlaster} castShadow receiveShadow />
          {/* Carved Bosses at Skylight Curb Intersections */}
          {[-VAULT.skylightHalfWidth, 0, VAULT.skylightHalfWidth].map((bx) => {
            const by = VAULT.springY + VAULT.b * Math.sin(Math.acos(Math.min(0.999, Math.abs(bx) / VAULT.a)))
            return (
              <mesh key={`boss-${bx}`} position={[bx, by - 0.22, 0]} geometry={geoms.intersectionBoss} material={mats.rosettePlaster} />
            )
          })}
        </group>
      ))}

      {!isLowQuality &&
        minorRibZs.map((rz) => (
          <mesh key={`min-rib-g-${rz}`} position={[0, 0, rz]} geometry={geoms.vaultMinorRib} material={mats.ribPlaster} castShadow receiveShadow />
        ))}

      {/* 3. Longitudinal Skylight Curb Ribs & Bronze Framing */}
      {[-1, 1].map((side) => (
        <mesh key={`curb-rib-${side}`} position={[side * VAULT.skylightHalfWidth, curbY, HALL_CENTER_Z]} castShadow receiveShadow material={mats.bronzeFrame}>
          <WorldUVBox args={[0.30, 0.38, HALL_LENGTH - 0.8]} metersPerTile={1.5} />
        </mesh>
      ))}
      {skylightLongitudinalXs.map((mx) => {
        const my = VAULT.springY + VAULT.b * Math.sin(Math.acos(Math.min(0.999, Math.abs(mx) / VAULT.a)))
        return (
          <mesh key={`muntin-l-${mx}`} position={[mx, my + 0.04, HALL_CENTER_Z]} castShadow material={mats.bronzeFrame}>
            <WorldUVBox args={[0.09, 0.20, HALL_LENGTH - 0.8]} metersPerTile={1.5} />
          </mesh>
        )
      })}
      {!isLowQuality &&
        skylightTransverseZs.map((mz) => (
          <mesh key={`muntin-t-${mz}`} position={[0, VAULT.crownY - 0.12, mz]} castShadow material={mats.bronzeFrame}>
            <WorldUVBox args={[VAULT.skylightHalfWidth * 2, 0.18, 0.09]} metersPerTile={1.5} />
          </mesh>
        ))}

      {/* 4. Glazed Skylight Shell */}
      <mesh geometry={geoms.skylightGlass} material={mats.skylightGlass} />

      {/* 5. Side Aisle Lower (y=9.0m) & Upper (y=14.5m) Ceilings */}
      {[-1, 1].map((side) => {
        const aisleCenterX = side * NAVE_AISLE_MID_X
        return (
          <group key={`aisle-ceil-${side}`}>
            <mesh position={[aisleCenterX, AISLE.lowerCeilingY, 12.5]} castShadow receiveShadow material={mats.plasterVault}>
              <WorldUVBox args={[AISLE.width, 0.32, 41.0]} metersPerTile={3.0} />
            </mesh>
            {/* Molded Transverse Soffit Beam capping Bay D termination at z = -8.0 */}
            <mesh position={[aisleCenterX, AISLE.lowerCeilingY - 0.08, -8.0]} castShadow receiveShadow material={mats.cofferFrame}>
              <WorldUVBox args={[AISLE.width, 0.46, 0.44]} metersPerTile={2.5} />
            </mesh>
            <mesh position={[aisleCenterX, AISLE.upperCeilingY - 0.15, HALL_CENTER_Z]} receiveShadow material={mats.plasterVault}>
              <WorldUVBox args={[AISLE.width, 0.3, HALL_LENGTH]} metersPerTile={3.0} />
            </mesh>
          </group>
        )
      })}

      {/* 6. North/Back Oculus Lunette & Classical Reliefs */}
      <group position={[0, 0, HALL.zBack + 0.2]}>
        <mesh geometry={geoms.lunetteOculus} material={mats.plasterVault} castShadow receiveShadow />
        {/* Molded Oculus Ring */}
        <mesh position={[0, VAULT.springY + VAULT.b * 0.48, 0.2]} material={mats.cofferFrame} castShadow>
          <torusGeometry args={[1.92, 0.16, 10, 32]} />
        </mesh>
        {/* Flanking Laurel Relief Medallions */}
        {!isLowQuality &&
          [-4.8, 4.8].map((lx) => (
            <mesh key={`lun-med-${lx}`} position={[lx, VAULT.springY + 2.2, 0.22]} geometry={geoms.oculusMedallion} material={mats.rosettePlaster} castShadow />
          ))}
      </group>
      <mesh position={[0, 0, HALL.zFront - 0.2]} geometry={geoms.lunetteSolid} material={mats.skylightGlass} />

      {/* 7. Instanced Vault Coffers & Sculpted Floral Ceiling Rosettes */}
      {!isLowQuality && (
        <>
          <instancedMesh ref={rimInstRef} args={[geoms.cofferRim, mats.cofferFrame, cofferData.rimMats.length]} receiveShadow />
          <instancedMesh ref={innerInstRef} args={[geoms.cofferInner, mats.plasterVault, cofferData.innerMats.length]} receiveShadow />
          <instancedMesh ref={rosetteInstRef} args={[geoms.rosette, mats.rosettePlaster, cofferData.rosetteMats.length]} />
        </>
      )}
    </group>
  )
}

const NAVE_AISLE_MID_X = 11.0 + (22.5 - 11.0) / 2 // 16.75m
