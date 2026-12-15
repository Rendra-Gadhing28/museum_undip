import assert from 'node:assert/strict'
import {
  GridWayfindingEngine,
  WAYFINDING_CONFIG,
  type ExplicitLane,
  type Point2D,
} from '../src/gallery/Zone1/wayfinding/gridWayfinding.ts'

function pathLength(pts: Point2D[]): number {
  let len = 0
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)
  }
  return len
}

// Setup ruang uji simetris 20m x 20m (-10..10), pintu lebar 4m di z = -8.5 (x = -2..+2)
const bounds = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 }
const doorCenter = { x: 0, z: -8.5 }
const doorHalfWidth = 2.0 // pintu dari x = -2.0 sampai x = +2.0

const engine = new GridWayfindingEngine(bounds, [], [])
engine.registerDoor({
  id: 'main-door',
  center: doorCenter,
  spanAxis: { x: 1, z: 0 },
  halfWidth: doorHalfWidth,
})

// 1. KRITERIA: Agen sejajar sisi kiri pintu tidak berjalan memutar ke sisi kanan
{
  const leftAlignedStart = { x: -1.75, z: 6.0 }
  const { path } = engine.findPathToDoor(leftAlignedStart, 'main-door', true)
  const end = path[path.length - 1]
  // Semua titik jalur harus tetap di sisi kiri (x <= 0.1), tidak memutar ke kanan
  for (const pt of path) {
    assert.ok(pt.x <= 0.1, `Titik jalur memutar ke kanan: x=${pt.x}`)
  }
  assert.ok(end.x < 0, `Agen kiri seharusnya masuk sisi kiri pintu, actual x=${end.x}`)
  console.log('[PASS] Kriteria 1: Agen sejajar sisi kiri pintu langsung menuju sisi kiri (tidak memutar ke kanan).')
}

// 2. KRITERIA: Dua agen di posisi simetris menghasilkan jalur simetris dan sama panjang
{
  const leftStart = { x: -6.25, z: 5.25 }
  const rightStart = { x: 6.25, z: 5.25 }
  const resL = engine.findPathToDoor(leftStart, 'main-door', true)
  const resR = engine.findPathToDoor(rightStart, 'main-door', true)

  const lenL = pathLength(resL.path)
  const lenR = pathLength(resR.path)
  assert.ok(
    Math.abs(lenL - lenR) < 1e-6,
    `Panjang jalur simetris berbeda: lenL=${lenL}, lenR=${lenR}`,
  )
  assert.equal(resL.path.length, resR.path.length, 'Jumlah waypoint simetris harus sama')
  for (let i = 0; i < resL.path.length; i++) {
    assert.ok(
      Math.abs(resL.path[i].x + resR.path[i].x) < 1e-6 &&
        Math.abs(resL.path[i].z - resR.path[i].z) < 1e-6,
      `Waypoint ke-${i} tidak simetris: L=(${resL.path[i].x},${resL.path[i].z}) vs R=(${resR.path[i].x},${resR.path[i].z})`,
    )
  }
  console.log(`[PASS] Kriteria 2: Jalur simetris identik panjangnya (${lenL.toFixed(4)}m).`)
}

// 3. KRITERIA: Menjalankan simulasi 10 kali menghasilkan jalur identik (deterministik)
{
  const obsEngine = new GridWayfindingEngine(
    bounds,
    [{ minX: -1.5, maxX: 1.5, minZ: -2.0, maxZ: 1.0 }],
    [{ x: 4.0, z: -3.0, r: 1.0 }],
  )
  obsEngine.registerDoor({
    id: 'main-door',
    center: doorCenter,
    spanAxis: { x: 1, z: 0 },
    halfWidth: doorHalfWidth,
  })

  const baseline = JSON.stringify(obsEngine.findPathToDoor({ x: 0.25, z: 6.25 }, 'main-door', true))
  for (let run = 0; run < 10; run++) {
    const current = JSON.stringify(obsEngine.findPathToDoor({ x: 0.25, z: 6.25 }, 'main-door', true))
    assert.equal(current, baseline, `Run ke-${run + 1} menghasilkan jalur berbeda!`)
  }
  console.log('[PASS] Kriteria 3: 10 kali simulasi menghasilkan jalur 100% identik (deterministik).')
}

