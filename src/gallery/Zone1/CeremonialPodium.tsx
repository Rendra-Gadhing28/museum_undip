import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { CeremonialPodiumProps } from './types'
import { museumAudio } from '../audio'
const UNDIP_PROFILE_VIDEO_URL = '/video/undip-profile.mp4'
// Sumber asli sudah 960x540 @ 399 kbps (12.72 MB); pakai URL yang sama agar tidak ada request 404
const UNDIP_PROFILE_VIDEO_720_URL = UNDIP_PROFILE_VIDEO_URL
const UNDIP_PROFILE_POSTER_URL = '/video/undip-profile-poster.webp'
import {
  createIndonesianFlagTexture,
  createUndipFlagTexture,
  createUndipWallTypographyTexture,
  createOfficialUndipLogoTexture,
} from './textures'
import { HALL } from './layout'
import { assetCache } from './cache'
import { MaterialLibrary, useGraphicsQuality } from '../graphics'

const TV_AUDIO_MAX_RANGE_METERS = 20
const _tvAudioWorldPos = new THREE.Vector3()

/**
 * Modern Architectural LED Ring Pendant Chandelier
 * Securely anchored to the grand ceiling surface (HALL.height = 14.5m)
 * with continuous brass aircraft suspension cables and architectural ceiling canopy,
 * eliminating any mid-air floating appearance.
 */
function LedRingPendantChandelier({
  position,
  isMobile: _isMobile = false,
}: {
  position: [number, number, number]
  isMobile?: boolean
}) {
  // Distance from chandelier ring to grand atrium ceiling (HALL.height = 14.5m)
  // Ensures cables and canopy plate firmly anchor into the ceiling instead of floating in mid-air.
  const ceilingDist = HALL.height - position[1]

  return (
    <group position={position}>
      {/* 4 Continuous Brass Aircraft Suspension Cables reaching the ceiling flush */}
      {[-0.95, 0.95].map((cx, ci) =>
        [-0.75, 0.75].map((cz, czi) => (
          <group key={`wire-${ci}-${czi}`}>
            {/* Cable spanning full 4.0m to ceiling */}
            <mesh position={[cx, ceilingDist / 2, cz]}>
              <cylinderGeometry args={[0.0035, 0.0035, ceilingDist, 8]} />
              <meshStandardMaterial color="#c5a059" metalness={0.9} roughness={0.2} />
            </mesh>
            {/* Ceiling Cable Tensioner / Anchor Stud */}
            <mesh position={[cx, ceilingDist - 0.02, cz]}>
              <cylinderGeometry args={[0.016, 0.016, 0.04, 12]} />
              <meshStandardMaterial color="#c5a059" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
        )),
      )}

      {/* Central Structural Downrod / Power Conduit running to ceiling */}
      <mesh position={[0, ceilingDist / 2, 0]}>
        <cylinderGeometry args={[0.01, 0.01, ceilingDist, 16]} />
        <meshStandardMaterial color="#c5a059" metalness={0.88} roughness={0.25} />
      </mesh>

      {/* Grand Ceiling Mounting Canopy Rose (Anchored flush against the ceiling at y=4.0) */}
      <group position={[0, ceilingDist - 0.02, 0]}>
        {/* Main Architectural Canopy Plate */}
        <mesh>
          <cylinderGeometry args={[0.38, 0.38, 0.05, 32]} />
          <meshStandardMaterial color="#c5a059" metalness={0.88} roughness={0.25} />
        </mesh>
        {/* Ceiling Trim Bezel */}
        <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.36, 0.44, 32]} />
          <meshStandardMaterial color="#d4af37" metalness={0.92} roughness={0.2} />
        </mesh>
        {/* Center Cable Hub Coupler */}
        <mesh position={[0, -0.04, 0]}>
          <cylinderGeometry args={[0.06, 0.08, 0.06, 24]} />
          <meshStandardMaterial color="#c5a059" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Outer Ring Torus (Diameter ~2.6m) */}
      <group position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        {/* Outer Brushed Brass Casing */}
        <mesh>
          <torusGeometry args={[1.3, 0.026, 12, 32]} />
          <meshStandardMaterial color="#c5a059" metalness={0.88} roughness={0.22} />
        </mesh>
        {/* Outer Warm Cream LED Diffuser Ring */}
        <mesh position={[0, 0, 0.012]}>
          <torusGeometry args={[1.3, 0.016, 12, 32]} />
          <meshStandardMaterial
            color="#fffdf8"
            emissive="#fff6e8"
            emissiveIntensity={1.8}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Inner Ring Torus (Diameter ~1.6m) */}
      <group position={[0, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
        {/* Inner Brushed Brass Casing */}
        <mesh>
          <torusGeometry args={[0.8, 0.022, 12, 28]} />
          <meshStandardMaterial color="#c5a059" metalness={0.88} roughness={0.22} />
        </mesh>
        {/* Inner Warm Cream LED Diffuser Ring */}
        <mesh position={[0, 0, 0.012]}>
          <torusGeometry args={[0.8, 0.014, 12, 28]} />
          <meshStandardMaterial
            color="#fffdf8"
            emissive="#fff6e8"
            emissiveIntensity={1.8}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Soft Warm Ivory Downward Illumination removed for lightweight ambient lighting */}
    </group>
  )
}

