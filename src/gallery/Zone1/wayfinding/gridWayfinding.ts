/**
 * Spatial Wayfinding Engine berbasis Grid 2D (XZ) untuk Three.js / TypeScript.
 *
 * Fitur utama:
 * 1. Multi-point door goals (semua sel sepanjang lebar pintu = jarak 0).
 * 2. Multi-source Dijkstra / weighted flood fill dengan biaya 1.0 (lurus) & 1.414 (diagonal)
 *    serta larangan corner-cutting; di-cache dan hanya dihitung ulang saat layout/goal berubah.
 * 3. Pergerakan agen turun bukit (gradient descent) pada distance field.
 * 4. Tie-breaker deterministik: (a) jarak ke garis lurus agen->tengah pintu,
 *    (b) pergeseran lateral terkecil dari arah gerak sebelumnya, (c) indeks sel terkecil.
 * 5. A* per agen (opsional & fallback jika terjebak) dengan octile heuristic + cross-product tie-breaker.
 * 6. Pemilihan lajur eksplisit (koridor/antrean) dengan bobot konfigurasi & hysteresis 15%.
 * 7. Path smoothing (string pulling / line-of-sight) & penalti sel dekat dinding.
 * 8. Penanganan kasus khusus: pintu terblokir sebagian, kepadatan agen lokal, & fallback A*.
 */

// ============================================================================
// KONFIGURASI TERPUSAT (Semua bobot, biaya, dan ambang batas ada di sini)
// ============================================================================

export const WAYFINDING_CONFIG = {
  /** Ukuran satu sel grid dalam satuan dunia (meter) */
  cellSize: 0.5,

  /** Biaya gerak ortogonal (atas, bawah, kiri, kanan) */
  straightCost: 1.0,

  /** Biaya gerak diagonal (~sqrt(2)) untuk mendekati jarak Euclidean & mengurangi tie palsu */
  diagonalCost: 1.414,

  /** Toleransi selisih jarak agar dua kandidat dianggap seri (tie) */
  tieEpsilon: 0.001,

  /** Penalti biaya untuk sel yang berdekatan langsung dengan dinding/penghalang */
  wallProximityPenalty: 0.15,

  /** Penalti kepadatan lokal per unit okupansi agen di sel (jika banyak agen berebut lajur) */
  densityPenaltyWeight: 0.35,

  /** Bobot cross-product tie-breaker untuk A* opsional/fallback */
  astarCrossProductWeight: 0.001,

  /** Konfigurasi pemilihan lajur eksplisit (koridor/antrean paralel) */
  laneScoring: {
    /** Bobot jarak lateral agen menuju pintu masuk lajur */
    lateralDistanceWeight: 0.5,
    /** Bobot tingkat keterisian lajur (0..1 atau jumlah agen ter-normalisasi) */
    occupancyWeight: 2.0,
    /** Ambang hysteresis: pindah lajur hanya jika skor baru <= (1 - 0.15) * skor sekarang */
    hysteresisThreshold: 0.15,
  },
} as const

export type WayfindingConfig = typeof WAYFINDING_CONFIG

// ============================================================================
// TIPE DATA DASAR
// ============================================================================

export interface Point2D {
  x: number
  z: number
}

export interface GridCoord {
  col: number
  row: number
}

