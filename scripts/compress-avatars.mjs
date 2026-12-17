/**
 * Pipeline kompresi asset avatar Character Select (Meshopt).
 *
 *   node scripts/compress-avatars.mjs [--force]
 *
 * Urutan transform per model:
 *   prune → dedup → weld → simplify → quantize → [webp / ktx2] → meshopt
 * Lalu validasi dengan glTF-Validator sebelum menimpa file asli.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { prune, dedup, weld, simplify, quantize, meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
import draco3d from 'draco3dgltf'
import { validateBytes } from 'gltf-validator'

const AVATARS = [
  'public/assets/models/avatar_Laki_Laki.glb',
  'public/assets/models/karakter_perempuan_undip.glb',
]
const force = process.argv.includes('--force')
const CLI = path.resolve('node_modules/@gltf-transform/cli/bin/cli.js')

await MeshoptEncoder.ready
await MeshoptDecoder.ready
await MeshoptSimplifier.ready
const dracoDecoder = await draco3d.createDecoderModule()

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.decoder': dracoDecoder,
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  })

function hasKtxCli() {
  for (const bin of ['ktx', 'C:\\Program Files\\KTX-Software\\bin\\ktx.exe']) {
    try {
      execFileSync(bin, ['--version'], { stdio: 'ignore' })
      return true
    } catch {
      // ignore
    }
  }
  return false
}

function readJson(file) {
  const b = fs.readFileSync(file)
  const jsonLen = b.readUInt32LE(12)
  return JSON.parse(b.slice(20, 20 + jsonLen).toString('utf8'))
}

function stripDracoExtension(doc) {
  for (const ext of doc.getRoot().listExtensionsUsed()) {
    if (ext.extensionName === 'KHR_draco_mesh_compression') {
      ext.dispose()
    }
  }
}

function fixMissingTexCoords(doc) {
  for (const mat of doc.getRoot().listMaterials()) {
    const infos = [
      mat.getBaseColorTextureInfo(),
      mat.getNormalTextureInfo(),
      mat.getMetallicRoughnessTextureInfo(),
      mat.getOcclusionTextureInfo(),
      mat.getEmissiveTextureInfo(),
    ]
    for (const info of infos) {
      if (info && info.getTexCoord() < 0) info.setTexCoord(0)
    }
  }

  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const mat = prim.getMaterial()
      if (!mat) continue
      const hasAnyTexture =
        mat.getBaseColorTexture() ||
        mat.getNormalTexture() ||
        mat.getMetallicRoughnessTexture() ||
        mat.getOcclusionTexture() ||
        mat.getEmissiveTexture()
      if (hasAnyTexture && !prim.getAttribute('TEXCOORD_0')) {
        const pos = prim.getAttribute('POSITION')
        if (pos) {
          const uvData = new Float32Array(pos.getCount() * 2)
          const uvAcc = doc.createAccessor().setType('VEC2').setArray(uvData).setBuffer(pos.getBuffer())
          prim.setAttribute('TEXCOORD_0', uvAcc)
        }
      }
    }
  }
}

const MB = (n) => (n / 1048576).toFixed(2) + ' MB'
const ktxAvailable = hasKtxCli()

for (const rel of AVATARS) {
  const file = path.resolve(rel)
  const before = fs.statSync(file).size
  const json = readJson(file)
  const used = json.extensionsUsed ?? []

  if (!force && used.includes('EXT_meshopt_compression') && !used.includes('KHR_draco_mesh_compression')) {
    console.log(`skip (sudah meshopt)  ${rel}  ${MB(before)}  — pakai --force untuk ulang`)
    continue
  }

  const tmpPre = file + '.tmp-pre.glb'
  const tmpTex = file + '.tmp-tex.glb'
  const tmpOut = file + '.tmp-out.glb'

  try {
    const doc = await io.read(file)
    stripDracoExtension(doc)
    fixMissingTexCoords(doc)

    // 1–5: prune → dedup → weld → simplify → quantize
    await doc.transform(
      prune(),
      dedup(),
      weld(),
      simplify({ simplifier: MeshoptSimplifier, ratio: 1, error: 0.0001 }),
      quantize(),
    )

    let currentDoc = doc
    if (ktxAvailable) {
      await io.write(tmpPre, doc)
      execFileSync(process.execPath, [CLI, 'etc1s', tmpPre, tmpTex, '--slots', 'baseColorTexture,emissiveTexture', '--quality', '128'], { stdio: 'pipe' })
      execFileSync(process.execPath, [CLI, 'uastc', tmpTex, tmpPre, '--slots', 'normalTexture,metallicRoughnessTexture,occlusionTexture', '--level', '2'], { stdio: 'pipe' })
      currentDoc = await io.read(tmpPre)
    }

    // 6: meshopt() sebagai langkah terakhir
    await currentDoc.transform(
      meshopt({ encoder: MeshoptEncoder, level: 'high' }),
    )
    await io.write(tmpOut, currentDoc)

    const outBytes = fs.readFileSync(tmpOut)
    if (outBytes.subarray(0, 4).toString('latin1') !== 'glTF') {
      throw new Error('output bukan GLB valid')
    }

    const report = await validateBytes(new Uint8Array(outBytes))
    if (report.issues.numErrors > 0) {
      throw new Error(`glTF-Validator menemukan ${report.issues.numErrors} error`)
    }

    fs.renameSync(tmpOut, file)
    const after = fs.statSync(file).size
    const pct = (((before - after) / before) * 100).toFixed(1)
    console.log(`ok  ${rel}  ${MB(before)} -> ${MB(after)}  (${pct > 0 ? '-' : '+'}${Math.abs(pct)}%)  [errors=${report.issues.numErrors}, warnings=${report.issues.numWarnings}]`)
  } catch (err) {
    console.error(`GAGAL ${rel}:`, err.message)
    process.exitCode = 1
  } finally {
    for (const t of [tmpPre, tmpTex, tmpOut]) {
      if (fs.existsSync(t)) fs.rmSync(t)
    }
  }
}
