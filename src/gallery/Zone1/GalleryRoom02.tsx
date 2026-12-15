import { useMemo } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import type { HistoryExhibit } from './data/exhibits'
import { PortalDoor } from './PortalDoor'
import { DiponegoroStatue } from './DiponegoroStatue'
import { RoomIntroBoard } from './RoomIntroBoard'
import { SubRoomLighting } from './SubRoomLighting'
import { HeritageWallSconce, ParallelDecorativeLights } from './ParallelDecorativeLights'
import { ARCHWAY_DIMENSIONS } from './atrium/archwayLayout'
import { assetCache } from './cache'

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
  onSelect,
  onHover,
}: {
  position: [number, number, number]
  length?: number
  width?: number
  height?: number
  onSelect?: () => void
  onHover?: (id: string | null) => void
}) {
  const mats = useMemo(() => {
    return {
      walnut: assetCache.getPBRMaterial('shared-wood-dark', 'wood-dark', { color: C.walnut, repeat: [2, 1], roughness: 0.5 }),
      navyBase: assetCache.getMaterial('r2-vit-navy', () => new THREE.MeshStandardMaterial({ color: C.navy, roughness: 0.8 })),
      goldTrim: assetCache.getMaterial('r2-vit-gold', () => new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.35, metalness: 0.85 })),
      glass: assetCache.getMaterial('r2-vit-glass', () => new THREE.MeshStandardMaterial({
        color: C.glass,
        transparent: true,
        opacity: 0.28,
        roughness: 0.05,
        metalness: 0.1,
      })),
      internalBed: assetCache.getMaterial('r2-vit-bed', () => new THREE.MeshStandardMaterial({
        color: '#f8f4e6',
        emissive: '#fffae8',
        emissiveIntensity: 0.8,
        roughness: 0.9,
      })),
      documentParchment: assetCache.getMaterial('r2-vit-doc', () => new THREE.MeshStandardMaterial({
        color: '#ede3cf',
        roughness: 0.85,
      })),
      darkBronzeFrame: assetCache.getMaterial('r2-vit-bronze', () => new THREE.MeshStandardMaterial({
        color: '#221e1a',
        roughness: 0.4,
        metalness: 0.7,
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
      onClick={(e) => {
        e.stopPropagation()
        onSelect?.()
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover?.('gabled-vitrine')
      }}
      onPointerOut={() => onHover?.(null)}
    >
      {/* 1. Base Plinth Walnut */}
      <mesh position={[0, 0.08, 0]} material={mats.walnut} geometry={geoms.plinth} />

      {/* 2. Badan Kabinet Utama Navy */}
      <mesh position={[0, height / 2 + 0.08, 0]} material={mats.navyBase} geometry={geoms.cabinet} />

      {/* 3. Lis Profil Emas Antik */}
      <mesh position={[0, height + 0.01, 0]} material={mats.goldTrim} geometry={geoms.goldTrim} />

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

        {/* Tulang Bubungan Kaca Atas Perunggu */}
        <mesh position={[0, 0.44, 0]} material={mats.darkBronzeFrame} geometry={geoms.ridge} />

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
  onClick?: () => void
  onHover?: (id: string | null) => void
}) {
  const mats = useMemo(() => {
    return {
      walnut: assetCache.getMaterial('kiosk-walnut', () => new THREE.MeshStandardMaterial({ color: C.walnut, roughness: 0.65 })),
      goldTrim: assetCache.getMaterial('kiosk-gold', () => new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.3, metalness: 0.85 })),
      screenGlow: assetCache.getMaterial('kiosk-screen', () => new THREE.MeshStandardMaterial({
        color: '#16283d',
        emissive: '#1a3350',
        emissiveIntensity: 0.8,
        roughness: 0.2,
      })),
      accentLight: assetCache.getMaterial('kiosk-accent', () => new THREE.MeshStandardMaterial({
        color: '#ffd56b',
        emissive: '#ffbe3b',
        emissiveIntensity: 2.2,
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
        onClick?.()
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover?.('kiosk-soekarno')
      }}
      onPointerOut={() => onHover?.(null)}
    >
      {/* 1. Kaki Pedestal Kayu Walnut */}
      <mesh position={[0, 0.5, 0]} material={mats.walnut} geometry={geoms.pedestal} />
      {/* Ring Emas */}
      <mesh position={[0, 0.98, 0]} material={mats.goldTrim} geometry={geoms.ring} />

      {/* 2. Layar Konsol Miring */}
      <group position={[0, 1.1, 0.05]} rotation={[-0.45, 0, 0]}>
        <mesh material={mats.walnut} geometry={geoms.screenBody} />
        <mesh position={[0, 0, 0.045]} material={mats.goldTrim} geometry={geoms.screenBorder} />
        <mesh position={[0, 0, 0.056]} material={mats.screenGlow} geometry={geoms.screenPlane} />

        {/* Tipografi Layar Audiovisual */}
        <Text position={[0, 0.24, 0.06]} fontSize={0.065} color={C.gold} anchorX="center" anchorY="middle">
          ARSIP AUDIOVISUAL PIDATO BUNG KARNO (1960)
        </Text>
        <Text position={[0, 0.12, 0.06]} fontSize={0.045} color={C.ivory} anchorX="center" anchorY="middle">
          "Penganugerahan Nama Universitas Diponegoro (9 Januari 1960)"
        </Text>
        <Text position={[0, -0.04, 0.06]} fontSize={0.042} color="#ffffff" maxWidth={1.15} textAlign="center" anchorX="center" anchorY="middle">
          "Jadikanlah Universitas Diponegoro ini benteng kecerdasan dan nyala api patriotisme bangsa!"
        </Text>

        {/* Tombol Interaktif Play Audio / Baca Transkrip */}
        <group position={[0, -0.22, 0.06]}>
          <mesh material={isSelected || isHovered ? mats.accentLight : mats.goldTrim} geometry={geoms.button} />
          <Text position={[0, 0, 0.015]} fontSize={0.042} color={C.deepNavy} anchorX="center" anchorY="middle">
            {isHovered ? 'KLIK UNTUK MEMBUKA ARSIP' : '▶ BUKA TRANSKRIP DOKUMEN'}
          </Text>
        </group>
      </group>
    </group>
  )
}

/**
 * MonumentalRecessedPortal: Fitur Arsitektur Monumental di Ujung Ruang 02
 * Membingkai patung Diponegoro / lukisan induk monumental penegerian:
 * - Dinding navy megah berpigmen Prussian Blue
 * - Kusen bertingkat lengkung klasik Warm Ivory & Antique Gold
 * - Patung Pangeran Diponegoro di atas pedestal marmer
 * - Plakat perunggu keemasan berisi amanat Presiden Soekarno 9 Januari 1960
 */
function MonumentalRecessedPortal({
  length,
  halfWidth,
  diponegoroExhibit,
  selectedHistoryId,
  hoveredId,
  isMobile,
  onSelectHistory,
  onHover,
}: {
  length: number
  halfWidth: number
  diponegoroExhibit?: HistoryExhibit
  selectedHistoryId: string | null
  hoveredId: string | null
  isMobile?: boolean
  onSelectHistory: (exhibit: HistoryExhibit, event?: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
}) {
  const zBack = -length / 2 + 0.15

  const mats = useMemo(() => {
    return {
      navyWall: assetCache.getPBRMaterial('mon-navy-wall-velvet', 'fabric-velvet', {
        color: C.deepNavy,
        repeat: [4, 2],
        roughness: 0.85,
        metalness: 0.04,
        normalScale: 0.45,
      }),
      ivoryArch: assetCache.getMaterial('mon-ivory-arch', () => new THREE.MeshStandardMaterial({ color: C.warmIvory, roughness: 0.65 })),
      walnutArch: assetCache.getMaterial('mon-walnut-arch', () => new THREE.MeshStandardMaterial({ color: C.walnut, roughness: 0.7 })),
      goldTrim: assetCache.getMaterial('mon-gold-trim', () => new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.3, metalness: 0.85 })),
      marblePedestal: assetCache.getMaterial('mon-marble', () => new THREE.MeshStandardMaterial({ color: '#eee7d8', roughness: 0.3, metalness: 0.1 })),
      plaqueBrass: assetCache.getMaterial('mon-brass', () => new THREE.MeshStandardMaterial({ color: '#cf9e38', roughness: 0.35, metalness: 0.85 })),
    }
  }, [])

  const geoms = useMemo(() => {
    return {
      wallPlane: assetCache.getGeometry(`r2-mon-wall-${halfWidth}-6.8`, () => new THREE.PlaneGeometry(halfWidth * 2, 6.8)),
      pillar: assetCache.getGeometry('r2-mon-pillar', () => new THREE.BoxGeometry(0.7, 5.6, 0.35)),
      architrave: assetCache.getGeometry('r2-mon-architrave', () => new THREE.BoxGeometry(7.9, 0.65, 0.4)),
      trimLower: assetCache.getGeometry('r2-mon-trim-lower', () => new THREE.BoxGeometry(7.8, 0.06, 0.05)),
      trimUpper: assetCache.getGeometry('r2-mon-trim-upper', () => new THREE.BoxGeometry(8.0, 0.08, 0.05)),
      walnutSide: assetCache.getGeometry('r2-mon-walnut-side', () => new THREE.BoxGeometry(0.25, 4.8, 0.2)),
      walnutTop: assetCache.getGeometry('r2-mon-walnut-top', () => new THREE.BoxGeometry(6.35, 0.25, 0.2)),
      niche: assetCache.getGeometry('r2-mon-niche', () => new THREE.BoxGeometry(6.0, 4.6, 0.08)),
      pedestalBase: assetCache.getGeometry('r2-mon-pedestal-base', () => new THREE.BoxGeometry(1.8, 0.9, 1.4)),
      pedestalTrim: assetCache.getGeometry('r2-mon-pedestal-trim', () => new THREE.BoxGeometry(1.86, 0.04, 1.46)),
      plaque: assetCache.getGeometry('r2-mon-plaque', () => new THREE.BoxGeometry(1.4, 0.55, 0.02)),
    }
  }, [halfWidth])

  return (
    <group position={[0, 0, zBack]}>
      {/* 1. Dinding Belakang Navy Monumental */}
      <mesh position={[0, 3.4, 0]} material={mats.navyWall} geometry={geoms.wallPlane} />

      {/* 2. Portal Lengkung Klasik Berlapis (Layered Monumental Portal) */}
      <group position={[0, 0, 0.05]}>
        {/* Pilar Luar Kiri & Kanan Ivory */}
        <mesh position={[-3.6, 2.9, 0]} material={mats.ivoryArch} geometry={geoms.pillar} />
        <mesh position={[3.6, 2.9, 0]} material={mats.ivoryArch} geometry={geoms.pillar} />

        {/* Balok Architrave Atas Ivory */}
        <mesh position={[0, 5.2, 0]} material={mats.ivoryArch} geometry={geoms.architrave} />

        {/* Bingkai Dalam Kayu Walnut & Lis Emas */}
        <mesh position={[-3.05, 2.7, 0.08]} material={mats.walnutArch} geometry={geoms.walnutSide} />
        <mesh position={[3.05, 2.7, 0.08]} material={mats.walnutArch} geometry={geoms.walnutSide} />
        <mesh position={[0, 4.6, 0.08]} material={mats.walnutArch} geometry={geoms.walnutTop} />

        {/* Niche Relung Dinding Tersembunyi (Recessed Niche) */}
        <mesh position={[0, 2.7, 0.02]} material={mats.navyWall} geometry={geoms.niche} />
      </group>

      {/* 3. Papan Persegi Panjang Menempel Dinding Belakang Portal */}
      <RoomIntroBoard
        roomId="penegerian-soekarno"
        position={[0, 3.55, 0.16]}
        width={5.5}
        height={1.42}
        wallTheme="prussian-regal"
        isMobile={isMobile}
      />

      {/* 4. Patung Pangeran Diponegoro langsung di atas lantai tanpa blok tambahan */}
      <group position={[0, 0, 1.2]}>
        {/* Patung Monumental Diponegoro */}
        <DiponegoroStatue
          position={[0, 0, 0]}
          rotationY={0}
          scale={0.95}
          isSelected={selectedHistoryId === 'artwork-diponegoro-center'}
          isHovered={hoveredId === 'subroom-statue'}
          onSelect={() => {
            if (diponegoroExhibit) onSelectHistory(diponegoroExhibit)
          }}
          onHover={onHover}
        />
      </group>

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
  const roomW = 22.0
  const roomL = 28.0
  const roomH = 6.8
  const halfW = roomW / 2
  const zFront = roomL / 2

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
      navyWall: assetCache.getPBRMaterial('r2-navy-wall-velvet-22x28', 'fabric-velvet', {
        color: C.navy,
        repeat: [12, 4],
        roughness: 0.88,
        metalness: 0.04,
        normalScale: 0.45,
      }),
      ivoryTrim: assetCache.getPBRMaterial('shared-plaster-ivory', 'plaster-white', { color: C.ivory, roughness: 0.7 }),
      goldTrim: assetCache.getMaterial('r2-gold-trim', () => new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.35, metalness: 0.85 })),
      walnutWainscot: assetCache.getPBRMaterial('shared-wood-dark-28', 'wood-dark', { color: C.walnut, repeat: [7, 1], roughness: 0.5 }),
      parquetFloor: assetCache.getPBRMaterial('shared-marble-dark-22x28', 'marble-light', {
        color: '#505866',
        repeat: [12, 15],
        roughness: 0.52,
        metalness: 0.04,
        normalScale: 0.25,
        envMapIntensity: 0.5,
      }),
      carpetCrimson: assetCache.getMaterial('r2-carpet-crimson', () => new THREE.MeshStandardMaterial({ color: '#5b1e28', roughness: 0.92 })),
      benchVelvet: assetCache.getPBRMaterial('r2-bench-velvet', 'fabric-velvet', { color: '#1b2f4a', repeat: [3, 2], roughness: 0.84 }),
      boiserieBg: assetCache.getMaterial('r2-boiserie-bg', () => new THREE.MeshStandardMaterial({ color: '#182b45', roughness: 0.78 })),
      ceilingRib: assetCache.getMaterial('r2-ceiling-rib', () => new THREE.MeshStandardMaterial({ color: C.warmIvory, roughness: 0.85 })),
      coveGold: assetCache.getMaterial('r2-cove-gold', () => new THREE.MeshStandardMaterial({ color: '#fff8ea', emissive: '#ffdf9e', emissiveIntensity: 2.1 })),
      canisterDark: assetCache.getMaterial('r2-canister-dark', () => new THREE.MeshStandardMaterial({ color: '#1a1917', roughness: 0.4, metalness: 0.7 })),
      lensGlow: assetCache.getMaterial('r2-lens-glow', () => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 5.0 })),
    }
  }, [])

  const ceilGeoms = useMemo(() => {
    const dimKey = `${roomW}x${roomL}x${roomH}`
    const halfOpen = ARCHWAY_DIMENSIONS.clearWidth / 2
    const frontSideW = halfW - halfOpen
    return {
      borderTravertine: assetCache.getGeometry(`r2-border-trav-${dimKey}`, () => new THREE.BoxGeometry(0.35, 0.02, roomL)),
      wainscotL: assetCache.getGeometry(`r2-wainscot-l-${dimKey}`, () => new THREE.BoxGeometry(roomL, 1.2, 0.06)),
      goldTrimL: assetCache.getGeometry(`r2-gold-trim-l-${dimKey}`, () => new THREE.BoxGeometry(roomL, 0.04, 0.03)),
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
          uv.setXY(i, (uv.getX(i) + halfW) / roomW, uv.getY(i) / roomH)
        }
        uv.needsUpdate = true
        return geom
      }),
      cornice: assetCache.getGeometry(`r2-cornice-${dimKey}`, () => new THREE.BoxGeometry(0.75, 0.4, roomL)),
      coveStrip: assetCache.getGeometry(`r2-cove-strip-${dimKey}`, () => new THREE.BoxGeometry(0.05, 0.04, roomL - 1.4)),
      rib: assetCache.getGeometry(`r2-rib-${dimKey}`, () => new THREE.BoxGeometry(roomW - 1.5, 0.3, 0.38)),
      ribTrim: assetCache.getGeometry(`r2-rib-trim-${dimKey}`, () => new THREE.BoxGeometry(roomW - 1.5, 0.02, 0.42)),
      trackRod: assetCache.getGeometry(`r2-track-rod-${dimKey}`, () => new THREE.BoxGeometry(0.06, 0.06, roomL - 6)),
      canister: assetCache.getGeometry('r2-canister-cyl', () => new THREE.CylinderGeometry(0.06, 0.07, 0.16, 16)),
      canisterLens: assetCache.getGeometry('r2-canister-lens', () => new THREE.CircleGeometry(0.055, 16)),
      pilaster: assetCache.getGeometry(`r2-pilaster-${dimKey}`, () => new THREE.BoxGeometry(0.32, roomH - 1.4, 0.16)),
      pilasterTrim: assetCache.getGeometry('r2-pilaster-trim', () => new THREE.BoxGeometry(0.36, 0.08, 0.18)),
      boiserieFrame: assetCache.getGeometry('r2-boiserie-frame', () => new THREE.BoxGeometry(3.4, 2.35, 0.05)),
      boiserieInner: assetCache.getGeometry('r2-boiserie-inner', () => new THREE.BoxGeometry(3.18, 2.12, 0.03)),
      carpetPlane: assetCache.getGeometry(`r2-carpet-${dimKey}`, () => new THREE.PlaneGeometry(3.4, 22.5)),
      carpetBorder: assetCache.getGeometry(`r2-carpet-border-${dimKey}`, () => new THREE.PlaneGeometry(0.08, 22.5)),
      benchBase: assetCache.getGeometry('r2-bench-base', () => new THREE.BoxGeometry(0.75, 0.34, 2.4)),
      benchSeat: assetCache.getGeometry('r2-bench-seat', () => new THREE.BoxGeometry(0.95, 0.14, 2.7)),
    }
  }, [roomL, roomW, roomH, halfW])

  const sideValuePanels = [
    {
      side: -1,
      z: -4.8,
      title: 'KEJUJURAN & KEBERANIAN',
      body: 'Keteladanan Pangeran Diponegoro dalam menjunjung integritas, kebenaran, dan keberanian membela rakyat.',
    },
    {
      side: -1,
      z: 4.8,
      title: 'KEADILAN & PENGABDIAN',
      body: 'Nilai luhur kepahlawanan yang menjadi kompas moral sivitas akademika Universitas Diponegoro.',
    },
    {
      side: 1,
      z: -4.8,
      title: 'AMANAT 9 JANUARI 1960',
      body: 'Presiden Ir. Soekarno menganugerahkan nama Universitas Diponegoro di Semarang sebagai benteng patriotisme.',
    },
    {
      side: 1,
      z: 4.8,
      title: 'PENEGERIAN 1960–1961',
      body: 'Dikukuhkan melalui SK Mendikbud No. 101247/UU (1960) dan PP No. 7 Tahun 1961.',
    },
  ]

  return (
    <group>
      {/* 1. Lantai Kayu Parket Gelap Mewah + Karpet Kehormatan Lurus ke Patung Diponegoro */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} material={mats.parquetFloor}>
        <planeGeometry args={[roomW, roomL]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0.5]} material={mats.carpetCrimson} geometry={ceilGeoms.carpetPlane} />
      {[-1.74, 1.74].map((bx) => (
        <mesh key={`r2-cb-${bx}`} rotation={[-Math.PI / 2, 0, 0]} position={[bx, 0.015, 0.5]} material={mats.goldTrim} geometry={ceilGeoms.carpetBorder} />
      ))}

      {/* Lis Tepi Marmer Travertine Pembatas Lantai */}
      <mesh position={[-halfW + 0.18, 0.01, 0]} material={mats.ivoryTrim} geometry={ceilGeoms.borderTravertine} />
      <mesh position={[halfW - 0.18, 0.01, 0]} material={mats.ivoryTrim} geometry={ceilGeoms.borderTravertine} />

      {/* 2. Dinding Utama Navy Prussian Blue (Kiri, Kanan, Depan) + Pilaster & Sconce Paralel */}
      {/* Dinding Kiri */}
      <mesh position={[-halfW, roomH / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.navyWall}>
        <planeGeometry args={[roomL, roomH]} />
      </mesh>
      {/* Wainscoting Bawah Kayu Walnut Dinding Kiri */}
      <mesh position={[-halfW + 0.04, 0.6, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.walnutWainscot} geometry={ceilGeoms.wainscotL} />
      <mesh position={[-halfW + 0.08, 1.22, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.goldTrim} geometry={ceilGeoms.goldTrimL} />

      {/* Dinding Kanan */}
      <mesh position={[halfW, roomH / 2, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.navyWall}>
        <planeGeometry args={[roomL, roomH]} />
      </mesh>
      {/* Wainscoting Bawah Kayu Walnut Dinding Kanan */}
      <mesh position={[halfW - 0.04, 0.6, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.walnutWainscot} geometry={ceilGeoms.wainscotL} />
      <mesh position={[halfW - 0.08, 1.22, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.goldTrim} geometry={ceilGeoms.goldTrimL} />

      {/* Ritme 6 Pilaster Klasik & Sconce Kuningan Paralel pada Dinding Kiri & Kanan */}
      {[-1, 1].map((side) =>
        [-12.0, -7.2, -2.4, 2.4, 7.2, 12.0].map((pz) => (
          <group
            key={`r2-pil-${side}-${pz}`}
            position={[side * (halfW - 0.08), roomH / 2 + 0.45, pz]}
            rotation={[0, side === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}
          >
            <mesh geometry={ceilGeoms.pilaster} material={mats.ivoryTrim} />
            <mesh position={[0, (roomH - 1.4) / 2 - 0.04, 0]} geometry={ceilGeoms.pilasterTrim} material={mats.goldTrim} />
            <mesh position={[0, -(roomH - 1.4) / 2 + 0.04, 0]} geometry={ceilGeoms.pilasterTrim} material={mats.goldTrim} />
            <HeritageWallSconce position={[0, -0.35, 0.09]} variant="classic" isMobile={isMobile} />
          </group>
        )),
      )}

      {/* 4 Panel Boiserie Nilai Kepahlawanan & Amanat Soekarno di Dinding Kiri & Kanan */}
      {sideValuePanels.map((panel) => (
        <group
          key={`r2-panel-${panel.side}-${panel.z}`}
          position={[panel.side * (halfW - 0.08), 3.15, panel.z]}
          rotation={[0, panel.side === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}
        >
          <mesh geometry={ceilGeoms.boiserieFrame} material={mats.goldTrim} />
          <mesh position={[0, 0, 0.025]} geometry={ceilGeoms.boiserieInner} material={mats.boiserieBg} />
          <Text position={[0, 0.42, 0.05]} fontSize={0.2} maxWidth={2.75} textAlign="center" color={C.gold} anchorX="center" anchorY="middle">
            {panel.title}
          </Text>
          <Text position={[0, -0.18, 0.05]} fontSize={0.13} maxWidth={2.75} textAlign="center" color={C.ivory} anchorX="center" anchorY="middle">
            {panel.body}
          </Text>
        </group>
      ))}

      {/* Dinding Depan (Arah Pintu Keluar dengan bukaan lengkung 3.10m x 4.80m) */}
      <mesh position={[0, 0, zFront]} rotation={[0, Math.PI, 0]} material={mats.navyWall} geometry={ceilGeoms.frontWallCutout} />
      {[-1, 1].map((side) => {
        const halfOpen = ARCHWAY_DIMENSIONS.clearWidth / 2
        const sideW = halfW - halfOpen
        const sideX = side * (halfOpen + sideW / 2)
        return (
          <group key={`r2-front-trim-${side}`}>
            <mesh position={[sideX, 0.6, zFront - 0.04]} rotation={[0, Math.PI, 0]} material={mats.walnutWainscot} geometry={ceilGeoms.wainscotFrontSide} />
            <mesh position={[sideX, 1.22, zFront - 0.08]} rotation={[0, Math.PI, 0]} material={mats.goldTrim} geometry={ceilGeoms.goldTrimFrontSide} />
          </group>
        )
      })}

      {/* 3. Plafon Kubah Berusuk Lengkung Klasik & Balok Cornice + Cove Gold */}
      <mesh position={[0, roomH, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.ceilingRib}>
        <planeGeometry args={[roomW, roomL]} />
      </mesh>
      <mesh position={[-halfW + 0.38, roomH - 0.2, 0]} material={mats.ivoryTrim} geometry={ceilGeoms.cornice} />
      <mesh position={[halfW - 0.38, roomH - 0.2, 0]} material={mats.ivoryTrim} geometry={ceilGeoms.cornice} />
      <mesh position={[-halfW + 0.78, roomH - 0.08, 0]} material={mats.coveGold} geometry={ceilGeoms.coveStrip} />
      <mesh position={[halfW - 0.78, roomH - 0.08, 0]} material={mats.coveGold} geometry={ceilGeoms.coveStrip} />
      {/* Rusuk Melintang Plafon Ivory (7 Bentang Classical Ribs) */}
      {[-10.5, -7.0, -3.5, 0, 3.5, 7.0, 10.5].map((rz) => (
        <group key={rz} position={[0, roomH - 0.15, rz]}>
          <mesh material={mats.ceilingRib} geometry={ceilGeoms.rib} />
          <mesh position={[0, -0.15, 0]} material={mats.goldTrim} geometry={ceilGeoms.ribTrim} />
        </group>
      ))}

      {/* 4. Suspended Track Lighting di Koridor Tengah + Rangkaian Lampu Hias Regal Lantern Paralel */}
      <group position={[0, roomH - 0.85, 0]}>
        <mesh material={mats.canisterDark} geometry={ceilGeoms.trackRod} />
        {[-9.6, -7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2, 9.6].map((zPos) => (
          <group key={zPos} position={[0, -0.1, zPos]}>
            <mesh material={mats.canisterDark} geometry={ceilGeoms.canister} />
            <mesh position={[0, -0.09, 0]} material={mats.lensGlow} geometry={ceilGeoms.canisterLens} />
          </group>
        ))}
      </group>

      <ParallelDecorativeLights
        variant="regal-lantern"
        roomWidth={roomW}
        roomLength={roomL}
        ceilingY={roomH}
        isMobile={isMobile}
        active={active}
      />

      {/* 4B. Diorama Sayap Koridor (Etalase Kaca Prisma, Kios Pidato Soekarno, & Bangku Rendah) */}
      <GabledArchivalVitrine
        position={[-6.2, 0, -2.0]}
        length={5.6}
        onSelect={() => {
          if (soekarnoExhibit) onSelectHistory(soekarnoExhibit)
        }}
        onHover={onHover}
      />
      <GabledArchivalVitrine
        position={[6.2, 0, -2.0]}
        length={5.6}
        onSelect={() => {
          if (soekarnoExhibit) onSelectHistory(soekarnoExhibit)
        }}
        onHover={onHover}
      />
      <InteractiveAudiovisualKiosk
        position={[6.2, 0, 6.6]}
        rotationY={-Math.PI / 5}
        isSelected={selectedHistoryId === 'archives-soekarno-1960'}
        isHovered={hoveredId === 'kiosk-soekarno'}
        onClick={() => {
          if (soekarnoExhibit) onSelectHistory(soekarnoExhibit)
        }}
        onHover={onHover}
      />
      {[
        [-6.2, 6.6],
        [-6.2, -8.6],
      ].map(([bx, bz], i) => (
        <group key={`r2-bench-${i}`} position={[bx, 0, bz]}>
          <mesh position={[0, 0.17, 0]} material={mats.walnutWainscot} geometry={ceilGeoms.benchBase} />
          <mesh position={[0, 0.41, 0]} material={mats.benchVelvet} geometry={ceilGeoms.benchSeat} />
        </group>
      ))}

      {/* 5. DINDING BELAKANG MONUMENTAL: Recessed Portal Diponegoro & Amanat Penegerian */}
      <MonumentalRecessedPortal
        length={roomL}
        halfWidth={halfW}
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

      {/* 8. Pencahayaan Arsitektural Berlapis Ruangan Museum */}
      <SubRoomLighting
        variant="slate-gallery"
        ceilingY={6.2}
        roomWidth={roomW}
        roomLength={roomL}
        isMobile={isMobile}
        isPreviewMode={!active}
      />
    </group>
  )
}
