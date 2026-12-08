import { useMemo } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import type { Founder, HistoryExhibit } from './data/exhibits'
import { TheFoundersPrasasti } from './TheFoundersPrasasti'
import { SalonItem } from './HistoryArchivesWing'
import { PortalDoor } from './PortalDoor'
import { RoomIntroBoard } from './RoomIntroBoard'
import { SubRoomLighting } from './SubRoomLighting'
import { HeritageWallSconce, ParallelDecorativeLights } from './ParallelDecorativeLights'
import { Bookshelf } from './MuseumFurniture'
import { assetCache } from './cache'

interface GalleryRoom01Props {
  founders: Founder[]
  histories: HistoryExhibit[]
  selectedFounderId: string | null
  selectedHistoryId: string | null
  hoveredId: string | null
  isMobile?: boolean
  onSelectFounder: (founder: Founder, event?: ThreeEvent<MouseEvent>) => void
  onSelectHistory: (exhibit: HistoryExhibit, event?: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
  onExitRoom: () => void
}

const C = {
  navy: '#33537d',
  ivory: '#E9E1D3',
  taupe: '#756254',
  gold: '#B2935D',
  stone: '#D8CDBB',
  floor: '#CFC4B2',
  walnut: '#4a3a2f',
  darkWalnutFloor: '#4a3628',
  glass: '#d6edf0',
  warmLight: '#fff5e0',
}


/**
 * Historical Timeline Panel di Dinding Kiri (Left Wall)
 * Menampilkan linimasa berdirinya Yayasan Universitas Semarang hingga Universitas Diponegoro (1956–1961).
 */
function HistoricalTimelineWall({
  length,
  halfWidth,
  histories,
  selectedHistoryId,
  hoveredId,
  isMobile,
  onSelectHistory,
  onHover,
}: {
  length: number
  halfWidth: number
  histories: HistoryExhibit[]
  selectedHistoryId: string | null
  hoveredId: string | null
  isMobile?: boolean
  onSelectHistory: (exhibit: HistoryExhibit, event?: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
}) {
  const wallX = -halfWidth + 0.12

  const lampGeoms = useMemo(() => {
    return {
      headerBox: assetCache.getGeometry(`r1-timeline-header-box-28m`, () => new THREE.BoxGeometry(length - 4.0, 0.78, 0.06)),
      pilaster: assetCache.getGeometry('r1-pilaster-geo', () => new THREE.BoxGeometry(0.32, 6.2, 0.14)),
      pilasterGold: assetCache.getGeometry('r1-pilaster-gold-geo', () => new THREE.BoxGeometry(0.36, 0.08, 0.16)),
    }
  }, [length])

  const lampMats = useMemo(() => {
    return {
      navy: assetCache.getMaterial('r1-timeline-header-navy', () => new THREE.MeshStandardMaterial({ color: '#12233d', roughness: 0.72 })),
      walnut: assetCache.getPBRMaterial('shared-wood-dark', 'wood-dark', { color: C.walnut, repeat: [1, 3], roughness: 0.5 }),
      gold: assetCache.getMaterial('r1-gold', () => new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.35, metalness: 0.8 })),
    }
  }, [])

