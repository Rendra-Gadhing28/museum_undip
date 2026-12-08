import * as THREE from 'three'
import { assetCache } from '../Zone1/cache'
import { ZONE3_CONFIG } from './zone3Config'

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return [canvas, canvas.getContext('2d') as CanvasRenderingContext2D]
}

function toTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/**
 * 1. Tekstur Ukiran Prasasti Monumental 7.0m x 3.0m
 */
export function createSteleInscriptionTexture(inscription: any): THREE.CanvasTexture {
  const key = 'zone3-stele-inscription-monumental'
  return assetCache.getTexture(key, () => {
    const [canvas, ctx] = makeCanvas(1536, 3072)

    // Base Andesite Dark Warm Stone Texture (#2B2A28)
    ctx.fillStyle = '#262523'
    ctx.fillRect(0, 0, 1536, 3072)

    // Mineral stone grain simulation
    for (let i = 0; i < 15000; i++) {
      const rx = Math.random() * 1536
      const ry = Math.random() * 3072
      const gray = Math.floor(Math.random() * 50) + 30
      ctx.fillStyle = `rgba(${gray + 8}, ${gray + 6}, ${gray}, 0.2)`
      ctx.fillRect(rx, ry, Math.random() * 4 + 1, Math.random() * 4 + 1)
    }

    // Outer Beveled Stone Border
    ctx.strokeStyle = '#181715'
    ctx.lineWidth = 22
    ctx.strokeRect(36, 36, 1464, 3000)

    // Gold Filigree Inlay Border
    ctx.strokeStyle = ZONE3_CONFIG.palette.gold
    ctx.lineWidth = 10
    ctx.strokeRect(72, 72, 1392, 2928)

    ctx.strokeStyle = 'rgba(201, 162, 75, 0.4)'
    ctx.lineWidth = 3
    ctx.strokeRect(96, 96, 1344, 2880)

    // Top Emblem Circle
    ctx.fillStyle = 'rgba(201, 162, 75, 0.15)'
    ctx.beginPath()
    ctx.arc(768, 320, 150, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = ZONE3_CONFIG.palette.gold
    ctx.lineWidth = 6
    ctx.stroke()

    // Undip Diponegoro Emblem
    ctx.fillStyle = ZONE3_CONFIG.palette.goldBright
    ctx.font = 'bold 110px serif'
    ctx.textAlign = 'center'
    ctx.fillText('', 768, 360)

    ctx.font = 'bold 36px "Times New Roman", serif'
    ctx.fillStyle = '#d4af37'
    ctx.fillText('UNIVERSITAS DIPONEGORO', 768, 540)

    // Decorative Stepped Divider
    ctx.strokeStyle = ZONE3_CONFIG.palette.gold
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(250, 600)
    ctx.lineTo(1286, 600)
    ctx.stroke()

    // Stele Title
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 68px "Times New Roman", Georgia, serif'
    ctx.fillText('PRASASTI PERESMIAN', 768, 700)

    ctx.fillStyle = ZONE3_CONFIG.palette.gold
    ctx.font = 'bold 38px "Times New Roman", serif'
    ctx.fillText('UNIVERSITAS SEMARANG / DIPONEGORO', 768, 770)

    // Inscription Carved Text
    ctx.fillStyle = '#f5efe0'
    ctx.font = 'bold 38px "Times New Roman", serif'

    const fullText = inscription.text || ''
    const words = fullText.split(' ')
    let line = ''
    let y = 920
    const maxW = 1200

    for (const w of words) {
      const test = line + w + ' '
      if (ctx.measureText(test).width > maxW) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)'
        ctx.fillText(line, 770, y + 3)
        ctx.fillStyle = '#f5efe0'
        ctx.fillText(line, 768, y)
        line = w + ' '
        y += 72
      } else {
        line = test
      }
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)'
    ctx.fillText(line, 770, y + 3)
    ctx.fillStyle = '#f5efe0'
    ctx.fillText(line, 768, y)

    // Lower Inscription Divider
    y += 100
    ctx.strokeStyle = 'rgba(201, 162, 75, 0.8)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(300, y)
    ctx.lineTo(1236, y)
    ctx.stroke()

    // Date & Signing Official
    y += 90
    ctx.fillStyle = ZONE3_CONFIG.palette.gold
    ctx.font = 'italic 42px Georgia, serif'
    ctx.fillText('Diresmikan di Semarang, 9 Januari 1957', 768, y)

    y += 65
    ctx.fillText('& Dianugerahi Nama Resmi, 9 Januari 1960', 768, y)

    y += 110
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 44px "Times New Roman", serif'
    ctx.fillText('PRESIDEN REPUBLIK INDONESIA', 768, y)

    y += 130
    ctx.fillStyle = ZONE3_CONFIG.palette.goldBright
    ctx.font = 'italic bold 64px "Brush Script MT", cursive, serif'
    ctx.fillText('Ir. Soekarno', 768, y)

    y += 70
    ctx.font = 'bold 34px "Times New Roman", serif'
    ctx.fillStyle = '#cbd5e1'
    ctx.fillText('Disaksikan: Presidium Yayasan Universitas Semarang', 768, y)

    return toTexture(canvas)
  })
}

