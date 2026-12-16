import { useMemo } from 'react'
import * as THREE from 'three'
import { assetCache } from './cache'
import { ROOM02_FOOTPRINTS } from './room02Layout'

interface PanelDescriptor {
  index: number
  angle: number
  x: number
  z: number
  rotationY: number
  label: string
  sublabel: string
}

const PANEL_CAPTIONS: Array<{ label: string; sublabel: string }> = [
  { label: '01 • PRAKARSA', sublabel: 'Cita-Cita Pendidikan Tinggi Jawa Tengah' },
  { label: '02 • AKTA 1956', sublabel: 'Yayasan Universitas Semarang' },
  { label: '03 • KULIAH PERDANA', sublabel: '9 Januari 1957 • Mr. Imam Bardjo' },
  { label: '04 • ANUGERAH NAMA', sublabel: 'Amanat Presiden Soekarno • 1960' },
  { label: '05 • PENEGERIAN', sublabel: 'SK Mendikbud 1960 & PP No. 7/1961' },
  { label: '06 • PATRIOTISME', sublabel: 'Jujur • Berani • Adil • Pengabdian' },
]

function getSuspendedPanelTexture(index: number, label: string, sublabel: string): THREE.CanvasTexture {
  return assetCache.getTexture(`r2-susp-panel-tex-${index}`, () => {
    const w = 1024
    const h = 440
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!

    // Warm Neutral Matte archival stone tone (restrained contrast for rank-5 hierarchy)
    ctx.fillStyle = '#ddd4c5'
    ctx.fillRect(0, 0, w, h)

    ctx.strokeStyle = 'rgba(59, 48, 38, 0.28)'
    ctx.lineWidth = 3
    ctx.strokeRect(24, 24, w - 48, h - 48)

    ctx.fillStyle = '#5c4d3e'
    ctx.font = '600 28px "Segoe UI", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, w / 2, h / 2 - 36)

    ctx.fillStyle = '#3b3026'
    ctx.font = 'bold 34px Georgia, "Times New Roman", serif'
    ctx.fillText(sublabel, w / 2, h / 2 + 28)

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  })
}

/**
 * SuspendedRadialPanels (Phase 02.7):
 * Enam panel pameran gantung dengan distribusi radial seragam (R = 5.20m)
 * terhubung langsung ke jangkar Layer B CircularOculusCeiling (Y = 6.49m).
 * - Batas bawah panel: Y = 4.60m (>= 4.40m minimum)
 * - Dimensi seragam: 2.40m x 1.10m x 0.07m
 */
