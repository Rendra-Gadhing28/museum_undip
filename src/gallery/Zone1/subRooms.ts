import type { Founder, HistoryExhibit } from './data/exhibits'
import { HISTORY_EXHIBITS, UNDIP_FOUNDERS_5, UNDIP_LEADERSHIP_13 } from './data/exhibits'
import { EYE_HEIGHT, HALL } from './layout'
import { ROOM02_ENVELOPE, ROOM02_PLANNED_OBSTACLES } from './room02Layout'
import {
  BENCH_HALF_X,
  BENCH_HALF_Z,
  BENCH_X_POSITIONS,
  BENCH_Z_POSITIONS,
  COLONNADE_X,
  COLONNADE_Z_POSITIONS,
  COLUMN_OBSTACLE_HALF,
  COLUMN_TOTAL_HEIGHT,
  PEDESTAL_BASE_HALF_X,
  PEDESTAL_BASE_HALF_Z,
  ROOM04_PEDESTAL_SPECS,
} from './room04Dimensions'

export type Zone1RoomId =
  | 'yayasan-pendiri'
  | 'penegerian-soekarno'
  | 'rektorat-pimpinan'
  | 'pembangunan-kampus'
  | 'muladi-dome'

export type RoofStyle =
  | 'coffered-skylight'
  | 'labyrinth-pvc'
  | 'octagon-dome'
  | 'coffered-pvc'
  | 'radial-dome'

export interface Zone1PortalDoor {
  id: Zone1RoomId
  doorNumber: string
  title: string
  subtitle: string
  wall: 'left' | 'right'
  position: [number, number, number]
  rotationY: number
  returnPosition: [number, number, number]
  roofStyle: RoofStyle
  founderIds: string[]
  historyIds: string[]
}

/**
 * Penataan 5 pintu di Base Zone 1 secara Zig-Zag (dimulai dari Kiri Ruang 01):
 * - RUANG 01 (Kiri, z = +20.0)
 * - RUANG 02 (Kanan, z = +12.0)
 * - RUANG 03 (Kiri, z = +4.0)
 * - RUANG 04 (Kanan, z = -4.0)
 * - RUANG 05 (Kiri Mezzanine, y = 4.8, z = -18.0)
 */
export const ZONE1_PORTAL_DOORS: Zone1PortalDoor[] = [
  {
    id: 'yayasan-pendiri',
    doorNumber: 'GALLERY 01',
    title: 'Gallery Prakarsa Undip For All',
    subtitle: 'Berdirinya Undip, Akta 1956, SK 1960 & PP 1961',
    wall: 'left',
    position: [-(HALL.halfWidth - 0.04), 0, 20.0],
    rotationY: Math.PI / 2,
    returnPosition: [-(HALL.halfWidth - 2.6), EYE_HEIGHT, 20.0],
    roofStyle: 'coffered-skylight',
    founderIds: UNDIP_FOUNDERS_5.map((f) => f.id),
    historyIds: [
      'history-sejarah-lahirnya-undip',
      'archives-notary-1956',
      'decree-sk-mendikbud-1960',
      'decree-sk-1961',
    ],
  },
  {
    id: 'penegerian-soekarno',
    doorNumber: 'GALLERY 02',
    title: 'Gallery Patriotisme Diponegoro',
    subtitle: 'Jujur, Berani, Adil & Amanat Presiden Soekarno',
    wall: 'right',
    position: [HALL.halfWidth - 0.04, 0, 12.0],
    rotationY: -Math.PI / 2,
    returnPosition: [HALL.halfWidth - 2.6, EYE_HEIGHT, 12.0],
    roofStyle: 'labyrinth-pvc',
    founderIds: [],
    historyIds: [
      'artwork-diponegoro-center',
      'archives-soekarno-1960',
    ],
  },
  {
    id: 'rektorat-pimpinan',
    doorNumber: 'GALLERY 03',
    title: 'Gallery Dharma Kepemimpinan',
    subtitle: 'Jejak Kepemimpinan Rektor Undip',
    wall: 'left',
    position: [-(HALL.halfWidth - 0.04), 0, 4.0],
    rotationY: Math.PI / 2,
    returnPosition: [-(HALL.halfWidth - 2.6), EYE_HEIGHT, 4.0],
    roofStyle: 'octagon-dome',
    founderIds: UNDIP_LEADERSHIP_13.map((f) => f.id),
    historyIds: ['archives-kronologi-rektor-1961-2019'],
  },
  {
    id: 'pembangunan-kampus',
    doorNumber: 'GALLERY 04',
    title: 'Gallery Widya Puraya',
    subtitle: 'Maket Ikonik Pleburan & Tembalang',
    wall: 'right',
    position: [HALL.halfWidth - 0.04, 0, -4.0],
    rotationY: -Math.PI / 2,
    returnPosition: [HALL.halfWidth - 2.6, EYE_HEIGHT, -4.0],
    roofStyle: 'coffered-pvc',
    founderIds: [],
    historyIds: [
      'early-campus-pleburan',
      'history-masterplan-tembalang',
      'history-groundbreaking-tembalang',
      'history-widya-puraya',
      'history-rsnd',
      'history-waduk-undip',
    ],
  },
  {
    id: 'muladi-dome',
    doorNumber: 'GALLERY 05',
    title: 'Gallery Puncak Jaya Wijaya',
    subtitle: 'Pencapaian & Prestasi Nasional serta Internasional Undip',
    wall: 'left',
    position: [-(HALL.halfWidth - 0.04), 4.8, -18.0],
    rotationY: Math.PI / 2,
    returnPosition: [-(HALL.halfWidth - 2.6), 4.8 + EYE_HEIGHT, -18.0],
    roofStyle: 'radial-dome',
    founderIds: [],
    historyIds: [
      'history-muladi-dome',
      'history-wisuda-perdana',
      'history-transformation',
      'archives-notary-1956',
      'archives-statuta-1957',
      'early-photo-panti-budaya',
      'early-photo-students-1957',
      'decree-sk-1961',
      'decree-lembaran-negara',
      'early-campus-pleburan',
      'history-masterplan-tembalang',
      'history-groundbreaking-tembalang',
      'history-widya-puraya',
      'archives-soekarno-1960',
      'history-rsnd',
      'history-waduk-undip',
      'achievement-global-rankings',
      'achievement-green-campus',
      'achievement-national-rankings',
    ],
  },
]

