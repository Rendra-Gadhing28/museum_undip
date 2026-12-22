import { useMemo } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import type { Founder, HistoryExhibit } from './data/exhibits'
import { FounderCard } from './FoundersWing'
import { PortalDoor } from './PortalDoor'
import { RoomIntroBoard } from './RoomIntroBoard'
import { RectorPrasastiPodium } from './RectorPrasastiPodium'
import { buildRectorBookExhibit } from './data/rectorBookHistory'
import { ARCHWAY_DIMENSIONS } from './atrium/archwayLayout'
import {
  ClassicalArchwaySurround,
  ClassicalCeilingRibs,
  ClassicalPerimeterCornice,
  ClassicalWallPanelMolding,
} from './shared/ClassicalArchitecturalDetails'
import { assetCache } from './cache'

interface GalleryRoom03Props {
  founders: Founder[]
  histories?: HistoryExhibit[]
  selectedFounderId: string | null
  hoveredId: string | null
  isMobile?: boolean
  active?: boolean
  onSelectFounder: (founder: Founder, event?: ThreeEvent<MouseEvent>) => void
  onSelectHistory?: (exhibit: HistoryExhibit, event?: ThreeEvent<MouseEvent> | THREE.Object3D | null) => void
  onHover: (id: string | null) => void
  onExitRoom: () => void
}

const C = {
  navy: '#2d4a70',
  deepNavy: '#233b5c',
  ivory: '#E9E1D3',
  warmIvory: '#F5EEE4',
  taupe: '#756254',
  gold: '#B2935D',
  brightGold: '#d4af37',
  walnut: '#4a3a2f',
  parquetFloor: '#453022',
  ottomanNavy: '#4b75b3',
  trackBlack: '#141414',
  warmLight: '#fff7e8',
}

/**
 * VelvetGalleryOttoman: Bangku Utsmaniyah Beludru Melengkung di Tengah Galeri Potret
 * Terinspirasi langsung dari foto referensi galeri potret nasional:
 * - Bentuk lonjong melengkung (*rounded rectangular ottoman*)
 * - Kain beludru Midnight Navy mewah (#1a2638)
 * - Lis piping kuningan emas di bagian bawah
 */
function VelvetGalleryOttoman({
  position,
  rotationY = 0,
  length = 2.4,
  width = 1.2,
  height = 0.52,
}: {
  position: [number, number, number]
  rotationY?: number
  length?: number
  width?: number
  height?: number
}) {
  const mats = useMemo(() => {
    return {
      velvet: assetCache.getPBRMaterial('shared-fabric-velvet', 'fabric-velvet', {
        color: C.ottomanNavy,
        repeat: [4, 4],
        roughness: 0.85,
        normalScale: 0.5,
      }),
      goldTrim: assetCache.getMaterial('r3-ottoman-gold', () => new THREE.MeshStandardMaterial({
        color: C.gold,
        roughness: 0.35,
        metalness: 0.85,
      })),
      basePlinth: assetCache.getPBRMaterial('shared-granite-dark', 'granite-dark', {
        color: '#121418',
        repeat: [2, 1],
        roughness: 0.7,
      }),
    }
  }, [])

  const geos = useMemo(() => {
    const key = `ottoman-${length}-${width}-${height}`
    return {
      plinth: assetCache.getGeometry(`${key}-plinth`, () => new THREE.BoxGeometry(width - 0.08, 0.08, length - 0.08)),
      goldTrimBottom: assetCache.getGeometry(`${key}-gold-bottom`, () => new THREE.BoxGeometry(width - 0.04, 0.02, length - 0.04)),
      velvetSeat: assetCache.getGeometry(`${key}-velvet-seat`, () => new THREE.BoxGeometry(width, height - 0.08, length)),
      endCap: assetCache.getGeometry(`${key}-endcap`, () => new THREE.CylinderGeometry(width / 2, width / 2, height - 0.08, 20)),
      pipingTrim: assetCache.getGeometry(`${key}-piping`, () => new THREE.BoxGeometry(width + 0.02, 0.015, length + 0.02)),
    }
  }, [length, width, height])

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 1. Plinth Dasar Kaki Gelap */}
      <mesh position={[0, 0.04, 0]} material={mats.basePlinth} geometry={geos.plinth} />
      {/* Lis Aksen Emas Bawah */}
      <mesh position={[0, 0.08, 0]} material={mats.goldTrim} geometry={geos.goldTrimBottom} />

      {/* 2. Bantalan Duduk Beludru Lonjong */}
      <mesh position={[0, height / 2 + 0.06, 0]} material={mats.velvet} geometry={geos.velvetSeat} />

      {/* 3. Rounded End Caps di Kedua Ujung (Silinder setengah) */}
      <mesh position={[0, height / 2 + 0.06, length / 2]} material={mats.velvet} geometry={geos.endCap} />
      <mesh position={[0, height / 2 + 0.06, -length / 2]} material={mats.velvet} geometry={geos.endCap} />

      {/* Lis Pipit Emas di Sepanjang Keliling Bawah Bantalan */}
      <mesh position={[0, 0.16, 0]} material={mats.goldTrim} geometry={geos.pipingTrim} />
    </group>
  )
}