/**
 * 2. Tekstur Marmer Ivory Berpola dengan Inlay Emas untuk Platform 76 x 60 meter
 */
export function createIslandMarbleTexture(): THREE.CanvasTexture {
  const key = 'zone3-island-marble-tex-large'
  return assetCache.getTexture(key, () => {
    const [canvas, ctx] = makeCanvas(1024, 1024)

    // Ivory Crema Marfil Base
    ctx.fillStyle = '#f5efe0'
    ctx.fillRect(0, 0, 1024, 1024)

    // Subtle veins
    ctx.strokeStyle = 'rgba(180, 165, 145, 0.25)'
    ctx.lineWidth = 2
    for (let i = 0; i < 16; i++) {
      ctx.beginPath()
      ctx.moveTo(Math.random() * 1024, 0)
      ctx.bezierCurveTo(
        Math.random() * 1024, 300,
        Math.random() * 1024, 700,
        Math.random() * 1024, 1024
      )
      ctx.stroke()
    }

    // Outer Inlay Gold Grid
    ctx.strokeStyle = '#c9a24b'
    ctx.lineWidth = 6
    ctx.strokeRect(32, 32, 960, 960)

    ctx.strokeStyle = 'rgba(201, 162, 75, 0.4)'
    ctx.lineWidth = 2
    ctx.strokeRect(48, 48, 928, 928)

    return toTexture(canvas)
  })
}

/**
 * 3. Tekstur Kanvas Foto Bersejarah (Sepia / Salon Hang)
 */
export function createHistoricalPhotoTexture(photo: any): THREE.CanvasTexture {
  const key = `zone3-photo-${photo.id}`
  return assetCache.getTexture(key, () => {
    const [canvas, ctx] = makeCanvas(800, 560)

    // Sepia Tone Gradient
    const grad = ctx.createLinearGradient(0, 0, 800, 560)
    grad.addColorStop(0, '#2e261f')
    grad.addColorStop(0.5, '#1e1813')
    grad.addColorStop(1, '#14100c')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 800, 560)

    ctx.strokeStyle = '#d7c4a3'
    ctx.lineWidth = 4
    ctx.strokeRect(24, 24, 752, 512)

    // Header
    ctx.fillStyle = '#c9a24b'
    ctx.font = 'bold 18px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('ARSIP SEJARAH UNIVERSITAS DIPONEGORO', 400, 60)

    // Center Illustration Box
    ctx.fillStyle = '#3a3026'
    ctx.fillRect(50, 80, 700, 350)
    ctx.strokeStyle = '#504336'
    ctx.lineWidth = 2
    ctx.strokeRect(50, 80, 700, 350)

    ctx.fillStyle = '#e8dec8'
    ctx.font = 'bold 64px serif'
    ctx.fillText('', 400, 220)

    ctx.fillStyle = '#f5efe0'
    ctx.font = 'bold 26px "Times New Roman", serif'
    ctx.fillText(photo.title, 400, 290)

    ctx.fillStyle = '#c9a24b'
    ctx.font = 'italic 20px Georgia, serif'
    ctx.fillText(`Era: ${photo.year}`, 400, 330)

    ctx.fillStyle = '#b8a892'
    ctx.font = '15px system-ui, sans-serif'
    ctx.fillText(photo.source || 'Pusat Dokumentasi Sejarah Undip', 400, 480)

    return toTexture(canvas)
  })
}

