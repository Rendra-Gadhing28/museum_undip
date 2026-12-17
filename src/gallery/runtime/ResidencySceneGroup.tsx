import { useEffect, useRef, type ReactNode } from 'react'
import type * as THREE from 'three'
import { sceneResidencyManager, type MuseumRoomSceneId } from './SceneResidencyManager'

const originalRaycastMap = new WeakMap<THREE.Object3D, THREE.Object3D['raycast']>()
const originalMaterialMap = new WeakMap<THREE.Mesh, THREE.Material | THREE.Material[]>()
const noopRaycast: THREE.Object3D['raycast'] = () => {}

interface ResidencySceneGroupProps {
  sceneId: MuseumRoomSceneId
  active: boolean
  mounted: boolean
  visible?: boolean
  clipPlane?: THREE.Plane | null
  children: ReactNode
}

/**
 * ResidencySceneGroup
 * Wraps a scene subtree inside <Canvas> to enforce visibility, optional preview clipping,
 * and raycast isolation when a scene is retained in RESIDENT/preview state.
 */
export function ResidencySceneGroup({
  sceneId,
  active,
  mounted,
  visible,
  clipPlane = null,
  children,
}: ResidencySceneGroupProps) {
  const groupRef = useRef<THREE.Group>(null)
  const clippedMatCacheRef = useRef(new Map<THREE.Material, THREE.Material>())

  useEffect(() => {
    if (mounted) {
      sceneResidencyManager.registerSceneMount(sceneId)
      if (groupRef.current) {
        sceneResidencyManager.registerSceneRoot(sceneId, groupRef.current)
      }
    } else {
      sceneResidencyManager.registerSceneRoot(sceneId, null)
    }
    return () => {
      sceneResidencyManager.registerSceneRoot(sceneId, null)
    }
  }, [mounted, sceneId])

  useEffect(() => {
    const root = groupRef.current
    if (!root) return
    const useClip = !active && Boolean(clipPlane)

    const cache = clippedMatCacheRef.current
    const getClippedMat = (mat: THREE.Material) => {
      let cloned = cache.get(mat)
      if (!cloned) {
        cloned = mat.clone()
        cache.set(mat, cloned)
      }
      cloned.clippingPlanes = clipPlane ? [clipPlane] : null
      return cloned
    }

    root.traverse((obj) => {
      if (active) {
        const orig = originalRaycastMap.get(obj)
        if (orig) {
          obj.raycast = orig
        }
      } else {
        if (!originalRaycastMap.has(obj)) {
          originalRaycastMap.set(obj, obj.raycast)
        }
        obj.raycast = noopRaycast
      }

      const mesh = obj as THREE.Mesh
      if (mesh.isMesh && mesh.material) {
        if (useClip) {
          if (!originalMaterialMap.has(mesh)) {
            originalMaterialMap.set(mesh, mesh.material)
          }
          const origMat = originalMaterialMap.get(mesh)!
          mesh.material = Array.isArray(origMat)
            ? origMat.map(getClippedMat)
            : getClippedMat(origMat)
        } else {
          const origMat = originalMaterialMap.get(mesh)
          if (origMat) {
            mesh.material = origMat
          }
        }
      }
    })

    if (!useClip && cache.size > 0) {
      cache.forEach((m) => m.dispose())
      cache.clear()
    }
  }, [active, mounted, clipPlane])

  useEffect(() => {
    const cache = clippedMatCacheRef.current
    return () => {
      cache.forEach((m) => m.dispose())
      cache.clear()
    }
  }, [])

  if (!mounted) return null

  return (
    <group ref={groupRef} name={`residency-${sceneId}`} visible={visible ?? active}>
      {children}
    </group>
  )
}
