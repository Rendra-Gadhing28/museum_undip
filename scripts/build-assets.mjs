/**
 * Pipeline Tekstur KTX2 per Tier (O-3: 512-color / 1K / 2K)
 *
 *   node scripts/build-assets.mjs [--only-atrium] [--set=nama-set] [--force] [--eval]
 *
 * - Sumber: pakai cadangan di assets-src/pbr-backup bila ada (kualitas asli),
 *   kalau tidak pakai public/textures/pbr.
 * - Varian per tier:
 *     low  : color/emissive saja -> max 512x512, basis-lz (ETC1S, qlevel 160)
 *     mid  : semua map           -> max 1024x1024 (1K)
 *     high : color/normal        -> sesuai TIER_MAX_SIZE (2K untuk 3 set Atrium),
 *            roughness/ao/metal  -> tetap max 1024x1024 (1K, frekuensi rendah)
 * - Output .ktx2 berhash ke public/textures/pbr-ktx2/ + manifest JSON (dengan bytes, w, h, codec).
 */
import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

sharp.cache(false)

const PBR_SRC_DIR = path.resolve('public/textures/pbr')
const ASSETS_SRC_WEBP_DIR = path.resolve('assets-src/textures/pbr-webp')
const BACKUP_DIR = path.resolve('assets-src/pbr-backup')
const KTX2_OUT_DIR = path.resolve('public/textures/pbr-ktx2')
const MANIFEST_PATH = path.resolve('src/gallery/runtime/ktx2Manifest.json')
const TMP_DIR = path.resolve('.tmp-ktx2-build')

const onlyAtrium = process.argv.includes('--only-atrium')
const force = process.argv.includes('--force')
const evalOnly = process.argv.includes('--eval')
const onlySet = process.argv.find((a) => a.startsWith('--set='))?.slice(6)

const TIER_MAX_SIZE = {
  'atrium-travertine-primary': 2048,
  'atrium-travertine-secondary': 2048,
  'atrium-marble-floor': 2048,
  'atrium-plaster': 1024,
  'atrium-bronze-dark': 1024,
  'atrium-brass-aged': 1024,
  'atrium-walnut': 1024,
  'atrium-marble-emperador': 1024,
  'atrium-marble-accent': 1024,
  'subroom-marble-black': 1024,
  'subroom-concrete-charcoal': 1024,
  'subroom-slate-floor': 1024,
  'subroom-brass-antique': 512,
  'wood-dark': 1024,
  'wood-light': 1024,
  'wood-oak-natural': 1024,
  'metal-anodized-black': 1024,
  'plaster-white': 512,
  'granite-dark': 512,
  'metal-gold': 512,
  'coffee-table': 512,
  'fabric-velvet': 512,
  'marble-light': 1024,
  'marble-accent': 1024,
  'marble-undip': 1024,
  'zona2-tiles': 1024,
  'zona2-wood': 1024,
  'zona2-fabric': 512,
  'zona2-wicker': 512,
  'zona3-fabric-dark': 1024,
}

function ensureKtx() {
  try {
    execFileSync('ktx', ['--version'], { stdio: 'ignore' })
  } catch {
    console.error('[build-assets] `ktx` tidak ditemukan di PATH.')
    console.error('Pastikan C:\\Program Files\\KTX-Software\\bin ada di PATH, lalu buka ulang terminal.')
    process.exit(1)
  }
}

function runKtx(args) {
  try {
    execFileSync('ktx', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  } catch (err) {
    console.error('[build-assets] ktx gagal:', ['ktx', ...args].join(' '))
    console.error(String(err.stderr || err.stdout || err.message))
    throw err
  }
}

function ktxArgs(kind, qlevel = 160, forceEtc1sLinear = false) {
  const common = ['create', '--generate-mipmap', '--mipmap-filter', 'lanczos4']
  if (kind === 'color') {
    return [
      ...common,
      '--format', 'R8G8B8_SRGB',
      '--assign-tf', 'srgb',
      '--encode', 'basis-lz', '--clevel', '2', '--qlevel', String(qlevel),
    ]
  }
  if (forceEtc1sLinear) {
    return [
      ...common,
      '--format', 'R8G8B8_UNORM',
      '--assign-tf', 'linear',
      '--encode', 'basis-lz', '--clevel', '2', '--qlevel', String(qlevel),
    ]
  }
  return [
    ...common,
    '--format', 'R8G8B8_UNORM',
    '--assign-tf', 'linear',
    '--encode', 'uastc', '--uastc-quality', '2',
    '--uastc-rdo', '--uastc-rdo-l', kind === 'normal' ? '0.5' : '1.0',
    '--zstd', '18',
  ]
}

function snapPowerOfTwo(n, maxCap) {
  const capped = Math.min(n, maxCap)
  let pot = 64
  while (pot * 2 <= capped) pot *= 2
  return pot
}

async function targetSize(srcPath, maxCap) {
  const meta = await sharp(fs.readFileSync(srcPath)).metadata()
  return {
    w: snapPowerOfTwo(meta.width ?? maxCap, maxCap),
    h: snapPowerOfTwo(meta.height ?? maxCap, maxCap),
  }
}

async function toRgbPng(srcPath, outPng, w, h) {
  await sharp(fs.readFileSync(srcPath))
    .resize(w, h, { fit: 'fill' })
    .removeAlpha()
    .toColourspace('srgb')
    .png()
    .toFile(outPng)
}

function sha10(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex').slice(0, 10)
}

function findSlot(setName, slot) {
  for (const dir of [
    path.join(BACKUP_DIR, setName),
    path.join(ASSETS_SRC_WEBP_DIR, setName),
    path.join(PBR_SRC_DIR, setName),
  ]) {
    if (!fs.existsSync(dir)) continue
    for (const ext of ['webp', 'png', 'jpg', 'jpeg']) {
      const p = path.join(dir, `${slot}.${ext}`)
      if (fs.existsSync(p)) return p
    }
  }
  return null
}

function discoverSetNames() {
  const names = new Set()
  for (const dir of [BACKUP_DIR, ASSETS_SRC_WEBP_DIR, PBR_SRC_DIR]) {
    if (!fs.existsSync(dir)) continue
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      if (d.isDirectory()) names.add(d.name)
    }
  }
  for (const k of Object.keys(TIER_MAX_SIZE)) names.add(k)
  return Array.from(names).filter((n) => (onlySet ? n === onlySet : !onlyAtrium || n.startsWith('atrium-')))
}

