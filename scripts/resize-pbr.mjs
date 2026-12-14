import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'

sharp.cache(false)

const ROOT = 'public/textures/pbr'
const BACKUP = 'assets-src/pbr-backup'

const MAX = {
  'atrium-marble-floor': 2048,
  'atrium-travertine-primary': 2048,
  'atrium-travertine-secondary': 2048,
  'atrium-marble-emperador': 1024,
  'atrium-marble-accent': 1024,
  'atrium-plaster': 1024,
  'atrium-bronze-dark': 1024,
  'atrium-brass-aged': 1024,
  'atrium-walnut': 1024,
}

const failed = []

for (const [set, max] of Object.entries(MAX)) {
  const dir = path.join(ROOT, set)
  if (!fs.existsSync(dir)) { console.log('skip (tidak ada):', set); continue }

  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.webp'))) {
    const src = path.join(dir, file)
    try {
      const meta = await sharp(fs.readFileSync(src)).metadata()
      if (Math.max(meta.width, meta.height) <= max) continue

      const bak = path.join(BACKUP, set, file)
      fs.mkdirSync(path.dirname(bak), { recursive: true })
      if (!fs.existsSync(bak)) fs.copyFileSync(src, bak)

      const quality = file.startsWith('normal') ? 90 : 82
      const buf = await sharp(fs.readFileSync(bak))
        .resize(max, max, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality })
        .toBuffer()

      const tmp = src + '.tmp'
      fs.writeFileSync(tmp, buf)
      fs.renameSync(tmp, src)
      console.log(`${set}/${file}: ${meta.width}px -> ${max}px, ${(buf.length / 1048576).toFixed(2)} MB`)
    } catch (err) {
      failed.push(`${set}/${file} (${err.code || err.message})`)
      try { fs.rmSync(src + '.tmp', { force: true }) } catch {}
    }
  }
}

if (failed.length) {
  console.log('\nGAGAL, ulangi setelah menutup program yang membuka file ini:')
  failed.forEach((f) => console.log(' -', f))
}