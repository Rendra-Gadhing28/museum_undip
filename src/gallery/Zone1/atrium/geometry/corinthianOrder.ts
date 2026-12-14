import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { applyWorldBoxUVs } from './uvUtils'

/**
 * Builds a single 3D sculpted acanthus leaf with a central midrib,
 * 5-lobed serrated silhouette, and outward-curling upper tip.
 */
function createAcanthusLeafGeometry(
  leafHeight: number,
  leafWidth: number,
  curlOutward: number,
): THREE.BufferGeometry {
  const segU = 6
  const segV = 8
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const thickness = 0.032

  // Front and back surfaces for solid thickness
  for (let side = 0; side < 2; side++) {
    const zSign = side === 0 ? 1 : -1
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV // 0 at base, 1 at curled tip
      const y = v * leafHeight * (1 - 0.14 * Math.pow(v, 2.5))
      // Outward bend + tip curl
      const zCurve = Math.pow(v, 1.8) * curlOutward + Math.pow(Math.max(0, v - 0.72) / 0.28, 2) * 0.11
      // Serrated 5-lobe width modulation
      const lobeWave = 0.78 + 0.22 * Math.abs(Math.sin(v * Math.PI * 2.5))
      const halfW = (leafWidth * 0.5) * Math.sin(Math.pow(v, 0.55) * Math.PI * 0.92 + 0.15) * lobeWave

      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU // 0..1 across width
        const centeredU = (u - 0.5) * 2 // -1..+1
        const x = centeredU * halfW
        // Midrib ridge in center + concave leaf flutes
        const midrib = Math.exp(-centeredU * centeredU * 10) * 0.028 * (1 - v * 0.4)
        const cup = -Math.abs(centeredU) * 0.025 * (1 - v * 0.3)
        const z = zCurve + cup + midrib + zSign * (thickness * 0.5 * (1 - v * 0.5))
        positions.push(x, y, z)
        uvs.push(u, v)
      }
    }
  }

  const stride = segU + 1
  const sideVerts = (segV + 1) * stride
  // Front faces
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu
      const b = a + stride
      const c = a + 1
      const d = b + 1
      indices.push(a, c, b, c, d, b)
      // Back faces (reversed winding)
      const ba = sideVerts + a
      const bb = sideVerts + b
      const bc = sideVerts + c
      const bd = sideVerts + d
      indices.push(ba, bb, bc, bc, bb, bd)
    }
  }

  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  return geom
}

/**
 * Builds a single 3D spiral volute / helix scroll using TubeGeometry.
 */
function createSpiralVoluteGeometry(
  startR: number,
  endR: number,
  turns: number,
  tubeRadius: number,
  scaleX: number,
  scaleY: number,
): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = []
  const count = 20
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const ang = t * turns * Math.PI * 2
    const r = THREE.MathUtils.lerp(startR, endR, t)
    pts.push(new THREE.Vector3(Math.cos(ang) * r * scaleX, Math.sin(ang) * r * scaleY, t * 0.04))
  }
  const curve = new THREE.CatmullRomCurve3(pts)
  return new THREE.TubeGeometry(curve, 18, tubeRadius, 8, false)
}

/**
 * Builds a complete, sculptural 3D Corinthian Capital (height ~ 1.65m, base radius ~ 0.56m):
 * - Flared calathus bell core + necking astragal
 * - Lower tier of 8 sculpted acanthus leaves
 * - Upper tier of 8 taller staggered acanthus leaves
 * - 8 caulicoli stalks & 16 spiral corner volutes / inner helices
 * - Concave-sided moulded abacus + 4 floral fleuron rosettes
 * Returns a single merged BufferGeometry (with non-indexed normals normalized) ready to instance.
 */
