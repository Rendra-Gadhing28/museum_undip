import * as THREE from 'three'
import { assetCache } from '../Zone1/cache'
import type { Zone2Exhibit } from './types'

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

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
  ctx.lineTo(x + width, y + height - radius)
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

/**
 * Creates high-fidelity canvas texture for Faculty panels
 */
export function createFacultyTexture(exhibit: Zone2Exhibit): THREE.CanvasTexture {
  const key = `zone2-faculty-tex-navy-${exhibit.id}`
  return assetCache.getTexture(key, () => {
    const [canvas, ctx] = makeCanvas(1024, 768)

    // Elegant IVORY parchment background (warm, never cold white)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 768)
    bgGrad.addColorStop(0, '#fdfaf2')
    bgGrad.addColorStop(0.5, '#f7f1e3')
    bgGrad.addColorStop(1, '#efe6d2')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, 1024, 768)

    // Outer Navy Border + Inner Navy Hairline
    ctx.strokeStyle = '#0f2d5c'
    ctx.lineWidth = 6
    ctx.strokeRect(20, 20, 984, 728)

    ctx.strokeStyle = 'rgba(15, 45, 92, 0.35)'
    ctx.lineWidth = 2
    ctx.strokeRect(32, 32, 960, 704)

    // Top Category & Period Badge — BLUE NAVY typography
    ctx.fillStyle = '#0f2d5c'
    ctx.font = 'bold 22px "Times New Roman", serif'
    ctx.textAlign = 'center'
    ctx.fillText('UNIVERSITAS DIPONEGORO • THE GROWTH OF KNOWLEDGE', 512, 70)

    // Navy ribbon for period
    roundRect(ctx, 380, 88, 264, 40, 8)
    ctx.fillStyle = '#e9eef8'
    ctx.fill()
    ctx.strokeStyle = '#1b3a66'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = '#123a6b'
    ctx.font = 'bold 22px system-ui, sans-serif'
    ctx.fillText(`DIDIRIKAN: ${exhibit.period}`, 512, 115)

    // Title — deep BLUE NAVY, auto-shrink for long faculty names
    const titleSize = exhibit.title.length > 42 ? 34 : exhibit.title.length > 34 ? 40 : 44
    ctx.fillStyle = '#0f2d5c'
    ctx.font = `bold ${titleSize}px "Times New Roman", Georgia, serif`
    ctx.fillText(exhibit.title, 512, 185)

    // Subtitle — softer navy
    ctx.fillStyle = '#2a5494'
    ctx.font = 'italic 24px Georgia, serif'
    ctx.fillText(exhibit.subtitle, 512, 230)

    // Navy Divider
    const divGrad = ctx.createLinearGradient(160, 0, 864, 0)
    divGrad.addColorStop(0, 'rgba(15, 45, 92, 0)')
    divGrad.addColorStop(0.5, 'rgba(15, 45, 92, 0.85)')
    divGrad.addColorStop(1, 'rgba(15, 45, 92, 0)')
    ctx.strokeStyle = divGrad
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(160, 260)
    ctx.lineTo(864, 260)
    ctx.stroke()

    // Decorative Emblem Box — navy fill with gold hairline
    roundRect(ctx, 80, 290, 240, 240, 16)
    ctx.fillStyle = '#12315c'
    ctx.fill()
    ctx.strokeStyle = '#c9a24b'
    ctx.lineWidth = 3
    ctx.stroke()

    // Emblem initials in ivory on navy
    const shortInitial = exhibit.title.includes('(')
      ? exhibit.title.split('(')[1].replace(')', '')
      : 'UNDIP'
    ctx.fillStyle = '#f7f1e3'
    ctx.font = `bold ${shortInitial.length > 4 ? 60 : 76}px system-ui, sans-serif`
    ctx.fillText(shortInitial, 200, 420)

    ctx.font = '16px system-ui, sans-serif'
    ctx.fillStyle = '#cbd8ee'
    ctx.fillText('FAKULTAS UNDIP', 200, 470)

    // Narrative Text — BLUE NAVY
    ctx.textAlign = 'left'
    ctx.fillStyle = '#1b3358'
    ctx.font = '22px system-ui, sans-serif'

    const words = exhibit.description.split(' ')
    let line = ''
    let y = 320
    const maxWidth = 580
    const startX = 360

    for (const w of words) {
      const testLine = line + w + ' '
      if (ctx.measureText(testLine).width > maxWidth) {
        ctx.fillText(line, startX, y)
        line = w + ' '
        y += 34
      } else {
        line = testLine
      }
    }
    ctx.fillText(line, startX, y)

    // Highlights bullets
    if (exhibit.highlights && exhibit.highlights.length > 0) {
      y += 30
      ctx.fillStyle = '#0f2d5c'
      ctx.font = 'bold 20px system-ui, sans-serif'
      ctx.fillText('KEUNGGULAN UTAMA:', startX, y)
      y += 28

      ctx.fillStyle = '#24467c'
      ctx.font = '18px system-ui, sans-serif'
      for (const h of exhibit.highlights.slice(0, 2)) {
        ctx.fillText(`★  ${h}`, startX, y)
        y += 30
      }
    }

    // Bottom Stats Bar — navy cells on ivory
    if (exhibit.stats && exhibit.stats.length > 0) {
      const statW = 900 / exhibit.stats.length
      exhibit.stats.forEach((st, i) => {
        const sx = 62 + i * statW
        roundRect(ctx, sx, 610, statW - 16, 80, 8)
        ctx.fillStyle = '#e9eef8'
        ctx.fill()
        ctx.strokeStyle = 'rgba(15, 45, 92, 0.35)'
        ctx.lineWidth = 1.5
        ctx.stroke()

        ctx.textAlign = 'center'
        ctx.fillStyle = '#0f2d5c'
        ctx.font = 'bold 22px system-ui, sans-serif'
        ctx.fillText(st.value, sx + (statW - 16) / 2, 645)

        ctx.fillStyle = '#41598a'
        ctx.font = '15px system-ui, sans-serif'
        ctx.fillText(st.label, sx + (statW - 16) / 2, 672)
      })
    }

    return toTexture(canvas)
  })
}

