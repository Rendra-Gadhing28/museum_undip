import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import type { Zone1PortalDoor } from '../subRooms'
import { COLUMN_CIRCLE_OBSTACLES } from '../atrium/atriumLayout'
import {
  getCurrentTargetRoomId,
  useWayfindingStore,
} from './useWayfindingStore'

const GOLD_BRIGHT = '#FFE699'
const GOLD_CORE = '#FFF8DC'
const GOLD_CONTRAST = '#5A3A14'

const RIBBON_SEGMENTS = 84
const RIBBON_WIDTH = 0.92
const MAX_WAYPOINTS = 8

interface RectObstacle {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

interface CircleObstacle {
  x: number
  z: number
  r: number
}

// Rintangan fisik Lantai 1 (dengan margin aman 0.75m untuk pita cahaya)
const FLOOR1_RECT_OBSTACLES: RectObstacle[] = [
  // Pedestal Patung Diponegoro Sentral
  { minX: -2.15, maxX: 2.15, minZ: -10.5, maxZ: -5.4 },
  // Papan Direktori Museum
  { minX: 3.1, maxX: 5.9, minZ: 8.1, maxZ: 10.9 },
  // Dinding/Struktur Samping Tangga Kiri & Kanan
  { minX: -7.1, maxX: -4.2, minZ: -14.4, maxZ: -6.3 },
  { minX: 4.2, maxX: 7.1, minZ: -14.4, maxZ: -6.3 },
  // Stand Bendera Upacara
  { minX: 2.4, maxX: 5.6, minZ: -10.8, maxZ: -8.8 },
]

const FLOOR1_CIRCLE_OBSTACLES: CircleObstacle[] = COLUMN_CIRCLE_OBSTACLES

// Titik koridor aman di Lantai 1 untuk routing bebas tabrakan
const FLOOR1_WAYGRAPH_NODES: [number, number][] = [
  [0, 11.8],    // 0: Depan entrance
  [-3.2, 9.2],  // 1: Koridor depan kiri
  [2.2, 6.2],   // 2: Tengah sebelum patung
  [-8.5, 6.8],  // 3: Koridor kiri depan
  [8.5, 6.8],   // 4: Koridor kanan depan
  [-14.6, 4.0], // 5: Depan Ruang 01
  [14.6, 4.0],  // 6: Depan Ruang 03
  [-8.5, 0.0],  // 7: Tengah kiri
  [8.5, 0.0],   // 8: Tengah kanan
  [-14.6, -4.0],// 9: Depan Ruang 02
  [14.6, -4.0], // 10: Depan Ruang 04
  [-3.4, -4.2], // 11: Tengah belakang-kiri patung
  [3.4, -4.2],  // 12: Tengah belakang-kanan patung
  [0.0, -4.2],  // 13: Tengah depan patung
  [-6.5, -5.5], // 14: Mulut tangga kiri
  [6.5, -5.5],  // 15: Mulut tangga kanan
]

function segmentHitsRect(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  rect: RectObstacle,
): boolean {
  // Slab intersection test in XZ
  const dx = bx - ax
  const dz = bz - az
  let tMin = 0
  let tMax = 1

  if (Math.abs(dx) < 1e-6) {
    if (ax < rect.minX || ax > rect.maxX) return false
  } else {
    const invDx = 1 / dx
    let t1 = (rect.minX - ax) * invDx
    let t2 = (rect.maxX - ax) * invDx
    if (t1 > t2) [t1, t2] = [t2, t1]
    tMin = Math.max(tMin, t1)
    tMax = Math.min(tMax, t2)
    if (tMin > tMax) return false
  }

  if (Math.abs(dz) < 1e-6) {
    if (az < rect.minZ || az > rect.maxZ) return false
  } else {
    const invDz = 1 / dz
    let t1 = (rect.minZ - az) * invDz
    let t2 = (rect.maxZ - az) * invDz
    if (t1 > t2) [t1, t2] = [t2, t1]
    tMin = Math.max(tMin, t1)
    tMax = Math.min(tMax, t2)
    if (tMin > tMax) return false
  }

  return true
}

function segmentHitsCircle(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  c: CircleObstacle,
): boolean {
  const dx = bx - ax
  const dz = bz - az
  const lenSq = dx * dx + dz * dz
  if (lenSq < 1e-6) {
    return Math.hypot(ax - c.x, az - c.z) < c.r
  }
  const t = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.z - az) * dz) / lenSq))
  const px = ax + t * dx
  const pz = az + t * dz
  return Math.hypot(px - c.x, pz - c.z) < c.r
}

