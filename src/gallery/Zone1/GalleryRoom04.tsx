import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import type { HistoryExhibit } from './data/exhibits'
import { SalonItem } from './HistoryArchivesWing'
import { PortalDoor } from './PortalDoor'
import { RoomIntroBoard } from './RoomIntroBoard'
import { HeritageWallSconce } from './ParallelDecorativeLights'
import { ARCHWAY_DIMENSIONS } from './atrium/archwayLayout'
import { assetCache } from './cache'
import { useGraphicsQuality } from '../graphics'
import { Room04Architecture } from './Room04Architecture'
import { Room04Atmosphere } from './Room04Atmosphere'
import { Room04FloorReflection } from './Room04FloorReflection'
import { Room04Lighting } from './Room04Lighting'
import {
  COLONNADE_Z_POSITIONS,
  ROOM_HALF_WIDTH,
  ROOM_HEIGHT,
  ROOM_LENGTH,
  ROOM_WIDTH,
  ROOM_Z_BACK,
  ROOM_Z_FRONT,
} from './room04Dimensions'
import {
  createRoom04EnvMap,
  createRoom04Materials,
  disposeRoom04Materials,
  setRoom04EnvIntensity,
} from './room04Materials'

interface GalleryRoom04Props {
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
  greige: '#B8AA96',
  warmIvory: '#ECE6DC',
  lightWall: '#F4EFE6',
  navy: '#33537d',
  deepNavy: '#274266',
  gold: '#B2935D',
  brightGold: '#d4af37',
  pedestalBlack: '#1c1c1c',
  floorLightOak: '#cfc4b2',
  glass: '#d6edf0',
  gridBlack: '#141414',
  modelWhite: '#fafafa',
  modelRoof: '#eceae6',
}

/**
 * ArchitecturalMaquettePedestal: Meja Pedestal Maket Arsitektur Kampus
 * Persis seperti foto referensi pameran arsitektur museum:
 * - Pedestal hitam solid minimalis (*matte black exhibition plinth*)
 * - Tudung kaca kubus transparan museum
 * - Maket arsitektur putih bersih (*white architectural massing model*)
 * - Plakat label tipografi di tepi kaca
 */