/**
 * Creates high-fidelity canvas texture for Research & Achievement panels
 */
export function createResearchTexture(exhibit: Zone2Exhibit): THREE.CanvasTexture {
  const key = `zone2-research-tex-${exhibit.id}`
  return assetCache.getTexture(key, () => {
    const [canvas, ctx] = makeCanvas(1024, 768)

    // Rich warm-tinged dark navy background
    const bgGrad = ctx.createLinearGradient(0, 0, 1024, 768)
    bgGrad.addColorStop(0, '#0a162b')
    bgGrad.addColorStop(0.5, '#07101f')
    bgGrad.addColorStop(1, '#050a14')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, 1024, 768)

    // Double Gold Frame with corner brackets
    ctx.strokeStyle = '#d4af37'
    ctx.lineWidth = 5
    ctx.strokeRect(24, 24, 976, 720)

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(36, 36, 952, 696)

    // Top Header Banner
    ctx.fillStyle = '#ffd700'
    ctx.font = 'bold 20px system-ui, sans-serif'
    ctx.textAlign = 'center'
    const catLabel =
      exhibit.category === 'research'
        ? 'PERKEMBANGAN PENDIDIKAN & PENELITIAN'
        : 'PRESTASI AKADEMIK & KONTRIBUSI MASYARAKAT'
    ctx.fillText(catLabel, 512, 72)

    // Period Chip
    roundRect(ctx, 420, 88, 184, 34, 6)
    ctx.fillStyle = 'rgba(245, 158, 11, 0.25)'
    ctx.fill()
    ctx.strokeStyle = '#f59e0b'
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.fillStyle = '#fbbf24'
    ctx.font = 'bold 18px system-ui, sans-serif'
    ctx.fillText(exhibit.period, 512, 111)

    // Main Title
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 40px "Times New Roman", Georgia, serif'
    ctx.fillText(exhibit.title, 512, 175)

    // Subtitle
    ctx.fillStyle = '#ffd54f'
    ctx.font = 'italic 23px Georgia, serif'
    ctx.fillText(exhibit.subtitle, 512, 218)

    // Divider
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.6)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(140, 246)
    ctx.lineTo(884, 246)
    ctx.stroke()

    // Left Visual Illustration Box (e.g. Ship / Marine / KKN / World Badge)
    roundRect(ctx, 64, 276, 260, 290, 12)
    ctx.fillStyle = '#0f223f'
    ctx.fill()
    ctx.strokeStyle = '#d4af37'
    ctx.lineWidth = 2
    ctx.stroke()

    // Custom Icon drawing
    ctx.fillStyle = '#fbbf24'
    ctx.textAlign = 'center'
    if (exhibit.id.includes('kelautan')) {
      ctx.font = '70px system-ui, sans-serif'
      ctx.fillText('', 194, 380)
      ctx.font = 'bold 20px system-ui, sans-serif'
      ctx.fillText('BINA KELAUTAN', 194, 440)
      ctx.font = '15px system-ui, sans-serif'
      ctx.fillStyle = '#cbd5e1'
      ctx.fillText('Pola Ilmiah Pokok Undip', 194, 470)
    } else if (exhibit.id.includes('kkn')) {
      ctx.font = '70px system-ui, sans-serif'
      ctx.fillText('', 194, 380)
      ctx.font = 'bold 20px system-ui, sans-serif'
      ctx.fillText('KKN TEMATIK', 194, 440)
      ctx.font = '15px system-ui, sans-serif'
      ctx.fillStyle = '#cbd5e1'
      ctx.fillText('Pengabdian Nusantara', 194, 470)
    } else if (exhibit.id.includes('global')) {
      ctx.font = '70px system-ui, sans-serif'
      ctx.fillText('', 194, 380)
      ctx.font = 'bold 20px system-ui, sans-serif'
      ctx.fillText('WORLD CLASS', 194, 440)
      ctx.font = '15px system-ui, sans-serif'
      ctx.fillStyle = '#cbd5e1'
      ctx.fillText('Top Global Ranking', 194, 470)
    } else {
      ctx.font = '70px system-ui, sans-serif'
      ctx.fillText('', 194, 380)
      ctx.font = 'bold 20px system-ui, sans-serif'
      ctx.fillText('HILIRISASI RISET', 194, 440)
      ctx.font = '15px system-ui, sans-serif'
      ctx.fillStyle = '#cbd5e1'
      ctx.fillText('Paten & Inovasi Bangsa', 194, 470)
    }

    // Right Narrative Body
    ctx.textAlign = 'left'
    ctx.fillStyle = '#f8fafc'
    ctx.font = '22px system-ui, sans-serif'

    const words = exhibit.description.split(' ')
    let line = ''
    let y = 300
    const maxWidth = 550
    const startX = 360

    for (const w of words) {
      const testLine = line + w + ' '
      if (ctx.measureText(testLine).width > maxWidth) {
        ctx.fillText(line, startX, y)
        line = w + ' '
        y += 34
      } else {
        line = testLine
      }
    }
    ctx.fillText(line, startX, y)

    // Highlights
    if (exhibit.highlights && exhibit.highlights.length > 0) {
      y += 24
      ctx.fillStyle = '#f59e0b'
      ctx.font = 'bold 20px system-ui, sans-serif'
      ctx.fillText('POIN KUNCI & DAMPAK:', startX, y)
      y += 28

      ctx.fillStyle = '#e2e8f0'
      ctx.font = '18px system-ui, sans-serif'
      for (const h of exhibit.highlights.slice(0, 2)) {
        ctx.fillText(`◆  ${h}`, startX, y)
        y += 30
      }
    }

    // Bottom Stats
    if (exhibit.stats && exhibit.stats.length > 0) {
      const statW = 900 / exhibit.stats.length
      exhibit.stats.forEach((st, i) => {
        const sx = 62 + i * statW
        roundRect(ctx, sx, 610, statW - 16, 80, 8)
        ctx.fillStyle = 'rgba(15, 34, 63, 0.75)'
        ctx.fill()
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)'
        ctx.lineWidth = 1.5
        ctx.stroke()

        ctx.textAlign = 'center'
        ctx.fillStyle = '#ffd700'
        ctx.font = 'bold 22px system-ui, sans-serif'
        ctx.fillText(st.value, sx + (statW - 16) / 2, 645)

        ctx.fillStyle = '#94a3b8'
        ctx.font = '15px system-ui, sans-serif'
        ctx.fillText(st.label, sx + (statW - 16) / 2, 672)
      })
    }

    return toTexture(canvas)
  })
}