/**
 * 4. Tekstur Dokumen Piagam Terbuka di Plinth Miring
 */
export function createDocumentTexture(doc: any): THREE.CanvasTexture {
  const key = `zone3-doc-${doc.id}`
  return assetCache.getTexture(key, () => {
    const [canvas, ctx] = makeCanvas(800, 1100)

    ctx.fillStyle = '#f4ecd8'
    ctx.fillRect(0, 0, 800, 1100)

    // Vignette
    const grad = ctx.createRadialGradient(400, 550, 250, 400, 550, 600)
    grad.addColorStop(0, 'rgba(0,0,0,0)')
    grad.addColorStop(1, 'rgba(120, 85, 45, 0.35)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 800, 1100)

    ctx.strokeStyle = '#8c6b38'
    ctx.lineWidth = 5
    ctx.strokeRect(30, 30, 740, 1040)
    ctx.strokeStyle = '#c9a24b'
    ctx.lineWidth = 1.5
    ctx.strokeRect(42, 42, 716, 1016)

    // Wax Seal
    ctx.fillStyle = '#991b1b'
    ctx.beginPath()
    ctx.arc(400, 160, 55, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#ffd700'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = '#ffd700'
    ctx.font = 'bold 28px serif'
    ctx.textAlign = 'center'
    ctx.fillText('SEAL', 400, 170)

    ctx.fillStyle = '#1c150c'
    ctx.font = 'bold 28px "Times New Roman", Georgia, serif'
    ctx.fillText('REPUBLIK INDONESIA', 400, 260)

    ctx.font = 'bold 22px "Times New Roman", serif'
    ctx.fillStyle = '#6b4f24'
    ctx.fillText(doc.type || 'NASKAH RESMI KENEGARAAN', 400, 296)

    ctx.fillStyle = '#1c150c'
    ctx.font = 'bold 26px "Times New Roman", serif'
    ctx.fillText(doc.title, 400, 350)

    ctx.textAlign = 'left'
    ctx.fillStyle = '#2d2214'
    ctx.font = '19px "Times New Roman", serif'
    const paragraphs = [
      'Menimbang bahwa untuk memajukan ketjerdasan bangsa dan memupuk',
      'kader-kader sardjana jang berjiwa ksatria dan bertanggung djawab,',
      'maka dipandang perlu mendirikan dan meresmikan perguruan tinggi',
      'Universitas Diponegoro sebagai badan hukum pendidikan nasional.',
      '',
      'Memutuskan dan menetapkan status penegerian resmi dengan segala',
      'hak dan wewenang keilmuan berdasarkan peraturan perundangan',
      'jang berlaku di wilajah hukum Republik Indonesia.',
    ]

    let y = 430
    for (const p of paragraphs) {
      if (p) ctx.fillText(p, 90, y)
      y += 34
    }

    y += 120
    ctx.textAlign = 'center'
    ctx.fillStyle = '#1c150c'
    ctx.font = 'bold 20px "Times New Roman", serif'
    ctx.fillText('Ditetapkan di Djakarta / Semarang', 400, y)

    y += 60
    ctx.font = 'italic bold 34px cursive, serif'
    ctx.fillStyle = '#1e3a8a'
    ctx.fillText('Soekarno', 400, y)

    y += 35
    ctx.font = '16px "Times New Roman", serif'
    ctx.fillStyle = '#555'
    ctx.fillText('Presiden Republik Indonesia', 400, y)

    return toTexture(canvas)
  })
}

/**
 * 5. Dynamic 16mm Retro Film Texture
 */
export function createRetroFilmTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 384)

  const drawFrame = (time: number) => {
    const flicker = 0.88 + Math.sin(time * 0.02) * 0.12
    ctx.fillStyle = `rgb(${Math.floor(25 * flicker)}, ${Math.floor(35 * flicker)}, ${Math.floor(45 * flicker)})`
    ctx.fillRect(0, 0, 512, 384)

    ctx.fillStyle = '#080808'
    for (let x = 12; x < 512; x += 40) {
      ctx.fillRect(x, 6, 20, 16)
      ctx.fillRect(x, 362, 20, 16)
    }

    ctx.fillStyle = `rgb(${Math.floor(220 * flicker)}, ${Math.floor(200 * flicker)}, ${Math.floor(160 * flicker)})`
    ctx.fillRect(40, 32, 432, 320)

    ctx.strokeStyle = 'rgba(70, 50, 20, 0.4)'
    ctx.lineWidth = 1
    const scratchX = (time * 0.15) % 432 + 40
    ctx.beginPath()
    ctx.moveTo(scratchX, 32)
    ctx.lineTo(scratchX + Math.sin(time) * 4, 352)
    ctx.stroke()

    ctx.fillStyle = '#1a140a'
    ctx.font = 'bold 22px "Times New Roman", serif'
    ctx.textAlign = 'center'
    ctx.fillText('DOKUMENTASI DIES NATALIS 1960', 256, 170)

    ctx.font = 'bold 48px serif'
    ctx.fillText('', 256, 230)

    ctx.font = 'italic 16px Georgia, serif'
    ctx.fillText('"Undip Harus Menjadi Benteng Kebenaran Ilmiah"', 256, 280)
  }

  drawFrame(Date.now())
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/**
 * 6. Standby Poster Texture for the 160-degree Curved Panoramic Screen
 * Used before on-demand video playback starts (or as fallback if video fails).
 */
export function createTheaterStandbyTexture(fallbackMessage?: string): THREE.CanvasTexture {
  const key = `z3-theater-standby-${fallbackMessage ?? 'default'}`
  return assetCache.getTexture(key, () => {
    const [canvas, ctx] = makeCanvas(2048, 576)

    // Warm deep heritage vignette (non-commercial university museum feel)
    const grad = ctx.createLinearGradient(0, 0, 2048, 576)
    grad.addColorStop(0, '#18212E')
    grad.addColorStop(0.5, '#26394C')
    grad.addColorStop(1, '#18212E')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 2048, 576)

    // Subtle warm radial glow in center
    const glow = ctx.createRadialGradient(1024, 288, 30, 1024, 288, 720)
    glow.addColorStop(0, 'rgba(179, 148, 89, 0.22)')
    glow.addColorStop(1, 'rgba(24, 33, 46, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 2048, 576)

    // Restrained antique gold border hairlines
    ctx.strokeStyle = 'rgba(179, 148, 89, 0.65)'
    ctx.lineWidth = 4
    ctx.strokeRect(36, 30, 1976, 516)
    ctx.strokeStyle = 'rgba(233, 224, 208, 0.25)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(50, 44, 1948, 488)

    ctx.textAlign = 'center'
    ctx.fillStyle = '#D9CBB5'
    ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif'
    ctx.fillText('UNIVERSITAS DIPONEGORO • ZONA 3', 1024, 165)

    ctx.fillStyle = '#F5EBDC'
    ctx.font = 'bold 74px "Times New Roman", Georgia, serif'
    ctx.fillText('THE HERITAGE OF UNDIP', 1024, 265)

    ctx.fillStyle = '#E5C47C'
    ctx.font = 'italic 36px Georgia, serif'
    ctx.fillText('Preserving the Past, Inspiring the Future.', 1024, 330)

    // Divider
    ctx.strokeStyle = '#B39459'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(640, 370)
    ctx.lineTo(1408, 370)
    ctx.stroke()

    ctx.fillStyle = fallbackMessage ? '#FCA5A5' : '#E9E0D0'
    ctx.font = '600 24px "Segoe UI", system-ui, sans-serif'
    ctx.fillText(
      fallbackMessage || 'Klik Layar atau Tekan Tombol PLAY pada Kontrol Teater untuk Memutar Film Sejarah',
      1024,
      432,
    )

    return toTexture(canvas)
  })
}

/**
 * 7. Circular Heritage Stage Floor Medallion (Indonesian-inspired geometric inlay)
 */
export function createStageMedallionTexture(): THREE.CanvasTexture {
  return assetCache.getTexture('z3-stage-medallion-tex', () => {
    const [canvas, ctx] = makeCanvas(1024, 1024)
    const cx = 512
    const cy = 512

    ctx.fillStyle = '#E6DDD0'
    ctx.fillRect(0, 0, 1024, 1024)

    // Outer Walnut ring
    ctx.beginPath()
    ctx.arc(cx, cy, 485, 0, Math.PI * 2)
    ctx.fillStyle = '#3E2A1E'
    ctx.fill()

    // Inner Marble ring
    ctx.beginPath()
    ctx.arc(cx, cy, 450, 0, Math.PI * 2)
    ctx.fillStyle = '#E6DDD0'
    ctx.fill()
    ctx.strokeStyle = '#B39459'
    ctx.lineWidth = 6
    ctx.stroke()

    // Deep Navy heritage ring
    ctx.beginPath()
    ctx.arc(cx, cy, 360, 0, Math.PI * 2)
    ctx.fillStyle = '#26394C'
    ctx.fill()
    ctx.strokeStyle = '#B39459'
    ctx.lineWidth = 5
    ctx.stroke()

    // Inner Travertine field
    ctx.beginPath()
    ctx.arc(cx, cy, 290, 0, Math.PI * 2)
    ctx.fillStyle = '#DDD2BE'
    ctx.fill()

    // 8-fold Indonesian geometric star / Kawung petals
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(a)

      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(58, -125, 0, -255)
      ctx.quadraticCurveTo(-58, -125, 0, 0)
      ctx.fillStyle = i % 2 === 0 ? 'rgba(96, 71, 53, 0.25)' : 'rgba(168, 149, 121, 0.3)'
      ctx.fill()
      ctx.strokeStyle = '#B39459'
      ctx.lineWidth = 2.5
      ctx.stroke()

      ctx.restore()
    }

    ctx.beginPath()
    ctx.arc(cx, cy, 72, 0, Math.PI * 2)
    ctx.fillStyle = '#26394C'
    ctx.fill()
    ctx.strokeStyle = '#B39459'
    ctx.lineWidth = 5
    ctx.stroke()

    return toTexture(canvas)
  })
}

