import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import type { Zone1RoomId } from './subRooms'
import { GalleryPictureLamp } from './GalleryPictureLamp'
import { assetCache } from './cache'

export type RoomIntroWallTheme =
  | 'cobalt-ivory'
  | 'prussian-regal'
  | 'rotunda-midnight'
  | 'architectural-slate'
  | 'modern-royal'

interface RoomIntroCopy {
  title: string
  subtitle: string
}

const ROOM_INTRO_COPY: Record<Zone1RoomId, RoomIntroCopy> = {
  'yayasan-pendiri': {
    title: 'Ruang Prakarsa Undip For All',
    subtitle:
      'Tonggak kelahiran Universitas Diponegoro melalui Akta Yayasan 1956, SK Penegerian 1960, PP No. 7 Tahun 1961, dan Prasasti Para Pendiri.',
  },
  'penegerian-soekarno': {
    title: 'Ruang Patriotisme Diponegoro',
    subtitle:
      'Teladan kejujuran, keberanian, dan keadilan Pangeran Diponegoro beserta amanat Presiden Soekarno pada penganugerahan nama Undip (1960).',
  },
  'rektorat-pimpinan': {
    title: 'Ruang Dharma Kepemimpinan',
    subtitle:
      'Lintasan pengabdian para pemimpin Universitas Diponegoro dari masa perintisan 1957 hingga jajaran Rektor masa kini.',
  },
  'pembangunan-kampus': {
    title: 'Ruang Widya Puraya',
    subtitle:
      'Rekam jejak transformasi tata ruang kampus dari kawasan bersejarah Pleburan menuju kampus terpadu Tembalang.',
  },
  'muladi-dome': {
    title: 'Ruang Puncak Jaya Wijaya',
    subtitle:
      'Etalase pencapaian puncak, rekognisi akademik, serta prestasi membanggakan Universitas Diponegoro di kancah nasional dan internasional.',
  },
}

interface ThemeStyle {
  bgTop: string
  bgBottom: string
  border: string
  titleColor: string
  subtitleColor: string
  trimHex: string
}

