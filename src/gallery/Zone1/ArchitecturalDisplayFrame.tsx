import { useMemo } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { assetCache } from './cache'

export type ArchitecturalFrameTier = 'primary' | 'supporting' | 'supplementary'

export interface ArchitecturalFrameSpec {
  id: string
  side: -1 | 1
  z: number
  x: number
  tier: ArchitecturalFrameTier
  exhibitKey: 'diponegoro' | 'soekarno'
  kicker: string
  title: string
  body: string
}

export const FRAME_TIER_DIMENSIONS: Record<
  ArchitecturalFrameTier,
  { screenW: number; screenH: number; glowIntensity: number }
> = {
  primary: { screenW: 2.2, screenH: 1.4, glowIntensity: 0.95 },
  supporting: { screenW: 1.75, screenH: 1.12, glowIntensity: 0.62 },
  supplementary: { screenW: 1.45, screenH: 0.94, glowIntensity: 0.48 },
}

// Uniform architectural surround constants (crisp 90-deg corners, controlled depth)
const LAYER1_BORDER = 0.16 // Soft Architectural Grey (#D0D2CD) transition panel
const SHADOW_GAP_W = 0.014 // 14mm recessed reveal
const LAYER2_BORDER = 0.07 // Dark Warm Bronze (#66503A) architectural frame
const LAYER3_BORDER = 0.024 // Inner bronze reveal

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const test = current ? `${current} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current)
      current = word
    } else {
      current = test
    }
  }
  if (current) lines.push(current)
  return lines
}

function getArchitecturalFrameTexture(spec: ArchitecturalFrameSpec): THREE.CanvasTexture {
  return assetCache.getTexture(`r2-arch-frame-tex-${spec.id}`, () => {
    const w = 1024
    const h = 656
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!

    // Muted Petrol (#344D50) matte museum archival display backing (low glare)
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#2c4245')
    grad.addColorStop(1, '#223437')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    // Subtle hairline Soft Architectural Grey border
    ctx.strokeStyle = 'rgba(208, 210, 205, 0.35)'
    ctx.lineWidth = 2
    ctx.strokeRect(28, 28, w - 56, h - 56)

    // Kicker
    ctx.fillStyle = '#aebdb5'
    ctx.font = '600 22px "Segoe UI", system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText(spec.kicker.toUpperCase(), 64, 68)

    // Accent rule
    ctx.fillStyle = '#66503a'
    ctx.fillRect(64, 108, 72, 3)

    // Title
    ctx.fillStyle = '#f4f5f2'
    ctx.font = 'bold 42px Georgia, "Times New Roman", serif'
    const titleLines = wrapCanvasText(ctx, spec.title, w - 128)
    let yCursor = 142
    for (const line of titleLines) {
      ctx.fillText(line, 64, yCursor)
      yCursor += 54
    }

    // Body copy
    ctx.fillStyle = '#d0d2cd'
    ctx.font = '28px "Segoe UI", system-ui, sans-serif'
    const bodyLines = wrapCanvasText(ctx, spec.body, w - 128)
    yCursor += 22
    for (const line of bodyLines) {
      ctx.fillText(line, 64, yCursor)
      yCursor += 42
    }

    // Subtle interactive footer cue
    ctx.fillStyle = 'rgba(208, 210, 205, 0.85)'
    ctx.font = '600 20px "Segoe UI", system-ui, sans-serif'
    ctx.fillText('KLIK UNTUK DETAIL ARSIP', 64, h - 78)

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  })
}

function buildRectFrameBars(
  innerW: number,
  innerH: number,
  border: number,
  depth: number,
  zCenter: number,
): Array<{ pos: [number, number, number]; size: [number, number, number] }> {
  const outerW = innerW + border * 2
  return [
    // Top bar
    { pos: [0, innerH / 2 + border / 2, zCenter], size: [outerW, border, depth] },
    // Bottom bar
    { pos: [0, -(innerH / 2 + border / 2), zCenter], size: [outerW, border, depth] },
    // Left bar
    { pos: [-(innerW / 2 + border / 2), 0, zCenter], size: [border, innerH, depth] },
    // Right bar
    { pos: [innerW / 2 + border / 2, 0, zCenter], size: [border, innerH, depth] },
  ]
}

export function ArchitecturalDisplayFrame({
  spec,
  centerY,
  isHovered,
  isSelected,
  onSelect,
  onHover,
}: {
  spec: ArchitecturalFrameSpec
  centerY: number
  isHovered: boolean
  isSelected: boolean
  onSelect: (e: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
}) {
  const { screenW, screenH, glowIntensity } = FRAME_TIER_DIMENSIONS[spec.tier]
  const rotationY = spec.side === -1 ? Math.PI / 2 : -Math.PI / 2

  const screenTex = useMemo(() => getArchitecturalFrameTexture(spec), [spec])

  const mats = useMemo(() => {
    return {
      softGrey: assetCache.getPBRMaterial('r2-wall-soft-grey', 'atrium-plaster', {
        color: '#D0D2CD',
        repeat: [2, 2],
        roughness: 0.84,
        metalness: 0.0,
        normalScale: 0.14,
        envMapIntensity: 0.28,
      }),
      darkBronze: assetCache.getPBRMaterial('r2-wall-dark-bronze', 'atrium-bronze-dark', {
        color: '#66503A',
        repeat: [1, 1],
        roughness: 0.44,
        metalness: 0.72,
        normalScale: 0.18,
        envMapIntensity: 0.36,
      }),
      bronzeActive: assetCache.getMaterial('r2-frame-bronze-active', () =>
        new THREE.MeshStandardMaterial({
          color: '#7d6349',
          emissive: '#66503A',
          emissiveIntensity: 0.35,
          roughness: 0.42,
          metalness: 0.72,
        }),
      ),
      mutedPetrol: assetCache.getMaterial('r2-wall-muted-petrol', () =>
        new THREE.MeshStandardMaterial({
          color: '#344D50',
          roughness: 0.86,
          metalness: 0.02,
        }),
      ),
      washLight: assetCache.getMaterial(`r2-frame-wash-${spec.tier}`, () =>
        new THREE.MeshStandardMaterial({
          color: '#fff2e0',
          emissive: '#ffdfba',
          emissiveIntensity: glowIntensity,
          roughness: 0.35,
        }),
      ),
    }
  }, [spec.tier, glowIntensity])

  const bars = useMemo(() => {
    const l3InnerW = screenW
    const l3InnerH = screenH
    const l2InnerW = l3InnerW + LAYER3_BORDER * 2
    const l2InnerH = l3InnerH + LAYER3_BORDER * 2
    const gapInnerW = l2InnerW + LAYER2_BORDER * 2
    const gapInnerH = l2InnerH + LAYER2_BORDER * 2
    const l1InnerW = gapInnerW + SHADOW_GAP_W * 2
    const l1InnerH = gapInnerH + SHADOW_GAP_W * 2

    return {
      layer1: buildRectFrameBars(l1InnerW, l1InnerH, LAYER1_BORDER, 0.036, 0.018),
      shadowGap: buildRectFrameBars(gapInnerW, gapInnerH, SHADOW_GAP_W, 0.018, 0.009),
      layer2: buildRectFrameBars(l2InnerW, l2InnerH, LAYER2_BORDER, 0.056, 0.028),
      layer3: buildRectFrameBars(l3InnerW, l3InnerH, LAYER3_BORDER, 0.032, 0.022),
      backingW: l1InnerW + LAYER1_BORDER * 2,
      backingH: l1InnerH + LAYER1_BORDER * 2,
    }
  }, [screenW, screenH])

  return (
    <group
      position={[spec.x, centerY, spec.z]}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(e)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover(spec.id)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        onHover(null)
      }}
    >
      {/* Recessed Muted Petrol Display Backing */}
      <mesh position={[0, 0, 0.004]}>
        <planeGeometry args={[bars.backingW - 0.04, bars.backingH - 0.04]} />
        <primitive object={mats.mutedPetrol} attach="material" />
      </mesh>

      {/* Layer 1: Soft Architectural Grey (#D0D2CD) Transition Frame */}
      {bars.layer1.map((b, i) => (
        <mesh key={`l1-${i}`} position={b.pos} material={mats.softGrey} receiveShadow>
          <boxGeometry args={b.size} />
        </mesh>
      ))}

      {/* Uniform Recessed Reveal (Muted Petrol #344D50, no LED inside gap) */}
      {bars.shadowGap.map((b, i) => (
        <mesh key={`sg-${i}`} position={b.pos} material={mats.mutedPetrol}>
          <boxGeometry args={b.size} />
        </mesh>
      ))}

      {/* Layer 2: Dark Warm Bronze (#66503A) Architectural Frame */}
      {bars.layer2.map((b, i) => (
        <mesh key={`l2-${i}`} position={b.pos} material={mats.darkBronze} castShadow receiveShadow>
          <boxGeometry args={b.size} />
        </mesh>
      ))}

      {/* Layer 3: Inner Structural Bronze Reveal */}
      {bars.layer3.map((b, i) => (
        <mesh
          key={`l3-${i}`}
          position={b.pos}
          material={isHovered || isSelected ? mats.bronzeActive : mats.darkBronze}
        >
          <boxGeometry args={b.size} />
        </mesh>
      ))}

      {/* Recessed Archival Display Plane (Zero Glare, Eye-Level Centerline) */}
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[screenW, screenH]} />
        <meshBasicMaterial map={screenTex} toneMapped={false} />
      </mesh>

      {/* Concealed Top Recessed Display Accent (3500-4000K Warm-Neutral) */}
      <mesh position={[0, screenH / 2 + 0.3, 0.042]} material={mats.washLight}>
        <boxGeometry args={[screenW * 0.68, 0.016, 0.018]} />
      </mesh>
    </group>
  )
}
