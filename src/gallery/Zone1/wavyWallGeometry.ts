import * as THREE from 'three'
import { ROOM02_FOOTPRINTS } from './room02Layout'

export interface WavyWallBaySpec {
  id: string
  z: number
  tier: 'primary' | 'supporting' | 'supplementary'
}

export interface WavyWallOptions {
  side: -1 | 1
  length?: number
  height?: number
  outerWallX?: number
  bayWallX?: number
  bays: readonly WavyWallBaySpec[]
}

function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * t * (t * (t * 6 - 15) + 10)
}

/**
 * Computes the local flat bay blend mask [0..1] at coordinate z.
 * Returns 1 inside the flat bay core (half-width 1.60m) and smoothly
 * transitions to 0 over a 1.15m sculpted transition apron.
 */
export function getLocalFlatBayMask(z: number, bays: readonly WavyWallBaySpec[]): number {
  let maxMask = 0
  const coreHalfW = 1.6
  const transW = 1.15
  for (const bay of bays) {
    const dist = Math.abs(z - bay.z)
    if (dist <= coreHalfW) {
      return 1
    }
    if (dist < coreHalfW + transW) {
      const m = 1 - smootherstep(coreHalfW, coreHalfW + transW, dist)
      if (m > maxMask) maxMask = m
    }
  }
  return maxMask
}

/**
 * Computes the inward surface X coordinate (from outerWallX toward room center)
 * for either the calmer Left Wavy Wall (-1) or more expressive Right Wavy Wall (+1).
 */
export function sampleWavyWallSurfaceX(
  z: number,
  y: number,
  options: WavyWallOptions,
): number {
  const length = options.length ?? 24.0
  const halfLen = length / 2
  const outerX = options.outerWallX ?? 11.0
  const bayX = options.bayWallX ?? 10.65
  const bayDepth = outerX - bayX // 0.35m

  // Sculpted end taper over 1.7m at both ends (z = ±12.0 -> ±10.3)
  const distFromEnd = Math.max(0, halfLen - Math.abs(z))
  const taper = smootherstep(0, 1.7, distFromEnd)

  // Asymmetric wave profile: Left (calm chronological) vs Right (dynamic highlights)
  const rawWaveDepth =
    options.side === -1
      ? 0.54 + 0.18 * Math.sin(z * 0.40 + 0.35) + 0.07 * Math.cos(z * 0.80)
      : 0.60 + 0.26 * Math.sin(z * 0.54 - 0.55) + 0.13 * Math.sin(z * 1.02 + 0.85)

  const bayMask = getLocalFlatBayMask(z, options.bays)
  const blendedDepth = THREE.MathUtils.lerp(rawWaveDepth, bayDepth, bayMask) * taper

  // Clean horizontal termination: recessed plinth below y=0.38, shadow reveal at 0.38..0.48
  let verticalFactor = 1.0
  let grooveDepth = 0.0
  if (y < 0.38) {
    verticalFactor = 0.52 // Recessed lower plinth
  } else if (y < 0.48) {
    verticalFactor = 0.52 + 0.48 * smootherstep(0.38, 0.48, y)
  } else if (y <= 6.32) {
    // Subtle vertical grooves with controlled variable rhythm; attenuated before flat bays & ends
    const grooveAtten = (1 - bayMask) * taper
    if (options.side === -1) {
      const phase = z * 19.5 + Math.sin(z * 0.65) * 1.4
      grooveDepth = 0.020 * (0.5 - 0.5 * Math.cos(phase)) * grooveAtten
    } else {
      const phase = z * 22.0 + Math.sin(z * 0.85) * 1.9
      grooveDepth = 0.028 * (0.5 - 0.5 * Math.cos(phase)) * grooveAtten
    }
  } else if (y > 6.32 && y < 6.40) {
    // Clean upper horizontal shadow reveal
    verticalFactor = 0.94
  }

  const finalDepth = Math.max(0.02, blendedDepth * verticalFactor - grooveDepth)
  return options.side === -1 ? -(outerX - finalDepth) : outerX - finalDepth
}

/**
 * Generates an efficient, watertight procedural BufferGeometry for one Asymmetric Wavy Wall.
 * Uses 200 longitudinal segments and 6 vertical bands for crisp horizontal termination
 * and smooth sculpted transitions with minimal triangle count (~2,400 tris per wall).
 */
export function createAsymmetricWavyWallGeometry(options: WavyWallOptions): THREE.BufferGeometry {
  const length = options.length ?? 24.0
  const height = options.height ?? 6.8
  const halfLen = length / 2
  const zSegs = 200
  const yLevels = [0.0, 0.37, 0.48, 6.32, 6.40, height]
  const yRows = yLevels.length

  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let iy = 0; iy < yRows; iy++) {
    const y = yLevels[iy]
    const v = y / height
    for (let iz = 0; iz <= zSegs; iz++) {
      const u = iz / zSegs
      const z = -halfLen + u * length
      const x = sampleWavyWallSurfaceX(z, y, options)
      positions.push(x, y, z)
      uvs.push(u * 6.0, v * 2.0)
    }
  }

  const stride = zSegs + 1
  for (let iy = 0; iy < yRows - 1; iy++) {
    for (let iz = 0; iz < zSegs; iz++) {
      const a = iy * stride + iz
      const b = a + 1
      const c = (iy + 1) * stride + iz
      const d = c + 1

      if (options.side === -1) {
        // Left wall faces +X: (+Y) x (+Z) = +X -> (a, d, b) & (a, c, d)
        indices.push(a, d, b)
        indices.push(a, c, d)
      } else {
        // Right wall faces -X: (+Z) x (+Y) = -X -> (a, b, d) & (a, d, c)
        indices.push(a, b, d)
        indices.push(a, d, c)
      }
    }
  }

  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  return geom
}

export function getRoom02WavyWallBays(side: -1 | 1): WavyWallBaySpec[] {
  return ROOM02_FOOTPRINTS.localFlatBays
    .filter((b) => b.side === side)
    .map((b) => ({ id: b.id, z: b.z, tier: b.tier }))
}