/**
 * Creates texture for the Master Campus Transformation Diorama Plaque
 */
export function createDioramaPlaqueTexture(): THREE.CanvasTexture {
  return assetCache.getTexture('zone2-diorama-plaque-tex', () => {
    const [canvas, ctx] = makeCanvas(1024, 512)

    // Honed black obsidian / bronze metallic gradient
    const grad = ctx.createLinearGradient(0, 0, 1024, 512)
    grad.addColorStop(0, '#1c1710')
    grad.addColorStop(0.5, '#0f0c08')
    grad.addColorStop(1, '#1e1811')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 1024, 512)

    // Brushed gold frame
    ctx.strokeStyle = '#d4af37'
    ctx.lineWidth = 8
    ctx.strokeRect(16, 16, 992, 480)

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.4)'
    ctx.lineWidth = 2
    ctx.strokeRect(28, 28, 968, 456)

    // Text Header
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffd54f'
    ctx.font = 'bold 22px system-ui, sans-serif'
    ctx.fillText('DIORAMA MASTER KAMPUS • UNIVERSITAS DIPONEGORO', 512, 70)

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 42px "Times New Roman", Georgia, serif'
    ctx.fillText('TRANSFORMASI KAMPUS UNDIP', 512, 130)

    ctx.fillStyle = '#f59e0b'
    ctx.font = 'italic 24px Georgia, serif'
    ctx.fillText('Evolusi Spasial: Pleburan • Tembalang (180 Ha) • Teluk Awur Jepara', 512, 175)

    // Divider
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.6)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(120, 205)
    ctx.lineTo(904, 205)
    ctx.stroke()

    // 3 Campus Pillars
    const cols = [
      { name: 'PLEBURAN', era: '1956–1990an', desc: 'Kampus Heritage Kota Semarang' },
      { name: 'TEMBALANG', era: '1990an–Kini', desc: 'Kampus Utama Terpadu (180 Ha)' },
      { name: 'TELUK AWUR', era: '1988–Kini', desc: 'Sentra Riset Kelautan Jepara' },
    ]

    cols.forEach((col, i) => {
      const cx = 190 + i * 320
      roundRect(ctx, cx - 140, 235, 280, 200, 10)
      ctx.fillStyle = 'rgba(255, 215, 0, 0.08)'
      ctx.fill()
      ctx.strokeStyle = '#d4af37'
      ctx.lineWidth = 1.5
      ctx.stroke()

      ctx.fillStyle = '#ffd700'
      ctx.font = 'bold 26px system-ui, sans-serif'
      ctx.fillText(col.name, cx, 280)

      ctx.fillStyle = '#93c5fd'
      ctx.font = 'bold 18px system-ui, sans-serif'
      ctx.fillText(col.era, cx, 320)

      ctx.fillStyle = '#f1f5f9'
      ctx.font = '16px system-ui, sans-serif'
      ctx.fillText(col.desc, cx, 365)

      ctx.fillStyle = '#fbbf24'
      ctx.font = '14px system-ui, sans-serif'
      ctx.fillText('★ Klik untuk detail ★', cx, 405)
    })

    return toTexture(canvas)
  })
}