  return (
    <group>
      {/* Header Linimasa (z-offset di depan pilaster agar teks tidak terhalang) */}
      <group position={[wallX + 0.09, 4.5, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={lampGeoms.headerBox} material={lampMats.navy} />
        <Text
          position={[0, 0, 0.045]}
          fontSize={0.23}
          maxWidth={length - 5.0}
          textAlign="center"
          color={C.gold}
          anchorX="center"
          anchorY="middle"
        >
          Linimasa Yayasan Universitas Semarang menjadi Universitas Diponegoro (1956–1961)
        </Text>
      </group>

      {/* Ritme Pilaster Klasik & Sconce Kuningan Paralel di Dinding Kiri 28m */}
      {[-12.0, -6.0, 0, 6.0, 12.0].map((pz) => (
        <group key={`r1-l-pil-${pz}`} position={[wallX - 0.02, 4.2, pz]} rotation={[0, Math.PI / 2, 0]}>
          <mesh geometry={lampGeoms.pilaster} material={lampMats.walnut} />
          <mesh position={[0, 3.08, 0]} geometry={lampGeoms.pilasterGold} material={lampMats.gold} />
          <mesh position={[0, -3.06, 0]} geometry={lampGeoms.pilasterGold} material={lampMats.gold} />
          <HeritageWallSconce position={[0, -0.55, 0.09]} variant="classic" isMobile={isMobile} />
        </group>
      ))}

      {/* Bingkai-bingkai Arsip Terkurasi Berjejer Kronologis Kiri ke Kanan */}
      {histories.map((item, idx) => {
        const spacing = (length - 10.0) / Math.max(1, histories.length - 1)
        const itemZ = length / 2 - 5.0 - idx * spacing
        return (
          <group key={item.id}>
            <SalonItem
              config={{
                exhibitId: item.id,
                z: itemZ,
                y: 2.55,
                width: 2.0,
                height: 1.65,
                frameColor: C.gold,
              }}
              exhibit={item}
              position={[wallX + 0.04, 2.55, itemZ]}
              rotationY={Math.PI / 2}
              isSelected={selectedHistoryId === item.id}
              isHovered={hoveredId === item.id}
              isMobile={isMobile}
              onSelect={onSelectHistory}
              onHover={onHover}
            />
          </group>
        )
      })}
    </group>
  )
}

/**
 * Founders Wall di Dinding Kanan (Right Wall)
 * Menampilkan Prasasti Monumental "THE FOUNDERS OF DIPONEGORO UNIVERSITY" (8 Tokoh Pendiri 1956)
 * berlatar Black-Coral dengan 8 kepingan medali emas interaktif.
 */
function FoundersGalleryWall({
  halfWidth,
  founders,
  selectedFounderId,
  hoveredId,
  isMobile,
  onSelectFounder,
  onHover,
}: {
  length: number
  halfWidth: number
  founders: Founder[]
  selectedFounderId: string | null
  hoveredId: string | null
  isMobile?: boolean
  onSelectFounder: (founder: Founder, event?: ThreeEvent<MouseEvent>) => void
  onHover: (id: string | null) => void
}) {
  const wallX = halfWidth - 0.18

  const wingMats = useMemo(() => {
    return {
      walnut: assetCache.getPBRMaterial('shared-wood-dark', 'wood-dark', { color: C.walnut, repeat: [1, 3], roughness: 0.5 }),
      gold: assetCache.getMaterial('r1-gold', () => new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.35, metalness: 0.8 })),
      boiserieBg: assetCache.getMaterial('r1-boiserie-navy', () => new THREE.MeshStandardMaterial({ color: '#172942', roughness: 0.78 })),
    }
  }, [])

  const wingGeos = useMemo(() => {
    return {
      pilaster: assetCache.getGeometry('r1-pilaster-geo', () => new THREE.BoxGeometry(0.32, 6.2, 0.14)),
      pilasterGold: assetCache.getGeometry('r1-pilaster-gold-geo', () => new THREE.BoxGeometry(0.36, 0.08, 0.16)),
      boiserieFrame: assetCache.getGeometry('r1-boiserie-frame', () => new THREE.BoxGeometry(3.4, 2.5, 0.05)),
      boiserieInner: assetCache.getGeometry('r1-boiserie-inner', () => new THREE.BoxGeometry(3.16, 2.26, 0.03)),
    }
  }, [])

