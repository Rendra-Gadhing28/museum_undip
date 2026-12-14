import { useLayoutEffect, useRef, type ReactNode } from 'react'
import type * as THREE from 'three'
import { mergeStaticByMaterial } from './mergeStaticByMaterial'

interface StaticMergeGroupProps {
  name?: string
  chunkSize?: number
  children: ReactNode
}

/**
 * Wraps static architectural meshes and merges them per material & 8m spatial chunk
 * synchronously on mount via mergeStaticByMaterial, disposing merged geometries on unmount.
 */
export function StaticMergeGroup({
  name,
  chunkSize = 8,
  children,
}: StaticMergeGroupProps) {
  const groupRef = useRef<THREE.Group>(null)

  useLayoutEffect(() => {
    const group = groupRef.current
    if (!group) return

    mergeStaticByMaterial(group, chunkSize)

    return () => {
      group.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (mesh.isMesh && mesh.userData.__mergedChunk && mesh.geometry) {
          mesh.geometry.dispose()
        }
      })
    }
  }, [chunkSize])

  return (
    <group ref={groupRef} name={name}>
      {children}
    </group>
  )
}
