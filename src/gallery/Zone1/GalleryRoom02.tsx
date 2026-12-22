import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import type { HistoryExhibit } from './data/exhibits'
import { PortalDoor } from './PortalDoor'
import { DiponegoroStatue } from './DiponegoroStatue'
import { RoomIntroBoard } from './RoomIntroBoard'
import { SubRoomLighting } from './SubRoomLighting'
import { ARCHWAY_DIMENSIONS } from './atrium/archwayLayout'
import { assetCache } from './cache'
import { ROOM02_ENVELOPE, ROOM02_FOOTPRINTS } from './room02Layout'
import {
  ArchitecturalDisplayFrame,
  type ArchitecturalFrameSpec,
} from './ArchitecturalDisplayFrame'
import { CircularOculusCeiling } from './CircularOculusCeiling'
import {
  ClassicalArchwaySurround,
  ClassicalPerimeterCornice,
  ClassicalWallPanelMolding,
} from './shared/ClassicalArchitecturalDetails'
import { CentralCircularExhibition } from './CentralCircularExhibition'
import { SuspendedRadialPanels } from './SuspendedRadialPanels'

interface GalleryRoom02Props {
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
  navy: '#2e4b73',
  deepNavy: '#243c5e',
  ivory: '#E9E1D3',
  warmIvory: '#F4ECE1',
  taupe: '#756254',
  gold: '#B2935D',
  brightGold: '#d4af37',
  stone: '#D8CDBB',
  floor: '#3e2a1f',
  walnut: '#4a3a2f',
  glass: '#d6edf0',
  warmLight: '#fff6e4',
}

/**
 * GabledArchivalVitrine: Meja Etalase Kaca Memanjang dengan Tudung Prisma Segitiga (Gabled Glass Case)
 * Persis seperti foto referensi galeri arsip nasional:
 * - Badan kabinet kayu walnut & navy berlist emas antik
 * - Tudung kaca segitiga memanjang dengan bingkai perunggu gelap
 * - Alas pameran dalam dengan pencahayaan LED internal lembut
 * - Naskah replika pidato Bung Karno dan dekrit penegerian di dalamnya
 */