function isFloor1SegmentClear(ax: number, az: number, bx: number, bz: number): boolean {
  for (const r of FLOOR1_RECT_OBSTACLES) {
    if (segmentHitsRect(ax, az, bx, bz, r)) return false
  }
  for (const c of FLOOR1_CIRCLE_OBSTACLES) {
    if (segmentHitsCircle(ax, az, bx, bz, c)) return false
  }
  return true
}

/**
 * Mencari jalur 2D terpendek di Lantai 1 dengan menghindari patung, papan direktori, kolom, & tangga.
 */
function findFloor1PathXZ(
  startX: number,
  startZ: number,
  endX: number,
  endZ: number,
): [number, number][] {
  if (isFloor1SegmentClear(startX, startZ, endX, endZ)) {
    return [
      [startX, startZ],
      [endX, endZ],
    ]
  }

  // Dijkstra ringan atas start + graph nodes + end (total 18 simpul)
  const pts: [number, number][] = [
    [startX, startZ],
    ...FLOOR1_WAYGRAPH_NODES,
    [endX, endZ],
  ]
  const n = pts.length
  const endIdx = n - 1
  const dist = new Float64Array(n).fill(Infinity)
  const prev = new Int16Array(n).fill(-1)
  const visited = new Uint8Array(n)
  dist[0] = 0

  for (let iter = 0; iter < n; iter++) {
    let u = -1
    let best = Infinity
    for (let i = 0; i < n; i++) {
      if (!visited[i] && dist[i] < best) {
        best = dist[i]
        u = i
      }
    }
    if (u === -1 || u === endIdx) break
    visited[u] = 1

    const [ux, uz] = pts[u]
    for (let v = 0; v < n; v++) {
      if (visited[v]) continue
      const [vx, vz] = pts[v]
      if (!isFloor1SegmentClear(ux, uz, vx, vz)) continue
      const w = Math.hypot(vx - ux, vz - uz)
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w
        prev[v] = u
      }
    }
  }

  if (prev[endIdx] === -1) {
    // Fallback aman bila start berada tepat di pinggir rintangan
    const midX = (startX + endX) * 0.5
    const midZ = startZ > 0 ? 4.0 : -4.0
    return [
      [startX, startZ],
      [midX, midZ],
      [endX, endZ],
    ]
  }

  const raw: [number, number][] = []
  let cur = endIdx
  while (cur !== -1) {
    raw.push(pts[cur])
    cur = prev[cur]
  }
  raw.reverse()

  // String-pulling agar jalur lurus & ramping tanpa belokan kaku
  const pulled: [number, number][] = [raw[0]]
  let i = 0
  while (i < raw.length - 1) {
    let furthest = i + 1
    for (let j = raw.length - 1; j > i + 1; j--) {
      if (isFloor1SegmentClear(raw[i][0], raw[i][1], raw[j][0], raw[j][1])) {
        furthest = j
        break
      }
    }
    pulled.push(raw[furthest])
    i = furthest
  }
  return pulled
}

function stairPoint(
  t: number,
  side: 1 | -1 = 1,
  yOffset = 0.045,
): [number, number, number] {
  const s = 0.5 - 0.5 * Math.cos(t * Math.PI)
  const cx = side * (6.5 + 6.5 * s)
  const cz = -6.16 - 7.74 * t
  const y = THREE.MathUtils.lerp(0.235, 4.94, t) + yOffset
  return [cx, y, cz]
}

function getDoorThresholdTarget(portal: Zone1PortalDoor): [number, number, number] {
  const offsetX = portal.wall === 'left' ? 1.55 : -1.55
  if (portal.id === 'muladi-dome') {
    const doorSide = portal.wall === 'left' ? -1 : 1
    return [doorSide * 16.35, 4.982, portal.position[2]]
  }
  return [portal.position[0] + offsetX, 0.042, portal.position[2]]
}

/**
 * Membangun daftar titik kontrol 3D dinamis dari posisi kaki avatar menuju pintu target aktif.
 * Menangani navigasi dalam 1 lantai maupun lintas lantai (tangga kembar & balkon mezzanine).
 */
