/**
 * Fase 9: Upload & Versioning Asset ke Cloudflare R2 (S3-compatible)
 *
 *   node scripts/upload-assets.mjs [--dry-run]
 *
 * Env vars (untuk upload ke R2):
 *   R2_ACCOUNT_ID
 *   R2_ACCESS_KEY_ID
 *   R2_SECRET_ACCESS_KEY
 *   R2_BUCKET
 *   R2_PUBLIC_URL   (contoh: https://cdn.museum-undip.id atau https://pub-xxx.r2.dev)
 *
 * Jika env R2 tidak diset atau `--dry-run` diberikan, skrip tetap menghasilkan
 * `src/gallery/runtime/manifest.json` (pemetaan nama logis -> path berhash)
 * untuk verifikasi & versioning lokal.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const MANIFEST_OUT = path.resolve('src/gallery/runtime/manifest.json')
const dryRun = process.argv.includes('--dry-run')

const MIME_TYPES = {
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.ktx2': 'image/ktx2',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.hdr': 'application/octet-stream',
  '.mp3': 'audio/mpeg',
  '.opus': 'audio/opus',
  '.mp4': 'video/mp4',
  '.wasm': 'application/wasm',
  '.js': 'application/javascript',
}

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

function shortHash(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8)
}

function hashedFilename(relName, hash) {
  const ext = path.extname(relName)
  const base = relName.slice(0, -ext.length)
  return `${base}.${hash}${ext}`
}

function collectAssetMappings() {
  const entries = []

  // 1. Models -> /models/
  for (const dir of ['public/assets', 'public/assets/models']) {
    if (!fs.existsSync(dir)) continue
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.glb')) continue
      const abs = path.join(dir, entry.name)
      const logical = '/' + path.relative('public', abs).replace(/\\/g, '/')
      entries.push({ abs, logical, targetPrefix: 'models', relName: entry.name })
    }
  }

  // 2. Textures -> /textures/ktx2/ (prefer pbr-ktx2 if present, plus pbr webp + archives)
  const texSources = [
    { dir: 'public/textures/pbr-ktx2', prefix: 'textures/ktx2' },
    { dir: 'public/textures/pbr', prefix: 'textures/ktx2' },
    { dir: 'public/assets/archives', prefix: 'textures/ktx2/archives' },
  ]
  for (const src of texSources) {
    for (const abs of walkFiles(src.dir)) {
      const logical = '/' + path.relative('public', abs).replace(/\\/g, '/')
      const relName = path.relative(src.dir, abs).replace(/\\/g, '/')
      entries.push({ abs, logical, targetPrefix: src.prefix, relName })
    }
  }
  if (fs.existsSync('public/textures/undip-emblem.webp')) {
    entries.push({
      abs: path.resolve('public/textures/undip-emblem.webp'),
      logical: '/textures/undip-emblem.webp',
      targetPrefix: 'textures/ktx2',
      relName: 'undip-emblem.webp',
    })
  }

  // 3. Environment HDRI -> /env/
  for (const abs of walkFiles('public/textures/hdri')) {
    const logical = '/' + path.relative('public', abs).replace(/\\/g, '/')
    const relName = path.relative('public/textures/hdri', abs).replace(/\\/g, '/')
    entries.push({ abs, logical, targetPrefix: 'env', relName })
  }

  // 4. Audio (TTS + SFX) -> /audio/
  for (const abs of walkFiles('public/audio')) {
    const logical = '/' + path.relative('public', abs).replace(/\\/g, '/')
    const relName = path.relative('public/audio', abs).replace(/\\/g, '/')
    entries.push({ abs, logical, targetPrefix: 'audio', relName })
  }

  // 5. Video & Poster -> /video/
  for (const abs of walkFiles('public/video')) {
    const logical = '/' + path.relative('public', abs).replace(/\\/g, '/')
    const relName = path.relative('public/video', abs).replace(/\\/g, '/')
    entries.push({ abs, logical, targetPrefix: 'video', relName })
  }

  return entries
}

// Minimal AWS SigV4 PUT for Cloudflare R2 (zero external SDK dependency)
async function uploadObjectR2({ accountId, accessKeyId, secretAccessKey, bucket, key, body, contentType }) {
  const host = `${accountId}.r2.cloudflarestorage.com`
  const now = new Date()
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const dateStamp = amzDate.slice(0, 8)
  const region = 'auto'
  const service = 's3'
  const payloadHash = crypto.createHash('sha256').update(body).digest('hex')
  const cacheControl = 'public, max-age=31536000, immutable'

  const canonicalUri = `/${bucket}/${key.split('/').map(encodeURIComponent).join('/')}`
  const canonicalHeaders =
    `cache-control:${cacheControl}\n` +
    `content-type:${contentType}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`
  const signedHeaders = 'cache-control;content-type;host;x-amz-content-sha256;x-amz-date'
  const canonicalRequest = `PUT\n${canonicalUri}\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`
  const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${credentialScope}\n${crypto.createHash('sha256').update(canonicalRequest).digest('hex')}`

  const hmac = (k, d) => crypto.createHmac('sha256', k).update(d).digest()
  const kDate = hmac(`AWS4${secretAccessKey}`, dateStamp)
  const kRegion = hmac(kDate, region)
  const kService = hmac(kRegion, service)
  const kSigning = hmac(kService, 'aws4_request')
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex')

  const authorization = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`

  const res = await fetch(`https://${host}${canonicalUri}`, {
    method: 'PUT',
    headers: {
      'Cache-Control': cacheControl,
      'Content-Type': contentType,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      Authorization: authorization,
    },
    body,
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`R2 PUT ${key} gagal (${res.status}): ${text}`)
  }
}

async function main() {
  const accountId = process.env.R2_ACCOUNT_ID ?? ''
  const accessKeyId = process.env.R2_ACCESS_KEY_ID ?? ''
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY ?? ''
  const bucket = process.env.R2_BUCKET ?? ''
  const publicUrl = (process.env.R2_PUBLIC_URL ?? '').replace(/\/+$/, '')

  const canUpload = !dryRun && accountId && accessKeyId && secretAccessKey && bucket
  const items = collectAssetMappings()
  const manifest = {}
  let totalBytes = 0
  let uploadedCount = 0

  for (const item of items) {
    const buf = fs.readFileSync(item.abs)
    totalBytes += buf.length
    const hash = shortHash(buf)
    const hashedRel = hashedFilename(item.relName, hash)
    const r2Key = `${item.targetPrefix}/${hashedRel}`
    const ext = path.extname(item.abs).toLowerCase()
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream'

    // If R2_PUBLIC_URL is set, manifest stores full CDN URL; otherwise hashed logical path
    manifest[item.logical] = publicUrl ? `${publicUrl}/${r2Key}` : `/${r2Key}`

    if (canUpload) {
      await uploadObjectR2({
        accountId,
        accessKeyId,
        secretAccessKey,
        bucket,
        key: r2Key,
        body: buf,
        contentType,
      })
      uploadedCount += 1
    }
  }

  fs.writeFileSync(MANIFEST_OUT, JSON.stringify(manifest, null, 2) + '\n')
  const mb = (totalBytes / 1048576).toFixed(2)
  console.log(`[upload-assets] Manifest ditulis ke ${MANIFEST_OUT} (${Object.keys(manifest).length} aset, total ${mb} MB)`)
  if (canUpload) {
    console.log(`[upload-assets] Berhasil upload ${uploadedCount} objek ke R2 bucket "${bucket}" dengan Cache-Control: public, max-age=31536000, immutable`)
  } else {
    console.log('[upload-assets] Mode dry-run / kredensial R2 belum diset — manifest.json tetap dibuat; upload dilewati.')
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
