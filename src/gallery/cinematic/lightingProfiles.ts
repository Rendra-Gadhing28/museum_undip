/**
 * CinematicLightingProfile — Isolated Warm Soft Lighting Presets (Rooms 1-5)
 *
 * Designed exclusively for temporary cinematic playback:
 * - Warm ivory highlights, natural beige surfaces, neutral shadow floor
 * - Zero duplicate shadow maps (all temporary lights have castShadow = false)
 * - Restrained intensities to prevent overexposing marble, parchment, or glass
 * - Scales cleanly across High, Medium, and Low graphics presets
 */

import type { Zone1RoomId } from '../Zone1/subRooms'

export interface CinematicLightingProfile {
  roomId: Zone1RoomId
  label: string
  ambientColor: string
  ambientIntensity: number
  hemiSkyColor: string
  hemiGroundColor: string
  hemiIntensity: number
  keyPosition: [number, number, number]
  keyTarget: [number, number, number]
  keyColor: string
  keyIntensity: number
  accentPosition: [number, number, number]
  accentTarget: [number, number, number]
  accentColor: string
  accentIntensity: number
  accentAngle: number
  accentPenumbra: number
  /** Small temporary exposure trim (restored on cinematic exit) */
  exposureDelta: number
}

export const CINEMATIC_LIGHTING_PROFILES: Record<Zone1RoomId, CinematicLightingProfile> = {
  'yayasan-pendiri': {
    roomId: 'yayasan-pendiri',
    label: 'Warm Soft — Grand Classical Hall',
    ambientColor: '#faf4ea',
    ambientIntensity: 0.14,
    hemiSkyColor: '#fffaf0',
    hemiGroundColor: '#5c626e',
    hemiIntensity: 0.22,
    keyPosition: [-5.0, 7.2, 6.0],
    keyTarget: [0, 2.4, -4.0],
    keyColor: '#fff5e4',
    keyIntensity: 0.28,
    accentPosition: [4.2, 6.8, 1.5],
    accentTarget: [9.54, 3.0, 0],
    accentColor: '#fff0d8',
    accentIntensity: 4.5,
    accentAngle: 0.55,
    accentPenumbra: 0.85,
    exposureDelta: -0.02,
  },
  'penegerian-soekarno': {
    roomId: 'penegerian-soekarno',
    label: 'Warm Soft — Heritage Archive & Monument',
    ambientColor: '#f7f0e4',
    ambientIntensity: 0.15,
    hemiSkyColor: '#fff8ec',
    hemiGroundColor: '#525866',
    hemiIntensity: 0.2,
    keyPosition: [4.5, 6.0, 4.0],
    keyTarget: [0, 2.0, -10.0],
    keyColor: '#fff3de',
    keyIntensity: 0.26,
    accentPosition: [0, 5.8, -6.5],
    accentTarget: [0, 2.2, -12.0],
    accentColor: '#ffefd6',
    accentIntensity: 4.8,
    accentAngle: 0.52,
    accentPenumbra: 0.82,
    exposureDelta: 0.0,
  },
  'rektorat-pimpinan': {
    roomId: 'rektorat-pimpinan',
    label: 'Warm Soft — Portrait Colonnade',
    ambientColor: '#faf3e8',
    ambientIntensity: 0.14,
    hemiSkyColor: '#fff9ef',
    hemiGroundColor: '#565d6b',
    hemiIntensity: 0.2,
    keyPosition: [-3.5, 5.2, 5.0],
    keyTarget: [3.0, 2.2, -2.0],
    keyColor: '#fff4e2',
    keyIntensity: 0.25,
    accentPosition: [0, 5.1, -3.5],
    accentTarget: [0, 1.5, -7.6],
    accentColor: '#fff1da',
    accentIntensity: 3.8,
    accentAngle: 0.58,
    accentPenumbra: 0.85,
    exposureDelta: -0.02,
  },
  'pembangunan-kampus': {
    roomId: 'pembangunan-kampus',
    label: 'Warm Soft — Architectural Daylight Study',
    ambientColor: '#fbf7ef',
    ambientIntensity: 0.1,
    hemiSkyColor: '#fffcf5',
    hemiGroundColor: '#6b6862',
    hemiIntensity: 0.16,
    keyPosition: [5.5, 6.0, 5.5],
    keyTarget: [0, 1.2, 0],
    keyColor: '#fff8ec',
    keyIntensity: 0.22,
    accentPosition: [-3.2, 5.6, 3.2],
    accentTarget: [0, 1.25, 0],
    accentColor: '#fff5e4',
    accentIntensity: 3.4,
    accentAngle: 0.5,
    accentPenumbra: 0.88,
    exposureDelta: -0.05, // Protects #fafafa maquettes & glass from overexposure
  },
  'muladi-dome': {
    roomId: 'muladi-dome',
    label: 'Warm Soft — Contemporary Rotunda Finale',
    ambientColor: '#f8f2e8',
    ambientIntensity: 0.14,
    hemiSkyColor: '#fffaf2',
    hemiGroundColor: '#555b68',
    hemiIntensity: 0.2,
    keyPosition: [-4.5, 5.8, 5.0],
    keyTarget: [0, 1.4, -1.2],
    keyColor: '#fff4e4',
    keyIntensity: 0.26,
    accentPosition: [2.6, 5.5, 2.4],
    accentTarget: [0, 1.25, -1.2],
    accentColor: '#fff2dc',
    accentIntensity: 4.2,
    accentAngle: 0.52,
    accentPenumbra: 0.84,
    exposureDelta: -0.02,
  },
}