function buildDynamicControlPoints(
  avatarPos: [number, number, number],
  portal: Zone1PortalDoor,
): [number, number, number][] {
  const [ax, ay, az] = avatarPos
  const target = getDoorThresholdTarget(portal)
  const targetOnFloor2 = portal.id === 'muladi-dome'

  const avatarOnFloor2 = ay >= 3.6 || (az <= -13.95 && ay >= 2.2)
  const avatarOnStairs = !avatarOnFloor2 && ay >= 0.35 && az <= -6.05 && az >= -14.0

  const pts: [number, number, number][] = []
  const pushUnique = (p: [number, number, number]) => {
    if (pts.length === 0) {
      pts.push(p)
      return
    }
    const last = pts[pts.length - 1]
    if (Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) > 0.25) {
      pts.push(p)
    }
  }

  if (targetOnFloor2) {
    const doorSide: 1 | -1 = portal.wall === 'left' ? -1 : 1
    if (avatarOnFloor2) {
      // Sudah di Lantai 2: langsung menyusuri balkon menuju Pintu 05
      pushUnique([ax, 4.982, az])
      if (doorSide === 1 && ax < 10.5 && az > -15.6) {
        pushUnique([Math.min(12.8, ax + 4.0), 4.982, -16.4])
      } else if (doorSide === -1 && ax > -10.5 && az > -15.6) {
        pushUnique([Math.max(-12.8, ax - 4.0), 4.982, -16.4])
      }
      pushUnique([doorSide * 14.8, 4.982, -17.4])
      pushUnique(target)
    } else if (avatarOnStairs) {
      // Sedang di anak tangga: lanjutkan naik sisa tangga -> mezzanine -> Pintu 05
      const side: 1 | -1 = ax >= 0 ? 1 : -1
      const tCur = THREE.MathUtils.clamp((-6.16 - az) / 7.74, 0, 1)
      pushUnique([ax, ay + 0.045, az])
      for (const stepT of [0.22, 0.45, 0.68, 0.88, 1.0]) {
        if (stepT > tCur + 0.06) {
          pushUnique(stairPoint(stepT, side))
        }
      }
      if (side !== doorSide) {
        pushUnique([side * 13.0, 4.982, -16.4])
        pushUnique([0.0, 4.982, -16.8])
      }
      pushUnique([doorSide * 14.2, 4.982, -16.4])
      pushUnique(target)
    } else {
      // Di Lantai 1: rute bebas rintangan ke mulut tangga -> naik tangga -> Pintu 05
      const side: 1 | -1 = ax < -2.8 ? -1 : ax > 2.8 ? 1 : doorSide
      const stairEntryX = side * 6.5
      const stairEntryZ = -5.6
      const f1 = findFloor1PathXZ(ax, az, stairEntryX, stairEntryZ)
      for (const [x, z] of f1) {
        pushUnique([x, 0.042, z])
      }
      for (const stepT of [0.05, 0.28, 0.52, 0.76, 0.98]) {
        pushUnique(stairPoint(stepT, side))
      }
      if (side !== doorSide) {
        pushUnique([side * 13.0, 4.982, -16.4])
        pushUnique([0.0, 4.982, -16.8])
      }
      pushUnique([doorSide * 14.2, 4.982, -16.4])
      pushUnique(target)
    }
  } else {
    // Target di Lantai 1 (Ruang 01 - 04)
    if (avatarOnFloor2) {
      // Avatar di Lantai 2: arahkan turun lewat tangga searah target
      const side: 1 | -1 = portal.wall === 'left' ? (ax > 5 ? 1 : -1) : (ax < -5 ? -1 : 1)
      pushUnique([ax, 4.982, az])
      if (Math.abs(ax - side * 13.0) > 4.0) {
        pushUnique([side * 13.0, 4.982, -15.6])
      }
      for (const stepT of [0.98, 0.76, 0.52, 0.28, 0.05]) {
        pushUnique(stairPoint(stepT, side))
      }
      const f1 = findFloor1PathXZ(side * 6.5, -5.6, target[0], target[2])
      for (const [x, z] of f1) {
        pushUnique([x, 0.042, z])
      }
    } else if (avatarOnStairs) {
      // Avatar sedang di tangga -> turun ke lantai 1 lalu menuju pintu target
      const side: 1 | -1 = ax >= 0 ? 1 : -1
      const tCur = THREE.MathUtils.clamp((-6.16 - az) / 7.74, 0, 1)
      pushUnique([ax, ay + 0.045, az])
      for (const stepT of [0.85, 0.62, 0.38, 0.14, 0.0]) {
        if (stepT < tCur - 0.06) {
          pushUnique(stairPoint(stepT, side))
        }
      }
      const f1 = findFloor1PathXZ(side * 6.5, -5.6, target[0], target[2])
      for (const [x, z] of f1) {
        pushUnique([x, 0.042, z])
      }
    } else {
      // Avatar & Target sama-sama di Lantai 1
      const f1 = findFloor1PathXZ(ax, az, target[0], target[2])
      for (const [x, z] of f1) {
        pushUnique([x, 0.042, z])
      }
    }
  }

  // Pastikan selalu minimal 2 titik terpisah agar CatmullRomCurve3 valid
  if (pts.length === 1) {
    const p0 = pts[0]
    pts.unshift([p0[0] + (p0[0] > 0 ? -0.45 : 0.45), p0[1], p0[2]])
  }
  return pts
}

