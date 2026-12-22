import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { Detailed, Text, useGLTF } from '@react-three/drei'
import type { HistoryExhibit } from './data/exhibits'
import { ROOM05_COLUMN_Z_POSITIONS } from './subRooms'
import { SalonItem } from './HistoryArchivesWing'
import { PortalDoor } from './PortalDoor'
import { GalleryPictureLamp } from './GalleryPictureLamp'
import { RoomIntroBoard } from './RoomIntroBoard'
import { SubRoomLighting } from './SubRoomLighting'
import { HeritageWallSconce, ParallelDecorativeLights } from './ParallelDecorativeLights'
import { ARCHWAY_DIMENSIONS } from './atrium/archwayLayout'
import {
  ClassicalArchwaySurround,
  ClassicalCeilingRibs,
  ClassicalPerimeterCornice,
  ClassicalWallPanelMolding,
  createAtticColumnBaseGeometry,
  createSculptedCorinthianCapitalGeometry,
} from './shared/ClassicalArchitecturalDetails'
import { assetCache } from './cache'
import { assetLoaderPipeline } from '../runtime'
import { useGraphicsQuality, ZoneGraphicsManager } from '../graphics'

const MULADI_DOME_LOD0_URL = '/assets/models/muladi_dome.glb'
const MULADI_DOME_LOD1_URL = '/assets/models/muladi_dome_lod1.glb'
const MULADI_DOME_LOD2_URL = '/assets/models/muladi_dome_lod2.glb'

try {
  const initialTier = ZoneGraphicsManager.getQualityMode()
  if (initialTier === 'low') {
    useGLTF.preload(MULADI_DOME_LOD2_URL, false, undefined, assetLoaderPipeline.configureGLTFLoader)
  } else if (initialTier === 'medium') {
    useGLTF.preload(MULADI_DOME_LOD1_URL, false, undefined, assetLoaderPipeline.configureGLTFLoader)
  } else {
    useGLTF.preload(MULADI_DOME_LOD0_URL, false, undefined, assetLoaderPipeline.configureGLTFLoader)
    useGLTF.preload(MULADI_DOME_LOD1_URL, false, undefined, assetLoaderPipeline.configureGLTFLoader)
  }
} catch {
  // Ignore in SSR
}

