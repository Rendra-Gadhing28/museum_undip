import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { assetCache } from './cache'

export type ParallelLightVariant =
  | 'heritage-alabaster'
  | 'regal-lantern'
  | 'architectural-halo'
  | 'royal-blade'

export interface ParallelDecorativeLightsProps {
  variant: ParallelLightVariant
  roomWidth: number
  roomLength: number
  ceilingY: number
  isMobile?: boolean
  active?: boolean
  intensityScale?: number
}

function getRadialGlowTexture(key: string, innerHex: string, midHex: string): THREE.CanvasTexture {
  return assetCache.getTexture(`pdl-radial-${key}`, () => {
    const size = 128
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, size, size)

    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2)
    grad.addColorStop(0.0, innerHex)
    grad.addColorStop(0.38, midHex)
    grad.addColorStop(1.0, 'rgba(255, 220, 160, 0.0)')

    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  })
}

function getVolumetricConeTexture(key: string): THREE.CanvasTexture {
  return assetCache.getTexture(`pdl-cone-${key}`, () => {
    const size = 128
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, size, size)

    const grad = ctx.createLinearGradient(0, 0, 0, size)
    grad.addColorStop(0.0, 'rgba(255, 236, 196, 0.28)')
    grad.addColorStop(0.45, 'rgba(255, 226, 174, 0.11)')
    grad.addColorStop(1.0, 'rgba(255, 220, 160, 0.0)')

    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  })
}

/**
 * HeritageWallSconce: Lampu dinding kuningan paralel dengan pendar hangat atas-bawah
 * untuk ditempatkan di pilaster dinding ruangan yang memanjang.
 */
export function HeritageWallSconce({
  position,
  rotationY = 0,
  variant = 'classic',
  isMobile = false,
}: {
  position: [number, number, number]
  rotationY?: number
  variant?: 'classic' | 'modern'
  isMobile?: boolean
}) {
  const mats = useMemo(() => {
    return {
      brass: assetCache.getMaterial('pdl-sconce-brass', () => new THREE.MeshStandardMaterial({
        color: '#c9a252',
        metalness: 0.88,
        roughness: 0.24,
      })),
      darkMetal: assetCache.getMaterial('pdl-sconce-dark', () => new THREE.MeshStandardMaterial({
        color: '#1e2229',
        metalness: 0.78,
        roughness: 0.35,
      })),
      shadeGlow: assetCache.getMaterial('pdl-sconce-shade', () => new THREE.MeshStandardMaterial({
        color: '#fff9eb',
        emissive: '#ffdca0',
        emissiveIntensity: 1.9,
        roughness: 0.28,
      })),
      wallWash: assetCache.getMaterial('pdl-sconce-wash', () => new THREE.MeshBasicMaterial({
        map: getRadialGlowTexture('sconce-warm', 'rgba(255,232,188,0.42)', 'rgba(255,214,150,0.14)'),
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })),
    }
  }, [])

  const geos = useMemo(() => {
    return {
      backplate: assetCache.getGeometry('pdl-sc-backplate', () => new THREE.BoxGeometry(0.16, 0.36, 0.03)),
      arm: assetCache.getGeometry('pdl-sc-arm', () => new THREE.BoxGeometry(0.03, 0.03, 0.16)),
      shadeClassic: assetCache.getGeometry('pdl-sc-shade-classic', () => new THREE.CylinderGeometry(0.08, 0.13, 0.22, 16)),
      shadeModern: assetCache.getGeometry('pdl-sc-shade-modern', () => new THREE.BoxGeometry(0.09, 0.54, 0.07)),
      washPlane: assetCache.getGeometry('pdl-sc-wash', () => new THREE.PlaneGeometry(1.15, 1.85)),
    }
  }, [])

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh
        position={[0, 0, 0.015]}
        geometry={geos.backplate}
        material={variant === 'modern' ? mats.darkMetal : mats.brass}
      />
      {variant === 'classic' ? (
        <>
          <mesh position={[0, -0.04, 0.09]} geometry={geos.arm} material={mats.brass} />
          <mesh position={[0, 0.08, 0.14]} geometry={geos.shadeClassic} material={mats.shadeGlow} />
        </>
      ) : (
        <mesh position={[0, 0.02, 0.065]} geometry={geos.shadeModern} material={mats.shadeGlow} />
      )}
      {!isMobile && (
        <mesh position={[0, 0.06, 0.03]} geometry={geos.washPlane} material={mats.wallWash} />
      )}
    </group>
  )
}

