import { useMemo } from 'react'
import { assetCache } from '../cache'
import { AISLE, HALL, HALL_CENTER_Z, HALL_LENGTH, MEZZANINE, VAULT } from './atriumLayout'
import { createLaurelMedallionGeometry } from './geometry/ornaments'
import { getAtriumPBRMaterials } from './materials'

/**
 * Detailed Classical Wall Composition:
 * - Stepped travertine plinth + recessed marble wainscoting panels + profiled dado cap
 * - Engaged fluted pilasters on bay lines with bases & capitals
 * - Recessed framed wall bays with variation (Entrance/Gallery bays vs Portal bays)
 * - Upper aisle blind-arcade arches & framed panels (y = 9.0 -> 14.5m)
 * - Monumental Front Entrance Portal (|x| <= 3.3m, clearing MuseumClock at x=-4.2)
 * - Back Wall classical aedicule strictly outside PROTECTED_BOARD_BOX
 */
export function ClassicalWallPanel({ isLowQuality = false }: { isLowQuality?: boolean }) {
  const mats = useMemo(() => {
    const pbr = getAtriumPBRMaterials()
    return {
      wallField: pbr.limestoneWall,
      wainscot: pbr.marbleAccent,
      wainscotInset: pbr.marblePedestal,
      plinth: pbr.marblePedestal,
      trimStone: pbr.limestoneTrim,
      recessField: pbr.plasterWallRecess,
      bronze: pbr.bronzeDark,
      walnut: pbr.walnutWood,
    }
  }, [])

  const medallionGeom = useMemo(
    () => assetCache.getGeometry('p2-wall-medallion', () => createLaurelMedallionGeometry(0.46)),
    [],
  )

  const wallPilasterZs = [32.0, 24.0, 16.0, 8.0, 0.0, -8.0, -14.0, -21.6]
  // Non-door lower bays on side walls (clearing Bookshelves at z = 10.0..13.0)
  const sideRecessBayZs = [28.0, 20.0]
  // Upper aisle blind-arcade bay centers (y = 9.0 -> 14.5m)
  const upperBayZs = [28.0, 20.0, 12.0, 4.0, -4.0]

  return (
    <group name="ClassicalWallPanel">
      {/* =================================================================
          1. SIDE WALLS (x = ±22.5): WAINSCOT, PILASTERS, RECESSED BAYS
          ================================================================= */}
      {[-1, 1].map((side) => {
        const wallX = side * HALL.halfWidth
        const inward = -side // points toward hall center
        const faceRotY = side === -1 ? Math.PI / 2 : -Math.PI / 2

        return (
          <group key={`cwall-${side}`}>
            {/* Base Plinth & Dado Wainscoting (0 -> 1.15m) */}
            <mesh position={[wallX + inward * 0.06, 0.13, HALL_CENTER_Z]} receiveShadow material={mats.plinth}>
              <boxGeometry args={[0.12, 0.26, HALL_LENGTH]} />
            </mesh>
            <mesh position={[wallX, 0.62, HALL_CENTER_Z]} rotation={[0, faceRotY, 0]} receiveShadow material={mats.wainscot}>
              <planeGeometry args={[HALL_LENGTH, 0.96]} />
            </mesh>
            {/* Molded Dado Cap Rail */}
            <mesh position={[wallX + inward * 0.07, 1.14, HALL_CENTER_Z]} castShadow receiveShadow material={mats.trimStone}>
              <boxGeometry args={[0.14, 0.10, HALL_LENGTH]} />
            </mesh>

            {/* Main Upper Ashlar Field (1.15 -> 14.5m) */}
            <mesh
              position={[wallX, 1.15 + (HALL.height - 1.15) / 2, HALL_CENTER_Z]}
              rotation={[0, faceRotY, 0]}
              receiveShadow
              material={mats.wallField}
            >
              <planeGeometry args={[HALL_LENGTH, HALL.height - 1.15]} />
            </mesh>

            {/* Stringcourse Band at Mezzanine/Loggia Level (y = 9.0m) */}
            <mesh position={[wallX + inward * 0.08, AISLE.lowerCeilingY, HALL_CENTER_Z]} castShadow receiveShadow material={mats.trimStone}>
              <boxGeometry args={[0.16, 0.28, HALL_LENGTH]} />
            </mesh>

            {/* Engaged Bay Pilasters with Base, Shaft & Capital */}
            {wallPilasterZs.map((pz) => (
              <group key={`wpil-${side}-${pz}`} position={[wallX + inward * 0.12, 0, pz]}>
                <mesh position={[0, 0.65, 0]} castShadow receiveShadow material={mats.plinth}>
                  <boxGeometry args={[0.28, 1.3, 0.84]} />
                </mesh>
                <mesh position={[0, 7.1, 0]} castShadow receiveShadow material={mats.trimStone}>
                  <boxGeometry args={[0.22, 11.6, 0.72]} />
                </mesh>
                <mesh position={[0, 13.25, 0]} castShadow receiveShadow material={mats.trimStone}>
                  <boxGeometry args={[0.32, 0.65, 0.94]} />
                </mesh>
              </group>
            ))}

            {/* Varied Entrance & Front Gallery Recessed Wall Bays (z = 28, 20) */}
            {sideRecessBayZs.map((bz) => (
              <group key={`side-bay-${side}-${bz}`} position={[wallX + inward * 0.03, 0, bz]}>
                {/* Wainscot recessed panel (offset inward to avoid coplanar Z-fighting) */}
                <mesh position={[inward * 0.035, 0.65, 0]} material={mats.wainscotInset}>
                  <boxGeometry args={[0.04, 0.64, 5.2]} />
                </mesh>
                {/* Raised bolection outer frame */}
                <mesh position={[inward * 0.055, 4.9, 0]} castShadow receiveShadow material={mats.trimStone}>
                  <boxGeometry args={[0.08, 6.2, 5.4]} />
                </mesh>
                {/* Recessed inner stone panel */}
                <mesh position={[inward * 0.08, 4.9, 0]} receiveShadow material={mats.recessField}>
                  <boxGeometry args={[0.06, 5.7, 4.9]} />
                </mesh>
                {/* Classical Laurel Medallion Relief centered above bay */}
                {!isLowQuality && (
                  <mesh
                    position={[inward * 0.09, 7.1, 0]}
                    rotation={[0, faceRotY, 0]}
                    geometry={medallionGeom}
                    material={mats.trimStone}
                    castShadow
                  />
                )}
              </group>
            ))}

            {/* Upper Aisle Framed Blind-Arcade Panels (y = 9.0 -> 14.5m) */}
            {upperBayZs.map((uz) => (
              <group key={`up-bay-${side}-${uz}`} position={[wallX + inward * 0.06, 11.65, uz]}>
                <mesh castShadow receiveShadow material={mats.trimStone}>
                  <boxGeometry args={[0.08, 3.8, 5.4]} />
                </mesh>
                <mesh position={[inward * 0.035, 0, 0]} receiveShadow material={mats.recessField}>
                  <boxGeometry args={[0.05, 3.3, 4.9]} />
                </mesh>
              </group>
            ))}
          </group>
        )
      })}

      {/* =================================================================
          2. FRONT ENTRANCE WALL (z = +33.0) — Monumental Portal & Fanlight
          ================================================================= */}
      <group>
        <mesh position={[0, 0.13, HALL.zFront - 0.06]} receiveShadow material={mats.plinth}>
          <boxGeometry args={[HALL.halfWidth * 2, 0.26, 0.12]} />
        </mesh>
        <mesh position={[0, 0.62, HALL.zFront]} rotation={[0, Math.PI, 0]} receiveShadow material={mats.wainscot}>
          <planeGeometry args={[HALL.halfWidth * 2, 0.96]} />
        </mesh>
        <mesh position={[0, 1.14, HALL.zFront - 0.07]} castShadow receiveShadow material={mats.trimStone}>
          <boxGeometry args={[HALL.halfWidth * 2, 0.10, 0.14]} />
        </mesh>
        <mesh position={[0, 1.15 + (HALL.height - 1.15) / 2, HALL.zFront]} rotation={[0, Math.PI, 0]} receiveShadow material={mats.wallField}>
          <planeGeometry args={[HALL.halfWidth * 2, HALL.height - 1.15]} />
        </mesh>

        {/* Monumental Front Entrance Portal (strictly within |x| <= 3.3m to clear MuseumClock at x=-4.2) */}
        <group position={[0, 0, HALL.zFront - 0.08]} rotation={[0, Math.PI, 0]}>
          {/* Paired Engaged Columns on Pedestals */}
          {[-2.35, 2.35].map((px) => (
            <group key={`fport-col-${px}`} position={[px, 0, 0.22]}>
              <mesh position={[0, 0.55, 0]} castShadow receiveShadow material={mats.plinth}>
                <boxGeometry args={[0.78, 1.1, 0.44]} />
              </mesh>
              <mesh position={[0, 3.35, 0]} castShadow receiveShadow material={mats.trimStone}>
                <cylinderGeometry args={[0.25, 0.29, 4.5, 18]} />
              </mesh>
              <mesh position={[0, 5.85, 0]} castShadow receiveShadow material={mats.trimStone}>
                <boxGeometry args={[0.76, 0.52, 0.48]} />
              </mesh>
            </group>
          ))}
          {/* Entablature & Projecting Pediment Crown */}
          <mesh position={[0, 6.45, 0.24]} castShadow receiveShadow material={mats.trimStone}>
            <boxGeometry args={[6.1, 0.68, 0.52]} />
          </mesh>
          <mesh position={[0, 6.92, 0.28]} castShadow receiveShadow material={mats.plinth}>
            <boxGeometry args={[6.4, 0.24, 0.62]} />
          </mesh>
          {/* Preserved Decorative Walnut/Bronze Front Door Leaves */}
          <mesh position={[0, 2.2, 0.06]} material={mats.bronze}>
            <boxGeometry args={[3.6, 4.4, 0.14]} />
          </mesh>
          {[-0.85, 0.85].map((dx) => (
            <mesh key={`fleaf-${dx}`} position={[dx, 2.15, 0.14]} castShadow material={mats.walnut}>
              <boxGeometry args={[1.54, 4.0, 0.06]} />
            </mesh>
          ))}
        </group>

        {/* Front Wall Flanking Framed Panels (clear of MuseumClock at x=-4.2) */}
        {[-16.5, 16.5].map((fx) => (
          <group key={`front-panel-${fx}`} position={[fx, 4.9, HALL.zFront - 0.05]}>
            <mesh castShadow receiveShadow material={mats.trimStone}>
              <boxGeometry args={[5.2, 5.8, 0.08]} />
            </mesh>
            <mesh position={[0, 0, -0.035]} receiveShadow material={mats.recessField}>
              <boxGeometry args={[4.6, 5.2, 0.05]} />
            </mesh>
          </group>
        ))}

        {/* Radial Bronze Tracery & Elliptical Arch Frame on Front Fanlight Lunette (z = +32.8) */}
        <group position={[0, VAULT.springY, HALL.zFront - 0.18]}>
          <mesh scale={[1, VAULT.b / 11.0, 1]} material={mats.bronze}>
            <torusGeometry args={[10.85, 0.14, 10, 36, Math.PI]} />
          </mesh>
          <mesh position={[0, 0.25, 0]} material={mats.bronze}>
            <cylinderGeometry args={[0.45, 0.45, 0.14, 16]} />
          </mesh>
          {[-0.65, -0.32, 0, 0.32, 0.65].map((ang, ri) => (
            <mesh key={`fan-spoke-${ri}`} rotation={[0, 0, ang]} position={[0, 0, 0]} material={mats.bronze}>
              <boxGeometry args={[0.09, VAULT.b * 2, 0.12]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* =================================================================
          3. BACK WALL (z = -22.0) — Classical Aedicule Framing Protected Board
          ================================================================= */}
      <group>
        <mesh position={[0, 0.13, HALL.zBack + 0.06]} receiveShadow material={mats.plinth}>
          <boxGeometry args={[HALL.halfWidth * 2, 0.26, 0.12]} />
        </mesh>
        <mesh position={[0, 0.62, HALL.zBack]} receiveShadow material={mats.wainscot}>
          <planeGeometry args={[HALL.halfWidth * 2, 0.96]} />
        </mesh>
        <mesh position={[0, 1.15 + (HALL.height - 1.15) / 2, HALL.zBack]} receiveShadow material={mats.wallField}>
          <planeGeometry args={[HALL.halfWidth * 2, HALL.height - 1.15]} />
        </mesh>

        {/* Flanking Back-Wall Framed Panels (strictly outside ±5.4m aedicule & ±11.0m responds) */}
        {[-16.4, 16.4].map((bx) => (
          <group key={`back-panel-${bx}`} position={[bx, 9.0, HALL.zBack + 0.05]}>
            <mesh castShadow receiveShadow material={mats.trimStone}>
              <boxGeometry args={[5.0, 5.4, 0.08]} />
            </mesh>
            <mesh position={[0, 0, 0.035]} receiveShadow material={mats.recessField}>
              <boxGeometry args={[4.4, 4.8, 0.05]} />
            </mesh>
          </group>
        ))}

        {/* Classical Stone Aedicule strictly outside PROTECTED_BOARD_BOX (|x|>4.75, y>13.15) */}
        {[-5.4, 5.4].map((fx) => (
          <group key={`baed-pil-${fx}`} position={[fx, MEZZANINE.walkY, HALL.zBack + 0.2]}>
            <mesh position={[0, 0.55, 0]} castShadow receiveShadow material={mats.plinth}>
              <boxGeometry args={[0.92, 1.1, 0.44]} />
            </mesh>
            <mesh position={[0, 4.65, 0]} castShadow receiveShadow material={mats.trimStone}>
              <boxGeometry args={[0.74, 7.1, 0.34]} />
            </mesh>
            <mesh position={[0, 8.45, 0]} castShadow receiveShadow material={mats.trimStone}>
              <boxGeometry args={[0.96, 0.55, 0.46]} />
            </mesh>
          </group>
        ))}
        {/* Aedicule Entablature & Dentil Cornice Crown above Protected Board (y = 13.5..14.4m) */}
        <mesh position={[0, 13.75, HALL.zBack + 0.25]} castShadow receiveShadow material={mats.trimStone}>
          <boxGeometry args={[12.2, 0.64, 0.52]} />
        </mesh>
        <mesh position={[0, 14.22, HALL.zBack + 0.30]} castShadow receiveShadow material={mats.plinth}>
          <boxGeometry args={[12.6, 0.30, 0.64]} />
        </mesh>
      </group>
    </group>
  )
}