interface GalleryRoom05Props {
  histories: HistoryExhibit[]
  selectedHistoryId: string | null
  hoveredId: string | null
  isMobile?: boolean
  active?: boolean
  onSelectHistory: (exhibit: HistoryExhibit, event?: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
  onExitRoom: () => void
}

const C = {
  royalNavy: '#2e5c94',
  deepNavy: '#224470',
  portalNavy: '#285285',
  ivory: '#E9E1D3',
  pureWhite: '#ffffff',
  greige: '#B8AA96',
  gold: '#B2935D',
  brightGold: '#d4af37',
  floorLight: '#e6ded4',
  screenBlue: '#13355c',
  screenGlow: '#1c4a80',
  glass: '#d6edf0',
  nicheRed: '#7c1d1d',
  nicheGlow: '#ff4d4d',
  ceilingDark: '#16191f',
}

/**
 * PanoramicPhotoRibbon: Pita Foto & Arsip Teriluminasi Sepanjang Dinding Kiri
 * Persis seperti di foto referensi 1:
 * - Deretan foto arsip sejarah berjejer di sepanjang dinding atas
 * - Kotak etalase tersembunyi dengan pendar biru di bawahnya
 */
function PanoramicPhotoRibbon({
  length,
  halfWidth,
  histories,
  wisudaPerdana,
  selectedHistoryId,
  hoveredId,
  isMobile,
  onSelectHistory,
  onHover,
}: {
  length: number
  halfWidth: number
  histories: HistoryExhibit[]
  wisudaPerdana?: HistoryExhibit
  selectedHistoryId: string | null
  hoveredId: string | null
  isMobile?: boolean
  onSelectHistory: (exhibit: HistoryExhibit, event?: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
}) {
  const wallX = -halfWidth

  const ribbonExhibits = useMemo(() => {
    const ids = [
      'archives-notary-1956',
      'archives-statuta-1957',
      'early-photo-panti-budaya',
      'early-photo-students-1957',
      'decree-sk-1961',
      'decree-lembaran-negara',
      'early-campus-pleburan',
      'history-masterplan-tembalang',
      'history-groundbreaking-tembalang',
      'history-widya-puraya',
    ]
    const xPositions = Array.from({ length: 10 }, (_, idx) => -10.2 + (idx * 20.4) / 9)
    return ids.map((id, idx) => {
      const ex = histories.find((h) => h.id === id)
      return {
        id,
        x: xPositions[idx],
        exhibit: ex,
        title: ex?.title || 'Arsip Sejarah Undip',
        period: ex?.period || '',
      }
    })
  }, [histories])

  const nicheExhibits = useMemo(() => {
    const ids = [
      'archives-soekarno-1960',
      'history-rsnd',
      'history-waduk-undip',
    ]
    const xPositions = [-7.2, 4.4, 8.2]
    return ids.map((id, idx) => {
      const ex = histories.find((h) => h.id === id)
      return {
        id,
        x: xPositions[idx],
        exhibit: ex,
        title: ex?.title || 'Dokumen Sejarah Undip',
        shortLabel: ex?.shortLabel || ex?.period || '',
      }
    })
  }, [histories])

  const mats = useMemo(() => {
    return {
      ribbonBackdrop: assetCache.getMaterial('r5-ribbon-back', () => new THREE.MeshStandardMaterial({ color: '#ede7de', roughness: 0.7 })),
      showcaseNavy: assetCache.getMaterial('r5-showcase-navy', () => new THREE.MeshStandardMaterial({
        color: '#12233d',
        roughness: 0.72,
      })),
      photoFrame: assetCache.getMaterial('r5-photo-frame', () => new THREE.MeshStandardMaterial({ color: '#e8e2d8', roughness: 0.6 })),
      photoSepia: assetCache.getMaterial('r5-photo-sepia', () => new THREE.MeshStandardMaterial({ color: '#3d3126', roughness: 0.8 })),
      photoColor: assetCache.getMaterial('r5-photo-color', () => new THREE.MeshStandardMaterial({ color: '#2d4b68', roughness: 0.8 })),
      goldTrim: assetCache.getMaterial('r5-ribbon-gold', () => new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.35, metalness: 0.85 })),
      hoverGold: assetCache.getMaterial('r5-ribbon-hover-gold', () => new THREE.MeshStandardMaterial({
        color: '#ffd700',
        emissive: '#d4af37',
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.9,
      })),
      tooltipBg: assetCache.getMaterial('r5-tooltip-bg', () => new THREE.MeshStandardMaterial({
        color: '#0d1d33',
        roughness: 0.3,
      })),
      glass: assetCache.getMaterial('r5-ribbon-glass', () => new THREE.MeshStandardMaterial({
        color: C.glass,
        transparent: true,
        opacity: 0.25,
        roughness: 0.1,
      })),
      coveLed: assetCache.getMaterial('r5-cove-led', () => new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#dbeeff',
        emissiveIntensity: 3.2,
      })),
      wallLowerStone: assetCache.getPBRMaterial('r5-wall-travertine-primary', 'atrium-travertine-primary', {
        color: '#d8cbb8',
        repeat: [6, 1.5],
        roughness: 0.72,
        metalness: 0.02,
        normalScale: 0.45,
        ao: true,
      }),
      wallUpperPlaster: assetCache.getPBRMaterial('r5-wall-upper-plaster', 'atrium-plaster', {
        color: '#e6dfd3',
        repeat: [6, 2],
        roughness: 0.8,
        metalness: 0.02,
        normalScale: 0.35,
      }),
    }
  }, [])

  const geos = useMemo(() => {
    return {
      wallLower: assetCache.getGeometry(`r5-pr-wall-lower-${length}`, () => new THREE.BoxGeometry(length, 2.6, 0.08)),
      wallUpper: assetCache.getGeometry(`r5-pr-wall-upper-${length}`, () => new THREE.BoxGeometry(length, 4.0, 0.08)),
      waistRail: assetCache.getGeometry(`r5-pr-waist-rail-${length}`, () => new THREE.BoxGeometry(length, 0.08, 0.12)),
      backdrop: assetCache.getGeometry(`r5-pr-backdrop-v2-${length}`, () => new THREE.BoxGeometry(length - 2.0, 4.4, 0.06)),
      photoStrip: assetCache.getGeometry(`r5-pr-photo-strip-${length}`, () => new THREE.BoxGeometry(length - 2.4, 1.0, 0.03)),
      photoPlane: assetCache.getGeometry('r5-pr-photo-plane', () => new THREE.PlaneGeometry(1.45, 0.9)),
      photoTrim: assetCache.getGeometry('r5-pr-photo-trim', () => new THREE.BoxGeometry(1.48, 0.02, 0.01)),
      tooltipPlaque: assetCache.getGeometry('r5-pr-tooltip-plaque', () => new THREE.BoxGeometry(1.45, 0.18, 0.02)),
      nicheBox: assetCache.getGeometry(`r5-pr-niche-box-${length}`, () => new THREE.BoxGeometry(length - 2.4, 1.75, 0.14)),
      nicheTrim: assetCache.getGeometry(`r5-pr-niche-trim-${length}`, () => new THREE.BoxGeometry(length - 2.4, 0.04, 0.02)),
      docBack: assetCache.getGeometry('r5-pr-doc-back', () => new THREE.BoxGeometry(1.6, 1.2, 0.02)),
      docPlane: assetCache.getGeometry('r5-pr-doc-plane', () => new THREE.PlaneGeometry(1.48, 1.08)),
      coveStrip: assetCache.getGeometry(`r5-pr-cove-strip-${length}`, () => new THREE.BoxGeometry(length - 2.0, 0.06, 0.04)),
    }
  }, [length])

  return (
    <group position={[wallX, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      {/* 0. Dinding Struktur Utama Penuh (0..6.6m x length 27m) agar tidak nembus di sudut/atas/bawah */}
      <mesh position={[0, 1.3, -0.02]} material={mats.wallLowerStone} geometry={geos.wallLower} />
      <mesh position={[0, 4.6, -0.02]} material={mats.wallUpperPlaster} geometry={geos.wallUpper} />
      <mesh position={[0, 2.6, 0.0]} material={mats.goldTrim} geometry={geos.waistRail} />

      {/* 1. Panel Dinding Latar Belakang Putih Gading */}
      <mesh position={[0, 2.8, 0.04]} material={mats.ribbonBackdrop} geometry={geos.backdrop} />

      {/* 2. Pita Atas: Deretan Foto Arsip Berkelanjutan (Semua Interaktif) */}
      <mesh position={[0, 3.85, 0.08]} material={mats.photoFrame} geometry={geos.photoStrip} />
      {ribbonExhibits.map((item) => {
        const isSel = selectedHistoryId === item.id
        const isHov = hoveredId === item.id
        return (
          <group
            key={item.id}
            position={[item.x, 3.85, 0.1]}
            onClick={(e) => {
              e.stopPropagation()
              if (item.exhibit) onSelectHistory(item.exhibit, e)
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              onHover(item.id)
            }}
            onPointerOut={() => onHover(null)}
          >
            <mesh material={item.id.includes('photo') ? mats.photoColor : mats.photoSepia} geometry={geos.photoPlane} />
            <mesh
              position={[0, 0, 0.005]}
              material={isSel || isHov ? mats.hoverGold : mats.goldTrim}
              geometry={geos.photoTrim}
            />
            <GalleryPictureLamp
              frameWidth={1.25}
              frameHeight={0.82}
              yOffset={0.14}
              zOffset={0.06}
              isHighlighted={isSel || isHov}
              isMobile={isMobile}
            />
            {isHov && (
              <group position={[0, -0.52, 0.04]}>
                <mesh geometry={geos.tooltipPlaque} material={mats.tooltipBg} />
                <Text position={[0, 0, 0.015]} fontSize={0.048} color="#ffd700" anchorX="center" anchorY="middle" maxWidth={1.22} textAlign="center">
                  {item.period ? `${item.period} • ${item.title}` : item.title}
                </Text>
              </group>
            )}
          </group>
        )
      })}

      {/* 3. Pita Tengah-Bawah: Niche Etalase Pameran Dokumen Biru Navy Bercahaya */}
      <mesh position={[0, 2.4, 0.08]} material={mats.showcaseNavy} geometry={geos.nicheBox} />
      <mesh position={[0, 3.22, 0.16]} material={mats.goldTrim} geometry={geos.nicheTrim} />
      <mesh position={[0, 1.58, 0.16]} material={mats.goldTrim} geometry={geos.nicheTrim} />

      {/* Label Header Pameran (berada di atas lampu bingkai agar tidak terhalang) */}
      <group position={[0, 4.74, 0.16]}>
        <Text
          fontSize={isMobile ? 0.14 : 0.18}
          color={C.deepNavy}
          anchorX="center"
          anchorY="middle"
          maxWidth={isMobile ? 9.0 : 13.5}
          textAlign="center"
          outlineWidth={0.004}
          outlineColor="#ffffff"
        >
          MILESTONE HISTORIS &amp; REKAM PERJALANAN INSTITUSI UNIVERSITAS DIPONEGORO
        </Text>
      </group>

      {/* Dokumen Arsip Fisik & Ijazah Bersejarah di Dalam Etalase (Semua Interaktif) */}
      {nicheExhibits.map((item) => {
        const isSel = selectedHistoryId === item.id
        const isHov = hoveredId === item.id
        return (
          <group
            key={item.id}
            position={[item.x, 2.3, 0.16]}
            onClick={(e) => {
              e.stopPropagation()
              if (item.exhibit) onSelectHistory(item.exhibit, e)
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              onHover(item.id)
            }}
            onPointerOut={() => onHover(null)}
          >
            <mesh
              rotation={[0, 0, 0]}
              material={isSel || isHov ? mats.hoverGold : mats.photoFrame}
              geometry={geos.docBack}
            />
            <mesh position={[0, 0, 0.012]} material={mats.photoSepia} geometry={geos.docPlane} />
            <Text position={[0, -0.62, 0.025]} fontSize={isMobile ? 0.062 : 0.075} color={isHov ? '#ffd700' : C.ivory} anchorX="center" anchorY="middle" maxWidth={1.25} textAlign="center">
              {item.shortLabel || item.title}
            </Text>
            {isHov && (
              <Text position={[0, -0.76, 0.02]} fontSize={0.046} color="#38bdf8" anchorX="center" anchorY="middle">
                ▶ Klik untuk Membuka Arsip
              </Text>
            )}
          </group>
        )
      })}

      {/* Pusat Pameran Wisuda Perdana 1962 (Interaktif) */}
      {wisudaPerdana && (
        <group position={[0, 2.35, 0.18]}>
          <SalonItem
            config={{
              exhibitId: wisudaPerdana.id,
              z: 0,
              y: 2.35,
              width: 2.5,
              height: 1.6,
              frameColor: C.gold,
            }}
            exhibit={wisudaPerdana}
            position={[0, 0, 0]}
            rotationY={0}
            isSelected={selectedHistoryId === wisudaPerdana.id}
            isHovered={hoveredId === wisudaPerdana.id}
            isMobile={isMobile}
            onSelect={onSelectHistory}
            onHover={onHover}
          />
        </group>
      )}

      {/* 4. Strip Lampu LED Cove Bawah Dinding & Sconce Ujung */}
      <mesh position={[0, 0.06, 0.1]} geometry={geos.coveStrip} material={mats.coveLed} />
      {[-11.6, 11.6].map((sx) => (
        <HeritageWallSconce key={`r5-l-sc-${sx}`} position={[sx, 3.0, 0.12]} variant="modern" isMobile={isMobile} />
      ))}
    </group>
  )
}

/**
 * IlluminatedArtifactNiches: Niche Vertikal Teriluminasi Merah/Emas & Layar PTN-BH (Dinding Kanan)
 */
function IlluminatedArtifactNiches({
  length,
  halfWidth,
  histories,
  transformasiPtnBh,
  selectedHistoryId,
  hoveredId,
  isMobile,
  onSelectHistory,
  onHover,
}: {
  length: number
  halfWidth: number
  histories: HistoryExhibit[]
  transformasiPtnBh?: HistoryExhibit
  selectedHistoryId: string | null
  hoveredId: string | null
  isMobile?: boolean
  onSelectHistory: (exhibit: HistoryExhibit, event?: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
}) {
  const wallX = halfWidth

  const achievementNiches = useMemo(() => {
    const specs = [
      {
        id: 'achievement-global-rankings',
        nx: -8.6,
        badge: 'QS WUR 2026',
        metric: '#624 DUNIA',
        subMetric: 'Asia #106 • 10 Bidang Studi',
      },
      {
        id: 'achievement-green-campus',
        nx: -5.8,
        badge: 'UI GREENMETRIC 2026',
        metric: '#20 DUNIA',
        subMetric: '#2 Nasional (7 Tahun) • Skor 9.337,5',
      },
      {
        id: 'achievement-national-rankings',
        nx: -3.0,
        badge: 'PRESTASI NASIONAL',
        metric: 'TOP 4–8 RI',
        subMetric: 'Publikasi #5 • Webometrics #4',
      },
    ]
    return specs.map((spec) => ({
      ...spec,
      exhibit: histories.find((h) => h.id === spec.id),
    }))
  }, [histories])

  const mats = useMemo(() => {
    return {
      wallLowerStone: assetCache.getPBRMaterial('r5-wall-travertine-primary', 'atrium-travertine-primary', {
        color: '#d8cbb8',
        repeat: [6, 1.5],
        roughness: 0.72,
        metalness: 0.02,
        normalScale: 0.45,
        ao: true,
      }),
      wallUpperPlaster: assetCache.getPBRMaterial('r5-wall-upper-plaster', 'atrium-plaster', {
        color: '#e6dfd3',
        repeat: [6, 2],
        roughness: 0.8,
        metalness: 0.02,
        normalScale: 0.35,
      }),
      reliefStone: assetCache.getPBRMaterial('r5-wall-relief-stone', 'atrium-travertine-secondary', {
        color: '#cfc2ae',
        repeat: [10, 1],
        roughness: 0.65,
        metalness: 0.03,
        normalScale: 0.75,
        ao: true,
      }),
      brassTrim: assetCache.getPBRMaterial('r5-arch-brass-trim', 'atrium-brass-aged', {
        color: '#c5a467',
        roughness: 0.32,
        metalness: 0.85,
      }),
      wallNavyAccent: assetCache.getPBRMaterial('r5-niche-navy-velvet', 'fabric-velvet', {
        color: C.royalNavy,
        repeat: [4, 2],
        roughness: 0.85,
        metalness: 0.04,
        normalScale: 0.45,
      }),
      nicheInterior: assetCache.getMaterial('r5-niche-panel-navy', () => new THREE.MeshStandardMaterial({
        color: '#0f223d',
        emissive: '#13355c',
        emissiveIntensity: 0.45,
        roughness: 0.45,
      })),
      hoverGold: assetCache.getMaterial('r5-ribbon-hover-gold', () => new THREE.MeshStandardMaterial({
        color: '#ffd700',
        emissive: '#d4af37',
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.9,
      })),
      artifactGold: assetCache.getMaterial('r5-niche-artifact', () => new THREE.MeshStandardMaterial({
        color: '#ffdd77',
        emissive: '#ffbe3b',
        emissiveIntensity: 0.4,
        roughness: 0.25,
        metalness: 0.9,
      })),
      goldTrim: assetCache.getMaterial('r5-niche-gold', () => new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.35, metalness: 0.85 })),
      displayGlass: assetCache.getMaterial('r5-niche-glass', () => new THREE.MeshStandardMaterial({
        color: C.glass,
        transparent: true,
        opacity: 0.3,
        roughness: 0.05,
      })),
      screenSurface: assetCache.getMaterial('r5-niche-screen', () => new THREE.MeshStandardMaterial({
        color: '#102947',
        emissive: '#183e6b',
        emissiveIntensity: 0.7,
        roughness: 0.2,
      })),
      coveLed: assetCache.getMaterial('r5-cove-led', () => new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#dbeeff',
        emissiveIntensity: 3.2,
      })),
    }
  }, [])

  const geos = useMemo(() => {
    return {
      wallLower: assetCache.getGeometry(`r5-ian-wall-lower-${length}`, () => new THREE.BoxGeometry(length, 2.6, 0.08)),
      wallUpper: assetCache.getGeometry(`r5-ian-wall-upper-${length}`, () => new THREE.BoxGeometry(length, 4.0, 0.08)),
      waistRail: assetCache.getGeometry(`r5-ian-waist-rail-${length}`, () => new THREE.BoxGeometry(length, 0.08, 0.12)),
      reliefBand: assetCache.getGeometry(`r5-ian-relief-band-${length}`, () => new THREE.BoxGeometry(length - 1.2, 1.15, 0.06)),
      reliefTrim: assetCache.getGeometry(`r5-ian-relief-trim-${length}`, () => new THREE.BoxGeometry(length - 1.2, 0.04, 0.08)),
      nicheBackingNavy: assetCache.getGeometry('r5-ian-niche-navy-back', () => new THREE.BoxGeometry(8.0, 3.6, 0.04)),
      screenBackingNavy: assetCache.getGeometry('r5-ian-screen-navy-back', () => new THREE.BoxGeometry(8.6, 3.6, 0.04)),
      nicheBox: assetCache.getGeometry('r5-ian-niche-box', () => new THREE.BoxGeometry(1.25, 2.75, 0.25)),
      nicheTrim: assetCache.getGeometry('r5-ian-niche-trim', () => new THREE.BoxGeometry(1.3, 2.8, 0.02)),
      nicheGlass: assetCache.getGeometry('r5-ian-niche-glass', () => new THREE.PlaneGeometry(1.2, 2.7)),
      screenBox: assetCache.getGeometry(`r5-ian-screen-box-${length}`, () => new THREE.BoxGeometry(8.0, 3.0, 0.06)),
      screenTrim: assetCache.getGeometry(`r5-ian-screen-trim-${length}`, () => new THREE.BoxGeometry(8.04, 0.04, 0.02)),
      coveStrip: assetCache.getGeometry(`r5-ian-cove-strip-${length}`, () => new THREE.BoxGeometry(length - 1.0, 0.06, 0.04)),
      // Artefak
      pedelRod: assetCache.getGeometry('r5-ian-pedel-rod', () => new THREE.CylinderGeometry(0.025, 0.03, 1.8, 12)),
      pedelHead: assetCache.getGeometry('r5-ian-pedel-head', () => new THREE.SphereGeometry(0.09, 12, 12)),
      cupUpper: assetCache.getGeometry('r5-ian-cup-up', () => new THREE.CylinderGeometry(0.18, 0.06, 0.5, 12)),
      cupLower: assetCache.getGeometry('r5-ian-cup-low', () => new THREE.CylinderGeometry(0.14, 0.16, 0.2, 12)),
      garudaBody: assetCache.getGeometry('r5-ian-garuda-body', () => new THREE.BoxGeometry(0.35, 0.45, 0.15)),
      garudaPlinth: assetCache.getGeometry('r5-ian-garuda-plinth', () => new THREE.BoxGeometry(0.45, 0.35, 0.2)),
    }
  }, [length])

  return (
    <group position={[wallX, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
      {/* 1. Dinding Utama: Zona Bawah Batu Hangat (0-2.6m) & Zona Atas Netral Hangat (2.6-6.6m) */}
      <mesh position={[0, 1.3, 0.04]} material={mats.wallLowerStone} geometry={geos.wallLower} />
      <mesh position={[0, 4.6, 0.04]} material={mats.wallUpperPlaster} geometry={geos.wallUpper} />
      <mesh position={[0, 2.6, 0.06]} material={mats.brassTrim} geometry={geos.waistRail} />

      {/* Pita Relief Batu Tipis (4.55-5.70m) */}
      <mesh position={[0, 5.12, 0.07]} material={mats.reliefStone} geometry={geos.reliefBand} />
      <mesh position={[0, 5.72, 0.08]} material={mats.brassTrim} geometry={geos.reliefTrim} />
      <mesh position={[0, 4.52, 0.08]} material={mats.brassTrim} geometry={geos.reliefTrim} />

      {/* Aksen Panel Navy di Belakang Relung & Layar PTN-BH */}
      <mesh position={[-5.8, 2.6, 0.07]} material={mats.wallNavyAccent} geometry={geos.nicheBackingNavy} />
      <mesh position={[4.4, 2.75, 0.07]} material={mats.wallNavyAccent} geometry={geos.screenBackingNavy} />

      {/* 2. Tiga Panel Prestasi Undip Interaktif di Dalam Relung Vertikal */}
      {achievementNiches.map((item) => {
        const isSel = selectedHistoryId === item.id
        const isHov = hoveredId === item.id
        return (
          <group
            key={item.id}
            position={[item.nx, 2.6, 0.08]}
            onClick={(e) => {
              e.stopPropagation()
              if (item.exhibit) onSelectHistory(item.exhibit, e)
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              onHover(item.id)
            }}
            onPointerOut={() => onHover(null)}
          >
            {/* Relung Tembok */}
            <mesh material={mats.nicheInterior} geometry={geos.nicheBox} />
            {/* Bingkai Emas Sekeliling Relung */}
            <mesh position={[0, 0, 0.13]} material={isSel || isHov ? mats.hoverGold : mats.goldTrim} geometry={geos.nicheTrim} />
            <GalleryPictureLamp
              frameWidth={1.1}
              frameHeight={2.6}
              yOffset={0.18}
              zOffset={0.16}
              isHighlighted={isSel || isHov}
              isMobile={isMobile}
            />
            {/* Kaca Penutup Relung */}
            <mesh position={[0, 0, 0.12]} material={mats.displayGlass} geometry={geos.nicheGlass} />

            {/* Aksen Emblem Medali Emas & Konten Panel Prestasi */}
            <group position={[0, 0, 0.135]}>
              <mesh position={[0, 0.88, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.artifactGold} geometry={geos.pedelHead} />
              <Text position={[0, 0.54, 0]} fontSize={isMobile ? 0.052 : 0.058} color={C.brightGold} anchorX="center" anchorY="middle" maxWidth={1.06} textAlign="center">
                {item.badge}
              </Text>
              <Text position={[0, 0.24, 0]} fontSize={isMobile ? 0.115 : 0.135} color="#ffffff" anchorX="center" anchorY="middle" maxWidth={1.08} textAlign="center">
                {item.metric}
              </Text>
              <Text position={[0, -0.14, 0]} fontSize={isMobile ? 0.068 : 0.078} color={C.ivory} anchorX="center" anchorY="middle" maxWidth={1.06} textAlign="center">
                {item.exhibit?.title || item.badge}
              </Text>
              <Text position={[0, -0.52, 0]} fontSize={isMobile ? 0.044 : 0.05} color="#cbd5e1" anchorX="center" anchorY="middle" maxWidth={1.06} textAlign="center">
                {item.subMetric}
              </Text>
              <Text position={[0, -0.96, 0]} fontSize={isMobile ? 0.04 : 0.045} color={isHov ? '#ffd700' : '#38bdf8'} anchorX="center" anchorY="middle" maxWidth={1.06} textAlign="center">
                {isHov ? '▶ Klik untuk Detail Prestasi' : '✦ Klik Panel'}
              </Text>
            </group>
          </group>
        )
      })}

      {/* 3. Layar Digital Lebar: Pencapaian Prestasi Undip Tingkat Nasional & Dunia */}
      <group position={[4.4, 2.75, 0.1]}>
        <mesh material={mats.screenSurface} geometry={geos.screenBox} />
        {[-2.0, 2.0].map((lx) => (
          <group key={`r5-scr-lamp-${lx}`} position={[lx, 0, 0]}>
            <GalleryPictureLamp
              frameWidth={2.2}
              frameHeight={2.8}
              yOffset={0.16}
              zOffset={0.12}
              isHighlighted={
                selectedHistoryId === 'history-transformation' ||
                hoveredId === 'history-transformation'
              }
              isMobile={isMobile}
            />
          </group>
        ))}

        {/* Teks Informasi Pencapaian Prestasi Nasional & Dunia */}
        <group position={[0, 0.94, 0.08]}>
          <Text
            fontSize={isMobile ? 0.135 : 0.175}
            color={C.brightGold}
            anchorX="center"
            anchorY="middle"
            maxWidth={isMobile ? 5.8 : 6.4}
            textAlign="center"
          >
            PENCAPAIAN PRESTASI UNDIP TINGKAT NASIONAL &amp; DUNIA
          </Text>
          <Text
            position={[0, isMobile ? -0.34 : -0.3, 0]}
            fontSize={isMobile ? 0.085 : 0.105}
            color={C.ivory}
            anchorX="center"
            anchorY="middle"
            maxWidth={isMobile ? 5.8 : 6.4}
            textAlign="center"
          >
            Dunia: QS World University Rankings • UI GreenMetric • THE Impact Rankings{'\n'}
            Nasional: PTN-BH • Akreditasi Unggul BAN-PT • Badan Publik Informatif &amp; Riset Unggulan
          </Text>
        </group>

        {/* Koleksi Interaktif PTN-BH */}
        {transformasiPtnBh && (
          <group position={[0, -0.35, 0.06]}>
            <SalonItem
              config={{
                exhibitId: transformasiPtnBh.id,
                z: 0,
                y: 0,
                width: 3.2,
                height: 1.4,
                frameColor: C.gold,
              }}
              exhibit={transformasiPtnBh}
              position={[0, 0, 0]}
              rotationY={0}
              isSelected={selectedHistoryId === transformasiPtnBh.id}
              isHovered={hoveredId === transformasiPtnBh.id}
              isMobile={isMobile}
              onSelect={onSelectHistory}
              onHover={onHover}
            />
          </group>
        )}
      </group>

      {/* 4. Strip Pendar Cove Bawah Dinding Kanan & Sconce Modern */}
      <mesh position={[0, 0.06, 0.1]} geometry={geos.coveStrip} material={mats.coveLed} />
      {[-11.4, -0.4, 11.2].map((sx) => (
        <HeritageWallSconce key={`r5-r-sc-${sx}`} position={[sx, 3.0, 0.12]} variant="modern" isMobile={isMobile} />
      ))}
    </group>
  )
}

/**
 * RotundaInformationTotem: Pilar Totem Informasi Sirkular di Zona Depan
 */
function RotundaInformationTotem({
  position,
  radius = 0.65,
  height = 4.2,
  isMobile = false,
  onHover,
}: {
  position: [number, number, number]
  radius?: number
  height?: number
  isMobile?: boolean
  onHover?: (id: string | null) => void
}) {
  const mats = useMemo(() => {
    return {
      totemColumn: assetCache.getPBRMaterial('shared-plaster-white', 'plaster-white', {
        color: '#fafafa',
        repeat: [2, 4],
        roughness: 0.4,
      }),
      totemPlinth: assetCache.getPBRMaterial('shared-granite-pedestal', 'granite-dark', {
        color: '#f0ede6',
        repeat: [2, 2],
        roughness: 0.6,
      }),
      graphicNavy: assetCache.getMaterial('r5-totem-navy', () => new THREE.MeshStandardMaterial({
        color: '#12233d',
        roughness: 0.72,
      })),
      goldRing: assetCache.getMaterial('r5-totem-gold', () => new THREE.MeshStandardMaterial({
        color: C.gold,
        roughness: 0.35,
        metalness: 0.85,
      })),
    }
  }, [])

  const geos = useMemo(() => {
    const key = `r5-totem-${radius}-${height}`
    return {
      plinth: assetCache.getGeometry(`${key}-plinth`, () => new THREE.CylinderGeometry(radius * 2.1, radius * 2.2, 0.4, 24)),
      goldRing: assetCache.getGeometry(`${key}-ring`, () => new THREE.CylinderGeometry(radius * 2.12, radius * 2.12, 0.02, 24)),
      column: assetCache.getGeometry(`${key}-column`, () => new THREE.CylinderGeometry(radius, radius, height, 24)),
      graphicPlane: assetCache.getGeometry('r5-totem-graphic-plane', () => new THREE.PlaneGeometry(1.1, 2.2)),
      crown: assetCache.getGeometry(`${key}-crown`, () => new THREE.CylinderGeometry(radius * 1.25, radius * 1.25, 0.08, 24)),
    }
  }, [radius, height])

  return (
    <group
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover?.('totem-informasi')
      }}
      onPointerOut={() => onHover?.(null)}
    >
      {/* 1. Undakan Plinth Melingkar di Bawah Pilar */}
      <mesh position={[0, 0.2, 0]} material={mats.totemPlinth} geometry={geos.plinth} />
      <mesh position={[0, 0.41, 0]} material={mats.goldRing} geometry={geos.goldRing} />

      {/* 2. Tiang Kolom Silinder Utama */}
      <mesh position={[0, height / 2 + 0.4, 0]} material={mats.totemColumn} geometry={geos.column} />

      {/* 3. Panel Grafis Biru Membungkus Sisi Depan Pilar */}
      <mesh position={[0, 2.2, radius + 0.01]} geometry={geos.graphicPlane} material={mats.graphicNavy} />

      {/* Tipografi Pada Totem */}
      <group position={[0, 2.5, radius + 0.035]}>
        <Text
          fontSize={isMobile ? 0.065 : 0.075}
          color={C.brightGold}
          anchorX="center"
          anchorY="middle"
          maxWidth={0.88}
          textAlign="center"
        >
          UNIVERSITAS DIPONEGORO
        </Text>
        <Text
          position={[0, -0.16, 0]}
          fontSize={isMobile ? 0.050 : 0.058}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          maxWidth={0.88}
          textAlign="center"
        >
          UNDIP BERMARTABAT
        </Text>
        <Text
          position={[0, -0.29, 0]}
          fontSize={isMobile ? 0.050 : 0.058}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          maxWidth={0.88}
          textAlign="center"
        >
          UNDIP BERMANFAAT
        </Text>
        <Text
          position={[0, -0.58, 0]}
          fontSize={isMobile ? 0.038 : 0.044}
          color={C.ivory}
          maxWidth={0.88}
          textAlign="center"
          anchorX="center"
          anchorY="middle"
        >
          "Pusat keunggulan riset, inovasi teknologi, dan pendidikan karakter bangsa."
        </Text>
      </group>

      {/* Ring Mahkota Atas Pilar */}
      <mesh position={[0, height + 0.35, 0]} material={mats.goldRing} geometry={geos.crown} />
    </group>
  )
}

