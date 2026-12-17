import * as THREE from 'three'
import type { AvatarGender } from './RobloxAvatar'

interface SharedAvatarAssets {
  tieMat: THREE.MeshStandardMaterial
  tieClipMat: THREE.MeshStandardMaterial
  tieKnotGeo: THREE.BufferGeometry
  tieBladeGeo: THREE.BufferGeometry
  tieClipGeo: THREE.BufferGeometry
  peciRoughnessTex: THREE.CanvasTexture
  skinBumpTex: THREE.CanvasTexture
  hairColorTex: THREE.CanvasTexture
  hairBumpTex: THREE.CanvasTexture
  buttonColorTex: THREE.CanvasTexture
}

let cachedAssets: SharedAvatarAssets | null = null

function createTieTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256
  const cColor = document.createElement('canvas')
  cColor.width = size
  cColor.height = size
  const ctx = cColor.getContext('2d')!

  // Deep crimson-red silk base
  ctx.fillStyle = '#991b1b'
  ctx.fillRect(0, 0, size, size)

  // Diagonal silk repp stripes (dark crimson + subtle gold micro-thread)
  ctx.save()
  ctx.translate(size / 2, size / 2)
  ctx.rotate(-Math.PI / 4)
  for (let x = -size * 1.5; x < size * 1.5; x += 28) {
    ctx.fillStyle = 'rgba(127, 29, 29, 0.72)'
    ctx.fillRect(x, -size * 1.5, 10, size * 3)
    ctx.fillStyle = 'rgba(220, 38, 38, 0.25)'
    ctx.fillRect(x + 10, -size * 1.5, 4, size * 3)
    ctx.fillStyle = 'rgba(212, 175, 55, 0.22)'
    ctx.fillRect(x + 15, -size * 1.5, 2, size * 3)
  }
  ctx.restore()

  // Fine woven silk crosshatch bump
  const cBump = document.createElement('canvas')
  cBump.width = size
  cBump.height = size
  const bCtx = cBump.getContext('2d')!
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, size, size)
  bCtx.fillStyle = '#a0a0a0'
  for (let y = 0; y < size; y += 4) {
    bCtx.fillRect(0, y, size, 1)
  }
  bCtx.fillStyle = '#686868'
  for (let x = 0; x < size; x += 4) {
    bCtx.fillRect(x, 0, 1, size)
  }

  const map = new THREE.CanvasTexture(cColor)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.repeat.set(1, 2)

  const bumpMap = new THREE.CanvasTexture(cBump)
  bumpMap.wrapS = THREE.RepeatWrapping
  bumpMap.wrapT = THREE.RepeatWrapping
  bumpMap.repeat.set(2, 4)

  return { map, bumpMap }
}

function createMatteVelvetTexture(): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  // High-roughness matte velvet (235-252 range -> ~0.92-0.99 roughness)
  ctx.fillStyle = '#f2f2f2'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 1600; i++) {
    const x = (i * 53) % size
    const y = (i * 97) % size
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.35)' : 'rgba(220,220,220,0.35)'
    ctx.fillRect(x, y, 2, 2)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4, 4)
  return tex
}

function createSkinBumpTexture(): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 1200; i++) {
    const x = (i * 71) % size
    const y = (i * 113) % size
    ctx.fillStyle = i % 2 === 0 ? 'rgba(145,145,145,0.3)' : 'rgba(112,112,112,0.3)'
    ctx.fillRect(x, y, 1, 1)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 3)
  return tex
}

function createHairTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256
  const cColor = document.createElement('canvas')
  cColor.width = size
  cColor.height = size
  const ctx = cColor.getContext('2d')!
  ctx.fillStyle = '#141110'
  ctx.fillRect(0, 0, size, size)

  const cBump = document.createElement('canvas')
  cBump.width = size
  cBump.height = size
  const bCtx = cBump.getContext('2d')!
  bCtx.fillStyle = '#7c7c7c'
  bCtx.fillRect(0, 0, size, size)

  for (let x = 0; x < size; x += 3) {
    const shade = (x * 17) % 3 === 0 ? '#1d1816' : '#0e0c0b'
    ctx.fillStyle = shade
    ctx.fillRect(x, 0, 2, size)
    bCtx.fillStyle = x % 6 === 0 ? '#989898' : '#646464'
    bCtx.fillRect(x, 0, 1, size)
  }

  const map = new THREE.CanvasTexture(cColor)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.repeat.set(2, 2)

  const bumpMap = new THREE.CanvasTexture(cBump)
  bumpMap.wrapS = THREE.RepeatWrapping
  bumpMap.wrapT = THREE.RepeatWrapping
  bumpMap.repeat.set(2, 2)

  return { map, bumpMap }
}

function createButtonTexture(): THREE.CanvasTexture {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30)
  grad.addColorStop(0, '#f3ebd8')
  grad.addColorStop(0.75, '#dfd3ba')
  grad.addColorStop(1, '#c8b89a')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createTieBladeGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-0.017, 0)
  shape.lineTo(0.017, 0)
  shape.lineTo(0.028, -0.22)
  shape.lineTo(0, -0.27)
  shape.lineTo(-0.028, -0.22)
  shape.closePath()
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.002,
    bevelSegments: 1,
  })
  geom.translate(0, 0, -0.006)
  geom.computeVertexNormals()
  return geom
}

function getSharedAvatarAssets(): SharedAvatarAssets {
  if (cachedAssets) return cachedAssets

  const tieTex = createTieTextures()
  const hairTex = createHairTextures()

  cachedAssets = {
    tieMat: new THREE.MeshStandardMaterial({
      map: tieTex.map,
      bumpMap: tieTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.44,
      metalness: 0.06,
      envMapIntensity: 0.35,
    }),
    tieClipMat: new THREE.MeshStandardMaterial({
      color: '#d4af37',
      roughness: 0.24,
      metalness: 0.9,
      envMapIntensity: 0.9,
    }),
    tieKnotGeo: new THREE.CylinderGeometry(0.021, 0.016, 0.036, 6),
    tieBladeGeo: createTieBladeGeometry(),
    tieClipGeo: new THREE.BoxGeometry(0.044, 0.009, 0.018),
    peciRoughnessTex: createMatteVelvetTexture(),
    skinBumpTex: createSkinBumpTexture(),
    hairColorTex: hairTex.map,
    hairBumpTex: hairTex.bumpMap,
    buttonColorTex: createButtonTexture(),
  }
  return cachedAssets
}

function enhanceMaterial(mat: THREE.Material, assets: SharedAvatarAssets) {
  if (!(mat instanceof THREE.MeshStandardMaterial)) return
  const name = mat.name.toLowerCase()

  if (name.includes('peci')) {
    // Peci hitam beludru matte: tidak mengilap / tidak menyala
    mat.color.setHex(0x0b0b0d)
    mat.emissive.setHex(0x000000)
    mat.emissiveIntensity = 0
    mat.roughness = 0.97
    mat.roughnessMap = assets.peciRoughnessTex
    mat.metalness = 0
    mat.envMapIntensity = 0.06
    mat.bumpScale = 0.016
    mat.needsUpdate = true
    return
  }

  if (name.includes('kemeja_linen')) {
    mat.roughness = 0.88
    mat.metalness = 0
    mat.envMapIntensity = 0.22
    mat.bumpScale = 0.012
    if (mat.map) mat.map.anisotropy = 4
    mat.needsUpdate = true
    return
  }

  if (name.includes('celana_khaki')) {
    mat.roughness = 0.86
    mat.metalness = 0
    mat.envMapIntensity = 0.22
    mat.bumpScale = 0.014
    if (mat.map) mat.map.anisotropy = 4
    mat.needsUpdate = true
    return
  }

  if (name.includes('kancing_gading')) {
    mat.map = assets.buttonColorTex
    mat.roughness = 0.28
    mat.metalness = 0.05
    mat.envMapIntensity = 0.6
    mat.needsUpdate = true
    return
  }

  if (name.includes('kancing_celana')) {
    mat.roughness = 0.36
    mat.metalness = 0.08
    mat.envMapIntensity = 0.3
    mat.needsUpdate = true
    return
  }

  if (name.includes('skin')) {
    mat.bumpMap = assets.skinBumpTex
    mat.bumpScale = 0.004
    mat.roughness = 0.64
    mat.metalness = 0
    mat.envMapIntensity = 0.24
    mat.needsUpdate = true
    return
  }

  if (name.includes('hair')) {
    mat.map = assets.hairColorTex
    mat.bumpMap = assets.hairBumpTex
    mat.bumpScale = 0.012
    mat.roughness = 0.52
    mat.metalness = 0.04
    mat.envMapIntensity = 0.42
    mat.needsUpdate = true
    return
  }

  if (name.includes('face_black')) {
    mat.color.setHex(0x111318)
    mat.roughness = 0.16
    mat.envMapIntensity = 0.45
    mat.needsUpdate = true
    return
  }

  if (name.includes('face_white')) {
    mat.color.setHex(0xfafafa)
    mat.roughness = 0.2
    mat.envMapIntensity = 0.25
    mat.needsUpdate = true
    return
  }

  if (name.includes('face_mouth')) {
    mat.color.setHex(0x8c3b3b)
    mat.roughness = 0.45
    mat.envMapIntensity = 0.22
    mat.needsUpdate = true
    return
  }

  if (name.includes('face_r15')) {
    mat.roughness = 0.62
    mat.envMapIntensity = 0.24
    if (mat.map) mat.map.anisotropy = 4
    mat.needsUpdate = true
  }
}

