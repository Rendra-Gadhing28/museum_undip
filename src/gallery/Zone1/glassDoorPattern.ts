import * as THREE from 'three'
import { assetCache } from './cache'

export interface DecorativeGlassConfig {
  stripeWidth: number
  stripeSpacing: number
  stripeColor: string
  stripeOpacity: number
  curveHeight: number
  curvePosition: number
  gradientSoftness: number
  frostIntensity: number
  glassOpacity: number
  glassRoughness: number
  glassTint: string
}

/**
 * Centralized Phase 03 Decorative Frosted Glass & Gradient Stripe Parameters.
 * Tunable in one place without spreading hardcoded material values.
 */
export const GLASS_FROST_PATTERN_CONFIG: DecorativeGlassConfig = {
  stripeWidth: 5, // px on 1024px canvas (~15mm physical stripe)
  stripeSpacing: 14, // px interval on 1024px canvas (~42mm physical pitch)
  stripeColor: '#f3f2ed',
  stripeOpacity: 0.72,
  curveHeight: 0.74, // Peak height (0..1 of glass height)
  curvePosition: 0.76, // Asymmetric peak X along combined two-panel width (0..1)
  gradientSoftness: 0.12, // Soft vertical fade at top tip of each stripe
  frostIntensity: 0.55,
  glassOpacity: 0.36,
  glassRoughness: 0.34,
  glassTint: '#eef1ee',
}

/**
 * Centralized Phase 05 PBR Material Parameters for Glass Sliding Door.
 */
export const GLASS_DOOR_MATERIAL_CONFIG = {
  woodColor: '#e6d6bf',
  woodRoughness: 0.48,
  woodNormalIntensity: 0.38,
  woodAoIntensity: 0.42,
  woodEnvMapIntensity: 0.68,
  metalColor: '#282c33',
  metalRoughness: 0.3,
  metalness: 0.82,
  metalNormalIntensity: 0.3,
  metalEnvMapIntensity: 1.25,
  rubberColor: '#151618',
  rubberRoughness: 0.88,
  coveLightColor: '#fff4e4',
  coveLightEmissive: '#ffedd6',
  coveLightIntensity: 0.75,
  glassTransmission: 0, // Controlled via opacity + alphaMap for high R3F frame budget
  glassIor: 1.5,
  glassThickness: 0.012,
  glassRoughness: GLASS_FROST_PATTERN_CONFIG.glassRoughness,
  glassEnvMapIntensity: 1.15,
  frostedIntensity: GLASS_FROST_PATTERN_CONFIG.frostIntensity,
} as const

/**
 * Asymmetric organic architectural curve (0..1) across combined door width u in [0, 1].
 * Rises smoothly from left, peaks at `curvePosition`, and tapers gently toward the right edge.
 */
function evaluateAsymmetricCurve(
  u: number,
  curveHeight: number,
  curvePosition: number,
): number {
  const baseMin = 0.16
  const peak = Math.max(baseMin + 0.1, Math.min(0.92, curveHeight))
  if (u <= curvePosition) {
    const t = Math.max(0, Math.min(1, u / Math.max(0.05, curvePosition)))
    // Smooth asymmetric rise (organic ease-out-in)
    const s = t * t * (2.2 - 1.2 * t)
    return baseMin + (peak - baseMin) * s
  }
  const t = Math.max(0, Math.min(1, (u - curvePosition) / Math.max(0.05, 1 - curvePosition)))
  // Gentle architectural drop-off toward right edge
  const drop = 0.14 * (t * t * (3 - 2 * t))
  return peak - drop
}