/**
 * MuladiDomeVitrineMiniature: Maket Miniatur Asli 3D Arsitektur Gedung Muladi Dome
 * Memuat model 3D GLB resmi (muladi_dome_draco.glb) di dalam etalase kaca full (museum glass vitrine showcase).
 * Dilengkapi podium marmer & plinth granit, plat kuningan resmi,
 * pencahayaan hangat, serta material PBR detail atap anyaman besek dan fasad louvers.
 */
function MuladiDomeVitrineMiniature({
  position = [0, 0, 0],
  rotationY = 0,
  isSelected = false,
  isHovered = false,
  isMobile = false,
  onSelect,
  onHover,
}: {
  position?: [number, number, number]
  rotationY?: number
  isSelected?: boolean
  isHovered?: boolean
  isMobile?: boolean
  onSelect?: (event: ThreeEvent<MouseEvent>) => void
  onHover?: (id: string | null) => void
}) {
  const { isLowQuality } = useGraphicsQuality()
  const useLightGlass = isMobile || isLowQuality

  // Muat model 3D GLB resmi Muladi Dome terkompresi Meshopt (+ LOD1/LOD2)
  const lod0 = useGLTF(MULADI_DOME_LOD0_URL, false, undefined, assetLoaderPipeline.configureGLTFLoader)
  const lod1 = useGLTF(MULADI_DOME_LOD1_URL, false, undefined, assetLoaderPipeline.configureGLTFLoader)
  const lod2 = useGLTF(MULADI_DOME_LOD2_URL, false, undefined, assetLoaderPipeline.configureGLTFLoader)

  // Kumpulan Material PBR Otentik Muladi Dome
  const domeMaterials = useMemo(() => {
    return {
      roofBesekPbr: new THREE.MeshStandardMaterial({
        color: 0xfaf6ee,
        roughness: 0.42,
        metalness: 0.14,
      }),
      roofCrownPbr: new THREE.MeshStandardMaterial({
        color: 0xebd9b0,
        roughness: 0.32,
        metalness: 0.7,
      }),
      louverSilver: new THREE.MeshStandardMaterial({
        color: 0xbed2e6,
        roughness: 0.28,
        metalness: 0.65,
      }),
      architecturalGlass: new THREE.MeshStandardMaterial({
        color: 0x1b2c40,
        roughness: 0.12,
        metalness: 0.55,
        emissive: 0x3b6694,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.88,
      }),
      whiteComposite: new THREE.MeshStandardMaterial({
        color: 0xfafcff,
        roughness: 0.38,
        metalness: 0.05,
      }),
      spandrelDark: new THREE.MeshStandardMaterial({
        color: 0x28323e,
        roughness: 0.5,
        metalness: 0.2,
      }),
      signGold: new THREE.MeshStandardMaterial({
        color: 0xffd966,
        emissive: 0xd4af37,
        emissiveIntensity: 0.65,
        roughness: 0.22,
        metalness: 0.88,
      }),
      signWhite: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfff6ea,
        emissiveIntensity: 0.5,
        roughness: 0.25,
        metalness: 0.2,
      }),
      plazaPaving: new THREE.MeshStandardMaterial({
        color: 0xded8ce,
        roughness: 0.75,
        metalness: 0.05,
      }),
    }
  }, [])

  // Clone Scene & Terapkan Material PBR Realistis ke Tiap Mesh Berdasarkan Nama
  const [domeLod0, domeLod1, domeLod2] = useMemo(() => {
    const applyMaterials = (src: THREE.Group) => {
      const clone = src.clone(true)

      clone.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return
        child.castShadow = true
        child.receiveShadow = true

        const name = child.name.toLowerCase()

        if (name.includes('besek_3d_weave') || name.includes('roof_besek_white')) {
          child.material = domeMaterials.roofBesekPbr
        } else if (name.includes('besek_dome') || name.includes('roof_crown')) {
          child.material = domeMaterials.roofCrownPbr
        } else if (name.includes('louver')) {
          child.material = domeMaterials.louverSilver
        } else if (name.includes('glass') || name.includes('skylight')) {
          child.material = domeMaterials.architecturalGlass
        } else if (
          name.includes('column') ||
          name.includes('rim') ||
          name.includes('overhanging') ||
          name.includes('plinth') ||
          name.includes('ramp')
        ) {
          child.material = domeMaterials.whiteComposite
        } else if (
          name.includes('spandrel') ||
          name.includes('vent') ||
          name.includes('channel') ||
          name.includes('mechanical')
        ) {
          child.material = domeMaterials.spandrelDark
        } else if (name.includes('sign_muladi') || name.includes('text.029') || name.includes('logo')) {
          child.material = domeMaterials.signGold
        } else if (name.includes('universitas') || name.includes('text.030')) {
          child.material = domeMaterials.signWhite
        } else if (name.includes('plaza') || name.includes('apron') || name.includes('forecourt')) {
          child.material = domeMaterials.plazaPaving
        }
      })

      return clone
    }

    return [applyMaterials(lod0.scene), applyMaterials(lod1.scene), applyMaterials(lod2.scene)]
  }, [lod0.scene, lod1.scene, lod2.scene, domeMaterials])

  // Material Meja Showcase & Vitrine Kaca Museum
  const mats = useMemo(() => {
    return {
      pedestalBody: assetCache.getPBRMaterial('r5-dome-ped-dark-marble', 'subroom-marble-black', {
        color: '#1e2128',
        repeat: [2, 1],
        roughness: 0.18,
        metalness: 0.08,
        normalScale: 0.3,
        envMapIntensity: 0.75,
      }),
      pedestalBase: assetCache.getPBRMaterial('r5-dome-ped-base-dark', 'granite-dark', {
        color: '#15181e',
        roughness: 0.25,
        metalness: 0.1,
      }),
      baseLed: assetCache.getMaterial('r5-vitrine-base-led', () => new THREE.MeshStandardMaterial({
        color: '#fff8ea',
        emissive: '#ffdca0',
        emissiveIntensity: 1.8,
      })),
      goldTrim: assetCache.getPBRMaterial('r5-dome-gold-trim', 'metal-gold', {
        color: '#d4af37',
        roughness: 0.25,
        metalness: 0.9,
      }),
      plaqueBrass: assetCache.getPBRMaterial('r5-dome-plaque', 'metal-gold', {
        color: '#f59e0b',
        roughness: 0.28,
        metalness: 0.88,
      }),
      vitrineGlass: useLightGlass
        ? assetCache.getMaterial('r5-vitrine-glass-lite', () => new THREE.MeshStandardMaterial({
            color: '#e6f4ff',
            transparent: true,
            opacity: 0.2,
            roughness: 0.1,
            metalness: 0.15,
            depthWrite: false,
          }))
        : assetCache.getMaterial('r5-vitrine-glass-lowiron', () => new THREE.MeshPhysicalMaterial({
            color: '#eef8ff',
            transparent: true,
            opacity: 0.18,
            roughness: 0.05,
            metalness: 0.08,
            ior: 1.5,
            reflectivity: 0.9,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
            envMapIntensity: 1.4,
            depthWrite: false,
          })),
      vitrineFrame: assetCache.getMaterial(`r5-vitrine-frame-${isSelected || isHovered ? 'hi' : 'idle'}`, () => new THREE.MeshStandardMaterial({
        color: isSelected || isHovered ? '#ffd700' : '#d8be86',
        emissive: isSelected || isHovered ? '#d4af37' : '#000000',
        emissiveIntensity: isSelected || isHovered ? 0.55 : 0,
        roughness: 0.2,
        metalness: 0.92,
        envMapIntensity: 1.2,
      })),
    }
  }, [isSelected, isHovered, useLightGlass])

  // Dimensi Meja & Vitrine Kaca
  const pw = 3.4 // Lebar meja
  const pl = 3.0 // Panjang meja
  const ph = 0.74 // Tinggi meja
  const gw = 3.0 // Lebar kaca
  const gl = 2.6 // Panjang kaca
  const gh = 0.95 // Tinggi kaca
  const modelScale = 0.084
  const topSurfaceY = ph + 0.055

  const geos = useMemo(() => {
    return {
      pedestalBase: assetCache.getGeometry('r5-dome-ped-base-geo-v2', () => new THREE.BoxGeometry(pw + 0.28, 0.08, pl + 0.28)),
      baseLedStrip: assetCache.getGeometry('r5-dome-base-led-geo', () => new THREE.BoxGeometry(pw + 0.12, 0.025, pl - 0.12)),
      pedestalBody: assetCache.getGeometry('r5-dome-ped-body-geo', () => new THREE.BoxGeometry(pw, ph, pl)),
      pedestalRim: assetCache.getGeometry('r5-dome-ped-rim-geo', () => new THREE.BoxGeometry(pw + 0.06, 0.03, pl + 0.06)),
      plaqueBox: assetCache.getGeometry('r5-dome-plaque-geo', () => new THREE.BoxGeometry(1.65, 0.32, 0.02)),
      vitrineGlassTop: assetCache.getGeometry('r5-vitrine-gtop-geo', () => new THREE.BoxGeometry(gw, 0.02, gl)),
      vitrineGlassSideZ: assetCache.getGeometry('r5-vitrine-gsidez-geo', () => new THREE.BoxGeometry(gw, gh, 0.02)),
      vitrineGlassSideX: assetCache.getGeometry('r5-vitrine-gsidex-geo', () => new THREE.BoxGeometry(0.02, gh, gl - 0.04)),
      vitrineFrameCorner: assetCache.getGeometry('r5-vitrine-fcorner-geo', () => new THREE.BoxGeometry(0.03, gh, 0.03)),
      vitrineFrameRailX: assetCache.getGeometry('r5-vitrine-frailx-geo', () => new THREE.BoxGeometry(gw + 0.04, 0.03, 0.03)),
      vitrineFrameRailZ: assetCache.getGeometry('r5-vitrine-frailz-geo', () => new THREE.BoxGeometry(0.03, 0.03, gl + 0.04)),
    }
  }, [pw, pl, ph, gw, gl, gh])

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      userData={{ focusLocalOffset: [0, 0.95, 3.15], focusLookAtOffset: [0, 0.15, 0] }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect?.(e)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover?.('vitrine-muladi-dome')
      }}
      onPointerOut={() => onHover?.(null)}
    >
      {/* 1. Plinth Batu Gelap + Strip LED Hangat + Badan Pedestal Marmer Gelap */}
      <mesh position={[0, 0.04, 0]} material={mats.pedestalBase} geometry={geos.pedestalBase} />
      <mesh position={[0, 0.09, 0]} material={mats.baseLed} geometry={geos.baseLedStrip} />
      <mesh position={[0, ph / 2 + 0.04, 0]} material={mats.pedestalBody} geometry={geos.pedestalBody} />
      <mesh position={[0, ph + 0.04, 0]} material={mats.goldTrim} geometry={geos.pedestalRim} />

      {/* 2. Plat Inskripsi Emas Kuningan di Muka Depan */}
      <group position={[0, ph - 0.22, pl / 2 + 0.025]}>
        <mesh material={mats.plaqueBrass} geometry={geos.plaqueBox} />
        <Text
          position={[0, 0.075, 0.018]}
          fontSize={isMobile ? 0.040 : 0.046}
          color="#0f1928"
          anchorX="center"
          anchorY="middle"
          maxWidth={1.52}
          textAlign="center"
        >
          MAKET ARSITEKTUR GEDUNG MULADI DOME
        </Text>
        <Text
          position={[0, 0.005, 0.018]}
          fontSize={isMobile ? 0.026 : 0.029}
          color="#1e293b"
          anchorX="center"
          anchorY="middle"
          maxWidth={1.52}
          textAlign="center"
        >
          Convention &amp; Expo Hall Terbesar Kampus Undip • Kapasitas 4.500 Orang
        </Text>
        <Text
          position={[0, -0.070, 0.018]}
          fontSize={isMobile ? 0.024 : 0.027}
          color="#b45309"
          anchorX="center"
          anchorY="middle"
          maxWidth={1.52}
          textAlign="center"
        >
          ✦ KLIK ETALASE UNTUK CETAK BIRU &amp; ARSIP SEJARAH ✦
        </Text>
      </group>

      {/* 3. Model 3D GLB Resmi Muladi Dome di Dalam Vitrine (skala 0.084 terpusat & menapak) */}
      <group
        position={[0, topSurfaceY + 1.319 * modelScale, -0.5 * modelScale]}
        scale={modelScale}
        rotation={[0, 0, 0]}
      >
        <Detailed distances={[0, 8, 18]}>
          <primitive object={domeLod0} />
          <primitive object={domeLod1} />
          <primitive object={domeLod2} />
        </Detailed>
      </group>

      {/* Pencahayaan Maket saat Disorot / Active */}
      {(isSelected || isHovered) && (
        <pointLight position={[0, ph + 1.2, 0]} color="#ffe3b0" intensity={5.4} distance={4.5} decay={1.5} />
      )}

      {/* 4. Etalase Kaca Penuh (Full Glass Vitrine Box) */}
      <group position={[0, ph + 0.05 + gh / 2, 0]}>
        {/* Atap Kaca */}
        <mesh position={[0, gh / 2, 0]} material={mats.vitrineGlass} geometry={geos.vitrineGlassTop} />

        {/* 4 Dinding Kaca Vertikal */}
        <mesh position={[0, 0, gl / 2]} material={mats.vitrineGlass} geometry={geos.vitrineGlassSideZ} />
        <mesh position={[0, 0, -gl / 2]} material={mats.vitrineGlass} geometry={geos.vitrineGlassSideZ} />
        <mesh position={[-gw / 2, 0, 0]} material={mats.vitrineGlass} geometry={geos.vitrineGlassSideX} />
        <mesh position={[gw / 2, 0, 0]} material={mats.vitrineGlass} geometry={geos.vitrineGlassSideX} />

        {/* 4 Tiang Sudut Perunggu/Emas */}
        <mesh position={[-gw / 2, 0, -gl / 2]} material={mats.vitrineFrame} geometry={geos.vitrineFrameCorner} />
        <mesh position={[gw / 2, 0, -gl / 2]} material={mats.vitrineFrame} geometry={geos.vitrineFrameCorner} />
        <mesh position={[-gw / 2, 0, gl / 2]} material={mats.vitrineFrame} geometry={geos.vitrineFrameCorner} />
        <mesh position={[gw / 2, 0, gl / 2]} material={mats.vitrineFrame} geometry={geos.vitrineFrameCorner} />

        {/* Bingkai Profil Atas & Bawah */}
        <mesh position={[0, gh / 2, gl / 2]} material={mats.vitrineFrame} geometry={geos.vitrineFrameRailX} />
        <mesh position={[0, gh / 2, -gl / 2]} material={mats.vitrineFrame} geometry={geos.vitrineFrameRailX} />
        <mesh position={[-gw / 2, gh / 2, 0]} material={mats.vitrineFrame} geometry={geos.vitrineFrameRailZ} />
        <mesh position={[gw / 2, gh / 2, 0]} material={mats.vitrineFrame} geometry={geos.vitrineFrameRailZ} />
        <mesh position={[0, -gh / 2, gl / 2]} material={mats.vitrineFrame} geometry={geos.vitrineFrameRailX} />
        <mesh position={[0, -gh / 2, -gl / 2]} material={mats.vitrineFrame} geometry={geos.vitrineFrameRailX} />
        <mesh position={[-gw / 2, -gh / 2, 0]} material={mats.vitrineFrame} geometry={geos.vitrineFrameRailZ} />
        <mesh position={[gw / 2, -gh / 2, 0]} material={mats.vitrineFrame} geometry={geos.vitrineFrameRailZ} />
      </group>
    </group>
  )
}

