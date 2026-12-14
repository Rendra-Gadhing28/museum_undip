/**
 * Fase 6: Pipeline Model GLB (Meshopt + LOD + KTX2/WebP + Inspect + Validate)
 *
 *   node scripts/optimize-glb.mjs [--force]
 *
 * Urutan per GLB:
 *   prune → dedup → weld → simplify → quantize → [etc1s/uastc jika ktx tersedia] → meshopt
 *
 * Output:
 *   - public/assets/patung_kuda.glb (LOD0) + patung_kuda_lod1.glb + patung_kuda_lod2.glb
 *   - public/assets/models/muladi_dome.glb (LOD0) + muladi_dome_lod1.glb + muladi_dome_lod2.glb
 *   - public/assets/jam.glb
 *   - docs/glb-pipeline-report.md (benchmark Draco vs Meshopt, gltf-transform inspect, glTF-Validator)
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { performance } from 'node:perf_hooks'
import { Accessor, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { prune, dedup, weld, simplify, quantize, meshopt, draco } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
import draco3d from 'draco3dgltf'
import { validateBytes } from 'gltf-validator'

const CLI = path.resolve('node_modules/@gltf-transform/cli/bin/cli.js')
const REPORT_PATH = path.resolve('docs/glb-pipeline-report.md')

await MeshoptEncoder.ready
await MeshoptDecoder.ready
await MeshoptSimplifier.ready
const dracoDecoder = await draco3d.createDecoderModule()
const dracoEncoder = await draco3d.createEncoderModule()

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.decoder': dracoDecoder,
    'draco3d.encoder': dracoEncoder,
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  })

function hasKtxCli() {
  for (const bin of ['ktx', 'C:\\Program Files\\KTX-Software\\bin\\ktx.exe']) {
    try {
      execFileSync(bin, ['--version'], { stdio: 'ignore' })
      return bin
    } catch {
      // ignore
    }
  }
  return null
}

function stripDracoExtension(doc) {
  for (const ext of doc.getRoot().listExtensionsUsed()) {
    if (ext.extensionName === 'KHR_draco_mesh_compression') {
      ext.dispose()
    }
  }
}

function countGeometry(doc) {
  let tris = 0
  let verts = 0
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION')
      if (pos) verts += pos.getCount()
      const idx = prim.getIndices()
      if (idx) tris += idx.getCount() / 3
      else if (pos) tris += pos.getCount() / 3
    }
  }
  return { verts, tris: Math.round(tris) }
}

/**
 * Simplifies dense primitives that have UV/normal seam splits by welding positions
 * temporarily for edge collapse, then mapping surviving canonical vertices back to
 * original attribute vertices.
 */
function simplifyByPosition(doc, ratio, error) {
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      if (prim.getMode() !== 4) continue // TRIANGLES only
      const posAttr = prim.getAttribute('POSITION')
      const idxAttr = prim.getIndices()
      if (!posAttr || !idxAttr) continue

      const vertCount = posAttr.getCount()
      const idxArray = idxAttr.getArray()
      if (idxArray.length < 36) continue

      const posMap = new Map()
      const origToCanon = new Uint32Array(vertCount)
      const canonToOrig = []
      const v = [0, 0, 0]

      for (let i = 0; i < vertCount; i++) {
        posAttr.getElement(i, v)
        const key = `${Math.round(v[0] * 1e4)}_${Math.round(v[1] * 1e4)}_${Math.round(v[2] * 1e4)}`
        let cid = posMap.get(key)
        if (cid === undefined) {
          cid = canonToOrig.length
          posMap.set(key, cid)
          canonToOrig.push(i)
        }
        origToCanon[i] = cid
      }

      const canonCount = canonToOrig.length
      const canonPos = new Float32Array(canonCount * 3)
      for (let c = 0; c < canonCount; c++) {
        posAttr.getElement(canonToOrig[c], v)
        canonPos[c * 3] = v[0]
        canonPos[c * 3 + 1] = v[1]
        canonPos[c * 3 + 2] = v[2]
      }

      const canonIndices = new Uint32Array(idxArray.length)
      for (let i = 0; i < idxArray.length; i++) {
        canonIndices[i] = origToCanon[idxArray[i]]
      }

      const targetCount = Math.max(12, Math.floor((idxArray.length * ratio) / 3) * 3)
      const [simplified] = MeshoptSimplifier.simplify(
        canonIndices,
        canonPos,
        3,
        targetCount,
        error,
      )

      if (simplified.length > 0 && simplified.length < idxArray.length) {
        // Filter out degenerate triangles after remapping
        const outIndices = []
        for (let i = 0; i < simplified.length; i += 3) {
          const a = canonToOrig[simplified[i]]
          const b = canonToOrig[simplified[i + 1]]
          const c = canonToOrig[simplified[i + 2]]
          if (a !== b && b !== c && a !== c) {
            outIndices.push(a, b, c)
          }
        }
        if (outIndices.length >= 12) {
          const TypedArr = vertCount > 65535 ? Uint32Array : Uint16Array
          idxAttr.setArray(new TypedArr(outIndices))
          // Note: keeping unused vertices is valid; prune/weld/quantize cleans them if unreferenced,
          // or we compact attributes cleanly:
          compactPrimitiveAttributes(doc, prim)
        }
      }
    }
  }
}

