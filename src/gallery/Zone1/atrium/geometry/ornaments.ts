import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { applyWorldBoxUVs } from './uvUtils'

/**
 * Sculpted radial floral Ceiling Rosette:
 * Outer 8-petal acanthus ring + inner 8-petal lotus ring + central dome boss.
 * Oriented in XZ plane (facing downward -Y when rotated or placed on ceiling).
 */
export function createCeilingRosetteGeometry(radius = 0.55): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const mat = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const pos = new THREE.Vector3()
  const scl = new THREE.Vector3()

  const pushGeo = (g: THREE.BufferGeometry, px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    q.setFromEuler(new THREE.Euler(rx, ry, rz))
    pos.set(px, py, pz)
    scl.set(sx, sy, sz)
    mat.compose(pos, q, scl)
    const c = g.index ? g.toNonIndexed() : g.clone()
    c.applyMatrix4(mat)
    c.deleteAttribute('uv')
    parts.push(c)
  }

  // Moulded outer ring
  const ring = new THREE.TorusGeometry(radius * 0.92, radius * 0.075, 8, 24)
  pushGeo(ring, 0, 0, 0, Math.PI / 2, 0, 0)
  ring.dispose()

  // Outer 8 sculpted petals
  const petal = new THREE.SphereGeometry(radius * 0.24, 8, 6)
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2
    const r = radius * 0.58
    pushGeo(petal, Math.cos(ang) * r, -radius * 0.04, Math.sin(ang) * r, 0, -ang, 0, 1.5, 0.35, 0.72)
  }

  // Inner 8 staggered petals
  for (let i = 0; i < 8; i++) {
    const ang = ((i + 0.5) / 8) * Math.PI * 2
    const r = radius * 0.32
    pushGeo(petal, Math.cos(ang) * r, -radius * 0.07, Math.sin(ang) * r, 0, -ang, 0, 1.0, 0.38, 0.52)
  }
  petal.dispose()

  // Central floral boss
  const boss = new THREE.SphereGeometry(radius * 0.16, 12, 8)
  pushGeo(boss, 0, -radius * 0.10, 0, 0, 0, 0, 1, 0.6, 1)
  boss.dispose()

  const merged = mergeGeometries(parts, false)
  parts.forEach((p) => p.dispose())
  merged.computeVertexNormals()
  return applyWorldBoxUVs(merged, 1.0)
}

/**
 * Sculpted Classical Laurel-Wreath Medallion Relief (facing +Z in local space).
 * Used with restraint on frieze centers, wall bay medallions, and doorway crowns.
 */
export function createLaurelMedallionGeometry(radius = 0.52): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const mat = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const pos = new THREE.Vector3()
  const scl = new THREE.Vector3()

  const pushGeo = (g: THREE.BufferGeometry, px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    q.setFromEuler(new THREE.Euler(rx, ry, rz))
    pos.set(px, py, pz)
    scl.set(sx, sy, sz)
    mat.compose(pos, q, scl)
    const c = g.index ? g.toNonIndexed() : g.clone()
    c.applyMatrix4(mat)
    c.deleteAttribute('uv')
    parts.push(c)
  }

  // Outer moulded frame torus
  const outerRing = new THREE.TorusGeometry(radius, radius * 0.09, 8, 28)
  pushGeo(outerRing, 0, 0, 0.03)
  outerRing.dispose()

  // Backing disc
  const disc = new THREE.CylinderGeometry(radius * 0.92, radius * 0.94, 0.04, 28)
  pushGeo(disc, 0, 0, 0.015, Math.PI / 2, 0, 0)
  disc.dispose()

  // Laurel leaf cluster ring (14 paired leaves)
  const leaf = new THREE.SphereGeometry(radius * 0.13, 6, 5)
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2
    const r = radius * 0.66
    pushGeo(leaf, Math.cos(ang) * r, Math.sin(ang) * r, 0.05, 0, 0, ang + 0.4, 1.35, 0.55, 0.45)
  }
  leaf.dispose()

  // Central rosette boss
  const boss = new THREE.CylinderGeometry(radius * 0.2, radius * 0.26, 0.06, 12)
  pushGeo(boss, 0, 0, 0.055, Math.PI / 2, 0, 0)
  boss.dispose()

  const merged = mergeGeometries(parts, false)
  parts.forEach((p) => p.dispose())
  merged.computeVertexNormals()
  return applyWorldBoxUVs(merged, 1.0)
}

/**
 * S-scrolled Modillion Bracket for classical cornices.
 * Oriented so length extends along +Z (outward), height along Y, width along X.
 */
export function createModillionBracketGeometry(width = 0.16, height = 0.24, depth = 0.42): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(0, 0)
  shape.lineTo(depth, 0)
  shape.lineTo(depth, height * 0.35)
  shape.bezierCurveTo(depth * 0.72, height * 0.28, depth * 0.36, height * 0.92, 0, height)
  shape.closePath()

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 8,
  })
  geom.translate(-depth / 2, -height / 2, -width / 2)
  geom.rotateY(-Math.PI / 2)
  geom.computeVertexNormals()
  return geom
}