/**
 * ModernArchitecturalFinPortal: Portal Bersudut Modern & Baffle Fins di Belakang (Foto 1 & 3)
 */
function ModernArchitecturalFinPortal({
  length,
  halfWidth,
  muladiDome,
  isMobile = false,
  onSelectHistory,
  onHover,
}: {
  length: number
  halfWidth: number
  muladiDome?: HistoryExhibit
  isMobile?: boolean
  onSelectHistory: (exhibit: HistoryExhibit, event?: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
}) {
  const zBack = -length / 2

  const mats = useMemo(() => {
    return {
      wallLowerStone: assetCache.getPBRMaterial('r5-wall-travertine-primary', 'atrium-travertine-primary', {
        color: '#d8cbb8',
        repeat: [6, 1.5],
        roughness: 0.72,
        metalness: 0.02,
        normalScale: 0.45,
        ao: true,
      }),
      wallUpperPlaster: assetCache.getPBRMaterial('r5-wall-upper-plaster', 'atrium-plaster', {
        color: '#e6dfd3',
        repeat: [6, 2],
        roughness: 0.8,
        metalness: 0.02,
        normalScale: 0.35,
      }),
      reliefStone: assetCache.getPBRMaterial('r5-wall-relief-stone', 'atrium-travertine-secondary', {
        color: '#cfc2ae',
        repeat: [10, 1],
        roughness: 0.65,
        metalness: 0.03,
        normalScale: 0.75,
        ao: true,
      }),
      brassTrim: assetCache.getPBRMaterial('r5-arch-brass-trim', 'atrium-brass-aged', {
        color: '#c5a467',
        roughness: 0.32,
        metalness: 0.85,
      }),
      portalNavy: assetCache.getPBRMaterial('r5-portal-navy-velvet', 'fabric-velvet', {
        color: C.portalNavy,
        repeat: [4, 2],
        roughness: 0.82,
        metalness: 0.04,
        normalScale: 0.45,
      }),
      finDark: assetCache.getMaterial('r5-fin-dark', () => new THREE.MeshStandardMaterial({
        color: '#0d1824',
        roughness: 0.6,
        metalness: 0.5,
      })),
      mediaScreen: assetCache.getMaterial('r5-media-screen', () => new THREE.MeshStandardMaterial({
        color: '#0b192b',
        emissive: '#13355c',
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })),
      goldTrim: assetCache.getMaterial('r5-portal-gold', () => new THREE.MeshStandardMaterial({
        color: C.gold,
        roughness: 0.35,
        metalness: 0.85,
      })),
      ledStrip: assetCache.getMaterial('r5-portal-led', () => new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#cbe3ff',
        emissiveIntensity: 4.5,
      })),
    }
  }, [])

  const geos = useMemo(() => {
    return {
      backLower: assetCache.getGeometry(`r5-mafp-backlower-${halfWidth}`, () => new THREE.PlaneGeometry(halfWidth * 2, 2.6)),
      backUpper: assetCache.getGeometry(`r5-mafp-backupper-${halfWidth}`, () => new THREE.PlaneGeometry(halfWidth * 2, 4.0)),
      waistRail: assetCache.getGeometry(`r5-mafp-waist-${halfWidth}`, () => new THREE.BoxGeometry(halfWidth * 2, 0.08, 0.08)),
      reliefSide: assetCache.getGeometry('r5-mafp-relief-side', () => new THREE.BoxGeometry(6.6, 1.15, 0.06)),
      reliefSideTrim: assetCache.getGeometry('r5-mafp-relief-side-trim', () => new THREE.BoxGeometry(6.6, 0.04, 0.08)),
      portalBackdropNavy: assetCache.getGeometry('r5-mafp-navy-center', () => new THREE.PlaneGeometry(8.2, 5.8)),
      finBox: assetCache.getGeometry('r5-mafp-finbox-6.2', () => new THREE.BoxGeometry(0.14, 6.2, 0.85)),
      finLed: assetCache.getGeometry('r5-mafp-finled-6.2', () => new THREE.BoxGeometry(0.02, 6.2, 0.03)),
      portalBeam: assetCache.getGeometry('r5-mafp-beam', () => new THREE.BoxGeometry(7.8, 0.7, 0.4)),
      portalTrim: assetCache.getGeometry('r5-mafp-trim', () => new THREE.BoxGeometry(7.8, 0.04, 0.02)),
      portalPost: assetCache.getGeometry('r5-mafp-post', () => new THREE.BoxGeometry(0.55, 4.8, 0.4)),
      mediaScreen: assetCache.getGeometry('r5-mafp-screen', () => new THREE.BoxGeometry(6.8, 4.0, 0.06)),
    }
  }, [halfWidth])

  return (
    <group position={[0, 0, zBack]}>
      {/* 1. Dinding Belakang: Zona Bawah Batu Hangat & Zona Atas Netral + Aksen Navy di Tengah Portal */}
      <mesh position={[0, 1.3, 0.015]} material={mats.wallLowerStone} geometry={geos.backLower} />
      <mesh position={[0, 4.6, 0.015]} material={mats.wallUpperPlaster} geometry={geos.backUpper} />
      <mesh position={[0, 2.6, 0.04]} material={mats.brassTrim} geometry={geos.waistRail} />
      <mesh position={[0, 2.9, 0.03]} material={mats.portalNavy} geometry={geos.portalBackdropNavy} />
      {[-7.5, 7.5].map((rx) => (
        <group key={`r5-back-relief-${rx}`} position={[rx, 5.12, 0.04]}>
          <mesh material={mats.reliefStone} geometry={geos.reliefSide} />
          <mesh position={[0, 0.6, 0.01]} material={mats.brassTrim} geometry={geos.reliefSideTrim} />
          <mesh position={[0, -0.6, 0.01]} material={mats.brassTrim} geometry={geos.reliefSideTrim} />
        </group>
      ))}

      {/* 2. Sayap Baffle Fins Vertikal di Sisi Kiri & Kanan Belakang (5 per sisi) */}
      {[-8.8, -7.6, -6.4, -5.2, -4.0].map((fx, i) => (
        <group key={`l-fin-${i}`} position={[fx, 3.3, 0.45]} rotation={[0, 0.45, 0]}>
          <mesh material={mats.finDark} geometry={geos.finBox} />
          <mesh position={[0.075, 0, 0.42]} material={mats.ledStrip} geometry={geos.finLed} />
        </group>
      ))}
      {[4.0, 5.2, 6.4, 7.6, 8.8].map((fx, i) => (
        <group key={`r-fin-${i}`} position={[fx, 3.3, 0.45]} rotation={[0, -0.45, 0]}>
          <mesh material={mats.finDark} geometry={geos.finBox} />
          <mesh position={[-0.075, 0, 0.42]} material={mats.ledStrip} geometry={geos.finLed} />
        </group>
      ))}

      {/* 3. Portal Bersudut Arsitektural (Angled Arch Portal di Tengah) */}
      <group position={[0, 2.9, 0.25]}>
        {/* Balok Portal Atas */}
        <mesh position={[0, 2.4, 0]} material={mats.portalNavy} geometry={geos.portalBeam} />
        <mesh position={[0, 2.02, 0.21]} material={mats.goldTrim} geometry={geos.portalTrim} />

        {/* Tiang Portal Kiri & Kanan */}
        <mesh position={[-3.7, 0, 0]} material={mats.portalNavy} geometry={geos.portalPost} />
        <mesh position={[3.7, 0, 0]} material={mats.portalNavy} geometry={geos.portalPost} />

        {/* Papan Persegi Panjang Menempel Dinding di Tengah Portal Belakang */}
        <group
          onPointerOver={(e) => {
            e.stopPropagation()
            onHover?.('media-wall-muladi-dome')
          }}
          onPointerOut={() => onHover?.(null)}
        >
          <RoomIntroBoard
            roomId="muladi-dome"
            position={[0, 0.15, 0.08]}
            width={6.5}
            height={2.55}
            wallTheme="modern-royal"
            isMobile={isMobile}
            onClick={(e) => {
              if (muladiDome) onSelectHistory(muladiDome, e)
            }}
          />
        </group>
      </group>
    </group>
  )
}