function compactPrimitiveAttributes(doc, prim) {
  const idxAttr = prim.getIndices()
  if (!idxAttr) return
  const idxArr = idxAttr.getArray()
  const used = new Map()
  let nextIdx = 0
  for (let i = 0; i < idxArr.length; i++) {
    const oldIdx = idxArr[i]
    if (!used.has(oldIdx)) {
      used.set(oldIdx, nextIdx++)
    }
  }
  const newVertCount = nextIdx
  const oldIndices = Array.from(used.keys())

  for (const semantic of prim.listSemantics()) {
    const attr = prim.getAttribute(semantic)
    if (!attr) continue
    const elemSize = attr.getElementSize()
    const OldArr = attr.getArray().constructor
    const newArr = new OldArr(newVertCount * elemSize)
    const tmp = new Array(elemSize)
    for (let i = 0; i < oldIndices.length; i++) {
      attr.getElement(oldIndices[i], tmp)
      for (let k = 0; k < elemSize; k++) {
        newArr[i * elemSize + k] = tmp[k]
      }
    }
    const newAttr = doc.createAccessor(attr.getName())
      .setType(attr.getType())
      .setArray(newArr)
      .setNormalized(attr.getNormalized())
    prim.setAttribute(semantic, newAttr)
    attr.dispose()
  }

  const IdxArr = newVertCount > 65535 ? Uint32Array : Uint16Array
  const remapped = new IdxArr(idxArr.length)
  for (let i = 0; i < idxArr.length; i++) {
    remapped[i] = used.get(idxArr[i])
  }
  idxAttr.setArray(remapped)
  if (idxAttr.getType() !== Accessor.Type.SCALAR) {
    idxAttr.setType(Accessor.Type.SCALAR)
  }
}