function ArchitecturalMaquettePedestal({
  position,
  rotationY = 0,
  title,
  subtitle,
  modelType = 'widya-puraya',
  goldMaterial,
  isSelected = false,
  isHovered = false,
  onClick,
  onHover,
}: {
  position: [number, number, number]
  rotationY?: number
  title: string
  subtitle: string
  modelType?: 'pleburan' | 'widya-puraya' | 'rsnd-waduk'
  goldMaterial: THREE.Material
  isSelected?: boolean
  isHovered?: boolean
  onClick?: () => void
  onHover?: (id: string | null) => void
}) {
  const mats = useMemo(() => {
    return {
      blackPlinth: assetCache.getPBRMaterial('shared-granite-pedestal', 'granite-dark', {
        color: '#1c1c1c',
        repeat: [2, 2],
        roughness: 0.85,
      }),
      glass: assetCache.getMaterial('r4-vit-glass', () => new THREE.MeshStandardMaterial({
        color: C.glass,
        transparent: true,
        opacity: 0.25,
        roughness: 0.05,
        metalness: 0.1,
      })),
      modelBase: assetCache.getPBRMaterial('shared-stone-accent', 'marble-accent', {
        color: '#f0ede6',
        repeat: [1, 1],
        roughness: 0.85,
      }),
      modelWhite: assetCache.getPBRMaterial('shared-plaster-white', 'plaster-white', {
        color: C.modelWhite,
        repeat: [2, 2],
        roughness: 0.8,
      }),
      modelRoof: assetCache.getMaterial('r4-model-roof', () => new THREE.MeshStandardMaterial({
        color: C.modelRoof,
        roughness: 0.75,
      })),
      lakeMat: assetCache.getMaterial('r4-model-lake', () => new THREE.MeshStandardMaterial({
        color: '#306b7a',
        roughness: 0.2,
        metalness: 0.6,
      })),
    }
  }, [])

  const geos = useMemo(() => {
    return {
      plinth: assetCache.getGeometry('r4-ped-plinth', () => new THREE.BoxGeometry(1.7, 0.84, 1.5)),
      goldTrim: assetCache.getGeometry('r4-ped-gold-trim', () => new THREE.BoxGeometry(1.72, 0.015, 1.52)),
      modelBase: assetCache.getGeometry('r4-ped-model-base', () => new THREE.BoxGeometry(1.6, 0.025, 1.4)),
      glassHood: assetCache.getGeometry('r4-ped-glass-hood', () => new THREE.BoxGeometry(1.64, 0.62, 1.44)),
      plaqueBox: assetCache.getGeometry('r4-ped-plaque-box', () => new THREE.BoxGeometry(1.3, 0.2, 0.02)),
      // Pleburan
      plebMain: assetCache.getGeometry('r4-pleb-main', () => new THREE.BoxGeometry(0.55, 0.2, 0.75)),
      plebMainRoof: assetCache.getGeometry('r4-pleb-main-roof', () => new THREE.ConeGeometry(0.38, 0.14, 4)),
      plebWing: assetCache.getGeometry('r4-pleb-wing', () => new THREE.BoxGeometry(0.55, 0.2, 0.65)),
      plebWingRoof: assetCache.getGeometry('r4-pleb-wing-roof', () => new THREE.ConeGeometry(0.36, 0.14, 4)),
      plebCorridor: assetCache.getGeometry('r4-pleb-corridor', () => new THREE.BoxGeometry(0.25, 0.12, 0.2)),
      // Widya Puraya
      wpPodium1: assetCache.getGeometry('r4-wp-podium1', () => new THREE.BoxGeometry(1.1, 0.16, 0.9)),
      wpPodium2: assetCache.getGeometry('r4-wp-podium2', () => new THREE.BoxGeometry(0.85, 0.1, 0.7)),
      wpTower: assetCache.getGeometry('r4-wp-tower', () => new THREE.BoxGeometry(0.26, 0.32, 0.26)),
      wpRoof: assetCache.getGeometry('r4-wp-roof', () => new THREE.ConeGeometry(0.24, 0.18, 4)),
      // RSND
      rsndBlock: assetCache.getGeometry('r4-rsnd-block', () => new THREE.BoxGeometry(0.5, 0.28, 0.8)),
      rsndRoof: assetCache.getGeometry('r4-rsnd-roof', () => new THREE.BoxGeometry(0.42, 0.04, 0.72)),
      lakeWater: assetCache.getGeometry('r4-lake-water', () => new THREE.CylinderGeometry(0.38, 0.38, 0.03, 16)),
      lakeBridge: assetCache.getGeometry('r4-lake-bridge', () => new THREE.BoxGeometry(0.1, 0.02, 0.78)),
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
        onHover?.(title)
      }}
      onPointerOut={() => onHover?.(null)}
    >
      {/* 1. Pedestal Hitam Minimalis */}
      <mesh position={[0, 0.42, 0]} material={mats.blackPlinth} geometry={geos.plinth} />
      {/* Garis Aksen Emas Bawah */}
      <mesh position={[0, 0.845, 0]} material={goldMaterial} geometry={geos.goldTrim} />

      {/* 2. Pelat Dasar Maket Arsitektur */}
      <mesh position={[0, 0.865, 0]} material={mats.modelBase} geometry={geos.modelBase} />

      {/* 3. Maket Arsitektur 3D Berdasarkan Jenis Bangunan */}
      <group position={[0, 0.88, 0]}>
        {modelType === 'pleburan' && (
          <group>
            {/* Bangunan Utama Kiri */}
            <mesh position={[-0.32, 0.1, -0.1]} material={mats.modelWhite} geometry={geos.plebMain} />
            <mesh position={[-0.32, 0.25, -0.1]} rotation={[0, 0, 0]} material={mats.modelRoof} geometry={geos.plebMainRoof} />

            {/* Bangunan Sayap Kanan */}
            <mesh position={[0.32, 0.1, 0.1]} material={mats.modelWhite} geometry={geos.plebWing} />
            <mesh position={[0.32, 0.25, 0.1]} material={mats.modelRoof} geometry={geos.plebWingRoof} />

            {/* Koridor Penghubung */}
            <mesh position={[0, 0.06, 0]} material={mats.modelWhite} geometry={geos.plebCorridor} />
          </group>
        )}

        {modelType === 'widya-puraya' && (
          <group>
            {/* Podium Gedung Rektorat Bertingkat */}
            <mesh position={[0, 0.08, 0]} material={mats.modelWhite} geometry={geos.wpPodium1} />
            <mesh position={[0, 0.2, 0]} material={mats.modelWhite} geometry={geos.wpPodium2} />

            {/* Menara Jam Pusat Ikonik Widya Puraya */}
            <mesh position={[0, 0.38, 0]} material={mats.modelWhite} geometry={geos.wpTower} />
            {/* Atap Limas Emas Khas Widya Puraya */}
            <mesh position={[0, 0.58, 0]} rotation={[0, Math.PI / 4, 0]} material={goldMaterial} geometry={geos.wpRoof} />
          </group>
        )}

        {modelType === 'rsnd-waduk' && (
          <group>
            {/* Blok Rumah Sakit Modern */}
            <mesh position={[-0.35, 0.14, -0.1]} material={mats.modelWhite} geometry={geos.rsndBlock} />
            <mesh position={[-0.35, 0.3, -0.1]} material={mats.modelRoof} geometry={geos.rsndRoof} />

            {/* Danau / Waduk Retensi Undip (Biru Kehijauan Konservasi) */}
            <mesh position={[0.35, 0.02, 0.1]} geometry={geos.lakeWater} material={mats.lakeMat} />
            {/* Jembatan Ikonik Waduk */}
            <mesh position={[0.35, 0.045, 0.1]} geometry={geos.lakeBridge} material={mats.modelWhite} />
          </group>
        )}
      </group>

      {/* 4. Tudung Kaca Kubus Minimalis */}
      <mesh position={[0, 1.18, 0]} material={mats.glass} geometry={geos.glassHood} />

      {/* 5. Plakat Label Tipografi di Kaki Pedestal */}
      <group position={[0, 0.85, 0.76]}>
        <mesh material={mats.blackPlinth} geometry={geos.plaqueBox} />
        <Text position={[0, 0.04, 0.015]} fontSize={0.045} color={isSelected || isHovered ? C.brightGold : C.gold} anchorX="center" anchorY="middle">
          {title}
        </Text>
        <Text position={[0, -0.04, 0.015]} fontSize={0.034} color="#d4cec5" anchorX="center" anchorY="middle">
          {subtitle}
        </Text>
      </group>

      {/* Pendar Lampu LED Dalam Maket (hanya aktif saat di-hover atau di-select) */}
      {(isSelected || isHovered) && (
        <pointLight position={[0, 1.25, 0]} color="#ffe3b0" intensity={3.8} distance={4.0} decay={1.7} />
      )}
    </group>
  )
}