/**
 * InstancedStoneColumns: 8 Kolom Batu Semi-Menempel (4 kiri, 4 kanan) di Dinding Panjang
 * Menggunakan InstancedMesh untuk menjaga draw call minimal (3 draw calls total).
 */
function InstancedStoneColumns({ halfWidth }: { halfWidth: number }) {
  const plinthRef = useRef<THREE.InstancedMesh>(null)
  const shaftRef = useRef<THREE.InstancedMesh>(null)
  const capitalRef = useRef<THREE.InstancedMesh>(null)

  const columnCount = ROOM05_COLUMN_Z_POSITIONS.length * 2

  const mats = useMemo(() => {
    return {
      stone: assetCache.getPBRMaterial('r5-wall-relief-stone', 'atrium-travertine-secondary', {
        color: '#cfc2ae',
        repeat: [2, 4],
        roughness: 0.65,
        metalness: 0.03,
        normalScale: 0.65,
        ao: true,
      }),
      brass: assetCache.getPBRMaterial('r5-arch-brass-trim', 'atrium-brass-aged', {
        color: '#c5a467',
        roughness: 0.32,
        metalness: 0.85,
      }),
    }
  }, [])

  const geos = useMemo(() => {
    return {
      plinth: assetCache.getGeometry('r5-col-attic-plinth', () =>
        createAtticColumnBaseGeometry(0.46, 0.45, 0.72),
      ),
      shaft: assetCache.getGeometry('r5-col-shaft', () => new THREE.BoxGeometry(0.32, 4.9, 0.54)),
      capital: assetCache.getGeometry('r5-col-corinthian-cap', () =>
        createSculptedCorinthianCapitalGeometry(0.32, 0.36, 0.54),
      ),
    }
  }, [])

  useEffect(() => {
    const dummy = new THREE.Object3D()
    let idx = 0
    for (const side of [-1, 1]) {
      const x = side * (halfWidth - 0.16)
      for (const z of ROOM05_COLUMN_Z_POSITIONS) {
        dummy.rotation.set(0, 0, 0)
        dummy.position.set(x, 0, z)
        dummy.updateMatrix()
        plinthRef.current?.setMatrixAt(idx, dummy.matrix)

        dummy.position.set(x, 2.9, z)
        dummy.updateMatrix()
        shaftRef.current?.setMatrixAt(idx, dummy.matrix)

        dummy.position.set(x, 5.35, z)
        dummy.updateMatrix()
        capitalRef.current?.setMatrixAt(idx, dummy.matrix)
        idx++
      }
    }
    if (plinthRef.current) plinthRef.current.instanceMatrix.needsUpdate = true
    if (shaftRef.current) shaftRef.current.instanceMatrix.needsUpdate = true
    if (capitalRef.current) capitalRef.current.instanceMatrix.needsUpdate = true
  }, [halfWidth])

  return (
    <group name="r5-instanced-stone-columns">
      <instancedMesh ref={plinthRef} args={[geos.plinth, mats.brass, columnCount]} />
      <instancedMesh ref={shaftRef} args={[geos.shaft, mats.stone, columnCount]} />
      <instancedMesh ref={capitalRef} args={[geos.capital, mats.brass, columnCount]} />
    </group>
  )
}