/**
 * Creates texture for the Grand Monument on the back wall
 */
export function createZone2MonumentTexture(): THREE.CanvasTexture {
  return assetCache.getTexture('zone2-monument-tex', () => {
    const [canvas, ctx] = makeCanvas(1536, 768)

    // Royal Blue & Gold Granite backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, 768)
    grad.addColorStop(0, '#0d1f3d')
    grad.addColorStop(0.5, '#081429')
    grad.addColorStop(1, '#050c18')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 1536, 768)

    // Monument Gold Frame
    ctx.strokeStyle = '#d4af37'
    ctx.lineWidth = 10
    ctx.strokeRect(30, 30, 1476, 708)

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)'
    ctx.lineWidth = 3
    ctx.strokeRect(48, 48, 1440, 672)

    // Header
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffd54f'
    ctx.font = 'bold 28px "Times New Roman", serif'
    ctx.fillText('ZONA II • UNIVERSITAS DIPONEGORO', 768, 110)

    // Monument Title
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 64px "Times New Roman", Georgia, serif'
    ctx.fillText('THE GROWTH OF KNOWLEDGE', 768, 195)

    // Subtitle
    ctx.fillStyle = '#ffd700'
    ctx.font = 'italic 32px Georgia, serif'
    ctx.fillText('Mekarnya Fakultas, Riset Unggulan, dan Pengabdian Bangsa', 768, 255)

    // Ornate Divider
    ctx.strokeStyle = '#d4af37'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(250, 290)
    ctx.lineTo(1286, 290)
    ctx.stroke()

    // Narrative Inscription
    ctx.fillStyle = '#f8fafc'
    ctx.font = '24px Georgia, serif'
    const quote =
      '"Dari benih cita-cita luhur di Kota Semarang, bertunas menjadi pohon pengetahuan agung yang menaungi 11 fakultas, ratusan riset bahari, dan puluhan ribu kader penerus kejayaan Indonesia."'
    ctx.fillText(quote, 768, 360)

    // 4 Key Pillars of Zone 2
    const pillars = [
      { num: 'I', title: 'Perkembangan Fakultas', sub: '11 Fakultas & Vokasi' },
      { num: 'II', title: 'Transformasi Kampus', sub: 'Pleburan ke Tembalang' },
      { num: 'III', title: 'Pendidikan & Riset', sub: 'PIP Bina Kelautan' },
      { num: 'IV', title: 'Prestasi & Pengabdian', sub: 'KKN & Reputasi Dunia' },
    ]

    const cardW = 310
    pillars.forEach((p, i) => {
      const cx = 160 + i * 330
      roundRect(ctx, cx, 430, cardW, 230, 12)
      ctx.fillStyle = 'rgba(15, 33, 64, 0.85)'
      ctx.fill()
      ctx.strokeStyle = '#d4af37'
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.fillStyle = '#ffd700'
      ctx.font = 'bold 44px "Times New Roman", serif'
      ctx.fillText(p.num, cx + cardW / 2, 490)

      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 22px system-ui, sans-serif'
      ctx.fillText(p.title, cx + cardW / 2, 550)

      ctx.fillStyle = '#94a3b8'
      ctx.font = '18px system-ui, sans-serif'
      ctx.fillText(p.sub, cx + cardW / 2, 595)
    })

    return toTexture(canvas)
  })
}

