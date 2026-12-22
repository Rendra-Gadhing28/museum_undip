/**
 * The Museum Engine — Cinematic Intro Configuration & Palette
 *
 * Memperkenalkan Base Zone 1 beserta 5 pintu ruangan sub-bab secara berurutan
 * dengan sudut kamera yang mengarah halus ke setiap pintu dan penjelasan
 * ringkas-padat di pojok kiri bawah.
 */

import { EYE_HEIGHT, HALL, START_POSITION } from '../Zone1/layout'

export const INTRO_STORAGE_KEY = 'undip_cinematic_intro_seen'

export const CINEMATIC_PALETTE = {
  ink: '#09090B',
  inkPanel: 'rgba(9, 9, 11, 0.86)',
  paper: '#EDE6D6',
  accent: '#C8A25A',
  accentGlow: 'rgba(200, 162, 90, 0.35)',
  muted: '#8E877A',
  technical: '#5E9A93',
  technicalDim: 'rgba(94, 154, 147, 0.28)',
} as const

export type ChapterId =
  | 'prologue'
  | 'room1'
  | 'room2'
  | 'room3'
  | 'room4'
  | 'room5'
  | 'epilogue'

export interface ChapterConfig {
  id: ChapterId
  /** Nomor pintu (null untuk prolog/epilog, 1..5 untuk tiap pintu ruangan) */
  chapterNumber: number | null
  totalTechChapters: number
  title: string
  description: string
  telemetryLabel: string
  duration: number
  /** Titik kurva posisi kamera */
  cameraPoints: [number, number, number][]
  /** Titik kurva target pandang kamera (mengarah halus ke pintu) */
  lookAtPoints: [number, number, number][]
  fov: number
  reducedMotionPos: [number, number, number]
  reducedMotionLookAt: [number, number, number]
}

export const TOTAL_TECH_CHAPTERS = 5

const LEFT_DOOR_X = -(HALL.halfWidth - 0.04)
const RIGHT_DOOR_X = HALL.halfWidth - 0.04