/**
 * FrontGateArchSurround: Bingkai Batu Gerbang Pintu Depan & Papan Nama "Ruang 5"
 */
function FrontGateArchSurround({
  zFront,
  isMobile = false,
}: {
  zFront: number
  isMobile?: boolean
}) {
  const mats = useMemo(() => {
    return {
      stone: assetCache.getPBRMaterial('r5-wall-relief-stone', 'atrium-travertine-secondary', {
        color: '#cfc2ae',
        repeat: [2, 2],
        roughness: 0.65,
        metalness: 0.03,
        normalScale: 0.65,
        ao: true,
      }),
      brass: assetCache.getPBRMaterial('r5-arch-brass-trim', 'atrium-brass-aged', {
        color: '#c5a467',
        roughness: 0.32,
        metalness: 0.85,
      }),
      plaqueNavy: assetCache.getPBRMaterial('r5-portal-navy-velvet', 'fabric-velvet', {
        color: C.portalNavy,
        repeat: [2, 1],
        roughness: 0.82,
        metalness: 0.04,
      }),
    }
  }, [])

  const geos = useMemo(() => {
    const rIn = ARCHWAY_DIMENSIONS.archRadius
    const rOut = rIn + 0.34
    const archShape = new THREE.Shape()
    archShape.absarc(0, 0, rOut, 0, Math.PI, false)
    archShape.lineTo(-rIn, 0)
    archShape.absarc(0, 0, rIn, Math.PI, 0, true)
    archShape.closePath()
    return {
      jamb: assetCache.getGeometry('r5-gate-jamb', () => new THREE.BoxGeometry(0.36, ARCHWAY_DIMENSIONS.springingY, 0.28)),
      archRing: assetCache.getGeometry('r5-gate-arch-ring', () =>
        new THREE.ExtrudeGeometry(archShape, { depth: 0.24, bevelEnabled: false, curveSegments: 24 }),
      ),
      plaqueBacking: assetCache.getGeometry('r5-gate-plaque-back', () => new THREE.BoxGeometry(3.4, 0.62, 0.08)),
      plaqueTrim: assetCache.getGeometry('r5-gate-plaque-trim', () => new THREE.BoxGeometry(3.52, 0.72, 0.04)),
    }
  }, [])

  const halfOpen = ARCHWAY_DIMENSIONS.clearWidth / 2

  return (
    <group position={[0, 0, zFront - 0.02]} rotation={[0, Math.PI, 0]}>
      {/* Pilaster kiri & kanan gerbang */}
      <mesh position={[-(halfOpen + 0.18), ARCHWAY_DIMENSIONS.springingY / 2, 0.1]} material={mats.stone} geometry={geos.jamb} />
      <mesh position={[halfOpen + 0.18, ARCHWAY_DIMENSIONS.springingY / 2, 0.1]} material={mats.stone} geometry={geos.jamb} />

      {/* Archivolts lengkung atas */}
      <mesh position={[0, ARCHWAY_DIMENSIONS.springingY, -0.02]} material={mats.stone} geometry={geos.archRing} />

      {/* Area Papan Nama "Ruang 5" di atas gerbang */}
      <group position={[0, 5.42, 0.12]}>
        <mesh material={mats.brass} geometry={geos.plaqueTrim} />
        <mesh position={[0, 0, 0.03]} material={mats.plaqueNavy} geometry={geos.plaqueBacking} />
        <Text
          position={[0, 0.07, 0.08]}
          fontSize={isMobile ? 0.15 : 0.18}
          color={C.brightGold}
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.08}
        >
          RUANG 5
        </Text>
        <Text
          position={[0, -0.14, 0.08]}
          fontSize={isMobile ? 0.085 : 0.1}
          color={C.ivory}
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.04}
        >
          MULADI DOME • PUNCAK JAYA WIJAYA
        </Text>
      </group>
    </group>
  )
}