/**
 * 8. Vertical Deep Navy UNDIP Ceremonial Banner Texture
 */
export function createUndipBannerTexture(): THREE.CanvasTexture {
  return assetCache.getTexture('z3-undip-vertical-banner', () => {
    const [canvas, ctx] = makeCanvas(512, 1024)

    const grad = ctx.createLinearGradient(0, 0, 0, 1024)
    grad.addColorStop(0, '#1A2838')
    grad.addColorStop(0.5, '#26394C')
    grad.addColorStop(1, '#141E2B')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 512, 1024)

    ctx.strokeStyle = '#B39459'
    ctx.lineWidth = 10
    ctx.strokeRect(20, 20, 472, 984)

    ctx.strokeStyle = 'rgba(233, 224, 208, 0.35)'
    ctx.lineWidth = 2
    ctx.strokeRect(36, 36, 440, 952)

    // Emblem Shield Silhouette
    ctx.save()
    ctx.translate(256, 380)
    ctx.beginPath()
    ctx.moveTo(0, -130)
    ctx.lineTo(105, -75)
    ctx.lineTo(85, 65)
    ctx.lineTo(0, 135)
    ctx.lineTo(-85, 65)
    ctx.lineTo(-105, -75)
    ctx.closePath()
    ctx.fillStyle = 'rgba(179, 148, 89, 0.16)'
    ctx.fill()
    ctx.strokeStyle = '#E5C47C'
    ctx.lineWidth = 6
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.fillStyle = '#E5C47C'
    ctx.font = 'bold 42px "Times New Roman", serif'
    ctx.fillText('1957', 0, 15)
    ctx.restore()

    ctx.textAlign = 'center'
    ctx.fillStyle = '#E5C47C'
    ctx.font = 'bold 54px "Times New Roman", Georgia, serif'
    ctx.fillText('UNDIP', 256, 610)

    ctx.fillStyle = '#E9E0D0'
    ctx.font = '24px "Segoe UI", system-ui, sans-serif'
    ctx.fillText('UNIVERSITAS', 256, 675)
    ctx.fillText('DIPONEGORO', 256, 710)

    ctx.fillStyle = 'rgba(179, 148, 89, 0.8)'
    ctx.font = 'italic 20px Georgia, serif'
    ctx.fillText('Noble • Valuable', 256, 790)

    return toTexture(canvas)
  })
}

