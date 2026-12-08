import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import type { Founder } from './data/exhibits'
import { UNDIP_FOUNDERS_5, UNDIP_LEADERSHIP_13 } from './data/exhibits'
import {
  FOUNDERS_FRAME_Y,
  FOUNDERS_WALL_X,
} from './layout'
import { createFounderPortraitTexture, createFounderPlaqueTexture } from './textures'
import { GalleryPictureLamp } from './GalleryPictureLamp'
import { assetCache } from './cache'

export interface FounderCardProps {
  founder: Founder
  index: number
  position: [number, number, number]
  rotationY: number
  isMainFounder?: boolean
  isSelected: boolean
  isHovered: boolean
  isMobile?: boolean
  onSelect: (founder: Founder, event?: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
}

export function FounderCard({
  founder,
  index,
  position,
  rotationY,
  isMainFounder = false,
  isSelected,
  isHovered,
  isMobile = false,
  onSelect,
  onHover,
}: FounderCardProps) {
  const generatedTexture = useMemo(
    () => createFounderPortraitTexture(founder, index),
    [founder, index],
  )
  const plaqueTexture = useMemo(
    () => createFounderPlaqueTexture(founder, isMainFounder),
    [founder, isMainFounder],
  )
  const [loadedTexture, setLoadedTexture] = useState<THREE.Texture | null>(null)

  useEffect(() => {
    if (!founder.imagePath) return
    let active = true
    const cached = assetCache.loadExternalTexture(founder.imagePath, (tex) => {
      if (active) setLoadedTexture(tex)
    })
    if (cached) setLoadedTexture(cached)
    return () => {
      active = false
    }
  }, [founder.imagePath])

  const texture = loadedTexture ?? generatedTexture

  const frameWidth = isMainFounder ? 1.38 : 1.25
  const frameHeight = isMainFounder ? 1.76 : 1.62
  const prefix = isMainFounder ? 'fc-main' : 'fc-sub'

  const geos = useMemo(() => {
    return {
      backing: assetCache.getGeometry(`${prefix}-backing`, () => new THREE.BoxGeometry(frameWidth + 0.08, frameHeight + 0.08, 0.04)),
      outerFrame: assetCache.getGeometry(`${prefix}-outer-frame`, () => new THREE.BoxGeometry(frameWidth, frameHeight, 0.09)),
      navyMat: assetCache.getGeometry(`${prefix}-navy-mat`, () => new THREE.BoxGeometry(frameWidth - 0.12, frameHeight - 0.12, 0.03)),
      passePartout: assetCache.getGeometry(`${prefix}-passe-partout`, () => new THREE.BoxGeometry(frameWidth - 0.2, frameHeight - 0.2, 0.012)),
      canvas: assetCache.getGeometry(`${prefix}-canvas`, () => new THREE.PlaneGeometry(frameWidth - 0.26, frameHeight - 0.26)),
      plaqueBox: assetCache.getGeometry(`${prefix}-plaque-box-v4`, () => new THREE.BoxGeometry(frameWidth * 0.98, 0.28, 0.02)),
    }
  }, [prefix, frameWidth, frameHeight])

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover(founder.id)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        onHover(null)
      }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(founder, e)
      }}
    >
      {/* 1. Dark Walnut Backing Board (Desktop only) */}
      {!isMobile && (
        <mesh position={[0, 0, -0.04]} geometry={geos.backing} castShadow>
          <meshStandardMaterial color="#22150d" roughness={0.7} />
        </mesh>
      )}

      {/* 2. Outer Sculpted Frame (Gilded Gold for 5 Main Founders, Teak & Gold for Leadership) */}
      <mesh position={[0, 0, 0]} geometry={geos.outerFrame} castShadow={!isMobile} receiveShadow={!isMobile}>
        <meshStandardMaterial
          color={
            isSelected
              ? '#ffd700'
              : isHovered
                ? '#fadb68'
                : isMainFounder
                  ? '#d4af37'
                  : '#3d2516'
          }
          emissive={
            isSelected
              ? 0xd4af37
              : isHovered
                ? 0xb58a22
                : isMainFounder
                  ? 0x221a08
                  : 0x000000
          }
          emissiveIntensity={isSelected ? 0.45 : isHovered ? 0.25 : 0.05}
          roughness={isMainFounder ? 0.28 : 0.45}
          metalness={isMainFounder ? 0.85 : 0.25}
        />
      </mesh>

      {/* 3. Deep Navy Matboard Inset (Desktop only) */}
      {!isMobile && (
        <mesh position={[0, 0, 0.035]} geometry={geos.navyMat} receiveShadow>
          <meshStandardMaterial color="#0e2343" roughness={0.6} metalness={0.25} />
        </mesh>
      )}

      {/* 4. Fine Ivory Passe-Partout Inlay (Desktop only) */}
      {!isMobile && (
        <mesh position={[0, 0, 0.046]} geometry={geos.passePartout}>
          <meshStandardMaterial color="#f7f4eb" roughness={0.85} />
        </mesh>
      )}

      {/* 5. Portrait Canvas Texture (toneMapped=false agar wajah tokoh terlihat jelas tanpa silau) */}
      <mesh position={[0, 0, 0.056]} geometry={geos.canvas}>
        <meshBasicMaterial map={texture} color="#f4f1ea" toneMapped={false} />
      </mesh>

      {/* 6. Gold Plaque Label Beneath (Bebas silau & bebas halangan highlight) */}
      <group position={[0, -frameHeight / 2 - 0.17, 0.03]}>
        <mesh geometry={geos.plaqueBox}>
          <meshBasicMaterial map={plaqueTexture} toneMapped={false} />
        </mesh>
      </group>

      {/* 7. Gallery Sconce Downlight above the Portrait */}
      <GalleryPictureLamp
        frameWidth={frameWidth}
        frameHeight={frameHeight}
        isHighlighted={isSelected || isHovered}
        isMobile={isMobile}
      />
    </group>
  )
}

