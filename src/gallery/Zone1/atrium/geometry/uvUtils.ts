import * as THREE from 'three'
import { assetCache } from '../../cache'

/**
 * Generates clean, uniform triplanar/box-projected UVs in world meters
 * for merged or extruded procedural geometries so PBR textures never stretch,
 * smear, or fall back to (0,0) when UV attributes were stripped during merge.
 */
export function applyWorldBoxUVs(geom: THREE.BufferGeometry, metersPerTile = 2.0): THREE.BufferGeometry {
  const pos = geom.getAttribute('position')
  if (!pos) return geom

  let norm = geom.getAttribute('normal')
  if (!norm) {
    geom.computeVertexNormals()
    norm = geom.getAttribute('normal')
  }

  const uvs = new Float32Array(pos.count * 2)
  const invScale = 1 / Math.max(0.05, metersPerTile)

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)

    const nx = Math.abs(norm.getX(i))
    const ny = Math.abs(norm.getY(i))
    const nz = Math.abs(norm.getZ(i))

    let u = 0
    let v = 0
    if (ny >= nx && ny >= nz) {
      // Top / bottom facing
      u = x * invScale
      v = z * invScale
    } else if (nx >= ny && nx >= nz) {
      // X facing (side walls / arches)
      u = z * invScale
      v = y * invScale
    } else {
      // Z facing (front / back walls / pediments)
      u = x * invScale
      v = y * invScale
    }

    uvs[i * 2] = u
    uvs[i * 2 + 1] = v
  }

  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  return geom
}

/**
 * Builds a BoxGeometry with world-meter triplanar UVs (cached in assetCache by dimensions & tile scale).
 */
export function boxWithWorldUV(
  w: number,
  h: number,
  d: number,
  metersPerTile = 2.0,
): THREE.BufferGeometry {
  const key = `wuv-box-${w.toFixed(3)}-${h.toFixed(3)}-${d.toFixed(3)}-${metersPerTile.toFixed(2)}`
  return assetCache.getGeometry(key, () =>
    applyWorldBoxUVs(new THREE.BoxGeometry(w, h, d), metersPerTile),
  )
}