// 4. KRITERIA: Panjang jalur tidak lebih dari 5% di atas jarak terpendek teoritis
{
  const testPoints: Point2D[] = [
    { x: -1.75, z: 6.25 },
    { x: 0.25, z: 7.25 },
    { x: -6.75, z: 4.25 },
    { x: 7.25, z: 1.75 },
  ]
  for (const start of testPoints) {
    const { path } = engine.findPathToDoor(start, 'main-door', true)
    const actualLen = pathLength(path)
    // Jarak terpendek teoritis dari titik ke segmen pintu [-2..+2, z=-8.5]
    const clampedX = Math.max(-doorHalfWidth, Math.min(doorHalfWidth, start.x))
    const theoreticalMin = Math.hypot(start.x - clampedX, start.z - doorCenter.z)
    const ratio = actualLen / theoreticalMin
    assert.ok(
      ratio <= 1.05,
      `Overhead jalur > 5%: start=(${start.x},${start.z}), actual=${actualLen.toFixed(3)}, theoretical=${theoreticalMin.toFixed(3)}, ratio=${ratio.toFixed(4)}`,
    )
  }
  console.log('[PASS] Kriteria 4: Panjang jalur semua titik uji <= 5% di atas jarak terpendek teoritis.')
}

// 5. UJI KASUS KHUSUS: Pintu terblokir sebagian, hysteresis 15%, kepadatan lokal, & A* fallback
{
  // 5a. Pintu terblokir sebagian (sisi kiri pintu diblokir -> goal otomatis hanya sisi kanan)
  const partialEngine = new GridWayfindingEngine(bounds, [], [])
  partialEngine.registerDoor({
    id: 'main-door',
    center: doorCenter,
    spanAxis: { x: 1, z: 0 },
    halfWidth: doorHalfWidth,
  })
  partialEngine.addDynamicRectObstacle({ minX: -2.5, maxX: 0.2, minZ: -9.2, maxZ: -7.8 })
  const field = partialEngine.getDistanceField('main-door')
  for (const gIdx of field.activeGoalIndices) {
    const c = partialEngine.fromIndex(gIdx)
    const w = partialEngine.gridToWorld(c.col, c.row)
    assert.ok(w.x > 0.2, `Sel pintu yang terblokir masih masuk goal: x=${w.x}`)
  }
  const { path } = partialEngine.findPathToDoor({ x: -1.75, z: 5.25 }, 'main-door', true)
  assert.ok(path[path.length - 1].x > 0.2, 'Agen harus diarahkan ke bagian pintu yang tidak terblokir')

  // 5b. Hysteresis 15% pada pemilihan lajur eksplisit
  const lanes: ExplicitLane[] = [
    { id: 'lane-A', entryPoint: { x: -2, z: 0 }, entryToDoorDistance: 10, occupancyRate: 0.5 },
    { id: 'lane-B', entryPoint: { x: 2, z: 0 }, entryToDoorDistance: 9.5, occupancyRate: 0.5 },
  ]
  // Dari (0, 2): lane-A score = 10 + 0.5*2.828 + 2.0*0.5 = 12.414; lane-B score = 11.914 (hanya ~4% lebih rendah < 15%)
  const stayRes = partialEngine.selectLaneWithHysteresis({ x: 0, z: 2 }, 'lane-A', lanes)
  assert.equal(stayRes.chosenLane?.id, 'lane-A', 'Hysteresis harus menahan agen di lane-A jika selisih < 15%')
  assert.equal(stayRes.switched, false)

  // Jika lane-B jauh lebih kosong (occupancy 0.0 -> score = 9.5 + 1.414 = 10.914, tapi butuh <= 12.414*0.85 = 10.55)
  lanes[1].occupancyRate = 0.0
  lanes[1].entryToDoorDistance = 8.0 // score = 9.414 <= 10.55 -> pindah!
  const switchRes = partialEngine.selectLaneWithHysteresis({ x: 0, z: 2 }, 'lane-A', lanes)
  assert.equal(switchRes.chosenLane?.id, 'lane-B', 'Agen harus pindah ke lane-B saat skor lebih rendah >= 15%')
  assert.equal(switchRes.switched, true)

  // 5c. Kepadatan lokal mengubah skor tanpa random
  partialEngine.updateAgentDensity([{ x: 1.25, z: 0.25 }, { x: 1.25, z: 0.25 }])
  const denseField = partialEngine.getDistanceField('main-door')
  const denseCoord = partialEngine.worldToGrid(1.25, 0.25)
  assert.ok(
    Number.isFinite(denseField.distances[partialEngine.toIndex(denseCoord.col, denseCoord.row)]),
    'Distance field tetap valid setelah update kepadatan lokal',
  )

  // 5d. Konfigurasi terpusat
  assert.equal(WAYFINDING_CONFIG.diagonalCost, 1.414)
  assert.equal(WAYFINDING_CONFIG.laneScoring.hysteresisThreshold, 0.15)
  console.log('[PASS] Uji kasus khusus (pintu terblokir sebagian, hysteresis 15%, kepadatan lokal) berhasil.')
}