export interface RectObstacle2D {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface CircleObstacle2D {
  x: number
  z: number
  r: number
}

export interface GridBounds2D {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

/**
 * Spesifikasi pintu sebagai segmen/lebar dengan banyak titik goal.
 * Pintu didefinisikan oleh titik tengah dan vektor sumbu + setengah lebarnya.
 */
export interface DoorSpec {
  id: string
  center: Point2D
  /** Sumbu bentangan pintu yang sudah ternormalisasi (mis. {x: 0, z: 1} untuk dinding kiri/kanan) */
  spanAxis: Point2D
  /** Setengah lebar pintu dalam meter */
  halfWidth: number
}

/**
 * Peta jarak hasil multi-source Dijkstra dari sel-sel pintu.
 */
export interface DistanceField {
  doorId: string
  doorCenter: Point2D
  /** Indeks sel goal aktif (tidak terblokir) */
  activeGoalIndices: number[]
  /** Jarak berbobot tiap sel ke pintu terdekat (Infinity jika tak terjangkau/penghalang) */
  distances: Float64Array
  /** Versi layout saat field ini dihitung */
  layoutVersion: number
}

/**
 * Representasi lajur/koridor paralel eksplisit untuk pemilihan lajur dengan hysteresis.
 */
export interface ExplicitLane {
  id: string
  entryPoint: Point2D
  /** Jarak dari pintu masuk lajur ini ke pintu tujuan */
  entryToDoorDistance: number
  /** Tingkat keterisian lajur (0.0 = kosong, 1.0 = penuh) */
  occupancyRate: number
}

export interface AgentWayfindingState {
  id: string
  position: Point2D
  /** Arah gerak sebelumnya (vektor ternormalisasi), null jika baru mulai */
  prevDirection: Point2D | null
  /** ID lajur yang sedang dipilih (opsional, untuk hysteresis) */
  currentLaneId?: string | null
}

// Urutan 8 arah tetangga deterministik (ortogonal dulu, lalu diagonal)
const NEIGHBOR_OFFSETS: ReadonlyArray<{ dc: number; dr: number; isDiagonal: boolean }> = [
  { dc: 0, dr: -1, isDiagonal: false },
  { dc: 1, dr: 0, isDiagonal: false },
  { dc: 0, dr: 1, isDiagonal: false },
  { dc: -1, dr: 0, isDiagonal: false },
  { dc: 1, dr: -1, isDiagonal: true },
  { dc: 1, dr: 1, isDiagonal: true },
  { dc: -1, dr: 1, isDiagonal: true },
  { dc: -1, dr: -1, isDiagonal: true },
]

// ============================================================================
// MIN-HEAP DETERMINISTIK UNTUK PRIORITY QUEUE
// ============================================================================

interface HeapNode {
  cellIndex: number
  cost: number
}

/**
 * Min-Heap deterministik yang memutus tie berdasarkan cellIndex terkecil.
 */
class DeterministicMinHeap {
  private heap: HeapNode[] = []

  get size(): number {
    return this.heap.length
  }

  /** Memasukkan simpul baru ke heap */
  push(cellIndex: number, cost: number): void {
    this.heap.push({ cellIndex, cost })
    this.bubbleUp(this.heap.length - 1)
  }

  /** Mengambil simpul dengan biaya terendah (tie-break: cellIndex terkecil) */
  pop(): HeapNode | undefined {
    const top = this.heap[0]
    const last = this.heap.pop()
    if (this.heap.length > 0 && last) {
      this.heap[0] = last
      this.sinkDown(0)
    }
    return top
  }

  private less(a: HeapNode, b: HeapNode): boolean {
    if (Math.abs(a.cost - b.cost) > 1e-9) {
      return a.cost < b.cost
    }
    return a.cellIndex < b.cellIndex
  }

  private bubbleUp(idx: number): void {
    while (idx > 0) {
      const parent = (idx - 1) >> 1
      if (this.less(this.heap[idx], this.heap[parent])) {
        const tmp = this.heap[idx]
        this.heap[idx] = this.heap[parent]
        this.heap[parent] = tmp
        idx = parent
      } else {
        break
      }
    }
  }

  private sinkDown(idx: number): void {
    const n = this.heap.length
    while (true) {
      let smallest = idx
      const left = idx * 2 + 1
      const right = idx * 2 + 2
      if (left < n && this.less(this.heap[left], this.heap[smallest])) {
        smallest = left
      }
      if (right < n && this.less(this.heap[right], this.heap[smallest])) {
        smallest = right
      }
      if (smallest !== idx) {
        const tmp = this.heap[idx]
        this.heap[idx] = this.heap[smallest]
        this.heap[smallest] = tmp
        idx = smallest
      } else {
        break
      }
    }
  }
}

// ============================================================================
// UTILITAS GEOMETRI & KONVERSI KOORDINAT
// ============================================================================

/** Menghitung jarak tegak lurus dari titik P ke garis AB */
function pointToLineDistance(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const len = Math.hypot(dx, dz)
  if (len < 1e-6) {
    return Math.hypot(p.x - a.x, p.z - a.z)
  }
  return Math.abs(dx * (a.z - p.z) - (a.x - p.x) * dz) / len
}

/** Menghitung jarak terdekat antara segmen AB dan titik C */
function pointToSegmentDistSq(cx: number, cz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax
  const dz = bz - az
  const lenSq = dx * dx + dz * dz
  if (lenSq < 1e-8) {
    return (cx - ax) * (cx - ax) + (cz - az) * (cz - az)
  }
  const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / lenSq))
  const px = ax + t * dx
  const pz = az + t * dz
  return (cx - px) * (cx - px) + (cz - pz) * (cz - pz)
}

