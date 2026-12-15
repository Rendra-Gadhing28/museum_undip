import * as THREE from 'three'
import { applyWorldBoxUVs } from './uvUtils'

export interface WallArchCutout {
  /** Local X center along the wall plane */
  localX: number
  /** Base Y of the opening (0 for ground floor, 4.8 for mezzanine) */
  baseY: number
  /** Half width of the opening (= arch radius) */
  halfWidth: number
  /** Height from baseY to the springing line of the semicircle */
  springingHeight: number
}

/**
 * Builds a single-sided wall BufferGeometry (with true geometric cutouts)
 * on XY plane (X in [-length/2, +length/2], Y in [0, height]).
 * Ground-level openings (baseY === 0) are traced directly into the outer contour
 * so no hole ever touches the outer boundary; elevated openings (baseY > 0) use Shape holes.
 */
export function createWallWithArchCutoutsGeometry(
  length: number,
  height: number,
  cutouts: readonly WallArchCutout[],
  curveSegments = 24,
): THREE.BufferGeometry {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const halfLen = length / 2
  const shape = new THREE.Shape()

  const groundCutouts = cutouts
    .filter((c) => c.baseY <= 0.01)
    .sort((a, b) => a.localX - b.localX)
  const elevatedCutouts = cutouts.filter((c) => c.baseY > 0.01)

  shape.moveTo(-halfLen, 0)

  for (const c of groundCutouts) {
    const xLeft = c.localX - c.halfWidth
    const xRight = c.localX + c.halfWidth
    const springY = c.springingHeight

    shape.lineTo(xLeft, 0)
    shape.lineTo(xLeft, springY)
    // Semicircular arch from PI (left) to 0 (right), clockwise=true so it arches upward (+Y)
    shape.absarc(c.localX, springY, c.halfWidth, Math.PI, 0, true)
    shape.lineTo(xRight, 0)
  }

  shape.lineTo(halfLen, 0)
  shape.lineTo(halfLen, height)
  shape.lineTo(-halfLen, height)
  shape.closePath()

  for (const c of elevatedCutouts) {
    const xLeft = c.localX - c.halfWidth
    const xRight = c.localX + c.halfWidth
    const y0 = c.baseY
    const springY = y0 + c.springingHeight

    const hole = new THREE.Path()
    hole.moveTo(xLeft, y0)
    hole.lineTo(xLeft, springY)
    hole.absarc(c.localX, springY, c.halfWidth, Math.PI, 0, true)
    hole.lineTo(xRight, y0)
    hole.closePath()
    shape.holes.push(hole)
  }

  const geom = new THREE.ShapeGeometry(shape, curveSegments)
  geom.computeVertexNormals()
  const result = applyWorldBoxUVs(geom, 3.0)
  if (typeof performance !== 'undefined' && typeof window !== 'undefined') {
    const ms = Number((performance.now() - t0).toFixed(2))
    const w = window as unknown as { __PROC_GEO_TIMINGS__?: Array<{ name: string; ms: number }> }
    ;(w.__PROC_GEO_TIMINGS__ ??= []).push({ name: `wallArchCutouts(${length}x${height})`, ms })
  }
  return result
}

/**
 * Builds the curved semicircular barrel-arch soffit (intrados) lining the
 * masonry reveal depth along Z in [-depth, 0] above the springing line.
 */
export function createArchBarrelSoffitGeometry(
  radius: number,
  depth: number,
  radialSegments = 24,
): THREE.BufferGeometry {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  // Half cylinder open-ended, rotated so its axis lies along Z
  const geom = new THREE.CylinderGeometry(
    radius,
    radius,
    depth,
    radialSegments,
    1,
    true,
    -Math.PI / 2,
    Math.PI,
  )
  // Cylinder axis is Y; rotate X by -PI/2 so +Z maps to +Y (arch curves upward above springing line)
  geom.rotateX(-Math.PI / 2)
  // Flip normals inward so the underside of the arch is visible from below
  geom.scale(-1, 1, 1)
  const index = geom.getIndex()
  if (index) {
    const arr = index.array as Uint16Array | Uint32Array
    for (let i = 0; i < arr.length; i += 3) {
      const tmp = arr[i + 1]
      arr[i + 1] = arr[i + 2]
      arr[i + 2] = tmp
    }
    index.needsUpdate = true
  }
  geom.translate(0, 0, -depth / 2)
  geom.computeVertexNormals()
  const result = applyWorldBoxUVs(geom, 1.5)
  if (typeof performance !== 'undefined' && typeof window !== 'undefined') {
    const ms = Number((performance.now() - t0).toFixed(2))
    const w = window as unknown as { __PROC_GEO_TIMINGS__?: Array<{ name: string; ms: number }> }
    ;(w.__PROC_GEO_TIMINGS__ ??= []).push({ name: `archBarrelSoffit(r=${radius})`, ms })
  }
  return result
}
