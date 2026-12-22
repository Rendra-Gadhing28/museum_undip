import * as THREE from 'three'
import { GLASS_CABINET_DIMS } from './glassCabinetConfig'

export type CabinetCameraPresetId =
  | 'front'
  | 'threeQuarterLeft'
  | 'threeQuarterRight'
  | 'wideContext'
  | 'detailFrameGlass'
  | 'detailWalnutLedShelf'
  | 'detailExhibition'

export interface CabinetCameraPresetSpec {
  id: CabinetCameraPresetId
  label: string
  /** Target point in cabinet local space [x, y, z] */
  localTarget: [number, number, number]
  /** Base horizontal azimuth offset in degrees from cabinet +Z front normal */
  azimuthDeg: number
  /** Subtle vertical offset from target Y (meters) */
  verticalOffsetM: number
  /** Framing subject width & height (meters) used to compute optical distance */
  subjectWidth: number
  subjectHeight: number
  /** Margin multiplier (> 1.0 leaves architectural breathing room) */
  marginFactor: number
  /** Recommended architectural focal length (mm on 35mm full-frame) */
  recommendedFocalMm: number
}

export const GLASS_CABINET_CAMERA_PRESETS: Record<CabinetCameraPresetId, CabinetCameraPresetSpec> = {
  front: {
    id: 'front',
    label: 'Straight-On Front View',
    localTarget: [0, GLASS_CABINET_DIMS.height * 0.49, 0],
    azimuthDeg: 0,
    verticalOffsetM: 0,
    subjectWidth: GLASS_CABINET_DIMS.width,
    subjectHeight: GLASS_CABINET_DIMS.height,
    marginFactor: 1.18,
    recommendedFocalMm: 35,
  },
  threeQuarterLeft: {
    id: 'threeQuarterLeft',
    label: 'Left Three-Quarter View',
    localTarget: [0, GLASS_CABINET_DIMS.height * 0.49, 0],
    azimuthDeg: -22,
    verticalOffsetM: -0.05,
    subjectWidth: GLASS_CABINET_DIMS.width,
    subjectHeight: GLASS_CABINET_DIMS.height,
    marginFactor: 1.22,
    recommendedFocalMm: 35,
  },
  threeQuarterRight: {
    id: 'threeQuarterRight',
    label: 'Right Three-Quarter View',
    localTarget: [0, GLASS_CABINET_DIMS.height * 0.49, 0],
    azimuthDeg: 22,
    verticalOffsetM: -0.05,
    subjectWidth: GLASS_CABINET_DIMS.width,
    subjectHeight: GLASS_CABINET_DIMS.height,
    marginFactor: 1.22,
    recommendedFocalMm: 35,
  },
  wideContext: {
    id: 'wideContext',
    label: 'Wide Museum Context',
    localTarget: [0, GLASS_CABINET_DIMS.height * 0.5, 0],
    azimuthDeg: -14,
    verticalOffsetM: -0.1,
    subjectWidth: GLASS_CABINET_DIMS.width * 1.45,
    subjectHeight: GLASS_CABINET_DIMS.height * 1.35,
    marginFactor: 1.15,
    recommendedFocalMm: 28,
  },
  detailFrameGlass: {
    id: 'detailFrameGlass',
    label: 'Close-Up Frame, Gasket & Glass',
    localTarget: [-0.736, 2.02, 0.28],
    azimuthDeg: 26,
    verticalOffsetM: 0.04,
    subjectWidth: 0.7,
    subjectHeight: 0.9,
    marginFactor: 1.25,
    recommendedFocalMm: 50,
  },
  detailWalnutLedShelf: {
    id: 'detailWalnutLedShelf',
    label: 'Close-Up Walnut, Warm LED & Shelf',
    localTarget: [0.368, 2.02, -0.04],
    azimuthDeg: -16,
    verticalOffsetM: 0.06,
    subjectWidth: 0.9,
    subjectHeight: 0.95,
    marginFactor: 1.22,
    recommendedFocalMm: 50,
  },
  detailExhibition: {
    id: 'detailExhibition',
    label: 'Close-Up Institutional Exhibition Objects',
    localTarget: [0.368, 2.15, 0.02],
    azimuthDeg: 8,
    verticalOffsetM: 0.04,
    subjectWidth: 0.85,
    subjectHeight: 0.85,
    marginFactor: 1.2,
    recommendedFocalMm: 50,
  },
}

/**
 * Computes optical camera distance so both subjectWidth and subjectHeight fit
 * cleanly inside the given vertical FOV and viewport aspect ratio.
 */
export function computeResponsiveCabinetDistance(
  subjectWidth: number,
  subjectHeight: number,
  verticalFovDeg: number,
  aspect: number,
  marginFactor = 1.18,
): number {
  const safeAspect = Math.max(0.45, aspect)
  const halfVFovRad = THREE.MathUtils.degToRad(verticalFovDeg * 0.5)
  const tanV = Math.max(0.1, Math.tan(halfVFovRad))
  const tanH = tanV * safeAspect

  const distV = (subjectHeight * 0.5 * marginFactor) / tanV
  const distH = (subjectWidth * 0.5 * marginFactor) / tanH
  return Number(Math.max(distV, distH, 0.9).toFixed(3))
}

/**
 * Computes a world-space camera pose (position & lookAt) for any cabinet presentation preset,
 * preserving level architectural verticals and avoiding wall/glass clipping.
 */
export function computeCabinetPresentationPose(
  cabinetPosition: [number, number, number],
  cabinetRotationY: number,
  presetId: CabinetCameraPresetId,
  verticalFovDeg = 56,
  aspect = 16 / 9,
): { position: THREE.Vector3; lookAt: THREE.Vector3; distance: number } {
  const spec = GLASS_CABINET_CAMERA_PRESETS[presetId]
  const dist = computeResponsiveCabinetDistance(
    spec.subjectWidth,
    spec.subjectHeight,
    verticalFovDeg,
    aspect,
    spec.marginFactor,
  )

  const rotQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), cabinetRotationY)
  const origin = new THREE.Vector3(...cabinetPosition)

  const lookAt = new THREE.Vector3(...spec.localTarget).applyQuaternion(rotQuat).add(origin)

  const azRad = THREE.MathUtils.degToRad(spec.azimuthDeg)
  const localDir = new THREE.Vector3(Math.sin(azRad), 0, Math.cos(azRad)).normalize()
  const worldDir = localDir.applyQuaternion(rotQuat)

  const position = lookAt.clone().addScaledVector(worldDir, dist)
  position.y = Math.max(0.85, position.y + spec.verticalOffsetM)

  return { position, lookAt, distance: dist }
}
