import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { assetCache } from '../cache'
import { ARCHWAY_DIMENSIONS } from '../atrium/archwayLayout'
import { applyWorldBoxUVs } from '../atrium/geometry/uvUtils'
import {
  createArchivoltGeometry,
  createKeystoneGeometry,
  createMoldedFrameGeometry,
} from '../room01/room01Geometry'

function normalizeAndMerge(parts: THREE.BufferGeometry[], uvScale = 1.0): THREE.BufferGeometry {
  const normalized = parts.map((g) => {
    const nonIdx = g.index ? g.toNonIndexed() : g.clone()
    if (!nonIdx.attributes.normal) {
      nonIdx.computeVertexNormals()
    }
    if (nonIdx.attributes.uv) {
      nonIdx.deleteAttribute('uv')
    }
    g.dispose()
    return nonIdx
  })
  const merged = mergeGeometries(normalized, false)
  normalized.forEach((g) => g.dispose())
  merged.computeVertexNormals()
  return applyWorldBoxUVs(merged, uvScale)
}

/**
 * Attic Column / Pilaster Base (plinth + lower torus + scotia + upper torus).
 * Local origin at bottom (y = 0 .. height).
 */
export function createAtticColumnBaseGeometry(
  width = 0.56,
  height = 0.34,
  depth = 0.56,
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []

  const plinthH = height * 0.42
  const lowerTorusH = height * 0.24
  const scotiaH = height * 0.16
  const upperTorusH = height * 0.18

  const plinth = new THREE.BoxGeometry(width, plinthH, depth)
  plinth.translate(0, plinthH / 2, 0)
  parts.push(plinth)

  const lowerTorus = new THREE.BoxGeometry(width * 0.92, lowerTorusH, depth * 0.92)
  lowerTorus.translate(0, plinthH + lowerTorusH / 2, 0)
  parts.push(lowerTorus)

  const scotia = new THREE.BoxGeometry(width * 0.82, scotiaH, depth * 0.82)
  scotia.translate(0, plinthH + lowerTorusH + scotiaH / 2, 0)
  parts.push(scotia)

  const upperTorus = new THREE.BoxGeometry(width * 0.86, upperTorusH, depth * 0.86)
  upperTorus.translate(0, plinthH + lowerTorusH + scotiaH + upperTorusH / 2, 0)
  parts.push(upperTorus)

  return normalizeAndMerge(parts, 1.2)
}

/**
 * Sculpted Corinthian Pilaster/Column Capital:
 * - Necking astragal
 * - Flared calathus bell
 * - Two staggered tiers of sculpted acanthus leaf reliefs
 * - Four classical corner volutes
 * - Stepped molded abacus
 * Local origin at bottom of capital (y = 0 .. height).
 */
