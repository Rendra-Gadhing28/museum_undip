import { useEffect, useMemo, useRef, useState } from 'react'
import { useGraphicsQuality } from '../../graphics'
import * as THREE from 'three'
import { Text } from '@react-three/drei'
const UNDIP_PROFILE_VIDEO_URL = '/video/undip-profile.mp4'
// Sumber asli sudah 960x540 @ 399 kbps (12.72 MB); pakai URL yang sama agar tidak ada request 404
const UNDIP_PROFILE_VIDEO_720_URL = UNDIP_PROFILE_VIDEO_URL
const UNDIP_PROFILE_VIDEO_480_URL = UNDIP_PROFILE_VIDEO_URL
const UNDIP_PROFILE_POSTER_URL = '/video/undip-profile-poster.webp'
import { assetCache } from '../../Zone1/cache'
import { ZONE3_PALETTE, ZONE3_THEATER } from '../layout'
import { getZone3Materials } from '../zone3Materials'
import { createTheaterStandbyTexture } from '../textures'

export interface VideoPlaybackState {
  isPlaying: boolean
  isMuted: boolean
  currentTime: number
  duration: number
  hasStarted: boolean
  hasError: boolean
}

interface CurvedProjectionScreenProps {
  playbackCommand: {
    action: 'play' | 'pause' | 'restart' | 'seek' | 'mute' | 'unmute'
    value?: number
    nonce: number
  } | null
  isHighQuality: boolean
  onStateChange: (state: VideoPlaybackState) => void
  onClickScreen: () => void
  onHover?: (id: string | null) => void
}

/**
 * Builds a smooth inward-facing cylinder arc BufferGeometry for the 160° curved screen.
 * Preserves horizontal UVs (0..1 left-to-right from audience perspective) and vertical V (0..1).
 */
