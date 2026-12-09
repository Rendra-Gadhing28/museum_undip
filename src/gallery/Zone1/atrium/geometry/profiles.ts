import * as THREE from 'three'

/**
 * Classical 2D molding profiles (X = radial/outward offset, Y = height)
 * Used by LatheGeometry and ExtrudeGeometry builders across the atrium.
 */

/** Attic column base profile: sub-plinth fillet -> lower torus -> scotia -> upper torus -> neck fillet */
export function getAtticBaseProfile(innerR: number): THREE.Vector2[] {
  return [
    new THREE.Vector2(innerR + 0.22, 0.0),
    new THREE.Vector2(innerR + 0.22, 0.06),
    new THREE.Vector2(innerR + 0.2, 0.08),
    // Lower Torus
    new THREE.Vector2(innerR + 0.21, 0.12),
    new THREE.Vector2(innerR + 0.19, 0.16),
    new THREE.Vector2(innerR + 0.14, 0.18),
    // Scotia (concave)
    new THREE.Vector2(innerR + 0.12, 0.21),
    new THREE.Vector2(innerR + 0.10, 0.24),
    new THREE.Vector2(innerR + 0.13, 0.27),
    // Upper Torus
    new THREE.Vector2(innerR + 0.15, 0.30),
    new THREE.Vector2(innerR + 0.13, 0.34),
    new THREE.Vector2(innerR + 0.07, 0.36),
    // Apophyge transition into shaft
    new THREE.Vector2(innerR + 0.03, 0.38),
    new THREE.Vector2(innerR, 0.42),
  ]
}

/** Classical double-pear stone baluster profile (height = 0.78m, sits on plinth 0.16m, under rail 0.16m) */
export function getBalusterProfile(): THREE.Vector2[] {
  return [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.085, 0.0),
    new THREE.Vector2(0.085, 0.04),
    new THREE.Vector2(0.062, 0.065),
    new THREE.Vector2(0.055, 0.09),
    // Lower pear belly
    new THREE.Vector2(0.088, 0.18),
    new THREE.Vector2(0.098, 0.27),
    new THREE.Vector2(0.076, 0.36),
    // Central waist collar
    new THREE.Vector2(0.042, 0.43),
    new THREE.Vector2(0.058, 0.46),
    new THREE.Vector2(0.042, 0.49),
    // Upper vase taper
    new THREE.Vector2(0.066, 0.58),
    new THREE.Vector2(0.056, 0.66),
    new THREE.Vector2(0.044, 0.71),
    // Neck ring & abacus cap
    new THREE.Vector2(0.068, 0.74),
    new THREE.Vector2(0.082, 0.76),
    new THREE.Vector2(0.082, 0.78),
    new THREE.Vector2(0.0, 0.78),
  ]
}

/**
 * Generates a 24-flute classical column shaft with subtle entasis.
 * Bottom radius = rBottom, top radius = rTop, height = h.
 */
export function createFlutedShaftGeometry(
  rBottom: number,
  rTop: number,
  height: number,
  fluteCount = 24,
  radialSegmentsPerFlute = 4,
  heightSegments = 16,
): THREE.BufferGeometry {
  const totalSegs = fluteCount * radialSegmentsPerFlute
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let iy = 0; iy <= heightSegments; iy++) {
    const v = iy / heightSegments
    const y = (v - 0.5) * height
    // Classical entasis curve: slight swell at 1/3 height, tapering toward top
    const entasis = Math.sin(v * Math.PI) * 0.015 * rBottom
    const baseR = THREE.MathUtils.lerp(rBottom, rTop, v) + entasis
    // Flutes fade smoothly into cylindrical fillets at the very top and bottom 3%
    const fluteFade = THREE.MathUtils.smoothstep(v, 0.02, 0.06) * (1 - THREE.MathUtils.smoothstep(v, 0.94, 0.98))

    for (let ix = 0; ix <= totalSegs; ix++) {
      const u = ix / totalSegs
      const angle = u * Math.PI * 2
      const flutePhase = (ix % radialSegmentsPerFlute) / radialSegmentsPerFlute
      // Concave flute channel across middle 70% of each flute, flat fillet on edges
      let depth = 0
      if (flutePhase > 0.15 && flutePhase < 0.85) {
        const localT = (flutePhase - 0.15) / 0.7
        depth = Math.sin(localT * Math.PI) * (rBottom * 0.048) * fluteFade
      }
      const r = baseR - depth
      positions.push(Math.cos(angle) * r, y, Math.sin(angle) * r)
      uvs.push(u * 4, v * 4)
    }
  }

  const rowStride = totalSegs + 1
  for (let iy = 0; iy < heightSegments; iy++) {
    for (let ix = 0; ix < totalSegs; ix++) {
      const a = iy * rowStride + ix
      const b = a + rowStride
      const c = a + 1
      const d = b + 1
      indices.push(a, b, c, c, b, d)
    }
  }

  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  return geom
}