export const CHAPTERS: ChapterConfig[] = [
  {
    id: 'prologue',
    chapterNumber: null,
    totalTechChapters: TOTAL_TECH_CHAPTERS,
    title: 'Atrium Diponegoro',
    description:
      'Gerbang sejarah Universitas Diponegoro — Bermartabat dan Bermanfaat.',
    telemetryLabel: 'BASE ZONE 1 • GRAND ATRIUM',
    duration: 5.0,
    cameraPoints: [
      [0, 9.6, -12.0],
      [0, 7.2, -4.0],
      [0, 4.2, 6.0],
      [0, 2.7, 15.5],
    ],
    lookAtPoints: [
      [0, 9.9, -21.88],
      [0, 7.0, -18.0],
      [0, 3.6, -2.0],
      [-8.0, 3.2, 16.0],
    ],
    fov: 54,
    reducedMotionPos: [0, 9.6, -12.0],
    reducedMotionLookAt: [0, 9.9, -21.88],
  },
  {
    id: 'room1',
    chapterNumber: 1,
    totalTechChapters: TOTAL_TECH_CHAPTERS,
    title: 'Gallery Prakarsa Undip For All',
    description:
      'Narasi berdirinya Undip, Akta Yayasan 1956, SK 1960, PP 1961, dan Prasasti The Founders.',
    telemetryLabel: 'GALLERY 01 • PRAKARSA & PENEGERIAN (1956–1961)',
    duration: 4.5,
    cameraPoints: [
      [0, 2.7, 15.5],
      [-5.5, 2.7, 17.5],
      [-10.5, 2.7, 19.0],
      [-13.8, 2.7, 20.0],
    ],
    lookAtPoints: [
      [-8.0, 3.2, 16.0],
      [-14.0, 3.6, 18.5],
      [LEFT_DOOR_X, 4.0, 19.5],
      [LEFT_DOOR_X, 4.2, 20.0],
    ],
    fov: 55,
    reducedMotionPos: [-13.8, 2.7, 20.0],
    reducedMotionLookAt: [LEFT_DOOR_X, 4.2, 20.0],
  },
  {
    id: 'room2',
    chapterNumber: 2,
    totalTechChapters: TOTAL_TECH_CHAPTERS,
    title: 'Gallery Patriotisme Diponegoro',
    description:
      'Nilai jujur, berani, adil serta amanat Presiden Soekarno pada peresmian 1960.',
    telemetryLabel: 'GALLERY 02 • PATRIOTISME & AMANAT SOEKARNO',
    duration: 4.8,
    cameraPoints: [
      [-13.8, 2.7, 20.0],
      [-4.0, 2.7, 16.0],
      [6.0, 2.7, 13.5],
      [13.8, 2.7, 12.0],
    ],
    lookAtPoints: [
      [LEFT_DOOR_X, 4.2, 20.0],
      [0, 3.2, 14.0],
      [RIGHT_DOOR_X, 4.0, 12.2],
      [RIGHT_DOOR_X, 4.2, 12.0],
    ],
    fov: 55,
    reducedMotionPos: [13.8, 2.7, 12.0],
    reducedMotionLookAt: [RIGHT_DOOR_X, 4.2, 12.0],
  },
  {
    id: 'room3',
    chapterNumber: 3,
    totalTechChapters: TOTAL_TECH_CHAPTERS,
    title: 'Gallery Dharma Kepemimpinan',
    description:
      'Jejak pengabdian para rektor dalam menjaga marwah Tri Dharma Perguruan Tinggi.',
    telemetryLabel: 'GALLERY 03 • KEPEMIMPINAN REKTOR',
    duration: 4.8,
    cameraPoints: [
      [13.8, 2.7, 12.0],
      [4.0, 2.7, 8.0],
      [-6.0, 2.7, 5.5],
      [-13.8, 2.7, 4.0],
    ],
    lookAtPoints: [
      [RIGHT_DOOR_X, 4.2, 12.0],
      [0, 3.2, 6.0],
      [LEFT_DOOR_X, 4.0, 4.2],
      [LEFT_DOOR_X, 4.2, 4.0],
    ],
    fov: 55,
    reducedMotionPos: [-13.8, 2.7, 4.0],
    reducedMotionLookAt: [LEFT_DOOR_X, 4.2, 4.0],
  },
  {
    id: 'room4',
    chapterNumber: 4,
    totalTechChapters: TOTAL_TECH_CHAPTERS,
    title: 'Gallery Widya Puraya',
    description:
      'Maket ikonik dan transformasi kawasan kampus dari Pleburan hingga Tembalang.',
    telemetryLabel: 'GALLERY 04 • PLEBURAN–TEMBALANG',
    duration: 4.8,
    cameraPoints: [
      [-13.8, 2.7, 4.0],
      [-4.0, 2.7, 0.0],
      [6.0, 2.7, -2.5],
      [13.8, 2.7, -4.0],
    ],
    lookAtPoints: [
      [LEFT_DOOR_X, 4.2, 4.0],
      [0, 3.2, -2.0],
      [RIGHT_DOOR_X, 4.0, -3.8],
      [RIGHT_DOOR_X, 4.2, -4.0],
    ],
    fov: 55,
    reducedMotionPos: [13.8, 2.7, -4.0],
    reducedMotionLookAt: [RIGHT_DOOR_X, 4.2, -4.0],
  },
  {
    id: 'room5',
    chapterNumber: 5,
    totalTechChapters: TOTAL_TECH_CHAPTERS,
    title: 'Gallery Puncak Jaya Wijaya',
    description:
      'Pencapaian puncak, Muladi Dome, dan prestasi Undip tingkat nasional hingga internasional.',
    telemetryLabel: 'GALLERY 05 • BALKON MEZZANINE LANTAI 2',
    duration: 5.4,
    cameraPoints: [
      [13.8, 2.7, -4.0],
      [4.0, 4.6, -9.5],
      [-6.0, 6.4, -14.5],
      [-11.2, 7.0, -18.0],
    ],
    lookAtPoints: [
      [RIGHT_DOOR_X, 4.2, -4.0],
      [-4.0, 5.2, -10.5],
      [LEFT_DOOR_X, 6.4, -15.5],
      [LEFT_DOOR_X, 6.8, -18.0],
    ],
    fov: 55,
    reducedMotionPos: [-11.2, 7.0, -18.0],
    reducedMotionLookAt: [LEFT_DOOR_X, 6.8, -18.0],
  },
  {
    id: 'epilogue',
    chapterNumber: null,
    totalTechChapters: TOTAL_TECH_CHAPTERS,
    title: 'Memasuki Gallery Pameran',
    description:
      'Menyusuri diorama sejarah dari Gallery 01 hingga Gallery 05 secara sinematik.',
    telemetryLabel: 'TUR GALLERY 01–05 • MULAI',
    duration: 3.6,
    cameraPoints: [
      [-11.2, 7.0, -18.0],
      [-5.5, 6.2, -10.0],
      [-1.0, 3.6, 2.0],
      [START_POSITION[0], EYE_HEIGHT, START_POSITION[2]],
    ],
    lookAtPoints: [
      [LEFT_DOOR_X, 6.8, -18.0],
      [0, 5.0, -8.0],
      [0, 2.4, -2.0],
      [0, EYE_HEIGHT, -8.0],
    ],
    fov: 56,
    reducedMotionPos: [START_POSITION[0], EYE_HEIGHT, START_POSITION[2]],
    reducedMotionLookAt: [0, EYE_HEIGHT, -8.0],
  },
]

export const TOTAL_INTRO_DURATION = CHAPTERS.reduce((sum, c) => sum + c.duration, 0)
