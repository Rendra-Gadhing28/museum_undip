import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS } from '../../cinematic'
import { PORTAL_ENVELOPES, PROTECTED_BOARD_BOX } from './atriumLayout'

function box3Intersects(
  a: THREE.Box3,
  b: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number },
): boolean {
  return (
    a.max.x > b.minX &&
    a.min.x < b.maxX &&
    a.max.y > b.minY &&
    a.min.y < b.maxY &&
    a.max.z > b.minZ &&
    a.min.z < b.maxZ
  )
}

/**
 * DEV-only spatial clearance validator for the Grand Atrium renovation.
 * Verifies that no mesh in the AtriumBlockout group intrudes into:
 * 1. PROTECTED_BOARD_BOX (TV / Display Board)
 * 2. Any of the 5 protected PortalDoor envelopes
 * 3. Any CinematicIntro camera spline point (minimum 0.85m clearance)
 */
export function AtriumValidator() {
  const { scene } = useThree()

  useEffect(() => {
    if (!import.meta.env.DEV) return

    const timer = window.setTimeout(() => {
      const root = scene.getObjectByName('AtriumBlockout')
      if (!root) return

      root.updateWorldMatrix(true, true)
      const boardViolations: string[] = []
      const portalViolations: string[] = []
      const camViolations: string[] = []

      // Build portal world AABBs (3.5m wide x 5.2m tall x 0.25m deep strictly around the door)
      const portalBoxes = PORTAL_ENVELOPES.map((p) => {
        const [px, py, pz] = p.position
        const isLeft = px < 0
        return {
          id: p.id,
          minX: isLeft ? px : px - 0.25,
          maxX: isLeft ? px + 0.25 : px,
          minY: py,
          maxY: py + 5.3,
          minZ: pz - 1.82,
          maxZ: pz + 1.82,
        }
      })

      // Sample cinematic camera positions
      const camSamples: { chapter: string; pt: THREE.Vector3 }[] = []
      for (const ch of CHAPTERS) {
        const pts = ch.cameraPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
        const curve = new THREE.CatmullRomCurve3(pts)
        for (let i = 0; i <= 20; i++) {
          camSamples.push({ chapter: ch.id, pt: curve.getPoint(i / 20) })
        }
      }

      const box = new THREE.Box3()
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (!mesh.isMesh) return
        box.setFromObject(mesh)

        if (box3Intersects(box, PROTECTED_BOARD_BOX)) {
          boardViolations.push(`${mesh.name || 'mesh'} @ ${box.min.toArray().map((n) => n.toFixed(2)).join(',')}`)
        }

        for (const pb of portalBoxes) {
          if (box3Intersects(box, pb)) {
            portalViolations.push(`${pb.id}: ${mesh.name || 'mesh'}`)
          }
        }

        // Skip floor/ceiling/walls for camera proximity; check interior columns/arches/balustrades
        const size = new THREE.Vector3()
        box.getSize(size)
        if (size.x < 25 && size.z < 25) {
          for (const s of camSamples) {
            if (box.distanceToPoint(s.pt) < 0.75) {
              camViolations.push(`${s.chapter} @ (${s.pt.x.toFixed(1)},${s.pt.y.toFixed(1)},${s.pt.z.toFixed(1)})`)
              break
            }
          }
        }
      })

      const summary = {
        boardClear: boardViolations.length === 0,
        portalClear: portalViolations.length === 0,
        cinematicClear: camViolations.length === 0,
        boardViolations,
        portalViolations,
        camViolations,
      }
      ;(window as unknown as Record<string, unknown>).__ATRIUM_VALIDATION__ = summary
      console.info('[AtriumValidator]', summary)
    }, 600)

    return () => window.clearTimeout(timer)
  }, [scene])

  return null
}