const THEME_STYLES: Record<RoomIntroWallTheme, ThemeStyle> = {
  'cobalt-ivory': {
    bgTop: '#162d4c',
    bgBottom: '#0d1d35',
    border: 'rgba(178, 147, 93, 0.65)',
    titleColor: '#f7f3eb',
    subtitleColor: '#e2dacb',
    trimHex: '#B2935D',
  },
  'prussian-regal': {
    bgTop: '#162438',
    bgBottom: '#0e1828',
    border: 'rgba(178, 147, 93, 0.72)',
    titleColor: '#f7f3eb',
    subtitleColor: '#ded6c6',
    trimHex: '#B2935D',
  },
  'rotunda-midnight': {
    bgTop: '#142033',
    bgBottom: '#0c1524',
    border: 'rgba(178, 147, 93, 0.65)',
    titleColor: '#f7f3eb',
    subtitleColor: '#d9d2c5',
    trimHex: '#B2935D',
  },
  'architectural-slate': {
    bgTop: '#1d2d44',
    bgBottom: '#132033',
    border: 'rgba(178, 147, 93, 0.65)',
    titleColor: '#f7f3eb',
    subtitleColor: '#e2dcd0',
    trimHex: '#B2935D',
  },
  'modern-royal': {
    bgTop: '#122b4d',
    bgBottom: '#0a1930',
    border: 'rgba(178, 147, 93, 0.68)',
    titleColor: '#f8f5ee',
    subtitleColor: '#dbe4f0',
    trimHex: '#B2935D',
  },
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      if (current) lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

function getWallRoomIntroBoardTexture(
  roomId: Zone1RoomId,
  width: number,
  height: number,
  wallTheme: RoomIntroWallTheme,
): THREE.CanvasTexture {
  const aspect = width / Math.max(0.5, height)
  const isPanoramic = aspect >= 3.8
  const cacheKey = `wall-room-intro-v3-${roomId}-${wallTheme}-${isPanoramic ? 'pano' : 'rect'}`

  return assetCache.getTexture(cacheKey, () => {
    const canvasW = isPanoramic ? 2048 : 1600
    const canvasH = isPanoramic ? 420 : 620
    const canvas = document.createElement('canvas')
    canvas.width = canvasW
    canvas.height = canvasH
    const ctx = canvas.getContext('2d')!

    const copy = ROOM_INTRO_COPY[roomId]
    const theme = THEME_STYLES[wallTheme]

    // Latar belakang persegi panjang menyatu dengan dinding ruangan
    const bg = ctx.createLinearGradient(0, 0, 0, canvasH)
    bg.addColorStop(0, theme.bgTop)
    bg.addColorStop(1, theme.bgBottom)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, canvasW, canvasH)

    // Bingkai garis luar tipis yang elegan (tanpa garis di atas/bawah judul)
    ctx.strokeStyle = theme.border
    ctx.lineWidth = 4
    ctx.strokeRect(18, 18, canvasW - 36, canvasH - 36)

    if (isPanoramic) {
      // Tata letak memanjang horizontal (Ruang 02 & Ruang 03):
      // Logo di sisi kiri, judul & subjudul ringkas rata tengah-kanan pada sisa ruang.
      const textCenterX = canvasW * 0.57
      const maxTextW = canvasW * 0.72

      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = theme.titleColor

      let titleFontSize = 54
      while (titleFontSize > 34) {
        ctx.font = `bold ${titleFontSize}px Georgia, "Times New Roman", serif`
        if (ctx.measureText(copy.title).width <= maxTextW) break
        titleFontSize -= 2
      }
      ctx.fillText(copy.title, textCenterX, 118)

      ctx.fillStyle = theme.subtitleColor
      ctx.font = '31px "Segoe UI", system-ui, sans-serif'
      const subLines = wrapTextLines(ctx, copy.subtitle, maxTextW)
      const startY = subLines.length > 2 ? 204 : 226
      subLines.forEach((line, idx) => {
        ctx.fillText(line, textCenterX, startY + idx * 46)
      })
    } else {
      // Tata letak persegi panjang proporsional (Ruang 01, 04, 05):
      // Ruang atas reserved untuk mesh Logo UNDIP di tengah, di bawahnya Judul Menyeluruh + Subjudul Ringkas.
      const maxTextW = canvasW - 220

      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = theme.titleColor

      let titleFontSize = 56
      while (titleFontSize > 34) {
        ctx.font = `bold ${titleFontSize}px Georgia, "Times New Roman", serif`
        if (ctx.measureText(copy.title).width <= maxTextW) break
        titleFontSize -= 2
      }
      const titleLines = wrapTextLines(ctx, copy.title, maxTextW)
      const titleStartY = titleLines.length > 1 ? 268 : 280
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, canvasW / 2, titleStartY + idx * (titleFontSize + 8))
      })

      ctx.fillStyle = theme.subtitleColor
      ctx.font = '31px "Segoe UI", system-ui, sans-serif'
      const subLines = wrapTextLines(ctx, copy.subtitle, maxTextW - 40)
      const subStartY = titleStartY + titleLines.length * (titleFontSize + 8) + 48
      subLines.forEach((line, idx) => {
        ctx.fillText(line, canvasW / 2, subStartY + idx * 45)
      })
    }

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  })
}

export interface RoomIntroBoardProps {
  roomId: Zone1RoomId
  position: [number, number, number]
  rotationY?: number
  width?: number
  height?: number
  wallTheme?: RoomIntroWallTheme
  isMobile?: boolean
  onClick?: (e: ThreeEvent<MouseEvent>) => void
}

/**
 * RoomIntroBoard — Papan persegi panjang yang menempel di dinding menghadap pintu masuk ruangan.
 * Berisi Logo UNDIP, judul ruangan secara menyeluruh, dan subjudul ringkas-padat isi ruangan.
 */