/**
 * RectangularSuspendedLightRig: Kerangka Lampu Trek Gantung Hitam Minimalis
 * Persis seperti di foto referensi:
 * - Rangka persegi panjang hitam matte tersuspensi dari plafon
 * - Lampu kanister spotlight fokus yang menyorot ke dinding potret
 */
function RectangularSuspendedLightRig({
  position,
  length = 7.0,
  width = 3.6,
}: {
  position: [number, number, number]
  length?: number
  width?: number
}) {
  const mats = useMemo(() => {
    return {
      frame: assetCache.getMaterial('r3-rig-frame', () => new THREE.MeshStandardMaterial({
        color: C.trackBlack,
        roughness: 0.45,
        metalness: 0.8,
      })),
      lens: assetCache.getMaterial('r3-rig-lens', () => new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#fff4dc',
        emissiveIntensity: 4.5,
      })),
      suspensionCable: assetCache.getMaterial('r3-rig-cable', () => new THREE.MeshStandardMaterial({
        color: '#888888',
        metalness: 0.9,
      })),
    }
  }, [])

  const geos = useMemo(() => {
    const key = `rig-${length}-${width}`
    return {
      cable: assetCache.getGeometry('r3-rig-cable-geo', () => new THREE.CylinderGeometry(0.005, 0.005, 1.2, 8)),
      longBar: assetCache.getGeometry(`${key}-long-bar`, () => new THREE.BoxGeometry(0.08, 0.08, length)),
      shortBar: assetCache.getGeometry(`${key}-short-bar`, () => new THREE.BoxGeometry(width, 0.08, 0.08)),
      spotlightCan: assetCache.getGeometry('r3-rig-spot-can', () => new THREE.CylinderGeometry(0.06, 0.08, 0.16, 12)),
      spotlightLens: assetCache.getGeometry('r3-rig-spot-lens', () => new THREE.CircleGeometry(0.055, 12)),
    }
  }, [length, width])

  return (
    <group position={position}>
      {/* 6 Kabel Suspensi Halus ke Plafon (Depan, Tengah, Belakang) */}
      {[-width / 2, width / 2].map((x, xi) =>
        [-length / 2, 0, length / 2].map((z, zi) => (
          <mesh key={`${xi}-${zi}`} position={[x, 0.6, z]} geometry={geos.cable} material={mats.suspensionCable} />
        )),
      )}

      {/* Rangka Trek Persegi Panjang */}
      {/* Batang Panjang Kiri & Kanan */}
      <mesh position={[-width / 2, 0, 0]} material={mats.frame} geometry={geos.longBar} />
      <mesh position={[width / 2, 0, 0]} material={mats.frame} geometry={geos.longBar} />
      {/* Batang Pendek Depan, Tengah, & Belakang */}
      <mesh position={[0, 0, -length / 2]} material={mats.frame} geometry={geos.shortBar} />
      <mesh position={[0, 0, 0]} material={mats.frame} geometry={geos.shortBar} />
      <mesh position={[0, 0, length / 2]} material={mats.frame} geometry={geos.shortBar} />

      {/* Spotlights Canister Mengarah ke 5 Potret Dinding Kiri & Kanan */}
      {[-7.6, -3.8, 0, 3.8, 7.6].map((z, i) => (
        <group key={`l-spot-${i}`} position={[-width / 2, -0.1, z]} rotation={[0, 0, -0.35]}>
          <mesh material={mats.frame} geometry={geos.spotlightCan} />
          <mesh position={[0, -0.09, 0]} material={mats.lens} geometry={geos.spotlightLens} />
        </group>
      ))}
      {[-7.6, -3.8, 0, 3.8, 7.6].map((z, i) => (
        <group key={`r-spot-${i}`} position={[width / 2, -0.1, z]} rotation={[0, 0, 0.35]}>
          <mesh material={mats.frame} geometry={geos.spotlightCan} />
          <mesh position={[0, -0.09, 0]} material={mats.lens} geometry={geos.spotlightLens} />
        </group>
      ))}
      {/* Spotlights Canister Mengarah ke 4 Potret Dinding Belakang */}
      {[-1.6, -0.55, 0.55, 1.6].map((x, i) => (
        <group key={`b-spot-${i}`} position={[x, -0.1, -length / 2]} rotation={[-0.35, 0, 0]}>
          <mesh material={mats.frame} geometry={geos.spotlightCan} />
          <mesh position={[0, -0.09, 0]} material={mats.lens} geometry={geos.spotlightLens} />
        </group>
      ))}
    </group>
  )
}