/**
 * Creates modal preview image data URL for Zone 2 exhibits
 */
export function createZone2ExhibitDataURL(exhibit: Zone2Exhibit): string {
  const [canvas, ctx] = makeCanvas(800, 600)

  // Rich gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 600)
  grad.addColorStop(0, '#0e1e38')
  grad.addColorStop(0.5, '#081224')
  grad.addColorStop(1, '#050a14')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 800, 600)

  // Border
  ctx.strokeStyle = '#d4af37'
  ctx.lineWidth = 5
  ctx.strokeRect(16, 16, 768, 568)

  // Text details
  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffd700'
  ctx.font = 'bold 20px system-ui, sans-serif'
  ctx.fillText('DOKUMEN & ARSIP RESMI MUSEUM VIRTUAL UNDIP', 400, 60)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 32px "Times New Roman", Georgia, serif'
  ctx.fillText(exhibit.title, 400, 120)

  ctx.fillStyle = '#ffd54f'
  ctx.font = 'italic 20px Georgia, serif'
  ctx.fillText(exhibit.subtitle, 400, 160)

  // Icon / Graphic
  roundRect(ctx, 260, 200, 280, 200, 16)
  ctx.fillStyle = '#142a4f'
  ctx.fill()
  ctx.strokeStyle = '#d4af37'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#ffd700'
  ctx.font = 'bold 50px system-ui, sans-serif'
  ctx.fillText(exhibit.shortLabel || 'UNDIP', 400, 315)

  // Category & Period
  ctx.fillStyle = '#94a3b8'
  ctx.font = '18px system-ui, sans-serif'
  ctx.fillText(`Kategori: ${exhibit.category.toUpperCase()} • Era: ${exhibit.period}`, 400, 440)

  // Badge
  if (exhibit.badge) {
    roundRect(ctx, 300, 470, 200, 40, 8)
    ctx.fillStyle = 'rgba(212, 175, 55, 0.2)'
    ctx.fill()
    ctx.strokeStyle = '#ffd700'
    ctx.stroke()

    ctx.fillStyle = '#ffd700'
    ctx.font = 'bold 16px system-ui, sans-serif'
    ctx.fillText(exhibit.badge, 400, 496)
  }

  return canvas.toDataURL('image/png')
}