/** Alokasi awal BufferGeometry pita agar dapat diperbarui in-place tanpa GC spike */
function createDynamicRibbonGeometry(segments = RIBBON_SEGMENTS): THREE.BufferGeometry {
  const vertexCount = (segments + 1) * 2
  const positions = new Float32Array(vertexCount * 3)
  const uvs = new Float32Array(vertexCount * 2)
  const indices: number[] = []

  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    uvs[i * 4] = t
    uvs[i * 4 + 1] = 0
    uvs[i * 4 + 2] = t
    uvs[i * 4 + 3] = 1

    if (i < segments) {
      const a = i * 2
      const b = i * 2 + 1
      const c = (i + 1) * 2
      const d = (i + 1) * 2 + 1
      indices.push(a, c, b, b, c, d)
    }
  }

  const geom = new THREE.BufferGeometry()
  const posAttr = new THREE.BufferAttribute(positions, 3)
  posAttr.setUsage(THREE.DynamicDrawUsage)
  geom.setAttribute('position', posAttr)
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geom.setIndex(indices)
  return geom
}

const _up = new THREE.Vector3(0, 1, 0)
const _pt = new THREE.Vector3()
const _tan = new THREE.Vector3()
const _side = new THREE.Vector3()

function updateRibbonAndWaypointsInPlace(
  geom: THREE.BufferGeometry,
  controlPoints: [number, number, number][],
  waypointPositions: THREE.Vector3[],
  width = RIBBON_WIDTH,
  segments = RIBBON_SEGMENTS,
): number {
  const vectors = controlPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
  const curve = new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.35)
  const totalLength = curve.getLength()
  const posAttr = geom.getAttribute('position') as THREE.BufferAttribute
  const arr = posAttr.array as Float32Array
  const halfW = width * 0.5

  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    curve.getPointAt(t, _pt)
    curve.getTangentAt(t, _tan)
    _side.crossVectors(_up, _tan)
    if (_side.lengthSq() < 1e-5) {
      _side.set(1, 0, 0)
    } else {
      _side.normalize()
    }

    const base = i * 6
    arr[base] = _pt.x + _side.x * halfW
    arr[base + 1] = _pt.y
    arr[base + 2] = _pt.z + _side.z * halfW

    arr[base + 3] = _pt.x - _side.x * halfW
    arr[base + 4] = _pt.y
    arr[base + 5] = _pt.z - _side.z * halfW
  }

  posAttr.needsUpdate = true
  geom.computeBoundingSphere()

  const activeCount = Math.min(
    MAX_WAYPOINTS,
    Math.max(1, Math.floor(totalLength / 2.6)),
  )
  for (let i = 0; i < MAX_WAYPOINTS; i++) {
    if (i < activeCount) {
      const t = activeCount === 1 ? 0.55 : 0.14 + (i / (activeCount - 1)) * 0.76
      curve.getPointAt(t, waypointPositions[i])
      waypointPositions[i].y += 0.006
    }
  }
  return activeCount
}

function createGoldDiscTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 124)
  grad.addColorStop(0.0, 'rgba(255, 253, 240, 1.0)')
  grad.addColorStop(0.32, 'rgba(255, 234, 165, 0.92)')
  grad.addColorStop(0.68, 'rgba(244, 200, 110, 0.45)')
  grad.addColorStop(1.0, 'rgba(244, 200, 110, 0.0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createContrastHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 126)
  grad.addColorStop(0.0, 'rgba(72, 46, 16, 0.58)')
  grad.addColorStop(0.58, 'rgba(72, 46, 16, 0.32)')
  grad.addColorStop(1.0, 'rgba(72, 46, 16, 0.0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createVerticalMistTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 256
  const ctx = canvas.getContext('2d')!

  const vGrad = ctx.createLinearGradient(0, 256, 0, 0)
  vGrad.addColorStop(0.0, 'rgba(255, 240, 185, 0.96)')
  vGrad.addColorStop(0.38, 'rgba(255, 226, 145, 0.54)')
  vGrad.addColorStop(0.85, 'rgba(255, 226, 145, 0.12)')
  vGrad.addColorStop(1.0, 'rgba(255, 226, 145, 0.0)')
  ctx.fillStyle = vGrad
  ctx.fillRect(0, 0, 128, 256)

  ctx.globalCompositeOperation = 'destination-in'
  const hGrad = ctx.createLinearGradient(0, 0, 128, 0)
  hGrad.addColorStop(0.0, 'rgba(0,0,0,0)')
  hGrad.addColorStop(0.24, 'rgba(0,0,0,0.92)')
  hGrad.addColorStop(0.5, 'rgba(0,0,0,1)')
  hGrad.addColorStop(0.76, 'rgba(0,0,0,0.92)')
  hGrad.addColorStop(1.0, 'rgba(0,0,0,0)')
  ctx.fillStyle = hGrad
  ctx.fillRect(0, 0, 128, 256)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createSoftStripTexture(horizontal = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = horizontal ? 256 : 64
  canvas.height = horizontal ? 64 : 256
  const ctx = canvas.getContext('2d')!
  const grad = horizontal
    ? ctx.createLinearGradient(0, 0, 0, 64)
    : ctx.createLinearGradient(0, 0, 64, 0)
  grad.addColorStop(0.0, 'rgba(255, 230, 153, 0.0)')
  grad.addColorStop(0.24, 'rgba(255, 218, 128, 0.72)')
  grad.addColorStop(0.5, 'rgba(255, 250, 225, 1.0)')
  grad.addColorStop(0.76, 'rgba(255, 218, 128, 0.72)')
  grad.addColorStop(1.0, 'rgba(255, 230, 153, 0.0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const RIBBON_VERTEX_SHADER = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const RIBBON_FRAGMENT_SHADER = `
uniform float uTime;
uniform float uFade;
uniform float uPulse;
uniform float uPathLen;
varying vec2 vUv;

void main() {
  // Jarak dari garis tengah pita (-1 .. +1 -> abs 0..1)
  float d = abs(vUv.y - 0.5) * 2.0;

  // Halo kontras di tepi agar cahaya emas terbaca tegas di atas marmer terang
  float contrastHalo = exp(-d * d * 3.2);
  // Inti jalur cahaya emas-champagne terang
  float coreGlow = exp(-d * d * 8.2);
  float innerBeam = exp(-d * d * 24.0);

  // Aliran gelombang cahaya & chevron halus yang selalu proporsional panjang lintasan
  float cycles = max(2.0, uPathLen * 0.36);
  float chevronPhase = fract(vUv.x * cycles - d * 0.32 - uTime * 0.85);
  float wave = pow(max(0.0, cos((chevronPhase - 0.5) * 6.28318)), 2.5);

  // Fade halus di ujung kaki avatar & ujung pintu
  float endFade = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.94, vUv.x);

  vec3 contrastCol = vec3(0.36, 0.23, 0.08);
  vec3 goldCol = vec3(1.0, 0.86, 0.48);
  vec3 brightCoreCol = vec3(1.18, 1.08, 0.86);

  float coreStrength = coreGlow * (0.68 + 0.42 * wave + 0.18 * uPulse) + innerBeam * (0.35 + 0.45 * wave);
  vec3 color = mix(contrastCol, goldCol, clamp(coreGlow * 1.45, 0.0, 1.0));
  color = mix(color, brightCoreCol, clamp(wave * coreGlow * 0.72 + innerBeam * 0.5, 0.0, 1.0));

  float alpha = (contrastHalo * 0.34 + coreStrength * 0.76) * endFade * uFade;
  gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.95));
}
`

/**
 * SpatialWayfinding3D — Panduan Wayfinding Spasial Responsif Avatar (Zona 1)
 * - Mengikuti posisi avatar secara real-time: ke mana pun avatar melangkah, jalur cahaya
 *   otomatis menyesuaikan dari posisi avatar menuju pintu target aktif.
 * - Mendukung routing lintas lantai (Lantai 1 <-> Tangga Kembar <-> Mezzanine Lantai 2)
 *   dan penghindaran otomatis terhadap patung, kolom Ionic, dan papan direktori.
 * - Pencahayaan Emas-Champagne cerah & kontras agar mudah terbaca di atas lantai marmer.
 */
export function SpatialWayfinding3D({
  portals,
  avatarPosRef,
  active = true,
}: {
  portals: Zone1PortalDoor[]
  avatarPosRef: React.MutableRefObject<[number, number, number]>
  active?: boolean
}) {
  const tutorialStarted = useWayfindingStore((s) => s.tutorialStarted)
  const visitedRooms = useWayfindingStore((s) => s.visitedRooms)
  const activeRoomId = useWayfindingStore((s) => s.activeRoomId)

  const targetRoomId = useMemo(
    () => (tutorialStarted && !activeRoomId ? getCurrentTargetRoomId(visitedRooms) : null),
    [tutorialStarted, activeRoomId, visitedRooms],
  )

  const targetPortal = useMemo(
    () => (targetRoomId ? portals.find((p) => p.id === targetRoomId) ?? null : null),
    [portals, targetRoomId],
  )

  const animState = useRef({
    fade: 0,
    pulse: 0,
  })

  const smoothedAvatarPosRef = useRef<[number, number, number]>([...avatarPosRef.current])
  const lastBuiltPosRef = useRef<[number, number, number]>([9999, 9999, 9999])
  const activeWaypointCountRef = useRef(0)
  const waypointPositionsRef = useRef<THREE.Vector3[]>(
    Array.from({ length: MAX_WAYPOINTS }, () => new THREE.Vector3()),
  )

  const avatarOriginGroupRef = useRef<THREE.Group>(null)
  const avatarOriginRingMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const avatarOriginDiscMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const waypointGroupRefs = useRef<(THREE.Group | null)[]>([])
  const backingMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const discMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const ringMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const mistMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const doorFrameMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const doorThresholdBackingRef = useRef<THREE.MeshBasicMaterial>(null)
  const doorThresholdMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const doorVeilMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const doorLightRef = useRef<THREE.PointLight>(null)

  const textures = useMemo(() => {
    return {
      disc: createGoldDiscTexture(),
      contrastHalo: createContrastHaloTexture(),
      verticalMist: createVerticalMistTexture(),
      stripV: createSoftStripTexture(false),
      stripH: createSoftStripTexture(true),
    }
  }, [])

  const geoms = useMemo(() => {
    return {
      originDisc: new THREE.CircleGeometry(0.75, 32),
      originRing: new THREE.RingGeometry(0.54, 0.64, 36),
      waypointBacking: new THREE.CircleGeometry(0.74, 32),
      waypointDisc: new THREE.CircleGeometry(0.58, 32),
      waypointRingOuter: new THREE.RingGeometry(0.42, 0.5, 36),
      waypointMist: new THREE.PlaneGeometry(0.86, 0.72),
      doorThresholdBacking: new THREE.CircleGeometry(1.62, 36),
      doorThreshold: new THREE.CircleGeometry(1.38, 36),
      doorSideHalo: new THREE.PlaneGeometry(0.42, 4.35),
      doorTopHalo: new THREE.PlaneGeometry(3.85, 0.4),
      doorArchHalo: new THREE.PlaneGeometry(4.18, 0.3),
      doorVeil: new THREE.PlaneGeometry(2.86, 4.0),
    }
  }, [])

  const ribbonGeom = useMemo(() => createDynamicRibbonGeometry(RIBBON_SEGMENTS), [])

  const ribbonShaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: RIBBON_VERTEX_SHADER,
        fragmentShader: RIBBON_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uFade: { value: 0 },
          uPulse: { value: 0 },
          uPathLen: { value: 12 },
        },
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  )

  useEffect(() => {
    return () => {
      ribbonGeom.dispose()
      Object.values(textures).forEach((t) => t.dispose())
      Object.values(geoms).forEach((g) => g.dispose())
      ribbonShaderMat.dispose()
    }
  }, [ribbonGeom, textures, geoms, ribbonShaderMat])

  // Reset & animasi fade transition + breathing pulse saat target pintu berubah
  useEffect(() => {
    gsap.killTweensOf(animState.current)

    if (!targetPortal) {
      animState.current.fade = 0
      animState.current.pulse = 0
      return
    }

    smoothedAvatarPosRef.current = [...avatarPosRef.current]
    lastBuiltPosRef.current = [9999, 9999, 9999]
    animState.current.fade = 0
    animState.current.pulse = 0

    const fadeTween = gsap.to(animState.current, {
      fade: 1,
      duration: 1.0,
      ease: 'power2.out',
    })

    const pulseTween = gsap.to(animState.current, {
      pulse: 1,
      duration: 2.0,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    })

    return () => {
      fadeTween.kill()
      pulseTween.kill()
    }
  }, [targetPortal, avatarPosRef])

  useFrame(({ clock }, delta) => {
    if (!active || !targetPortal) return
    const dt = Math.min(delta, 0.05)
    const { fade, pulse } = animState.current
    const elapsed = clock.elapsedTime

    // Haluskan pembacaan posisi kaki avatar agar pita ikut mengalir mulus
    const rawPos = avatarPosRef.current
    const sm = smoothedAvatarPosRef.current
    sm[0] = THREE.MathUtils.damp(sm[0], rawPos[0], 14, dt)
    sm[1] = THREE.MathUtils.damp(sm[1], rawPos[1], 14, dt)
    sm[2] = THREE.MathUtils.damp(sm[2], rawPos[2], 14, dt)

    // Posisi Origin Ring tepat di bawah kaki avatar (di atas lantai/tangga saat ini)
    if (avatarOriginGroupRef.current) {
      avatarOriginGroupRef.current.position.set(sm[0], sm[1] + 0.038, sm[2])
    }
    if (avatarOriginDiscMatRef.current) {
      avatarOriginDiscMatRef.current.opacity = fade * (0.48 + 0.24 * pulse)
    }
    if (avatarOriginRingMatRef.current) {
      avatarOriginRingMatRef.current.opacity = fade * (0.72 + 0.26 * pulse)
    }

    // Perbarui geometri pita hanya bila avatar bergeser > 3cm dari build terakhir
    const last = lastBuiltPosRef.current
    const movedSq =
      (sm[0] - last[0]) ** 2 + (sm[1] - last[1]) ** 2 + (sm[2] - last[2]) ** 2
    if (movedSq > 0.0009) {
      last[0] = sm[0]
      last[1] = sm[1]
      last[2] = sm[2]
      const ctrl = buildDynamicControlPoints(sm, targetPortal)
      const activeCount = updateRibbonAndWaypointsInPlace(
        ribbonGeom,
        ctrl,
        waypointPositionsRef.current,
      )
      activeWaypointCountRef.current = activeCount

      let pathLen = 0
      for (let i = 1; i < ctrl.length; i++) {
        pathLen += Math.hypot(
          ctrl[i][0] - ctrl[i - 1][0],
          ctrl[i][1] - ctrl[i - 1][1],
          ctrl[i][2] - ctrl[i - 1][2],
        )
      }
      ribbonShaderMat.uniforms.uPathLen.value = Math.max(2, pathLen)
    }

    ribbonShaderMat.uniforms.uTime.value = elapsed
    ribbonShaderMat.uniforms.uFade.value = fade
    ribbonShaderMat.uniforms.uPulse.value = pulse

    const activeCount = activeWaypointCountRef.current
    for (let idx = 0; idx < MAX_WAYPOINTS; idx++) {
      const grp = waypointGroupRefs.current[idx]
      const isActiveWp = idx < activeCount
      if (grp) {
        grp.visible = isActiveWp
        if (isActiveWp) {
          grp.position.copy(waypointPositionsRef.current[idx])
        }
      }
      if (!isActiveWp) continue

      const wave = 0.5 + 0.5 * Math.sin(elapsed * 3.0 - idx * 0.75)

      const backing = backingMatRefs.current[idx]
      if (backing) {
        backing.opacity = fade * (0.36 + 0.16 * wave)
      }

      const disc = discMatRefs.current[idx]
      if (disc) {
        disc.opacity = fade * (0.62 + 0.26 * wave + 0.1 * pulse)
      }

      const ring = ringMatRefs.current[idx]
      if (ring) {
        ring.opacity = fade * (0.72 + 0.22 * wave + 0.08 * pulse)
      }

      const mistA = mistMatRefs.current[idx * 2]
      const mistB = mistMatRefs.current[idx * 2 + 1]
      const mistOp = fade * (0.3 + 0.22 * wave)
      if (mistA) mistA.opacity = mistOp
      if (mistB) mistB.opacity = mistOp
    }

    doorFrameMatRefs.current.forEach((mat) => {
      if (!mat) return
      mat.opacity = fade * (0.74 + 0.24 * pulse)
    })

    if (doorThresholdBackingRef.current) {
      doorThresholdBackingRef.current.opacity = fade * (0.4 + 0.14 * pulse)
    }

    if (doorThresholdMatRef.current) {
      doorThresholdMatRef.current.opacity = fade * (0.72 + 0.24 * pulse)
    }

    if (doorVeilMatRef.current) {
      doorVeilMatRef.current.opacity = fade * (0.28 + 0.14 * pulse)
    }

    if (doorLightRef.current) {
      doorLightRef.current.intensity = fade * (2.5 + 1.0 * pulse)
    }
  })

  if (!targetPortal) return null

  return (
    <group name="zone1-spatial-wayfinding">
      {/* 0. Cincin Origin Dinamis di Bawah Kaki Avatar */}
      <group ref={avatarOriginGroupRef}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} geometry={geoms.originDisc} renderOrder={3}>
          <meshBasicMaterial
            ref={avatarOriginDiscMatRef}
            map={textures.disc}
            color={GOLD_BRIGHT}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={geoms.originRing} renderOrder={4}>
          <meshBasicMaterial
            ref={avatarOriginRingMatRef}
            color={GOLD_CORE}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* 1. Jalur Pita Cahaya Emas-Champagne Dinamis dari Avatar Menuju Pintu Aktif */}
      <mesh geometry={ribbonGeom} material={ribbonShaderMat} renderOrder={2} frustumCulled={false} />

      {/* 2. Floor Waypoints Dinamis + Uplight Mist Cerah */}
      {Array.from({ length: MAX_WAYPOINTS }).map((_, idx) => (
        <group
          key={`wf-wp-slot-${idx}`}
          ref={(el) => {
            waypointGroupRefs.current[idx] = el
          }}
          visible={false}
        >
          <mesh position={[0, -0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={geoms.waypointBacking} renderOrder={2}>
            <meshBasicMaterial
              ref={(el) => {
                backingMatRefs.current[idx] = el
              }}
              map={textures.contrastHalo}
              color={GOLD_CONTRAST}
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>

          <mesh rotation={[-Math.PI / 2, 0, 0]} geometry={geoms.waypointDisc} renderOrder={3}>
            <meshBasicMaterial
              ref={(el) => {
                discMatRefs.current[idx] = el
              }}
              map={textures.disc}
              color={GOLD_BRIGHT}
              transparent
              opacity={0}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>

          <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={geoms.waypointRingOuter} renderOrder={4}>
            <meshBasicMaterial
              ref={(el) => {
                ringMatRefs.current[idx] = el
              }}
              color={GOLD_CORE}
              transparent
              opacity={0}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>

          <mesh position={[0, 0.36, 0]} geometry={geoms.waypointMist} renderOrder={4}>
            <meshBasicMaterial
              ref={(el) => {
                mistMatRefs.current[idx * 2] = el
              }}
              map={textures.verticalMist}
              color={GOLD_BRIGHT}
              transparent
              opacity={0}
              depthWrite={false}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0.36, 0]} rotation={[0, Math.PI / 2, 0]} geometry={geoms.waypointMist} renderOrder={4}>
            <meshBasicMaterial
              ref={(el) => {
                mistMatRefs.current[idx * 2 + 1] = el
              }}
              map={textures.verticalMist}
              color={GOLD_BRIGHT}
              transparent
              opacity={0}
              depthWrite={false}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* 3. Door Highlight: Pendar Emas-Champagne Terang di Kusen & Ambang Pintu */}
      <group position={targetPortal.position} rotation={[0, targetPortal.rotationY, 0]}>
        <mesh
          position={[0, 0.036, 1.15]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[1.42, 0.82, 1]}
          geometry={geoms.doorThresholdBacking}
          renderOrder={2}
        >
          <meshBasicMaterial
            ref={doorThresholdBackingRef}
            map={textures.contrastHalo}
            color={GOLD_CONTRAST}
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>

        <mesh
          position={[0, 0.04, 1.15]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[1.42, 0.82, 1]}
          geometry={geoms.doorThreshold}
          renderOrder={3}
        >
          <meshBasicMaterial
            ref={doorThresholdMatRef}
            map={textures.disc}
            color={GOLD_BRIGHT}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        <mesh position={[0, 2.04, 0.18]} geometry={geoms.doorVeil} renderOrder={4}>
          <meshBasicMaterial
            ref={doorVeilMatRef}
            map={textures.verticalMist}
            color={GOLD_BRIGHT}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        <mesh position={[-1.7, 2.1, 0.21]} geometry={geoms.doorSideHalo} renderOrder={5}>
          <meshBasicMaterial
            ref={(el) => {
              doorFrameMatRefs.current[0] = el
            }}
            map={textures.stripV}
            color={GOLD_CORE}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[1.7, 2.1, 0.21]} geometry={geoms.doorSideHalo} renderOrder={5}>
          <meshBasicMaterial
            ref={(el) => {
              doorFrameMatRefs.current[1] = el
            }}
            map={textures.stripV}
            color={GOLD_CORE}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 4.18, 0.21]} geometry={geoms.doorTopHalo} renderOrder={5}>
          <meshBasicMaterial
            ref={(el) => {
              doorFrameMatRefs.current[2] = el
            }}
            map={textures.stripH}
            color={GOLD_CORE}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 5.36, 0.21]} geometry={geoms.doorArchHalo} renderOrder={5}>
          <meshBasicMaterial
            ref={(el) => {
              doorFrameMatRefs.current[3] = el
            }}
            map={textures.stripH}
            color={GOLD_CORE}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        <pointLight
          ref={doorLightRef}
          position={[0, 2.9, 1.65]}
          color={GOLD_BRIGHT}
          intensity={0}
          distance={9.0}
          decay={1.6}
        />
      </group>
    </group>
  )
}
