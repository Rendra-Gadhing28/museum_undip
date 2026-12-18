import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { assetCache } from '../cache'
import { COLUMN_Z, NAVE, ORDER, RESPOND_Z } from './atriumLayout'
import { createFlutedShaftGeometry, getAtticBaseProfile } from './geometry/profiles'
import { createCorinthianCapitalGeometry } from './geometry/corinthianOrder'
import { getAtriumPBRMaterials } from './materials'

interface ClassicalColumnsProps {
  isLowQuality?: boolean
}

/**
 * Giant Corinthian Colonnade (10 free-standing columns at x = ±11.0, z = 24,16,8,0,-8)
 * and 4 engaged wall responds at the front and back nave ends.
 * Phase 06 (O1+O2+O6): Instanced across all 14 column positions (126 -> 10 draw calls)
 * with accurate bounding spheres for frustum culling.
 */
export function ClassicalColumns({ isLowQuality = false }: ClassicalColumnsProps) {
  const mats = useMemo(() => {
    const pbr = getAtriumPBRMaterials()
    return {
      pedestal: pbr.marblePedestal,
      pedestalInset: pbr.marbleAccent,
      shaft: pbr.travertineColumn,
      capital: pbr.travertineCapital,
    }
  }, [])

  const geoms = useMemo(() => {
    const shaftHeight = ORDER.entabBottom - ORDER.capitalHeight - ORDER.plinthHeight - ORDER.baseHeight
    const rBot = ORDER.shaftDiam * 0.5
    const rTop = ORDER.shaftDiam * 0.43

    return {
      pedPlinth: assetCache.getGeometry('p6-col-ped-plinth', () => new THREE.BoxGeometry(ORDER.plinthWidth + 0.24, 0.28, ORDER.plinthWidth + 0.24)),
      pedPlinthTrim: assetCache.getGeometry('p6-col-ped-trim', () => new THREE.BoxGeometry(ORDER.plinthWidth + 0.10, 0.08, ORDER.plinthWidth + 0.10)),
      pedDie: assetCache.getGeometry('p6-col-ped-die', () => new THREE.BoxGeometry(ORDER.plinthWidth - 0.12, 1.28, ORDER.plinthWidth - 0.12)),
      pedDieInset: assetCache.getGeometry('p6-col-die-inset', () => new THREE.BoxGeometry(1.15, 0.88, 0.03)),
      pedCap: assetCache.getGeometry('p6-col-ped-cap', () => new THREE.BoxGeometry(ORDER.plinthWidth + 0.18, 0.12, ORDER.plinthWidth + 0.18)),
      respPedestal: assetCache.getGeometry('p6-resp-pedestal', () => new THREE.BoxGeometry(1.45, ORDER.plinthHeight, 0.72)),
      atticBase: assetCache.getGeometry('p2-attic-base', () => {
        const g = new THREE.LatheGeometry(getAtticBaseProfile(rBot), 28)
        g.computeVertexNormals()
        return g
      }),
      flutedShaft: assetCache.getGeometry(`p2-fluted-shaft-${isLowQuality ? 'low' : 'hi'}`, () =>
        createFlutedShaftGeometry(rBot, rTop, shaftHeight, isLowQuality ? 16 : 24, 4, 14),
      ),
      corinthianCapital: assetCache.getGeometry('p2-corinthian-capital', () =>
        createCorinthianCapitalGeometry(rTop, ORDER.capitalHeight),
      ),
      shaftHeight,
    }
  }, [isLowQuality])

  const shaftCenterY = ORDER.plinthHeight + ORDER.baseHeight + geoms.shaftHeight / 2
  const capitalBaseY = ORDER.entabBottom - ORDER.capitalHeight

  const instances = useMemo(() => {
    const dummy = new THREE.Object3D()
    const colPositions: [number, number][] = []
    for (const side of [-1, 1]) {
      for (const cz of COLUMN_Z) colPositions.push([side * NAVE.halfWidth, cz])
    }
    const respPositions: [number, number][] = []
    for (const side of [-1, 1]) {
      for (const rz of RESPOND_Z) respPositions.push([side * NAVE.halfWidth, rz])
    }
    const all14 = [...colPositions, ...respPositions]

    const makeMats = (pts: [number, number][], y: number) =>
      pts.map(([x, z]) => {
        dummy.position.set(x, y, z)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        return dummy.matrix.clone()
      })

    const dieInsets: THREE.Matrix4[] = []
    const insetOffset = (ORDER.plinthWidth - 0.12) / 2 + 0.005
    for (const [x, z] of colPositions) {
      for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        dummy.position.set(x + Math.sin(ry) * insetOffset, 1.0, z + Math.cos(ry) * insetOffset)
        dummy.rotation.set(0, ry, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        dieInsets.push(dummy.matrix.clone())
      }
    }

    return {
      pedPlinth: makeMats(colPositions, 0.14),
      pedTrim: makeMats(colPositions, 0.32),
      pedDie: makeMats(colPositions, 1.0),
      pedCap: makeMats(colPositions, 1.84),
      pedCapTrim: makeMats(colPositions, 1.72),
      dieInsets,
      respPedestal: makeMats(respPositions, ORDER.plinthHeight / 2),
      atticBase: makeMats(all14, ORDER.plinthHeight),
      flutedShaft: makeMats(all14, shaftCenterY),
      capital: makeMats(all14, capitalBaseY),
    }
  }, [shaftCenterY, capitalBaseY])

  const pedPlinthRef = useRef<THREE.InstancedMesh>(null)
  const pedTrimRef = useRef<THREE.InstancedMesh>(null)
  const pedDieRef = useRef<THREE.InstancedMesh>(null)
  const pedCapRef = useRef<THREE.InstancedMesh>(null)
  const pedCapTrimRef = useRef<THREE.InstancedMesh>(null)
  const dieInsetRef = useRef<THREE.InstancedMesh>(null)
  const respPedRef = useRef<THREE.InstancedMesh>(null)
  const baseRef = useRef<THREE.InstancedMesh>(null)
  const shaftRef = useRef<THREE.InstancedMesh>(null)
  const capRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const apply = (mesh: THREE.InstancedMesh | null, matsArr: THREE.Matrix4[]) => {
      if (!mesh) return
      matsArr.forEach((m, i) => mesh.setMatrixAt(i, m))
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
    apply(pedPlinthRef.current, instances.pedPlinth)
    apply(pedTrimRef.current, instances.pedTrim)
    apply(pedDieRef.current, instances.pedDie)
    apply(pedCapRef.current, instances.pedCap)
    apply(pedCapTrimRef.current, instances.pedCapTrim)
    apply(dieInsetRef.current, instances.dieInsets)
    apply(respPedRef.current, instances.respPedestal)
    apply(baseRef.current, instances.atticBase)
    apply(shaftRef.current, instances.flutedShaft)
    apply(capRef.current, instances.capital)
  }, [instances, geoms, mats])

  return (
    <group name="ClassicalColonnade">
      <instancedMesh ref={pedPlinthRef} args={[geoms.pedPlinth, mats.pedestal, instances.pedPlinth.length]} castShadow receiveShadow />
      <instancedMesh ref={pedTrimRef} args={[geoms.pedPlinthTrim, mats.shaft, instances.pedTrim.length]} receiveShadow />
      <instancedMesh ref={pedDieRef} args={[geoms.pedDie, mats.pedestal, instances.pedDie.length]} castShadow receiveShadow />
      <instancedMesh ref={pedCapTrimRef} args={[geoms.pedPlinthTrim, mats.shaft, instances.pedCapTrim.length]} receiveShadow />
      <instancedMesh ref={pedCapRef} args={[geoms.pedCap, mats.pedestal, instances.pedCap.length]} castShadow receiveShadow />
      <instancedMesh ref={dieInsetRef} args={[geoms.pedDieInset, mats.pedestalInset, instances.dieInsets.length]} receiveShadow />
      <instancedMesh ref={respPedRef} args={[geoms.respPedestal, mats.pedestal, instances.respPedestal.length]} castShadow receiveShadow />
      <instancedMesh ref={baseRef} args={[geoms.atticBase, mats.shaft, instances.atticBase.length]} castShadow receiveShadow />
      <instancedMesh ref={shaftRef} args={[geoms.flutedShaft, mats.shaft, instances.flutedShaft.length]} castShadow receiveShadow />
      <instancedMesh ref={capRef} args={[geoms.corinthianCapital, mats.capital, instances.capital.length]} castShadow receiveShadow />
    </group>
  )
}
