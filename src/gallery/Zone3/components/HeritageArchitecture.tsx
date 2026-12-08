import { useMemo } from 'react'
import * as THREE from 'three'
import { Text } from '@react-three/drei'
import { ZONE3_DIRECTORY_POS, ZONE3_HALL, ZONE3_HALL_CENTER_Z, ZONE3_HALL_LENGTH, ZONE3_PALETTE, ZONE3_THEATER } from '../layout'
import { getZone3Materials } from '../zone3Materials'
import { createStageMedallionTexture, createUndipBannerTexture } from '../textures'

interface HeritageArchitectureProps {
  isHighQuality?: boolean
  isNearDirectory?: boolean
  hoveredId?: string | null
  onExitZone?: () => void
  onHover?: (id: string | null) => void
}

/**
 * Zone 3 Architectural Shell (24m × 20m × 9m)
 * - Main Floor: Travertine 001
 * - Circular Stage Platform: Marble 014 with Indonesian-inspired geometric medallion
 * - Main Walls: Plaster 001 (Ivory) + Wood 084 A lower walnut wainscoting + Travertine 007 pilasters
 * - Acoustic Ceiling: Fabric 083 dark acoustic panels with 3000K warm cove ring over stage
 * - Flanking UNDIP Deep Navy Ceremonial Banners
 * - Rear Entrance Welcome Area & Exit Transition Portal
 */