/**
 * Aged Beige Limestone Flooring with subtle natural stone variation and warm taupe grout.
 * Palette: Aged Ivory (#D9CBB5 / #CFC1AA) & Antique Taupe (#8B765D)
 */
export function createHeritageLimestoneFloorTexture(): THREE.CanvasTexture {
  return assetCache.getTexture('zone2-heritage-limestone-floor', () => {
    const [canvas, ctx] = makeCanvas(1024, 1024)

    // Warm taupe grout background
    ctx.fillStyle = '#8B765D'
    ctx.fillRect(0, 0, 1024, 1024)

    const tileSize = 256
    const tones = ['#D9CBB5', '#D3C4AD', '#CFC1AA', '#DDD0BC']

    for (let ix = 0; ix < 4; ix++) {
      for (let iy = 0; iy < 4; iy++) {
        const x = ix * tileSize
        const y = iy * tileSize
        const tone = tones[(ix * 3 + iy * 5) % tones.length]
        ctx.fillStyle = tone
        ctx.fillRect(x + 3, y + 3, tileSize - 6, tileSize - 6)

        // Subtle warm stone veining (restrained, non-glossy)
        ctx.strokeStyle = 'rgba(139, 118, 93, 0.16)'
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(x + 18, y + 34)
        ctx.bezierCurveTo(x + 90, y + 90, x + 165, y + 140, x + tileSize - 24, y + tileSize - 22)
        ctx.stroke()

        ctx.strokeStyle = 'rgba(73, 55, 44, 0.08)'
        ctx.lineWidth = 0.9
        ctx.beginPath()
        ctx.moveTo(x + tileSize - 32, y + 22)
        ctx.bezierCurveTo(x + 170, y + 100, x + 95, y + 180, x + 22, y + tileSize - 28)
        ctx.stroke()

        // Inner bevel hairline
        ctx.strokeStyle = 'rgba(255, 248, 236, 0.25)'
        ctx.lineWidth = 1
        ctx.strokeRect(x + 5, y + 5, tileSize - 10, tileSize - 10)
      }
    }

    const tex = toTexture(canvas)
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    return tex
  })
}

/**
 * Central Indonesian-inspired geometric floor medallion (restrained Kawung / Ceplok motif).
 * Uses Aged Ivory, Heritage Walnut, Antique Taupe, Deep Heritage Navy, and Antique Brass.
 */