  const wingPanels = [
    {
      z: -8.2,
      title: 'AKTA PENDIRIAN 1956',
      body: '21 Desember 1956 • Akta Notaris R.M. Soeprapto No. 59 menjadi fondasi hukum Yayasan Universitas Semarang.',
    },
    {
      z: 8.2,
      title: 'PERESMIAN 9 JANUARI 1957',
      body: 'Pembukaan kuliah perdana Universitas Semarang dengan Mr. Imam Bardjo sebagai Presiden pertama.',
    },
  ]

  return (
    <group>
      <TheFoundersPrasasti
        founders={founders}
        position={[wallX, 0, 0]}
        rotationY={-Math.PI / 2}
        selectedFounderId={selectedFounderId}
        hoveredId={hoveredId}
        isMobile={isMobile}
        onSelectFounder={onSelectFounder}
        onHover={onHover}
      />

      {/* Pilaster & Sconce Kuningan Mengapit Prasasti The Founders */}
      {[-5.6, 5.6, -10.8, 10.8].map((pz) => (
        <group key={`r1-r-pil-${pz}`} position={[halfWidth - 0.12, 4.2, pz]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh geometry={wingGeos.pilaster} material={wingMats.walnut} />
          <mesh position={[0, 3.08, 0]} geometry={wingGeos.pilasterGold} material={wingMats.gold} />
          <mesh position={[0, -3.06, 0]} geometry={wingGeos.pilasterGold} material={wingMats.gold} />
          <HeritageWallSconce position={[0, -0.55, 0.09]} variant="classic" isMobile={isMobile} />
        </group>
      ))}

      {/* Panel Boiserie Inskripsi Sejarah di Sayap Kiri-Kanan Prasasti */}
      {wingPanels.map((panel) => (
        <group key={panel.title} position={[halfWidth - 0.08, 3.1, panel.z]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh geometry={wingGeos.boiserieFrame} material={wingMats.gold} />
          <mesh position={[0, 0, 0.025]} geometry={wingGeos.boiserieInner} material={wingMats.boiserieBg} />
          <Text position={[0, 0.42, 0.05]} fontSize={0.2} maxWidth={2.7} textAlign="center" color={C.gold} anchorX="center" anchorY="middle">
            {panel.title}
          </Text>
          <Text position={[0, -0.18, 0.05]} fontSize={0.13} maxWidth={2.7} textAlign="center" color={C.ivory} anchorX="center" anchorY="middle">
            {panel.body}
          </Text>
        </group>
      ))}

      {/* Sepasang Rak Buku Arsip Klasik di Ujung Dinding Kanan */}
      <Bookshelf position={[halfWidth - 0.45, 0, -12.3]} rotationY={-Math.PI / 2} />
      <Bookshelf position={[halfWidth - 0.45, 0, 12.3]} rotationY={-Math.PI / 2} />
    </group>
  )
}

/**
 * GalleryRoom01: Transformasi Lengkap Ruang 01 menjadi
 * "Historical Archive Gallery (Arsip Pendiri & Yayasan)"
 * Berdasarkan referensi foto pameran arsip museum & Master Project Directive:
 * - Dimensi: 14m (lebar) x 18m (panjang) x 5.4m (tinggi)
 * - Komposisi dinding 3 lapis (Ivory, Wainscot Walnut, Lis Emas)
 * - Lantai Travertine / Dark Walnut Parket halus
 * - Sumbu tengah: Barisan Meja Vitrine Kaca (Archival Vitrines) untuk Akta Notaris & Statuta
 * - Dinding Kiri: Linimasa Bersejarah (Timeline & Dokumen)
 * - Dinding Kanan: Potret Pancamitra Pendiri
 * - Dinding Belakang: Mural Monumental & Panel Introduksi Sejarah Pendirian
 */
export function GalleryRoom01({
  founders,
  histories,
  selectedFounderId,
  selectedHistoryId,
  hoveredId,
  isMobile = false,
  onSelectFounder,
  onSelectHistory,
  onHover,
  onExitRoom,
}: GalleryRoom01Props) {
  // Dimensi Grand Museum Proporsional (24m x 28m x 8.0m — jarak pandang luas ke Prasasti The Founders)
  const roomW = 24.0
  const roomL = 28.0
  const roomH = 8.0
  const halfW = roomW / 2
  const zFront = roomL / 2
  const zBack = -roomL / 2

  const mats = useMemo(() => {
    return {
      wallIvory: assetCache.getPBRMaterial('shared-plaster-ivory-24x28', 'plaster-white', { color: C.ivory, repeat: [6, 4], roughness: 0.85 }),
      wainscotWalnut: assetCache.getPBRMaterial('shared-wood-dark-28', 'wood-dark', { color: C.walnut, repeat: [7, 1], roughness: 0.5 }),
      goldTrim: assetCache.getMaterial('r1-gold', () => new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.35, metalness: 0.8 })),
      floorTravertine: assetCache.getPBRMaterial('r1-floor-travertine-24x28', 'marble-light', {
        color: '#faf6ee',
        repeat: [16, 18],
        roughness: 0.65,
        metalness: 0.01,
        normalScale: 0.16,
        envMapIntensity: 0.45,
      }),
      carpetBurgundy: assetCache.getMaterial('r1-carpet-burgundy', () => new THREE.MeshStandardMaterial({ color: '#5c222b', roughness: 0.92 })),
      benchVelvet: assetCache.getPBRMaterial('r1-bench-velvet', 'fabric-velvet', { color: '#203654', repeat: [3, 2], roughness: 0.82 }),
      ceilingBeams: assetCache.getMaterial('r1-beams', () => new THREE.MeshStandardMaterial({ color: '#f0ece1', roughness: 0.9 })),
      downlightBulb: assetCache.getMaterial('r1-bulb', () => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e4', emissiveIntensity: 1.5 })),
      coveStrip: assetCache.getMaterial('r1-cove-strip', () => new THREE.MeshStandardMaterial({ color: '#fffdf5', emissive: '#ffe4b0', emissiveIntensity: 2.2 })),
    }
  }, [])

  const ceilGeoms = useMemo(() => {
    return {
      topPanel: assetCache.getGeometry('r1-ceil-top-24x28', () => new THREE.BoxGeometry(roomW, 0.2, roomL)),
      beamX: assetCache.getGeometry('r1-ceil-beam-x-24x28', () => new THREE.BoxGeometry(0.34, 0.26, roomL)),
      beamZ: assetCache.getGeometry('r1-ceil-beam-z-24x28', () => new THREE.BoxGeometry(roomW, 0.26, 0.34)),
      downlight: assetCache.getGeometry('r1-ceil-downlight', () => new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16)),
      coveLong: assetCache.getGeometry('r1-ceil-cove-long-28', () => new THREE.BoxGeometry(0.05, 0.04, roomL - 1.2)),
      coveCross: assetCache.getGeometry('r1-ceil-cove-cross-24', () => new THREE.BoxGeometry(roomW - 1.2, 0.04, 0.05)),
      carpetPlane: assetCache.getGeometry('r1-carpet-plane-28', () => new THREE.PlaneGeometry(3.2, 23.0)),
      carpetBorder: assetCache.getGeometry('r1-carpet-border-28', () => new THREE.PlaneGeometry(0.08, 23.0)),
      benchSeat: assetCache.getGeometry('r1-bench-seat', () => new THREE.BoxGeometry(0.95, 0.14, 2.6)),
      benchBase: assetCache.getGeometry('r1-bench-base', () => new THREE.BoxGeometry(0.75, 0.34, 2.3)),
    }
  }, [roomW, roomL])