/** Uji tabrakan segmen XZ dengan persegi panjang AABB */
export function segmentIntersectsRect(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  rect: RectObstacle2D,
): boolean {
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

/** Uji tabrakan segmen XZ dengan lingkaran */
export function segmentIntersectsCircle(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  circle: CircleObstacle2D,
): boolean {
  return pointToSegmentDistSq(circle.x, circle.z, ax, az, bx, bz) < circle.r * circle.r
}

// ============================================================================
// MESIN SPATIAL WAYFINDING BERBASIS GRID
// ============================================================================

export class GridWayfindingEngine {
  readonly bounds: GridBounds2D
  readonly cellSize: number
  readonly cols: number
  readonly rows: number
  readonly config: WayfindingConfig

  private blocked: Uint8Array
  private wallPenaltyMap: Float32Array
  private densityMap: Float32Array
  private rectObstacles: RectObstacle2D[] = []
  private circleObstacles: CircleObstacle2D[] = []
  private doors = new Map<string, DoorSpec>()
  private fieldCache = new Map<string, DistanceField>()
  private layoutVersion = 1

  /**
   * Membuat instance grid wayfinding untuk area 2D (XZ).
   */
  constructor(
    bounds: GridBounds2D,
    rectObstacles: RectObstacle2D[] = [],
    circleObstacles: CircleObstacle2D[] = [],
    config: WayfindingConfig = WAYFINDING_CONFIG,
  ) {
    this.bounds = { ...bounds }
    this.config = config
    this.cellSize = config.cellSize
    this.cols = Math.max(1, Math.ceil((bounds.maxX - bounds.minX) / this.cellSize))
    this.rows = Math.max(1, Math.ceil((bounds.maxZ - bounds.minZ) / this.cellSize))

    const totalCells = this.cols * this.rows
    this.blocked = new Uint8Array(totalCells)
    this.wallPenaltyMap = new Float32Array(totalCells)
    this.densityMap = new Float32Array(totalCells)

    this.setObstacles(rectObstacles, circleObstacles)
  }

  /**
   * Memperbarui daftar penghalang dan menandai cache distance field agar dihitung ulang.
   */
  setObstacles(rectObstacles: RectObstacle2D[], circleObstacles: CircleObstacle2D[]): void {
    this.rectObstacles = rectObstacles.map((r) => ({ ...r }))
    this.circleObstacles = circleObstacles.map((c) => ({ ...c }))
    this.rebuildGridMasks()
  }

  /**
   * Memblokir atau membuka kembali sel tertentu secara dinamis (mis. pintu terblokir sebagian).
   */
  setCellBlocked(col: number, row: number, isBlocked: boolean): void {
    if (!this.inBounds(col, row)) return
    const idx = this.toIndex(col, row)
    const val = isBlocked ? 1 : 0
    if (this.blocked[idx] !== val) {
      this.blocked[idx] = val
      this.recomputeWallPenalties()
      this.invalidateCache()
    }
  }

  /**
   * Memblokir area persegi secara dinamis (mis. penghalang sementara di depan pintu).
   */
  addDynamicRectObstacle(rect: RectObstacle2D): void {
    this.rectObstacles.push({ ...rect })
    this.rebuildGridMasks()
  }

  /**
   * Mengatur kepadatan agen lokal per sel (Langkah 8: penalti kepadatan lokal, bukan acak).
   */
  updateAgentDensity(agentPositions: Point2D[]): void {
    this.densityMap.fill(0)
    for (const pos of agentPositions) {
      const coord = this.worldToGrid(pos.x, pos.z)
      if (!this.inBounds(coord.col, coord.row)) continue
      const idx = this.toIndex(coord.col, coord.row)
      this.densityMap[idx] += 1
      // Sebarkan sedikit penalti ke 4 tetangga ortogonal agar kepadatan terasa halus
      for (const [dc, dr] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nc = coord.col + dc
        const nr = coord.row + dr
        if (this.inBounds(nc, nr)) {
          this.densityMap[this.toIndex(nc, nr)] += 0.35
        }
      }
    }
    this.invalidateCache()
  }

  /**
   * Mendaftarkan pintu sebagai multi-point goal.
   */
  registerDoor(door: DoorSpec): void {
    this.doors.set(door.id, { ...door })
    this.fieldCache.delete(door.id)
  }

  /**
   * Mengambil semua sel valid sepanjang lebar pintu (Langkah 1 & Langkah 8 pintu terblokir sebagian).
   */
  sampleDoorGoalCells(door: DoorSpec): number[] {
    const step = this.cellSize * 0.5
    const halfW = Math.max(0, door.halfWidth)
    const seen = new Set<number>()
    const goals: number[] = []

    // Normalisasi sumbu bentangan pintu
    const axisLen = Math.hypot(door.spanAxis.x, door.spanAxis.z) || 1
    const ax = door.spanAxis.x / axisLen
    const az = door.spanAxis.z / axisLen

    const stepsCount = Math.max(1, Math.ceil((halfW * 2) / step))
    for (let i = 0; i < stepsCount; i++) {
      // Gunakan titik tengah tiap sub-interval agar sampling simetris di kedua sisi pintu
      const t = halfW === 0 ? 0.5 : (i + 0.5) / stepsCount
      const offset = -halfW + t * (halfW * 2)
      const wx = door.center.x + ax * offset
      const wz = door.center.z + az * offset
      const coord = this.worldToGrid(wx, wz)
      if (!this.inBounds(coord.col, coord.row)) continue
      const idx = this.toIndex(coord.col, coord.row)
      if (!this.blocked[idx] && !seen.has(idx)) {
        seen.add(idx)
        goals.push(idx)
      }
    }

    // Urutkan deterministik berdasarkan indeks sel
    goals.sort((a, b) => a - b)
    return goals
  }

  /**
   * Mengambil atau menghitung Distance Field untuk pintu tertentu (di-cache hingga layout/goal berubah).
   */
  getDistanceField(doorId: string): DistanceField {
    const door = this.doors.get(doorId)
    if (!door) {
      throw new Error(`Door "${doorId}" belum terdaftar di GridWayfindingEngine.`)
    }

    const cached = this.fieldCache.get(doorId)
    if (cached && cached.layoutVersion === this.layoutVersion) {
      return cached
    }

    const field = this.computeDistanceField(door)
    this.fieldCache.set(doorId, field)
    return field
  }

  /**
   * Menghitung Distance Field menggunakan Multi-Source Dijkstra (Langkah 2).
   * - Semua sel pintu aktif diberi jarak 0.
   * - Biaya lurus = 1.0, diagonal = 1.414.
   * - Corner-cutting dilarang.
   */
  computeDistanceField(door: DoorSpec): DistanceField {
    const totalCells = this.cols * this.rows
    const distances = new Float64Array(totalCells).fill(Infinity)
    const goalCells = this.sampleDoorGoalCells(door)
    const goalSet = new Set(goalCells)
    const pq = new DeterministicMinHeap()

    if (goalCells.length === 0) {
      console.warn(`[GridWayfinding] Semua sel pintu "${door.id}" terblokir!`)
    }

    for (const gIdx of goalCells) {
      distances[gIdx] = 0
      pq.push(gIdx, 0)
    }

    while (pq.size > 0) {
      const current = pq.pop()!
      const u = current.cellIndex
      if (current.cost > distances[u] + 1e-9) continue

      const { col, row } = this.fromIndex(u)

      for (const offset of NEIGHBOR_OFFSETS) {
        const nc = col + offset.dc
        const nr = row + offset.dr
        if (!this.inBounds(nc, nr)) continue

        const v = this.toIndex(nc, nr)
        if (this.blocked[v]) continue

        // Larang corner-cutting: jika diagonal, kedua sel samping harus bebas hambatan
        if (offset.isDiagonal) {
          const side1 = this.toIndex(col + offset.dc, row)
          const side2 = this.toIndex(col, row + offset.dr)
          if (this.blocked[side1] || this.blocked[side2]) continue
        }

        const baseMoveCost = offset.isDiagonal
          ? this.config.diagonalCost
          : this.config.straightCost

        // Sel tujuan tidak dikenai penalti dinding agar seluruh lebar pintu tetap setara
        const cellPenalty = goalSet.has(v)
          ? 0
          : this.wallPenaltyMap[v] +
            this.densityMap[v] * this.config.densityPenaltyWeight

        const nextDist = distances[u] + baseMoveCost + cellPenalty
        if (nextDist + 1e-9 < distances[v]) {
          distances[v] = nextDist
          pq.push(v, nextDist)
        }
      }
    }

    return {
      doorId: door.id,
      doorCenter: { ...door.center },
      activeGoalIndices: goalCells,
      distances,
      layoutVersion: this.layoutVersion,
    }
  }

  /**
   * Memilih langkah sel berikutnya untuk agen dengan turun bukit pada Distance Field (Langkah 3 & 4).
   * Menggunakan tie-breaker deterministik:
   *  a) paling dekat dengan garis lurus agen -> tengah pintu
   *  b) pergeseran lateral terkecil dari arah gerak sebelumnya
   *  c) indeks sel terkecil
   */
  getNextDownhillStep(
    agent: AgentWayfindingState,
    field: DistanceField,
    agentStartPos?: Point2D,
  ): { nextCoord: GridCoord; nextWorld: Point2D; direction: Point2D; reachedGoal: boolean; stuck: boolean } {
    const curCoord = this.findNearestWalkableCoord(agent.position.x, agent.position.z)
    const curIdx = this.toIndex(curCoord.col, curCoord.row)
    const curDist = field.distances[curIdx]

    if (curDist === 0 || field.activeGoalIndices.includes(curIdx)) {
      return {
        nextCoord: curCoord,
        nextWorld: this.gridToWorld(curCoord.col, curCoord.row),
        direction: agent.prevDirection ?? { x: 0, z: 0 },
        reachedGoal: true,
        stuck: false,
      }
    }

    const lineOrigin = agentStartPos ?? agent.position

    interface Candidate {
      col: number
      row: number
      idx: number
      totalScore: number
      lineDist: number
      lateralShift: number
      dir: Point2D
    }

    const candidates: Candidate[] = []

    for (const offset of NEIGHBOR_OFFSETS) {
      const nc = curCoord.col + offset.dc
      const nr = curCoord.row + offset.dr
      if (!this.inBounds(nc, nr)) continue

      const nIdx = this.toIndex(nc, nr)
      if (this.blocked[nIdx]) continue

      // Larang corner-cutting
      if (offset.isDiagonal) {
        const side1 = this.toIndex(curCoord.col + offset.dc, curCoord.row)
        const side2 = this.toIndex(curCoord.col, curCoord.row + offset.dr)
        if (this.blocked[side1] || this.blocked[side2]) continue
      }

      const nDist = field.distances[nIdx]
      // Harus turun bukit (nilai jarak lebih kecil dari sel saat ini)
      if (!(nDist < curDist - 1e-9)) continue

      const stepCost = offset.isDiagonal
        ? this.config.diagonalCost
        : this.config.straightCost
      // Total biaya Bellman (stepCost + jarak tersisa) mencegah tie palsu lurus vs diagonal
      const totalScore = stepCost + nDist

      const nWorld = this.gridToWorld(nc, nr)
      const stepLen = Math.hypot(offset.dc, offset.dr)
      const dir = { x: offset.dc / stepLen, z: offset.dr / stepLen }

      // (a) Jarak ke garis lurus dari posisi agen ke titik tengah pintu
      const lineDist = pointToLineDistance(nWorld, lineOrigin, field.doorCenter)

      // (b) Pergeseran lateral dari arah gerak sebelumnya (1 - dot product)
      const lateralShift = agent.prevDirection
        ? 1 - (agent.prevDirection.x * dir.x + agent.prevDirection.z * dir.z)
        : 0

      candidates.push({
        col: nc,
        row: nr,
        idx: nIdx,
        totalScore,
        lineDist,
        lateralShift,
        dir,
      })
    }

    if (candidates.length === 0) {
      return {
        nextCoord: curCoord,
        nextWorld: this.gridToWorld(curCoord.col, curCoord.row),
        direction: agent.prevDirection ?? { x: 0, z: 0 },
        reachedGoal: false,
        stuck: true,
      }
    }

    // Cari skor minimum dulu, lalu urutkan yang masuk ambang tieEpsilon dengan 4a -> 4b -> 4c
    let minScore = Infinity
    for (const c of candidates) {
      if (c.totalScore < minScore) minScore = c.totalScore
    }

    const tied = candidates.filter((c) => c.totalScore - minScore < this.config.tieEpsilon)
    tied.sort((a, b) => {
      if (Math.abs(a.lineDist - b.lineDist) > 1e-6) {
        return a.lineDist - b.lineDist
      }
      if (Math.abs(a.lateralShift - b.lateralShift) > 1e-6) {
        return a.lateralShift - b.lateralShift
      }
      return a.idx - b.idx
    })

    const chosen = tied[0]
    return {
      nextCoord: { col: chosen.col, row: chosen.row },
      nextWorld: this.gridToWorld(chosen.col, chosen.row),
      direction: chosen.dir,
      reachedGoal: field.distances[chosen.idx] === 0,
      stuck: false,
    }
  }

  /**
   * Menelusuri jalur lengkap dari posisi agen menuju pintu memakai Distance Field + fallback A* + smoothing.
   */
  findPathToDoor(
    startPos: Point2D,
    doorId: string,
    smooth = true,
  ): { path: Point2D[]; usedFallbackAStar: boolean } {
    const field = this.getDistanceField(doorId)
    if (field.activeGoalIndices.length === 0) {
      return { path: [{ ...startPos }], usedFallbackAStar: false }
    }

    const startCoord = this.findNearestWalkableCoord(startPos.x, startPos.z)
    const rawWorldPath: Point2D[] = [{ ...startPos }]
    const startWorld = this.gridToWorld(startCoord.col, startCoord.row)
    if (Math.hypot(startWorld.x - startPos.x, startWorld.z - startPos.z) > 0.05) {
      rawWorldPath.push(startWorld)
    }

    const agentState: AgentWayfindingState = {
      id: 'path-tracer',
      position: startWorld,
      prevDirection: null,
    }

    const maxSteps = this.cols * this.rows
    let usedFallbackAStar = false

    for (let step = 0; step < maxSteps; step++) {
      const res = this.getNextDownhillStep(agentState, field, startPos)
      if (res.stuck) {
        // Langkah 8: Jika agen terjebak, tampilkan peringatan dan fallback ke A* biasa
        console.warn(
          `[GridWayfinding] Agen terjebak pada (${agentState.position.x.toFixed(2)}, ${agentState.position.z.toFixed(2)}) menuju pintu "${doorId}". Fallback ke A*.`,
        )
        const astarPath = this.findPathAStar(startPos, field.doorCenter, field.activeGoalIndices)
        usedFallbackAStar = true
        return {
          path: smooth ? this.smoothPath(astarPath) : astarPath,
          usedFallbackAStar,
        }
      }

      if (res.reachedGoal) {
        const last = rawWorldPath[rawWorldPath.length - 1]
        if (Math.hypot(res.nextWorld.x - last.x, res.nextWorld.z - last.z) > 1e-4) {
          rawWorldPath.push(res.nextWorld)
        }
        break
      }

      rawWorldPath.push(res.nextWorld)
      agentState.position = res.nextWorld
      agentState.prevDirection = res.direction
    }

    const finalPath = smooth ? this.smoothPath(rawWorldPath) : rawWorldPath
    return { path: finalPath, usedFallbackAStar }
  }

  /**
   * (Opsional / Fallback Langkah 5 & 8) A* per agen dengan Octile Distance & Cross-Product tie-breaker.
   */
  findPathAStar(
    startPos: Point2D,
    goalCenter: Point2D,
    goalCellIndices?: number[],
  ): Point2D[] {
    const startCoord = this.findNearestWalkableCoord(startPos.x, startPos.z)
    const startIdx = this.toIndex(startCoord.col, startCoord.row)

    let targets = goalCellIndices && goalCellIndices.length > 0 ? goalCellIndices : []
    if (targets.length === 0) {
      const gc = this.findNearestWalkableCoord(goalCenter.x, goalCenter.z)
      targets = [this.toIndex(gc.col, gc.row)]
    }
    const targetSet = new Set(targets)
    const targetCoords = targets.map((idx) => this.fromIndex(idx))

    const totalCells = this.cols * this.rows
    const gScore = new Float64Array(totalCells).fill(Infinity)
    const cameFrom = new Int32Array(totalCells).fill(-1)
    const closed = new Uint8Array(totalCells)

    const pq = new DeterministicMinHeap()
    gScore[startIdx] = 0
    pq.push(startIdx, this.octileToNearestTarget(startCoord, targetCoords))

    const startWorld = this.gridToWorld(startCoord.col, startCoord.row)
    const dxGoal = goalCenter.x - startWorld.x
    const dzGoal = goalCenter.z - startWorld.z

    let reachedIdx = -1

    while (pq.size > 0) {
      const current = pq.pop()!
      const u = current.cellIndex
      if (closed[u]) continue
      if (targetSet.has(u)) {
        reachedIdx = u
        break
      }
      closed[u] = 1

      const { col, row } = this.fromIndex(u)
      for (const offset of NEIGHBOR_OFFSETS) {
        const nc = col + offset.dc
        const nr = row + offset.dr
        if (!this.inBounds(nc, nr)) continue

        const v = this.toIndex(nc, nr)
        if (closed[v] || this.blocked[v]) continue

        if (offset.isDiagonal) {
          const side1 = this.toIndex(col + offset.dc, row)
          const side2 = this.toIndex(col, row + offset.dr)
          if (this.blocked[side1] || this.blocked[side2]) continue
        }

        const stepCost = offset.isDiagonal
          ? this.config.diagonalCost
          : this.config.straightCost
        const penalty = targetSet.has(v) ? 0 : this.wallPenaltyMap[v]
        const tentativeG = gScore[u] + stepCost + penalty

        if (tentativeG + 1e-9 < gScore[v]) {
          cameFrom[v] = u
          gScore[v] = tentativeG

          const h = this.octileToNearestTarget({ col: nc, row: nr }, targetCoords)
          // Tie-breaker berbasis cross-product (posisi sekarang->goal) x (start->goal) * 0.001
          const vWorld = this.gridToWorld(nc, nr)
          const dxCur = vWorld.x - goalCenter.x
          const dzCur = vWorld.z - goalCenter.z
          const cross = Math.abs(dxCur * dzGoal - dxGoal * dzCur)
          const f = tentativeG + h + cross * this.config.astarCrossProductWeight
          pq.push(v, f)
        }
      }
    }

    if (reachedIdx === -1) {
      return [{ ...startPos }, { ...goalCenter }]
    }

    const rev: Point2D[] = []
    let cur = reachedIdx
    while (cur !== -1) {
      const c = this.fromIndex(cur)
      rev.push(this.gridToWorld(c.col, c.row))
      cur = cameFrom[cur]
    }
    rev.reverse()
    rev[0] = { ...startPos }
    return rev
  }

  /**
   * Menghaluskan jalur menggunakan String Pulling (Line-of-Sight check terhadap penghalang & sel terblokir) (Langkah 7).
   */
  smoothPath(path: Point2D[]): Point2D[] {
    if (path.length <= 2) return path.map((p) => ({ ...p }))

    const smoothed: Point2D[] = [{ ...path[0] }]
    let i = 0
    while (i < path.length - 1) {
      let furthest = i + 1
      for (let j = path.length - 1; j > i + 1; j--) {
        if (this.hasLineOfSight(path[i], path[j])) {
          furthest = j
          break
        }
      }
      smoothed.push({ ...path[furthest] })
      i = furthest
    }
    return smoothed
  }

  /**
   * Mengecek garis pandang bebas hambatan antara dua titik dunia (untuk string pulling).
   */
  hasLineOfSight(a: Point2D, b: Point2D): boolean {
    for (const r of this.rectObstacles) {
      if (segmentIntersectsRect(a.x, a.z, b.x, b.z, r)) return false
    }
    for (const c of this.circleObstacles) {
      if (segmentIntersectsCircle(a.x, a.z, b.x, b.z, c)) return false
    }

    // Sampel titik sepanjang segmen untuk memastikan tidak melewati sel yang diblokir secara dinamis
    const dist = Math.hypot(b.x - a.x, b.z - a.z)
    const samples = Math.max(2, Math.ceil(dist / (this.cellSize * 0.45)))
    for (let s = 1; s < samples; s++) {
      const t = s / samples
      const px = a.x + (b.x - a.x) * t
      const pz = a.z + (b.z - a.z) * t
      const coord = this.worldToGrid(px, pz)
      if (!this.inBounds(coord.col, coord.row)) return false
      if (this.blocked[this.toIndex(coord.col, coord.row)]) return false
    }
    return true
  }

  /**
   * (Opsional Langkah 6) Memilih lajur eksplisit dengan bobot konfigurasi dan hysteresis 15%.
   * Skor = entryToDoorDistance + 0.5 * lateralDist + 2.0 * occupancyRate.
   */
  selectLaneWithHysteresis(
    agentPos: Point2D,
    currentLaneId: string | null | undefined,
    lanes: ExplicitLane[],
  ): { chosenLane: ExplicitLane | null; score: number; switched: boolean } {
    if (lanes.length === 0) {
      return { chosenLane: null, score: Infinity, switched: false }
    }

    const computeScore = (lane: ExplicitLane): number => {
      const lateralDist = Math.hypot(agentPos.x - lane.entryPoint.x, agentPos.z - lane.entryPoint.z)
      return (
        lane.entryToDoorDistance +
        this.config.laneScoring.lateralDistanceWeight * lateralDist +
        this.config.laneScoring.occupancyWeight * lane.occupancyRate
      )
    }

    const scored = lanes.map((lane, index) => ({
      lane,
      index,
      score: computeScore(lane),
    }))

    // Urutkan deterministik berdasarkan skor terendah, lalu indeks lajur
    scored.sort((a, b) => {
      if (Math.abs(a.score - b.score) > 1e-6) return a.score - b.score
      return a.index - b.index
    })

    const best = scored[0]
    if (!currentLaneId) {
      return { chosenLane: best.lane, score: best.score, switched: true }
    }

    const currentEntry = scored.find((s) => s.lane.id === currentLaneId)
    if (!currentEntry) {
      return { chosenLane: best.lane, score: best.score, switched: true }
    }

    // Hysteresis: hanya pindah jika skor lajur baru lebih rendah minimal 15% dari lajur sekarang
    const requiredMaxScore = currentEntry.score * (1 - this.config.laneScoring.hysteresisThreshold)
    if (best.lane.id !== currentEntry.lane.id && best.score <= requiredMaxScore) {
      return { chosenLane: best.lane, score: best.score, switched: true }
    }

    return { chosenLane: currentEntry.lane, score: currentEntry.score, switched: false }
  }

  // ==========================================================================
  // HELPER INTERNAL GRID
  // ==========================================================================

  /** Mengonversi koordinat dunia (X, Z) ke koordinat sel grid (col, row) */
  worldToGrid(x: number, z: number): GridCoord {
    const col = Math.max(0, Math.min(this.cols - 1, Math.floor((x - this.bounds.minX) / this.cellSize)))
    const row = Math.max(0, Math.min(this.rows - 1, Math.floor((z - this.bounds.minZ) / this.cellSize)))
    return { col, row }
  }

  /** Mengonversi koordinat sel grid ke titik tengah dunia (X, Z) */
  gridToWorld(col: number, row: number): Point2D {
    return {
      x: this.bounds.minX + (col + 0.5) * this.cellSize,
      z: this.bounds.minZ + (row + 0.5) * this.cellSize,
    }
  }

  /** Mengecek apakah sel (col, row) berada di dalam batas grid */
  inBounds(col: number, row: number): boolean {
    return col >= 0 && col < this.cols && row >= 0 && row < this.rows
  }

  /** Mengecek apakah sel (col, row) adalah penghalang */
  isBlocked(col: number, row: number): boolean {
    if (!this.inBounds(col, row)) return true
    return this.blocked[this.toIndex(col, row)] === 1
  }

  /** Mengonversi (col, row) ke indeks linear 1D */
  toIndex(col: number, row: number): number {
    return row * this.cols + col
  }

  /** Mengonversi indeks linear 1D ke (col, row) */
  fromIndex(index: number): GridCoord {
    const row = Math.floor(index / this.cols)
    const col = index - row * this.cols
    return { col, row }
  }

  /** Mencari sel walkable terdekat jika posisi awal agen kebetulan berada di pinggir rintangan */
  private findNearestWalkableCoord(x: number, z: number): GridCoord {
    const start = this.worldToGrid(x, z)
    if (!this.blocked[this.toIndex(start.col, start.row)]) {
      return start
    }

    let bestCoord = start
    let bestDistSq = Infinity
    const maxRadius = 6
    for (let r = 1; r <= maxRadius; r++) {
      for (let dr = -r; dr <= r; dr++) {
        for (let dc = -r; dc <= r; dc++) {
          const nc = start.col + dc
          const nr = start.row + dr
          if (!this.inBounds(nc, nr)) continue
          if (this.blocked[this.toIndex(nc, nr)]) continue
          const dSq = dc * dc + dr * dr
          if (dSq < bestDistSq) {
            bestDistSq = dSq
            bestCoord = { col: nc, row: nr }
          }
        }
      }
      if (bestDistSq < Infinity) break
    }
    return bestCoord
  }

  /** Menghitung heuristik octile minimum dari sel ke himpunan sel target */
  private octileToNearestTarget(coord: GridCoord, targets: GridCoord[]): number {
    let best = Infinity
    const d1 = this.config.straightCost
    const d2 = this.config.diagonalCost
    for (const t of targets) {
      const dx = Math.abs(coord.col - t.col)
      const dz = Math.abs(coord.row - t.row)
      const octile = d1 * (dx + dz) + (d2 - 2 * d1) * Math.min(dx, dz)
      if (octile < best) best = octile
    }
    return best
  }

  /** Membangun ulang mask penghalang dan penalti dinding dari daftar rintangan */
  private rebuildGridMasks(): void {
    this.blocked.fill(0)
    const halfCell = this.cellSize * 0.35

    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const w = this.gridToWorld(col, row)
        let isObs = false

        for (const r of this.rectObstacles) {
          if (
            w.x + halfCell >= r.minX &&
            w.x - halfCell <= r.maxX &&
            w.z + halfCell >= r.minZ &&
            w.z - halfCell <= r.maxZ
          ) {
            isObs = true
            break
          }
        }

        if (!isObs) {
          for (const c of this.circleObstacles) {
            if (Math.hypot(w.x - c.x, w.z - c.z) < c.r + halfCell * 0.5) {
              isObs = true
              break
            }
          }
        }

        if (isObs) {
          this.blocked[this.toIndex(col, row)] = 1
        }
      }
    }

    this.recomputeWallPenalties()
    this.invalidateCache()
  }

  /** Menghitung penalti kecil untuk sel yang bertetangga langsung dengan penghalang */
  private recomputeWallPenalties(): void {
    this.wallPenaltyMap.fill(0)
    const penalty = this.config.wallProximityPenalty
    if (penalty <= 0) return

    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const idx = this.toIndex(col, row)
        if (this.blocked[idx]) continue
        for (const offset of NEIGHBOR_OFFSETS) {
          const nc = col + offset.dc
          const nr = row + offset.dr
          if (!this.inBounds(nc, nr) || this.blocked[this.toIndex(nc, nr)]) {
            this.wallPenaltyMap[idx] = penalty
            break
          }
        }
      }
    }
  }

  private invalidateCache(): void {
    this.layoutVersion += 1
    this.fieldCache.clear()
  }
}