export function createSculptedCorinthianCapitalGeometry(
  shaftWidth = 0.58,
  height = 0.54,
  shaftDepth = 0.28,
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const mat = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const pos = new THREE.Vector3()
  const scl = new THREE.Vector3(1, 1, 1)

  const pushTransformed = (
    g: THREE.BufferGeometry,
    px: number,
    py: number,
    pz: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) => {
    q.setFromEuler(new THREE.Euler(rx, ry, rz))
    pos.set(px, py, pz)
    scl.set(sx, sy, sz)
    mat.compose(pos, q, scl)
    const c = g.index ? g.toNonIndexed() : g.clone()
    c.applyMatrix4(mat)
    parts.push(c)
  }

  // 1. Necking astragal
  const astragal = new THREE.BoxGeometry(shaftWidth + 0.06, height * 0.08, shaftDepth + 0.06)
  pushTransformed(astragal, 0, height * 0.04, 0)
  astragal.dispose()

  // 2. Flared calathus core (lower & upper bell)
  const lowerBell = new THREE.BoxGeometry(shaftWidth + 0.04, height * 0.34, shaftDepth + 0.04)
  pushTransformed(lowerBell, 0, height * 0.25, 0)
  lowerBell.dispose()

  const upperBell = new THREE.BoxGeometry(shaftWidth + 0.12, height * 0.32, shaftDepth + 0.10)
  pushTransformed(upperBell, 0, height * 0.56, 0)
  upperBell.dispose()

  // 3. Sculpted Acanthus Leaf Reliefs (two staggered rows on front & back faces)
  const leafGeo = new THREE.SphereGeometry(shaftWidth * 0.11, 6, 5)
  const frontZ = shaftDepth * 0.5 + 0.025
  const cols = [-0.32, 0, 0.32]
  for (const zSign of [-1, 1]) {
    // Lower acanthus tier
    for (const cx of cols) {
      pushTransformed(
        leafGeo,
        cx * shaftWidth,
        height * 0.26,
        zSign * frontZ,
        zSign * -0.22,
        0,
        0,
        0.95,
        1.55,
        0.55,
      )
    }
    // Upper taller acanthus tier
    for (const cx of [-0.18, 0.18]) {
      pushTransformed(
        leafGeo,
        cx * shaftWidth,
        height * 0.48,
        zSign * (frontZ + 0.02),
        zSign * -0.26,
        0,
        0,
        1.05,
        1.85,
        0.6,
      )
    }
  }
  leafGeo.dispose()

  // 4. Classical Corner Volutes (4 spiral scroll bolsters)
  const voluteGeo = new THREE.TorusGeometry(height * 0.105, height * 0.036, 6, 12)
  const vx = (shaftWidth + 0.16) * 0.5
  const vz = (shaftDepth + 0.10) * 0.5
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      pushTransformed(voluteGeo, sx * vx, height * 0.72, sz * vz, 0, Math.PI / 4 * sx * sz, 0)
    }
  }
  voluteGeo.dispose()

  // 5. Stepped Molded Abacus Cap
  const abacusLower = new THREE.BoxGeometry(shaftWidth + 0.18, height * 0.10, shaftDepth + 0.16)
  pushTransformed(abacusLower, 0, height * 0.81, 0)
  abacusLower.dispose()

  const abacusUpper = new THREE.BoxGeometry(shaftWidth + 0.24, height * 0.14, shaftDepth + 0.22)
  pushTransformed(abacusUpper, 0, height * 0.93, 0)
  abacusUpper.dispose()

  return normalizeAndMerge(parts, 1.0)
}

/**
 * Stepped Classical Cornice Molding extruded along X in [-length/2, +length/2].
 * Profile extends forward (+Z) and downward (-Y) from top-back origin (0, 0, 0).
 */
export function createLayeredCorniceGeometry(
  length: number,
  height = 0.28,
  projection = 0.24,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  // Cross-section in (Z, Y) plane, extruded along X
  shape.moveTo(0, 0)
  shape.lineTo(projection, 0)
  shape.lineTo(projection, -height * 0.26) // Cyma recta crown
  shape.lineTo(projection * 0.74, -height * 0.34)
  shape.lineTo(projection * 0.74, -height * 0.58) // Corona projection
  shape.lineTo(projection * 0.42, -height * 0.64)
  shape.lineTo(projection * 0.42, -height * 0.84) // Frieze step
  shape.lineTo(projection * 0.16, -height * 0.88)
  shape.lineTo(projection * 0.16, -height) // Architrave fillet
  shape.lineTo(0, -height)
  shape.closePath()

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: false,
    curveSegments: 1,
  })
  // Rotate so extrusion axis (Z) becomes X, and profile X becomes +Z
  geom.translate(0, 0, -length / 2)
  geom.rotateY(Math.PI / 2)
  geom.computeVertexNormals()
  return applyWorldBoxUVs(geom, 1.5)
}