export function HeritageArchitecture({
  isHighQuality = true,
  isNearDirectory = false,
  hoveredId = null,
  onExitZone,
  onHover,
}: HeritageArchitectureProps) {
  const mats = useMemo(() => getZone3Materials(), [])
  const stageMedallionTex = useMemo(() => createStageMedallionTexture(), [])
  const bannerTex = useMemo(() => createUndipBannerTexture(), [])

  const halfW = ZONE3_HALL.halfWidth
  const width = halfW * 2
  const height = ZONE3_HALL.height
  const length = ZONE3_HALL_LENGTH
  const centerZ = ZONE3_HALL_CENTER_Z
  const { stageCenter, stageRadius, stageHeight } = ZONE3_THEATER

  const sconceGlowMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fff4da',
        emissive: '#f5d28e',
        emissiveIntensity: 1.9,
        roughness: 0.25,
        envMapIntensity: 0,
      }),
    [],
  )

  return (
    <group>
      {/* ================================================================
          1. MAIN TRAVERTINE FLOOR (Travertine 001) & STAGE (Marble 014)
         ================================================================ */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, centerZ]} receiveShadow>
        <planeGeometry args={[width, length]} />
        <primitive object={mats.mainFloor} attach="material" />
      </mesh>

      {/* Circular Elevated Stage Platform */}
      <group position={[stageCenter[0], 0, stageCenter[2]]}>
        {/* Outer stepped brass ring */}
        <mesh position={[0, stageHeight / 2 - 0.05, 0]} receiveShadow>
          <cylinderGeometry args={[stageRadius + 0.16, stageRadius + 0.24, stageHeight - 0.08, 48]} />
          <primitive object={mats.sideWallPanels} attach="material" />
        </mesh>
        {/* Main Marble 014 Stage Cylinder */}
        <mesh position={[0, stageHeight / 2, 0]} receiveShadow>
          <cylinderGeometry args={[stageRadius, stageRadius, stageHeight, 48]} />
          <primitive object={mats.stageFloor} attach="material" />
        </mesh>
        {/* Top Stage Medallion Inlay */}
        <mesh position={[0, stageHeight + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[stageRadius - 0.14, 48]} />
          <meshStandardMaterial
            map={stageMedallionTex}
            roughness={0.32}
            metalness={0.08}
            envMapIntensity={isHighQuality ? 0.35 : 0}
          />
        </mesh>
        {/* Warm Gold Stage Edge Strip */}
        <mesh position={[0, stageHeight - 0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[stageRadius + 0.01, 0.024, 10, 48]} />
          <primitive object={mats.aisleGoldGlow} attach="material" />
        </mesh>
      </group>

      {/* ================================================================
          2. PERIMETER WALLS (Plaster 001 + Wood 084 A + Travertine 007)
         ================================================================ */}
      {/* Rear Wall behind Curved Screen (Dark Walnut / Acoustic Backdrop) */}
      <mesh position={[0, height / 2, ZONE3_HALL.zBack]} receiveShadow>
        <planeGeometry args={[width, height]} />
        <primitive object={mats.screenFrame} attach="material" />
      </mesh>

      {/* Front Entrance & Exit Wall */}
      <group position={[0, height / 2, ZONE3_HALL.zFront]} rotation={[0, Math.PI, 0]}>
        <mesh receiveShadow>
          <planeGeometry args={[width, height]} />
          <primitive object={mats.mainWalls} attach="material" />
        </mesh>
        {/* Walnut Wainscoting above concourse */}
        <mesh position={[0, -height / 2 + ZONE3_THEATER.concourseY + 0.72, 0.04]}>
          <boxGeometry args={[width, 1.44, 0.08]} />
          <primitive object={mats.sideWallPanels} attach="material" />
        </mesh>
        {/* Entrance Welcome Header */}
        <group position={[0, 1.55, 0.1]}>
          <mesh>
            <boxGeometry args={[8.4, 1.25, 0.12]} />
            <primitive object={mats.antiqueBrass} attach="material" />
          </mesh>
          <mesh position={[0, 0, 0.07]}>
            <boxGeometry args={[8.2, 1.08, 0.02]} />
            <meshStandardMaterial color={ZONE3_PALETTE.deepNavy} roughness={0.7} />
          </mesh>
          <Text position={[0, 0.2, 0.09]} fontSize={0.22} color={ZONE3_PALETTE.antiqueGold} anchorX="center" anchorY="middle">
            ZONA 3 • THE HERITAGE OF UNDIP
          </Text>
          <Text position={[0, -0.18, 0.09]} fontSize={0.24} color={ZONE3_PALETTE.warmIvory} anchorX="center" anchorY="middle">
            CURVED IMMERSIVE HERITAGE THEATER
          </Text>
        </group>
      </group>

      {/* Left & Right Ivory Limestone Side Walls + Walnut Wainscoting */}
      {([-1, 1] as const).map((side) => {
        const wallX = side * halfW
        const rotY = side === -1 ? Math.PI / 2 : -Math.PI / 2
        return (
          <group key={`side-wall-${side}`} position={[wallX, 0, centerZ]} rotation={[0, rotY, 0]}>
            {/* Main Ivory Plaster Wall */}
            <mesh position={[0, height / 2, 0]} receiveShadow>
              <planeGeometry args={[length, height]} />
              <primitive object={mats.mainWalls} attach="material" />
            </mesh>
            {/* Wood 084 A Lower Walnut Wainscoting */}
            <mesh position={[0, 0.72, 0.05]}>
              <boxGeometry args={[length, 1.44, 0.1]} />
              <primitive object={mats.sideWallPanels} attach="material" />
            </mesh>
            <mesh position={[0, 1.46, 0.08]}>
              <boxGeometry args={[length, 0.05, 0.08]} />
              <primitive object={mats.antiqueBrass} attach="material" />
            </mesh>
            {/* Upper Ivory Cornice */}
            <mesh position={[0, height - 0.3, 0.12]}>
              <boxGeometry args={[length, 0.6, 0.24]} />
              <primitive object={mats.decorativeStone} attach="material" />
            </mesh>

            {/* Travertine 007 Decorative Limestone Pilasters & Brass Wall Sconces */}
            {[-12.5, -6.5, -0.5, 5.5, 11.5].map((pz, pIdx) => (
              <group key={`pilaster-${side}-${pIdx}`} position={[pz, 0, 0.1]}>
                <mesh position={[0, height / 2, 0]} castShadow={isHighQuality}>
                  <boxGeometry args={[0.56, height - 0.6, 0.18]} />
                  <primitive object={mats.decorativeStone} attach="material" />
                </mesh>
                <mesh position={[0, height - 0.55, 0.04]}>
                  <boxGeometry args={[0.66, 0.12, 0.24]} />
                  <primitive object={mats.antiqueBrass} attach="material" />
                </mesh>
                {/* Vertical Wall Sconce Light */}
                <mesh position={[0, 4.1, 0.12]}>
                  <boxGeometry args={[0.1, 1.35, 0.06]} />
                  <primitive object={sconceGlowMat} attach="material" />
                </mesh>
                <mesh position={[0, 4.1, 0.1]}>
                  <boxGeometry args={[0.16, 1.46, 0.03]} />
                  <primitive object={mats.antiqueBrass} attach="material" />
                </mesh>
              </group>
            ))}
          </group>
        )
      })}

      {/* ================================================================
          3. FLANKING UNDIP CEREMONIAL NAVY BANNERS
         ================================================================ */}
      {([-10.4, 10.4] as const).map((bx, idx) => (
        <group key={`banner-${idx}`} position={[bx, 5.9, -13.2]} rotation={[0, idx === 0 ? 0.35 : -0.35, 0]}>
          <mesh>
            <boxGeometry args={[1.86, 3.66, 0.08]} />
            <primitive object={mats.antiqueBrass} attach="material" />
          </mesh>
          <mesh position={[0, 0, 0.045]}>
            <planeGeometry args={[1.74, 3.54]} />
            <meshStandardMaterial map={bannerTex} roughness={0.65} metalness={0.05} />
          </mesh>
        </group>
      ))}

      {/* ================================================================
          4. DARK ACOUSTIC CEILING PANELS (Fabric 083) & WARM 3000K COVE
         ================================================================ */}
      <group position={[0, height, centerZ]}>
        {/* Main Dark Acoustic Ceiling Deck */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[width, length]} />
          <primitive object={mats.acousticPanels} attach="material" />
        </mesh>

        {/* Walnut Coffer Grid Framing */}
        {[-10, -5, 0, 5, 10].map((bx) => (
          <mesh key={`ceil-x-${bx}`} position={[bx, -0.14, 0]}>
            <boxGeometry args={[0.32, 0.28, length]} />
            <primitive object={mats.sideWallPanels} attach="material" />
          </mesh>
        ))}
        {[-12, -6, 0, 6, 12].map((bz) => (
          <mesh key={`ceil-z-${bz}`} position={[0, -0.14, bz]}>
            <boxGeometry args={[width, 0.28, 0.32]} />
            <primitive object={mats.sideWallPanels} attach="material" />
          </mesh>
        ))}

        {/* Curved Warm 3000K Architectural Cove Halo above Screen & Stage */}
        <mesh position={[0, -0.22, -9.6]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[5.8, 6.1, 48, 1, 0, Math.PI]} />
          <primitive object={mats.aisleGoldGlow} attach="material" />
        </mesh>
      </group>

      {/* ================================================================
          5. EXIT CORRIDOR PORTAL & DIRECTORY MARKER ON REAR CONCOURSE
         ================================================================ */}
      <group
        position={[0, ZONE3_THEATER.concourseY, ZONE3_HALL.zFront - 0.14]}
        rotation={[0, Math.PI, 0]}
        onClick={(e) => {
          e.stopPropagation()
          onExitZone?.()
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          onHover?.('z3-exit-portal')
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          onHover?.(null)
        }}
      >
        <mesh position={[0, 1.85, 0]}>
          <boxGeometry args={[2.8, 3.7, 0.16]} />
          <primitive object={mats.decorativeStone} attach="material" />
        </mesh>
        <mesh position={[0, 1.72, 0.08]}>
          <boxGeometry args={[2.2, 3.25, 0.08]} />
          <primitive object={mats.screenFrame} attach="material" />
        </mesh>
        <mesh position={[0, 3.55, 0.12]}>
          <boxGeometry args={[2.4, 0.48, 0.06]} />
          <meshStandardMaterial
            color={hoveredId === 'z3-exit-portal' ? ZONE3_PALETTE.antiqueGold : ZONE3_PALETTE.deepNavy}
            roughness={0.4}
          />
        </mesh>
        <Text position={[0, 3.55, 0.16]} fontSize={0.14} color="#F5EFE0" anchorX="center" anchorY="middle">
          PINTU KELUAR • KEMBALI KE ZONA 2
        </Text>
      </group>

      {/* Directory Stand on Rear Concourse */}
      <group position={ZONE3_DIRECTORY_POS} rotation={[0, -0.35, 0]}>
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[1.15, 1.7, 0.12]} />
          <primitive object={mats.sideWallPanels} attach="material" />
        </mesh>
        <mesh position={[0, 1.15, 0.07]}>
          <boxGeometry args={[0.98, 1.1, 0.02]} />
          <meshStandardMaterial color={ZONE3_PALETTE.deepNavy} roughness={0.5} />
        </mesh>
        <Text position={[0, 1.48, 0.09]} fontSize={0.09} color={ZONE3_PALETTE.antiqueGold} anchorX="center" anchorY="middle">
          DIREKTORI TEATER
        </Text>
        <Text
          position={[0, 1.05, 0.09]}
          fontSize={0.065}
          color={ZONE3_PALETTE.warmIvory}
          anchorX="center"
          anchorY="middle"
          maxWidth={0.86}
          textAlign="center"
        >
          {isNearDirectory ? 'Panduan Navigasi Aktif' : 'Layar 160° • Kiosk • Timeline • Artefak'}
        </Text>
      </group>
    </group>
  )
}