/**
 * 9. Side Exhibition Wall Header Texture ("A Journey Through Time" / "The Legacy Lives On")
 */
export function createTimelineWallTexture(
  heading: string,
  subtitle: string,
  items: { year: string; title: string }[],
): THREE.CanvasTexture {
  const key = `z3-timeline-wall-${heading}`
  return assetCache.getTexture(key, () => {
    const [canvas, ctx] = makeCanvas(1024, 768)

    ctx.fillStyle = '#3E2A1E'
    ctx.fillRect(0, 0, 1024, 768)

    ctx.strokeStyle = '#B39459'
    ctx.lineWidth = 6
    ctx.strokeRect(20, 20, 984, 728)

    ctx.textAlign = 'left'
    ctx.fillStyle = '#F5EBDC'
    ctx.font = 'bold 48px "Times New Roman", Georgia, serif'
    ctx.fillText(heading, 56, 98)

    ctx.fillStyle = '#D9CBB5'
    ctx.font = 'italic 24px Georgia, serif'
    ctx.fillText(subtitle, 56, 138)

    // Horizontal Gold Timeline Spine
    ctx.strokeStyle = '#B39459'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(56, 210)
    ctx.lineTo(968, 210)
    ctx.stroke()

    let y = 265
    for (const item of items.slice(0, 5)) {
      ctx.fillStyle = '#E5C47C'
      ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif'
      ctx.fillText(item.year, 56, y)

      ctx.fillStyle = '#E9E0D0'
      ctx.font = '24px "Segoe UI", system-ui, sans-serif'
      ctx.fillText(item.title, 220, y, 740)

      ctx.strokeStyle = 'rgba(179, 148, 89, 0.25)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(56, y + 26)
      ctx.lineTo(968, y + 26)
      ctx.stroke()

      y += 92
    }

    ctx.fillStyle = '#E5C47C'
    ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif'
    ctx.fillText('KLIK PANEL UNTUK MENJELAJAHI LINIMASA INTERAKTIF', 56, 712)

    return toTexture(canvas)
  })
}