/**
 * GalleryRoom04: Transformasi Total Ruang 04
 * "Architectural Evolution Gallery: Transformasi Kampus Fisik (Pleburan ke Tembalang)"
 * Mengadopsi arsitektur galeri museum kontemporer persis foto referensi:
 * - Plafon kisi-kisi industri modern (*exposed dark mesh grid ceiling*) dengan track spotlights
 * - Lantai kayu ek terang (*light oak flooring*)
 * - Dinding minimalis Warm Greige & Warm Ivory
 * - Pita gambar arsitektur horizontal (*panoramic blueprint ribbon*) di sepanjang dinding
 * - 3 unit meja pedestal maket arsitektur putih di koridor tengah (Pleburan, Widya Puraya, RSND/Waduk)
 * - Dinding Belakang: Masterplan & Garis Waktu Transformasi Kampus Tembalang 212 Hektare
 */
export function GalleryRoom04({
  histories,
  selectedHistoryId,
  hoveredId,
  isMobile = false,
  active = true,
  onSelectHistory,
  onHover,
  onExitRoom,
}: GalleryRoom04Props) {
  const roomW = ROOM_WIDTH
  const roomL = ROOM_LENGTH
  const roomH = ROOM_HEIGHT
  const halfW = ROOM_HALF_WIDTH
  const zFront = ROOM_Z_FRONT
  const zBack = ROOM_Z_BACK

  // Pengelompokan 6 Koleksi Sejarah Transformasi Fisik (kronologis kiri ke kanan)
  const leftExhibits = useMemo(() => {
    const order = ['early-campus-pleburan', 'history-masterplan-tembalang', 'history-groundbreaking-tembalang']
    return order
      .map((id) => histories.find((h) => h.id === id))
      .filter((h): h is HistoryExhibit => Boolean(h))
  }, [histories])
  const rightExhibits = useMemo(
    () => histories.filter((h) => h.id === 'history-widya-puraya' || h.id === 'history-rsnd' || h.id === 'history-waduk-undip'),
    [histories],
  )

  const { gl } = useThree()
  const { isLowQuality, isMediumQuality } = useGraphicsQuality()
  const usePlanarReflection = active && !isMobile && !isLowQuality && !isMediumQuality

  const room04Mats = useMemo(() => createRoom04Materials(), [])
  useEffect(() => {
    return () => {
      disposeRoom04Materials(room04Mats)
    }
  }, [room04Mats])

  useEffect(() => {
    const envTarget = createRoom04EnvMap(gl)
    const envMats = [
      room04Mats.goldPatina,
      room04Mats.goldPlain,
      room04Mats.goldFloorInlay,
      room04Mats.floorBlack,
    ]
    for (const mat of envMats) {
      mat.envMap = envTarget.texture
      mat.envMapIntensity = 0
      mat.needsUpdate = true
    }
    return () => {
      for (const mat of envMats) {
        mat.envMap = null
        mat.envMapIntensity = 1
      }
      envTarget.dispose()
    }
  }, [gl, room04Mats])

  useEffect(() => {
    setRoom04EnvIntensity(room04Mats, active)
  }, [active, room04Mats])

  const mats = useMemo(() => {
    return {
      blueprintRibbon: assetCache.getMaterial('r4-blueprint-ribbon', () => new THREE.MeshStandardMaterial({ color: '#f7f4ed', roughness: 0.7 })),
      navyRibbon: assetCache.getMaterial('r4-navy-ribbon', () => new THREE.MeshStandardMaterial({ color: '#12233d', roughness: 0.72 })),
      finDark: assetCache.getMaterial('r4-fin-dark', () => new THREE.MeshStandardMaterial({ color: '#1a1d24', roughness: 0.45, metalness: 0.65 })),
      benchSeat: assetCache.getMaterial('r4-bench-seat', () => new THREE.MeshStandardMaterial({ color: '#273447', roughness: 0.78 })),
    }
  }, [])

  const geos = useMemo(() => {
    const dimKey = `${roomW}x${roomL}x${roomH}`
    const halfOpen = ARCHWAY_DIMENSIONS.clearWidth / 2
    return {
      floor: assetCache.getGeometry(`r4-floor-${dimKey}`, () => new THREE.PlaneGeometry(roomW, roomL)),
      sideWall: assetCache.getGeometry(`r4-side-wall-${dimKey}`, () => new THREE.PlaneGeometry(roomL, roomH)),
      frontWall: assetCache.getGeometry(`r4-front-wall-${dimKey}`, () => new THREE.PlaneGeometry(roomW, roomH)),
      frontWallCutout: assetCache.getGeometry(`r4-front-wall-cutout-${dimKey}`, () => {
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
      blueprintRibbon: assetCache.getGeometry(`r4-bp-ribbon-${dimKey}`, () => new THREE.BoxGeometry(roomL - 4.0, 2.35, 0.04)),
      navyRibbon: assetCache.getGeometry(`r4-navy-ribbon-geo-${dimKey}`, () => new THREE.BoxGeometry(roomL - 4.4, 0.56, 0.06)),
      floorInlayLong: assetCache.getGeometry(`r4-inlay-long-${dimKey}`, () => new THREE.PlaneGeometry(0.06, 21.5)),
      floorInlayCross: assetCache.getGeometry(`r4-inlay-cross-${dimKey}`, () => new THREE.PlaneGeometry(6.4, 0.06)),
      benchBase: assetCache.getGeometry('r4-bench-base', () => new THREE.BoxGeometry(0.75, 0.34, 2.2)),
      benchSeat: assetCache.getGeometry('r4-bench-seat-geo', () => new THREE.BoxGeometry(0.92, 0.12, 2.4)),
    }
  }, [roomW, roomL, roomH, halfW])

  return (
    <group>
      {/* 1. Lantai Obsidian (+ Pantulan Planar khusus Desktop High saat aktif) + Inlay Garis Emas Promenade */}
      {usePlanarReflection ? (
        <Room04FloorReflection />
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} material={room04Mats.floorBlack} geometry={geos.floor} />
      )}
      {[-3.2, 3.2].map((ix) => (
        <mesh key={`r4-inlay-l-${ix}`} rotation={[-Math.PI / 2, 0, 0]} position={[ix, 0.006, 0]} material={room04Mats.goldPlain} geometry={geos.floorInlayLong} />
      ))}
      {[-10.75, 10.75].map((iz) => (
        <mesh key={`r4-inlay-c-${iz}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, iz]} material={room04Mats.goldPlain} geometry={geos.floorInlayCross} />
      ))}

      {/* 4 Bangku Galeri Kontemporer Rendah di Sayap Koridor */}
      {[-5.4, 5.4].flatMap((bx) =>
        [-3.7, 3.7].map((bz) => (
          <group key={`r4-bench-${bx}-${bz}`} position={[bx, 0, bz]}>
            <mesh position={[0, 0.17, 0]} material={mats.finDark} geometry={geos.benchBase} />
            <mesh position={[0, 0.4, 0]} material={mats.benchSeat} geometry={geos.benchSeat} />
          </group>
        )),
      )}

      {/* 2. Dinding Galeri Klasik (#26323E) */}
      {/* Dinding Kiri */}
      <mesh position={[-halfW, roomH / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={room04Mats.wall} geometry={geos.sideWall} />
      {/* Dinding Kanan */}
      <mesh position={[halfW, roomH / 2, 0]} rotation={[0, -Math.PI / 2, 0]} material={room04Mats.wall} geometry={geos.sideWall} />
      {/* Dinding Depan (Arah Pintu Keluar dengan bukaan lengkung 3.10m x 4.80m) */}
      <mesh position={[0, 0, zFront]} rotation={[0, Math.PI, 0]} material={room04Mats.wall} geometry={geos.frontWallCutout} />

      {/* Sconce Modern Paralel di Dinding Kiri & Kanan */}
      {[-1, 1].map((side) =>
        COLONNADE_Z_POSITIONS.map((fz) => (
          <HeritageWallSconce
            key={`r4-sconce-${side}-${fz}`}
            position={[side * (halfW - 0.02), 2.95, fz]}
            rotationY={side === -1 ? Math.PI / 2 : -Math.PI / 2}
            variant="modern"
            isMobile={isMobile}
          />
        )),
      )}

      {/* 3. DINDING BELAKANG: Papan Persegi Panjang Menempel Dinding Ruang Widya Puraya */}
      <group position={[0, 0, zBack]}>
        <mesh position={[0, roomH / 2, 0]} material={room04Mats.wall} geometry={geos.frontWall} />

        <RoomIntroBoard
          roomId="pembangunan-kampus"
          position={[0, 3.65, 0.08]}
          width={10.2}
          height={2.6}
          wallTheme="architectural-slate"
          isMobile={isMobile}
        />
      </group>

      {/* 4. Pita Panel Arsitektur Horizontal (Panoramic Blueprint Ribbon 24m) di Dinding Kiri & Kanan */}
      <mesh position={[-halfW + 0.08, 2.55, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.blueprintRibbon} geometry={geos.blueprintRibbon} />
      <mesh position={[halfW - 0.08, 2.55, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.blueprintRibbon} geometry={geos.blueprintRibbon} />

      {/* 5. Koleksi Pameran Dinding Kiri (Pleburan s.d. Peletakan Batu Pertama) */}
      <group>
        <group position={[-halfW + 0.35, 4.55, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh material={mats.navyRibbon} geometry={geos.navyRibbon} />
          <Text position={[0, 0, 0.045]} fontSize={0.25} color={C.gold} anchorX="center" anchorY="middle">
            DOKUMENTASI KAMPUS PLEBURAN &amp; PERINTISAN TEMBALANG (1969–1990)
          </Text>
        </group>

        {leftExhibits.map((item, idx) => {
          const itemZ = 8.0 - idx * 8.0
          return (
            <group key={item.id}>
              <SalonItem
                config={{
                  exhibitId: item.id,
                  z: itemZ,
                  y: 2.55,
                  width: 2.2,
                  height: 1.65,
                  frameColor: C.gold,
                }}
                exhibit={item}
                position={[-halfW + 0.14, 2.55, itemZ]}
                rotationY={Math.PI / 2}
                isSelected={selectedHistoryId === item.id}
                isHovered={hoveredId === item.id}
                isMobile={isMobile}
                frameMaterial={room04Mats.goldPlain}
                onSelect={onSelectHistory}
                onHover={onHover}
              />
            </group>
          )
        })}
      </group>

      {/* 6. Koleksi Pameran Dinding Kanan (Widya Puraya s.d. Waduk) */}
      <group>
        <group position={[halfW - 0.35, 4.55, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh material={mats.navyRibbon} geometry={geos.navyRibbon} />
          <Text position={[0, 0, 0.045]} fontSize={0.23} color={C.gold} anchorX="center" anchorY="middle">
            TRANSFORMASI FISIK MODERN &amp; FASILITAS TERPADU TEMBALANG (1993–SEKARANG)
          </Text>
        </group>

        {rightExhibits.map((item, idx) => {
          const itemZ = -8.0 + idx * 8.0
          return (
            <group key={item.id}>
              <SalonItem
                config={{
                  exhibitId: item.id,
                  z: itemZ,
                  y: 2.55,
                  width: 2.2,
                  height: 1.65,
                  frameColor: C.gold,
                }}
                exhibit={item}
                position={[halfW - 0.14, 2.55, itemZ]}
                rotationY={-Math.PI / 2}
                isSelected={selectedHistoryId === item.id}
                isHovered={hoveredId === item.id}
                isMobile={isMobile}
                frameMaterial={room04Mats.goldPlain}
                onSelect={onSelectHistory}
                onHover={onHover}
              />
            </group>
          )
        })}
      </group>

      {/* 7. TRIO MAKET ARSITEKTUR KAMPUS UNDIP SEPANJANG PROMENADE TENGAH */}
      <group position={[0, 0, 7.4]} scale={1.15}>
        <ArchitecturalMaquettePedestal
          position={[0, 0, 0]}
          rotationY={0}
          title="MAKET KAMPUS PLEBURAN (1969)"
          subtitle="Cikal Bakal Kampus Awal Fakultas & Rektorat Lama"
          modelType="pleburan"
          goldMaterial={room04Mats.goldPlain}
          isSelected={selectedHistoryId === 'early-campus-pleburan'}
          isHovered={hoveredId === 'MAKET KAMPUS PLEBURAN (1969)'}
          onClick={() => {
            const ex = histories.find((h) => h.id === 'early-campus-pleburan')
            if (ex) onSelectHistory(ex)
          }}
          onHover={onHover}
        />
      </group>

      <group position={[0, 0, 0]} scale={1.5}>
        <ArchitecturalMaquettePedestal
          position={[0, 0, 0]}
          rotationY={0}
          title="MAKET IKONIK: WIDYA PURAYA (1993)"
          subtitle="Ikon Menara Jam & Pusat Administrasi Kampus Tembalang"
          modelType="widya-puraya"
          goldMaterial={room04Mats.goldPlain}
          isSelected={selectedHistoryId === 'history-widya-puraya'}
          isHovered={hoveredId === 'MAKET IKONIK: WIDYA PURAYA (1993)'}
          onClick={() => {
            const ex = histories.find((h) => h.id === 'history-widya-puraya')
            if (ex) onSelectHistory(ex)
          }}
          onHover={onHover}
        />
      </group>

      <group position={[0, 0, -7.4]} scale={1.15}>
        <ArchitecturalMaquettePedestal
          position={[0, 0, 0]}
          rotationY={0}
          title="MAKET RSND & WADUK KONSERVASI"
          subtitle="Fasilitas Kesehatan Modern & Sabuk Hijau Eco-Campus"
          modelType="rsnd-waduk"
          goldMaterial={room04Mats.goldPlain}
          isSelected={selectedHistoryId === 'history-rsnd'}
          isHovered={hoveredId === 'MAKET RSND & WADUK KONSERVASI'}
          onClick={() => {
            const ex = histories.find((h) => h.id === 'history-rsnd')
            if (ex) onSelectHistory(ex)
          }}
          onHover={onHover}
        />
      </group>

      {/* 8. Arsitektur Klasik Ruang 4 (Colonnade, Entablatur, Drum, Plafon Berlubang, Kubah & Oculus, Cincin Lantai, Baseboard) */}
      <Room04Architecture materials={room04Mats} />

      {/* 9. Pintu Keluar ke Base Zone (disembunyikan saat preview Atrium agar daun pintu tidak menghalangi kaca) */}
      {active && (
        <PortalDoor
          id="exit-to-base-zone-04"
          doorNumber="KELUAR"
          title="Kembali ke Aula Utama"
          position={[0, 0, zFront - 0.04]}
          rotationY={Math.PI}
          isHovered={hoveredId === 'exit-to-base-zone-04'}
          onSelect={onExitRoom}
          onHover={onHover}
          variant="exit"
        />
      )}

      {/* 10. Pencahayaan & Atmosfer Ruang 4 (aktif hanya saat berada di dalam Ruang 4) */}
      <Room04Lighting active={active} isMobile={isMobile} />
      <Room04Atmosphere active={active} isMobile={isMobile} />
    </group>
  )
}
