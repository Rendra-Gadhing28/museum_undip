import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { assetCache } from '../cache'
import { HALL } from './atriumLayout'
import { getAtriumPBRMaterials } from './materials'
import { ZONE1_PORTAL_DOORS } from '../subRooms'

const AISLE_SCONCE_ZS = [28.0, 20.0, 12.0] as const

/**
 * Six classical bronze wall sconces mounted on the main aisle wall pilasters
 * (x = ±22.15, y = 3.2m, z = 28, 20, 12) matching the MonumentalDoorSurround sconces.
 * Phase 06: Instanced across all 6 sconces (18 -> 3 draw calls) with accurate bounding spheres.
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

  const geoms = useMemo(() => ({
    plate: assetCache.getGeometry('p6-sconce-plate', () => new THREE.CylinderGeometry(0.10, 0.12, 0.05, 12)),
    arm: assetCache.getGeometry('p6-sconce-arm', () => new THREE.CylinderGeometry(0.022, 0.028, 0.24, 8)),
    bulb: assetCache.getGeometry('p6-sconce-bulb', () => new THREE.SphereGeometry(0.085, 10, 8)),
  }), [])

  const matrices = useMemo(() => {
    const parent = new THREE.Object3D()
    const child = new THREE.Object3D()
    const worldMat = new THREE.Matrix4()
    const plates: THREE.Matrix4[] = []
    const arms: THREE.Matrix4[] = []
    const bulbs: THREE.Matrix4[] = []

    for (const side of [-1, 1]) {
      const wallName = side === -1 ? 'left' : 'right'
      const x = side * (HALL.halfWidth - 0.28)
      const rotY = side === -1 ? Math.PI / 2 : -Math.PI / 2
      for (const sz of AISLE_SCONCE_ZS) {
        const blockedByPortal = ZONE1_PORTAL_DOORS.some(
          (p) => p.position[1] < 2 && p.wall === wallName && Math.abs(p.position[2] - sz) < 3.2,
        )
        if (blockedByPortal) continue
        parent.position.set(x, 3.2, sz)
        parent.rotation.set(0, rotY, 0)
        parent.updateMatrix()

        child.position.set(0, 0, 0)
        child.rotation.set(0, 0, 0)
        child.updateMatrix()
        plates.push(worldMat.multiplyMatrices(parent.matrix, child.matrix).clone())

        child.position.set(0, 0.06, 0.11)
        child.rotation.set(0.45, 0, 0)
        child.updateMatrix()
        arms.push(worldMat.multiplyMatrices(parent.matrix, child.matrix).clone())

        child.position.set(0, 0.20, 0.19)
        child.rotation.set(0, 0, 0)
        child.updateMatrix()
        bulbs.push(worldMat.multiplyMatrices(parent.matrix, child.matrix).clone())
      }
    }

    return { plates, arms, bulbs }
  }, [])

  const plateRef = useRef<THREE.InstancedMesh>(null)
  const armRef = useRef<THREE.InstancedMesh>(null)
  const bulbRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    const apply = (mesh: THREE.InstancedMesh | null, list: THREE.Matrix4[]) => {
      if (!mesh) return
      list.forEach((m, i) => mesh.setMatrixAt(i, m))
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
    apply(plateRef.current, matrices.plates)
    apply(armRef.current, matrices.arms)
    apply(bulbRef.current, matrices.bulbs)
  }, [matrices])

  return (
    <group name="AisleSconces">
      <instancedMesh ref={plateRef} args={[geoms.plate, mats.bronze, matrices.plates.length]} />
      <instancedMesh ref={armRef} args={[geoms.arm, mats.brass, matrices.arms.length]} />
      <instancedMesh ref={bulbRef} args={[geoms.bulb, mats.bulbGlow, matrices.bulbs.length]} />
    </group>
  )
}
