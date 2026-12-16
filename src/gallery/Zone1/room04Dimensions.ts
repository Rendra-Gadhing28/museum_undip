/**
 * Dimensi arsitektur Ruang 4 (Ruang Widya Puraya / pembangunan-kampus).
 * Skala: 1 unit = 1 meter.
 * Ubah ROOM_HEIGHT sebagai konstanta tunggal untuk menyesuaikan tinggi ruang, drum, plafon, dan kubah.
 */
export const ROOM_WIDTH = 23.0
export const ROOM_LENGTH = 28.0
export const ROOM_HALF_WIDTH = ROOM_WIDTH / 2
export const ROOM_Z_FRONT = ROOM_LENGTH / 2
export const ROOM_Z_BACK = -ROOM_LENGTH / 2
export const ROOM_HEIGHT = 9.6

/** Tinggi referensi dinding lama (6.6m) untuk menjaga kerapatan UV/tiling tekstur plaster */
export const ROOM04_LEGACY_WALL_HEIGHT = 6.6
export const ROOM04_WALL_REPEAT: [number, number] = [
  6,
  Number((4 * (ROOM_HEIGHT / ROOM04_LEGACY_WALL_HEIGHT)).toFixed(3)),
]

/** Colonnade Korintus Emas (8 kolom lepas di sisi kiri & kanan) */
export const COLONNADE_X = 8.8
export const COLONNADE_Z_POSITIONS = [-12.0, -4.0, 4.0, 12.0] as const
export const COLUMN_BASE_HEIGHT = 0.35
export const COLUMN_SHAFT_HEIGHT = 4.3
export const COLUMN_CAPITAL_HEIGHT = 0.75
export const COLUMN_TOTAL_HEIGHT =
  COLUMN_BASE_HEIGHT + COLUMN_SHAFT_HEIGHT + COLUMN_CAPITAL_HEIGHT // 5.4 m
export const COLUMN_SHAFT_RADIUS_BOTTOM = 0.3
export const COLUMN_SHAFT_RADIUS_TOP = 0.27
export const COLUMN_FLUTE_COUNT = 16

/** Entablatur & Cornice Keliling (y = 5.4 s.d. 6.0) */
export const ENTABLATURE_BOTTOM_Y = COLUMN_TOTAL_HEIGHT // 5.4 m
export const ENTABLATURE_HEIGHT = 0.6
export const ENTABLATURE_TOP_Y = ENTABLATURE_BOTTOM_Y + ENTABLATURE_HEIGHT // 6.0 m
export const ENTABLATURE_DEPTH = 0.72
export const ENTABLATURE_LENGTH = ROOM_LENGTH - 0.16
export const CORNICE_PROJECTION = 0.14
export const CORNICE_BAND_HEIGHT = 0.14

/** Drum Berpilaster (y = 6.0 s.d. ROOM_HEIGHT) */
export const DRUM_BOTTOM_Y = ENTABLATURE_TOP_Y // 6.0 m
export const DRUM_TOP_Y = ROOM_HEIGHT // 9.6 m
export const DRUM_HEIGHT = DRUM_TOP_Y - DRUM_BOTTOM_Y // 3.6 m
export const PILASTER_WIDTH = 0.5
export const PILASTER_PROJECTION = 0.12
export const MOLDING_PROJECTION = 0.025
export const MOLDING_BAR_THICKNESS = 0.06

/** Plafon Berlubang, Kubah Dangkal, Oculus & Light Well */
export const DOME_BASE_Y = ROOM_HEIGHT // 9.6 m
export const DOME_RADIUS = 7.4
export const DOME_HEIGHT = 2.0
export const OCULUS_Y = DOME_BASE_Y + DOME_HEIGHT // 11.6 m
export const OCULUS_RADIUS = 2.0 // diameter 4.0 m
export const DOME_RIB_COUNT = 12
export const LIGHT_WELL_HEIGHT = 1.2
export const LIGHT_WELL_TOP_Y = OCULUS_Y + LIGHT_WELL_HEIGHT // 12.8 m

/** Cincin Lantai Emas (berpusat di 0, 0) */
export const FLOOR_RING_RADII = [3.2, 7.4] as const
export const FLOOR_RING_WIDTH = 0.06
export const FLOOR_RING_Y = 0.004

/** Footprint & konstanta obstacle Ruang 4 untuk collision AABB */
export const COLUMN_OBSTACLE_HALF = 0.4
export const PEDESTAL_BASE_HALF_X = 0.85
export const PEDESTAL_BASE_HALF_Z = 0.82
export const ROOM04_PEDESTAL_SPECS = [
  { z: 7.4, scale: 1.15, maxY: 2.2 },
  { z: 0.0, scale: 1.5, maxY: 2.8 },
  { z: -7.4, scale: 1.15, maxY: 2.2 },
] as const
export const BENCH_X_POSITIONS = [-5.4, 5.4] as const
export const BENCH_Z_POSITIONS = [-3.7, 3.7] as const
export const BENCH_HALF_X = 0.46
export const BENCH_HALF_Z = 1.2
