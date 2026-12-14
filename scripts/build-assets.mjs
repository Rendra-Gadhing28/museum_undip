/**
 * Fase 5: Pipeline Tekstur KTX2 (ktx create, KTX-Software v4.4+/v5)
 *
 *   node scripts/build-assets.mjs [--only-atrium] [--set=nama-set] [--force]
 *
 * - Sumber: pakai cadangan di assets-src/pbr-backup bila ada (kualitas asli),
 *   kalau tidak pakai public/textures/pbr.
 * - Resize ke power-of-two sesuai tier, lalu encode:
 *     color/emissive -> basis-lz (ETC1S, sRGB)
 *     normal/ao/roughness/metalness/orm -> uastc (linear, RDO, zstd)
 * - ORM (R=AO, G=Roughness, B=Metalness) hanya untuk set yang punya ketiganya.
 * - Output .ktx2 berhash ke public/textures/pbr-ktx2/ + manifest JSON.
 */
import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

sharp.cache(false) // hindari file terkunci di Windows

const PBR_SRC_DIR = path.resolve('public/textures/pbr')
const BACKUP_DIR = path.resolve('assets-src/pbr-backup')
const KTX2_OUT_DIR = path.resolve('public/textures/pbr-ktx2')
const MANIFEST_PATH = path.resolve('src/gallery/runtime/ktx2Manifest.json')
const TMP_DIR = path.resolve('.tmp-ktx2-build')

const onlyAtrium = process.argv.includes('--only-atrium')
const force = process.argv.includes('--force')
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

function ktxArgs(kind) {
  const common = ['create', '--generate-mipmap', '--mipmap-filter', 'lanczos4']
  if (kind === 'color') {
    return [
      ...common,
      '--format', 'R8G8B8_SRGB',
      '--assign-tf', 'srgb',
      '--encode', 'basis-lz', '--clevel', '2', '--qlevel', '160',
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
    .toColourspace('srgb') // paksa 3 kanal 8-bit (tanpa konversi gamma)
    .png()
    .toFile(outPng)
}

async function packOrmPng(aoPath, roughPath, metalPath, outPng, w, h) {
  const grey = (p) =>
    sharp(fs.readFileSync(p)).resize(w, h, { fit: 'fill' }).greyscale().raw().toBuffer()
  const [ao, rough, metal] = await Promise.all([grey(aoPath), grey(roughPath), grey(metalPath)])
  const rgb = Buffer.alloc(w * h * 3)
  for (let i = 0; i < w * h; i++) {
    rgb[i * 3] = ao[i]
    rgb[i * 3 + 1] = rough[i]
    rgb[i * 3 + 2] = metal[i]
  }
  await sharp(rgb, { raw: { width: w, height: h, channels: 3 } }).png().toFile(outPng)
}

function sha10(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex').slice(0, 10)
}

function findSlot(setName, slot) {
  for (const dir of [path.join(BACKUP_DIR, setName), path.join(PBR_SRC_DIR, setName)]) {
    for (const ext of ['webp', 'png', 'jpg', 'jpeg']) {
      const p = path.join(dir, `${slot}.${ext}`)
      if (fs.existsSync(p)) return p
    }
  }
  return null
}

async function main() {
  ensureKtx()
  fs.mkdirSync(KTX2_OUT_DIR, { recursive: true })
  fs.mkdirSync(TMP_DIR, { recursive: true })
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true })

  const manifest =
    fs.existsSync(MANIFEST_PATH) && !force ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) : {}

  const sets = fs
    .readdirSync(PBR_SRC_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .filter((n) => (onlySet ? n === onlySet : !onlyAtrium || n.startsWith('atrium-')))

  let count = 0
  let skipped = 0
  let rawBytes = 0
  let ktxBytes = 0

  const finish = (setName, slot, tmpPng, kind, w, h) => {
    const key = `/textures/pbr/${setName}/${slot}.webp`
    const tmpKtx = path.join(TMP_DIR, `${setName}-${slot}.ktx2`)
    runKtx([...ktxArgs(kind), tmpPng, tmpKtx])
    const outName = `${setName}-${slot}.${sha10(tmpKtx)}.ktx2`
    fs.copyFileSync(tmpKtx, path.join(KTX2_OUT_DIR, outName))
    manifest[key] = `/textures/pbr-ktx2/${outName}`
    const kb = (fs.statSync(path.join(KTX2_OUT_DIR, outName)).size / 1024).toFixed(1)
    rawBytes += Math.round(w * h * 4 * 1.333)
    ktxBytes += Math.round(w * h * 1 * 1.333)
    count++
    console.log(`  ok  ${setName}/${slot} (${w}x${h}, ${kind}) -> ${outName} (${kb} KB)`)
  }

  const alreadyDone = (setName, slot) => {
    const v = manifest[`/textures/pbr/${setName}/${slot}.webp`]
    return !force && v && fs.existsSync(path.join(KTX2_OUT_DIR, path.basename(v)))
  }

  try {
    for (const setName of sets) {
      const maxCap = TIER_MAX_SIZE[setName] ?? 1024
      console.log(`[${setName}] max ${maxCap}px`)

      const files = {
        color: findSlot(setName, 'color'),
        emissive: findSlot(setName, 'emissive'),
        normal: findSlot(setName, 'normal'),
        ao: findSlot(setName, 'ao'),
        roughness: findSlot(setName, 'roughness'),
        metalness: findSlot(setName, 'metalness'),
      }

      const single = async (slot, kind) => {
        if (!files[slot]) return
        if (alreadyDone(setName, slot)) { skipped++; return }
        const { w, h } = await targetSize(files[slot], maxCap)
        const png = path.join(TMP_DIR, `${setName}-${slot}.png`)
        await toRgbPng(files[slot], png, w, h)
        finish(setName, slot, png, kind, w, h)
      }

      await single('color', 'color')
      await single('emissive', 'color')
      await single('normal', 'normal')

      if (files.ao && files.roughness && files.metalness) {
        if (alreadyDone(setName, 'orm')) {
          skipped++
        } else {
          const { w, h } = await targetSize(files.roughness, maxCap)
          const png = path.join(TMP_DIR, `${setName}-orm.png`)
          await packOrmPng(files.ao, files.roughness, files.metalness, png, w, h)
          finish(setName, 'orm', png, 'linear', w, h)
        }
      } else {
        await single('ao', 'linear')
        await single('roughness', 'linear')
        await single('metalness', 'linear')
      }
    }

    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n')
    const mb = (b) => (b / 1048576).toFixed(1)
    console.log(`\n[build-assets] ${count} tekstur di-encode, ${skipped} dilewati.`)
    console.log(`[build-assets] Estimasi VRAM: RGBA8 ${mb(rawBytes)} MB -> terkompresi ~${mb(ktxBytes)} MB`)
  } finally {
    fs.rmSync(TMP_DIR, { recursive: true, force: true })
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})