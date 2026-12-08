import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import type { Founder } from './data/exhibits'
import { assetCache } from './cache'

interface RectorPrasastiPodiumProps {
  founder: Founder
  position: [number, number, number]
  rotationY?: number
  isHovered?: boolean
  onSelect: (founder: Founder, source?: ThreeEvent<MouseEvent> | THREE.Object3D | null) => void
  onHover: (id: string | null) => void
}

/**
 * RectorPrasastiPodium — Podium Prasasti Kayu Klasik + Buku Besar Terbuka
 * Diletakkan di bawah/depan masing-masing potret rektor di Ruangan 3.
 * Menggunakan shared geometry dan shared material dari assetCache agar ringan untuk 14 instance.
 */
export function RectorPrasastiPodium({
  founder,
  position,
  rotationY = 0,
  isHovered = false,
  onSelect,
  onHover,
}: RectorPrasastiPodiumProps) {
  const hoverKey = `book-podium-${founder.id}`
  const bookFocusRef = useRef<THREE.Group>(null)

  const mats = useMemo(() => {
    return {
      classicWood: assetCache.getPBRMaterial('r3-podium-classic-wood', 'wood-dark', {
        color: '#6b472f',
        repeat: [2, 2],
        roughness: 0.46,
        metalness: 0.04,
        normalScale: 0.4,
        envMapIntensity: 0.45,
      }),
      goldTrim: assetCache.getMaterial(
        'r3-podium-gold-trim',
        () => new THREE.MeshStandardMaterial({ color: '#c49e54', roughness: 0.36, metalness: 0.82 }),
      ),
      goldHighlight: assetCache.getMaterial(
        'r3-podium-gold-hover',
        () =>
          new THREE.MeshStandardMaterial({
            color: '#e5c16c',
            emissive: '#8f6922',
            emissiveIntensity: 0.35,
            roughness: 0.3,
            metalness: 0.86,
          }),
      ),
      leatherCover: assetCache.getMaterial(
        'r3-book-leather-cover',
        () => new THREE.MeshStandardMaterial({ color: '#3b2114', roughness: 0.72, metalness: 0.05 }),
      ),
      parchment: assetCache.getMaterial(
        'r3-book-parchment',
        () => new THREE.MeshStandardMaterial({ color: '#f4ebd9', roughness: 0.88, metalness: 0.0 }),
      ),
      pageEdge: assetCache.getMaterial(
        'r3-book-page-edge',
        () => new THREE.MeshStandardMaterial({ color: '#d8c7a8', roughness: 0.75, metalness: 0.08 }),
      ),
    }
  }, [])

  const geos = useMemo(() => {
    return {
      baseStep1: assetCache.getGeometry('r3-pod-base1', () => new THREE.BoxGeometry(0.92, 0.09, 0.68)),
      baseStep2: assetCache.getGeometry('r3-pod-base2', () => new THREE.BoxGeometry(0.76, 0.08, 0.56)),
      column: assetCache.getGeometry('r3-pod-col', () => new THREE.BoxGeometry(0.46, 0.78, 0.36)),
      columnTrim: assetCache.getGeometry('r3-pod-col-trim', () => new THREE.BoxGeometry(0.5, 0.035, 0.4)),
      deskTop: assetCache.getGeometry('r3-pod-desk', () => new THREE.BoxGeometry(0.86, 0.06, 0.56)),
      deskTrim: assetCache.getGeometry('r3-pod-desk-trim', () => new THREE.BoxGeometry(0.9, 0.025, 0.6)),
      bookCover: assetCache.getGeometry('r3-book-cover', () => new THREE.BoxGeometry(0.74, 0.024, 0.46)),
      bookSpine: assetCache.getGeometry('r3-book-spine', () => new THREE.CylinderGeometry(0.024, 0.024, 0.46, 12)),
      pageBlock: assetCache.getGeometry('r3-book-block', () => new THREE.BoxGeometry(0.34, 0.042, 0.42)),
      pageSheet: assetCache.getGeometry('r3-book-sheet', () => new THREE.PlaneGeometry(0.33, 0.41)),
    }
  }, [])

  const activeTrim = isHovered ? mats.goldHighlight : mats.goldTrim

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover(hoverKey)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        onHover(null)
      }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(founder, bookFocusRef.current ?? e)
      }}
    >
      {/* 1. Alas Prasasti Kayu Klasik Bertingkat */}
      <mesh position={[0, 0.045, 0]} material={mats.classicWood} geometry={geos.baseStep1} receiveShadow />
      <mesh position={[0, 0.13, 0]} material={mats.classicWood} geometry={geos.baseStep2} receiveShadow />

      {/* 2. Badan Tiang Podium Kayu Klasik & List Emas */}
      <mesh position={[0, 0.56, 0]} material={mats.classicWood} geometry={geos.column} castShadow receiveShadow />
      <mesh position={[0, 0.2, 0]} material={activeTrim} geometry={geos.columnTrim} />
      <mesh position={[0, 0.92, 0]} material={activeTrim} geometry={geos.columnTrim} />

      {/* 3. Meja Baca Miring + Buku Besar Terbuka */}
      <group position={[0, 0.99, 0.02]} rotation={[0.38, 0, 0]}>
        <mesh material={mats.classicWood} geometry={geos.deskTop} castShadow receiveShadow />
        <mesh position={[0, -0.02, 0]} material={activeTrim} geometry={geos.deskTrim} />

        {/* Buku Besar Terbuka di Atas Podium (Target Camera Focus) */}
        <group
          ref={bookFocusRef}
          position={[0, 0.042, 0]}
          userData={{
            focusLocalOffset: [0, 0.68, 0.52],
            focusLookAtOffset: [0, 0.02, 0],
          }}
        >
          {/* Sampul Kulit Cokelat Tua */}
          <mesh material={mats.leatherCover} geometry={geos.bookCover} castShadow />
          {/* Punggung Buku Tengah */}
          <mesh position={[0, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.leatherCover} geometry={geos.bookSpine} />

          {/* Halaman Kiri (Sedikit Miring ke Dalam) */}
          <group position={[-0.18, 0.032, 0]} rotation={[0, 0, -0.06]}>
            <mesh material={mats.pageEdge} geometry={geos.pageBlock} />
            <mesh position={[0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.parchment} geometry={geos.pageSheet} />
            <Text
              position={[0, 0.025, -0.06]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.024}
              maxWidth={0.28}
              textAlign="center"
              color="#1b2638"
              anchorX="center"
              anchorY="middle"
            >
              ARSIP REKTORAT
            </Text>
            <Text
              position={[0, 0.025, 0.03]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.022}
              maxWidth={0.28}
              textAlign="center"
              color="#4a3525"
              anchorX="center"
              anchorY="middle"
            >
              {founder.years}
            </Text>
          </group>

          {/* Halaman Kanan (Sedikit Miring ke Dalam) */}
          <group position={[0.18, 0.032, 0]} rotation={[0, 0, 0.06]}>
            <mesh material={mats.pageEdge} geometry={geos.pageBlock} />
            <mesh position={[0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.parchment} geometry={geos.pageSheet} />
            <Text
              position={[0, 0.025, -0.04]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.023}
              maxWidth={0.28}
              textAlign="center"
              color="#1b2638"
              anchorX="center"
              anchorY="middle"
            >
              {founder.name}
            </Text>
            <Text
              position={[0, 0.025, 0.1]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.018}
              maxWidth={0.28}
              textAlign="center"
              color="#8c6223"
              anchorX="center"
              anchorY="middle"
            >
              Klik untuk membaca sejarah
            </Text>
          </group>
        </group>
      </group>
    </group>
  )
}
