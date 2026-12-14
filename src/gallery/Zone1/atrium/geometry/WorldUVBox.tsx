import { useMemo } from 'react'
import { boxWithWorldUV } from './uvUtils'

/**
 * Drop-in R3F geometry component replacing <boxGeometry> with world-meter UV-projected boxes.
 */
export function WorldUVBox({
  args,
  metersPerTile = 2.5,
}: {
  args: [number, number, number]
  metersPerTile?: number
}) {
  const [w, h, d] = args
  const geom = useMemo(
    () => boxWithWorldUV(w, h, d, metersPerTile),
    [w, h, d, metersPerTile],
  )
  return <primitive object={geom} attach="geometry" />
}