interface FoundersWingProps {
  selectedFounderId: string | null
  hoveredId: string | null
  isMobile?: boolean
  onSelectFounder: (founder: Founder, event?: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
}

/**
 * Sayap Tokoh Pendiri & Kepemimpinan Undip (Left Side of Gallery)
 * Divided into two distinct curated sections:
 * 1. SECTION A: 5 Tokoh Pendiri Utama Undip (Pancamitra Pendiri 1956)
 * 2. SECTION B: 13 Tokoh Direktorat & Rektorat Undip (Pimpinan dari masa ke masa)
 */
export function FoundersWing({
  selectedFounderId,
  hoveredId,
  isMobile = false,
  onSelectFounder,
  onHover,
}: FoundersWingProps) {
  return (
    <group>
      {/* ============================================================
          SECTION A: 5 TOKOH PENDIRI UTAMA UNDIP (Z = 8.5 to 0.5)
          ============================================================ */}
      {/* Section A Banner Header */}
      <group position={[FOUNDERS_WALL_X + 0.1, 4.45, 4.5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[9.5, 0.52, 0.08]} />
          <meshStandardMaterial color="#142e56" roughness={0.35} metalness={0.3} />
        </mesh>
      </group>

      {/* 5 Tokoh Pendiri Utama */}
      {UNDIP_FOUNDERS_5.map((founder, idx) => {
        const z = 8.5 - idx * 2.0
        return (
          <FounderCard
            key={founder.id}
            founder={founder}
            index={idx}
            position={[FOUNDERS_WALL_X, FOUNDERS_FRAME_Y, z]}
            rotationY={Math.PI / 2}
            isMainFounder={true}
            isSelected={selectedFounderId === founder.id}
            isHovered={hoveredId === founder.id}
            isMobile={isMobile}
            onSelect={onSelectFounder}
            onHover={onHover}
          />
        )
      })}

      {/* Architectural Fluted Divider Pilaster between Section A and Section B */}
      <group position={[FOUNDERS_WALL_X + 0.08, 2.5, -1.0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[0.3, 5.0, 0.12]} />
          <meshStandardMaterial color="#2d190d" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.07]}>
          <boxGeometry args={[0.08, 4.8, 0.02]} />
          <meshStandardMaterial color="#d4af37" roughness={0.25} metalness={0.88} />
        </mesh>
      </group>

      {/* ============================================================
          SECTION B: 13 TOKOH DIREKTORAT & REKTORAT (Z = -2.5 to -21.7)
          ============================================================ */}
      {/* Section B Banner Header */}
      <group position={[FOUNDERS_WALL_X + 0.1, 4.45, -12.1]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[20.5, 0.52, 0.08]} />
          <meshStandardMaterial color="#102646" roughness={0.4} metalness={0.3} />
        </mesh>
      </group>

      {/* 13 Tokoh Direktorat & Rektorat */}
      {UNDIP_LEADERSHIP_13.map((founder, idx) => {
        const z = -2.5 - idx * 1.6
        return (
          <FounderCard
            key={founder.id}
            founder={founder}
            index={idx + 5}
            position={[FOUNDERS_WALL_X, FOUNDERS_FRAME_Y, z]}
            rotationY={Math.PI / 2}
            isMainFounder={false}
            isSelected={selectedFounderId === founder.id}
            isHovered={hoveredId === founder.id}
            isMobile={isMobile}
            onSelect={onSelectFounder}
            onHover={onHover}
          />
        )
      })}
    </group>
  )
}
