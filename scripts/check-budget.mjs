/**
 * Guard Anggaran Performa (O-6)
 *
 *   node scripts/check-budget.mjs
 *
 * Memeriksa ukuran dist/, chunk JS/CSS, GLB, resolusi KTX2, jalur kritis,
 * file 0-byte, aset orphan, referensi hilang, dan header immutable non-hash.
 * Tanpa dependensi eksternal (hanya Node.js built-in).
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const BUDGET_PATH = path.join(ROOT, 'perf-budget.json')
const DIST_DIR = path.join(ROOT, 'dist')
const PUBLIC_DIR = path.join(ROOT, 'public')
const MANIFEST_PATH = path.join(ROOT, 'src/gallery/runtime/ktx2Manifest.json')
const INDEX_HTML_PATH = path.join(ROOT, 'index.html')
const CATALOG_PATH = path.join(ROOT, 'src/gallery/runtime/AssetCatalog.ts')
const VERCEL_JSON_PATH = path.join(ROOT, 'vercel.json')
const HEADERS_PATH = path.join(ROOT, 'public/_headers')

const MB = 1024 * 1024
const KB = 1024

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

function readKtx2Header(filePath) {
  const fd = fs.openSync(filePath, 'r')
  try {
    const buf = Buffer.alloc(48)
    fs.readSync(fd, buf, 0, 48, 0)
    const width = buf.readUInt32LE(20)
    const height = buf.readUInt32LE(24)
    const levels = buf.readUInt32LE(40)
    const supercomp = buf.readUInt32LE(44)
    return { width, height, levels, supercomp }
  } finally {
    fs.closeSync(fd)
  }
}

function collectSourceText(dir) {
  const exts = new Set(['.ts', '.tsx', '.js', '.jsx', '.json', '.css', '.html'])
  const files = walkFiles(dir).filter((f) => exts.has(path.extname(f).toLowerCase()))
  return files.map((f) => fs.readFileSync(f, 'utf8')).join('\n')
}

function formatMB(bytes) {
  return `${(bytes / MB).toFixed(2)} MB`
}

function formatKB(bytes) {
  return `${(bytes / KB).toFixed(1)} KB`
}

const budget = JSON.parse(fs.readFileSync(BUDGET_PATH, 'utf8'))
const rows = []
let failures = 0

function record(metric, measured, limit, passed, detail = '') {
  if (!passed) failures += 1
  rows.push({
    Metrik: metric,
    Terukur: measured,
    Batas: limit,
    Status: passed ? 'PASS' : 'FAIL',
    Catatan: detail,
  })
}

// 1. Cek dist/
if (!fs.existsSync(DIST_DIR)) {
  record('Direktori dist/', 'Tidak ada', 'Harus ada', false, 'Jalankan npm run build lebih dulu')
} else {
  const distFiles = walkFiles(DIST_DIR)
  const totalDistBytes = distFiles.reduce((s, f) => s + fs.statSync(f).size, 0)
  record(
    'Total ukuran dist/',
    formatMB(totalDistBytes),
    `<= ${budget.dist.maxTotalMB} MB`,
    totalDistBytes <= budget.dist.maxTotalMB * MB,
  )

  for (const [cat, maxMB] of Object.entries(budget.dist.categoriesMaxMB)) {
    const catDir = path.join(DIST_DIR, cat)
    const catBytes = walkFiles(catDir).reduce((s, f) => s + fs.statSync(f).size, 0)
    record(
      `dist/${cat}/`,
      formatMB(catBytes),
      `<= ${maxMB} MB`,
      catBytes <= maxMB * MB,
    )
  }

  const assetsDir = path.join(DIST_DIR, 'assets')
  const assetFiles = walkFiles(assetsDir)
  const jsFiles = assetFiles.filter((f) => f.endsWith('.js'))
  const cssFiles = assetFiles.filter((f) => f.endsWith('.css'))

  let maxJsFile = ''
  let maxJsBytes = 0
  for (const f of jsFiles) {
    const sz = fs.statSync(f).size
    if (sz > maxJsBytes) {
      maxJsBytes = sz
      maxJsFile = path.basename(f)
    }
  }
  record(
    'Chunk JS terbesar (raw)',
    `${formatKB(maxJsBytes)} (${maxJsFile})`,
    `<= ${budget.dist.maxSingleJsChunkKB} KB`,
    maxJsBytes <= budget.dist.maxSingleJsChunkKB * KB,
  )

  const totalCssBytes = cssFiles.reduce((s, f) => s + fs.statSync(f).size, 0)
  record(
    'Total CSS (raw)',
    formatKB(totalCssBytes),
    `<= ${budget.dist.maxTotalCssKB} KB`,
    totalCssBytes <= budget.dist.maxTotalCssKB * KB,
  )
}

// 2. Cek GLB di public/
const glbFiles = walkFiles(PUBLIC_DIR).filter((f) => f.toLowerCase().endsWith('.glb'))
let maxGlbBytes = 0
let maxGlbName = ''
let totalGlbBytes = 0
for (const f of glbFiles) {
  const sz = fs.statSync(f).size
  totalGlbBytes += sz
  if (sz > maxGlbBytes) {
    maxGlbBytes = sz
    maxGlbName = path.relative(PUBLIC_DIR, f).replace(/\\/g, '/')
  }
}
record(
  'GLB tunggal terbesar',
  `${formatMB(maxGlbBytes)} (${maxGlbName})`,
  `<= ${budget.glb.maxSingleMB} MB`,
  maxGlbBytes <= budget.glb.maxSingleMB * MB,
)
record(
  `Total GLB (${glbFiles.length} file)`,
  formatMB(totalGlbBytes),
  `<= ${budget.glb.maxTotalMB} MB`,
  totalGlbBytes <= budget.glb.maxTotalMB * MB,
)

// 3. Cek Manifest & Tekstur KTX2
const manifest = fs.existsSync(MANIFEST_PATH)
  ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
  : {}
let missingManifestTargets = 0
let overMaxDim = []
let linearOver1K = []
let atriumColorBytes = 0
let atriumAllBytes = 0

for (const [logicalUrl, entry] of Object.entries(manifest)) {
  const url = typeof entry === 'string' ? entry : entry?.variants?.high?.url || entry?.url
  if (!url) continue
  const abs = path.join(PUBLIC_DIR, url.replace(/^\//, ''))
  if (!fs.existsSync(abs)) {
    missingManifestTargets += 1
    continue
  }
  const sz = fs.statSync(abs).size
  const hdr = readKtx2Header(abs)
  const maxDim = Math.max(hdr.width, hdr.height)
  const isLinear =
    logicalUrl.includes('roughness') ||
    logicalUrl.includes('/ao.') ||
    logicalUrl.includes('metalness') ||
    logicalUrl.includes('/orm.')

  if (maxDim > budget.textures.maxDimensionPx) {
    overMaxDim.push(`${path.basename(abs)} (${hdr.width}x${hdr.height})`)
  }
  if (isLinear && maxDim > budget.textures.linearMapsMaxDimensionPx) {
    linearOver1K.push(`${path.basename(abs)} (${hdr.width}x${hdr.height})`)
  }
  if (logicalUrl.includes('/atrium-')) {
    atriumAllBytes += sz
    if (logicalUrl.includes('/color.')) atriumColorBytes += sz
  }
}

record(
  'Target KTX2 manifest ada',
  missingManifestTargets === 0 ? 'Lengkap' : `${missingManifestTargets} hilang`,
  '0 hilang',
  missingManifestTargets === 0,
)
record(
  `Tekstur KTX2 > ${budget.textures.maxDimensionPx}px`,
  `${overMaxDim.length} file`,
  '0 file',
  overMaxDim.length === 0,
  overMaxDim.slice(0, 3).join(', '),
)
record(
  `Peta linear (roughness/ao/metal) > ${budget.textures.linearMapsMaxDimensionPx}px`,
  `${linearOver1K.length} file`,
  '0 file',
  linearOver1K.length === 0,
  linearOver1K.slice(0, 3).join(', '),
)

// Estimasi jalur kritis kasar (JS/CSS + Basis + 1 Avatar + Atrium KTX2)
const basisBytes = walkFiles(path.join(PUBLIC_DIR, 'basis')).reduce(
  (s, f) => s + fs.statSync(f).size,
  0,
)
const avatarBytes = fs.existsSync(path.join(PUBLIC_DIR, 'assets/models/avatar_Laki_Laki.glb'))
  ? fs.statSync(path.join(PUBLIC_DIR, 'assets/models/avatar_Laki_Laki.glb')).size
  : 0
const estBaseBytes = 2.26 * MB + basisBytes + avatarBytes
const estLowCritical = estBaseBytes + 0.3 * MB // estimasi sebelum O-3 jika low tanpa PBR, atau 512-color
const estHighCritical = estBaseBytes + atriumAllBytes
record(
  'Est. jalur kritis High (base + Atrium KTX2)',
  formatMB(estHighCritical),
  `<= ${budget.criticalPathMaxMB.high} MB`,
  estHighCritical <= budget.criticalPathMaxMB.high * MB,
  `Atrium KTX2=${formatMB(atriumAllBytes)}, color=${formatMB(atriumColorBytes)}`,
)
record(
  'Est. jalur kritis Low (base + minimal)',
  formatMB(estLowCritical),
  `<= ${budget.criticalPathMaxMB.low} MB`,
  estLowCritical <= budget.criticalPathMaxMB.low * MB,
)

// 4. Kebersihan Aset: 0-byte, Orphan, Broken Refs, Non-hash immutable
const publicFiles = walkFiles(PUBLIC_DIR)
const zeroByteFiles = publicFiles
  .filter((f) => fs.statSync(f).size === 0)
  .map((f) => path.relative(PUBLIC_DIR, f).replace(/\\/g, '/'))
record(
  'File 0-byte di public/',
  `${zeroByteFiles.length} file`,
  `<= ${budget.hygiene.maxZeroByteFiles} file`,
  zeroByteFiles.length <= budget.hygiene.maxZeroByteFiles,
  zeroByteFiles.slice(0, 3).join(', '),
)

const srcCorpus =
  collectSourceText(path.join(ROOT, 'src')) +
  '\n' +
  (fs.existsSync(INDEX_HTML_PATH) ? fs.readFileSync(INDEX_HTML_PATH, 'utf8') : '')
const excluded = new Set(budget.knownSharedOrExcludedPublicFiles || [])
const orphanFiles = []
for (const f of publicFiles) {
  const rel = path.relative(PUBLIC_DIR, f).replace(/\\/g, '/')
  if (excluded.has(rel)) continue
  // KTX2/audio/basis/video direferensikan lewat manifest atau prefix
  if (
    rel.startsWith('textures/pbr-ktx2/') ||
    rel.startsWith('audio/') ||
    rel.startsWith('basis/') ||
    rel.startsWith('video/') ||
    rel.startsWith('assets/archives/')
  ) {
    continue
  }
  const base = path.basename(f)
  if (!srcCorpus.includes(base) && !srcCorpus.includes(rel)) {
    orphanFiles.push(rel)
  }
}
record(
  'Aset orphan di public/assets & textures',
  `${orphanFiles.length} file`,
  `<= ${budget.hygiene.maxOrphanAssets} file`,
  orphanFiles.length <= budget.hygiene.maxOrphanAssets,
  orphanFiles.slice(0, 4).join(', '),
)

// Cek referensi hilang di index.html & AssetCatalog.ts
const brokenRefs = []
if (fs.existsSync(INDEX_HTML_PATH)) {
  const html = fs.readFileSync(INDEX_HTML_PATH, 'utf8')
  const matches = html.matchAll(/(?:href|src)=["'](\/(?:assets|textures|video|audio|basis|data)\/[^"']+)["']/g)
  for (const m of matches) {
    const p = path.join(PUBLIC_DIR, m[1].replace(/^\//, ''))
    if (!fs.existsSync(p)) brokenRefs.push(`index.html:${m[1]}`)
  }
}
if (fs.existsSync(CATALOG_PATH)) {
  const cat = fs.readFileSync(CATALOG_PATH, 'utf8')
  const matches = cat.matchAll(/["'](\/(?:assets|textures\/hdri|textures\/undip|video)\/[^"']+)["']/g)
  for (const m of matches) {
    const p = path.join(PUBLIC_DIR, m[1].replace(/^\//, ''))
    if (!fs.existsSync(p)) brokenRefs.push(`AssetCatalog:${m[1]}`)
  }
}
record(
  'Referensi aset hilang (index.html / Catalog)',
  `${brokenRefs.length} ref`,
  `<= ${budget.hygiene.maxBrokenReferences} ref`,
  brokenRefs.length <= budget.hygiene.maxBrokenReferences,
  brokenRefs.slice(0, 3).join(', '),
)

// Cek header immutable pada path non-ber-hash di vercel.json / _headers
const nonHashImmutable = []
if (fs.existsSync(VERCEL_JSON_PATH)) {
  const vj = JSON.parse(fs.readFileSync(VERCEL_JSON_PATH, 'utf8'))
  for (const rule of vj.headers || []) {
    const hasImmutable = (rule.headers || []).some((h) =>
      String(h.value || '').toLowerCase().includes('immutable'),
    )
    if (hasImmutable && rule.source && rule.source !== '/assets/(.*)') {
      nonHashImmutable.push(`vercel.json:${rule.source}`)
    }
  }
}
if (fs.existsSync(HEADERS_PATH)) {
  const hd = fs.readFileSync(HEADERS_PATH, 'utf8')
  if (hd.includes('immutable') && !hd.match(/\/assets\/\*\s+Cache-Control:.*immutable/)) {
    nonHashImmutable.push('public/_headers')
  }
}
record(
  'Header immutable pada path non-hash',
  `${nonHashImmutable.length} rule`,
  '0 rule',
  nonHashImmutable.length === 0,
  nonHashImmutable.join(', '),
)

// Cetak tabel hasil
console.log('\n=== HASIL PEMERIKSAAN ANGGARAN PERFORMA (O-6) ===')
console.table(rows)

if (failures > 0) {
  console.error(`\n[check-budget] GAGAL: ${failures} aturan anggaran belum terpenuhi.`)
  process.exit(1)
}
console.log('\n[check-budget] LOLOS: Seluruh aturan anggaran terpenuhi.')