/**
 * Static Curved Fabric Flag Component (Lightweight, Zero Animation Overhead)
 * Pre-computes smooth draped folds once with useMemo. Zero CPU load during render loop.
 */
interface StaticFlagProps {
  position: [number, number, number]
  width?: number
  height?: number
  texture?: THREE.Texture | null
}

function StaticCurvedFlag({
  position,
  width = 1.08,
  height = 0.72,
  texture,
}: StaticFlagProps) {
  const geom = useMemo(() => {
    const g = new THREE.PlaneGeometry(width, height, 24, 14)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i)
      const v = pos.getY(i)
      const factor = Math.max(0, (u + width / 2) / width)
      const wave =
        Math.sin(factor * Math.PI * 2.2) * 0.065 * factor +
        Math.sin(factor * Math.PI * 1.4 + v * 1.8) * 0.025 * factor
      pos.setZ(i, wave)
    }
    g.computeVertexNormals()
    return g
  }, [width, height])

  return (
    <mesh position={position} geometry={geom}>
      <meshStandardMaterial
        map={texture}
        roughness={0.72}
        metalness={0.04}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

/**
 * Universitas Diponegoro Ceremonial Dais & Stage Installation
 * Features:
 * 1. Royal Navy Blue architectural wall (#142e56) with gilded wainscoting and pilasters.
 * 2. Golden Garuda Pancasila sculpture at the top center.
 * 3. Official framed portraits of President & Vice-President flanking Garuda.
 * 4. Official Shield Logo of Universitas Diponegoro & "UNIVERSITAS DIPONEGORO" 3D title.
 * 5. Monumental Black & Gold Prasasti Pendirian & Peresmian Universitas Diponegoro.
 * 6. Naturally waving ceremonial flags (Indonesia & Pataka Undip) fluttering in the air.
 * 7. Carved teakwood ceremonial podium (without glitchy blue board) on 2-tier dais.
 */
export function CeremonialPodium({
  position,
  isSelected: _isSelected,
  isHovered: _isHovered,
  isMobile = false,
  showBoardVideo = false,
  isVideoPaused = false,
  hideBackdrop = false,
  hidePendant = false,
  onSelect: _onSelect,
  onHover: _onHover,
  onSelectPrasasti: _onSelectPrasasti,
}: CeremonialPodiumProps & {
  hideBackdrop?: boolean
  hidePendant?: boolean
  isVideoPaused?: boolean
}) {
  const { quality } = useGraphicsQuality()
  const [videoTexture, setVideoTexture] = useState<THREE.VideoTexture | null>(null)
  const [posterTexture, setPosterTexture] = useState<THREE.Texture | null>(null)
  const videoElRef = useRef<HTMLVideoElement | null>(null)
  const tvScreenRef = useRef<THREE.Mesh | null>(null)
  const audioUnlockedRef = useRef(false)

  useEffect(() => {
    if (!showBoardVideo) return
    const cached = assetCache.loadExternalTexture(
      UNDIP_PROFILE_POSTER_URL,
      (tex) => setPosterTexture(tex),
      true,
    )
    if (cached) setPosterTexture(cached)
  }, [showBoardVideo])

  // Buat elemen <video> dan autoplay saat berada di Aula Utama pada tier Mid/High
  useEffect(() => {
    if (!showBoardVideo || quality === 'low') {
      return
    }

    const video = document.createElement('video')
    const preferredSrc =
      quality === 'medium' ? UNDIP_PROFILE_VIDEO_720_URL : UNDIP_PROFILE_VIDEO_URL
    let triedFallback = preferredSrc === UNDIP_PROFILE_VIDEO_URL
    video.src = preferredSrc
    video.poster = UNDIP_PROFILE_POSTER_URL
    video.preload = 'none'
    video.muted = true
    video.defaultMuted = true
    video.volume = 0
    video.loop = true
    video.playsInline = true
    video.crossOrigin = 'anonymous'
    videoElRef.current = video

    const tryUnmuteOnGesture = () => {
      audioUnlockedRef.current = true
      if (!museumAudio.isMuted() && videoElRef.current === video) {
        video.muted = false
      }
    }
    window.addEventListener('pointerdown', tryUnmuteOnGesture, { once: true })
    window.addEventListener('keydown', tryUnmuteOnGesture, { once: true })

    const unsubscribeAudio = museumAudio.subscribe((isMuted) => {
      if (videoElRef.current === video) {
        video.muted = isMuted || !audioUnlockedRef.current
      }
    })

    const handleError = () => {
      if (!triedFallback) {
        triedFallback = true
        video.src = UNDIP_PROFILE_VIDEO_URL
        void video.play().catch(() => {})
      }
    }
    video.addEventListener('error', handleError)

    const tex = new THREE.VideoTexture(video)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.generateMipmaps = false

    setVideoTexture(tex)

    if (!isVideoPaused && !document.hidden) {
      void video.play().catch(() => {})
    }

    return () => {
      window.removeEventListener('pointerdown', tryUnmuteOnGesture)
      window.removeEventListener('keydown', tryUnmuteOnGesture)
      unsubscribeAudio()
      video.removeEventListener('error', handleError)
      videoElRef.current = null
      video.pause()
      video.removeAttribute('src')
      video.load()
      tex.dispose()
      setVideoTexture(null)
    }
  }, [showBoardVideo, quality])

  useEffect(() => {
    const syncPause = () => {
      const video = videoElRef.current
      if (!video || !showBoardVideo) return
      if (isVideoPaused || document.hidden) {
        video.pause()
      } else {
        void video.play().catch(() => {})
      }
    }
    syncPause()
    document.addEventListener('visibilitychange', syncPause)
    return () => document.removeEventListener('visibilitychange', syncPause)
  }, [isVideoPaused, showBoardVideo])

  // Spatial audio attenuation for Papan TV UNDIP (max range 20m)
  useFrame(({ camera }) => {
    const video = videoElRef.current
    if (!video || !showBoardVideo || quality === 'low') return

    if (isVideoPaused || document.hidden || museumAudio.isMuted()) {
      if (video.volume !== 0) video.volume = 0
      if (!video.muted) video.muted = true
      return
    }

    if (tvScreenRef.current) {
      tvScreenRef.current.getWorldPosition(_tvAudioWorldPos)
    } else {
      _tvAudioWorldPos.set(position[0], position[1] + 2.2, position[2] + 0.24)
    }

    const dist = camera.position.distanceTo(_tvAudioWorldPos)
    if (dist >= TV_AUDIO_MAX_RANGE_METERS) {
      if (video.volume !== 0) video.volume = 0
      return
    }

    if (audioUnlockedRef.current && video.muted) {
      video.muted = false
    }

    const norm = THREE.MathUtils.clamp(1 - dist / TV_AUDIO_MAX_RANGE_METERS, 0, 1)
    const targetVolume = Math.pow(norm, 1.5)
    if (Math.abs(video.volume - targetVolume) > 0.01) {
      video.volume = targetVolume
    }
  })
  const wallTitleTexture = useMemo(() => createUndipWallTypographyTexture(), [])
  const indoFlagTexture = useMemo(() => createIndonesianFlagTexture(), [])
  const undipFlagTexture = useMemo(() => createUndipFlagTexture(), [])

  // Load the official Undip shield logo from the user's reference photo (auto-cleaned background)
  const officialLogoTexture = useMemo(() => createOfficialUndipLogoTexture(), [])

  const baseMaterials = useMemo(() => {
    return {
      marbleBoard: assetCache.getPBRMaterial(
        'pod-marble005-board',
        'marble-undip',
        {
          color: '#ffffff',
          repeat: [2, 1],
          roughness: 0.62,
          metalness: 0.02,
          normalScale: 0.35,
          envMapIntensity: 0.4,
        },
      ),
      futuristicWood: assetCache.getPBRMaterial(
        'pod-wood-frame-light-v4',
        'wood-light',
        {
          color: '#ffffff', // Kayu cerah Wood026 untuk papan Undip
          repeat: [4, 2],
          roughness: 0.38,
          metalness: 0.05,
          normalScale: 0.5,
        },
      ),
      woodSlat: assetCache.getPBRMaterial(
        'pod-wood-slat-light-v4',
        'wood-light',
        {
          color: '#ffffff', // Kayu cerah Wood026 untuk papan Undip
          repeat: [1, 4],
          roughness: 0.40,
          metalness: 0.05,
          normalScale: 0.5,
        },
      ),
      warmCoveLightGlow: assetCache.getMaterial(
        'pod-warm-cove-glow',
        () =>
          new THREE.MeshStandardMaterial({
            color: '#ffe082',
            emissive: '#ff9800',
            emissiveIntensity: 0.95,
            roughness: 0.35,
            metalness: 0.05,
          }),
      ),
      teakWood: assetCache.getPBRMaterial(
        'pod-wood-frame-dark-v3',
        'wood-dark',
        {
          color: '#ffffff',
          repeat: [4, 2],
          roughness: 0.42,
        },
      ),
      darkTeakCarved: assetCache.getPBRMaterial(
        'pod-wood-carved-dark-v3',
        'wood-dark',
        {
          color: '#ffffff',
          repeat: [2, 2],
          roughness: 0.45,
        },
      ),
      navyWallPanel: assetCache.getPBRMaterial(
        'pod-cobalt-velvet-wall-v1',
        'fabric-velvet',
        {
          color: '#3c72c4', // Biru kobalt lebih cerah
          repeat: [12, 6],
          roughness: 0.85,
          metalness: 0.04,
          normalScale: 0.45,
        },
      ),
      navyPanel: assetCache.getPBRMaterial(
        'pod-cobalt-velvet-panel-v1',
        'fabric-velvet',
        {
          color: '#3c72c4',
          repeat: [6, 4],
          roughness: 0.85,
          metalness: 0.04,
          normalScale: 0.35,
        },
      ),
      goldTrim: assetCache.getPBRMaterial(
        'pod-gold-metal-pbr',
        'metal-gold',
        {
          color: '#ffffff',
          roughness: 0.28,
          metalness: 0.88,
        },
      ),
      goldBright: assetCache.getPBRMaterial(
        'pod-gold-bright-metal-pbr',
        'metal-gold',
        {
          color: '#ffffff',
          roughness: 0.22,
          metalness: 0.92,
        },
      ),
      blackGranite: assetCache.getMaterial(
        'pod-black-granite',
        () =>
          new THREE.MeshStandardMaterial({
            color: '#0e1117',
            roughness: 0.2,
            metalness: 0.3,
          }),
      ),
      redVelvet: MaterialLibrary.royalVelvet('#8b151b'),
      goldBrass: MaterialLibrary.antiqueBrass(false),
      leatherBlotter: assetCache.getMaterial(
        'pod-leather-blotter',
        () =>
          new THREE.MeshStandardMaterial({
            color: '#1c140d',
            roughness: 0.7,
            metalness: 0.1,
          }),
      ),
      parchment: MaterialLibrary.parchmentPaper('#f4ecd8'),
      microphoneChrome: assetCache.getMaterial(
        'pod-mic-chrome',
        () =>
          new THREE.MeshStandardMaterial({
            color: '#e2e8f0',
            roughness: 0.2,
            metalness: 0.9,
          }),
      ),
    }
  }, [])

  const materials = baseMaterials

  const halfW = HALL.halfWidth
  const height = HALL.height
  const backWallZ = HALL.zBack - position[2] // relative to podium group

  return (
    <group position={position}>
      {/* ============================================================
          1. BACK FOCAL WALL ARCHITECTURE & WAINSCOTING (Royal Navy)
          ============================================================ */}
      <group position={[0, height / 2, backWallZ + 0.05]}>
        {!hideBackdrop && (
          <>
            {/* Navy Wall Wainscoting Panel Frame */}
        <mesh position={[0, 0, 0.02]} receiveShadow>
          <boxGeometry args={[halfW * 2 - 0.2, height - 0.4, 0.04]} />
          <primitive object={materials.navyWallPanel} attach="material" />
        </mesh>

        {/* Lower Wainscot Dado Rail (Teak & Gold) */}
        <mesh position={[0, -height / 2 + 1.15, 0.05]}>
          <boxGeometry args={[halfW * 2 - 0.1, 0.12, 0.05]} />
          <primitive object={materials.teakWood} attach="material" />
        </mesh>
        <mesh position={[0, -height / 2 + 1.22, 0.07]}>
          <boxGeometry args={[halfW * 2 - 0.1, 0.03, 0.03]} />
          <primitive object={materials.goldTrim} attach="material" />
        </mesh>

        {/* Upper Cornice Gold Molding */}
        <mesh position={[0, height / 2 - 0.25, 0.05]}>
          <boxGeometry args={[halfW * 2 - 0.1, 0.14, 0.06]} />
          <primitive object={materials.goldTrim} attach="material" />
        </mesh>

        {/* ============================================================
            INDIRECT LINEAR LIGHTING & RECESSED LED DOWNLIGHTS (CEILING CORNICE)
            "pakaikan lampu downlight soft warm cream, Recessed LED Downlight... Indirect Linear Lighting"
            ============================================================ */}
        {/* Top Indirect Linear Lighting Cove Strip (Washing upper wall & ceiling) */}
        <mesh position={[0, height / 2 - 0.18, 0.09]}>
          <boxGeometry args={[halfW * 2 - 0.4, 0.04, 0.04]} />
          <meshStandardMaterial
            color="#fff8ec"
            emissive="#ffeacc"
            emissiveIntensity={1.2}
            roughness={0.2}
          />
        </mesh>

        {/* Recessed Architectural LED Downlight Can Fixtures along the back ceiling */}
        {[-5.0, -3.2, -1.5, 0, 1.5, 3.2, 5.0].map((rx, ri) => (
          <group key={`recessed-can-${ri}`} position={[rx, height / 2 - 0.14, 0.35]}>
            {/* Outer Canister Bezel Ring */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.18, 0.18, 0.06, 14]} />
              <primitive object={materials.goldTrim} attach="material" />
            </mesh>
            {/* Frosted Warm Cream LED Diode Lens */}
            <mesh position={[0, -0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.13, 0.13, 0.02, 14]} />
              <meshStandardMaterial
                color="#fffcf5"
                emissive="#ffedd0"
                emissiveIntensity={1.6}
                roughness={0.25}
              />
            </mesh>
          </group>
        ))}

        {/* Left & Right Flanking Gold Pilasters */}
        {[-halfW + 0.06, halfW - 0.06].map((cx, ci) => (
          <mesh key={ci} position={[cx, 0, 0.03]}>
            <boxGeometry args={[0.16, height, 0.08]} />
            <primitive object={materials.goldTrim} attach="material" />
          </mesh>
        ))}

        {/* Interior Gold Pilasters Framing the Center Dais */}
        {[-5.1, 5.1].map((px, pi) => (
          <group key={`pila-${pi}`} position={[px, 0, 0.03]}>
            <mesh>
              <boxGeometry args={[0.14, height - 0.5, 0.04]} />
              <primitive object={materials.goldTrim} attach="material" />
            </mesh>
            <mesh position={[0, height / 2 - 0.4, 0.02]}>
              <boxGeometry args={[0.22, 0.15, 0.06]} />
              <primitive object={materials.goldBright} attach="material" />
            </mesh>
            <mesh position={[0, -height / 2 + 0.35, 0.02]}>
              <boxGeometry args={[0.22, 0.15, 0.06]} />
              <primitive object={materials.goldBright} attach="material" />
            </mesh>
          </group>
        ))}
          </>
        )}

        {/* ============================================================
            LAYER 1 (BASE BACKGROUND): DEEP ROYAL NAVY BLUE WALL
            (Navy wall paneling spans the entire background at z=0.02)
            ============================================================ */}

        {/* ============================================================
            LAYER 2: FUTURISTIC ARCHITECTURAL TIMBER & WOOD SLAT FEATURE
            (Diposisikan di Mezzanine Lantai 2: Y = 2.8m di atas relasi dinding)
            ============================================================ */}
        <group position={[0, 2.20, 0.07]}>
          {/* Backing kayu dihilangkan: video selebar 16m langsung di dinding, gap ke tepi nave */}

          {/* Modern Architectural Vertical Linear Light Droplets */}
          {[-9.5, -9.15, 9.15, 9.5].map((lx, li) => (
            <mesh key={`v-glow-${li}`} position={[lx, 0.9 - (li % 2) * 0.35, 0.065]}>
              <cylinderGeometry args={[0.014, 0.014, 1.4 + (li % 2) * 0.35, 12]} />
              <primitive object={materials.warmCoveLightGlow} attach="material" />
            </mesh>
          ))}

          {/* ============================================================
              LED OREN FAJAR EMAS: MENGELILINGI BINGKAI MONUMEN
              ============================================================ */}
          {/* Top LED Strip */}
          <mesh position={[0, 2.94, 0.08]}>
            <boxGeometry args={[16.3, 0.06, 0.05]} />
            <meshStandardMaterial color="#ffcc66" emissive="#ff8c1a" emissiveIntensity={1.35} roughness={0.2} />
          </mesh>
          {/* Bottom LED Strip */}
          <mesh position={[0, -2.94, 0.08]}>
            <boxGeometry args={[16.3, 0.06, 0.05]} />
            <meshStandardMaterial color="#ffcc66" emissive="#ff8c1a" emissiveIntensity={1.35} roughness={0.2} />
          </mesh>
          {/* Left LED Strip */}
          <mesh position={[-7.94, 0, 0.08]}>
            <boxGeometry args={[0.06, 5.6, 0.05]} />
            <meshStandardMaterial color="#ffcc66" emissive="#ff8c1a" emissiveIntensity={1.35} roughness={0.2} />
          </mesh>
          {/* Right LED Strip */}
          <mesh position={[7.94, 0, 0.08]}>
            <boxGeometry args={[0.06, 5.6, 0.05]} />
            <meshStandardMaterial color="#ffcc66" emissive="#ff8c1a" emissiveIntensity={1.35} roughness={0.2} />
          </mesh>

          {/* ============================================================
              LAMPU SOROT GALERI MENYALA TERANG DI ATAS PAPAN UNDIP
              ============================================================ */}
          {[-6.6, 0, 6.6].map((lx, li) => (
            <group key={`board-spot-${li}`} position={[lx, 3.04, 0.25]}>
              {/* Lengan Penyangga Lampu Sorot */}
              <mesh position={[0, 0.05, -0.15]} rotation={[0.4, 0, 0]}>
                <cylinderGeometry args={[0.02, 0.02, 0.35, 10]} />
                <primitive object={materials.goldTrim} attach="material" />
              </mesh>
              {/* Rumah Lampu Sorot Emas */}
              <mesh position={[0, 0, 0.05]} rotation={[0.6, 0, 0]}>
                <cylinderGeometry args={[0.12, 0.16, 0.28, 16]} />
                <primitive object={materials.goldBright} attach="material" />
              </mesh>
              {/* Lensa LED Terang Menyala */}
              <mesh position={[0, -0.1, 0.14]} rotation={[0.6, 0, 0]}>
                <circleGeometry args={[0.13, 16]} />
                <meshStandardMaterial
                  color="#ffffff"
                  emissive="#fff2cf"
                  emissiveIntensity={1.8}
                />
              </mesh>
            </group>
          ))}
          {/* Sumber Cahaya Real-time Terfokus Sorot Papan Undip (Teroptimasi 1 Light) */}
          {!isMobile && (
            <pointLight position={[0, 1.8, 1.8]} color="#ffefc8" intensity={2.6} distance={12} decay={2.0} />
          )}

          {/* ============================================================
              LAYER 3: POLISHED IVORY GRANITE RECTANGULAR MONOLITH
              ============================================================ */}
          <group position={[0, 0, 0.12]}>
            {/* Architectural Indirect Dawn-Orange-Gold Backlight behind Layer 3 */}
            <mesh position={[0, 0, -0.015]}>
              <boxGeometry args={[16.18, 5.64, 0.03]} />
              <meshStandardMaterial
                color="#ffcc66"
                emissive="#ff8811"
                emissiveIntensity={1.1}
                roughness={0.25}
              />
            </mesh>

            {/* Garis LED Oren Fajar Emas Tampak Depan di Sekeliling Bingkai */}
            <mesh position={[0, 2.78, 0.032]}>
              <boxGeometry args={[16.12, 0.045, 0.025]} />
              <meshStandardMaterial color="#ffd175" emissive="#ff921f" emissiveIntensity={1.25} roughness={0.2} />
            </mesh>
            <mesh position={[0, -2.78, 0.032]}>
              <boxGeometry args={[16.12, 0.045, 0.025]} />
              <meshStandardMaterial color="#ffd175" emissive="#ff921f" emissiveIntensity={1.25} roughness={0.2} />
            </mesh>
            <mesh position={[-7.94, 0, 0.032]}>
              <boxGeometry args={[0.045, 5.6, 0.025]} />
              <meshStandardMaterial color="#ffd175" emissive="#ff921f" emissiveIntensity={1.25} roughness={0.2} />
            </mesh>
            <mesh position={[7.94, 0, 0.032]}>
              <boxGeometry args={[0.045, 5.6, 0.025]} />
              <meshStandardMaterial color="#ffd175" emissive="#ff921f" emissiveIntensity={1.25} roughness={0.2} />
            </mesh>

            {/* Gilded Bevel Perimeter Trim for Granite Slab */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[16.06, 5.52, 0.055]} />
              <primitive object={materials.goldTrim} attach="material" />
            </mesh>

            {/* Main Marble005 Undip Board Slab (Polished Crema Marble PBR) */}
            <mesh position={[0, 0, 0.015]} castShadow receiveShadow>
              <boxGeometry args={[16.0, 5.46, 0.05]} />
              <primitive object={materials.marbleBoard} attach="material" />
            </mesh>
            {/* Lapisan Pendar Soft Warm Light Tipis di Permukaan Papan */}
            <mesh position={[0, 0, 0.042]}>
              <planeGeometry args={[16.0, 5.4]} />
              <meshStandardMaterial
                color="#fff3db"
                emissive="#ffdca3"
                emissiveIntensity={0.08}
                transparent
                opacity={0.1}
                roughness={0.95}
                metalness={0}
              />
            </mesh>

            {/* ============================================================
                ON LAYER 3:
                1. PROMINENT OFFICIAL UNDIP SHIELD LOGO (Perfectly Centered, Clean Shield Face)
                2. PURE BLUE NAVY TYPOGRAPHY: "UNIVERSITAS DIPONEGORO" (Wide, Uncropped, No background boxes!)
                ============================================================ */}

            {/* 1. OFFICIAL UNDIP SHIELD LOGO (CENTERED & MATTE DIFFUSE) */}
            {!showBoardVideo && (
              <>
                <mesh position={[0, 0.65, 0.045]}>
                  <planeGeometry args={[1.65, 1.95]} />
                  <meshStandardMaterial
                    map={officialLogoTexture}
                    transparent
                    roughness={0.88}
                    metalness={0.0}
                  />
                </mesh>

                {/* 2. GRAND ARCHITECTURAL TYPOGRAPHY: "UNIVERSITAS DIPONEGORO" (MATTE NAVY) */}
                <mesh position={[0, -0.92, 0.045]}>
                  <planeGeometry args={[6.6, 1.65]} />
                  <meshStandardMaterial
                    map={wallTitleTexture}
                    transparent
                    roughness={0.88}
                    metalness={0.0}
                  />
                </mesh>
              </>
            )}

            {/* 3. VIDEO SHORT UNDIP (POSTER FALLBACK DI LOW) */}
            {showBoardVideo && (videoTexture || posterTexture) && (
              <mesh ref={tvScreenRef} position={[0, 0, 0.05]}>
                <planeGeometry args={[16.0, 5.4]} />
                <meshBasicMaterial map={videoTexture ?? posterTexture!} toneMapped={false} />
              </mesh>
            )}
          </group>
        </group>
      </group>

      {/* ============================================================
          MODERN ARCHITECTURAL LED RING PENDANT CHANDELIER
          Suspended gracefully above the podium dais in front of the monument board
          (Dimundurkan ke belakang agar tidak bertubrukan dengan patung)
          ============================================================ */}
      {!hidePendant && <LedRingPendantChandelier position={[0, 5.5, -3.8]} isMobile={isMobile} />}

      {/* ============================================================
          CEREMONIAL FLAGS (RIGHT FLANK)
          ============================================================ */}
      <group position={[4.0, 0, -1.8]}>
        {/* Polished Teakwood Stand (Clean architectural timber, no clashing brass front) */}
        <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.16, 0.7]} />
          <primitive object={materials.teakWood} attach="material" />
        </mesh>
        <mesh position={[0, 0.162, 0]} receiveShadow>
          <boxGeometry args={[1.84, 0.015, 0.64]} />
          <primitive object={materials.darkTeakCarved} attach="material" />
        </mesh>

        {/* Recessed Brass Sockets for flagpoles */}
        {[-0.45, 0.45].map((sx, si) => (
          <mesh key={si} position={[sx, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.065, 0.06, 16]} />
            <primitive object={materials.goldBrass} attach="material" />
          </mesh>
        ))}

        {/* BENDERA MERAH PUTIH */}
        <group position={[-0.45, 0.18, 0]}>
          {/* Brass Flagpole */}
          <mesh position={[0, 1.8, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 3.6, 16]} />
            <primitive object={materials.goldBrass} attach="material" />
          </mesh>
          <mesh position={[0, 3.65, 0]}>
            <coneGeometry args={[0.055, 0.18, 12]} />
            <primitive object={materials.goldBrass} attach="material" />
          </mesh>
          {/* Static Curved Fabric Mesh */}
          <StaticCurvedFlag
            position={[0.54, 3.22, 0]}
            width={1.08}
            height={0.72}
            texture={indoFlagTexture}
          />
        </group>

        {/* BENDERA PATAKA UNDIP */}
        <group position={[0.45, 0.18, 0]}>
          {/* Brass Flagpole */}
          <mesh position={[0, 1.8, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 3.6, 16]} />
            <primitive object={materials.goldBrass} attach="material" />
          </mesh>
          <mesh position={[0, 3.65, 0]}>
            <coneGeometry args={[0.055, 0.18, 12]} />
            <primitive object={materials.goldBrass} attach="material" />
          </mesh>
          {/* Static Curved Fabric Mesh */}
          <StaticCurvedFlag
            position={[0.54, 3.22, 0]}
            width={1.08}
            height={0.72}
            texture={undipFlagTexture}
          />
        </group>
      </group>
    </group>
  )
}
