import { useEffect, useRef, type ReactNode } from 'react'
import type * as THREE from 'three'
import { sceneResidencyManager, type MuseumRoomSceneId } from './SceneResidencyManager'

const originalRaycastMap = new WeakMap<THREE.Object3D, THREE.Object3D['raycast']>()
const noopRaycast: THREE.Object3D['raycast'] = () => {}

interface ResidencySceneGroupProps {
  sceneId: MuseumRoomSceneId
  active: boolean
  mounted: boolean
  children: ReactNode
}

/**
 * ResidencySceneGroup
 * Wraps a scene subtree inside <Canvas> to enforce visibility and raycast isolation
 * when a scene is retained in RESIDENT state (visible=false, raycast disabled).
 */
export function ResidencySceneGroup({
  sceneId,
  active,
  mounted,
  children,
}: ResidencySceneGroupProps) {
  const groupRef = useRef<THREE.Group>(null)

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
    })
  }, [active, mounted])

  if (!mounted) return null

  return (
    <group ref={groupRef} name={`residency-${sceneId}`} visible={active}>
      {children}
    </group>
  )
}
