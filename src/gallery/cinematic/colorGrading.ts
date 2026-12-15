/**
 * CinematicColorGradeProfile — Warm Soft Documentary Color & HSL Configuration
 *
 * Adjustable starting-point profiles per room. Applied in linear space
 * before OutputPass (ACESFilmicToneMapping + SRGBColorSpace) to prevent
 * double tone mapping and color-space inconsistencies.
 */

import type { Zone1RoomId } from '../Zone1/subRooms'

export interface CinematicColorGradeProfile {
  roomId: Zone1RoomId
  label: string
  /** Subtle warm temperature shift (+0.015 .. +0.035) */
  temperature: number
  /** Gentle toe lift for readable neutral shadows (0.006 .. 0.016) */
  shadowLift: number
  /** Soft highlight roll-off compression (0.10 .. 0.22) */
  highlightSoftness: number
  /** Global saturation multiplier (< 1.0 for documentary restraint) */
  globalSaturation: number
  /** Targeted HSL saturation multiplier for yellow/gold hues (45°-70°) */
  yellowSaturation: number
  /** Targeted HSL saturation multiplier for orange/wood/skin hues (15°-45°) */
  orangeSaturation: number
  /** Targeted HSL saturation multiplier for navy/blue hues (195°-245°) */
  blueSaturation: number
}

export const DEFAULT_WARM_SOFT_GRADE: Omit<CinematicColorGradeProfile, 'roomId' | 'label'> = {
  temperature: 0.022,
  shadowLift: 0.01,
  highlightSoftness: 0.14,
  globalSaturation: 0.94,
  yellowSaturation: 0.84,
  orangeSaturation: 0.95,
  blueSaturation: 0.96,
}

export const CINEMATIC_GRADE_PROFILES: Record<Zone1RoomId, CinematicColorGradeProfile> = {
  'yayasan-pendiri': {
    roomId: 'yayasan-pendiri',
    label: 'Warm Soft — Classical Ivory & Brass',
    ...DEFAULT_WARM_SOFT_GRADE,
    temperature: 0.022,
    yellowSaturation: 0.82,
  },
  'penegerian-soekarno': {
    roomId: 'penegerian-soekarno',
    label: 'Warm Soft — Walnut, Navy & Glass',
    ...DEFAULT_WARM_SOFT_GRADE,
    temperature: 0.02,
    shadowLift: 0.012,
    orangeSaturation: 0.94,
  },
  'rektorat-pimpinan': {
    roomId: 'rektorat-pimpinan',
    label: 'Warm Soft — Portrait Skin & Parquet',
    ...DEFAULT_WARM_SOFT_GRADE,
    temperature: 0.018,
    orangeSaturation: 0.96, // Skin-tone-compatible portrait handling
    yellowSaturation: 0.85,
  },
  'pembangunan-kampus': {
    roomId: 'pembangunan-kampus',
    label: 'Warm Soft — Bright Ivory & White Maquette',
    ...DEFAULT_WARM_SOFT_GRADE,
    temperature: 0.015,
    shadowLift: 0.008,
    highlightSoftness: 0.2, // Extra highlight roll-off for #fafafa maquettes
  },
  'muladi-dome': {
    roomId: 'muladi-dome',
    label: 'Warm Soft — Contemporary Stone & LED',
    ...DEFAULT_WARM_SOFT_GRADE,
    temperature: 0.02,
    blueSaturation: 0.94, // Tames cool LED/screen accents cleanly
    highlightSoftness: 0.16,
  },
}
