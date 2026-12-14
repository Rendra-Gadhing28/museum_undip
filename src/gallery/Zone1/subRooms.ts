import type { Founder, HistoryExhibit } from './data/exhibits'
import { HISTORY_EXHIBITS, UNDIP_FOUNDERS_5, UNDIP_LEADERSHIP_13 } from './data/exhibits'
import { EYE_HEIGHT, HALL } from './layout'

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
    doorNumber: 'RUANG 01',
    title: 'Ruang Prakarsa Undip For All',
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
    doorNumber: 'RUANG 02',
    title: 'Ruang Patriotisme Diponegoro',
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
    doorNumber: 'RUANG 03',
    title: 'Ruang Dharma Kepemimpinan',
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
    doorNumber: 'RUANG 04',
    title: 'Ruang Widya Puraya',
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
    doorNumber: 'RUANG 05',
    title: 'Ruang Puncak Jaya Wijaya',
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
    const halfWidth = 11.0
    const length = 28.0
    const height = 6.8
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

  if (roomId === 'muladi-dome') {
    const halfWidth = 11.0
    const length = 27.0
    const height = 6.6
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
