/**
 * Architectural dimensions (meters, Three.js world scale) for GlassDisplayCabinet.
 * Kept in a dedicated leaf module to prevent circular imports between
 * GlassDisplayCabinet, glassCabinetCamera, and GlassCabinetExhibitionCollection.
 */
export const GLASS_CABINET_DIMS = {
  width: 3.0,
  height: 4.0,
  depth: 0.62,
  plinthHeight: 0.16,
  plinthCoreHeight: 0.148,
  shadowGapHeight: 0.012,
  deckThickness: 0.022,
  frameThickness: 0.028,
  headerHeight: 0.048,
  doorFrameWidth: 0.022,
  glassThickness: 0.012,
  shelfThickness: 0.022,
  shelfWidth: 2.88,
  shelfDepth: 0.48,
  shelfYPositions: [0.78, 1.4, 2.02, 2.64, 3.26] as const,
  bayCount: 4,
  panelClearance: 0.002,
} as const

/**
 * Returns the local Y coordinate of the top surface of Shelf 01..05 (0-indexed: 0..4).
 */
export function getGlassCabinetShelfTopY(shelfIndex: 0 | 1 | 2 | 3 | 4): number {
  return GLASS_CABINET_DIMS.shelfYPositions[shelfIndex] + GLASS_CABINET_DIMS.shelfThickness / 2
}
