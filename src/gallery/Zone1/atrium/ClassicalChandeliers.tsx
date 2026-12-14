import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Detailed } from '@react-three/drei'
import { assetCache } from '../cache'
import { VAULT } from './atriumLayout'
import { getAtriumPBRMaterials } from './materials'

interface ClassicalChandeliersProps {
  isMobile?: boolean
}

const CHANDELIER_ZS = [20.0, 4.0, -10.0] as const
const CHANDELIER_Y = 14.2

/**
 * Three monumental Beaux-Arts / Neo-Renaissance bronze-and-crystal chandeliers
 * suspended from the vaulted ceiling along the central nave axis (z = 20, 4, -10).
 * Phase 06 (O1): Radial arms, cups, frosted globes & crystal drops are instanced (~90 -> 25 draw calls).
 */
export function ClassicalChandeliers({ isMobile = false }: ClassicalChandeliersProps) {
  const mats = useMemo(() => {
    const pbr = getAtriumPBRMaterials()
    return {
      bronze: pbr.bronzeDark,
      brass: pbr.brassAged,
      bulbGlow: assetCache.getMaterial('atr-chand-bulb', () =>
        new THREE.MeshStandardMaterial({
          color: '#fff7eb',
          emissive: '#ffdcb0',
          emissiveIntensity: 2.0,
          roughness: 0.25,
        }),
      ),
      crystal: assetCache.getMaterial('atr-chand-crystal', () =>
        new THREE.MeshPhysicalMaterial({
          color: '#f5f8fc',
          transparent: true,
          opacity: 0.72,
          roughness: 0.08,
          metalness: 0.05,
          ior: 1.52,
        }),
      ),
    }
  }, [])

  const rodHeight = VAULT.crownY - CHANDELIER_Y - 0.35

  const geoms = useMemo(() => ({
    arm: assetCache.getGeometry('p6-chand-arm', () => new THREE.BoxGeometry(1.65, 0.035, 0.035)),
    cup: assetCache.getGeometry('p6-chand-cup', () => new THREE.CylinderGeometry(0.09, 0.06, 0.08, 10)),
    globe: assetCache.getGeometry('p6-chand-globe', () => new THREE.SphereGeometry(0.13, 12, 10)),
    drop: assetCache.getGeometry('p6-chand-drop', () => new THREE.OctahedronGeometry(0.09, 0)),
  }), [])

  const armCountPerFixture = isMobile ? 6 : 8
  const instanceMats = useMemo(() => {
    const dummy = new THREE.Object3D()
    const arms: THREE.Matrix4[] = []
    const cups: THREE.Matrix4[] = []
    const globes: THREE.Matrix4[] = []
    const drops: THREE.Matrix4[] = []

    for (const cz of CHANDELIER_ZS) {
      for (let i = 0; i < armCountPerFixture; i++) {
        const ang = (i / armCountPerFixture) * Math.PI * 2
        const r = 1.65
        const gx = Math.cos(ang) * r
        const gz = Math.sin(ang) * r

        dummy.position.set(gx * 0.5, CHANDELIER_Y + 0.22, cz + gz * 0.5)
        dummy.rotation.set(0, -ang, 0.34)
        dummy.updateMatrix()
        arms.push(dummy.matrix.clone())

        dummy.rotation.set(0, 0, 0)
        dummy.position.set(gx, CHANDELIER_Y + 0.08, cz + gz)
        dummy.updateMatrix()
        cups.push(dummy.matrix.clone())

        dummy.position.set(gx, CHANDELIER_Y + 0.24, cz + gz)
        dummy.updateMatrix()
        globes.push(dummy.matrix.clone())

        dummy.position.set(gx, CHANDELIER_Y - 0.24, cz + gz)
        dummy.updateMatrix()
        drops.push(dummy.matrix.clone())
      }
    }
    return { arms, cups, globes, drops }
  }, [armCountPerFixture])

  const armRef = useRef<THREE.InstancedMesh>(null)
  const cupRef = useRef<THREE.InstancedMesh>(null)
  const globeRef = useRef<THREE.InstancedMesh>(null)
  const dropRef = useRef<THREE.InstancedMesh>(null)

  useEffect(() => {
    const apply = (mesh: THREE.InstancedMesh | null, list: THREE.Matrix4[]) => {
      if (!mesh) return
      list.forEach((m, i) => mesh.setMatrixAt(i, m))
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
    apply(armRef.current, instanceMats.arms)
    apply(cupRef.current, instanceMats.cups)
    apply(globeRef.current, instanceMats.globes)
    apply(dropRef.current, instanceMats.drops)
  }, [instanceMats])

  return (
    <group name="ClassicalChandeliers">
      {CHANDELIER_ZS.map((cz) => (
        <Detailed key={`chandelier-${cz}`} position={[0, CHANDELIER_Y, cz]} distances={[0, 24]}>
          {/* LOD 0 (0-24m): Full monumental bronze-and-crystal hub */}
          <group>
            <mesh position={[0, rodHeight + 0.15, 0]} material={mats.bronze}>
              <cylinderGeometry args={[0.28, 0.36, 0.22, 16]} />
            </mesh>
            <mesh position={[0, rodHeight / 2, 0]} material={mats.bronze}>
              <cylinderGeometry args={[0.045, 0.045, rodHeight, 12]} />
            </mesh>
            <mesh position={[0, 0.25, 0]} material={mats.brass}>
              <cylinderGeometry args={[0.14, 0.22, 1.35, 16]} />
            </mesh>
            <mesh position={[0, -0.58, 0]} material={mats.bronze}>
              <sphereGeometry args={[0.24, 14, 12]} />
            </mesh>
            <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
              <torusGeometry args={[0.85, 0.04, 10, 28]} />
            </mesh>
            <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.bronze}>
              <torusGeometry args={[1.65, 0.065, 12, 36]} />
            </mesh>
            <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
              <torusGeometry args={[1.68, 0.025, 8, 36]} />
            </mesh>
            <mesh position={[0, -0.42, 0]} material={mats.crystal}>
              <cylinderGeometry args={[0.92, 0.22, 0.34, 20]} />
            </mesh>
          </group>

          {/* LOD 1 (>24m): Simplified silhouette */}
          <group>
            <mesh position={[0, rodHeight / 2, 0]} material={mats.bronze}>
              <cylinderGeometry args={[0.045, 0.045, rodHeight, 8]} />
            </mesh>
            <mesh position={[0, 0.25, 0]} material={mats.brass}>
              <cylinderGeometry args={[0.14, 0.22, 1.35, 10]} />
            </mesh>
            <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.bronze}>
              <torusGeometry args={[1.65, 0.065, 8, 20]} />
            </mesh>
            <mesh position={[0, -0.42, 0]} material={mats.crystal}>
              <cylinderGeometry args={[0.92, 0.22, 0.34, 12]} />
            </mesh>
          </group>
        </Detailed>
      ))}

      <instancedMesh ref={armRef} args={[geoms.arm, mats.brass, instanceMats.arms.length]} />
      <instancedMesh ref={cupRef} args={[geoms.cup, mats.brass, instanceMats.cups.length]} />
      <instancedMesh ref={globeRef} args={[geoms.globe, mats.bulbGlow, instanceMats.globes.length]} />
      <instancedMesh ref={dropRef} args={[geoms.drop, mats.crystal, instanceMats.drops.length]} />
    </group>
  )
}