  return (
    <group>
      {/* 1. Lantai: Travertine Penuh + Karpet Aksen Aksis Tengah (Bebas Halangan Pandang) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={mats.floorTravertine}>
        <planeGeometry args={[roomW, roomL]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow material={mats.carpetBurgundy} geometry={ceilGeoms.carpetPlane} />
      {[-1.64, 1.64].map((bx) => (
        <mesh key={`r1-cb-${bx}`} rotation={[-Math.PI / 2, 0, 0]} position={[bx, 0.015, 0]} material={mats.goldTrim} geometry={ceilGeoms.carpetBorder} />
      ))}

      {/* 3 Bangku Rendah Promenade untuk Menikmati Prasasti dari Kejauhan */}
      {[-7.0, 0, 7.0].map((bz) => (
        <group key={`r1-bench-${bz}`} position={[-3.8, 0, bz]}>
          <mesh position={[0, 0.17, 0]} material={mats.wainscotWalnut} geometry={ceilGeoms.benchBase} />
          <mesh position={[0, 0.41, 0]} material={mats.benchVelvet} geometry={ceilGeoms.benchSeat} />
        </group>
      ))}

      {/* 2. Dinding Komposisi Tiga Lapis (Lower Wainscot Walnut 1.1m + Upper Warm Ivory) */}
      {/* Dinding Kiri */}
      <group position={[-halfW, 0, 0]}>
        <mesh position={[0, 0.55, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={mats.wainscotWalnut}>
          <planeGeometry args={[roomL, 1.1]} />
        </mesh>
        <mesh position={[0, 1.12, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.goldTrim}>
          <boxGeometry args={[roomL, 0.04, 0.05]} />
        </mesh>
        <mesh position={[0, 1.1 + (roomH - 1.1) / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow material={mats.wallIvory}>
          <planeGeometry args={[roomL, roomH - 1.1]} />
        </mesh>
      </group>

      {/* Dinding Kanan */}
      <group position={[halfW, 0, 0]}>
        <mesh position={[0, 0.55, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow material={mats.wainscotWalnut}>
          <planeGeometry args={[roomL, 1.1]} />
        </mesh>
        <mesh position={[0, 1.12, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.goldTrim}>
          <boxGeometry args={[roomL, 0.04, 0.05]} />
        </mesh>
        <mesh position={[0, 1.1 + (roomH - 1.1) / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow material={mats.wallIvory}>
          <planeGeometry args={[roomL, roomH - 1.1]} />
        </mesh>
      </group>

      {/* Dinding Depan Entrance */}
      <group position={[0, 0, zFront]}>
        <mesh position={[0, 0.55, 0]} rotation={[0, Math.PI, 0]} receiveShadow material={mats.wainscotWalnut}>
          <planeGeometry args={[roomW, 1.1]} />
        </mesh>
        <mesh position={[0, 1.12, 0]} rotation={[0, Math.PI, 0]} material={mats.goldTrim}>
          <boxGeometry args={[roomW, 0.04, 0.05]} />
        </mesh>
        <mesh position={[0, 1.1 + (roomH - 1.1) / 2, 0]} rotation={[0, Math.PI, 0]} receiveShadow material={mats.wallIvory}>
          <planeGeometry args={[roomW, roomH - 1.1]} />
        </mesh>
      </group>

      {/* Dinding Belakang (Rear Feature Wall) */}
      <group position={[0, 0, zBack]}>
        <mesh position={[0, 0.55, 0]} receiveShadow material={mats.wainscotWalnut}>
          <planeGeometry args={[roomW, 1.1]} />
        </mesh>
        <mesh position={[0, 1.12, 0]} material={mats.goldTrim}>
          <boxGeometry args={[roomW, 0.04, 0.05]} />
        </mesh>
        <mesh position={[0, 1.1 + (roomH - 1.1) / 2, 0]} receiveShadow material={mats.wallIvory}>
          <planeGeometry args={[roomW, roomH - 1.1]} />
        </mesh>
        {/* Papan Persegi Panjang Menempel Dinding (Logo Undip + Judul + Subjudul Ringkas) */}
        <RoomIntroBoard
          roomId="yayasan-pendiri"
          position={[0, 3.45, 0.06]}
          width={8.2}
          height={2.45}
          wallTheme="cobalt-ivory"
          isMobile={isMobile}
        />
      </group>

      {/* 3. Plafon Coffered Megah dengan Cove LED & Lampu Hias Paralel */}
      <group position={[0, roomH, 0]}>
        {/* Panel Plafon Atas */}
        <mesh position={[0, 0.1, 0]} geometry={ceilGeoms.topPanel}>
          <meshStandardMaterial color="#f7f3eb" roughness={0.9} />
        </mesh>
        {/* Balok Grid Coffered */}
        {[-6.0, -2.0, 2.0, 6.0].map((bx, bi) => (
          <mesh key={`grid-x-${bi}`} position={[bx, -0.1, 0]} material={mats.ceilingBeams} geometry={ceilGeoms.beamX} />
        ))}
        {[-10.0, -6.0, -2.0, 2.0, 6.0, 10.0].map((bz, bzi) => (
          <mesh key={`grid-z-${bzi}`} position={[0, -0.1, bz]} material={mats.ceilingBeams} geometry={ceilGeoms.beamZ} />
        ))}
        {/* Hidden Cove LED Keliling Plafon */}
        {[-halfW + 0.45, halfW - 0.45].map((cx) => (
          <mesh key={`r1-cove-x-${cx}`} position={[cx, -0.05, 0]} material={mats.coveStrip} geometry={ceilGeoms.coveLong} />
        ))}
        {[zBack + 0.45, zFront - 0.45].map((cz) => (
          <mesh key={`r1-cove-z-${cz}`} position={[0, -0.05, cz]} material={mats.coveStrip} geometry={ceilGeoms.coveCross} />
        ))}

        {/* Titik Lampu Recessed LED Downlights */}
        {[-8.0, 0, 8.0].flatMap((lx) =>
          [-8.0, 0, 8.0].map((lz, li) => (
            <mesh key={`down-${lx}-${li}`} position={[lx, -0.02, lz]} material={mats.downlightBulb} geometry={ceilGeoms.downlight} />
          )),
        )}
      </group>

      {/* Rangkaian Paralel Lampu Hias Alabaster & Kristal (2 Baris x 5 Bay) */}
      <ParallelDecorativeLights
        variant="heritage-alabaster"
        roomWidth={roomW}
        roomLength={roomL}
        ceilingY={roomH}
        isMobile={isMobile}
      />

      {/* 4. Dinding Kiri: Historical Timeline */}
      <HistoricalTimelineWall
        length={roomL}
        halfWidth={halfW}
        histories={histories}
        selectedHistoryId={selectedHistoryId}
        hoveredId={hoveredId}
        isMobile={isMobile}
        onSelectHistory={onSelectHistory}
        onHover={onHover}
      />

      {/* 6. Dinding Kanan: Founders & Documentation Gallery */}
      <FoundersGalleryWall
        length={roomL}
        halfWidth={halfW}
        founders={founders}
        selectedFounderId={selectedFounderId}
        hoveredId={hoveredId}
        isMobile={isMobile}
        onSelectFounder={onSelectFounder}
        onHover={onHover}
      />

      {/* 7. Pintu Keluar Kembali ke Aula Utama Base Zone */}
      <PortalDoor
        id="exit-to-base-zone"
        doorNumber="KELUAR"
        title="Kembali ke Aula Utama"
        position={[0, 0, zFront - 0.04]}
        rotationY={Math.PI}
        isHovered={hoveredId === 'exit-to-base-zone'}
        onSelect={onExitRoom}
        onHover={onHover}
        variant="exit"
      />

      {/* 8. Pencahayaan Arsitektural Berlapis Ruangan Museum */}
      <SubRoomLighting
        variant="bright-ivory"
        ceilingY={7.4}
        roomWidth={roomW}
        roomLength={roomL}
        isMobile={isMobile}
      />
    </group>
  )
}