export function createCorinthianCapitalGeometry(
  shaftTopRadius = 0.56,
  totalHeight = 1.65,
): THREE.BufferGeometry {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0
  const parts: THREE.BufferGeometry[] = []
  const mat = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const pos = new THREE.Vector3()
  const scl = new THREE.Vector3(1, 1, 1)

  const addPart = (g: THREE.BufferGeometry, px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0) => {
    // Compute smooth vertex normals while indexed, before toNonIndexed() splits shared vertices
    if (!g.getAttribute('normal')) {
      g.computeVertexNormals()
    }
    q.setFromEuler(new THREE.Euler(rx, ry, rz))
    pos.set(px, py, pz)
    mat.compose(pos, q, scl)
    const clone = g.index ? g.toNonIndexed() : g.clone()
    clone.applyMatrix4(mat)
    clone.deleteAttribute('uv')
    parts.push(clone)
  }

  // 1. Astragal collar ring at base of capital
  const astragal = new THREE.TorusGeometry(shaftTopRadius * 1.03, 0.045, 10, 24)
  addPart(astragal, 0, 0.045, 0, Math.PI / 2, 0, 0)
  astragal.dispose()

  // 2. Calathus Bell Core (Lathe)
  const bellPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(shaftTopRadius * 0.96, 0),
    new THREE.Vector2(shaftTopRadius * 0.98, totalHeight * 0.25),
    new THREE.Vector2(shaftTopRadius * 1.06, totalHeight * 0.58),
    new THREE.Vector2(shaftTopRadius * 1.24, totalHeight * 0.80),
    new THREE.Vector2(shaftTopRadius * 1.32, totalHeight * 0.85),
    new THREE.Vector2(0, totalHeight * 0.85),
  ]
  const bell = new THREE.LatheGeometry(bellPts, 24)
  addPart(bell, 0, 0.02, 0)
  bell.dispose()

  // 3. Lower Tier: 8 Acanthus Leaves
  const lowerLeaf = createAcanthusLeafGeometry(totalHeight * 0.44, 0.34, 0.14)
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2
    const r = shaftTopRadius * 0.98
    addPart(lowerLeaf, Math.sin(ang) * r, 0.06, Math.cos(ang) * r, 0, ang, 0)
  }
  lowerLeaf.dispose()

  // 4. Upper Tier: 8 Staggered Taller Acanthus Leaves
  const upperLeaf = createAcanthusLeafGeometry(totalHeight * 0.62, 0.36, 0.18)
  for (let i = 0; i < 8; i++) {
    const ang = ((i + 0.5) / 8) * Math.PI * 2
    const r = shaftTopRadius * 1.04
    addPart(upperLeaf, Math.sin(ang) * r, totalHeight * 0.20, Math.cos(ang) * r, 0, ang, 0)
  }
  upperLeaf.dispose()

  // 5. Caulicoli Stalks & Corner Volutes (4 corners -> 8 paired corner scrolls + 4 face helices)
  const cauliculus = new THREE.CylinderGeometry(0.055, 0.04, totalHeight * 0.34, 8)
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4
    const r = shaftTopRadius * 1.12
    addPart(cauliculus, Math.sin(ang) * r, totalHeight * 0.56, Math.cos(ang) * r, 0.15 * Math.cos(ang), 0, -0.15 * Math.sin(ang))
  }
  cauliculus.dispose()

  const cornerScroll = createSpiralVoluteGeometry(0.18, 0.04, 1.35, 0.042, 1.0, 1.0)
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4
    const r = shaftTopRadius * 1.46
    addPart(cornerScroll, Math.sin(ang) * r, totalHeight * 0.74, Math.cos(ang) * r, 0, ang, 0)
  }
  cornerScroll.dispose()

  const faceHelix = createSpiralVoluteGeometry(0.11, 0.025, 1.2, 0.028, 1.0, 1.0)
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2
    const r = shaftTopRadius * 1.24
    addPart(faceHelix, Math.sin(ang) * r, totalHeight * 0.72, Math.cos(ang) * r, 0, ang, 0)
  }
  faceHelix.dispose()

  // 6. Concave-Sided Moulded Abacus (top cap)
  const abHalf = shaftTopRadius * 1.56
  const concaveInset = shaftTopRadius * 0.22
  const abShape = new THREE.Shape()
  abShape.moveTo(-abHalf, -abHalf)
  abShape.quadraticCurveTo(0, -abHalf + concaveInset, abHalf, -abHalf)
  abShape.quadraticCurveTo(abHalf - concaveInset, 0, abHalf, abHalf)
  abShape.quadraticCurveTo(0, abHalf - concaveInset, -abHalf, abHalf)
  abShape.quadraticCurveTo(-abHalf + concaveInset, 0, -abHalf, -abHalf)

  const abacus = new THREE.ExtrudeGeometry(abShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 8,
  })
  // Rotate from XY to XZ and place at top
  addPart(abacus, 0, totalHeight - 0.04, 0, Math.PI / 2, 0, 0)
  abacus.dispose()

  // 7. Four Sculpted Abacus Fleurons (central floral bosses on each face)
  const fleuron = new THREE.DodecahedronGeometry(0.085, 1)
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2
    const r = abHalf - concaveInset + 0.05
    addPart(fleuron, Math.sin(ang) * r, totalHeight - 0.11, Math.cos(ang) * r, 0, ang, 0)
  }
  fleuron.dispose()

  const merged = mergeGeometries(parts, false)
  parts.forEach((p) => p.dispose())
  // Smooth normals were preserved from indexed parts prior to toNonIndexed()
  const result = applyWorldBoxUVs(merged, 1.5)
  if (typeof performance !== 'undefined' && typeof window !== 'undefined') {
    const ms = Number((performance.now() - t0).toFixed(2))
    const w = window as unknown as { __PROC_GEO_TIMINGS__?: Array<{ name: string; ms: number }> }
    ;(w.__PROC_GEO_TIMINGS__ ??= []).push({ name: `corinthianCapital(${shaftTopRadius})`, ms })
  }
  return result
}
