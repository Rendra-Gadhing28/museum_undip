import * as THREE from 'three'

/**
 * Palet warna sRGB Ruang 4 (Ruang Widya Puraya / pembangunan-kampus).
 * Fase 2: Material permukaan arsitektur klasik & lantai obsidian.
 */
export const ROOM04_PALETTE = {
  wall: '#26323E',
  pilaster: '#2C3947',
  ceilingDark: '#0B1016',
  goldBase: '#B08D3E',
  goldPatina: '#6B531F',
  floorBlack: '#07080A',
  baseboard: '#D9D6CE',
  // Fase 3: Cahaya & atmosfer
  moonlight: '#9DB8E8',
  oculusSky: '#C8DCFF',
  warmSpot: '#FFC98A',
  ambientBlue: '#1B2A3D',
  exposure: 1.0,
  fogNear: 18,
  fogFar: 60,
} as const

export interface Room04Materials {
  wall: THREE.MeshStandardMaterial
  pilaster: THREE.MeshStandardMaterial
  ceilingDark: THREE.MeshStandardMaterial
  goldPatina: THREE.MeshStandardMaterial
  goldPlain: THREE.MeshStandardMaterial
  floorBlack: THREE.MeshStandardMaterial
  goldFloorInlay: THREE.MeshStandardMaterial
  baseboard: THREE.MeshStandardMaterial
}

export function createRoom04Materials(): Room04Materials {
  return {
    wall: new THREE.MeshStandardMaterial({
      color: ROOM04_PALETTE.wall,
      roughness: 0.9,
      metalness: 0,
    }),
    pilaster: new THREE.MeshStandardMaterial({
      color: ROOM04_PALETTE.pilaster,
      roughness: 0.9,
      metalness: 0,
    }),
    ceilingDark: new THREE.MeshStandardMaterial({
      color: ROOM04_PALETTE.ceilingDark,
      roughness: 1.0,
      metalness: 0,
    }),
    goldPatina: new THREE.MeshStandardMaterial({
      color: ROOM04_PALETTE.goldBase,
      roughness: 0.5,
      metalness: 0.9,
      vertexColors: true,
    }),
    goldPlain: new THREE.MeshStandardMaterial({
      color: ROOM04_PALETTE.goldBase,
      roughness: 0.5,
      metalness: 0.9,
      vertexColors: false,
    }),
    floorBlack: new THREE.MeshStandardMaterial({
      color: ROOM04_PALETTE.floorBlack,
      roughness: 0.08,
      metalness: 0,
    }),
    goldFloorInlay: new THREE.MeshStandardMaterial({
      color: ROOM04_PALETTE.goldBase,
      roughness: 0.35,
      metalness: 1.0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    baseboard: new THREE.MeshStandardMaterial({
      color: ROOM04_PALETTE.baseboard,
      roughness: 0.85,
      metalness: 0,
    }),
  }
}

export function disposeRoom04Materials(mats: Room04Materials): void {
  Object.values(mats).forEach((mat) => mat.dispose())
}

export function setRoom04EnvIntensity(mats: Room04Materials, active: boolean): void {
  const goldIntensity = active ? 0.45 : 0
  const floorIntensity = active ? 0.35 : 0
  mats.goldPatina.envMapIntensity = goldIntensity
  mats.goldPlain.envMapIntensity = goldIntensity
  mats.goldFloorInlay.envMapIntensity = goldIntensity
  mats.floorBlack.envMapIntensity = floorIntensity
}

/**
 * Membuat PMREM envMap prosedural ringkas (panel hangat + 1 panel biru bulan di ruang gelap)
 * khusus untuk material emas dan lantai Ruang 4 tanpa mengubah scene.environment.
 */
export function createRoom04EnvMap(gl: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(gl)
  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color(ROOM04_PALETTE.ceilingDark)

  const panelGeo = new THREE.PlaneGeometry(4, 2.5)
  const warmMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(ROOM04_PALETTE.warmSpot).multiplyScalar(1.6),
    side: THREE.DoubleSide,
  })
  const blueMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(ROOM04_PALETTE.moonlight).multiplyScalar(1.8),
    side: THREE.DoubleSide,
  })

  // Panel biru di puncak (oculus)
  const topBlue = new THREE.Mesh(panelGeo, blueMat)
  topBlue.position.set(0, 6, 0)
  topBlue.rotation.x = Math.PI / 2
  envScene.add(topBlue)

  // Beberapa panel hangat di sisi kiri/kanan (pantulan sorotan bingkai pada emas & lantai)
  const sidePositions: Array<[number, number, number, number]> = [
    [-6, 1.5, -3, Math.PI / 2],
    [-6, 1.5, 3, Math.PI / 2],
    [6, 1.5, -3, -Math.PI / 2],
    [6, 1.5, 3, -Math.PI / 2],
  ]
  for (const [px, py, pz, ry] of sidePositions) {
    const p = new THREE.Mesh(panelGeo, warmMat)
    p.position.set(px, py, pz)
    p.rotation.y = ry
    envScene.add(p)
  }

  const rt = pmrem.fromScene(envScene, 0.04)
  panelGeo.dispose()
  warmMat.dispose()
  blueMat.dispose()
  pmrem.dispose()
  return rt
}