/**
 * Menerapkan detail tekstur PBR, peci hitam matte, dan memasang dasi merah 3D
 * pada tulang torso avatar agar bergerak sinkron dengan seluruh animasi.
 */
export function enhanceAvatarScene(clone: THREE.Object3D, avatarId: AvatarGender): void {
  const assets = getSharedAvatarAssets()

  clone.traverse((child) => {
    if (!(child as THREE.Mesh).isMesh) return
    const mesh = child as THREE.Mesh
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((m) => enhanceMaterial(m, assets))
    } else if (mesh.material) {
      enhanceMaterial(mesh.material, assets)
    }
  })

  // Pasang Dasi Merah 3D pada bone torso (UpperTorso / torso) tepat di depan plaket kemeja
  clone.updateMatrixWorld(true)
  const targetBoneName = avatarId === 'male' ? 'UpperTorso' : 'torso'
  let torsoBone: THREE.Object3D | null = null
  clone.traverse((obj) => {
    if (!torsoBone && (obj as THREE.Bone).isBone && obj.name === targetBoneName) {
      torsoBone = obj
    }
  })

  const parentObj: THREE.Object3D = torsoBone ?? clone
  // Koordinat dunia di bawah kerah, menempel di depan baju_plaket (z ≈ 0.202)
  const worldAnchor = new THREE.Vector3(
    0,
    avatarId === 'male' ? 1.315 : 1.305,
    avatarId === 'male' ? 0.202 : 0.201,
  )
  const localAnchor = parentObj !== clone ? parentObj.worldToLocal(worldAnchor.clone()) : worldAnchor

  const tieGroup = new THREE.Group()
  tieGroup.name = 'avatar-red-tie'
  tieGroup.position.copy(localAnchor)
  tieGroup.rotation.x = avatarId === 'male' ? -0.02 : -0.015

  const knotMesh = new THREE.Mesh(assets.tieKnotGeo, assets.tieMat)
  knotMesh.rotation.y = Math.PI / 6
  knotMesh.receiveShadow = true
  tieGroup.add(knotMesh)

  const bladeMesh = new THREE.Mesh(assets.tieBladeGeo, assets.tieMat)
  bladeMesh.position.set(0, -0.012, 0.002)
  bladeMesh.receiveShadow = true
  tieGroup.add(bladeMesh)

  const clipMesh = new THREE.Mesh(assets.tieClipGeo, assets.tieClipMat)
  clipMesh.position.set(0, -0.145, 0.005)
  tieGroup.add(clipMesh)

  parentObj.add(tieGroup)
}