/**
 * VitrineLightHaloRing: Cincin Cahaya Emissive di Atas Vitrine (Diameter 5.3m)
 * Tergantung rendah di y=5.15m melingkupi SpotLight vitrine tanpa menambah light baru.
 */
function VitrineLightHaloRing({ ceilingY = 6.6 }: { ceilingY?: number }) {
  const ringY = 5.15
  const rodLen = ceilingY - ringY

  const mats = useMemo(() => {
    return {
      brass: assetCache.getPBRMaterial('r5-arch-brass-trim', 'atrium-brass-aged', {
        color: '#c5a467',
        roughness: 0.32,
        metalness: 0.85,
      }),
      led: assetCache.getMaterial('r5-halo-ring-led', () => new THREE.MeshStandardMaterial({
        color: '#fff9eb',
        emissive: '#ffdca0',
        emissiveIntensity: 2.6,
        roughness: 0.2,
      })),
    }
  }, [])

  const geos = useMemo(() => {
    return {
      outerRing: assetCache.getGeometry('r5-halo-outer-torus', () => new THREE.TorusGeometry(2.65, 0.045, 12, 56)),
      ledRing: assetCache.getGeometry('r5-halo-led-torus', () => new THREE.TorusGeometry(2.6, 0.025, 10, 56)),
      rod: assetCache.getGeometry(`r5-halo-rod-${rodLen}`, () => new THREE.CylinderGeometry(0.014, 0.014, rodLen, 8)),
    }
  }, [rodLen])

  const rodAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]

  return (
    <group position={[0, ringY, -1.2]} name="r5-vitrine-light-halo-ring">
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.brass} geometry={geos.outerRing} />
      <mesh position={[0, -0.025, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.led} geometry={geos.ledRing} />
      {rodAngles.map((ang, i) => (
        <mesh
          key={`r5-halo-rod-${i}`}
          position={[Math.cos(ang) * 2.65, rodLen / 2, Math.sin(ang) * 2.65]}
          material={mats.brass}
          geometry={geos.rod}
        />
      ))}
    </group>
  )
}

/**
 * InstancedColumnUplights: Pendar Uplight Halus di Kaki 8 Kolom Batu (1 Draw Call, 0 Light Baru)
 */