/**
 * InteractiveRectorDirectoryKiosk: Konsol Digital Interaktif Biografi 13 Rektor
 * Memungkinkan pengunjung menelusuri rekam jejak, masa bakti, dan kutipan para rektor.
 */
function InteractiveRectorDirectoryKiosk({
  position,
  rotationY = 0,
  onSelect,
  onHover,
}: {
  position: [number, number, number]
  rotationY?: number
  onSelect?: (event: ThreeEvent<MouseEvent>) => void
  onHover?: (id: string | null) => void
}) {
  const mats = useMemo(() => {
    return {
      walnut: assetCache.getPBRMaterial('shared-wood-dark', 'wood-dark', { color: C.walnut, repeat: [2, 2], roughness: 0.5 }),
      goldTrim: assetCache.getMaterial('kiosk3-gold', () => new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.3, metalness: 0.85 })),
      screenGlow: assetCache.getMaterial('kiosk3-screen', () => new THREE.MeshStandardMaterial({
        color: '#132233',
        emissive: '#1c334f',
        emissiveIntensity: 1.2,
        roughness: 0.2,
      })),
    }
  }, [])

  const geos = useMemo(() => {
    return {
      pedestal: assetCache.getGeometry('kiosk3-pedestal', () => new THREE.BoxGeometry(1.5, 1.0, 0.5)),
      pedestalTrim: assetCache.getGeometry('kiosk3-pedestal-trim', () => new THREE.BoxGeometry(1.54, 0.04, 0.54)),
      consoleBack: assetCache.getGeometry('kiosk3-console-back', () => new THREE.BoxGeometry(1.44, 0.85, 0.08)),
      consoleTrim: assetCache.getGeometry('kiosk3-console-trim', () => new THREE.BoxGeometry(1.4, 0.81, 0.02)),
      screenPlane: assetCache.getGeometry('kiosk3-screen-plane', () => new THREE.PlaneGeometry(1.34, 0.75)),
    }
  }, [])

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover?.('kiosk-rector-directory')
      }}
      onPointerOut={() => onHover?.(null)}
      onClick={(e) => {
        e.stopPropagation()
        onSelect?.(e)
      }}
    >
      {/* 1. Pedestal Kayu Walnut & Trim Emas */}
      <mesh position={[0, 0.5, 0]} material={mats.walnut} geometry={geos.pedestal} />
      <mesh position={[0, 0.98, 0]} material={mats.goldTrim} geometry={geos.pedestalTrim} />

      {/* 2. Layar Konsol Miring */}
      <group position={[0, 1.12, 0.06]} rotation={[-0.45, 0, 0]}>
        <mesh material={mats.walnut} geometry={geos.consoleBack} />
        <mesh position={[0, 0, 0.045]} material={mats.goldTrim} geometry={geos.consoleTrim} />
        <mesh position={[0, 0, 0.056]} material={mats.screenGlow} geometry={geos.screenPlane} />

        <Text position={[0, 0.26, 0.06]} fontSize={0.046} maxWidth={1.22} textAlign="center" color={C.gold} anchorX="center" anchorY="middle">
          DIREKTORI JEJAK KEPEMIMPINAN REKTOR UNDIP
        </Text>
        <Text position={[0, 0.14, 0.06]} fontSize={0.040} maxWidth={1.22} textAlign="center" color={C.ivory} anchorX="center" anchorY="middle">
          1957–2030 • Dari Pleburan Menuju Reputasi Dunia
        </Text>
        <Text position={[0, -0.04, 0.06]} fontSize={0.038} color="#ffffff" maxWidth={1.22} textAlign="center" anchorX="center" anchorY="middle">
          "Kepemimpinan akademik berintegritas, berwawasan kelautan, dan humanis untuk kemajuan peradaban bangsa."
        </Text>
        <Text position={[0, -0.22, 0.06]} fontSize={0.036} color={C.brightGold} anchorX="center" anchorY="middle">
          ✦ KLIK KIOS INI UNTUK ARSIP KRONOLOGI SK REKTOR (1961–2019) ✦
        </Text>
      </group>
    </group>
  )
}

