import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ARCHWAY_DIMENSIONS } from './atrium/archwayLayout'
import { ROOM04_PALETTE, type Room04Materials } from './room04Materials'
import {
  COLONNADE_X,
  COLONNADE_Z_POSITIONS,
  COLUMN_BASE_HEIGHT,
  COLUMN_CAPITAL_HEIGHT,
  COLUMN_FLUTE_COUNT,
  COLUMN_SHAFT_HEIGHT,
  COLUMN_SHAFT_RADIUS_BOTTOM,
  COLUMN_SHAFT_RADIUS_TOP,
  COLUMN_TOTAL_HEIGHT,
  CORNICE_BAND_HEIGHT,
  CORNICE_PROJECTION,
  DOME_BASE_Y,
  DOME_HEIGHT,
  DOME_RADIUS,
  DOME_RIB_COUNT,
  DRUM_BOTTOM_Y,
  DRUM_HEIGHT,
  ENTABLATURE_BOTTOM_Y,
  ENTABLATURE_DEPTH,
  ENTABLATURE_HEIGHT,
  ENTABLATURE_LENGTH,
  FLOOR_RING_RADII,
  FLOOR_RING_WIDTH,
  FLOOR_RING_Y,
  LIGHT_WELL_TOP_Y,
  MOLDING_BAR_THICKNESS,
  MOLDING_PROJECTION,
  OCULUS_RADIUS,
  OCULUS_Y,
  PILASTER_PROJECTION,
  PILASTER_WIDTH,
  ROOM_HALF_WIDTH,
  ROOM_LENGTH,
  ROOM_WIDTH,
  ROOM_Z_BACK,
  ROOM_Z_FRONT,
} from './room04Dimensions'

interface Room04ArchitectureProps {
  materials: Room04Materials
}

const noopRaycast: THREE.Object3D['raycast'] = () => {}

const BASEBOARD_HEIGHT = 0.18
const BASEBOARD_DEPTH = 0.03

function getPatinaRatio(): [number, number, number] {
  const base = new THREE.Color(ROOM04_PALETTE.goldBase)
  const patina = new THREE.Color(ROOM04_PALETTE.goldPatina)
  return [
    base.r > 0 ? patina.r / base.r : 1,
    base.g > 0 ? patina.g / base.g : 1,
    base.b > 0 ? patina.b / base.b : 1,
  ]
}

function setVertexPatinaColors(
  geom: THREE.BufferGeometry,
  ratio: [number, number, number],
  factorFn: (x: number, y: number, z: number) => number,
): void {
  const pos = geom.attributes.position
  const colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const f = THREE.MathUtils.clamp(factorFn(pos.getX(i), pos.getY(i), pos.getZ(i)), 0, 1)
    colors[i * 3] = 1 - f * (1 - ratio[0])
    colors[i * 3 + 1] = 1 - f * (1 - ratio[1])
    colors[i * 3 + 2] = 1 - f * (1 - ratio[2])
  }
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3))
}

function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map((g) => {
    const nonIdx = g.index ? g.toNonIndexed() : g.clone()
    if (!nonIdx.attributes.normal) {
      nonIdx.computeVertexNormals()
    }
    if (!nonIdx.attributes.uv) {
      const count = nonIdx.attributes.position.count
      nonIdx.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2))
    }
    g.dispose()
    return nonIdx
  })
  const merged = mergeGeometries(normalized, false)
  normalized.forEach((g) => g.dispose())
  return merged
}

function boxPart(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  ry = 0,
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d)
  if (ry !== 0) g.rotateY(ry)
  g.translate(x, y, z)
  return g
}

function createCorinthianColumnGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const ratio = getPatinaRatio()

  // 1. Base (y = 0 .. 0.35)
  const plinth = boxPart(0.76, 0.14, 0.76, 0, 0.07, 0)
  setVertexPatinaColors(plinth, ratio, (_x, y) => (y > 0.12 ? 0.55 : 0.2))
  parts.push(plinth)

  const torusLow = new THREE.CylinderGeometry(0.34, 0.36, 0.11, 24)
  torusLow.translate(0, 0.195, 0)
  setVertexPatinaColors(torusLow, ratio, (_x, y) => (y < 0.16 || y > 0.23 ? 0.7 : 0.15))
  parts.push(torusLow)

  const torusHigh = new THREE.CylinderGeometry(0.305, 0.33, 0.1, 24)
  torusHigh.translate(0, 0.3, 0)
  setVertexPatinaColors(torusHigh, ratio, (_x, y) => (y < 0.27 || y > 0.33 ? 0.7 : 0.15))
  parts.push(torusHigh)

  // 2. Shaft beralur 16-flute dengan taper halus (y = 0.35 .. 4.65)
  const shaft = new THREE.CylinderGeometry(
    COLUMN_SHAFT_RADIUS_TOP,
    COLUMN_SHAFT_RADIUS_BOTTOM,
    COLUMN_SHAFT_HEIGHT,
    48,
    12,
    false,
  )
  const pos = shaft.attributes.position
  const shaftColors = new Float32Array(pos.count * 3)
  const halfShaft = COLUMN_SHAFT_HEIGHT / 2
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const r = Math.hypot(x, z)
    let patinaFactor = 0
    if (r >= 1e-4) {
      const t = (y + halfShaft) / COLUMN_SHAFT_HEIGHT
      const endFade = Math.min(1, t / 0.06, (1 - t) / 0.06)
      const theta = Math.atan2(z, x)
      const flute = Math.max(0, Math.cos(COLUMN_FLUTE_COUNT * theta))
      patinaFactor = flute * endFade
      const newR = r - 0.016 * patinaFactor
      const scale = newR / r
      pos.setX(i, x * scale)
      pos.setZ(i, z * scale)
    }
    shaftColors[i * 3] = 1 - patinaFactor * (1 - ratio[0])
    shaftColors[i * 3 + 1] = 1 - patinaFactor * (1 - ratio[1])
    shaftColors[i * 3 + 2] = 1 - patinaFactor * (1 - ratio[2])
  }
  shaft.setAttribute('color', new THREE.BufferAttribute(shaftColors, 3))
  shaft.computeVertexNormals()
  shaft.translate(0, COLUMN_BASE_HEIGHT + COLUMN_SHAFT_HEIGHT / 2, 0)
  parts.push(shaft)

  // 3. Capital Korintus sederhana (y = 4.65 .. 5.40)
  const capStartY = COLUMN_BASE_HEIGHT + COLUMN_SHAFT_HEIGHT
  const bellH = COLUMN_CAPITAL_HEIGHT - 0.12
  const bellPoints = [
    new THREE.Vector2(COLUMN_SHAFT_RADIUS_TOP, 0),
    new THREE.Vector2(0.28, bellH * 0.35),
    new THREE.Vector2(0.33, bellH * 0.72),
    new THREE.Vector2(0.39, bellH),
  ]
  const bell = new THREE.LatheGeometry(bellPoints, 18)
  bell.translate(0, capStartY, 0)
  setVertexPatinaColors(bell, ratio, () => 0.85)
  parts.push(bell)

  // 2 ring daun akantus low-poly
  const ringConfigs = [
    { count: 8, y: capStartY + 0.16, radius: 0.31, h: 0.24, tilt: 0.24, offset: 0 },
    { count: 8, y: capStartY + 0.38, radius: 0.35, h: 0.26, tilt: 0.3, offset: Math.PI / 8 },
  ]
  for (const rc of ringConfigs) {
    for (let i = 0; i < rc.count; i++) {
      const angle = (i * Math.PI * 2) / rc.count + rc.offset
      const leaf = new THREE.BoxGeometry(0.11, rc.h, 0.045)
      setVertexPatinaColors(leaf, ratio, (_x, y, z) => {
        const inner = z < 0 ? 0.65 : 0.2
        const base = y < 0 ? 0.55 : 0.15
        return Math.max(inner, base)
      })
      leaf.rotateX(rc.tilt)
      leaf.translate(0, 0, rc.radius)
      leaf.rotateY(angle)
      leaf.translate(0, rc.y, 0)
      parts.push(leaf)
    }
  }

  // Abacus di puncak capital
  const abacus = boxPart(0.8, 0.12, 0.8, 0, COLUMN_TOTAL_HEIGHT - 0.06, 0)
  setVertexPatinaColors(abacus, ratio, (_x, y) => (y < COLUMN_TOTAL_HEIGHT - 0.06 ? 0.4 : 0.0))
  parts.push(abacus)

  return mergeParts(parts)
}

function createEntablaturePlasterGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const centerY = ENTABLATURE_BOTTOM_Y + ENTABLATURE_HEIGHT / 2

  // 2 balok entablatur di atas deretan kolom kiri & kanan
  for (const side of [-1, 1]) {
    parts.push(
      boxPart(
        ENTABLATURE_DEPTH,
        ENTABLATURE_HEIGHT,
        ENTABLATURE_LENGTH,
        side * COLONNADE_X,
        centerY,
        0,
      ),
    )
  }

  // Pita cornice mengelilingi 4 dinding pada ketinggian yang sama
  const corniceY = ENTABLATURE_BOTTOM_Y + ENTABLATURE_HEIGHT - CORNICE_BAND_HEIGHT / 2
  for (const side of [-1, 1]) {
    parts.push(
      boxPart(
        CORNICE_PROJECTION,
        CORNICE_BAND_HEIGHT,
        ROOM_LENGTH,
        side * (ROOM_HALF_WIDTH - CORNICE_PROJECTION / 2),
        corniceY,
        0,
      ),
    )
  }
  for (const endZ of [ROOM_Z_BACK + CORNICE_PROJECTION / 2, ROOM_Z_FRONT - CORNICE_PROJECTION / 2]) {
    parts.push(
      boxPart(ROOM_WIDTH, CORNICE_BAND_HEIGHT, CORNICE_PROJECTION, 0, corniceY, endZ),
    )
  }

  return mergeParts(parts)
}

function createEntablatureGoldGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const trimY = ENTABLATURE_BOTTOM_Y + 0.08
  const trimH = 0.04
  const trimPad = 0.02

  for (const side of [-1, 1]) {
    parts.push(
      boxPart(
        ENTABLATURE_DEPTH + trimPad,
        trimH,
        ENTABLATURE_LENGTH + trimPad,
        side * COLONNADE_X,
        trimY,
        0,
      ),
    )
  }

  const wallTrimY = ENTABLATURE_BOTTOM_Y + ENTABLATURE_HEIGHT - CORNICE_BAND_HEIGHT - 0.02
  for (const side of [-1, 1]) {
    parts.push(
      boxPart(
        0.04,
        0.035,
        ROOM_LENGTH - 0.1,
        side * (ROOM_HALF_WIDTH - CORNICE_PROJECTION + 0.01),
        wallTrimY,
        0,
      ),
    )
  }
  for (const endZ of [ROOM_Z_BACK + CORNICE_PROJECTION - 0.01, ROOM_Z_FRONT - CORNICE_PROJECTION + 0.01]) {
    parts.push(boxPart(ROOM_WIDTH - 0.1, 0.035, 0.04, 0, wallTrimY, endZ))
  }

  return mergeParts(parts)
}

function addRectMoldingFrame(
  parts: THREE.BufferGeometry[],
  axis: 'x' | 'z',
  wallCoord: number,
  centerU: number,
  centerY: number,
  spanU: number,
  spanY: number,
) {
  const t = MOLDING_BAR_THICKNESS
  const d = MOLDING_PROJECTION
  const halfU = spanU / 2
  const halfY = spanY / 2

  if (axis === 'x') {
    // Dinding kiri/kanan: U = Z
    parts.push(boxPart(d, t, spanU, wallCoord, centerY + halfY, centerU))
    parts.push(boxPart(d, t, spanU, wallCoord, centerY - halfY, centerU))
    parts.push(boxPart(d, spanY, t, wallCoord, centerY, centerU - halfU))
    parts.push(boxPart(d, spanY, t, wallCoord, centerY, centerU + halfU))
  } else {
    // Dinding depan/belakang: U = X
    parts.push(boxPart(spanU, t, d, centerU, centerY + halfY, wallCoord))
    parts.push(boxPart(spanU, t, d, centerU, centerY - halfY, wallCoord))
    parts.push(boxPart(t, spanY, d, centerU - halfU, centerY, wallCoord))
    parts.push(boxPart(t, spanY, d, centerU + halfU, centerY, wallCoord))
  }
}

function createDrumMoldingsGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const centerY = DRUM_BOTTOM_Y + DRUM_HEIGHT / 2
  const panelH = Math.max(1.2, DRUM_HEIGHT - 0.7)

  // Panel molding di antara pilaster pada dinding kiri & kanan
  const bayCentersZ = [-8.0, 0.0, 8.0]
  const baySpanZ = 6.2
  for (const side of [-1, 1]) {
    const wallX = side * (ROOM_HALF_WIDTH - MOLDING_PROJECTION / 2)
    for (const cz of bayCentersZ) {
      addRectMoldingFrame(parts, 'x', wallX, cz, centerY, baySpanZ, panelH)
    }
  }

  // Satu panel besar di dinding depan & belakang
  const endSpanX = ROOM_WIDTH - 4.0
  addRectMoldingFrame(
    parts,
    'z',
    ROOM_Z_BACK + MOLDING_PROJECTION / 2,
    0,
    centerY,
    endSpanX,
    panelH,
  )
  addRectMoldingFrame(
    parts,
    'z',
    ROOM_Z_FRONT - MOLDING_PROJECTION / 2,
    0,
    centerY,
    endSpanX,
    panelH,
  )

  return mergeParts(parts)
}

function createPerforatedCeilingGeometry(): THREE.BufferGeometry {
  const hw = ROOM_WIDTH / 2
  const hl = ROOM_LENGTH / 2
  const shape = new THREE.Shape()
  shape.moveTo(-hw, -hl)
  shape.lineTo(hw, -hl)
  shape.lineTo(hw, hl)
  shape.lineTo(-hw, hl)
  shape.closePath()

  const hole = new THREE.Path()
  hole.absarc(0, 0, DOME_RADIUS, 0, Math.PI * 2, true)
  shape.holes.push(hole)

  const geom = new THREE.ShapeGeometry(shape, 48)
  geom.rotateX(Math.PI / 2)
  geom.translate(0, DOME_BASE_Y, 0)
  return geom
}

function createShallowDomeGeometry(): THREE.BufferGeometry {
  // Urutan titik dari atas (oculus) ke bawah (pangkal) agar normal menghadap ke dalam kubah
  const steps = 12
  const points: THREE.Vector2[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const angle = (1 - t) * (Math.PI / 2)
    const r = OCULUS_RADIUS + (DOME_RADIUS - OCULUS_RADIUS) * (1 - Math.sin(angle))
    const y = DOME_BASE_Y + DOME_HEIGHT * Math.sin(angle)
    points.push(new THREE.Vector2(r, y))
  }
  const geom = new THREE.LatheGeometry(points, 48)
  geom.computeVertexNormals()
  return geom
}

function createDomeRibTemplateGeometry(): THREE.BufferGeometry {
  const steps = 12
  const segments: THREE.BufferGeometry[] = []
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps
    const t1 = (i + 1) / steps
    const a0 = (1 - t0) * (Math.PI / 2)
    const a1 = (1 - t1) * (Math.PI / 2)
    const r0 = OCULUS_RADIUS + (DOME_RADIUS - OCULUS_RADIUS) * (1 - Math.sin(a0)) - 0.03
    const y0 = DOME_BASE_Y + DOME_HEIGHT * Math.sin(a0) - 0.02
    const r1 = OCULUS_RADIUS + (DOME_RADIUS - OCULUS_RADIUS) * (1 - Math.sin(a1)) - 0.03
    const y1 = DOME_BASE_Y + DOME_HEIGHT * Math.sin(a1) - 0.02

    const dz = r1 - r0
    const dy = y1 - y0
    const len = Math.hypot(dz, dy) + 0.02
    const pitch = Math.atan2(dy, dz)
    const seg = new THREE.BoxGeometry(0.08, 0.06, len)
    seg.rotateX(-pitch)
    seg.translate(0, (y0 + y1) / 2, (r0 + r1) / 2)
    segments.push(seg)
  }
  return mergeParts(segments)
}

function createFloorRingsGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const halfW = FLOOR_RING_WIDTH / 2
  for (const r of FLOOR_RING_RADII) {
    const ring = new THREE.RingGeometry(r - halfW, r + halfW, 72)
    ring.rotateX(-Math.PI / 2)
    ring.translate(0, FLOOR_RING_Y, 0)
    parts.push(ring)
  }
  return mergeParts(parts)
}

function createBaseboardGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const y = BASEBOARD_HEIGHT / 2
  const d = BASEBOARD_DEPTH

  // Dinding kiri & kanan
  parts.push(boxPart(d, BASEBOARD_HEIGHT, ROOM_LENGTH, -ROOM_HALF_WIDTH + d / 2, y, 0))
  parts.push(boxPart(d, BASEBOARD_HEIGHT, ROOM_LENGTH, ROOM_HALF_WIDTH - d / 2, y, 0))

  // Dinding belakang
  parts.push(boxPart(ROOM_WIDTH, BASEBOARD_HEIGHT, d, 0, y, ROOM_Z_BACK + d / 2))

  // Dinding depan: dipotong tepat di bukaan archway agar tidak menutupi PortalDoor
  const gapHalf = ARCHWAY_DIMENSIONS.halfClearWidth
  const segW = ROOM_HALF_WIDTH - gapHalf
  const segCenter = gapHalf + segW / 2
  parts.push(boxPart(segW, BASEBOARD_HEIGHT, d, -segCenter, y, ROOM_Z_FRONT - d / 2))
  parts.push(boxPart(segW, BASEBOARD_HEIGHT, d, segCenter, y, ROOM_Z_FRONT - d / 2))

  return mergeParts(parts)
}

