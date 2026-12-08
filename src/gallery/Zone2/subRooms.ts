import { ZONE2_EYE_HEIGHT, ZONE2_HALL } from './layout'
import { ALL_ZONE2_EXHIBITS } from './data/zone2Exhibits'
import type { Zone2Exhibit } from './types'

export type Zone2RoomId =
  | 'fakultas-perintis'
  | 'fakultas-ekspansi'
  | 'transformasi-kampus'
  | 'riset-inovasi'
  | 'pengabdian-reputasi'

export interface Zone2PortalDoor {
  id: Zone2RoomId
  doorNumber: string
  title: string
  subtitle: string
  wall: 'left' | 'right' | 'back'
  position: [number, number, number]
  rotationY: number
  returnPosition: [number, number, number]
  exhibitIds: string[]
}

/**
 * 5 Historical Gallery Portals — Symmetrical Layout in Zone 2 Base Zone:
 * - Left Wall (x = -12.0): Ruang 01 (z = 4.2) & Ruang 02 (z = -4.2)
 * - Right Wall (x = +12.0): Ruang 03 (z = 4.2) & Ruang 04 (z = -4.2)
 * - Rear Feature Wall (z = -10.0): Ruang 05 (x = 0)
 */
export const ZONE2_PORTAL_DOORS: Zone2PortalDoor[] = [
  {
    id: 'fakultas-perintis',
    doorNumber: 'RUANG 01',
    title: 'Fakultas Perintis',
    subtitle: 'FH • FEB • FT • FK (1957–1961)',
    wall: 'left',
    position: [-(ZONE2_HALL.halfWidth - 0.06), 0, 4.2],
    rotationY: Math.PI / 2,
    returnPosition: [-(ZONE2_HALL.halfWidth - 2.6), ZONE2_EYE_HEIGHT, 4.2],
    exhibitIds: ['faculty-law', 'faculty-feb', 'faculty-ft', 'faculty-fk'],
  },
  {
    id: 'fakultas-ekspansi',
    doorNumber: 'RUANG 02',
    title: 'Ekspansi Keilmuan',
    subtitle: 'FPP • FIB • FISIP • FPIK • FSM • FKM • FPsi',
    wall: 'left',
    position: [-(ZONE2_HALL.halfWidth - 0.06), 0, -4.2],
    rotationY: Math.PI / 2,
    returnPosition: [-(ZONE2_HALL.halfWidth - 2.6), ZONE2_EYE_HEIGHT, -4.2],
    exhibitIds: [
      'faculty-fpp',
      'faculty-fib',
      'faculty-fisip',
      'faculty-fpik',
      'faculty-fsm',
      'faculty-fkm',
      'faculty-fpsi',
    ],
  },
  {
    id: 'transformasi-kampus',
    doorNumber: 'RUANG 03',
    title: 'Transformasi Kampus',
    subtitle: 'Pleburan • Tembalang • Jepara',
    wall: 'right',
    position: [ZONE2_HALL.halfWidth - 0.06, 0, 4.2],
    rotationY: -Math.PI / 2,
    returnPosition: [ZONE2_HALL.halfWidth - 2.6, ZONE2_EYE_HEIGHT, 4.2],
    exhibitIds: ['transform-pleburan', 'transform-tembalang', 'transform-jepara'],
  },
  {
    id: 'riset-inovasi',
    doorNumber: 'RUANG 04',
    title: 'Riset & Inovasi',
    subtitle: 'PIP Bina Kelautan & Hilirisasi Paten',
    wall: 'right',
    position: [ZONE2_HALL.halfWidth - 0.06, 0, -4.2],
    rotationY: -Math.PI / 2,
    returnPosition: [ZONE2_HALL.halfWidth - 2.6, ZONE2_EYE_HEIGHT, -4.2],
    exhibitIds: ['research-pip-kelautan', 'research-paten-inovasi'],
  },
  {
    id: 'pengabdian-reputasi',
    doorNumber: 'RUANG 05',
    title: 'Pengabdian & Reputasi',
    subtitle: 'KKN Tematik 3T & Peringkat Global',
    wall: 'back',
    position: [0, 0, ZONE2_HALL.zBack + 0.06],
    rotationY: 0,
    returnPosition: [0, ZONE2_EYE_HEIGHT, ZONE2_HALL.zBack + 2.6],
    exhibitIds: ['achieve-kkn-tematik', 'achieve-reputasi-global'],
  },
]

export interface Zone2SubRoomDimensions {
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
}

/**
 * Computes comfortable, proportional sub-room dimensions based on roomId & exhibit count.
 * Room 03 (Transformasi Kampus) gets extra width/length to house CampusTransformationDiorama.
 */
export function computeZone2SubRoomDimensions(
  exhibitCount: number,
  roomId: Zone2RoomId,
): Zone2SubRoomDimensions {
  const halfWidth = roomId === 'transformasi-kampus' ? 8.0 : 6.8
  const pairs = Math.ceil(Math.max(2, exhibitCount) / 2)
  const minLength = roomId === 'transformasi-kampus' ? 16.0 : 14.0
  const length = Math.max(minLength, pairs * 4.4 + 6.0)
  const height = 6.8
  const zFront = length / 2
  const zBack = -length / 2

  return {
    halfWidth,
    length,
    height,
    zFront,
    zBack,
    spawnPosition: [0, ZONE2_EYE_HEIGHT, zFront - 2.6],
    bounds: {
      minX: -(halfWidth - 1.1),
      maxX: halfWidth - 1.1,
      minZ: zBack + 1.2,
      maxZ: zFront - 1.2,
    },
  }
}

/**
 * Resolves verified exhibits for a given Zone 2 portal door.
 */
export function getZone2RoomExhibits(portal: Zone2PortalDoor): Zone2Exhibit[] {
  return portal.exhibitIds
    .map((id) => ALL_ZONE2_EXHIBITS.find((e) => e.id === id))
    .filter((e): e is Zone2Exhibit => Boolean(e))
}