export function createJavaneseMedallionTexture(): THREE.CanvasTexture {
  return assetCache.getTexture('zone2-javanese-floor-medallion', () => {
    const [canvas, ctx] = makeCanvas(1024, 1024)
    const cx = 512
    const cy = 512

    // Base Aged Ivory stone
    ctx.fillStyle = '#D9CBB5'
    ctx.fillRect(0, 0, 1024, 1024)

    // Outer Heritage Walnut border
    ctx.strokeStyle = '#49372C'
    ctx.lineWidth = 34
    ctx.strokeRect(24, 24, 976, 976)

    // Antique Brass outer & inner inlay lines
    ctx.strokeStyle = '#A88650'
    ctx.lineWidth = 6
    ctx.strokeRect(52, 52, 920, 920)
    ctx.strokeRect(72, 72, 880, 880)

    // Outer circular ring — Antique Taupe
    ctx.beginPath()
    ctx.arc(cx, cy, 405, 0, Math.PI * 2)
    ctx.fillStyle = '#CFC1AA'
    ctx.fill()
    ctx.strokeStyle = '#49372C'
    ctx.lineWidth = 14
    ctx.stroke()

    // Brass ring inlay
    ctx.beginPath()
    ctx.arc(cx, cy, 382, 0, Math.PI * 2)
    ctx.strokeStyle = '#A88650'
    ctx.lineWidth = 4
    ctx.stroke()

    // Deep Heritage Navy band
    ctx.beginPath()
    ctx.arc(cx, cy, 336, 0, Math.PI * 2)
    ctx.fillStyle = '#302C38'
    ctx.fill()
    ctx.strokeStyle = '#A88650'
    ctx.lineWidth = 4
    ctx.stroke()

    // Inner Aged Ivory field
    ctx.beginPath()
    ctx.arc(cx, cy, 276, 0, Math.PI * 2)
    ctx.fillStyle = '#D9CBB5'
    ctx.fill()

    // 8-fold Javanese Kawung / Ceplok geometric petals (restrained & symmetrical)
    const petalCount = 8
    for (let i = 0; i < petalCount; i++) {
      const angle = (i * Math.PI * 2) / petalCount
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(angle)

      // Outer petal in Antique Taupe
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(64, -120, 0, -245)
      ctx.quadraticCurveTo(-64, -120, 0, 0)
      ctx.fillStyle = i % 2 === 0 ? 'rgba(139, 118, 93, 0.35)' : 'rgba(73, 55, 44, 0.22)'
      ctx.fill()
      ctx.strokeStyle = '#A88650'
      ctx.lineWidth = 2.5
      ctx.stroke()

      // Inner diamond motif in Deep Heritage Navy
      ctx.beginPath()
      ctx.moveTo(0, -55)
      ctx.lineTo(22, -120)
      ctx.lineTo(0, -185)
      ctx.lineTo(-22, -120)
      ctx.closePath()
      ctx.fillStyle = '#302C38'
      ctx.fill()
      ctx.strokeStyle = '#A88650'
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.restore()
    }

    // Center compass / Surya Majapahit restrained octagon in Walnut + Brass
    ctx.beginPath()
    ctx.arc(cx, cy, 68, 0, Math.PI * 2)
    ctx.fillStyle = '#49372C'
    ctx.fill()
    ctx.strokeStyle = '#A88650'
    ctx.lineWidth = 4
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(cx, cy, 34, 0, Math.PI * 2)
    ctx.fillStyle = '#A88650'
    ctx.fill()

    return toTexture(canvas)
  })
}

/**
 * Deep Heritage Navy signage plate with Antique Brass border & gold typography
 * for the 5 Historical Gallery Portals.
 */
export function createHistoricalSignageTexture(
  doorNumber: string,
  title: string,
  subtitle: string,
): THREE.CanvasTexture {
  const key = `zone2-portal-signage-${doorNumber}-${title}`
  return assetCache.getTexture(key, () => {
    const [canvas, ctx] = makeCanvas(768, 256)

    // Deep Heritage Navy (#302C38) gradient
    const grad = ctx.createLinearGradient(0, 0, 768, 256)
    grad.addColorStop(0, '#302C38')
    grad.addColorStop(0.5, '#373241')
    grad.addColorStop(1, '#28242F')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 768, 256)

    // Antique Brass outer & inner border
    ctx.strokeStyle = '#A88650'
    ctx.lineWidth = 8
    ctx.strokeRect(10, 10, 748, 236)

    ctx.strokeStyle = 'rgba(168, 134, 80, 0.45)'
    ctx.lineWidth = 2
    ctx.strokeRect(22, 22, 724, 212)

    // Corner geometric accents
    const corners = [
      [22, 22],
      [746, 22],
      [22, 234],
      [746, 234],
    ]
    ctx.fillStyle = '#A88650'
    for (const [cx, cy] of corners) {
      ctx.fillRect(cx - 5, cy - 5, 10, 10)
    }

    // Room number badge
    ctx.textAlign = 'center'
    ctx.fillStyle = '#C4A269'
    ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif'
    ctx.fillText(doorNumber.toUpperCase(), 384, 66)

    // Main title in Gold / Aged Ivory
    ctx.fillStyle = '#F2E5C8'
    ctx.font = 'bold 42px "Times New Roman", Georgia, serif'
    ctx.fillText(title, 384, 134, 680)

    // Divider line
    ctx.strokeStyle = 'rgba(168, 134, 80, 0.7)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(164, 158)
    ctx.lineTo(604, 158)
    ctx.stroke()

    // Subtitle
    ctx.fillStyle = '#D9CBB5'
    ctx.font = '22px "Segoe UI", system-ui, sans-serif'
    ctx.fillText(subtitle, 384, 200, 680)

    return toTexture(canvas)
  })
}