function createFrostedStripeCanvas(cfg: DecorativeGlassConfig): HTMLCanvasElement {
  const w = 1024
  const h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  // Base frosted glass diffuse tint
  ctx.fillStyle = cfg.glassTint
  ctx.fillRect(0, 0, w, h)

  // Subtle vertical frost diffusion mist (stronger near mid/upper area)
  const frostGrad = ctx.createLinearGradient(0, h, 0, 0)
  frostGrad.addColorStop(0, `rgba(245, 246, 242, ${(0.08 * cfg.frostIntensity).toFixed(3)})`)
  frostGrad.addColorStop(0.55, `rgba(248, 248, 245, ${(0.22 * cfg.frostIntensity).toFixed(3)})`)
  frostGrad.addColorStop(1, `rgba(245, 246, 242, ${(0.14 * cfg.frostIntensity).toFixed(3)})`)
  ctx.fillStyle = frostGrad
  ctx.fillRect(0, 0, w, h)

  // Vertical stripes with asymmetric curved silhouette
  const stripeRgb = new THREE.Color(cfg.stripeColor)
  const r = Math.round(stripeRgb.r * 255)
  const g = Math.round(stripeRgb.g * 255)
  const b = Math.round(stripeRgb.b * 255)

  const pitch = Math.max(cfg.stripeWidth + 2, cfg.stripeSpacing)
  const halfW = cfg.stripeWidth / 2

  for (let cx = pitch * 0.5; cx < w; cx += pitch) {
    const u = cx / w
    const normH = evaluateAsymmetricCurve(u, cfg.curveHeight, cfg.curvePosition)
    const topY = h * (1 - normH)
    const fadePx = Math.max(12, h * cfg.gradientSoftness)
    const solidEndY = Math.min(h, topY + fadePx)

    const grad = ctx.createLinearGradient(0, h, 0, topY)
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${cfg.stripeOpacity.toFixed(3)})`)
    const solidStop = Math.max(0.01, Math.min(0.95, (h - solidEndY) / Math.max(1, h - topY)))
    grad.addColorStop(solidStop, `rgba(${r}, ${g}, ${b}, ${(cfg.stripeOpacity * 0.88).toFixed(3)})`)
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)

    ctx.fillStyle = grad
    ctx.fillRect(cx - halfW, topY, cfg.stripeWidth, h - topY)
  }

  return canvas
}

function createFrostedAlphaCanvas(cfg: DecorativeGlassConfig): HTMLCanvasElement {
  const w = 1024
  const h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  // Base frosted glass opacity (greyscale alphaMap: 0=transparent, 255=opaque)
  const baseByte = Math.round(THREE.MathUtils.clamp(cfg.glassOpacity, 0.08, 0.85) * 255)
  ctx.fillStyle = `rgb(${baseByte}, ${baseByte}, ${baseByte})`
  ctx.fillRect(0, 0, w, h)

  const pitch = Math.max(cfg.stripeWidth + 2, cfg.stripeSpacing)
  const halfW = cfg.stripeWidth / 2
  const peakAlpha = Math.min(0.92, cfg.glassOpacity + cfg.stripeOpacity * 0.52)
  const peakByte = Math.round(peakAlpha * 255)

  for (let cx = pitch * 0.5; cx < w; cx += pitch) {
    const u = cx / w
    const normH = evaluateAsymmetricCurve(u, cfg.curveHeight, cfg.curvePosition)
    const topY = h * (1 - normH)
    const fadePx = Math.max(12, h * cfg.gradientSoftness)
    const solidEndY = Math.min(h, topY + fadePx)

    const grad = ctx.createLinearGradient(0, h, 0, topY)
    grad.addColorStop(0, `rgba(${peakByte}, ${peakByte}, ${peakByte}, 1)`)
    const solidStop = Math.max(0.01, Math.min(0.95, (h - solidEndY) / Math.max(1, h - topY)))
    grad.addColorStop(solidStop, `rgba(${peakByte}, ${peakByte}, ${peakByte}, 0.85)`)
    grad.addColorStop(1, `rgba(${baseByte}, ${baseByte}, ${baseByte}, 0)`)

    ctx.fillStyle = grad
    ctx.fillRect(cx - halfW, topY, cfg.stripeWidth, h - topY)
  }

  return canvas
}

export function getPhase3DecorativeGlassMaterials(
  cfg: DecorativeGlassConfig = GLASS_FROST_PATTERN_CONFIG,
) {
  const leftGlass = assetCache.getMaterial('phase3-frosted-glass-left', () => {
    const colorCanvas = createFrostedStripeCanvas(cfg)
    const alphaCanvas = createFrostedAlphaCanvas(cfg)

    const colorTex = new THREE.CanvasTexture(colorCanvas)
    colorTex.colorSpace = THREE.SRGBColorSpace
    colorTex.repeat.set(0.5, 1)
    colorTex.offset.set(0, 0)
    colorTex.anisotropy = 8
    colorTex.needsUpdate = true

    const alphaTex = new THREE.CanvasTexture(alphaCanvas)
    alphaTex.repeat.set(0.5, 1)
    alphaTex.offset.set(0, 0)
    alphaTex.anisotropy = 8
    alphaTex.needsUpdate = true

    return new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      map: colorTex,
      alphaMap: alphaTex,
      transparent: true,
      roughness: cfg.glassRoughness,
      metalness: 0.05,
      reflectivity: 0.65,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
      ior: 1.5,
      envMapIntensity: GLASS_DOOR_MATERIAL_CONFIG.glassEnvMapIntensity,
      depthWrite: false,
    })
  })

  const rightGlass = assetCache.getMaterial('phase3-frosted-glass-right', () => {
    const colorCanvas = createFrostedStripeCanvas(cfg)
    const alphaCanvas = createFrostedAlphaCanvas(cfg)

    const colorTex = new THREE.CanvasTexture(colorCanvas)
    colorTex.colorSpace = THREE.SRGBColorSpace
    colorTex.repeat.set(0.5, 1)
    colorTex.offset.set(0.5, 0)
    colorTex.anisotropy = 8
    colorTex.needsUpdate = true

    const alphaTex = new THREE.CanvasTexture(alphaCanvas)
    alphaTex.repeat.set(0.5, 1)
    alphaTex.offset.set(0.5, 0)
    alphaTex.anisotropy = 8
    alphaTex.needsUpdate = true

    return new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      map: colorTex,
      alphaMap: alphaTex,
      transparent: true,
      roughness: cfg.glassRoughness,
      metalness: 0.05,
      reflectivity: 0.65,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
      ior: 1.5,
      envMapIntensity: GLASS_DOOR_MATERIAL_CONFIG.glassEnvMapIntensity,
      depthWrite: false,
    })
  })

  const archFrostedGlass = assetCache.getMaterial('phase3-frosted-glass-arch', () =>
    new THREE.MeshPhysicalMaterial({
      color: cfg.glassTint,
      transparent: true,
      opacity: cfg.glassOpacity,
      roughness: cfg.glassRoughness,
      metalness: 0.05,
      reflectivity: 0.65,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
      ior: 1.5,
      envMapIntensity: GLASS_DOOR_MATERIAL_CONFIG.glassEnvMapIntensity,
      depthWrite: false,
    }),
  )

  return { leftGlass, rightGlass, archFrostedGlass }
}