async function runPipeline(srcPath, outPath, { ratio = 1, error = 0.0001, positionSimplify = false, ktxBin = null }) {
  const doc = await io.read(srcPath)
  stripDracoExtension(doc)

  // 1–4: prune → dedup → weld → simplify
  await doc.transform(
    prune(),
    dedup(),
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio, error, lockBorder: false }),
  )

  if (positionSimplify) {
    simplifyByPosition(doc, ratio, error)
  }

  // 5: quantize
  await doc.transform(quantize())

  let finalDoc = doc
  const tmpPre = outPath + '.tmp-pre.glb'
  const tmpTex = outPath + '.tmp-tex.glb'

  try {
    if (ktxBin && doc.getRoot().listTextures().length > 0) {
      await io.write(tmpPre, doc)
      execFileSync(process.execPath, [CLI, 'etc1s', tmpPre, tmpTex, '--slots', 'baseColorTexture,emissiveTexture', '--quality', '128'], { stdio: 'pipe' })
      execFileSync(process.execPath, [CLI, 'uastc', tmpTex, tmpPre, '--slots', 'normalTexture,metallicRoughnessTexture,occlusionTexture', '--level', '2'], { stdio: 'pipe' })
      finalDoc = await io.read(tmpPre)
    }

    // 6: meshopt()
    await finalDoc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }))
    await io.write(outPath, finalDoc)
  } finally {
    for (const t of [tmpPre, tmpTex]) {
      if (fs.existsSync(t)) fs.rmSync(t)
    }
  }

  const buf = fs.readFileSync(outPath)
  const gz = zlib.gzipSync(buf, { level: 9 }).length
  const valReport = await validateBytes(new Uint8Array(buf))
  if (valReport.issues.numErrors > 0) {
    throw new Error(`glTF-Validator error pada ${outPath}: ${JSON.stringify(valReport.issues.messages.filter(m => m.severity === 0))}`)
  }
  const geom = countGeometry(finalDoc)
  return {
    outPath,
    rawKB: +(buf.length / 1024).toFixed(1),
    gzipKB: +(gz / 1024).toFixed(1),
    verts: geom.verts,
    tris: geom.tris,
    errors: valReport.issues.numErrors,
    warnings: valReport.issues.numWarnings,
  }
}