export function RoomIntroBoard({
  roomId,
  position,
  rotationY = 0,
  width = 8.0,
  height = 2.4,
  wallTheme = 'cobalt-ivory',
  isMobile = false,
  onClick,
}: RoomIntroBoardProps) {
  const aspect = width / Math.max(0.5, height)
  const isPanoramic = aspect >= 3.8
  const theme = THEME_STYLES[wallTheme]

  const boardTexture = useMemo(
    () => getWallRoomIntroBoardTexture(roomId, width, height, wallTheme),
    [roomId, width, height, wallTheme],
  )
  const [emblemTexture, setEmblemTexture] = useState<THREE.Texture | null>(null)

  useEffect(() => {
    let active = true
    const cached = assetCache.loadExternalTexture('/textures/undip-emblem.webp', (tex) => {
      if (active) setEmblemTexture(tex)
    })
    if (cached) setEmblemTexture(cached)
    return () => {
      active = false
    }
  }, [])

  const dimKey = `${width.toFixed(2)}-${height.toFixed(2)}-${isPanoramic ? 'p' : 'r'}`

  const mats = useMemo(() => {
    return {
      trim: assetCache.getMaterial(`wrib-trim-${wallTheme}`, () => new THREE.MeshStandardMaterial({
        color: theme.trimHex,
        roughness: 0.36,
        metalness: 0.78,
      })),
      backing: assetCache.getMaterial(`wrib-back-${wallTheme}`, () => new THREE.MeshStandardMaterial({
        color: theme.bgBottom,
        roughness: 0.7,
      })),
    }
  }, [wallTheme, theme.trimHex, theme.bgBottom])

  const geoms = useMemo(() => {
    const emblemSize = isPanoramic ? Math.min(height * 0.62, 0.88) : Math.min(height * 0.25, 0.56)
    return {
      outerFrame: assetCache.getGeometry(`wrib-outer-${dimKey}`, () => new THREE.BoxGeometry(width + 0.14, height + 0.14, 0.04)),
      innerBacking: assetCache.getGeometry(`wrib-inner-${dimKey}`, () => new THREE.BoxGeometry(width + 0.02, height + 0.02, 0.05)),
      boardFace: assetCache.getGeometry(`wrib-face-${dimKey}`, () => new THREE.PlaneGeometry(width - 0.04, height - 0.04)),
      emblemPlane: assetCache.getGeometry(`wrib-emblem-${dimKey}`, () => new THREE.PlaneGeometry(emblemSize * 0.92, emblemSize)),
    }
  }, [dimKey, width, height, isPanoramic])

  const emblemPos: [number, number, number] = isPanoramic
    ? [-width * 0.39, 0, 0.042]
    : [0, height * 0.29, 0.042]

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation()
              onClick(e)
            }
          : undefined
      }
    >
      {/* Bingkai luar menempel rata di dinding */}
      <mesh geometry={geoms.outerFrame} material={mats.trim} />
      <mesh position={[0, 0, 0.008]} geometry={geoms.innerBacking} material={mats.backing} />

      {/* Muka papan persegi panjang (toneMapped=false agar teks selalu jernih & bebas silau) */}
      <mesh position={[0, 0, 0.036]} geometry={geoms.boardFace}>
        <meshBasicMaterial map={boardTexture} toneMapped={false} />
      </mesh>

      {/* Logo UNDIP */}
      {emblemTexture && (
        <mesh position={emblemPos} geometry={geoms.emblemPlane}>
          <meshBasicMaterial map={emblemTexture} transparent toneMapped={false} />
        </mesh>
      )}

      {/* Lampu sorot kuningan lembut di bagian atas papan */}
      {[-width * 0.26, width * 0.26].map((lx, idx) => (
        <group key={`wrib-lamp-${idx}`} position={[lx, 0, 0]}>
          <GalleryPictureLamp
            frameWidth={Math.min(2.2, width * 0.32)}
            frameHeight={height}
            yOffset={0.14}
            zOffset={0.09}
            isMobile={isMobile}
          />
        </group>
      ))}
    </group>
  )
}