function useClassicalMaterials() {
  return useMemo(
    () => ({
      stoneTrim: assetCache.getPBRMaterial('shared-classical-stone-trim', 'atrium-travertine-primary', {
        color: '#e5ddd0',
        repeat: [2, 2],
        roughness: 0.72,
        metalness: 0.02,
        normalScale: 0.35,
        ao: true,
        aoMapIntensity: 0.28,
      }),
      stoneRelief: assetCache.getPBRMaterial('shared-classical-stone-relief', 'atrium-travertine-secondary', {
        color: '#d8cfc0',
        repeat: [2, 2],
        roughness: 0.78,
        metalness: 0.02,
        normalScale: 0.45,
        ao: true,
        aoMapIntensity: 0.32,
      }),
      plasterCornice: assetCache.getPBRMaterial('shared-classical-plaster-cornice', 'atrium-plaster', {
        color: '#ece6db',
        repeat: [3, 1],
        roughness: 0.82,
        metalness: 0.01,
        normalScale: 0.22,
      }),
    }),
    [],
  )
}

/**
 * Reusable Neoclassical Archway Surround:
 * - Stepped jamb pilasters with Attic bases and Corinthian capitals
 * - Impost blocks at springing line
 * - Molded archivolt ring with sculpted keystone
 * Sized cleanly around ARCHWAY_DIMENSIONS (3.10m clear width, 3.25m springingY).
 */
export function ClassicalArchwaySurround({
  position = [0, 0, 0],
  rotationY = 0,
}: {
  position?: [number, number, number]
  rotationY?: number
}) {
  const mats = useClassicalMaterials()
  const halfOpen = ARCHWAY_DIMENSIONS.clearWidth / 2 // 1.55m
  const springY = ARCHWAY_DIMENSIONS.springingY // 3.25m
  const archR = ARCHWAY_DIMENSIONS.archRadius // 1.55m
  const jambX = halfOpen + 0.16 // 1.71m

  const geos = useMemo(
    () => ({
      jambBase: assetCache.getGeometry('cls-arch-jamb-base', () =>
        createAtticColumnBaseGeometry(0.38, 0.28, 0.24),
      ),
      jambShaft: assetCache.getGeometry('cls-arch-jamb-shaft', () =>
        new THREE.BoxGeometry(0.28, springY - 0.56, 0.16),
      ),
      jambCap: assetCache.getGeometry('cls-arch-jamb-cap', () =>
        createSculptedCorinthianCapitalGeometry(0.28, 0.28, 0.16),
      ),
      archivolt: assetCache.getGeometry('cls-arch-archivolt', () =>
        createArchivoltGeometry(archR + 0.01, archR + 0.30, 0.15, 28),
      ),
      keystone: assetCache.getGeometry('cls-arch-keystone', () =>
        createKeystoneGeometry(0.22, 0.34, 0.40, 0.22),
      ),
    }),
    [archR, springY],
  )

  return (
    <group name="ClassicalArchwaySurround" position={position} rotation={[0, rotationY, 0]}>
      {[-jambX, jambX].map((jx, idx) => (
        <group key={`arch-jamb-${idx}`} position={[jx, 0, 0.08]}>
          <mesh position={[0, 0, 0]} geometry={geos.jambBase} material={mats.stoneRelief} receiveShadow />
          <mesh
            position={[0, 0.28 + (springY - 0.56) / 2, 0]}
            geometry={geos.jambShaft}
            material={mats.stoneTrim}
            receiveShadow
          />
          <mesh position={[0, springY - 0.28, 0]} geometry={geos.jambCap} material={mats.stoneRelief} />
        </group>
      ))}
      <mesh position={[0, springY, 0.08]} geometry={geos.archivolt} material={mats.stoneTrim} />
      <mesh
        position={[0, springY + archR + 0.15, 0.11]}
        geometry={geos.keystone}
        material={mats.stoneRelief}
      />
    </group>
  )
}

/**
 * Reusable Layered Perimeter Cornice along room walls at ceiling junction.
 */