function GabledArchivalVitrine({
  position,
  length = 5.6,
  width = 1.3,
  height = 0.9,
  focusSide = 'left',
  onSelect,
  onHover,
}: {
  position: [number, number, number]
  length?: number
  width?: number
  height?: number
  focusSide?: 'left' | 'right'
  onSelect?: (event: ThreeEvent<MouseEvent>) => void
  onHover?: (id: string | null) => void
}) {
  const mats = useMemo(() => {
    return {
      matteCharcoal: assetCache.getPBRMaterial('r2-hero-matte-charcoal', 'subroom-concrete-charcoal', {
        color: '#2b2927',
        repeat: [2, 2],
        roughness: 0.88,
        metalness: 0.04,
        normalScale: 0.28,
        envMapIntensity: 0.22,
      }),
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
      glass: assetCache.getMaterial('r2-vit-glass', () => new THREE.MeshStandardMaterial({
        color: C.glass,
        transparent: true,
        opacity: 0.24,
        roughness: 0.1,
        metalness: 0.08,
      })),
      internalBed: assetCache.getMaterial('r2-vit-bed', () => new THREE.MeshStandardMaterial({
        color: '#f8f4e6',
        emissive: '#fffae8',
        emissiveIntensity: 0.72,
        roughness: 0.9,
      })),
      documentParchment: assetCache.getMaterial('r2-vit-doc', () => new THREE.MeshStandardMaterial({
        color: '#ede3cf',
        roughness: 0.85,
      })),
    }
  }, [])

  const geoms = useMemo(() => {
    return {
      plinth: assetCache.getGeometry(`r2-vit-plinth-${width}-${length}`, () => new THREE.BoxGeometry(width + 0.16, 0.16, length + 0.16)),
      cabinet: assetCache.getGeometry(`r2-vit-cabinet-${width}-${length}-${height}`, () => new THREE.BoxGeometry(width, height - 0.16, length)),
      goldTrim: assetCache.getGeometry(`r2-vit-trim-${width}-${length}`, () => new THREE.BoxGeometry(width + 0.04, 0.02, length + 0.04)),
      bed: assetCache.getGeometry(`r2-vit-bed-${width}-${length}`, () => new THREE.BoxGeometry(width - 0.08, 0.02, length - 0.08)),
      docParchment: assetCache.getGeometry(`r2-vit-doc-parch-${width}`, () => new THREE.BoxGeometry(width * 0.65, 0.015, 0.55)),
      docPlane: assetCache.getGeometry(`r2-vit-doc-plane-${width}`, () => new THREE.PlaneGeometry(width * 0.6, 0.5)),
      glassSlope: assetCache.getGeometry(`r2-vit-glass-slope-${width}-${length}`, () => new THREE.BoxGeometry(width * 0.64, 0.015, length - 0.04)),
      ridge: assetCache.getGeometry(`r2-vit-ridge-${length}`, () => new THREE.BoxGeometry(0.04, 0.04, length)),
      glassEnd: assetCache.getGeometry(`r2-vit-glass-end-${width}`, () => new THREE.BoxGeometry(width - 0.02, 0.42, 0.015)),
    }
  }, [width, length, height])

  return (
    <group
      position={position}
      userData={{
        focusLocalOffset: [focusSide === 'left' ? 2.6 : -2.6, 1.25, 0],
        focusLookAtOffset: [0, 0.2, 0],
      }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect?.(e)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover?.('gabled-vitrine')
      }}
      onPointerOut={() => onHover?.(null)}
    >
      {/* 1. Base Plinth Matte Charcoal */}
      <mesh position={[0, 0.08, 0]} material={mats.matteCharcoal} geometry={geoms.plinth} />

      {/* 2. Badan Kabinet Utama Dark Warm Bronze */}
      <mesh position={[0, height / 2 + 0.08, 0]} material={mats.darkBronze} geometry={geoms.cabinet} />

      {/* 3. Lis Profil Satin Champagne Bronze */}
      <mesh position={[0, height + 0.01, 0]} material={mats.champagneBronze} geometry={geoms.goldTrim} />

      {/* 4. Lapisan Pameran Dalam Bercahaya Lembut */}
      <mesh position={[0, height + 0.03, 0]} material={mats.internalBed} geometry={geoms.bed} />

      {/* 5. Dokumen-dokumen Arsip Terbuka di Atas Bantalan */}
      {[-1.8, -0.6, 0.6, 1.8].map((offsetZ, i) => (
        <group key={i} position={[0, height + 0.05, offsetZ]}>
          <mesh rotation={[-0.15, 0, 0]} material={mats.documentParchment} geometry={geoms.docParchment} />
          <mesh position={[0, 0.012, 0]} rotation={[-0.15, 0, 0]} geometry={geoms.docPlane}>
            <meshStandardMaterial color="#3a2f26" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* 6. Tudung Kaca Prisma Segitiga (Gabled Glass Case) */}
      <group position={[0, height + 0.04, 0]}>
        {/* Dinding Kaca Sisi Miring Kiri */}
        <mesh
          position={[-width / 4, 0.22, 0]}
          rotation={[0, 0, Math.PI / 5.2]}
          material={mats.glass}
          geometry={geoms.glassSlope}
        />
        {/* Dinding Kaca Sisi Miring Kanan */}
        <mesh
          position={[width / 4, 0.22, 0]}
          rotation={[0, 0, -Math.PI / 5.2]}
          material={mats.glass}
          geometry={geoms.glassSlope}
        />

        {/* Tulang Bubungan Kaca Atas Dark Warm Bronze */}
        <mesh position={[0, 0.44, 0]} material={mats.darkBronze} geometry={geoms.ridge} />

        {/* Kaca Tutup Ujung Depan & Belakang */}
        <mesh position={[0, 0.22, length / 2]} material={mats.glass} geometry={geoms.glassEnd} />
        <mesh position={[0, 0.22, -length / 2]} material={mats.glass} geometry={geoms.glassEnd} />
      </group>
    </group>
  )
}

/**
 * InteractiveAudiovisualKiosk: Kios Audiovisual Interaktif Pidato Presiden Soekarno
 * Menyajikan kutipan audio & naskah transkrip bersejarah 9 Januari 1960.
 */
function InteractiveAudiovisualKiosk({
  position,
  rotationY = 0,
  isSelected = false,
  isHovered = false,
  onClick,
  onHover,
}: {
  position: [number, number, number]
  rotationY?: number
  isSelected?: boolean
  isHovered?: boolean
  onClick?: (event: ThreeEvent<MouseEvent>) => void
  onHover?: (id: string | null) => void
}) {
  const mats = useMemo(() => {
    return {
      matteCharcoal: assetCache.getPBRMaterial('r2-hero-matte-charcoal', 'subroom-concrete-charcoal', {
        color: '#2b2927',
        repeat: [2, 2],
        roughness: 0.88,
        metalness: 0.04,
        normalScale: 0.28,
        envMapIntensity: 0.22,
      }),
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
      screenGlow: assetCache.getMaterial('kiosk-screen', () => new THREE.MeshStandardMaterial({
        color: '#1e1c19',
        emissive: '#26231e',
        emissiveIntensity: 0.65,
        roughness: 0.35,
      })),
      accentLight: assetCache.getMaterial('kiosk-accent', () => new THREE.MeshStandardMaterial({
        color: '#e5cf9e',
        emissive: '#d4b475',
        emissiveIntensity: 1.4,
      })),
    }
  }, [])

  const geoms = useMemo(() => {
    return {
      pedestal: assetCache.getGeometry('r2-kiosk-pedestal', () => new THREE.BoxGeometry(1.4, 1.0, 0.5)),
      ring: assetCache.getGeometry('r2-kiosk-ring', () => new THREE.BoxGeometry(1.44, 0.04, 0.54)),
      screenBody: assetCache.getGeometry('r2-kiosk-screen-body', () => new THREE.BoxGeometry(1.36, 0.8, 0.08)),
      screenBorder: assetCache.getGeometry('r2-kiosk-screen-border', () => new THREE.BoxGeometry(1.32, 0.76, 0.02)),
      screenPlane: assetCache.getGeometry('r2-kiosk-screen-plane', () => new THREE.PlaneGeometry(1.26, 0.7)),
      button: assetCache.getGeometry('r2-kiosk-button', () => new THREE.BoxGeometry(0.7, 0.1, 0.02)),
    }
  }, [])

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.(e)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover?.('kiosk-soekarno')
      }}
      onPointerOut={() => onHover?.(null)}
    >
      {/* 1. Struktur Penyangga Dark Warm Bronze */}
      <mesh position={[0, 0.5, 0]} material={mats.darkBronze} geometry={geoms.pedestal} />
      {/* Ring Detail Tepi Satin Champagne Bronze */}
      <mesh position={[0, 0.98, 0]} material={mats.champagneBronze} geometry={geoms.ring} />

      {/* 2. Layar Konsol Miring (Casing Matte Charcoal) */}
      <group position={[0, 1.1, 0.05]} rotation={[-0.45, 0, 0]}>
        <mesh material={mats.matteCharcoal} geometry={geoms.screenBody} />
        <mesh position={[0, 0, 0.045]} material={mats.champagneBronze} geometry={geoms.screenBorder} />
        <mesh position={[0, 0, 0.056]} material={mats.screenGlow} geometry={geoms.screenPlane} />

        {/* Tipografi Layar Audiovisual */}
        <Text position={[0, 0.24, 0.06]} fontSize={0.065} color="#c4ab82" anchorX="center" anchorY="middle">
          ARSIP AUDIOVISUAL PIDATO BUNG KARNO (1960)
        </Text>
        <Text position={[0, 0.12, 0.06]} fontSize={0.045} color={C.warmIvory} anchorX="center" anchorY="middle">
          "Penganugerahan Nama Universitas Diponegoro (9 Januari 1960)"
        </Text>
        <Text position={[0, -0.04, 0.06]} fontSize={0.042} color="#ffffff" maxWidth={1.15} textAlign="center" anchorX="center" anchorY="middle">
          "Jadikanlah Universitas Diponegoro ini benteng kecerdasan dan nyala api patriotisme bangsa!"
        </Text>

        {/* Tombol Interaktif Play Audio / Baca Transkrip */}
        <group position={[0, -0.22, 0.06]}>
          <mesh material={isSelected || isHovered ? mats.accentLight : mats.champagneBronze} geometry={geoms.button} />
          <Text position={[0, 0, 0.015]} fontSize={0.042} color="#1f1c18" anchorX="center" anchorY="middle">
            {isHovered ? 'KLIK UNTUK MEMBUKA ARSIP' : '▶ BUKA TRANSKRIP DOKUMEN'}
          </Text>
        </group>
      </group>
    </group>
  )
}