/**
 * 10. Touchscreen UI Graphic for Interactive Heritage Kiosks
 */
export function createKioskStandbyTexture(title: string, badge: string): THREE.CanvasTexture {
  const key = `z3-kiosk-screen-${title}`
  return assetCache.getTexture(key, () => {
    const [canvas, ctx] = makeCanvas(512, 320)

    const grad = ctx.createLinearGradient(0, 0, 512, 320)
    grad.addColorStop(0, '#16263A')
    grad.addColorStop(1, '#26394C')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 512, 320)

    ctx.strokeStyle = '#B39459'
    ctx.lineWidth = 6
    ctx.strokeRect(10, 10, 492, 300)

    ctx.textAlign = 'center'
    ctx.fillStyle = '#E5C47C'
    ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif'
    ctx.fillText(badge.toUpperCase(), 256, 62)

    ctx.fillStyle = '#F5EBDC'
    ctx.font = 'bold 28px "Times New Roman", Georgia, serif'
    ctx.fillText(title, 256, 130, 440)

    // Interactive touch cards preview
    ctx.fillStyle = 'rgba(233, 224, 208, 0.12)'
    ctx.fillRect(46, 165, 195, 72)
    ctx.fillRect(271, 165, 195, 72)
    ctx.strokeStyle = 'rgba(179, 148, 89, 0.6)'
    ctx.lineWidth = 2
    ctx.strokeRect(46, 165, 195, 72)
    ctx.strokeRect(271, 165, 195, 72)

    ctx.fillStyle = '#E9E0D0'
    ctx.font = '15px "Segoe UI", system-ui, sans-serif'
    ctx.fillText('Periode Sejarah', 143, 206)
    ctx.fillText('Arsip & Linimasa', 368, 206)

    ctx.fillStyle = '#E5C47C'
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif'
    ctx.fillText('SENTUH / KLIK KIOSK', 256, 280)

    return toTexture(canvas)
  })
}