export function Room04Architecture({ materials }: Room04ArchitectureProps) {
  const columnsRef = useRef<THREE.InstancedMesh>(null)
  const pilastersRef = useRef<THREE.InstancedMesh>(null)
  const ribsRef = useRef<THREE.InstancedMesh>(null)

  const geos = useMemo(() => {
    const column = createCorinthianColumnGeometry()
    const entablaturePlaster = createEntablaturePlasterGeometry()
    const entablatureGold = createEntablatureGoldGeometry()
    const pilaster = new THREE.BoxGeometry(PILASTER_PROJECTION, DRUM_HEIGHT, PILASTER_WIDTH)
    const drumMolding = createDrumMoldingsGeometry()
    const ceiling = createPerforatedCeilingGeometry()
    const dome = createShallowDomeGeometry()
    const domeRib = createDomeRibTemplateGeometry()

    const domeBaseRing = new THREE.TorusGeometry(DOME_RADIUS, 0.06, 10, 72)
    domeBaseRing.rotateX(Math.PI / 2)
    domeBaseRing.translate(0, DOME_BASE_Y, 0)

    const oculusRing = new THREE.TorusGeometry(OCULUS_RADIUS, 0.065, 12, 56)
    oculusRing.rotateX(Math.PI / 2)
    oculusRing.translate(0, OCULUS_Y, 0)

    // Urutan titik dari atas ke bawah agar normal menghadap ke dalam light well
    const lightWellWall = new THREE.LatheGeometry(
      [
        new THREE.Vector2(OCULUS_RADIUS, LIGHT_WELL_TOP_Y),
        new THREE.Vector2(OCULUS_RADIUS, OCULUS_Y),
      ],
      40,
    )
    lightWellWall.computeVertexNormals()

    const lightWellCap = new THREE.CircleGeometry(OCULUS_RADIUS, 40)
    lightWellCap.rotateX(Math.PI / 2)
    lightWellCap.translate(0, LIGHT_WELL_TOP_Y, 0)

    const floorRings = createFloorRingsGeometry()
    const baseboard = createBaseboardGeometry()

    return {
      column,
      entablaturePlaster,
      entablatureGold,
      pilaster,
      drumMolding,
      ceiling,
      dome,
      domeRib,
      domeBaseRing,
      oculusRing,
      lightWellWall,
      lightWellCap,
      floorRings,
      baseboard,
    }
  }, [])

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose())
    }
  }, [geos])

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()

    if (columnsRef.current) {
      let idx = 0
      for (const side of [-1, 1]) {
        for (const z of COLONNADE_Z_POSITIONS) {
          dummy.position.set(side * COLONNADE_X, 0, z)
          dummy.rotation.set(0, 0, 0)
          dummy.scale.set(1, 1, 1)
          dummy.updateMatrix()
          columnsRef.current.setMatrixAt(idx++, dummy.matrix)
        }
      }
      columnsRef.current.instanceMatrix.needsUpdate = true
    }

    if (pilastersRef.current) {
      let idx = 0
      const pilasterY = DRUM_BOTTOM_Y + DRUM_HEIGHT / 2
      for (const side of [-1, 1]) {
        for (const z of COLONNADE_Z_POSITIONS) {
          dummy.position.set(side * (ROOM_HALF_WIDTH - PILASTER_PROJECTION / 2), pilasterY, z)
          dummy.rotation.set(0, 0, 0)
          dummy.scale.set(1, 1, 1)
          dummy.updateMatrix()
          pilastersRef.current.setMatrixAt(idx++, dummy.matrix)
        }
      }
      pilastersRef.current.instanceMatrix.needsUpdate = true
    }

    if (ribsRef.current) {
      for (let i = 0; i < DOME_RIB_COUNT; i++) {
        dummy.position.set(0, 0, 0)
        dummy.rotation.set(0, (i * Math.PI * 2) / DOME_RIB_COUNT, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        ribsRef.current.setMatrixAt(i, dummy.matrix)
      }
      ribsRef.current.instanceMatrix.needsUpdate = true
    }
  }, [])

  return (
    <group name="r4-classical-architecture">
      {/* 1. Colonnade 8 Kolom Korintus Emas (Patina Vertex Color) */}
      <instancedMesh
        ref={columnsRef}
        name="r4-column"
        args={[geos.column, materials.goldPatina, COLONNADE_Z_POSITIONS.length * 2]}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />

      {/* 2. Entablatur & Cornice Keliling */}
      <mesh
        name="r4-entablature"
        geometry={geos.entablaturePlaster}
        material={materials.wall}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />
      <mesh
        name="r4-entablature-gold"
        geometry={geos.entablatureGold}
        material={materials.goldPlain}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />

      {/* 3. Drum Berpilaster & Panel Molding */}
      <instancedMesh
        ref={pilastersRef}
        name="r4-pilaster"
        args={[geos.pilaster, materials.pilaster, COLONNADE_Z_POSITIONS.length * 2]}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />
      <mesh
        name="r4-drum-molding"
        geometry={geos.drumMolding}
        material={materials.pilaster}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />

      {/* 4. Plafon Berlubang (y = 9.6) */}
      <mesh
        name="r4-ceiling"
        geometry={geos.ceiling}
        material={materials.ceilingDark}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />

      {/* 5. Kubah Dangkal, 12 Rusuk Emas, Cincin Sambungan, Oculus & Light Well */}
      <mesh
        name="r4-dome"
        geometry={geos.dome}
        material={materials.ceilingDark}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />
      <instancedMesh
        ref={ribsRef}
        name="r4-dome-ribs"
        args={[geos.domeRib, materials.goldPlain, DOME_RIB_COUNT]}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />
      <mesh
        name="r4-dome-base-ring"
        geometry={geos.domeBaseRing}
        material={materials.goldPlain}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />
      <mesh
        name="r4-oculus-ring"
        geometry={geos.oculusRing}
        material={materials.goldPlain}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />
      <mesh
        name="r4-light-well-wall"
        geometry={geos.lightWellWall}
        material={materials.ceilingDark}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />
      <mesh
        name="r4-light-well-cap"
        geometry={geos.lightWellCap}
        material={materials.ceilingDark}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />

      {/* 6. Cincin Lantai Emas (r = 3.2 & r = 7.4) */}
      <mesh
        name="r4-floor-ring"
        geometry={geos.floorRings}
        material={materials.goldFloorInlay}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />

      {/* 7. List Dasar Dinding */}
      <mesh
        name="r4-baseboard"
        geometry={geos.baseboard}
        material={materials.baseboard}
        raycast={noopRaycast}
        matrixAutoUpdate={false}
      />
    </group>
  )
}
