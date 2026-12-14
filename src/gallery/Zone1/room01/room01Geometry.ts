import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { applyWorldBoxUVs } from '../atrium/geometry/uvUtils'

/**
 * Semicircular classical archivolt molding centered at springing line (y = 0),
 * extruding along Z in [-depth/2, +depth/2].
 */
export function createArchivoltGeometry(
  innerRadius: number,
  outerRadius: number,
  depth: number,
  segments = 28,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI
    const x = Math.cos(t) * outerRadius
    const y = Math.sin(t) * outerRadius
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  for (let i = segments; i >= 0; i--) {
    const t = (i / segments) * Math.PI
    const x = Math.cos(t) * innerRadius
    const y = Math.sin(t) * innerRadius
    shape.lineTo(x, y)
  }
  shape.closePath()

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 1,
  })
  geom.translate(0, 0, -depth / 2)
  geom.computeVertexNormals()
  return applyWorldBoxUVs(geom, 1.5)
}

/**
 * Tapered trapezoidal classical keystone with subtle chamfered bevel.
 */
export function createKeystoneGeometry(
  bottomWidth = 0.24,
  topWidth = 0.36,
  height = 0.44,
  depth = 0.24,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-bottomWidth / 2, -height / 2)
  shape.lineTo(bottomWidth / 2, -height / 2)
  shape.lineTo(topWidth / 2, height / 2)
  shape.lineTo(-topWidth / 2, height / 2)
  shape.closePath()

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.016,
    bevelSegments: 2,
  })
  geom.translate(0, 0, -depth / 2)
  geom.computeVertexNormals()
  return applyWorldBoxUVs(geom, 1.0)
}

/**
 * Restrained Corinthian / Composite-inspired engaged pilaster capital:
 * - Necking astragal fillet
 * - Flared calathus bell core
 * - Stylized lower & upper acanthus leaf blocks
 * - Corner volute scroll brackets
 * - Stepped molded abacus cap
 * Local origin at bottom of capital (y = 0 .. height).
 */
export function createPilasterCapitalGeometry(
  shaftWidth = 0.62,
  height = 0.56,
  shaftDepth = 0.24,
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const mat = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const pos = new THREE.Vector3()
  const scl = new THREE.Vector3(1, 1, 1)

  const pushBox = (
    w: number,
    h: number,
    d: number,
    px: number,
    py: number,
    pz: number,
  ) => {
    const g = new THREE.BoxGeometry(w, h, d)
    const nonIdx = g.toNonIndexed()
    g.dispose()
    q.identity()
    pos.set(px, py, pz)
    mat.compose(pos, q, scl)
    nonIdx.applyMatrix4(mat)
    nonIdx.deleteAttribute('uv')
    parts.push(nonIdx)
  }

  // 1. Necking astragal
  pushBox(shaftWidth + 0.06, height * 0.09, shaftDepth + 0.04, 0, height * 0.045, 0)

  // 2. Lower calathus bell
  pushBox(shaftWidth + 0.04, height * 0.34, shaftDepth + 0.03, 0, height * 0.26, 0)

  // 3. Upper flared echinus / leaf crown
  pushBox(shaftWidth + 0.12, height * 0.28, shaftDepth + 0.08, 0, height * 0.57, 0.015)

  // 4. Stylized corner volute bolsters (left & right)
  const voluteOffset = (shaftWidth + 0.14) / 2
  const cyl = new THREE.CylinderGeometry(height * 0.11, height * 0.11, shaftDepth + 0.1, 12)
  const cylNonIdx = cyl.toNonIndexed()
  cyl.dispose()
  cylNonIdx.deleteAttribute('uv')
  for (const side of [-1, 1]) {
    const c = cylNonIdx.clone()
    q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))
    pos.set(side * voluteOffset, height * 0.68, 0.02)
    mat.compose(pos, q, scl)
    c.applyMatrix4(mat)
    parts.push(c)
  }
  cylNonIdx.dispose()

  // 5. Abacus necking & stepped abacus cap
  pushBox(shaftWidth + 0.18, height * 0.12, shaftDepth + 0.11, 0, height * 0.77, 0.02)
  pushBox(shaftWidth + 0.24, height * 0.16, shaftDepth + 0.15, 0, height * 0.92, 0.03)

  const merged = mergeGeometries(parts, false)
  parts.forEach((p) => p.dispose())
  merged.computeVertexNormals()
  return applyWorldBoxUVs(merged, 1.0)
}

/**
 * Beveled triangular classical pediment centered at x = 0, base at y = 0.
 */
export function createTriangularPedimentGeometry(
  width: number,
  rise: number,
  depth: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-width / 2, 0)
  shape.lineTo(width / 2, 0)
  shape.lineTo(0, rise)
  shape.closePath()

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  })
  geom.translate(0, 0, -depth / 2)
  geom.computeVertexNormals()
  return applyWorldBoxUVs(geom, 1.8)
}

/**
 * Molded rectangular frame surround built from 4 mitered/stepped bars
 * around an opening of (innerW x innerH) with barWidth and depth.
 * Useful for recessed wall panels without flat textures.
 */
export function createMoldedFrameGeometry(
  innerW: number,
  innerH: number,
  barWidth: number,
  depth: number,
): THREE.BufferGeometry {
  const outerW = innerW + barWidth * 2
  const outerH = innerH + barWidth * 2

  const outer = new THREE.Shape()
  outer.moveTo(-outerW / 2, -outerH / 2)
  outer.lineTo(outerW / 2, -outerH / 2)
  outer.lineTo(outerW / 2, outerH / 2)
  outer.lineTo(-outerW / 2, outerH / 2)
  outer.closePath()

  const hole = new THREE.Path()
  hole.moveTo(-innerW / 2, -innerH / 2)
  hole.lineTo(-innerW / 2, innerH / 2)
  hole.lineTo(innerW / 2, innerH / 2)
  hole.lineTo(innerW / 2, -innerH / 2)
  hole.closePath()
  outer.holes.push(hole)

  const geom = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  })
  geom.translate(0, 0, -depth / 2)
  geom.computeVertexNormals()
  return applyWorldBoxUVs(geom, 1.2)
}
