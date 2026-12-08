import { useMemo } from 'react'
import { ZONE3_PALETTE, ZONE3_THEATER } from '../layout'
import { getZone3Materials } from '../zone3Materials'
import { createKioskStandbyTexture } from '../textures'

export interface KioskUnit {
  id: string
  title: string
  badge: string
  defaultPeriod: '1956–1961' | '1962–1979' | '1980–1995'
  position: [number, number, number]
  rotationY: number
}

export const HERITAGE_KIOSKS: KioskUnit[] = [
  {
    id: 'kiosk-front-left',
    title: 'Kiosk Pendirian & Yayasan',
    badge: '1956–1961',
    defaultPeriod: '1956–1961',
    position: [-8.9, 0, -7.9],
    rotationY: 0.45,
  },
  {
    id: 'kiosk-front-right',
    title: 'Kiosk Riset & Kelautan',
    badge: '1962–1979',
    defaultPeriod: '1962–1979',
    position: [8.9, 0, -7.9],
    rotationY: -0.45,
  },
  {
    id: 'kiosk-rear-left',
    title: 'Kiosk Linimasa Sejarah',
    badge: '1956–1995',
    defaultPeriod: '1956–1961',
    position: [-9.1, ZONE3_THEATER.concourseY, 12.8],
    rotationY: 2.75,
  },
  {
    id: 'kiosk-rear-right',
    title: 'Kiosk Transformasi Kampus',
    badge: '1980–1995',
    defaultPeriod: '1980–1995',
    position: [9.1, ZONE3_THEATER.concourseY, 12.8],
    rotationY: -2.75,
  },
]

interface InteractiveKioskProps {
  hoveredId: string | null
  onOpenKiosk: (period: '1956–1961' | '1962–1979' | '1980–1995') => void
  onHover: (id: string | null) => void
}

/**
 * 4 Angled Touchscreen Heritage Kiosks (Dark Walnut + Antique Brass Trim)
 */
export function InteractiveKiosk({
  hoveredId,
  onOpenKiosk,
  onHover,
}: InteractiveKioskProps) {
  const mats = useMemo(() => getZone3Materials(), [])

  return (
    <group>
      {HERITAGE_KIOSKS.map((kiosk) => (
        <KioskMesh
          key={kiosk.id}
          kiosk={kiosk}
          mats={mats}
          isHovered={hoveredId === kiosk.id}
          onSelect={() => onOpenKiosk(kiosk.defaultPeriod)}
          onHover={(h) => onHover(h ? kiosk.id : null)}
        />
      ))}
    </group>
  )
}

function KioskMesh({
  kiosk,
  mats,
  isHovered,
  onSelect,
  onHover,
}: {
  kiosk: KioskUnit
  mats: ReturnType<typeof getZone3Materials>
  isHovered: boolean
  onSelect: () => void
  onHover: (hover: boolean) => void
}) {
  const screenTex = useMemo(
    () => createKioskStandbyTexture(kiosk.title, kiosk.badge),
    [kiosk.title, kiosk.badge],
  )

  return (
    <group
      position={kiosk.position}
      rotation={[0, kiosk.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover(true)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        onHover(false)
      }}
    >
      {/* Walnut Plinth Base */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[1.05, 0.16, 0.72]} />
        <primitive object={mats.screenFrame} attach="material" />
      </mesh>
      {/* Main Cabinet */}
      <mesh position={[0, 0.56, 0]} receiveShadow>
        <boxGeometry args={[0.92, 0.8, 0.56]} />
        <primitive object={mats.sideWallPanels} attach="material" />
      </mesh>
      {/* Warm Gold Accent Strip */}
      <mesh position={[0, 0.97, 0]}>
        <boxGeometry args={[0.96, 0.03, 0.6]} />
        <primitive object={mats.antiqueBrass} attach="material" />
      </mesh>

      {/* Slanted Touchscreen Housing */}
      <group position={[0, 1.08, 0.02]} rotation={[-0.68, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.96, 0.62, 0.07]} />
          <primitive object={isHovered ? mats.antiqueBrass : mats.screenFrame} attach="material" />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <planeGeometry args={[0.88, 0.54]} />
          <meshStandardMaterial
            map={screenTex}
            emissiveMap={screenTex}
            emissive="#ffffff"
            emissiveIntensity={isHovered ? 0.85 : 0.55}
            roughness={0.4}
            metalness={0.05}
            envMapIntensity={0}
          />
        </mesh>
      </group>

      {/* Brass Floor Glow Accent */}
      <mesh position={[0, 0.01, 0.37]}>
        <boxGeometry args={[0.85, 0.02, 0.03]} />
        <meshStandardMaterial
          color={ZONE3_PALETTE.warmGoldLight}
          emissive={ZONE3_PALETTE.warmGoldLight}
          emissiveIntensity={isHovered ? 2.2 : 1.3}
          envMapIntensity={0}
        />
      </mesh>
    </group>
  )
}
