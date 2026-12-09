import { MEZZANINE } from './atriumLayout'

export interface StairStepTransform {
  topY: number
  cx: number
  cz: number
  rotY: number
  t: number
  idx: number
  side: -1 | 1
}

export const STAIR_PARAMS = {
  stepsCount: 21,
  stairWidth: 3.2,
  treadDepth: 0.68,
  mezzanineTopY: MEZZANINE.walkY, // 4.94m
} as const

/**
 * Exact S-curve twin staircase step transform generator.
 * Matches ThirdPersonControls.tsx stair physics & SpatialWayfinding3D.tsx stairPoint() 1:1.
 */
export function computeAtriumStairSteps(): {
  leftSteps: StairStepTransform[]
  rightSteps: StairStepTransform[]
  allSteps: StairStepTransform[]
} {
  const { stepsCount, mezzanineTopY } = STAIR_PARAMS
  const leftSteps: StairStepTransform[] = []
  const rightSteps: StairStepTransform[] = []

  for (let i = 0; i < stepsCount; i++) {
    const t = i / (stepsCount - 1)
    const s = 0.5 - 0.5 * Math.cos(t * Math.PI)
    const topY = ((i + 1) / stepsCount) * mezzanineTopY
    const cz = -6.5 - 7.16 * t
    const dxDt = 6.5 * 0.5 * Math.PI * Math.sin(t * Math.PI)
    const angle = Math.atan2(dxDt, 7.16) * 0.65

    leftSteps.push({
      topY,
      cx: -6.5 - 6.5 * s,
      cz,
      rotY: angle,
      t,
      idx: i,
      side: -1,
    })

    rightSteps.push({
      topY,
      cx: 6.5 + 6.5 * s,
      cz,
      rotY: -angle,
      t,
      idx: i,
      side: 1,
    })
  }

  return {
    leftSteps,
    rightSteps,
    allSteps: [...leftSteps, ...rightSteps],
  }
}