function createCurvedScreenGeometry(
  radius: number,
  height: number,
  arcRad: number,
  segments: number,
): THREE.BufferGeometry {
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const halfH = height / 2
  const startAngle = -arcRad / 2

  for (let ix = 0; ix <= segments; ix++) {
    const u = ix / segments
    const angle = startAngle + u * arcRad
    // Screen center sits at (0, y, -radius), sweeping symmetrically forward along +Z
    const x = Math.sin(angle) * radius
    const z = -Math.cos(angle) * radius

    // Inward normal pointing toward audience center (0, 0, 0)
    const nx = -Math.sin(angle)
    const nz = Math.cos(angle)

    // Bottom vertex (v = 0)
    positions.push(x, -halfH, z)
    normals.push(nx, 0, nz)
    uvs.push(u, 0)

    // Top vertex (v = 1)
    positions.push(x, halfH, z)
    normals.push(nx, 0, nz)
    uvs.push(u, 1)
  }

  for (let ix = 0; ix < segments; ix++) {
    const a = ix * 2
    const b = ix * 2 + 1
    const c = (ix + 1) * 2
    const d = (ix + 1) * 2 + 1

    // Front face visible from inside the theater (+Z side)
    indices.push(a, c, b)
    indices.push(b, c, d)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  return geo
}

/**
 * Builds a subtle curved surround frame (Dark Walnut Wood 020 + Antique Brass border)
 * hugging the 160° screen surface slightly behind it.
 */
function createCurvedFrameGeometry(
  radius: number,
  height: number,
  arcRad: number,
  segments: number,
): THREE.BufferGeometry {
  return createCurvedScreenGeometry(radius, height, arcRad, segments)
}

/**
 * 160° Curved Panoramic Projection Screen (18m arc × 4.8m H)
 * - Smooth 64-segment custom BufferGeometry (no visible polygon segmentation)
 * - Non-reflective screen material (roughness: 0.94, metalness: 0, envMapIntensity: 0)
 * - Lazy on-demand HTMLVideoElement + THREE.VideoTexture (no forced autoplay)
 * - Automatic pause & GPU resource disposal on unmount
 */
export function CurvedProjectionScreen({
  playbackCommand,
  isHighQuality,
  onStateChange,
  onClickScreen,
  onHover,
}: CurvedProjectionScreenProps) {
  const mats = useMemo(() => getZone3Materials(), [])
  const { screenCenter, screenRadius, screenArcRad, screenHeight, screenBottomY, screenSegments } =
    ZONE3_THEATER

  const screenY = screenBottomY + screenHeight / 2

  const screenGeo = useMemo(
    () =>
      assetCache.getGeometry('z3-curved-screen-115-geo', () =>
        createCurvedScreenGeometry(screenRadius, screenHeight, screenArcRad, screenSegments),
      ),
    [screenRadius, screenHeight, screenArcRad, screenSegments],
  )

  const frameBackingGeo = useMemo(
    () =>
      assetCache.getGeometry('z3-curved-frame-back-115-geo', () =>
        createCurvedFrameGeometry(screenRadius + 0.16, screenHeight + 0.65, screenArcRad + 0.04, screenSegments),
      ),
    [screenRadius, screenHeight, screenArcRad, screenSegments],
  )

  const brassTrimGeo = useMemo(
    () =>
      assetCache.getGeometry('z3-curved-brass-trim-115-geo', () =>
        createCurvedFrameGeometry(screenRadius + 0.09, screenHeight + 0.24, screenArcRad + 0.02, screenSegments),
      ),
    [screenRadius, screenHeight, screenArcRad, screenSegments],
  )

  const standbyTexture = useMemo(() => createTheaterStandbyTexture(), [])
  const errorTexture = useMemo(
    () => createTheaterStandbyTexture('Video lokal tidak tersedia — menampilkan mode pratinjau'),
    [],
  )

  const { quality } = useGraphicsQuality()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const videoTexRef = useRef<THREE.VideoTexture | null>(null)
  const [activeVideoTexture, setActiveVideoTexture] = useState<THREE.VideoTexture | null>(null)
  const [hasStarted, setHasStarted] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)

  const ensureVideoElement = () => {
    if (videoRef.current) return videoRef.current

    const video = document.createElement('video')
    const preferredSrc =
      quality === 'low'
        ? UNDIP_PROFILE_VIDEO_480_URL
        : quality === 'medium'
          ? UNDIP_PROFILE_VIDEO_720_URL
          : UNDIP_PROFILE_VIDEO_URL
    let triedFallback = preferredSrc === UNDIP_PROFILE_VIDEO_URL
    video.src = preferredSrc
    video.poster = UNDIP_PROFILE_POSTER_URL
    video.crossOrigin = 'anonymous'
    video.playsInline = true
    video.preload = 'none'
    video.muted = isMuted

    const vTex = new THREE.VideoTexture(video)
    vTex.colorSpace = THREE.SRGBColorSpace
    vTex.minFilter = THREE.LinearFilter
    vTex.magFilter = THREE.LinearFilter
    vTex.generateMipmaps = false

    const emitState = () => {
      onStateChange({
        isPlaying: !video.paused && !video.ended,
        isMuted: video.muted,
        currentTime: Number.isFinite(video.currentTime) ? video.currentTime : 0,
        duration: Number.isFinite(video.duration) ? video.duration : 0,
        hasStarted: true,
        hasError: false,
      })
    }

    video.addEventListener('timeupdate', emitState)
    video.addEventListener('loadedmetadata', emitState)
    video.addEventListener('play', () => {
      setIsPlaying(true)
      emitState()
    })
    video.addEventListener('pause', () => {
      setIsPlaying(false)
      emitState()
    })
    video.addEventListener('ended', () => {
      setIsPlaying(false)
      emitState()
    })
    video.addEventListener('error', () => {
      if (!triedFallback) {
        triedFallback = true
        video.src = UNDIP_PROFILE_VIDEO_URL
        void video.play().catch(() => {})
        return
      }
      setHasError(true)
      setIsPlaying(false)
      onStateChange({
        isPlaying: false,
        isMuted: video.muted,
        currentTime: 0,
        duration: 0,
        hasStarted: true,
        hasError: true,
      })
    })

    videoRef.current = video
    videoTexRef.current = vTex
    setActiveVideoTexture(vTex)
    return video
  }

  // Handle playback commands from Theater Controls UI
  useEffect(() => {
    if (!playbackCommand) return

    const { action, value } = playbackCommand

    if (action === 'play') {
      const video = ensureVideoElement()
      setHasStarted(true)
      video.play().catch(() => {
        // Fallback if browser blocks unmuted autoplay: mute and retry
        video.muted = true
        setIsMuted(true)
        video.play().catch(() => setHasError(true))
      })
    } else if (action === 'pause') {
      videoRef.current?.pause()
    } else if (action === 'restart') {
      const video = ensureVideoElement()
      setHasStarted(true)
      video.currentTime = 0
      video.play().catch(() => setHasError(true))
    } else if (action === 'seek' && typeof value === 'number' && videoRef.current) {
      videoRef.current.currentTime = Math.max(0, Math.min(value, videoRef.current.duration || 0))
    } else if (action === 'mute') {
      setIsMuted(true)
      if (videoRef.current) videoRef.current.muted = true
      onStateChange({
        isPlaying,
        isMuted: true,
        currentTime: videoRef.current?.currentTime ?? 0,
        duration: videoRef.current?.duration ?? 0,
        hasStarted,
        hasError,
      })
    } else if (action === 'unmute') {
      setIsMuted(false)
      if (videoRef.current) videoRef.current.muted = false
      onStateChange({
        isPlaying,
        isMuted: false,
        currentTime: videoRef.current?.currentTime ?? 0,
        duration: videoRef.current?.duration ?? 0,
        hasStarted,
        hasError,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playbackCommand])

  // Dispose video & GPU texture resources when leaving Zone 3
  useEffect(() => {
    return () => {
      if (videoRef.current) {
        videoRef.current.pause()
        videoRef.current.removeAttribute('src')
        videoRef.current.load()
        videoRef.current = null
      }
      if (videoTexRef.current) {
        videoTexRef.current.dispose()
        videoTexRef.current = null
      }
    }
  }, [])

  const currentMap = hasError
    ? errorTexture
    : hasStarted && activeVideoTexture
      ? activeVideoTexture
      : standbyTexture

  return (
    <group position={screenCenter}>
      {/* Wood 020 Dark Walnut Surround Frame Backing */}
      <mesh geometry={frameBackingGeo} position={[0, screenY, 0]}>
        <primitive object={mats.screenFrame} attach="material" />
      </mesh>

      {/* Subtle Antique Brass Border Trim */}
      <mesh geometry={brassTrimGeo} position={[0, screenY, 0]}>
        <primitive object={mats.antiqueBrass} attach="material" />
      </mesh>

      {/* 160° Curved Projection Surface — STRICTLY NON-REFLECTIVE SCREEN MATERIAL */}
      <mesh
        geometry={screenGeo}
        position={[0, screenY, 0]}
        onClick={(e) => {
          e.stopPropagation()
          onClickScreen()
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          onHover?.('z3-curved-screen')
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          onHover?.(null)
        }}
      >
        <meshStandardMaterial
          map={currentMap}
          emissiveMap={currentMap}
          emissive="#ffffff"
          emissiveIntensity={isPlaying ? 0.92 : 0.72}
          roughness={0.95}
          metalness={0.0}
          envMapIntensity={0.0}
        />
      </mesh>

      {/* Subtle Screen-Emitted Warm Light illuminating the Stage & Audience (HIGH quality) */}
      {isHighQuality && (
        <pointLight
          position={[0, screenY, -4.8]}
          color={isPlaying ? '#fff4e0' : '#f2dfc0'}
          intensity={isPlaying ? 4.8 : 3.0}
          distance={24}
          decay={1.3}
        />
      )}

      {/* Subtle Architectural Caption Plate beneath Screen */}
      <Text
        position={[0, screenBottomY - 0.42, -screenRadius + 0.1]}
        fontSize={0.2}
        color={ZONE3_PALETTE.antiqueGold}
        anchorX="center"
        anchorY="middle"
      >
        {isPlaying
          ? 'SEDANG DIPUTAR • FILM PROFIL & WARISAN UNIVERSITAS DIPONEGORO'
          : 'LAYAR PANORAMIK 115° • THE HERITAGE OF UNDIP'}
      </Text>
    </group>
  )
}