/**
 * ParallelDecorativeLights:
 * Rangkaian paralel lampu gantung hias arsitektural (2 baris × 5 bay = 10 unit)
 * lengkap dengan soft volumetric halo, floor light pool, dan subtle warm shimmer (±4%).
 */
export function ParallelDecorativeLights({
  variant,
  roomWidth,
  roomLength,
  ceilingY,
  isMobile = false,
  active = true,
  intensityScale = 1,
}: ParallelDecorativeLightsProps) {
  const glowMatARef = useRef<THREE.MeshStandardMaterial | null>(null)
  const glowMatBRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const haloMatARef = useRef<THREE.MeshBasicMaterial | null>(null)
  const haloMatBRef = useRef<THREE.MeshBasicMaterial | null>(null)

  const rowOffsetX = useMemo(() => {
    if (variant === 'heritage-alabaster') return Math.min(roomWidth * 0.22, 5.2)
    if (variant === 'regal-lantern') return Math.min(roomWidth * 0.21, 4.6)
    if (variant === 'architectural-halo') return Math.min(roomWidth * 0.22, 5.0)
    return Math.min(roomWidth * 0.22, 4.8)
  }, [variant, roomWidth])

  const zPositions = useMemo(() => {
    const count = 5
    const margin = Math.max(3.8, roomLength * 0.16)
    const span = roomLength - margin * 2
    return Array.from({ length: count }, (_, i) => -span / 2 + (i * span) / (count - 1))
  }, [roomLength])

  const mats = useMemo(() => {
    const isCoolChampagne = variant === 'royal-blade'
    const emissiveHex = isCoolChampagne ? '#ffe9c4' : '#ffdb9e'
    const baseIntensity = isCoolChampagne ? 2.35 : 2.15

    const glowA = assetCache.getMaterial(`pdl-glow-a-${variant}`, () => new THREE.MeshStandardMaterial({
      color: '#fffbf2',
      emissive: emissiveHex,
      emissiveIntensity: baseIntensity,
      roughness: 0.2,
    }))
    const glowB = assetCache.getMaterial(`pdl-glow-b-${variant}`, () => new THREE.MeshStandardMaterial({
      color: '#fffbf2',
      emissive: emissiveHex,
      emissiveIntensity: baseIntensity,
      roughness: 0.2,
    }))
    const haloA = assetCache.getMaterial(`pdl-halo-a-${variant}`, () => new THREE.MeshBasicMaterial({
      map: getRadialGlowTexture(
        variant,
        isCoolChampagne ? 'rgba(255,244,218,0.42)' : 'rgba(255,230,178,0.44)',
        'rgba(255,216,148,0.14)',
      ),
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }))
    const haloB = assetCache.getMaterial(`pdl-halo-b-${variant}`, () => new THREE.MeshBasicMaterial({
      map: getRadialGlowTexture(
        variant,
        isCoolChampagne ? 'rgba(255,244,218,0.42)' : 'rgba(255,230,178,0.44)',
        'rgba(255,216,148,0.14)',
      ),
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }))

    glowMatARef.current = glowA
    glowMatBRef.current = glowB
    haloMatARef.current = haloA
    haloMatBRef.current = haloB

    return {
      brass: assetCache.getMaterial('pdl-gold-brass', () => new THREE.MeshStandardMaterial({
        color: '#c9a252',
        metalness: 0.88,
        roughness: 0.24,
      })),
      darkBronze: assetCache.getMaterial('pdl-dark-bronze', () => new THREE.MeshStandardMaterial({
        color: '#1b1d22',
        metalness: 0.82,
        roughness: 0.34,
      })),
      crystal: assetCache.getMaterial('pdl-crystal-prism', () => new THREE.MeshStandardMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.72,
        roughness: 0.06,
        metalness: 0.18,
      })),
      glowA,
      glowB,
      haloA,
      haloB,
      coneBeam: assetCache.getMaterial('pdl-cone-beam', () => new THREE.MeshBasicMaterial({
        map: getVolumetricConeTexture('warm-gold'),
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })),
      floorPool: assetCache.getMaterial('pdl-floor-pool', () => new THREE.MeshBasicMaterial({
        map: getRadialGlowTexture('floor-pool', 'rgba(255,226,172,0.16)', 'rgba(255,212,140,0.06)'),
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })),
    }
  }, [variant])

  const geos = useMemo(() => {
    return {
      canopy: assetCache.getGeometry('pdl-canopy', () => new THREE.CylinderGeometry(0.18, 0.22, 0.06, 16)),
      rodLong: assetCache.getGeometry('pdl-rod-long', () => new THREE.CylinderGeometry(0.018, 0.018, 1.05, 10)),
      rodMed: assetCache.getGeometry('pdl-rod-med', () => new THREE.CylinderGeometry(0.014, 0.014, 0.82, 10)),
      // Heritage Alabaster
      alabasterRingOuter: assetCache.getGeometry('pdl-ala-ring-outer', () => new THREE.TorusGeometry(0.58, 0.028, 10, 28)),
      alabasterRingInner: assetCache.getGeometry('pdl-ala-ring-inner', () => new THREE.TorusGeometry(0.36, 0.022, 10, 24)),
      alabasterBowl: assetCache.getGeometry('pdl-ala-bowl', () => new THREE.CylinderGeometry(0.56, 0.34, 0.24, 24, 1, true)),
      alabasterCore: assetCache.getGeometry('pdl-ala-core', () => new THREE.SphereGeometry(0.2, 14, 14)),
      crystalSkirt: assetCache.getGeometry('pdl-crystal-skirt', () => new THREE.CylinderGeometry(0.36, 0.38, 0.22, 18, 1, true)),
      // Regal Lantern
      lanternRingTop: assetCache.getGeometry('pdl-reg-ring-top', () => new THREE.TorusGeometry(0.42, 0.026, 10, 24)),
      lanternRingBot: assetCache.getGeometry('pdl-reg-ring-bot', () => new THREE.TorusGeometry(0.3, 0.022, 10, 20)),
      lanternCore: assetCache.getGeometry('pdl-reg-core', () => new THREE.CylinderGeometry(0.16, 0.12, 0.36, 16)),
      // Architectural Halo
      haloOuter: assetCache.getGeometry('pdl-arch-halo-outer', () => new THREE.TorusGeometry(0.68, 0.028, 10, 32)),
      haloInner: assetCache.getGeometry('pdl-arch-halo-inner', () => new THREE.TorusGeometry(0.42, 0.022, 10, 24)),
      haloBar: assetCache.getGeometry('pdl-arch-bar', () => new THREE.BoxGeometry(1.36, 0.03, 0.04)),
      // Royal Blade
      bladeFrame: assetCache.getGeometry('pdl-blade-frame', () => new THREE.BoxGeometry(0.14, 0.07, 1.9)),
      bladeEmitter: assetCache.getGeometry('pdl-blade-emit', () => new THREE.BoxGeometry(0.08, 0.03, 1.82)),
      bladeRing: assetCache.getGeometry('pdl-blade-ring', () => new THREE.TorusGeometry(0.34, 0.02, 10, 24)),
      // Halos & Volumetric Cones
      haloDisc: assetCache.getGeometry('pdl-halo-disc', () => new THREE.PlaneGeometry(2.6, 2.6)),
      coneBeam: assetCache.getGeometry('pdl-cone-beam-geo', () => new THREE.CylinderGeometry(0.36, 1.45, 3.2, 16, 1, true)),
      floorPool: assetCache.getGeometry('pdl-floor-pool-geo', () => new THREE.PlaneGeometry(3.8, 3.8)),
    }
  }, [])

  // Subtle warm shimmer (±4%) tanpa React re-render — hanya saat ruang aktif
  useFrame(({ clock }) => {
    if (!active) return
    const t = clock.elapsedTime
    const waveA = 1 + Math.sin(t * 1.4) * 0.04
    const waveB = 1 + Math.sin(t * 1.4 + Math.PI * 0.65) * 0.04
    const baseI = (variant === 'royal-blade' ? 2.35 : 2.15) * intensityScale

    if (glowMatARef.current) glowMatARef.current.emissiveIntensity = baseI * waveA
    if (glowMatBRef.current) glowMatBRef.current.emissiveIntensity = baseI * waveB
    if (haloMatARef.current) haloMatARef.current.opacity = 0.56 * intensityScale * waveA
    if (haloMatBRef.current) haloMatBRef.current.opacity = 0.56 * intensityScale * waveB
  })

  return (
    <group>
      {[-rowOffsetX, rowOffsetX].map((rx, rowIdx) =>
        zPositions.map((rz, colIdx) => {
          const isPhaseA = (rowIdx + colIdx) % 2 === 0
          const glowMat = isPhaseA ? mats.glowA : mats.glowB
          const haloMat = isPhaseA ? mats.haloA : mats.haloB

          return (
            <group key={`pdl-${rowIdx}-${colIdx}`} position={[rx, 0, rz]}>
              {/* Fixture menggantung dari plafon */}
              <group position={[0, ceilingY, 0]}>
                <mesh geometry={geos.canopy} material={variant === 'architectural-halo' ? mats.darkBronze : mats.brass} />

                {variant === 'heritage-alabaster' && (
                  <>
                    <mesh position={[0, -0.52, 0]} geometry={geos.rodLong} material={mats.brass} />
                    <group position={[0, -1.08, 0]}>
                      <mesh rotation={[Math.PI / 2, 0, 0]} geometry={geos.alabasterRingOuter} material={mats.brass} />
                      <mesh position={[0, -0.14, 0]} geometry={geos.alabasterBowl} material={glowMat} />
                      <mesh position={[0, -0.05, 0]} geometry={geos.alabasterCore} material={glowMat} />
                      <mesh position={[0, -0.32, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={geos.alabasterRingInner} material={mats.brass} />
                      <mesh position={[0, -0.44, 0]} geometry={geos.crystalSkirt} material={mats.crystal} />
                    </group>
                  </>
                )}

                {variant === 'regal-lantern' && (
                  <>
                    <mesh position={[0, -0.42, 0]} geometry={geos.rodMed} material={mats.brass} />
                    <group position={[0, -0.88, 0]}>
                      <mesh rotation={[Math.PI / 2, 0, 0]} geometry={geos.lanternRingTop} material={mats.brass} />
                      <mesh position={[0, -0.16, 0]} geometry={geos.lanternCore} material={glowMat} />
                      <mesh position={[0, -0.32, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={geos.lanternRingBot} material={mats.brass} />
                    </group>
                  </>
                )}

                {variant === 'architectural-halo' && (
                  <>
                    <mesh position={[-0.45, -0.42, 0]} geometry={geos.rodMed} material={mats.darkBronze} />
                    <mesh position={[0.45, -0.42, 0]} geometry={geos.rodMed} material={mats.darkBronze} />
                    <group position={[0, -0.85, 0]}>
                      <mesh geometry={geos.haloBar} material={mats.darkBronze} />
                      <mesh rotation={[Math.PI / 2, 0, 0]} geometry={geos.haloOuter} material={glowMat} />
                      <mesh position={[0, -0.16, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={geos.haloInner} material={mats.brass} />
                    </group>
                  </>
                )}

                {variant === 'royal-blade' && (
                  <>
                    <mesh position={[0, -0.42, -0.65]} geometry={geos.rodMed} material={mats.darkBronze} />
                    <mesh position={[0, -0.42, 0.65]} geometry={geos.rodMed} material={mats.darkBronze} />
                    <group position={[0, -0.84, 0]}>
                      <mesh geometry={geos.bladeFrame} material={mats.darkBronze} />
                      <mesh position={[0, -0.03, 0]} geometry={geos.bladeEmitter} material={glowMat} />
                      <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={geos.bladeRing} material={mats.brass} />
                    </group>
                  </>
                )}

                {/* Soft Volumetric Halo & Downward Cone */}
                <mesh
                  position={[0, -1.25, 0]}
                  rotation={[Math.PI / 2, 0, 0]}
                  geometry={geos.haloDisc}
                  material={haloMat}
                />
                {!isMobile && (
                  <mesh
                    position={[0, -2.85, 0]}
                    geometry={geos.coneBeam}
                    material={mats.coneBeam}
                  />
                )}
              </group>

              {/* Pantulan cahaya hangat lembut di lantai */}
              {!isMobile && (
                <mesh
                  position={[0, 0.025, 0]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  geometry={geos.floorPool}
                  material={mats.floorPool}
                />
              )}
            </group>
          )
        }),
      )}
    </group>
  )
}
