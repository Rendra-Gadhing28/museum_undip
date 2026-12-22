import { useMemo } from 'react'
import * as THREE from 'three'
import { assetCache } from './cache'

export interface TrophyCabinetProps {
  position: [number, number, number]
  rotationY?: number
  isMobile?: boolean
  children?: React.ReactNode
}

export const CABINET_DIMS = {
  width: 2.1,
  height: 3.6,
  depth: 0.56,
  plinthHeight: 0.24,
  sideThickness: 0.06,
  topBottomThickness: 0.07,
  backThickness: 0.035,
  shelfCount: 5,
  shelfThickness: 0.035,
} as const

/**
 * Returns the local Y coordinate of the top surface of Shelf 01..05 (0-indexed: 0..4).
 */
export function getCabinetShelfTopY(shelfIndex: number): number {
  const { height, plinthHeight, topBottomThickness, shelfCount, shelfThickness } = CABINET_DIMS
  const interiorBottom = plinthHeight + topBottomThickness
  const interiorTop = height - topBottomThickness - 0.14
  const span = interiorTop - interiorBottom
  const step = span / shelfCount
  return interiorBottom + step * shelfIndex + shelfThickness / 2
}

function createFlutedBackTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#2d231b'
    ctx.fillRect(0, 0, 256, 256)
    for (let x = 0; x < 256; x += 16) {
      const grad = ctx.createLinearGradient(x, 0, x + 16, 0)
      grad.addColorStop(0, '#221a14')
      grad.addColorStop(0.45, '#3b2e24')
      grad.addColorStop(0.85, '#2b2119')
      grad.addColorStop(1, '#201812')
      ctx.fillStyle = grad
      ctx.fillRect(x, 0, 16, 256)
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 2)
  tex.needsUpdate = true
  return tex
}

function createCertificateTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 320
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#f6efe0'
    ctx.fillRect(0, 0, 256, 320)

    ctx.strokeStyle = '#b99347'
    ctx.lineWidth = 8
    ctx.strokeRect(14, 14, 228, 292)
    ctx.strokeStyle = '#1b365d'
    ctx.lineWidth = 2
    ctx.strokeRect(24, 24, 208, 272)

    ctx.textAlign = 'center'
    ctx.fillStyle = '#1b365d'
    ctx.font = 'bold 16px Georgia, serif'
    ctx.fillText('UNIVERSITAS DIPONEGORO', 128, 62)

    ctx.fillStyle = '#b99347'
    ctx.fillRect(54, 76, 148, 3)

    ctx.fillStyle = '#2c241b'
    ctx.font = 'bold 20px Georgia, serif'
    ctx.fillText(title, 128, 122)

    ctx.fillStyle = '#5a4e40'
    ctx.font = '13px sans-serif'
    ctx.fillText(subtitle, 128, 152)

    // Decorative text lines
    ctx.fillStyle = 'rgba(44, 36, 27, 0.28)'
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(48, 182 + i * 16, 160, 4)
    }

    // Gold Seal
    ctx.fillStyle = '#d4af37'
    ctx.beginPath()
    ctx.arc(128, 260, 18, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#8b1e24'
    ctx.beginPath()
    ctx.arc(128, 260, 11, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Lemari Kaca Piala & Piagam Prestasi UNDIP
 *
 * Hierarki Komponen:
 * - CabinetRoot (Main Group / Transform)
 *   - CabinetStructure (Side panels, Top & bottom, Back panel, Base pedestal)
 *   - GlassAssembly (Left & Right glass doors, Metal frames, Handles)
 *   - ShelfAssembly (Shelf 01–05, Shelf supports, Wood material)
 *   - LightingAssembly (3 Layers: Integrated LED Strip + Diffuser, Interior Fill Lighting, Environmental Reflection)
 *   - DecorativeAssembly (Slot konten piala, piagam, vas, buku, patung, tanaman, ornamen)
 */
export function TrophyCabinet({
  position,
  rotationY = 0,
  isMobile = false,
  children,
}: TrophyCabinetProps) {
  const {
    width: cw,
    height: ch,
    depth: cd,
    plinthHeight,
    sideThickness,
    topBottomThickness,
    backThickness,
    shelfCount,
    shelfThickness,
  } = CABINET_DIMS

  const interiorW = cw - sideThickness * 2
  const interiorD = cd - backThickness - 0.05
  const bodyH = ch - plinthHeight

  const materials = useMemo(() => {
    const flutedTex = createFlutedBackTexture()
    return {
      cabinetBodyWood: assetCache.getPBRMaterial('trophy-cab-body-wood', 'wood-dark', {
        color: '#6b4e37',
        repeat: [1, 2],
        roughness: 0.44,
        metalness: 0.04,
        normalScale: 0.45,
        envMapIntensity: 0.65,
      }),
      shelfNaturalWood: assetCache.getPBRMaterial('trophy-cab-shelf-wood', 'wood-light', {
        color: '#cfa578',
        repeat: [2, 1],
        roughness: 0.42,
        metalness: 0.03,
        normalScale: 0.4,
        envMapIntensity: 0.7,
      }),
      backPanelFluted: assetCache.getMaterial('trophy-cab-back-fluted', () =>
        new THREE.MeshStandardMaterial({
          map: flutedTex,
          roughness: 0.58,
          metalness: 0.05,
          envMapIntensity: 0.45,
        }),
      ),
      plinthBase: assetCache.getMaterial('trophy-cab-plinth', () =>
        new THREE.MeshStandardMaterial({
          color: '#191a1d',
          roughness: 0.38,
          metalness: 0.45,
          envMapIntensity: 0.8,
        }),
      ),
      // Layer C: Environmental Reflection on Metal Frame & Supports
      metalFrame: assetCache.getMaterial('trophy-cab-metal-frame', () =>
        new THREE.MeshStandardMaterial({
          color: '#22252a',
          roughness: 0.24,
          metalness: 0.88,
          envMapIntensity: 1.15,
        }),
      ),
      metalHandle: assetCache.getMaterial('trophy-cab-metal-handle', () =>
        new THREE.MeshStandardMaterial({
          color: '#c9a66b',
          roughness: 0.22,
          metalness: 0.9,
          envMapIntensity: 1.2,
        }),
      ),
      // Glass Target: High transparency, light reflection, neutral tint, clear interior visibility, specular highlight
      cabinetGlass: assetCache.getMaterial('trophy-cab-clear-glass', () =>
        new THREE.MeshPhysicalMaterial({
          color: '#eef2f5',
          transparent: true,
          opacity: 0.16,
          roughness: 0.06,
          metalness: 0.12,
          reflectivity: 0.75,
          clearcoat: 0.85,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.35,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      ),
      // Layer A: Integrated LED Strip (Warm White 2700K-3000K) + Frosted Diffuser
      ledEmissive: assetCache.getMaterial('trophy-cab-led-warm', () =>
        new THREE.MeshStandardMaterial({
          color: '#ffdfb0',
          emissive: '#ffcf87',
          emissiveIntensity: 1.45,
          roughness: 0.25,
        }),
      ),
      ledDiffuser: assetCache.getMaterial('trophy-cab-led-diffuser', () =>
        new THREE.MeshStandardMaterial({
          color: '#fff6e8',
          emissive: '#ffd9a0',
          emissiveIntensity: 0.42,
          transparent: true,
          opacity: 0.82,
          roughness: 0.45,
        }),
      ),
      trophyGold: assetCache.getMaterial('trophy-decor-gold', () =>
        new THREE.MeshStandardMaterial({
          color: '#e5bd5e',
          roughness: 0.18,
          metalness: 0.94,
          envMapIntensity: 1.3,
        }),
      ),
      trophySilver: assetCache.getMaterial('trophy-decor-silver', () =>
        new THREE.MeshStandardMaterial({
          color: '#dce3ea',
          roughness: 0.2,
          metalness: 0.92,
          envMapIntensity: 1.25,
        }),
      ),
      marblePlinth: assetCache.getMaterial('trophy-decor-marble', () =>
        new THREE.MeshStandardMaterial({
          color: '#1b1d21',
          roughness: 0.28,
          metalness: 0.12,
        }),
      ),
      ceramicVase: assetCache.getMaterial('trophy-decor-vase', () =>
        new THREE.MeshStandardMaterial({
          color: '#d9d0c1',
          roughness: 0.35,
          metalness: 0.05,
        }),
      ),
      foliageGreen: assetCache.getMaterial('trophy-decor-plant', () =>
        new THREE.MeshStandardMaterial({
          color: '#2e5d3b',
          roughness: 0.68,
          metalness: 0.02,
        }),
      ),
      bookNavy: assetCache.getMaterial('trophy-decor-book-navy', () =>
        new THREE.MeshStandardMaterial({ color: '#142d4c', roughness: 0.62 }),
      ),
      bookBurgundy: assetCache.getMaterial('trophy-decor-book-burgundy', () =>
        new THREE.MeshStandardMaterial({ color: '#5c181d', roughness: 0.62 }),
      ),
      bookCream: assetCache.getMaterial('trophy-decor-book-cream', () =>
        new THREE.MeshStandardMaterial({ color: '#e6dcc8', roughness: 0.65 }),
      ),
      certA: assetCache.getMaterial('trophy-decor-cert-a', () =>
        new THREE.MeshStandardMaterial({
          map: createCertificateTexture('PIAGAM PRESTASI', 'Nasional & Internasional'),
          roughness: 0.45,
        }),
      ),
      certB: assetCache.getMaterial('trophy-decor-cert-b', () =>
        new THREE.MeshStandardMaterial({
          map: createCertificateTexture('PENGHARGAAN', 'Tri Dharma Perguruan Tinggi'),
          roughness: 0.45,
        }),
      ),
    }
  }, [])

  const shelfYs = useMemo(
    () => Array.from({ length: shelfCount }, (_, i) => getCabinetShelfTopY(i) - shelfThickness / 2),
    [shelfCount, shelfThickness],
  )

  const doorW = interiorW / 2 - 0.008
  const doorH = bodyH - topBottomThickness * 2 - 0.02
  const doorFrameT = 0.028
  const doorZ = cd / 2 - 0.02

  return (
    <group name="CabinetRoot" position={position} rotation={[0, rotationY, 0]}>
      {/* =================================================================
          1. CABINET STRUCTURE (Side panels, Top & bottom, Back panel, Base pedestal)
          ================================================================= */}
      <group name="CabinetStructure">
        {/* Base Pedestal (Plinth & Base) */}
        <mesh
          name="BasePedestal"
          position={[0, plinthHeight / 2, -0.01]}
          material={materials.plinthBase}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[cw - 0.04, plinthHeight, cd - 0.04]} />
        </mesh>
        {/* Brushed metal plinth reveal */}
        <mesh
          position={[0, plinthHeight - 0.015, cd / 2 - 0.025]}
          material={materials.metalFrame}
        >
          <boxGeometry args={[cw - 0.03, 0.02, 0.015]} />
        </mesh>

        {/* Left & Right Side Panels */}
        {([-1, 1] as const).map((side) => (
          <mesh
            key={`cab-side-${side}`}
            name={side === -1 ? 'SidePanelLeft' : 'SidePanelRight'}
            position={[side * (cw / 2 - sideThickness / 2), plinthHeight + bodyH / 2, 0]}
            material={materials.cabinetBodyWood}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[sideThickness, bodyH, cd]} />
          </mesh>
        ))}

        {/* Top & Bottom Panels */}
        <mesh
          name="TopPanel"
          position={[0, ch - topBottomThickness / 2, 0]}
          material={materials.cabinetBodyWood}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[interiorW, topBottomThickness, cd]} />
        </mesh>
        <mesh
          name="BottomPanel"
          position={[0, plinthHeight + topBottomThickness / 2, 0]}
          material={materials.cabinetBodyWood}
          receiveShadow
        >
          <boxGeometry args={[interiorW, topBottomThickness, cd]} />
        </mesh>

        {/* Fluted Interior Back Panel */}
        <mesh
          name="BackPanel"
          position={[0, plinthHeight + bodyH / 2, -cd / 2 + backThickness / 2]}
          material={materials.backPanelFluted}
          receiveShadow
        >
          <boxGeometry args={[interiorW, bodyH - topBottomThickness * 2, backThickness]} />
        </mesh>
      </group>

      {/* =================================================================
          2. SHELF ASSEMBLY (Shelf 01-05, Shelf supports, Wood material)
          ================================================================= */}
      <group name="ShelfAssembly">
        {shelfYs.map((sy, idx) => (
          <group key={`shelf-${idx + 1}`} name={`Shelf0${idx + 1}`} position={[0, sy, 0.01]}>
            {/* Wood Shelf Board */}
            <mesh material={materials.shelfNaturalWood} castShadow receiveShadow>
              <boxGeometry args={[interiorW - 0.01, shelfThickness, interiorD - 0.02]} />
            </mesh>
            {/* Shelf Supports (Left & Right Metal Brackets) */}
            {([-1, 1] as const).map((side) => (
              <mesh
                key={`support-${idx}-${side}`}
                position={[side * (interiorW / 2 - 0.018), -shelfThickness / 2 - 0.01, 0]}
                material={materials.metalFrame}
              >
                <boxGeometry args={[0.024, 0.018, interiorD - 0.08]} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* =================================================================
          3. LIGHTING ASSEMBLY (3 Layers: Integrated LED Strip + Diffuser, Interior Fill)
          ================================================================= */}
      <group name="LightingAssembly">
        {/* Layer A: Integrated LED Strip (2700K-3000K) + Frosted Diffuser under each shelf & top */}
        {[...shelfYs, ch - topBottomThickness - 0.008].map((ly, idx) => (
          <group key={`led-strip-${idx}`} position={[0, ly - shelfThickness / 2 - 0.008, -0.02]}>
            {/* Warm White Emissive LED Core */}
            <mesh material={materials.ledEmissive}>
              <boxGeometry args={[interiorW - 0.12, 0.008, 0.014]} />
            </mesh>
            {/* Frosted Diffuser Channel */}
            <mesh position={[0, -0.004, 0]} material={materials.ledDiffuser}>
              <boxGeometry args={[interiorW - 0.08, 0.012, 0.028]} />
            </mesh>
          </group>
        ))}

        {/* Layer B: Interior Fill Lighting (Soft warm back-interior illumination) */}
        {!isMobile && (
          <pointLight
            position={[0, ch * 0.62, 0.12]}
            color="#ffe5be"
            intensity={1.35}
            distance={4.2}
            decay={2}
          />
        )}
      </group>

      {/* =================================================================
          4. GLASS ASSEMBLY (Left & Right Glass Doors, Metal Frames, Handles)
          ================================================================= */}
      <group name="GlassAssembly" position={[0, plinthHeight + bodyH / 2, doorZ]}>
        {([-1, 1] as const).map((side) => {
          const doorX = side * (doorW / 2 + 0.003)
          const doorName = side === -1 ? 'LeftGlassDoor' : 'RightGlassDoor'
          return (
            <group key={doorName} name={doorName} position={[doorX, 0, 0]}>
              {/* Clear Reflective Glass Pane */}
              <mesh material={materials.cabinetGlass}>
                <planeGeometry args={[doorW - doorFrameT * 2, doorH - doorFrameT * 2]} />
              </mesh>

              {/* Metal Frame Perimeter */}
              <group name="MetalFrames">
                <mesh
                  position={[-doorW / 2 + doorFrameT / 2, 0, 0]}
                  material={materials.metalFrame}
                >
                  <boxGeometry args={[doorFrameT, doorH, 0.026]} />
                </mesh>
                <mesh
                  position={[doorW / 2 - doorFrameT / 2, 0, 0]}
                  material={materials.metalFrame}
                >
                  <boxGeometry args={[doorFrameT, doorH, 0.026]} />
                </mesh>
                <mesh
                  position={[0, doorH / 2 - doorFrameT / 2, 0]}
                  material={materials.metalFrame}
                >
                  <boxGeometry args={[doorW, doorFrameT, 0.026]} />
                </mesh>
                <mesh
                  position={[0, -doorH / 2 + doorFrameT / 2, 0]}
                  material={materials.metalFrame}
                >
                  <boxGeometry args={[doorW, doorFrameT, 0.026]} />
                </mesh>
              </group>

              {/* Sculptural Metal Door Handle */}
              <group
                name="Handles"
                position={[-side * (doorW / 2 - doorFrameT - 0.045), -0.1, 0.026]}
              >
                <mesh material={materials.metalHandle}>
                  <cylinderGeometry args={[0.009, 0.009, 0.24, 12]} />
                </mesh>
                {([-0.08, 0.08] as const).map((hy, hi) => (
                  <mesh
                    key={`hpin-${hi}`}
                    position={[0, hy, -0.012]}
                    rotation={[Math.PI / 2, 0, 0]}
                    material={materials.metalHandle}
                  >
                    <cylinderGeometry args={[0.006, 0.006, 0.022, 8]} />
                  </mesh>
                ))}
              </group>
            </group>
          )
        })}
      </group>

      {/* =================================================================
          5. DECORATIVE ASSEMBLY (Trophies, Certificates, Vases, Books, Sculptures, Plants, Ornaments)
          ================================================================= */}
      <group name="DecorativeAssembly">
        {children ?? (
          <>
            {/* Shelf 05 (Top): Grand Champion Trophy + Dual Certificates */}
            <group position={[0, getCabinetShelfTopY(4), 0.01]}>
              {/* Center Grand Trophy */}
              <group name="TrophyGrand" position={[0, 0, 0.02]}>
                <mesh position={[0, 0.035, 0]} material={materials.marblePlinth}>
                  <boxGeometry args={[0.16, 0.07, 0.16]} />
                </mesh>
                <mesh position={[0, 0.11, 0]} material={materials.trophyGold}>
                  <cylinderGeometry args={[0.025, 0.045, 0.09, 16]} />
                </mesh>
                <mesh position={[0, 0.23, 0]} material={materials.trophyGold}>
                  <cylinderGeometry args={[0.095, 0.038, 0.16, 20]} />
                </mesh>
                {([-1, 1] as const).map((s) => (
                  <mesh
                    key={`gt-handle-${s}`}
                    position={[s * 0.095, 0.24, 0]}
                    rotation={[0, 0, s === -1 ? Math.PI / 2 : -Math.PI / 2]}
                    material={materials.trophyGold}
                  >
                    <torusGeometry args={[0.042, 0.008, 8, 14, Math.PI]} />
                  </mesh>
                ))}
              </group>

              {/* Left & Right Framed Certificates (Piagam Prestasi) */}
              {([-0.58, 0.58] as const).map((cx, ci) => (
                <group
                  key={`cert-s5-${ci}`}
                  position={[cx, 0.18, -0.06]}
                  rotation={[-0.14, cx < 0 ? 0.12 : -0.12, 0]}
                >
                  <mesh material={materials.cabinetBodyWood}>
                    <boxGeometry args={[0.28, 0.34, 0.022]} />
                  </mesh>
                  <mesh position={[0, 0, 0.012]} material={ci === 0 ? materials.certA : materials.certB}>
                    <planeGeometry args={[0.23, 0.29]} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* Shelf 04: Silver/Gold Trophies + Sculptural Obelisk + Certificate */}
            <group position={[0, getCabinetShelfTopY(3), 0.01]}>
              <group position={[-0.55, 0, 0.02]}>
                <mesh position={[0, 0.03, 0]} material={materials.marblePlinth}>
                  <cylinderGeometry args={[0.065, 0.075, 0.06, 16]} />
                </mesh>
                <mesh position={[0, 0.17, 0]} material={materials.trophySilver}>
                  <cylinderGeometry args={[0.07, 0.025, 0.22, 16]} />
                </mesh>
              </group>
              <group position={[0.05, 0, -0.05]} rotation={[-0.12, 0, 0]}>
                <mesh material={materials.metalHandle}>
                  <boxGeometry args={[0.3, 0.36, 0.02]} />
                </mesh>
                <mesh position={[0, 0, 0.012]} material={materials.certB}>
                  <planeGeometry args={[0.25, 0.31]} />
                </mesh>
              </group>
              {/* Sculptural Geometric Obelisk */}
              <group name="SculptureObelisk" position={[0.6, 0, 0.02]}>
                <mesh position={[0, 0.03, 0]} material={materials.marblePlinth}>
                  <boxGeometry args={[0.13, 0.06, 0.13]} />
                </mesh>
                <mesh position={[0, 0.19, 0]} material={materials.trophyGold}>
                  <coneGeometry args={[0.048, 0.26, 4]} />
                </mesh>
              </group>
            </group>

            {/* Shelf 03: Sculpture + Ceramic Vase + Stacked Academic Books */}
            <group position={[0, getCabinetShelfTopY(2), 0.01]}>
              {/* Stacked Books */}
              <group name="BooksStack" position={[-0.62, 0, 0.02]}>
                <mesh position={[0, 0.022, 0]} material={materials.bookNavy}>
                  <boxGeometry args={[0.26, 0.044, 0.18]} />
                </mesh>
                <mesh position={[0.01, 0.064, -0.01]} rotation={[0, 0.08, 0]} material={materials.bookBurgundy}>
                  <boxGeometry args={[0.24, 0.04, 0.17]} />
                </mesh>
                <mesh position={[-0.01, 0.102, 0]} rotation={[0, -0.06, 0]} material={materials.bookCream}>
                  <boxGeometry args={[0.22, 0.036, 0.16]} />
                </mesh>
              </group>
              {/* Center Sculptural Ring Ornament */}
              <group name="OrnamentRing" position={[0, 0, 0.02]}>
                <mesh position={[0, 0.025, 0]} material={materials.marblePlinth}>
                  <boxGeometry args={[0.14, 0.05, 0.1]} />
                </mesh>
                <mesh position={[0, 0.14, 0]} material={materials.trophyGold}>
                  <torusGeometry args={[0.085, 0.016, 12, 24]} />
                </mesh>
              </group>
              {/* Ceramic Vase */}
              <group name="CeramicVase" position={[0.62, 0, 0.02]}>
                <mesh position={[0, 0.11, 0]} material={materials.ceramicVase}>
                  <cylinderGeometry args={[0.045, 0.075, 0.22, 16]} />
                </mesh>
                <mesh position={[0, 0.24, 0]} material={materials.ceramicVase}>
                  <cylinderGeometry args={[0.032, 0.045, 0.05, 16]} />
                </mesh>
              </group>
            </group>

            {/* Shelf 02: Certificate + Silver Trophy + Potted Heritage Plant */}
            <group position={[0, getCabinetShelfTopY(1), 0.01]}>
              <group position={[-0.58, 0, -0.05]} rotation={[-0.12, 0.1, 0]}>
                <mesh material={materials.cabinetBodyWood}>
                  <boxGeometry args={[0.27, 0.33, 0.02]} />
                </mesh>
                <mesh position={[0, 0, 0.012]} material={materials.certA}>
                  <planeGeometry args={[0.22, 0.28]} />
                </mesh>
              </group>
              <group position={[0.02, 0, 0.02]}>
                <mesh position={[0, 0.03, 0]} material={materials.marblePlinth}>
                  <boxGeometry args={[0.12, 0.06, 0.12]} />
                </mesh>
                <mesh position={[0, 0.16, 0]} material={materials.trophySilver}>
                  <cylinderGeometry args={[0.068, 0.028, 0.2, 16]} />
                </mesh>
              </group>
              {/* Potted Plant */}
              <group name="PottedPlant" position={[0.62, 0, 0.02]}>
                <mesh position={[0, 0.06, 0]} material={materials.ceramicVase}>
                  <cylinderGeometry args={[0.075, 0.055, 0.12, 14]} />
                </mesh>
                <mesh position={[0, 0.16, 0]} material={materials.foliageGreen}>
                  <dodecahedronGeometry args={[0.095, 1]} />
                </mesh>
                <mesh position={[0.04, 0.22, 0.02]} material={materials.foliageGreen}>
                  <dodecahedronGeometry args={[0.06, 1]} />
                </mesh>
              </group>
            </group>

            {/* Shelf 01 (Bottom): Large Ceramic Vessel + Archival Volumes + Brass Sphere */}
            <group position={[0, getCabinetShelfTopY(0), 0.01]}>
              <group position={[-0.58, 0, 0.02]}>
                <mesh position={[0, 0.13, 0]} material={materials.ceramicVase}>
                  <cylinderGeometry args={[0.055, 0.095, 0.26, 16]} />
                </mesh>
              </group>
              <group position={[0, 0, 0.02]}>
                <mesh position={[0, 0.02, 0]} material={materials.marblePlinth}>
                  <cylinderGeometry args={[0.08, 0.09, 0.04, 16]} />
                </mesh>
                <mesh position={[0, 0.11, 0]} material={materials.trophyGold}>
                  <sphereGeometry args={[0.075, 20, 16]} />
                </mesh>
              </group>
              <group position={[0.58, 0, 0.02]}>
                {[-0.08, -0.02, 0.04, 0.1].map((bx, bi) => (
                  <mesh
                    key={`upright-book-${bi}`}
                    position={[bx, 0.13, 0]}
                    material={
                      bi % 3 === 0
                        ? materials.bookNavy
                        : bi % 3 === 1
                          ? materials.bookBurgundy
                          : materials.bookCream
                    }
                  >
                    <boxGeometry args={[0.042, 0.26, 0.18]} />
                  </mesh>
                ))}
              </group>
            </group>
          </>
        )}
      </group>
    </group>
  )
}