function InstancedColumnUplights({ halfWidth }: { halfWidth: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const count = ROOM05_COLUMN_Z_POSITIONS.length * 2

  const mat = useMemo(() => {
    return assetCache.getMaterial('r5-col-uplight-mat', () => {
      const canvas = document.createElement('canvas')
      canvas.width = 128
      canvas.height = 128
      const ctx = canvas.getContext('2d')!
      const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64)
      grad.addColorStop(0.0, 'rgba(255, 224, 168, 0.55)')
      grad.addColorStop(0.45, 'rgba(255, 208, 136, 0.22)')
      grad.addColorStop(1.0, 'rgba(255, 200, 120, 0.0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 128, 128)
      const tex = new THREE.CanvasTexture(canvas)
      tex.colorSpace = THREE.SRGBColorSpace
      return new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    })
  }, [])

  const geo = useMemo(() => assetCache.getGeometry('r5-col-uplight-geo', () => new THREE.PlaneGeometry(1.75, 1.75)), [])

  useEffect(() => {
    const dummy = new THREE.Object3D()
    let idx = 0
    for (const side of [-1, 1]) {
      const x = side * (halfWidth - 0.35)
      for (const z of ROOM05_COLUMN_Z_POSITIONS) {
        dummy.position.set(x, 0.018, z)
        dummy.rotation.set(-Math.PI / 2, 0, 0)
        dummy.updateMatrix()
        meshRef.current?.setMatrixAt(idx++, dummy.matrix)
      }
    }
    if (meshRef.current) meshRef.current.instanceMatrix.needsUpdate = true
  }, [halfWidth])

  return <instancedMesh ref={meshRef} args={[geo, mat, count]} name="r5-instanced-col-uplights" />
}

/**
 * GalleryRoom05: Transformasi Ruang 05 bergaya Galeri Arkeologi Klasik-Modern
 */
export function GalleryRoom05({
  histories,
  selectedHistoryId,
  hoveredId,
  isMobile = false,
  active = true,
  onSelectHistory,
  onHover,
  onExitRoom,
}: GalleryRoom05Props) {
  const roomW = 22.0
  const roomL = 27.0
  const roomH = 6.6
  const halfW = roomW / 2
  const zFront = roomL / 2

  // Ambil 3 data spesifik Ruang 05
  const muladiDome = useMemo(
    () => histories.find((h) => h.id === 'history-muladi-dome'),
    [histories],
  )
  const wisudaPerdana = useMemo(
    () => histories.find((h) => h.id === 'history-wisuda-perdana'),
    [histories],
  )
  const transformasiPtnBh = useMemo(
    () => histories.find((h) => h.id === 'history-transformation'),
    [histories],
  )

  const mats = useMemo(() => {
    return {
      floorTile: assetCache.getPBRMaterial('r5-floor-travertine-classic', 'atrium-marble-floor', {
        color: '#e6dfd3',
        repeat: [5, 6],
        roughness: 0.28,
        metalness: 0.02,
        normalScale: 0.35,
        envMapIntensity: 0.55,
      }),
      vitrineRingStone: assetCache.getPBRMaterial('r5-wall-travertine-primary', 'atrium-travertine-primary', {
        color: '#dfd5c5',
        repeat: [4, 4],
        roughness: 0.62,
        metalness: 0.02,
        normalScale: 0.4,
      }),
      brassTrim: assetCache.getPBRMaterial('r5-arch-brass-trim', 'atrium-brass-aged', {
        color: '#c5a467',
        roughness: 0.32,
        metalness: 0.85,
      }),
      ceilingLinear: assetCache.getPBRMaterial('r5-ceiling-plaster-ivory', 'atrium-plaster', {
        color: '#ede7dd',
        repeat: [6, 6],
        roughness: 0.82,
        metalness: 0.02,
        normalScale: 0.3,
      }),
      ledLinearStrip: assetCache.getMaterial('r5-led-linear-warm', () => new THREE.MeshStandardMaterial({
        color: '#fff6e8',
        emissive: '#ffdcb0',
        emissiveIntensity: 1.35,
      })),
      frontWallLower: assetCache.getPBRMaterial('r5-wall-travertine-primary', 'atrium-travertine-primary', {
        color: '#d8cbb8',
        repeat: [6, 1.5],
        roughness: 0.72,
        metalness: 0.02,
        normalScale: 0.45,
        ao: true,
      }),
      frontWallUpper: assetCache.getPBRMaterial('r5-wall-upper-plaster', 'atrium-plaster', {
        color: '#e6dfd3',
        repeat: [6, 2],
        roughness: 0.8,
        metalness: 0.02,
        normalScale: 0.35,
      }),
      reliefStone: assetCache.getPBRMaterial('r5-wall-relief-stone', 'atrium-travertine-secondary', {
        color: '#cfc2ae',
        repeat: [10, 1],
        roughness: 0.65,
        metalness: 0.03,
        normalScale: 0.75,
        ao: true,
      }),
      benchWood: assetCache.getPBRMaterial('r5-bench-walnut', 'atrium-walnut', {
        color: '#5a412f',
        repeat: [2, 2],
        roughness: 0.48,
        metalness: 0.04,
      }),
    }
  }, [])

  const geos = useMemo(() => {
    const dimKey = `${roomW}x${roomL}x${roomH}`
    const halfOpen = ARCHWAY_DIMENSIONS.clearWidth / 2
    const buildFrontCutout = (yMin: number, yMax: number, withArchTop: boolean) => {
      const springY = ARCHWAY_DIMENSIONS.springingY
      const archR = ARCHWAY_DIMENSIONS.archRadius
      const shape = new THREE.Shape()
      shape.moveTo(-halfW, yMin)
      shape.lineTo(halfW, yMin)
      shape.lineTo(halfW, yMax)
      shape.lineTo(-halfW, yMax)
      shape.closePath()
      const hole = new THREE.Path()
      hole.moveTo(-halfOpen, yMin)
      hole.lineTo(halfOpen, yMin)
      if (withArchTop) {
        hole.lineTo(halfOpen, springY)
        hole.absarc(0, springY, archR, 0, Math.PI, false)
      } else {
        hole.lineTo(halfOpen, yMax)
        hole.lineTo(-halfOpen, yMax)
      }
      hole.closePath()
      shape.holes.push(hole)
      const geom = new THREE.ShapeGeometry(shape, 24)
      const uv = geom.attributes.uv
      const spanY = Math.max(0.1, yMax - yMin)
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (uv.getX(i) + halfW) / roomW, (uv.getY(i) - yMin) / spanY)
      }
      uv.needsUpdate = true
      return geom
    }
    return {
      floor: assetCache.getGeometry(`r5-floor-${dimKey}`, () => new THREE.PlaneGeometry(roomW, roomL)),
      vitrineRing: assetCache.getGeometry('r5-vitrine-stone-ring', () => new THREE.RingGeometry(2.4, 3.05, 48)),
      vitrineRingBrassIn: assetCache.getGeometry('r5-vitrine-ring-brass-in', () => new THREE.RingGeometry(2.36, 2.4, 48)),
      vitrineRingBrassOut: assetCache.getGeometry('r5-vitrine-ring-brass-out', () => new THREE.RingGeometry(3.05, 3.09, 48)),
      frontWallLowerCutout: assetCache.getGeometry(`r5-front-lower-${dimKey}`, () => buildFrontCutout(0, 2.6, false)),
      frontWallUpperCutout: assetCache.getGeometry(`r5-front-upper-${dimKey}`, () => buildFrontCutout(2.6, roomH, true)),
      frontWaistWing: assetCache.getGeometry('r5-front-waist-wing', () => new THREE.BoxGeometry(halfW - halfOpen - 0.1, 0.08, 0.08)),
      frontReliefWing: assetCache.getGeometry('r5-front-relief-wing', () => new THREE.BoxGeometry(7.2, 1.15, 0.06)),
      leftUpperRelief: assetCache.getGeometry(`r5-left-upper-relief-${roomL}`, () => new THREE.BoxGeometry(0.06, 0.8, roomL - 2.0)),
      benchTop: assetCache.getGeometry('r5-bench-top', () => new THREE.BoxGeometry(0.9, 0.12, 4.4)),
      benchLeg: assetCache.getGeometry('r5-bench-leg', () => new THREE.BoxGeometry(0.65, 0.4, 0.18)),
      benchGlow: assetCache.getGeometry('r5-bench-glow-geo', () => new THREE.BoxGeometry(0.7, 0.04, 4.0)),
      floorGuide: assetCache.getGeometry(`r5-floor-guide-${dimKey}`, () => new THREE.PlaneGeometry(0.05, 21.0)),
      ceiling: assetCache.getGeometry(`r5-ceiling-geo-${dimKey}`, () => new THREE.PlaneGeometry(roomW, roomL)),
      linearLed: assetCache.getGeometry(`r5-linear-led-${dimKey}`, () => new THREE.BoxGeometry(0.14, 0.04, roomL - 2.5)),
    }
  }, [roomW, roomL, roomH, halfW])

  return (
    <group>
      {/* 1. Lantai Marmer Klasik Hangat + Cincin Batu Vitrine */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} material={mats.floorTile} geometry={geos.floor} />
      <group position={[0, 0.004, -1.2]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={mats.vitrineRingStone} geometry={geos.vitrineRing} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={mats.brassTrim} geometry={geos.vitrineRingBrassIn} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={mats.brassTrim} geometry={geos.vitrineRingBrassOut} />
      </group>

      {/* 2. Dinding Depan: Zona Bawah Batu Hangat (0-2.6m), Zona Atas Netral, Relief & Gerbang Batu */}
      <mesh position={[0, 0, zFront]} rotation={[0, Math.PI, 0]} material={mats.frontWallLower} geometry={geos.frontWallLowerCutout} />
      <mesh position={[0, 0, zFront]} rotation={[0, Math.PI, 0]} material={mats.frontWallUpper} geometry={geos.frontWallUpperCutout} />
      {[-1, 1].map((side) => {
        const wingX = side * ((halfW + ARCHWAY_DIMENSIONS.clearWidth / 2) / 2)
        return (
          <group key={`r5-front-wing-${side}`}>
            <mesh position={[wingX, 2.6, zFront - 0.04]} material={mats.brassTrim} geometry={geos.frontWaistWing} />
            <mesh position={[side * 6.8, 5.12, zFront - 0.03]} material={mats.reliefStone} geometry={geos.frontReliefWing} />
          </group>
        )
      })}
      <FrontGateArchSurround zFront={zFront} isMobile={isMobile} />
      <ClassicalArchwaySurround position={[0, 0, zFront - 0.04]} rotationY={Math.PI} />
      {[-1, 1].map((side) => (
        <ClassicalWallPanelMolding
          key={`r5-front-panel-${side}`}
          position={[side * 6.8, 3.8, zFront - 0.02]}
          rotationY={Math.PI}
          width={2.6}
          height={1.8}
        />
      ))}
      <ClassicalPerimeterCornice roomWidth={roomW} roomLength={roomL} yTop={roomH - 0.02} />
      <ClassicalCeilingRibs
        roomWidth={roomW}
        roomLength={roomL}
        yCeiling={roomH}
        ribZPositions={[-9.0, -4.5, 0, 4.5, 9.0]}
      />

      {/* Pita Relief Batu Tipis di Atas Pita Foto Dinding Kiri (y = 5.4m) & 8 Kolom Batu Instanced */}
      <mesh position={[-(halfW - 0.05), 5.4, 0]} material={mats.reliefStone} geometry={geos.leftUpperRelief} />
      <InstancedStoneColumns halfWidth={halfW} />
      {!isMobile && <InstancedColumnUplights halfWidth={halfW} />}

      {/* 3. DINDING KIRI: Pita Foto & Etalase Arsip Panoramik Berkelanjutan (Foto 1) */}
      <PanoramicPhotoRibbon
        length={roomL}
        halfWidth={halfW}
        histories={histories}
        wisudaPerdana={wisudaPerdana}
        selectedHistoryId={selectedHistoryId}
        hoveredId={hoveredId}
        isMobile={isMobile}
        onSelectHistory={onSelectHistory}
        onHover={onHover}
      />

      {/* 4. DINDING KANAN: Relung Vertikal Menyala Merah/Coral & Layar PTN-BH (Foto 3) */}
      <IlluminatedArtifactNiches
        length={roomL}
        halfWidth={halfW}
        histories={histories}
        transformasiPtnBh={transformasiPtnBh}
        selectedHistoryId={selectedHistoryId}
        hoveredId={hoveredId}
        isMobile={isMobile}
        onSelectHistory={onSelectHistory}
        onHover={onHover}
      />

      {/* 5. DINDING BELAKANG: Portal Arsitektural Bersudut, Baffle Fins & Video Wall Muladi Dome (Foto 1 & 3) */}
      <ModernArchitecturalFinPortal
        length={roomL}
        halfWidth={halfW}
        muladiDome={muladiDome}
        isMobile={isMobile}
        onSelectHistory={onSelectHistory}
        onHover={onHover}
      />

      {/* 6. SEPASANG PILAR TOTEM INFORMASI SIRKULAR SIMETRIS DI ZONA DEPAN */}
      <RotundaInformationTotem
        position={[-5.8, 0, 7.4]}
        radius={0.62}
        height={4.4}
        isMobile={isMobile}
        onHover={onHover}
      />
      <RotundaInformationTotem
        position={[5.8, 0, 7.4]}
        radius={0.62}
        height={4.4}
        isMobile={isMobile}
        onHover={onHover}
      />

      {/* 7. KORIDOR TENGAH: MINIATUR 3D ARSITEKTUR GEDUNG MULADI DOME DIBINGKAI ETALASE KACA FULL */}
      <MuladiDomeVitrineMiniature
        position={[0, 0, -1.2]}
        rotationY={0}
        isSelected={selectedHistoryId === 'history-muladi-dome'}
        isHovered={hoveredId === 'vitrine-muladi-dome'}
        isMobile={isMobile}
        onSelect={(e) => {
          if (muladiDome) onSelectHistory(muladiDome, e)
        }}
        onHover={onHover}
      />

      {/* 4 Bangku Galeri Kayu Klasik di Sepanjang Promenade */}
      {[-4.8, 4.8].flatMap((bx) =>
        [-1.2, 4.2].map((bz) => (
          <group key={`r5-bench-${bx}-${bz}`} position={[bx, 0, bz]}>
            <mesh position={[0, 0.46, 0]} material={mats.benchWood} geometry={geos.benchTop} />
            {[-1.4, 0, 1.4].map((legZ, i) => (
              <mesh key={i} position={[0, 0.2, legZ]} material={mats.benchWood} geometry={geos.benchLeg} />
            ))}
          </group>
        )),
      )}

      {/* 8. Plafon Plaster Klasik + Rangkaian Lampu Hias Royal Blade Paralel */}
      <mesh position={[0, roomH, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.ceilingLinear} geometry={geos.ceiling} />

      <VitrineLightHaloRing ceilingY={roomH} />

      <ParallelDecorativeLights
        variant="royal-blade"
        roomWidth={roomW}
        roomLength={roomL}
        ceilingY={roomH}
        isMobile={isMobile}
        active={active}
        intensityScale={0.42}
      />

      {/* 9. Pintu Keluar ke Base Zone (disembunyikan saat preview Atrium agar daun pintu tidak menghalangi kaca) */}
      {active && (
        <PortalDoor
          id="exit-to-base-zone-05"
          doorNumber="KELUAR"
          title="Kembali ke Aula Utama"
          position={[0, 0, zFront - 0.04]}
          rotationY={Math.PI}
          isHovered={hoveredId === 'exit-to-base-zone-05'}
          onSelect={onExitRoom}
          onHover={onHover}
          variant="exit"
        />
      )}

      {/* 10. Pencahayaan Arsitektural Berlapis Ruangan Museum */}
      <SubRoomLighting
        variant="archeology-gallery"
        ceilingY={6.0}
        roomWidth={roomW}
        roomLength={roomL}
        isMobile={isMobile}
        isPreviewMode={!active}
      />
    </group>
  )
}