async function benchmarkStatic(srcPath) {
  const tmpDir = path.resolve('.tmp-glb-bench')
  fs.mkdirSync(tmpDir, { recursive: true })
  const base = path.basename(srcPath, '.glb')
  try {
    const origBytes = fs.statSync(srcPath).size

    // Draco
    const docD = await io.read(srcPath)
    await docD.transform(
      prune(),
      dedup(),
      weld(),
      simplify({ simplifier: MeshoptSimplifier, ratio: 1, error: 0.0001 }),
      quantize(),
      draco({ method: 'edgebreaker', quantizePosition: 14, quantizeNormal: 12, quantizeTexcoord: 14 }),
    )
    const dPath = path.join(tmpDir, `${base}.draco.glb`)
    await io.write(dPath, docD)
    const dBuf = fs.readFileSync(dPath)
    const dGz = zlib.gzipSync(dBuf, { level: 9 }).length
    const dTimes = []
    for (let i = 0; i < 3; i++) {
      const t0 = performance.now()
      await io.read(dPath)
      dTimes.push(performance.now() - t0)
    }
    dTimes.sort((a, b) => a - b)

    // Meshopt
    const docM = await io.read(srcPath)
    stripDracoExtension(docM)
    await docM.transform(
      prune(),
      dedup(),
      weld(),
      simplify({ simplifier: MeshoptSimplifier, ratio: 1, error: 0.0001 }),
      quantize(),
      meshopt({ encoder: MeshoptEncoder, level: 'high' }),
    )
    const mPath = path.join(tmpDir, `${base}.meshopt.glb`)
    await io.write(mPath, docM)
    const mBuf = fs.readFileSync(mPath)
    const mGz = zlib.gzipSync(mBuf, { level: 9 }).length
    const mTimes = []
    for (let i = 0; i < 3; i++) {
      const t0 = performance.now()
      await io.read(mPath)
      mTimes.push(performance.now() - t0)
    }
    mTimes.sort((a, b) => a - b)

    return {
      origKB: +(origBytes / 1024).toFixed(1),
      dracoRawKB: +(dBuf.length / 1024).toFixed(1),
      dracoGzipKB: +(dGz / 1024).toFixed(1),
      dracoDecodeMs: +dTimes[1].toFixed(2),
      meshoptRawKB: +(mBuf.length / 1024).toFixed(1),
      meshoptGzipKB: +(mGz / 1024).toFixed(1),
      meshoptDecodeMs: +mTimes[1].toFixed(2),
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
}

function runInspect(filePath) {
  return execFileSync(process.execPath, [CLI, 'inspect', filePath], { encoding: 'utf8' })
}

async function main() {
  const ktxBin = hasKtxCli()
  console.log('[optimize-glb] ktx CLI:', ktxBin ?? 'TIDAK TERSEDIA (mempertahankan WebP)')

  const muladiSrc = fs.existsSync('public/assets/models/muladi_dome_draco.glb')
    ? path.resolve('public/assets/models/muladi_dome_draco.glb')
    : path.resolve('public/assets/models/muladi_dome.glb')
  const muladiOut = path.resolve('public/assets/models/muladi_dome.glb')

  // 1. Benchmark Draco vs Meshopt pada aset statis padat
  console.log('\n[optimize-glb] Benchmarking Draco vs Meshopt...')
  const benchmarks = []
  for (const [label, src] of [
    ['patung_kuda.glb', path.resolve('public/assets/patung_kuda.glb')],
    ['muladi_dome.glb', muladiSrc],
    ['jam.glb', path.resolve('public/assets/jam.glb')],
  ]) {
    const b = await benchmarkStatic(src)
    benchmarks.push({ label, ...b })
    console.log(`  ${label}: Draco=${b.dracoRawKB} KB (gz ${b.dracoGzipKB} KB, ${b.dracoDecodeMs} ms) | Meshopt=${b.meshoptRawKB} KB (gz ${b.meshoptGzipKB} KB, ${b.meshoptDecodeMs} ms)`)
  }

  // 2. Optimize all GLBs + generate LODs
  console.log('\n[optimize-glb] Optimizing GLBs & generating LODs...')
  const results = []

  // Backup originals to temp during multi-LOD generation
  const tmpSrcDir = path.resolve('.tmp-glb-src')
  fs.mkdirSync(tmpSrcDir, { recursive: true })
  try {
    const kudaSrc = path.join(tmpSrcDir, 'patung_kuda.glb')
    const jamSrc = path.join(tmpSrcDir, 'jam.glb')
    const muladiTmpSrc = path.join(tmpSrcDir, 'muladi_dome.glb')
    fs.copyFileSync(path.resolve('public/assets/patung_kuda.glb'), kudaSrc)
    fs.copyFileSync(path.resolve('public/assets/jam.glb'), jamSrc)
    fs.copyFileSync(muladiSrc, muladiTmpSrc)

    const jobs = [
      // Patung Kuda (Diponegoro) LOD0 / LOD1 / LOD2
      { name: 'patung_kuda.glb (LOD0)', src: kudaSrc, out: path.resolve('public/assets/patung_kuda.glb'), ratio: 0.65, error: 0.002, positionSimplify: true },
      { name: 'patung_kuda_lod1.glb (LOD1)', src: kudaSrc, out: path.resolve('public/assets/patung_kuda_lod1.glb'), ratio: 0.3, error: 0.015, positionSimplify: true },
      { name: 'patung_kuda_lod2.glb (LOD2)', src: kudaSrc, out: path.resolve('public/assets/patung_kuda_lod2.glb'), ratio: 0.1, error: 0.05, positionSimplify: true },
      // Muladi Dome LOD0 / LOD1 / LOD2
      { name: 'muladi_dome.glb (LOD0)', src: muladiTmpSrc, out: muladiOut, ratio: 0.75, error: 0.001, positionSimplify: true },
      { name: 'muladi_dome_lod1.glb (LOD1)', src: muladiTmpSrc, out: path.resolve('public/assets/models/muladi_dome_lod1.glb'), ratio: 0.35, error: 0.015, positionSimplify: true },
      { name: 'muladi_dome_lod2.glb (LOD2)', src: muladiTmpSrc, out: path.resolve('public/assets/models/muladi_dome_lod2.glb'), ratio: 0.12, error: 0.05, positionSimplify: true },
      // Jam Antik
      { name: 'jam.glb', src: jamSrc, out: path.resolve('public/assets/jam.glb'), ratio: 0.65, error: 0.002, positionSimplify: true },
    ]

    for (const job of jobs) {
      const res = await runPipeline(job.src, job.out, {
        ratio: job.ratio,
        error: job.error,
        positionSimplify: job.positionSimplify,
        ktxBin,
      })
      results.push({ name: job.name, ...res })
      console.log(`  ok  ${job.name}: ${res.tris} tris, ${res.verts} verts, ${res.rawKB} KB (gz ${res.gzipKB} KB) [errors=${res.errors}, warnings=${res.warnings}]`)
    }
  } finally {
    fs.rmSync(tmpSrcDir, { recursive: true, force: true })
  }

  // Validate avatars as well
  for (const rel of [
    'public/assets/avatar_museum_batik_Laki_Laki.glb',
    'public/assets/avatar_museum_batik_perempuan.glb',
  ]) {
    const abs = path.resolve(rel)
    const buf = fs.readFileSync(abs)
    const gz = zlib.gzipSync(buf, { level: 9 }).length
    const doc = await io.read(abs)
    const geom = countGeometry(doc)
    const valReport = await validateBytes(new Uint8Array(buf))
    results.push({
      name: path.basename(rel),
      outPath: abs,
      rawKB: +(buf.length / 1024).toFixed(1),
      gzipKB: +(gz / 1024).toFixed(1),
      verts: geom.verts,
      tris: geom.tris,
      errors: valReport.issues.numErrors,
      warnings: valReport.issues.numWarnings,
    })
  }

  // 3. Generate Markdown Report with gltf-transform inspect
  const lines = []
  lines.push('# Laporan Pipeline Model GLB (Fase 6)')
  lines.push('')
  lines.push(`Tanggal: ${new Date().toISOString().slice(0, 10)}`)
  lines.push(`Standar Kompresi: \`EXT_meshopt_compression\` + \`KHR_mesh_quantization\``)
  lines.push(`Urutan Pipeline: \`prune → dedup → weld → simplify → quantize → ${ktxBin ? 'etc1s/uastc → ' : ''}meshopt\``)
  lines.push(`Tekstur KTX2 (\`etc1s\`/\`uastc\`): ${ktxBin ? `Aktif (\`${ktxBin}\`)` : 'Tidak tersedia di lingkungan ini (`ktx` / KTX-Software 4.4.0+ belum terpasang; mempertahankan `EXT_texture_webp`)'}`)
  lines.push('')
  lines.push('## 1. Benchmark Draco vs Meshopt (Model Statis Padat, Rasio 1.0)')
  lines.push('')
  lines.push('| Model | Asli (KB) | Draco Raw (KB) | Draco Gzip (KB) | Draco Decode (ms) | Meshopt Raw (KB) | Meshopt Gzip (KB) | Meshopt Decode (ms) |')
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
  for (const b of benchmarks) {
    lines.push(`| \`${b.label}\` | ${b.origKB} | ${b.dracoRawKB} | ${b.dracoGzipKB} | ${b.dracoDecodeMs} | ${b.meshoptRawKB} | ${b.meshoptGzipKB} | ${b.meshoptDecodeMs} |`)
  }
  lines.push('')
  lines.push('## 2. Ringkasan Hasil Optimasi, LOD, & Validasi (`glTF-Validator`)')
  lines.push('')
  lines.push('| Asset | Triangles | Vertices | Raw (KB) | Gzip (KB) | Validator Errors | Validator Warnings |')
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: |')
  for (const r of results) {
    lines.push(`| \`${r.name}\` | ${r.tris.toLocaleString('en-US')} | ${r.verts.toLocaleString('en-US')} | ${r.rawKB} | ${r.gzipKB} | ${r.errors} | ${r.warnings} |`)
  }
  lines.push('')
  lines.push('## 3. Output `gltf-transform inspect`')
  lines.push('')
  for (const r of results) {
    lines.push(`### \`${r.name}\``)
    lines.push('')
    lines.push('```text')
    lines.push(runInspect(r.outPath).trim())
    lines.push('```')
    lines.push('')
  }

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true })
  fs.writeFileSync(REPORT_PATH, lines.join('\n'))
  console.log(`\n[optimize-glb] Laporan tersimpan di ${REPORT_PATH}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