export function SuspendedRadialPanels() {
  const radius = ROOM02_FOOTPRINTS.suspendedPanels.radialDistance // 5.20m
  const angles = ROOM02_FOOTPRINTS.suspendedPanels.anglesRad
  const panelCenterY = 5.15 // Bottom = 5.15 - 0.55 = 4.60m (>= 4.40m)

  const panels = useMemo<PanelDescriptor[]>(() => {
    return angles.map((angle, index) => {
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      // Orient local +Z radially inward toward [0, Y, 0]
      const rotationY = Math.atan2(-Math.cos(angle), -Math.sin(angle))
      const caption = PANEL_CAPTIONS[index] ?? { label: `0${index + 1}`, sublabel: '' }
      return {
        index,
        angle,
        x,
        z,
        rotationY,
        label: caption.label,
        sublabel: caption.sublabel,
      }
    })
  }, [angles, radius])

  const mats = useMemo(() => {
    return {
      darkBronze: assetCache.getPBRMaterial('r2-hero-dark-bronze', 'atrium-bronze-dark', {
        color: '#3b3026',
        repeat: [1, 1],
        roughness: 0.48,
        metalness: 0.72,
        normalScale: 0.25,
        envMapIntensity: 0.42,
      }),
      champagneBronze: assetCache.getPBRMaterial('r2-hero-champagne-bronze', 'subroom-brass-antique', {
        color: '#c4ab82',
        repeat: [1, 1],
        roughness: 0.38,
        metalness: 0.78,
        normalScale: 0.2,
        envMapIntensity: 0.48,
      }),
      matteCharcoal: assetCache.getPBRMaterial('r2-hero-matte-charcoal', 'subroom-concrete-charcoal', {
        color: '#2b2927',
        repeat: [2, 2],
        roughness: 0.88,
        metalness: 0.04,
        normalScale: 0.28,
        envMapIntensity: 0.22,
      }),
      neutralMatte: assetCache.getPBRMaterial('r2-hero-neutral-stone', 'atrium-travertine-secondary', {
        color: '#ded5c7',
        repeat: [3, 2],
        roughness: 0.85,
        metalness: 0.0,
        roughnessMap: false,
        normalScale: 0.3,
        envMapIntensity: 0.32,
      }),
    }
  }, [])

  const geoms = useMemo(() => {
    return {
      // Uniform panel geometry: 2.40m x 1.10m x 0.07m
      outerFrame: assetCache.getGeometry('r2-susp-outer-frame', () => new THREE.BoxGeometry(2.40, 1.10, 0.06)),
      innerTrim: assetCache.getGeometry('r2-susp-inner-trim', () => new THREE.BoxGeometry(2.30, 1.00, 0.072)),
      coreSurface: assetCache.getGeometry('r2-susp-core-surf', () => new THREE.BoxGeometry(2.24, 0.94, 0.078)),
      facePlane: assetCache.getGeometry('r2-susp-face-plane', () => new THREE.PlaneGeometry(2.20, 0.90)),
      // Suspension connection from Y = 5.70m up to ceiling anchor Y = 6.49m
      connectorBlock: assetCache.getGeometry('r2-susp-connector', () => new THREE.BoxGeometry(0.24, 0.06, 0.12)),
      stem: assetCache.getGeometry('r2-susp-stem', () => new THREE.CylinderGeometry(0.025, 0.025, 0.76, 12)),
      topCollar: assetCache.getGeometry('r2-susp-collar', () => new THREE.CylinderGeometry(0.08, 0.08, 0.04, 16)),
    }
  }, [])

  const faceTextures = useMemo(
    () => panels.map((p) => getSuspendedPanelTexture(p.index, p.label, p.sublabel)),
    [panels],
  )

  return (
    <group>
      {panels.map((p) => (
        <group key={`susp-panel-${p.index}`} position={[p.x, 0, p.z]} rotation={[0, p.rotationY, 0]}>
          {/* Panel Body (Y: 4.60m .. 5.70m) */}
          <group position={[0, panelCenterY, 0]}>
            <mesh geometry={geoms.outerFrame} material={mats.darkBronze} castShadow />
            <mesh geometry={geoms.innerTrim} material={mats.champagneBronze} />
            <mesh geometry={geoms.coreSurface} material={mats.neutralMatte} />

            {/* Front (facing center) & Back (facing perimeter) display faces */}
            <mesh position={[0, 0, 0.041]} geometry={geoms.facePlane}>
              <meshStandardMaterial map={faceTextures[p.index]} roughness={0.86} metalness={0.0} />
            </mesh>
            <mesh position={[0, 0, -0.041]} rotation={[0, Math.PI, 0]} geometry={geoms.facePlane}>
              <meshStandardMaterial map={faceTextures[p.index]} roughness={0.86} metalness={0.0} />
            </mesh>
          </group>

          {/* Concealed Suspension Connection to CircularOculusCeiling Anchor (Y = 6.49m) */}
          <mesh position={[0, 5.72, 0]} geometry={geoms.connectorBlock} material={mats.matteCharcoal} />
          <mesh position={[0, 6.10, 0]} geometry={geoms.stem} material={mats.darkBronze} />
          <mesh position={[0, 6.47, 0]} geometry={geoms.topCollar} material={mats.matteCharcoal} />
        </group>
      ))}
    </group>
  )
}