/**
 * GalleryRoom03: Transformasi Lengkap Ruang 03 menjadi
 * "Academic Figures Gallery: Galeri Rektorat & Pimpinan (13 Rektor Undip dari Masa ke Masa)"
 * Mengadopsi arsitektur galeri potret megah melengkung (Rotunda Portrait Gallery) dari referensi:
 * - Dinding lengkung/fasad simetris Midnight Prussian Navy (#192638)
 * - Lantai kayu parket gelap mewah dipadu lis marmer pembatas
 * - Sumbu tengah: Sepasang Sofa Utsmaniyah Beludru Navy (*velvet gallery ottomans*) & Kios Interaktif
 * - Dinding Belakang (Apse Rotunda): 3 Rektor Utama Penataan & Transisi Monumental (Ukuran frame lebih besar)
 * - Dinding Kiri: Era Perintisan & Pemantapan Awal (Mr. Imam Bardjo s.d. Prof. Suroyo)
 * - Dinding Kanan: Era Modernisasi, PTN-BH & Keberlanjutan (Prof. Susilo Wibowo s.d. Prof. Suharnomo)
 * - Pencahayaan: Suspended rectangular track lighting & sconce terarah pada tiap potret
 */
export function GalleryRoom03({
  founders,
  histories = [],
  selectedFounderId,
  hoveredId,
  isMobile = false,
  active = true,
  onSelectFounder,
  onSelectHistory,
  onHover,
  onExitRoom,
}: GalleryRoom03Props) {
  const roomW = 16.0
  const roomL = 24.0
  const roomH = 5.8
  const halfW = roomW / 2
  const zFront = roomL / 2
  const zBack = -roomL / 2

  const handleSelectRectorBook = (founder: Founder, source?: ThreeEvent<MouseEvent> | THREE.Object3D | null) => {
    if (!onSelectHistory) return
    onSelectHistory(buildRectorBookExhibit(founder), source)
  }

  // Pembagian 13 Rektor berdasarkan hierarki & era sejarah:
  // 1. Dinding Kiri (5 Rektor Perintisan 1957-1977):
  //    Imam Bardjo, Jakub Rais, Mochtar, Sunario, Suroyo
  // 2. Dinding Belakang / Apse Rotunda (3 Rektor Monumental):
  //    Prof. Soedarto (Ketua Yayasan/Rektor Peletak Fondasi), Prof. Moeljono (Pelopor Tembalang), Prof. Muladi (Menteri Kehakiman/Guru Besar)
  // 3. Dinding Kanan (5 Rektor Modern & Kontemporer 1998-sekarang):
  //    Eko Budihardjo, Susilo Wibowo, Sudharto Hadi, Yos Johan Utama, Suharnomo
  // Urutan Kronologis Rektorat Sesuai Revisi Resmi:
  // 1. Dinding Kiri (1957–1977):
  //    1. Imam Bardjo (1957–1958), 2. Mr. Soedarto (1958–1960), 3. Mochtar (1960–1962),
  //    4. Sunario (1962–1965), 5. JC Rais (1965–1966), 6. Suroyo (1966–1977)
  // 2. Dinding Belakang / Apse Rotunda (1977–1998):
  //    7. Prof. Soedarto (2 Periode: 1977–1986), 8. Prof. Moeljono (1986–1994), 9. Prof. Muladi (1994–1998)
  // 3. Dinding Kanan (1998–sekarang):
  //    10. Prof. Eko Budihardjo (1998–2006), 11. Prof. Susilo Wibowo (2006–2010),
  //    12. Prof. Sudharto P. Hadi (2010–2015), 13. Prof. Yos Johan Utama (2015–2024), 14. Prof. Suharnomo (2024–Sekarang)
  const leftWingFounders = useMemo(() => {
    const ids = [
      'prof-mr-imam-bardjo',
      'mr-soedarto-rektor',
      'gubernur-mochtar',
      'prof-mr-sunario',
      'prof-jakub-rais',
    ]
    return ids.map((id) => founders.find((f) => f.id === id)).filter((f): f is Founder => Boolean(f))
  }, [founders])

  const rearApseFounders = useMemo(() => {
    const ids = ['prof-suroyo', 'prof-soedarto', 'prof-moeljono', 'prof-muladi']
    return ids.map((id) => founders.find((f) => f.id === id)).filter((f): f is Founder => Boolean(f))
  }, [founders])

  const rightWingFounders = useMemo(() => {
    const ids = ['prof-eko-budihardjo', 'prof-susilo-wibowo', 'prof-sudharto', 'prof-yos-johan-utama', 'prof-suharnomo']
    return ids.map((id) => founders.find((f) => f.id === id)).filter((f): f is Founder => Boolean(f))
  }, [founders])

  const mats = useMemo(() => {
    return {
      navyWall: assetCache.getPBRMaterial('r3-navy-wall-velvet', 'fabric-velvet', {
        color: C.navy,
        repeat: [8, 3],
        roughness: 0.88,
        metalness: 0.04,
        normalScale: 0.45,
      }),
      deepNavyApse: assetCache.getPBRMaterial('r3-deep-apse-velvet', 'fabric-velvet', {
        color: C.deepNavy,
        repeat: [4, 2],
        roughness: 0.85,
        metalness: 0.04,
        normalScale: 0.45,
      }),
      bannerNavy: assetCache.getMaterial('r3-banner-navy', () => new THREE.MeshStandardMaterial({ color: '#12233d', roughness: 0.72 })),
      ivoryCornice: assetCache.getPBRMaterial('shared-plaster-ivory', 'plaster-white', { color: C.ivory, roughness: 0.7 }),
      goldTrim: assetCache.getMaterial('r3-gold-trim', () => new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.35, metalness: 0.85 })),
      walnutWainscot: assetCache.getPBRMaterial('shared-wood-dark', 'wood-dark', { color: C.walnut, repeat: [4, 1], roughness: 0.5 }),
      parquetFloor: assetCache.getPBRMaterial('r3-floor-marble-accent-24m', 'marble-accent', {
        repeat: [6, 9],
        roughness: 0.28,
        metalness: 0.06,
        normalScale: 0.35,
      }),
      ceilingSurface: assetCache.getMaterial('r3-ceiling-navy-dark', () => new THREE.MeshStandardMaterial({ color: '#1a202c', roughness: 0.88 })),
      ceilingDownlight: assetCache.getMaterial('r3-ceiling-downlight-led', () => new THREE.MeshStandardMaterial({
        color: '#fffdf7',
        emissive: '#fff2d6',
        emissiveIntensity: 2.4,
        roughness: 0.25,
      })),
      coveGlow: assetCache.getMaterial('r3-ceiling-cove-glow', () => new THREE.MeshStandardMaterial({
        color: '#fff9ec',
        emissive: '#ffe4b5',
        emissiveIntensity: 1.8,
        roughness: 0.3,
      })),
    }
  }, [])

  const geos = useMemo(() => {
    const dimKey = `${roomW}x${roomL}x${roomH}`
    const halfOpen = ARCHWAY_DIMENSIONS.clearWidth / 2
    const frontSideW = halfW - halfOpen
    return {
      floor: assetCache.getGeometry(`r3-floor-${dimKey}`, () => new THREE.PlaneGeometry(roomW, roomL)),
      travertineBorder: assetCache.getGeometry(`r3-travertine-${dimKey}`, () => new THREE.BoxGeometry(0.3, 0.02, roomL)),
      sideWall: assetCache.getGeometry(`r3-side-wall-${dimKey}`, () => new THREE.PlaneGeometry(roomL, roomH)),
      sideWainscot: assetCache.getGeometry(`r3-side-wainscot-${dimKey}`, () => new THREE.BoxGeometry(roomL, 1.2, 0.06)),
      sideTrim: assetCache.getGeometry(`r3-side-trim-${dimKey}`, () => new THREE.BoxGeometry(roomL, 0.04, 0.03)),
      frontWall: assetCache.getGeometry(`r3-front-wall-${dimKey}`, () => new THREE.PlaneGeometry(roomW, roomH)),
      frontWallCutout: assetCache.getGeometry(`r3-front-wall-cutout-${dimKey}`, () => {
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
      frontWainscot: assetCache.getGeometry(`r3-front-wainscot-${dimKey}`, () => new THREE.BoxGeometry(roomW, 1.2, 0.06)),
      frontTrim: assetCache.getGeometry(`r3-front-trim-${dimKey}`, () => new THREE.BoxGeometry(roomW, 0.04, 0.03)),
      frontWainscotSide: assetCache.getGeometry(`r3-front-wainscot-side-${dimKey}`, () => new THREE.BoxGeometry(frontSideW, 1.2, 0.06)),
      frontTrimSide: assetCache.getGeometry(`r3-front-trim-side-${dimKey}`, () => new THREE.BoxGeometry(frontSideW, 0.04, 0.03)),
      apseBanner: assetCache.getGeometry(`r3-apse-banner-${dimKey}`, () => new THREE.BoxGeometry(roomW - 3.0, 0.6, 0.08)),
      apseBannerTrim: assetCache.getGeometry(`r3-apse-banner-trim-${dimKey}`, () => new THREE.BoxGeometry(roomW - 2.8, 0.04, 0.02)),
      sideBanner: assetCache.getGeometry(`r3-side-banner-${dimKey}`, () => new THREE.BoxGeometry(roomL - 4, 0.52, 0.06)),
      ceiling: assetCache.getGeometry(`r3-ceiling-geo-${dimKey}`, () => new THREE.PlaneGeometry(roomW, roomL)),
      cornice: assetCache.getGeometry(`r3-cornice-${dimKey}`, () => new THREE.BoxGeometry(0.7, 0.4, roomL)),
      coveStrip: assetCache.getGeometry(`r3-cove-strip-${dimKey}`, () => new THREE.BoxGeometry(0.05, 0.04, roomL - 1.2)),
      downlightPanel: assetCache.getGeometry('r3-downlight-panel', () => new THREE.PlaneGeometry(0.9, 0.9)),
    }
  }, [roomW, roomL, roomH, halfW])

  return (
    <group>
      {/* 1. Lantai Kayu Parket Gelap Mewah */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} material={mats.parquetFloor} geometry={geos.floor} />

      {/* Lis Tepi Marmer Travertine Pembatas Lantai */}
      <mesh position={[-halfW + 0.15, 0.01, 0]} material={mats.ivoryCornice} geometry={geos.travertineBorder} />
      <mesh position={[halfW - 0.15, 0.01, 0]} material={mats.ivoryCornice} geometry={geos.travertineBorder} />

      {/* 2. Dinding Utama Midnight Prussian Navy */}
      {/* Dinding Kiri */}
      <mesh position={[-halfW, roomH / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.navyWall} geometry={geos.sideWall} />
      <mesh position={[-halfW + 0.04, 0.6, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.walnutWainscot} geometry={geos.sideWainscot} />
      <mesh position={[-halfW + 0.08, 1.22, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.goldTrim} geometry={geos.sideTrim} />

      {/* Dinding Kanan */}
      <mesh position={[halfW, roomH / 2, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.navyWall} geometry={geos.sideWall} />
      <mesh position={[halfW - 0.04, 0.6, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.walnutWainscot} geometry={geos.sideWainscot} />
      <mesh position={[halfW - 0.08, 1.22, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.goldTrim} geometry={geos.sideTrim} />

      {/* Dinding Depan (Arah Pintu Keluar dengan bukaan lengkung 3.10m x 4.80m) */}
      <mesh position={[0, 0, zFront]} rotation={[0, Math.PI, 0]} material={mats.navyWall} geometry={geos.frontWallCutout} />
      <ClassicalArchwaySurround position={[0, 0, zFront - 0.02]} rotationY={Math.PI} />
      {[-1, 1].map((side) => {
        const halfOpen = ARCHWAY_DIMENSIONS.clearWidth / 2
        const sideW = halfW - halfOpen
        const sideX = side * (halfOpen + sideW / 2)
        return (
          <group key={`r3-front-trim-${side}`}>
            <mesh position={[sideX, 0.6, zFront - 0.04]} rotation={[0, Math.PI, 0]} material={mats.walnutWainscot} geometry={geos.frontWainscotSide} />
            <mesh position={[sideX, 1.22, zFront - 0.08]} rotation={[0, Math.PI, 0]} material={mats.goldTrim} geometry={geos.frontTrimSide} />
            <ClassicalWallPanelMolding
              position={[side * 5.0, 2.95, zFront - 0.02]}
              rotationY={Math.PI}
              width={2.2}
              height={2.2}
            />
          </group>
        )
      })}

      {/* 3. DINDING BELAKANG: Apse Melengkung / Fasad Monumental Rotunda */}
      <group position={[0, 0, zBack]}>
        {/* Dinding Latar Apse */}
        <mesh position={[0, roomH / 2, 0]} material={mats.deepNavyApse} geometry={geos.frontWall} />
        {/* Wainscoting Apse Belakang */}
        <mesh position={[0, 0.6, 0.04]} material={mats.walnutWainscot} geometry={geos.frontWainscot} />
        <mesh position={[0, 1.22, 0.08]} material={mats.goldTrim} geometry={geos.frontTrim} />

        {/* Papan Persegi Panjang Menempel Dinding Apse Belakang */}
        <RoomIntroBoard
          roomId="rektorat-pimpinan"
          position={[0, 4.66, 0.1]}
          width={10.4}
          height={1.46}
          wallTheme="rotunda-midnight"
          isMobile={isMobile}
        />

        {/* 4 Potret Utama Rektor Penataan & Transisi Monumental */}
        {rearApseFounders.map((rector, idx) => {
          const rx = (idx - 1.5) * 3.2
          return (
            <group key={rector.id}>
              <FounderCard
                founder={rector}
                index={idx}
                position={[rx, 2.55, 0.12]}
                rotationY={0}
                isMainFounder={true}
                isSelected={selectedFounderId === rector.id}
                isHovered={hoveredId === rector.id}
                isMobile={isMobile}
                onSelect={onSelectFounder}
                onHover={onHover}
              />
              <RectorPrasastiPodium
                founder={rector}
                position={[rx, 0, 1.25]}
                rotationY={0}
                isHovered={hoveredId === `book-podium-${rector.id}`}
                onSelect={handleSelectRectorBook}
                onHover={onHover}
              />
            </group>
          )
        })}
      </group>

      {/* 4. DINDING KIRI: 5 Rektor Perintisan & Pemantapan (1957–1966) */}
      <group>
        {/* Banner Dinding Kiri */}
        <group position={[-halfW + 0.15, 4.4, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh material={mats.bannerNavy} geometry={geos.sideBanner} />
          <Text position={[0, 0, 0.04]} fontSize={0.24} color={C.gold} anchorX="center" anchorY="middle">
            KEPRESIDENAN &amp; REKTOR UNIVERSITAS DIPONEGORO
          </Text>
        </group>

        {leftWingFounders.map((rector, idx) => {
          // Dari pintu masuk (zFront) menuju dinding belakang dengan jarak lega 3.8m per rektor
          const itemZ = zFront - 4.4 - idx * 3.8
          return (
            <group key={rector.id}>
              <FounderCard
                founder={rector}
                index={idx + 4}
                position={[-halfW + 0.08, 2.55, itemZ]}
                rotationY={Math.PI / 2}
                isMainFounder={false}
                isSelected={selectedFounderId === rector.id}
                isHovered={hoveredId === rector.id}
                isMobile={isMobile}
                onSelect={onSelectFounder}
                onHover={onHover}
              />
              <RectorPrasastiPodium
                founder={rector}
                position={[-halfW + 1.15, 0, itemZ]}
                rotationY={Math.PI / 2}
                isHovered={hoveredId === `book-podium-${rector.id}`}
                onSelect={handleSelectRectorBook}
                onHover={onHover}
              />
            </group>
          )
        })}
      </group>

      {/* 5. DINDING KANAN: 5 Rektor Modernisasi & Keberlanjutan (1998–2030) */}
      <group>
        {/* Banner Dinding Kanan */}
        <group position={[halfW - 0.15, 4.4, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh material={mats.bannerNavy} geometry={geos.sideBanner} />
          <Text position={[0, 0, 0.04]} fontSize={0.24} color={C.gold} anchorX="center" anchorY="middle">
            KEPRESIDENAN &amp; REKTOR UNIVERSITAS DIPONEGORO
          </Text>
        </group>

        {rightWingFounders.map((rector, idx) => {
          // Melanjutkan dari sudut belakang ke arah pintu keluar dengan jarak lega 3.8m per rektor
          const itemZ = -zFront + 4.4 + idx * 3.8
          return (
            <group key={rector.id}>
              <FounderCard
                founder={rector}
                index={idx + 9}
                position={[halfW - 0.08, 2.55, itemZ]}
                rotationY={-Math.PI / 2}
                isMainFounder={false}
                isSelected={selectedFounderId === rector.id}
                isHovered={hoveredId === rector.id}
                isMobile={isMobile}
                onSelect={onSelectFounder}
                onHover={onHover}
              />
              <RectorPrasastiPodium
                founder={rector}
                position={[halfW - 1.15, 0, itemZ]}
                rotationY={-Math.PI / 2}
                isHovered={hoveredId === `book-podium-${rector.id}`}
                onSelect={handleSelectRectorBook}
                onHover={onHover}
              />
            </group>
          )
        })}
      </group>

      {/* 6. PUSAT KORIDOR: Sepasang Sofa Utsmaniyah Beludru & Kios Direktori */}
      <VelvetGalleryOttoman
        position={[0, 0, -2.2]}
        rotationY={0}
        length={3.2}
        width={1.3}
        height={0.52}
      />
      <VelvetGalleryOttoman
        position={[0, 0, 3.6]}
        rotationY={0}
        length={3.2}
        width={1.3}
        height={0.52}
      />

      {/* Kios Direktori Digital Rekam Jejak 13 Rektor */}
      <InteractiveRectorDirectoryKiosk
        position={[0, 0, -7.6]}
        rotationY={0}
        onSelect={(e) => {
          const chronology = histories.find((h) => h.id === 'archives-kronologi-rektor-1961-2019')
          if (chronology && onSelectHistory) {
            onSelectHistory(chronology, e)
          }
        }}
        onHover={onHover}
      />

      {/* 7. Plafon Elegan Navy-Gelap + Deretan Downlight LED Terang & Cove Hangat */}
      <mesh position={[0, roomH, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.ceilingSurface} geometry={geos.ceiling} />
      <ClassicalPerimeterCornice roomWidth={roomW} roomLength={roomL} yTop={roomH - 0.02} />
      <ClassicalCeilingRibs
        roomWidth={roomW}
        roomLength={roomL}
        yCeiling={roomH}
        ribZPositions={[-6.3, -2.1, 2.1, 6.3]}
      />
      {/* Cornice Sepanjang Sisi Kiri & Kanan */}
      <mesh position={[-halfW + 0.35, roomH - 0.2, 0]} material={mats.ivoryCornice} geometry={geos.cornice} />
      <mesh position={[halfW - 0.35, roomH - 0.2, 0]} material={mats.ivoryCornice} geometry={geos.cornice} />
      {/* Cove LED Hangat Sepanjang Cornice Kiri & Kanan */}
      <mesh position={[-halfW + 0.72, roomH - 0.08, 0]} material={mats.coveGlow} geometry={geos.coveStrip} />
      <mesh position={[halfW - 0.72, roomH - 0.08, 0]} material={mats.coveGlow} geometry={geos.coveStrip} />
      {/* Deretan Panel Downlight LED Terang di Plafon (Ujung ke Ujung 24m) */}
      {[-8.4, -4.2, 0, 4.2, 8.4].map((dz, di) =>
        [-4.2, 4.2].map((dx, dxi) => (
          <mesh
            key={`ceil-dl-${di}-${dxi}`}
            position={[dx, roomH - 0.02, dz]}
            rotation={[Math.PI / 2, 0, 0]}
            material={mats.ceilingDownlight}
            geometry={geos.downlightPanel}
          />
        )),
      )}

      {/* Suspended Light Rig di Plafon (Membentang 18.4m Menyorot 14 Potret) */}
      <RectangularSuspendedLightRig
        position={[0, roomH - 1.1, 0]}
        length={18.4}
        width={4.2}
      />

      {/* 8. Pintu Keluar ke Base Zone (disembunyikan saat preview Atrium agar daun pintu tidak menghalangi kaca) */}
      {active && (
        <PortalDoor
          id="exit-to-base-zone-03"
          doorNumber="KELUAR"
          title="Kembali ke Aula Utama"
          position={[0, 0, zFront - 0.04]}
          rotationY={Math.PI}
          isHovered={hoveredId === 'exit-to-base-zone-03'}
          onSelect={onExitRoom}
          onHover={onHover}
          variant="exit"
        />
      )}

      {/* 9. Pencahayaan Atas & Ruangan Berlapis (Menerangi Plafon & Koridor 24m) */}
      {active && (
        <>
          <ambientLight color="#fff8ee" intensity={3.45} />
          <hemisphereLight args={['#fffdf8', '#4b5568', 1.15]} />
          <directionalLight position={[4, 9, 5]} color="#fff4df" intensity={1.15} />
        </>
      )}
      {active && !isMobile && (
        <>
          <pointLight position={[0, roomH - 0.55, -7.2]} color="#ffeccf" intensity={4.2} distance={20} decay={1.7} />
          <pointLight position={[0, roomH - 0.55, 0]} color="#ffeccf" intensity={4.2} distance={20} decay={1.7} />
          <pointLight position={[0, roomH - 0.55, 7.2]} color="#ffeccf" intensity={4.2} distance={20} decay={1.7} />
        </>
      )}
    </group>
  )
}