export interface SubRoomObstacle {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  minY?: number
  maxY?: number
}

export interface SubRoomDimensions {
  halfWidth: number
  length: number
  height: number
  zFront: number
  zBack: number
  spawnPosition: [number, number, number]
  bounds: {
    minX: number
    maxX: number
    minZ: number
    maxZ: number
  }
  obstacles?: SubRoomObstacle[]
}

/**
 * Menghitung dimensi ruangan sub-bab secara dinamis menyesuaikan ID ruang atau jumlah konten/arsip.
 * Khusus Ruang 01 (yayasan-pendiri) memakai proporsi Immersive Historical Exhibition Gallery (20m x 28m x 8.2m).
 */
export const ROOM05_COLUMN_Z_POSITIONS = [-11.4, -1.8, 9.1, 11.6] as const

export function computeSubRoomDimensions(
  totalItems: number,
  roomId?: Zone1RoomId,
): SubRoomDimensions {
  if (roomId === 'yayasan-pendiri') {
    const halfWidth = 10.0
    const length = 28.0
    const height = 8.2
    const zFront = length / 2
    const zBack = -length / 2
    return {
      halfWidth,
      length,
      height,
      zFront,
      zBack,
      spawnPosition: [0, EYE_HEIGHT, zFront - 2.6],
      bounds: {
        minX: -(halfWidth - 1.0),
        maxX: halfWidth - 1.0,
        minZ: zBack + 1.0,
        maxZ: zFront - 1.0,
      },
    }
  }

  if (roomId === 'penegerian-soekarno') {
    return {
      halfWidth: ROOM02_ENVELOPE.halfWidth,
      length: ROOM02_ENVELOPE.length,
      height: ROOM02_ENVELOPE.height,
      zFront: ROOM02_ENVELOPE.zFront,
      zBack: ROOM02_ENVELOPE.zBack,
      spawnPosition: ROOM02_ENVELOPE.spawnPosition,
      bounds: { ...ROOM02_ENVELOPE.bounds },
      obstacles: ROOM02_PLANNED_OBSTACLES,
    }
  }

  if (roomId === 'rektorat-pimpinan') {
    const halfWidth = 8.0
    const length = 24.0
    const height = 5.8
    const zFront = length / 2
    const zBack = -length / 2
    return {
      halfWidth,
      length,
      height,
      zFront,
      zBack,
      spawnPosition: [0, EYE_HEIGHT, zFront - 2.4],
      bounds: {
        minX: -(halfWidth - 0.9),
        maxX: halfWidth - 0.9,
        minZ: zBack + 0.9,
        maxZ: zFront - 0.9,
      },
    }
  }

  if (roomId === 'pembangunan-kampus') {
    const halfWidth = 11.5
    const length = 28.0
    const height = 6.6
    const zFront = length / 2
    const zBack = -length / 2
    const obstacles: SubRoomObstacle[] = [
      // 8 Kolom Korintus
      ...[-1, 1].flatMap((side) =>
        COLONNADE_Z_POSITIONS.map((cz) => ({
          minX: side * COLONNADE_X - COLUMN_OBSTACLE_HALF,
          maxX: side * COLONNADE_X + COLUMN_OBSTACLE_HALF,
          minZ: cz - COLUMN_OBSTACLE_HALF,
          maxZ: cz + COLUMN_OBSTACLE_HALF,
          maxY: COLUMN_TOTAL_HEIGHT,
        })),
      ),
      // 3 Pedestal Maket
      ...ROOM04_PEDESTAL_SPECS.map((p) => ({
        minX: -(PEDESTAL_BASE_HALF_X * p.scale),
        maxX: PEDESTAL_BASE_HALF_X * p.scale,
        minZ: p.z - PEDESTAL_BASE_HALF_Z * p.scale,
        maxZ: p.z + PEDESTAL_BASE_HALF_Z * p.scale,
        maxY: p.maxY,
      })),
      // 4 Bangku Galeri
      ...BENCH_X_POSITIONS.flatMap((bx) =>
        BENCH_Z_POSITIONS.map((bz) => ({
          minX: bx - BENCH_HALF_X,
          maxX: bx + BENCH_HALF_X,
          minZ: bz - BENCH_HALF_Z,
          maxZ: bz + BENCH_HALF_Z,
          maxY: 1.2,
        })),
      ),
    ]
    return {
      halfWidth,
      length,
      height,
      zFront,
      zBack,
      spawnPosition: [0, EYE_HEIGHT, zFront - 2.4],
      bounds: {
        minX: -(halfWidth - 0.9),
        maxX: halfWidth - 0.9,
        minZ: zBack + 0.9,
        maxZ: zFront - 0.9,
      },
      obstacles,
    }
  }

  if (roomId === 'muladi-dome') {
    const halfWidth = 11.0
    const length = 27.0
    const height = 6.6
    const zFront = length / 2
    const zBack = -length / 2
    const obstacles: SubRoomObstacle[] = [
      // 1. Vitrine & Pedestal Tengah Muladi Dome ([0, 0, -1.2], plinth 3.68m x 3.28m)
      { minX: -1.9, maxX: 1.9, minZ: -2.9, maxZ: 0.5, maxY: 2.2 },
      // 2. Sepasang Totem Informasi Sirkular ([±5.8, 0, 7.4], radius plinth ~1.36m)
      { minX: -7.2, maxX: -4.4, minZ: 6.0, maxZ: 8.8, maxY: 4.8 },
      { minX: 4.4, maxX: 7.2, minZ: 6.0, maxZ: 8.8, maxY: 4.8 },
      // 3. Empat Bangku Galeri ([±4.8, 0, -1.2] & [±4.8, 0, 4.2])
      { minX: -5.3, maxX: -4.3, minZ: -3.45, maxZ: 1.05, maxY: 1.2 },
      { minX: -5.3, maxX: -4.3, minZ: 1.95, maxZ: 6.45, maxY: 1.2 },
      { minX: 4.3, maxX: 5.3, minZ: -3.45, maxZ: 1.05, maxY: 1.2 },
      { minX: 4.3, maxX: 5.3, minZ: 1.95, maxZ: 6.45, maxY: 1.2 },
      // 4. Delapan Kolom Batu Semi-Menempel di Dinding Panjang (X = ±10.82)
      ...[-1, 1].flatMap((side) =>
        ROOM05_COLUMN_Z_POSITIONS.map((cz) => ({
          minX: side < 0 ? -11.0 : 10.55,
          maxX: side < 0 ? -10.55 : 11.0,
          minZ: cz - 0.35,
          maxZ: cz + 0.35,
          maxY: 5.8,
        })),
      ),
    ]
    return {
      halfWidth,
      length,
      height,
      zFront,
      zBack,
      spawnPosition: [0, EYE_HEIGHT, zFront - 2.4],
      bounds: {
        minX: -(halfWidth - 0.9),
        maxX: halfWidth - 0.9,
        minZ: zBack + 0.9,
        maxZ: zFront - 0.9,
      },
      obstacles,
    }
  }

  const perSideCount = Math.max(2, Math.ceil(totalItems / 2))
  const spacing = 3.2
  const length = Math.max(15, perSideCount * spacing + 7)
  const halfWidth = totalItems > 10 ? 6.8 : totalItems > 5 ? 6.0 : 5.4
  const height = 7.6
  const zFront = length / 2
  const zBack = -length / 2

  return {
    halfWidth,
    length,
    height,
    zFront,
    zBack,
    spawnPosition: [0, EYE_HEIGHT, zFront - 2.6],
    bounds: {
      minX: -(halfWidth - 0.9),
      maxX: halfWidth - 0.9,
      minZ: zBack + 0.9,
      maxZ: zFront - 0.9,
    },
  }
}

export function getRoomExhibits(portal: Zone1PortalDoor): {
  founders: Founder[]
  histories: HistoryExhibit[]
} {
  const allFounders = [...UNDIP_FOUNDERS_5, ...UNDIP_LEADERSHIP_13]
  const founders = portal.founderIds
    .map((id) => allFounders.find((f) => f.id === id))
    .filter((f): f is Founder => Boolean(f))

  const histories = portal.historyIds
    .map((id) => HISTORY_EXHIBITS.find((h) => h.id === id))
    .filter((h): h is HistoryExhibit => Boolean(h))

  return { founders, histories }
}