/**
 * Central Museum Directory Board texture for Zone 2 Base Zone.
 * Lists the 5 gallery portals and verified Zone 2 theme.
 */
export function createZone2DirectoryTexture(): THREE.CanvasTexture {
  return assetCache.getTexture('zone2-directory-board-tex', () => {
    const [canvas, ctx] = makeCanvas(768, 1024)

    // Deep Heritage Navy background
    ctx.fillStyle = '#302C38'
    ctx.fillRect(0, 0, 768, 1024)

    // Antique Brass border
    ctx.strokeStyle = '#A88650'
    ctx.lineWidth = 10
    ctx.strokeRect(18, 18, 732, 988)

    ctx.strokeStyle = 'rgba(217, 203, 181, 0.35)'
    ctx.lineWidth = 2
    ctx.strokeRect(34, 34, 700, 956)

    ctx.textAlign = 'center'
    ctx.fillStyle = '#C4A269'
    ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif'
    ctx.fillText('UNIVERSITAS DIPONEGORO • ZONA 2', 384, 88)

    ctx.fillStyle = '#F2E5C8'
    ctx.font = 'bold 38px "Times New Roman", Georgia, serif'
    ctx.fillText('THE GROWTH OF KNOWLEDGE', 384, 140)

    ctx.fillStyle = '#D9CBB5'
    ctx.font = 'italic 22px Georgia, serif'
    ctx.fillText('Peta Panduan 5 Ruang Galeri', 384, 180)

    ctx.strokeStyle = '#A88650'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(110, 210)
    ctx.lineTo(658, 210)
    ctx.stroke()

    const entries = [
      { num: 'RUANG 01 • SAYAP KIRI', title: 'Fakultas Perintis (1957–1961)', sub: 'FH, FEB, FT, FK' },
      { num: 'RUANG 02 • SAYAP KIRI', title: 'Ekspansi Keilmuan', sub: 'FPP, FIB, FISIP, FPIK, FSM, FKM, FPsi' },
      { num: 'RUANG 03 • SAYAP KANAN', title: 'Transformasi Kampus', sub: 'Pleburan, Tembalang & Jepara' },
      { num: 'RUANG 04 • SAYAP KANAN', title: 'Riset & Inovasi', sub: 'PIP Bina Kelautan & Hilirisasi Paten' },
      { num: 'RUANG 05 • SUMBU BELAKANG', title: 'Pengabdian & Reputasi', sub: 'KKN Tematik 3T & Peringkat Global' },
    ]

    let y = 265
    for (const item of entries) {
      roundRect(ctx, 64, y, 640, 122, 10)
      ctx.fillStyle = 'rgba(217, 203, 181, 0.08)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(168, 134, 80, 0.55)'
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.textAlign = 'left'
      ctx.fillStyle = '#C4A269'
      ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif'
      ctx.fillText(item.num, 92, y + 36)

      ctx.fillStyle = '#F5EBDC'
      ctx.font = 'bold 28px "Times New Roman", Georgia, serif'
      ctx.fillText(item.title, 92, y + 74)

      ctx.fillStyle = '#D9CBB5'
      ctx.font = '20px "Segoe UI", system-ui, sans-serif'
      ctx.fillText(item.sub, 92, y + 105)

      y += 140
    }

    ctx.textAlign = 'center'
    ctx.fillStyle = '#C4A269'
    ctx.font = '18px "Segoe UI", system-ui, sans-serif'
    ctx.fillText('Dekati papan ini atau klik pintu galeri untuk menjelajah', 384, 968)

    return toTexture(canvas)
  })
}
