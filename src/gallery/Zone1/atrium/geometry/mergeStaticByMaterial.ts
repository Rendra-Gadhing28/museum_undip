import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { assetCache } from '../../cache'

export interface MergeStaticStats {
  inputMeshes: number
  outputChunks: number
}

/**
 * Merges static meshes inside `group` by `(material, castShadow, receiveShadow)`
 * and spatial XZ chunk (`chunkSize` meters, default 8m) with world matrices baked,
 * preserving frustum culling per chunk and tight AABBs for AtriumValidator.
 */
export function mergeStaticByMaterial(
  group: THREE.Group,
  chunkSize = 8,
): MergeStaticStats {
  group.updateWorldMatrix(true, true)
  const groupInvMatrix = group.matrixWorld.clone().invert()
  const localBox = new THREE.Box3()
  const center = new THREE.Vector3()
  const bakeMatrix = new THREE.Matrix4()

  interface Bucket {
    material: THREE.Material
    castShadow: boolean
    receiveShadow: boolean
    parts: THREE.BufferGeometry[]
  }

  const buckets = new Map<string, Bucket>()
  const meshesToRemove: THREE.Mesh[] = []
  let inputMeshes = 0

  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    if ((mesh as THREE.InstancedMesh).isInstancedMesh) return
    if (mesh.userData.__mergedChunk || mesh.userData.skipMerge) return
    if (!mesh.geometry || Array.isArray(mesh.material) || !mesh.material) return

    inputMeshes += 1
    meshesToRemove.push(mesh)

    bakeMatrix.multiplyMatrices(groupInvMatrix, mesh.matrixWorld)

    const srcGeom = mesh.geometry
    if (!srcGeom.boundingBox) srcGeom.computeBoundingBox()
    localBox.copy(srcGeom.boundingBox!).applyMatrix4(bakeMatrix)
    localBox.getCenter(center)

    const cx = Math.floor(center.x / chunkSize)
    const cz = Math.floor(center.z / chunkSize)
    const key = `${mesh.material.uuid}|${mesh.castShadow ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}|${cx}|${cz}`

    let bucket = buckets.get(key)
    if (!bucket) {
      bucket = {
        material: mesh.material,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        parts: [],
      }
      buckets.set(key, bucket)
    }

    // Ensure normals exist before converting to non-indexed so smooth normals are preserved
    if (!srcGeom.getAttribute('normal')) {
      srcGeom.computeVertexNormals()
    }
    const prepared = srcGeom.index ? srcGeom.toNonIndexed() : srcGeom.clone()
    prepared.applyMatrix4(bakeMatrix)

    // Normalize attributes across all parts in the bucket (position, normal, uv)
    const posAttr = prepared.getAttribute('position')
    if (!prepared.getAttribute('uv') && posAttr) {
      prepared.setAttribute(
        'uv',
        new THREE.BufferAttribute(new Float32Array(posAttr.count * 2), 2),
      )
    }
    for (const attrName of Object.keys(prepared.attributes)) {
      if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
        prepared.deleteAttribute(attrName)
      }
    }

    bucket.parts.push(prepared)
  })

  if (meshesToRemove.length === 0) {
    return { inputMeshes: 0, outputChunks: 0 }
  }

  for (const mesh of meshesToRemove) {
    mesh.parent?.remove(mesh)
    if (mesh.geometry && !assetCache.hasGeometryInstance(mesh.geometry)) {
      mesh.geometry.dispose()
    }
  }

  let outputChunks = 0
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.parts.length === 0) continue
    const merged =
      bucket.parts.length === 1
        ? bucket.parts[0]
        : mergeGeometries(bucket.parts, false)

    if (bucket.parts.length > 1) {
      bucket.parts.forEach((p) => p.dispose())
    }
    if (!merged) continue

    merged.computeBoundingBox()
    merged.computeBoundingSphere()

    const chunkMesh = new THREE.Mesh(merged, bucket.material)
    chunkMesh.name = `merged-chunk-${outputChunks}`
    chunkMesh.castShadow = bucket.castShadow
    chunkMesh.receiveShadow = bucket.receiveShadow
    chunkMesh.userData.__mergedChunk = true
    chunkMesh.userData.__bucketKey = key
    group.add(chunkMesh)
    outputChunks += 1
  }

  return { inputMeshes, outputChunks }
}