/**
 * MonumentalHeroWall: Komposisi Aksial Arsitektur Kontemporer Monumental (Phase 02.2)
 * - Permukaan utama Warm Ivory Sculpted Limestone & Soft Neutral Stone
 * - Aksen Dark Warm Bronze, Satin Champagne Bronze, dan relung Matte Charcoal
 * - Terintegrasi dengan DiponegoroStatue (hero foreground) & RoomIntroBoard (header niche)
 */
function MonumentalHeroWall({
  halfWidth,
  roomHeight,
  active,
  diponegoroExhibit,
  selectedHistoryId,
  hoveredId,
  isMobile,
  onSelectHistory,
  onHover,
}: {
  halfWidth: number
  roomHeight: number
  active: boolean
  diponegoroExhibit?: HistoryExhibit
  selectedHistoryId: string | null
  hoveredId: string | null
  isMobile?: boolean
  onSelectHistory: (exhibit: HistoryExhibit, event?: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
}) {
  const zBack = ROOM02_ENVELOPE.heroWallZ
  const spotRef = useRef<THREE.SpotLight>(null)
  const spotTargetRef = useRef<THREE.Object3D>(null)

  useEffect(() => {
    if (spotRef.current && spotTargetRef.current) {
      spotRef.current.target = spotTargetRef.current
    }
  }, [active, isMobile])

  const mats = useMemo(() => {
    return {
      mineralSage: assetCache.getPBRMaterial('r2-wall-mineral-sage', 'atrium-plaster', {
        color: '#AEBDB5',
        repeat: [3, 1.5],
        roughness: 0.88,
        metalness: 0.0,
        normalScale: 0.14,
        envMapIntensity: 0.25,
      }),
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
      mutedPetrol: assetCache.getMaterial('r2-wall-muted-petrol', () =>
        new THREE.MeshStandardMaterial({
          color: '#344D50',
          roughness: 0.86,
          metalness: 0.02,
        }),
      ),
      neutralStone: assetCache.getPBRMaterial('r2-hero-neutral-stone', 'atrium-travertine-secondary', {
        color: '#ded5c7',
        repeat: [3, 2],
        roughness: 0.85,
        metalness: 0.0,
        roughnessMap: false,
        normalScale: 0.3,
        envMapIntensity: 0.32,
      }),
      champagneBronze: assetCache.getPBRMaterial('r2-hero-champagne-bronze', 'subroom-brass-antique', {
        color: '#c4ab82',
        repeat: [1, 1],
        roughness: 0.38,
        metalness: 0.78,
        normalScale: 0.2,
        envMapIntensity: 0.48,
      }),
      warmCoveGlow: assetCache.getMaterial('r2-hero-glow-warm', () => new THREE.MeshStandardMaterial({
        color: '#fff2e0',
        emissive: '#ffdfba',
        emissiveIntensity: 1.1,
        roughness: 0.35,
      })),
    }
  }, [])

  const geoms = useMemo(() => {
    const fullW = halfWidth * 2
    return {
      backPlane: assetCache.getGeometry(`r2-hw-back-${fullW}-${roomHeight}`, () => new THREE.PlaneGeometry(fullW, roomHeight)),
      basePlinth: assetCache.getGeometry(`r2-hw-base-${fullW}`, () => new THREE.BoxGeometry(fullW, 0.38, 0.45)),
      baseTrim: assetCache.getGeometry(`r2-hw-base-trim-${fullW}`, () => new THREE.BoxGeometry(fullW, 0.04, 0.47)),
      statueApron: assetCache.getGeometry('r2-hw-statue-apron', () => new THREE.BoxGeometry(6.4, 0.06, 3.85)),
      statueApronInlay: assetCache.getGeometry('r2-hw-statue-apron-inlay', () => new THREE.BoxGeometry(6.48, 0.02, 3.91)),
      centralPier: assetCache.getGeometry('r2-hw-central-pier', () => new THREE.BoxGeometry(1.2, 6.42, 0.48)),
      centralHeader: assetCache.getGeometry('r2-hw-central-header', () => new THREE.BoxGeometry(8.8, 1.15, 0.52)),
      centralHeaderTrim: assetCache.getGeometry('r2-hw-central-header-trim', () => new THREE.BoxGeometry(8.84, 0.04, 0.54)),
      centralNiche: assetCache.getGeometry('r2-hw-central-niche', () => new THREE.BoxGeometry(6.4, 5.26, 0.08)),
      nicheRevealV: assetCache.getGeometry('r2-hw-niche-reveal-v', () => new THREE.BoxGeometry(0.08, 5.26, 0.14)),
      coveStripV: assetCache.getGeometry('r2-hw-cove-v', () => new THREE.BoxGeometry(0.03, 5.1, 0.03)),
      coveStripBase: assetCache.getGeometry('r2-hw-cove-base', () => new THREE.BoxGeometry(6.2, 0.025, 0.03)),
      sideBay: assetCache.getGeometry('r2-hw-side-bay', () => new THREE.BoxGeometry(5.6, 5.6, 0.12)),
      sideRevealV: assetCache.getGeometry('r2-hw-side-reveal-v', () => new THREE.BoxGeometry(0.06, 5.6, 0.16)),
      sideHeader: assetCache.getGeometry('r2-hw-side-header', () => new THREE.BoxGeometry(5.8, 0.24, 0.22)),
    }
  }, [halfWidth, roomHeight])

  const statuePos = ROOM02_FOOTPRINTS.existingExhibits.statueRelativeToHeroWall
  const boardPos = ROOM02_FOOTPRINTS.existingExhibits.introBoardRelativeToHeroWall

  return (
    <group position={[0, 0, zBack]}>
      {/* 1. Dinding Utama Cool Mineral Sage (#AEBDB5) */}
      <mesh position={[0, roomHeight / 2, 0]} material={mats.mineralSage} geometry={geoms.backPlane} receiveShadow />

      {/* 2. Monumental Base & Statue Apron (Soft Architectural Grey + Dark Warm Bronze) */}
      <mesh position={[0, 0.19, 0.225]} material={mats.softGrey} geometry={geoms.basePlinth} receiveShadow />
      <mesh position={[0, 0.39, 0.235]} material={mats.darkBronze} geometry={geoms.baseTrim} />
      <mesh position={[0, 0.03, 1.95]} material={mats.neutralStone} geometry={geoms.statueApron} receiveShadow />
      <mesh position={[0, 0.012, 1.95]} material={mats.champagneBronze} geometry={geoms.statueApronInlay} />

      {/* 3. Central Monumental Feature (Soft Architectural Grey Portal + Muted Petrol Niche #344D50) */}
      <mesh position={[-3.8, 3.59, 0.24]} material={mats.softGrey} geometry={geoms.centralPier} castShadow receiveShadow />
      <mesh position={[3.8, 3.59, 0.24]} material={mats.softGrey} geometry={geoms.centralPier} castShadow receiveShadow />
      <mesh position={[0, 6.225, 0.26]} material={mats.softGrey} geometry={geoms.centralHeader} castShadow receiveShadow />
      <mesh position={[0, 5.64, 0.27]} material={mats.darkBronze} geometry={geoms.centralHeaderTrim} />

      <mesh position={[0, 3.02, 0.05]} material={mats.mutedPetrol} geometry={geoms.centralNiche} receiveShadow />
      <mesh position={[-3.24, 3.02, 0.09]} material={mats.darkBronze} geometry={geoms.nicheRevealV} />
      <mesh position={[3.24, 3.02, 0.09]} material={mats.darkBronze} geometry={geoms.nicheRevealV} />

      {/* Pencahayaan Arsitektural Emissive Halus di Relung & Base */}
      <mesh position={[-3.16, 3.02, 0.07]} material={mats.warmCoveGlow} geometry={geoms.coveStripV} />
      <mesh position={[3.16, 3.02, 0.07]} material={mats.warmCoveGlow} geometry={geoms.coveStripV} />
      <mesh position={[0, 0.42, 0.09]} material={mats.warmCoveGlow} geometry={geoms.coveStripBase} />

      {/* 4. Architectural Side Composition (Soft Architectural Grey + Dark Warm Bronze) */}
      {[-1, 1].map((side) => (
        <group key={`hw-side-${side}`}>
          <mesh position={[side * 7.4, 3.2, 0.07]} material={mats.softGrey} geometry={geoms.sideBay} receiveShadow />
          <mesh position={[side * 4.55, 3.2, 0.09]} material={mats.darkBronze} geometry={geoms.sideRevealV} />
          <mesh position={[side * 10.25, 3.2, 0.09]} material={mats.darkBronze} geometry={geoms.sideRevealV} />
          <mesh position={[side * 7.4, 6.12, 0.12]} material={mats.softGrey} geometry={geoms.sideHeader} />
        </group>
      ))}

      {/* 5. Integrated RoomIntroBoard di Bagian Atas Relung Tengah */}
      <RoomIntroBoard
        roomId="penegerian-soekarno"
        position={boardPos}
        width={5.5}
        height={1.42}
        wallTheme="prussian-regal"
        isMobile={isMobile}
      />

      {/* 6. DiponegoroStatue sebagai Focal Point Utama */}
      <group position={[statuePos[0], 0.06, statuePos[2]]}>
        <DiponegoroStatue
          position={[0, 0, 0]}
          rotationY={0}
          scale={0.95}
          isSelected={selectedHistoryId === 'artwork-diponegoro-center'}
          isHovered={hoveredId === 'subroom-statue'}
          onSelectEvent={(e) => {
            if (diponegoroExhibit) onSelectHistory(diponegoroExhibit, e)
          }}
          onHover={onHover}
        />
      </group>

      {/* 7. Focused Museum SpotLight untuk DiponegoroStatue (Non-Mobile, Zero Extra Shadow Map) */}
      <object3D ref={spotTargetRef} position={[0, 1.8, statuePos[2]]} />
      {active && !isMobile && (
        <spotLight
          ref={spotRef}
          position={[0, 5.8, statuePos[2] + 4.15]}
          color="#fff1d8"
          intensity={12.0}
          angle={0.48}
          penumbra={0.85}
          distance={16}
          decay={1.5}
          castShadow={false}
        />
      )}
    </group>
  )
}

/**
 * SymmetricalMineralSageWalls:
 * Dinding kiri & kanan halus Cool Mineral Sage (#AEBDB5) dengan komposisi
 * Symmetrical Recessed Panels (Soft Architectural Grey #D0D2CD + Dark Warm Bronze #66503A)
 * serta Negative Space yang terjaga luas.
 */
function SymmetricalMineralSageWalls({
  halfWidth,
  roomLength,
  roomHeight,
}: {
  halfWidth: number
  roomLength: number
  roomHeight: number
}) {
  const mats = useMemo(() => {
    return {
      mineralSage: assetCache.getPBRMaterial('r2-wall-mineral-sage', 'atrium-plaster', {
        color: '#AEBDB5',
        repeat: [3, 1.5],
        roughness: 0.88,
        metalness: 0.0,
        normalScale: 0.14,
        envMapIntensity: 0.25,
      }),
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
      edgeGlowPrimary: assetCache.getMaterial('r2-wall-edge-primary', () =>
        new THREE.MeshStandardMaterial({
          color: '#fff2e0',
          emissive: '#ffdfba',
          emissiveIntensity: 0.95,
          roughness: 0.35,
        }),
      ),
      edgeGlowSupporting: assetCache.getMaterial('r2-wall-edge-supporting', () =>
        new THREE.MeshStandardMaterial({
          color: '#fff2e0',
          emissive: '#ffdfba',
          emissiveIntensity: 0.58,
          roughness: 0.35,
        }),
      ),
    }
  }, [])

  const geoms = useMemo(() => {
    return {
      wallPlane: assetCache.getGeometry(`r2-sage-wall-${roomLength}-${roomHeight}`, () =>
        new THREE.PlaneGeometry(roomLength, roomHeight),
      ),
      plinthBase: assetCache.getGeometry(`r2-sage-plinth-${roomLength}`, () =>
        new THREE.BoxGeometry(0.08, 0.34, roomLength),
      ),
      friezeTop: assetCache.getGeometry(`r2-sage-frieze-${roomLength}`, () =>
        new THREE.BoxGeometry(0.08, 0.32, roomLength),
      ),
      pilaster: assetCache.getGeometry('r2-sage-pilaster', () =>
        new THREE.BoxGeometry(0.11, 6.14, 0.24),
      ),
      primaryHeader: assetCache.getGeometry('r2-sage-header-p', () =>
        new THREE.BoxGeometry(0.11, 0.24, 3.60),
      ),
      supportingHeader: assetCache.getGeometry('r2-sage-header-s', () =>
        new THREE.BoxGeometry(0.11, 0.24, 2.80),
      ),
      primaryBronzeReveal: assetCache.getGeometry('r2-sage-reveal-p', () =>
        new THREE.BoxGeometry(0.04, 0.03, 3.16),
      ),
      supportingBronzeReveal: assetCache.getGeometry('r2-sage-reveal-s', () =>
        new THREE.BoxGeometry(0.04, 0.03, 2.36),
      ),
      primaryEdgeLight: assetCache.getGeometry('r2-sage-light-p', () =>
        new THREE.BoxGeometry(0.025, 0.02, 2.80),
      ),
      supportingEdgeLight: assetCache.getGeometry('r2-sage-light-s', () =>
        new THREE.BoxGeometry(0.025, 0.02, 2.00),
      ),
    }
  }, [roomLength, roomHeight])

  return (
    <group>
      {/* Dinding Utama Smooth Mineral Sage (#AEBDB5) */}
      <mesh
        position={[-halfWidth, roomHeight / 2, 0]}
        rotation={[0, Math.PI / 2, 0]}
        geometry={geoms.wallPlane}
        material={mats.mineralSage}
        receiveShadow
      />
      <mesh
        position={[halfWidth, roomHeight / 2, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        geometry={geoms.wallPlane}
        material={mats.mineralSage}
        receiveShadow
      />

      {/* Plinth Bawah & Frieze Atas Soft Architectural Grey (#D0D2CD) */}
      {[-1, 1].map((side) => (
        <group key={`sage-trim-${side}`}>
          <mesh
            position={[side * (halfWidth - 0.04), 0.17, 0]}
            geometry={geoms.plinthBase}
            material={mats.softGrey}
            receiveShadow
          />
          <mesh
            position={[side * (halfWidth - 0.04), roomHeight - 0.16, 0]}
            geometry={geoms.friezeTop}
            material={mats.softGrey}
            receiveShadow
          />
        </group>
      ))}

      {/* Enam Symmetrical Recessed Panel Bays (Primary Z=0.0, Supporting Z=±7.2) */}
      {ROOM02_FOOTPRINTS.localFlatBays.map((bay) => {
        const isPrimary = bay.tier === 'primary'
        const bayHalfW = isPrimary ? 1.69 : 1.29
        const xPilaster = bay.side * (halfWidth - 0.055)
        const xReveal = bay.side * (halfWidth - 0.095)
        return (
          <group key={`sage-bay-${bay.id}`}>
            <mesh position={[xPilaster, 3.41, bay.z - bayHalfW]} geometry={geoms.pilaster} material={mats.softGrey} castShadow receiveShadow />
            <mesh position={[xPilaster, 3.41, bay.z + bayHalfW]} geometry={geoms.pilaster} material={mats.softGrey} castShadow receiveShadow />
            <mesh
              position={[xPilaster, 6.36, bay.z]}
              geometry={isPrimary ? geoms.primaryHeader : geoms.supportingHeader}
              material={mats.softGrey}
            />
            <mesh
              position={[xReveal, 6.22, bay.z]}
              geometry={isPrimary ? geoms.primaryBronzeReveal : geoms.supportingBronzeReveal}
              material={mats.darkBronze}
            />
            <mesh
              position={[xReveal, 0.355, bay.z]}
              geometry={isPrimary ? geoms.primaryBronzeReveal : geoms.supportingBronzeReveal}
              material={mats.darkBronze}
            />
            <mesh
              position={[xReveal, 6.19, bay.z]}
              geometry={isPrimary ? geoms.primaryEdgeLight : geoms.supportingEdgeLight}
              material={isPrimary ? mats.edgeGlowPrimary : mats.edgeGlowSupporting}
            />
          </group>
        )
      })}
    </group>
  )
}

/**
 * GalleryRoom02: Transformasi Total Ruang 02
 * "Historical Milestone Gallery: Penegerian & Pidato Soekarno"
 * Desain ruang pameran monumental berarsitektur klasik modern:
 * - Dinding dominan Navy Prussian Blue (#1b2a3d) dengan arsitektur Ivory & Gold
 * - Koridor tengah dengan Meja Etalase Kaca Prisma (Gabled Vitrine Case)
 * - Relung Portal Monumental Penegerian Soekarno & Diponegoro di dinding belakang
 * - Dinding Kiri: Arsip PP No. 7 Tahun 1961 & Lembaran Negara
 * - Dinding Kanan: Dokumentasi Foto Kunjungan & Naskah Pidato Presiden Soekarno 1960
 * - Plafon kubah berusuk klasik dengan suspended track spotlights
 */
export function GalleryRoom02({
  histories,
  selectedHistoryId,
  hoveredId,
  isMobile = false,
  active = true,
  onSelectHistory,
  onHover,
  onExitRoom,
}: GalleryRoom02Props) {
  const roomW = ROOM02_ENVELOPE.width
  const roomL = ROOM02_ENVELOPE.length
  const roomH = ROOM02_ENVELOPE.height
  const halfW = ROOM02_ENVELOPE.halfWidth
  const zFront = ROOM02_ENVELOPE.zFront

  // Ambil data spesifik koleksi Ruang 02
  const dipoExhibit = useMemo(
    () => histories.find((h) => h.id === 'artwork-diponegoro-center'),
    [histories],
  )
  const soekarnoExhibit = useMemo(
    () => histories.find((h) => h.id === 'archives-soekarno-1960'),
    [histories],
  )

  const mats = useMemo(() => {
    return {
      // FIX-01: Warm Neutral Honed Stone floor & shared contemporary heritage palette
      honedStoneFloor: assetCache.getPBRMaterial('r2-floor-honed-stone', 'atrium-travertine-secondary', {
        color: '#e0d8cb',
        repeat: [7, 9],
        roughness: 0.84,
        metalness: 0.0,
        roughnessMap: false,
        normalScale: 0.22,
        envMapIntensity: 0.28,
        ao: true,
        aoMapIntensity: 0.22,
      }),
      mineralSageWall: assetCache.getPBRMaterial('r2-wall-mineral-sage', 'atrium-plaster', {
        color: '#AEBDB5',
        repeat: [3, 1.5],
        roughness: 0.88,
        metalness: 0.0,
        normalScale: 0.14,
        envMapIntensity: 0.25,
      }),
      softGreyWall: assetCache.getPBRMaterial('r2-wall-soft-grey', 'atrium-plaster', {
        color: '#D0D2CD',
        repeat: [2, 2],
        roughness: 0.84,
        metalness: 0.0,
        normalScale: 0.14,
        envMapIntensity: 0.28,
      }),
      wallDarkBronze: assetCache.getPBRMaterial('r2-wall-dark-bronze', 'atrium-bronze-dark', {
        color: '#66503A',
        repeat: [1, 1],
        roughness: 0.44,
        metalness: 0.72,
        normalScale: 0.18,
        envMapIntensity: 0.36,
      }),
      neutralStone: assetCache.getPBRMaterial('r2-hero-neutral-stone', 'atrium-travertine-secondary', {
        color: '#ded5c7',
        repeat: [3, 2],
        roughness: 0.85,
        metalness: 0.0,
        roughnessMap: false,
        normalScale: 0.3,
        envMapIntensity: 0.32,
      }),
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
    }
  }, [])

  const ceilGeoms = useMemo(() => {
    const dimKey = `${roomW}x${roomL}x${roomH}`
    const halfOpen = ARCHWAY_DIMENSIONS.clearWidth / 2
    const frontSideW = halfW - halfOpen
    return {
      borderTravertine: assetCache.getGeometry(`r2-border-trav-${dimKey}`, () => new THREE.BoxGeometry(0.35, 0.02, roomL)),
      wainscotFrontSide: assetCache.getGeometry(`r2-wainscot-fside-${dimKey}`, () => new THREE.BoxGeometry(frontSideW, 1.2, 0.06)),
      goldTrimFrontSide: assetCache.getGeometry(`r2-gold-trim-fside-${dimKey}`, () => new THREE.BoxGeometry(frontSideW, 0.04, 0.03)),
      frontWallCutout: assetCache.getGeometry(`r2-front-wall-cutout-${dimKey}`, () => {
        const springY = ARCHWAY_DIMENSIONS.springingY
        const archR = ARCHWAY_DIMENSIONS.archRadius
        const shape = new THREE.Shape()
        shape.moveTo(-halfW, 0)
        shape.lineTo(halfW, 0)
        shape.lineTo(halfW, roomH)
        shape.lineTo(-halfW, roomH)
        shape.closePath()
        const hole = new THREE.Path()
        hole.moveTo(-halfOpen, 0)
        hole.lineTo(halfOpen, 0)
        hole.lineTo(halfOpen, springY)
        hole.absarc(0, springY, archR, 0, Math.PI, false)
        hole.closePath()
        shape.holes.push(hole)
        const geom = new THREE.ShapeGeometry(shape, 24)
        const uv = geom.attributes.uv
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, (uv.getX(i) + halfW) / roomW, (uv.getY(i) / roomH))
        }
        uv.needsUpdate = true
        return geom
      }),
      inlayFrontStone: assetCache.getGeometry(`r2-inlay-front-stone-${dimKey}`, () => new THREE.PlaneGeometry(3.0, 10.95)),
      inlayFrontBronze: assetCache.getGeometry(`r2-inlay-front-bronze-${dimKey}`, () => new THREE.PlaneGeometry(0.06, 10.95)),
      inlayFrontChampagne: assetCache.getGeometry(`r2-inlay-front-champagne-${dimKey}`, () => new THREE.PlaneGeometry(0.018, 10.95)),
      inlayRearStone: assetCache.getGeometry(`r2-inlay-rear-stone-${dimKey}`, () => new THREE.PlaneGeometry(3.0, 7.33)),
      inlayRearBronze: assetCache.getGeometry(`r2-inlay-rear-bronze-${dimKey}`, () => new THREE.PlaneGeometry(0.06, 7.33)),
      inlayRearChampagne: assetCache.getGeometry(`r2-inlay-rear-champagne-${dimKey}`, () => new THREE.PlaneGeometry(0.018, 7.33)),
      benchBase: assetCache.getGeometry('r2-bench-base', () => new THREE.BoxGeometry(0.75, 0.34, 2.4)),
      benchSeat: assetCache.getGeometry('r2-bench-seat', () => new THREE.BoxGeometry(0.95, 0.14, 2.7)),
    }
  }, [roomL, roomW, roomH, halfW])

  const frameSpecs = useMemo<ArchitecturalFrameSpec[]>(() => {
    const copyByBayId: Record<
      string,
      { exhibitKey: 'diponegoro' | 'soekarno'; kicker: string; title: string; body: string }
    > = {
      'bay-left-1': {
        exhibitKey: 'diponegoro',
        kicker: 'Nilai Dasar • Sisi Kiri',
        title: 'Kejujuran & Keberanian',
        body: 'Keteladanan Pangeran Diponegoro dalam menjunjung integritas, kebenaran, dan keberanian membela rakyat.',
      },
      'bay-left-2': {
        exhibitKey: 'soekarno',
        kicker: 'Arsip Utama • 9 Januari 1960',
        title: 'Amanat Presiden Soekarno: Penganugerahan Nama Undip',
        body: 'Kepala Negara menganugerahkan nama Universitas Diponegoro di Semarang sebagai benteng kecerdasan dan patriotisme.',
      },
      'bay-left-3': {
        exhibitKey: 'soekarno',
        kicker: 'Landasan Hukum • 1960–1961',
        title: 'Pengukuhan Status Negeri',
        body: 'Ditetapkan melalui SK Mendikbud No. 101247/UU tanggal 3 Desember 1960 dan dikukuhkan lewat PP No. 7 Tahun 1961.',
      },
      'bay-right-1': {
        exhibitKey: 'diponegoro',
        kicker: 'Teladan Kepahlawanan • 1825–1830',
        title: 'Api Perjuangan Pangeran Diponegoro',
        body: 'Kepemimpinan yang pantang menyerah dan berakar kuat pada nilai spiritual serta kepedulian sosial bangsa.',
      },
      'bay-right-2': {
        exhibitKey: 'soekarno',
        kicker: 'Deklarasi Utama • 1960',
        title: 'Benteng Kecerdasan & Patriotisme Bangsa',
        body: '"Jadikanlah Universitas Diponegoro ini benteng kecerdasan dan nyala api patriotisme bangsa!" — Ir. Soekarno.',
      },
      'bay-right-3': {
        exhibitKey: 'diponegoro',
        kicker: 'Kompas Moral • Sivitas',
        title: 'Keadilan & Pengabdian',
        body: 'Nilai luhur kepahlawanan Diponegoro yang menjadi pedoman pengabdian seluruh sivitas akademika Universitas Diponegoro.',
      },
    }

    return ROOM02_FOOTPRINTS.localFlatBays.map((bay) => ({
      id: bay.id,
      side: bay.side,
      z: bay.z,
      x: bay.x,
      tier: bay.tier,
      ...copyByBayId[bay.id],
    }))
  }, [])

  return (
    <group>
      {/* 1. Lantai Warm Neutral Honed Stone + Architectural Bronze-Stone Axial Inlay */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} material={mats.honedStoneFloor} receiveShadow>
        <planeGeometry args={[roomW, roomL]} />
      </mesh>

      {/* Segmen Inlay Depan (Entrance -> Central Circular Exhibition, Z: +2.65..+13.60) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 8.125]} material={mats.neutralStone} geometry={ceilGeoms.inlayFrontStone} receiveShadow />
      {[-1.53, 1.53].map((bx) => (
        <mesh key={`r2-inlay-fb-${bx}`} rotation={[-Math.PI / 2, 0, 0]} position={[bx, 0.004, 8.125]} material={mats.darkBronze} geometry={ceilGeoms.inlayFrontBronze} />
      ))}
      {[-1.47, 1.47].map((bx) => (
        <mesh key={`r2-inlay-fc-${bx}`} rotation={[-Math.PI / 2, 0, 0]} position={[bx, 0.005, 8.125]} material={mats.champagneBronze} geometry={ceilGeoms.inlayFrontChampagne} />
      ))}

      {/* Segmen Inlay Belakang (Central Circular Exhibition -> Statue Apron, Z: -9.98..-2.65) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, -6.315]} material={mats.neutralStone} geometry={ceilGeoms.inlayRearStone} receiveShadow />
      {[-1.53, 1.53].map((bx) => (
        <mesh key={`r2-inlay-rb-${bx}`} rotation={[-Math.PI / 2, 0, 0]} position={[bx, 0.004, -6.315]} material={mats.darkBronze} geometry={ceilGeoms.inlayRearBronze} />
      ))}
      {[-1.47, 1.47].map((bx) => (
        <mesh key={`r2-inlay-rc-${bx}`} rotation={[-Math.PI / 2, 0, 0]} position={[bx, 0.005, -6.315]} material={mats.champagneBronze} geometry={ceilGeoms.inlayRearChampagne} />
      ))}

      {/* Lis Tepi Warm Neutral Stone Pembatas Lantai */}
      <mesh position={[-halfW + 0.18, 0.01, 0]} material={mats.neutralStone} geometry={ceilGeoms.borderTravertine} receiveShadow />
      <mesh position={[halfW - 0.18, 0.01, 0]} material={mats.neutralStone} geometry={ceilGeoms.borderTravertine} receiveShadow />

      {/* 2. Dinding Kiri & Kanan Cool Mineral Sage (#AEBDB5) + Symmetrical Recessed Panels */}
      <SymmetricalMineralSageWalls halfWidth={halfW} roomLength={roomL} roomHeight={roomH} />

      {/* 2B. Enam Architectural Frames pada Local Flat Bays (Phase 02.4) */}
      {frameSpecs.map((spec) => {
        const targetExhibit = spec.exhibitKey === 'diponegoro' ? dipoExhibit : soekarnoExhibit
        return (
          <ArchitecturalDisplayFrame
            key={spec.id}
            spec={spec}
            centerY={1.85}
            isHovered={hoveredId === spec.id}
            isSelected={Boolean(targetExhibit && selectedHistoryId === targetExhibit.id)}
            onSelect={(e) => {
              if (targetExhibit) onSelectHistory(targetExhibit, e)
            }}
            onHover={onHover}
          />
        )
      })}

      {/* Dinding Depan (Cool Mineral Sage #AEBDB5 + Soft Architectural Grey #D0D2CD + Dark Warm Bronze #66503A) */}
      <mesh position={[0, 0, zFront]} rotation={[0, Math.PI, 0]} material={mats.mineralSageWall} geometry={ceilGeoms.frontWallCutout} receiveShadow />
      <ClassicalArchwaySurround position={[0, 0, zFront - 0.02]} rotationY={Math.PI} />
      {[-1, 1].map((side) => {
        const halfOpen = ARCHWAY_DIMENSIONS.clearWidth / 2
        const sideW = halfW - halfOpen
        const sideX = side * (halfOpen + sideW / 2)
        return (
          <group key={`r2-front-trim-${side}`}>
            <mesh position={[sideX, 0.6, zFront - 0.03]} rotation={[0, Math.PI, 0]} material={mats.softGreyWall} geometry={ceilGeoms.wainscotFrontSide} receiveShadow />
            <mesh position={[sideX, 1.22, zFront - 0.06]} rotation={[0, Math.PI, 0]} material={mats.wallDarkBronze} geometry={ceilGeoms.goldTrimFrontSide} />
            <ClassicalWallPanelMolding
              position={[side * 5.2, 2.95, zFront - 0.02]}
              rotationY={Math.PI}
              width={2.4}
              height={2.4}
            />
          </group>
        )
      })}

      {/* 3. Sculpted Contemporary Circular Oculus Ceiling (Phase 02.5) */}
      <CircularOculusCeiling roomWidth={roomW} roomLength={roomL} roomHeight={roomH} />
      <ClassicalPerimeterCornice roomWidth={roomW} roomLength={roomL} yTop={roomH - 0.02} />

      {/* 3C. Enam Suspended Radial Panels (Phase 02.7) */}
      <SuspendedRadialPanels />

      {/* 3B. Central Circular Exhibition Island (Phase 02.6) */}
      <CentralCircularExhibition />

      {/* 4B. Diorama Sayap Koridor (Etalase Kaca Prisma, Kios Pidato Soekarno, & Bangku Rendah) */}
      <GabledArchivalVitrine
        position={[-6.2, 0, -2.0]}
        length={5.6}
        focusSide="left"
        onSelect={(e) => {
          if (soekarnoExhibit) onSelectHistory(soekarnoExhibit, e)
        }}
        onHover={onHover}
      />
      <GabledArchivalVitrine
        position={[6.2, 0, -2.0]}
        length={5.6}
        focusSide="right"
        onSelect={(e) => {
          if (soekarnoExhibit) onSelectHistory(soekarnoExhibit, e)
        }}
        onHover={onHover}
      />
      <InteractiveAudiovisualKiosk
        position={[6.2, 0, 6.6]}
        rotationY={-Math.PI / 5}
        isSelected={selectedHistoryId === 'archives-soekarno-1960'}
        isHovered={hoveredId === 'kiosk-soekarno'}
        onClick={(e) => {
          if (soekarnoExhibit) onSelectHistory(soekarnoExhibit, e)
        }}
        onHover={onHover}
      />
      {[
        [-6.2, 6.6],
        [-6.2, -8.6],
      ].map(([bx, bz], i) => (
        <group key={`r2-bench-${i}`} position={[bx, 0, bz]}>
          <mesh position={[0, 0.17, 0]} material={mats.darkBronze} geometry={ceilGeoms.benchBase} />
          <mesh position={[0, 0.41, 0]} material={mats.neutralStone} geometry={ceilGeoms.benchSeat} receiveShadow />
        </group>
      ))}

      {/* 5. DINDING BELAKANG MONUMENTAL: Monumental Axial Heritage Wall */}
      <MonumentalHeroWall
        halfWidth={halfW}
        roomHeight={roomH}
        active={active}
        diponegoroExhibit={dipoExhibit}
        selectedHistoryId={selectedHistoryId}
        hoveredId={hoveredId}
        isMobile={isMobile}
        onSelectHistory={onSelectHistory}
        onHover={onHover}
      />

      {/* 7. Pintu Keluar Menuju Base Zone (disembunyikan saat preview Atrium agar daun pintu tidak menghalangi kaca) */}
      {active && (
        <PortalDoor
          id="exit-to-base-zone-02"
          doorNumber="KELUAR"
          title="Kembali ke Aula Utama"
          position={[0, 0, zFront - 0.04]}
          rotationY={Math.PI}
          isHovered={hoveredId === 'exit-to-base-zone-02'}
          onSelect={onExitRoom}
          onHover={onHover}
          variant="exit"
        />
      )}

      {/* 8. Pencahayaan Arsitektural Berlapis Ruangan Museum (FIX-03: Calibrated for Limestone & Bronze) */}
      <SubRoomLighting
        variant="contemporary-heritage"
        ceilingY={6.2}
        roomWidth={roomW}
        roomLength={roomL}
        isMobile={isMobile}
        isPreviewMode={!active}
      />
    </group>
  )
}
