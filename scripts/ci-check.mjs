/**
 * Fase 10: CI Gate — Validasi glTF, Batas Ukuran Aset, & Batas Ukuran Bundle
 *
 *   node scripts/ci-check.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { validateBytes } from 'gltf-validator'

const MAX_SINGLE_GLB_BYTES = 2 * 1024 * 1024 // 2 MB
const MAX_TOTAL_GLB_BYTES = 5 * 1024 * 1024 // 5 MB
const MAX_DIST_TOTAL_BYTES = 150 * 1024 * 1024 // 150 MB
const MAX_INDEX_GZIP_BYTES = 80 * 1024 // 80 KB
const MAX_ZONE1_GZIP_BYTES = 150 * 1024 // 150 KB

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return []
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(full))
    else out.push(full)
  }
  return out
}

const errors = []

// 1. Validasi glTF & batas ukuran GLB
const glbFiles = walkFiles('public').filter((f) => f.toLowerCase().endsWith('.glb'))
if (glbFiles.length === 0) {
  errors.push('Tidak ada file .glb ditemukan di public/')
}

let totalGlbBytes = 0
for (const file of glbFiles) {
  const buf = fs.readFileSync(file)
  totalGlbBytes += buf.length
  if (buf.length > MAX_SINGLE_GLB_BYTES) {
    errors.push(`GLB melebihi batas 2 MB: ${file} (${(buf.length / 1048576).toFixed(2)} MB)`)
  }
  const report = await validateBytes(new Uint8Array(buf))
  if (report.issues.numErrors > 0) {
    errors.push(`glTF-Validator gagal untuk ${file}: ${report.issues.numErrors} error`)
  }
}

if (totalGlbBytes > MAX_TOTAL_GLB_BYTES) {
  errors.push(`Total GLB melebihi batas 5 MB: ${(totalGlbBytes / 1048576).toFixed(2)} MB`)
}

// 2. Batas ukuran dist/ & bundle JS (requires npm run build first)
if (!fs.existsSync('dist')) {
  errors.push('Direktori dist/ tidak ditemukan — jalankan `npm run build` terlebih dahulu.')
} else {
  const distFiles = walkFiles('dist')
  const totalDistBytes = distFiles.reduce((acc, f) => acc + fs.statSync(f).size, 0)
  if (totalDistBytes > MAX_DIST_TOTAL_BYTES) {
    errors.push(`Total dist/ melebihi batas 150 MB: ${(totalDistBytes / 1048576).toFixed(2)} MB`)
  }

  const assetsDir = path.join('dist', 'assets')
  const jsFiles = fs.existsSync(assetsDir)
    ? fs.readdirSync(assetsDir).filter((f) => f.endsWith('.js'))
    : []

  const indexChunk = jsFiles.find((f) => f.startsWith('index-'))
  const zone1Chunk = jsFiles.find((f) => f.startsWith('Zone1-'))
  const zone2Chunk = jsFiles.find((f) => f.startsWith('Zone2-'))
  const zone3Chunk = jsFiles.find((f) => f.startsWith('Zone3-'))

  if (!indexChunk) errors.push('Chunk awal index-*.js tidak ditemukan')
  else {
    const gz = zlib.gzipSync(fs.readFileSync(path.join(assetsDir, indexChunk))).length
    if (gz > MAX_INDEX_GZIP_BYTES) {
      errors.push(`Bundle awal ${indexChunk} gzip ${(gz / 1024).toFixed(1)} KB > 80 KB`)
    }
    console.log(`[ci-check] index chunk: ${indexChunk} (gzip ${(gz / 1024).toFixed(1)} KB)`)
  }

  if (zone1Chunk) {
    const gz = zlib.gzipSync(fs.readFileSync(path.join(assetsDir, zone1Chunk))).length
    if (gz > MAX_ZONE1_GZIP_BYTES) {
      errors.push(`Chunk ${zone1Chunk} gzip ${(gz / 1024).toFixed(1)} KB > 150 KB`)
    }
    console.log(`[ci-check] Zone1 chunk: ${zone1Chunk} (gzip ${(gz / 1024).toFixed(1)} KB)`)
  }

  if (!zone2Chunk) errors.push('Lazy chunk Zone2-*.js tidak ditemukan (terbawa ke bundle awal?)')
  if (!zone3Chunk) errors.push('Lazy chunk Zone3-*.js tidak ditemukan (terbawa ke bundle awal?)')

  console.log(`[ci-check] GLB valid: ${glbFiles.length} file (${(totalGlbBytes / 1048576).toFixed(2)} MB total)`)
  console.log(`[ci-check] Total dist/: ${(totalDistBytes / 1048576).toFixed(2)} MB`)
}

if (errors.length > 0) {
  console.error('\n[ci-check] GAGAL:')
  for (const e of errors) console.error('  -', e)
  process.exit(1)
}
console.log('[ci-check] Semua gate CI lolos.')