async function runEvaluation() {
  const sampleSet = 'atrium-marble-floor'
  const colorSrc = findSlot(sampleSet, 'color')
  const roughSrc = findSlot(sampleSet, 'roughness')
  if (!colorSrc || !roughSrc) {
    console.log('[eval] Sumber atrium-marble-floor tidak ditemukan di assets-src/pbr-backup atau public/textures/pbr.')
    return
  }
  const pngColor = path.join(TMP_DIR, 'eval-color-512.png')
  const pngRough = path.join(TMP_DIR, 'eval-rough-1024.png')
  await toRgbPng(colorSrc, pngColor, 512, 512)
  await toRgbPng(roughSrc, pngRough, 1024, 1024)

  const jobs = [
    ['color 512 ETC1S q=160', ktxArgs('color', 160), pngColor, 'eval-c160.ktx2'],
    ['color 512 ETC1S q=128', ktxArgs('color', 128), pngColor, 'eval-c128.ktx2'],
    ['roughness 1K UASTC+zstd', ktxArgs('linear'), pngRough, 'eval-ruastc.ktx2'],
    ['roughness 1K ETC1S q=160', ktxArgs('linear', 160, true), pngRough, 'eval-retc1s.ktx2'],
  ]
  console.log('\n=== EVALUASI KOMPRESI (O-3) ===')
  for (const [label, args, src, outName] of jobs) {
    const out = path.join(TMP_DIR, outName)
    runKtx([...args, src, out])
    const kb = (fs.statSync(out).size / 1024).toFixed(1)
    console.log(`  ${label.padEnd(28)}: ${kb} KB`)
  }
}

async function main() {
  ensureKtx()
  fs.mkdirSync(KTX2_OUT_DIR, { recursive: true })
  fs.mkdirSync(TMP_DIR, { recursive: true })
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true })

  try {
    if (evalOnly) {
      await runEvaluation()
      return
    }

    const oldManifest =
      fs.existsSync(MANIFEST_PATH) ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) : {}
    const manifest = { ...oldManifest }
    const sets = discoverSetNames()

    let encodedCount = 0

    const encodeVariant = async (setName, slot, srcPath, kind, maxCap, qlevel = 160) => {
      const { w, h } = await targetSize(srcPath, maxCap)
      const tmpPng = path.join(TMP_DIR, `${setName}-${slot}-${w}.png`)
      const tmpKtx = path.join(TMP_DIR, `${setName}-${slot}-${w}.ktx2`)
      await toRgbPng(srcPath, tmpPng, w, h)
      runKtx([...ktxArgs(kind, qlevel), tmpPng, tmpKtx])
      const outName = `${setName}-${slot}-${w}.${sha10(tmpKtx)}.ktx2`
      const outAbs = path.join(KTX2_OUT_DIR, outName)
      fs.copyFileSync(tmpKtx, outAbs)
      encodedCount++
      return {
        url: `/textures/pbr-ktx2/${outName}`,
        bytes: fs.statSync(outAbs).size,
        w,
        h,
        codec: kind === 'color' ? 'etc1s' : 'uastc',
      }
    }

    for (const setName of sets) {
      const highCap = TIER_MAX_SIZE[setName] ?? 1024
      const slots = [
        ['color', 'color'],
        ['emissive', 'color'],
        ['normal', 'normal'],
        ['ao', 'linear'],
        ['roughness', 'linear'],
        ['metalness', 'linear'],
      ]

      for (const [slot, kind] of slots) {
        const src = findSlot(setName, slot)
        if (!src) continue

        const key = `/textures/pbr/${setName}/${slot}.webp`
        if (!force && typeof manifest[key] === 'object' && manifest[key]?.variants) {
          continue
        }

        const isLinear = kind === 'linear'
        const effectiveHighCap = isLinear ? Math.min(highCap, 1024) : highCap
        const midCap = Math.min(effectiveHighCap, 1024)

        const highMeta = await encodeVariant(setName, slot, src, kind, effectiveHighCap, 160)
        const midMeta =
          midCap === effectiveHighCap
            ? highMeta
            : await encodeVariant(setName, slot, src, kind, midCap, 160)

        const variants = {
          mid: midMeta,
          high: highMeta,
        }
        if (kind === 'color') {
          variants.low = await encodeVariant(setName, slot, src, 'color', 512, 160)
        }

        manifest[key] = {
          url: highMeta.url,
          variants,
        }
        console.log(`  ok  ${setName}/${slot} -> high=${highMeta.w}px (${(highMeta.bytes / 1024).toFixed(1)} KB)`)
      }
    }

    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n')
    console.log(`\n[build-assets] Selesai: ${encodedCount} varian di-encode ke ${MANIFEST_PATH}`)
  } finally {
    try {
      fs.rmSync(TMP_DIR, { recursive: true, force: true })
    } catch {
      // Ignore Windows transient lock on temp dir
    }
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