export function ClassicalPerimeterCornice({
  roomWidth,
  roomLength,
  yTop,
  includeFrontBack = true,
}: {
  roomWidth: number
  roomLength: number
  yTop: number
  includeFrontBack?: boolean
}) {
  const mats = useClassicalMaterials()
  const halfW = roomWidth / 2
  const halfL = roomLength / 2

  const geos = useMemo(
    () => ({
      side: assetCache.getGeometry(`cls-cornice-side-${roomLength}`, () =>
        createLayeredCorniceGeometry(roomLength, 0.26, 0.22),
      ),
      end: assetCache.getGeometry(`cls-cornice-end-${roomWidth}`, () =>
        createLayeredCorniceGeometry(roomWidth, 0.26, 0.22),
      ),
    }),
    [roomWidth, roomLength],
  )

  return (
    <group name="ClassicalPerimeterCornice">
      <mesh
        position={[-halfW, yTop, 0]}
        rotation={[0, Math.PI / 2, 0]}
        geometry={geos.side}
        material={mats.plasterCornice}
      />
      <mesh
        position={[halfW, yTop, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        geometry={geos.side}
        material={mats.plasterCornice}
      />
      {includeFrontBack && (
        <>
          <mesh
            position={[0, yTop, -halfL]}
            rotation={[0, 0, 0]}
            geometry={geos.end}
            material={mats.plasterCornice}
          />
          <mesh
            position={[0, yTop, halfL]}
            rotation={[0, Math.PI, 0]}
            geometry={geos.end}
            material={mats.plasterCornice}
          />
        </>
      )}
    </group>
  )
}

/**
 * Reusable Classical Wall Panel Molding with subtle stone surface variation.
 */
export function ClassicalWallPanelMolding({
  position,
  rotationY = 0,
  width = 2.4,
  height = 3.2,
}: {
  position: [number, number, number]
  rotationY?: number
  width?: number
  height?: number
}) {
  const mats = useClassicalMaterials()
  const key = `${width}x${height}`

  const geos = useMemo(
    () => ({
      frame: assetCache.getGeometry(`cls-panel-frame-${key}`, () =>
        createMoldedFrameGeometry(width, height, 0.11, 0.06),
      ),
      inset: assetCache.getGeometry(`cls-panel-inset-${key}`, () =>
        new THREE.PlaneGeometry(width - 0.02, height - 0.02),
      ),
    }),
    [key, width, height],
  )

  return (
    <group name="ClassicalWallPanelMolding" position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, 0.015]} geometry={geos.inset} material={mats.stoneRelief} />
      <mesh position={[0, 0, 0.03]} geometry={geos.frame} material={mats.stoneTrim} />
    </group>
  )
}

/**
 * Reusable Decorative Ceiling Profile Ribs.
 */
export function ClassicalCeilingRibs({
  roomWidth,
  roomLength,
  yCeiling,
  ribZPositions,
}: {
  roomWidth: number
  roomLength: number
  yCeiling: number
  ribZPositions: number[]
}) {
  const mats = useClassicalMaterials()
  const spanW = roomWidth - 1.2

  const geos = useMemo(
    () => ({
      ribCore: assetCache.getGeometry(`cls-ceil-rib-${spanW}`, () =>
        new THREE.BoxGeometry(spanW, 0.14, 0.34),
      ),
      ribTrim: assetCache.getGeometry(`cls-ceil-rib-trim-${spanW}`, () =>
        new THREE.BoxGeometry(spanW, 0.05, 0.44),
      ),
      longEdge: assetCache.getGeometry(`cls-ceil-long-${roomLength}`, () =>
        new THREE.BoxGeometry(0.28, 0.12, roomLength - 1.2),
      ),
    }),
    [spanW, roomLength],
  )

  return (
    <group name="ClassicalCeilingRibs">
      {ribZPositions.map((rz, idx) => (
        <group key={`ceil-rib-${idx}`} position={[0, yCeiling - 0.07, rz]}>
          <mesh geometry={geos.ribCore} material={mats.plasterCornice} />
          <mesh position={[0, -0.07, 0]} geometry={geos.ribTrim} material={mats.stoneTrim} />
        </group>
      ))}
      <mesh
        position={[-(roomWidth / 2 - 0.55), yCeiling - 0.06, 0]}
        geometry={geos.longEdge}
        material={mats.plasterCornice}
      />
      <mesh
        position={[roomWidth / 2 - 0.55, yCeiling - 0.06, 0]}
        geometry={geos.longEdge}
        material={mats.plasterCornice}
      />
    </group>
  )
}
