import { useMemo } from 'react'
import * as THREE from 'three'
import { assetCache } from '../Zone1/cache'
import { getGlassCabinetShelfTopY } from './glassCabinetConfig'

function createAbstractCertificateTexture(variant: 'ivory' | 'warm'): THREE.CanvasTexture {
  const key = `gdc-p10-cert-tex-${variant}`
  return assetCache.getTexture(key, () => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 320
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = variant === 'ivory' ? '#f4efe4' : '#efe7d6'
      ctx.fillRect(0, 0, 256, 320)

      // Subtle outer & inner architectural borders
      ctx.strokeStyle = '#9e8147'
      ctx.lineWidth = 4
      ctx.strokeRect(14, 14, 228, 292)
      ctx.strokeStyle = '#243447'
      ctx.lineWidth = 1.5
      ctx.strokeRect(22, 22, 212, 276)

      // Abstract geometric institutional crest (no text or fake claims)
      ctx.fillStyle = '#b4924c'
      ctx.beginPath()
      ctx.arc(128, 66, 18, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#243447'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(128, 66, 12, 0, Math.PI * 2)
      ctx.stroke()

      // Neutral abstract typographic placeholder bars
      ctx.fillStyle = 'rgba(36, 52, 71, 0.45)'
      ctx.fillRect(68, 104, 120, 6)
      ctx.fillStyle = 'rgba(44, 38, 30, 0.24)'
      for (let i = 0; i < 6; i++) {
        const w = i === 5 ? 96 : 156
        ctx.fillRect(128 - w / 2, 132 + i * 18, w, 4)
      }

      // Bottom seal mark
      ctx.fillStyle = '#9e8147'
      ctx.beginPath()
      ctx.arc(128, 264, 14, 0, Math.PI * 2)
      ctx.fill()
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.needsUpdate = true
    return tex
  })
}

function useExhibitionMaterials() {
  return useMemo(() => {
    const certIvoryTex = createAbstractCertificateTexture('ivory')
    const certWarmTex = createAbstractCertificateTexture('warm')

    return {
      walnutDark: assetCache.getPBRMaterial('gdc-p10-walnut-dark', 'atrium-walnut', {
        color: '#5c3f2b',
        repeat: [1, 1],
        roughness: 0.48,
        metalness: 0.03,
        normalScale: 0.3,
        envMapIntensity: 0.45,
      }),
      blackMetal: assetCache.getPBRMaterial('gdc-p10-black-metal', 'metal-anodized-black', {
        color: '#20242a',
        repeat: [1, 1],
        roughness: 0.34,
        metalness: 0.85,
        metalnessMap: true,
        normalScale: 0.2,
        envMapIntensity: 0.85,
      }),
      brushedGold: assetCache.getMaterial('gdc-p10-brushed-gold', () =>
        new THREE.MeshStandardMaterial({
          color: '#c9a45c',
          roughness: 0.28,
          metalness: 0.88,
          envMapIntensity: 1.05,
        }),
      ),
      brushedSilver: assetCache.getMaterial('gdc-p10-brushed-silver', () =>
        new THREE.MeshStandardMaterial({
          color: '#cfd5dc',
          roughness: 0.24,
          metalness: 0.9,
          envMapIntensity: 1.1,
        }),
      ),
      brushedBronze: assetCache.getMaterial('gdc-p10-brushed-bronze', () =>
        new THREE.MeshStandardMaterial({
          color: '#9c7148',
          roughness: 0.34,
          metalness: 0.84,
          envMapIntensity: 0.95,
        }),
      ),
      clearAcrylic: assetCache.getMaterial('gdc-p10-clear-acrylic', () =>
        new THREE.MeshPhysicalMaterial({
          color: '#eef6fb',
          transparent: true,
          opacity: 0.42,
          roughness: 0.08,
          metalness: 0.05,
          ior: 1.49,
          clearcoat: 0.9,
          envMapIntensity: 1.1,
          depthWrite: false,
        }),
      ),
      barkWood: assetCache.getMaterial('gdc-p10-bonsai-bark', () =>
        new THREE.MeshStandardMaterial({
          color: '#4e3b2c',
          roughness: 0.86,
          metalness: 0.02,
        }),
      ),
      potSoil: assetCache.getMaterial('gdc-p12-pot-soil', () =>
        new THREE.MeshStandardMaterial({
          color: '#2b2119',
          roughness: 0.94,
          metalness: 0.0,
        }),
      ),
      foliageDeep: assetCache.getMaterial('gdc-p10-foliage-deep', () =>
        new THREE.MeshStandardMaterial({
          color: '#385435',
          roughness: 0.78,
          metalness: 0.02,
        }),
      ),
      foliageMid: assetCache.getMaterial('gdc-p10-foliage-mid', () =>
        new THREE.MeshStandardMaterial({
          color: '#4b6b42',
          roughness: 0.74,
          metalness: 0.02,
        }),
      ),
      potCeramicDark: assetCache.getMaterial('gdc-p10-pot-dark', () =>
        new THREE.MeshStandardMaterial({
          color: '#2c3035',
          roughness: 0.72,
          metalness: 0.05,
        }),
      ),
      potCeramicStone: assetCache.getMaterial('gdc-p10-pot-stone', () =>
        new THREE.MeshStandardMaterial({
          color: '#cfc7ba',
          roughness: 0.76,
          metalness: 0.02,
        }),
      ),
      potCeramicCeladon: assetCache.getMaterial('gdc-p10-pot-celadon', () =>
        new THREE.MeshStandardMaterial({
          color: '#6b7d72',
          roughness: 0.65,
          metalness: 0.04,
        }),
      ),
      certIvory: assetCache.getMaterial('gdc-p10-cert-ivory', () =>
        new THREE.MeshStandardMaterial({
          map: certIvoryTex,
          roughness: 0.82,
          metalness: 0.0,
        }),
      ),
      certWarm: assetCache.getMaterial('gdc-p10-cert-warm', () =>
        new THREE.MeshStandardMaterial({
          map: certWarmTex,
          roughness: 0.82,
          metalness: 0.0,
        }),
      ),
    }
  }, [])
}

function useExhibitionGeometries() {
  return useMemo(() => {
    // 1. Bonsai & Tree organic trunk curves
    const sTrunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.03, 0.07, 0.01),
      new THREE.Vector3(0.04, 0.15, -0.01),
      new THREE.Vector3(-0.01, 0.23, 0.0),
    ])
    const sBranchL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.01, 0.11, 0),
      new THREE.Vector3(-0.07, 0.15, 0.02),
      new THREE.Vector3(-0.12, 0.17, 0.03),
    ])
    const sBranchR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.03, 0.16, 0),
      new THREE.Vector3(0.09, 0.2, -0.02),
      new THREE.Vector3(0.13, 0.22, -0.02),
    ])

    const cascadeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.03, 0.06, 0),
      new THREE.Vector3(0.08, 0.11, 0.02),
      new THREE.Vector3(0.12, 0.14, 0.01),
    ])

    const treeTrunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.01, 0.11, 0),
      new THREE.Vector3(0.015, 0.22, 0.01),
      new THREE.Vector3(0, 0.31, 0),
    ])

    // 2. Classic Cup Trophy Lathe Profile
    const cupPts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.055, 0.0),
      new THREE.Vector2(0.042, 0.025),
      new THREE.Vector2(0.018, 0.06),
      new THREE.Vector2(0.024, 0.11),
      new THREE.Vector2(0.015, 0.13),
      new THREE.Vector2(0.068, 0.18),
      new THREE.Vector2(0.082, 0.27),
      new THREE.Vector2(0.072, 0.27),
      new THREE.Vector2(0.012, 0.16),
    ]
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.065, 0.255, 0),
      new THREE.Vector3(0.11, 0.24, 0),
      new THREE.Vector3(0.1, 0.19, 0),
      new THREE.Vector3(0.052, 0.175, 0),
    ])

    // 3. Silver Goblet Trophy Lathe Profile
    const gobletPts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.048, 0.0),
      new THREE.Vector2(0.02, 0.04),
      new THREE.Vector2(0.014, 0.1),
      new THREE.Vector2(0.058, 0.16),
      new THREE.Vector2(0.064, 0.24),
      new THREE.Vector2(0.054, 0.24),
    ]

    // 4. Sculptural Ribbon Arc
    const ribbonArc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.045, 0, 0),
      new THREE.Vector3(-0.06, 0.13, 0.015),
      new THREE.Vector3(-0.02, 0.26, 0),
      new THREE.Vector3(0, 0.34, 0),
    ])

    return {
      // Furniture
      tableTop: assetCache.getGeometry('gdc-p10-table-top', () => new THREE.BoxGeometry(0.48, 0.022, 0.28)),
      tableLeg: assetCache.getGeometry('gdc-p10-table-leg', () => new THREE.BoxGeometry(0.02, 0.138, 0.02)),
      pedestalStep1: assetCache.getGeometry('gdc-p10-ped-1', () => new THREE.BoxGeometry(0.38, 0.09, 0.26)),
      pedestalStep2: assetCache.getGeometry('gdc-p10-ped-2', () => new THREE.BoxGeometry(0.32, 0.09, 0.22)),
      riserTop: assetCache.getGeometry('gdc-p10-riser-top', () => new THREE.BoxGeometry(0.32, 0.018, 0.2)),
      riserBase: assetCache.getGeometry('gdc-p10-riser-base', () => new THREE.BoxGeometry(0.28, 0.042, 0.16)),

      // Pots & Foliage
      potRect: assetCache.getGeometry('gdc-p10-pot-rect', () => new THREE.BoxGeometry(0.18, 0.055, 0.13)),
      potSoilRect: assetCache.getGeometry('gdc-p12-soil-rect', () => new THREE.BoxGeometry(0.155, 0.01, 0.105)),
      potSoilRound: assetCache.getGeometry('gdc-p12-soil-round', () => new THREE.CylinderGeometry(0.066, 0.066, 0.01, 14)),
      trophyEngravePlate: assetCache.getGeometry('gdc-p12-tr-engrave', () => new THREE.BoxGeometry(0.08, 0.028, 0.004)),
      potCylinder: assetCache.getGeometry('gdc-p10-pot-cyl', () => new THREE.CylinderGeometry(0.075, 0.058, 0.12, 16)),
      potBowl: assetCache.getGeometry('gdc-p10-pot-bowl', () => new THREE.CylinderGeometry(0.085, 0.055, 0.055, 16)),
      potHex: assetCache.getGeometry('gdc-p10-pot-hex', () => new THREE.CylinderGeometry(0.075, 0.06, 0.055, 6)),
      sTrunk: assetCache.getGeometry('gdc-p10-strunk', () => new THREE.TubeGeometry(sTrunkCurve, 12, 0.016, 8, false)),
      sBranchL: assetCache.getGeometry('gdc-p10-sbr-l', () => new THREE.TubeGeometry(sBranchL, 8, 0.008, 6, false)),
      sBranchR: assetCache.getGeometry('gdc-p10-sbr-r', () => new THREE.TubeGeometry(sBranchR, 8, 0.008, 6, false)),
      cascadeTrunk: assetCache.getGeometry('gdc-p10-cas-trunk', () => new THREE.TubeGeometry(cascadeCurve, 10, 0.014, 7, false)),
      treeTrunk: assetCache.getGeometry('gdc-p10-tree-trunk', () => new THREE.TubeGeometry(treeTrunkCurve, 10, 0.015, 8, false)),
      foliageCluster: assetCache.getGeometry('gdc-p10-foliage-cl', () => new THREE.IcosahedronGeometry(0.065, 1)),

      // Trophies & Awards
      trophyBaseLg: assetCache.getGeometry('gdc-p10-tr-base-lg', () => new THREE.BoxGeometry(0.14, 0.065, 0.14)),
      trophyBaseSm: assetCache.getGeometry('gdc-p10-tr-base-sm', () => new THREE.BoxGeometry(0.11, 0.05, 0.11)),
      cupLathe: assetCache.getGeometry('gdc-p10-cup-lathe', () => new THREE.LatheGeometry(cupPts, 20)),
      cupHandle: assetCache.getGeometry('gdc-p10-cup-handle', () => new THREE.TubeGeometry(handleCurve, 10, 0.007, 6, false)),
      gobletLathe: assetCache.getGeometry('gdc-p10-goblet-lathe', () => new THREE.LatheGeometry(gobletPts, 18)),
      spirePrism: assetCache.getGeometry('gdc-p10-spire-prism', () => new THREE.CylinderGeometry(0.015, 0.05, 0.28, 4)),
      ribbonArc: assetCache.getGeometry('gdc-p10-ribbon-arc', () => new THREE.TubeGeometry(ribbonArc, 12, 0.009, 6, false)),
      crestSphere: assetCache.getGeometry('gdc-p10-crest-sphere', () => new THREE.SphereGeometry(0.032, 14, 12)),
      awardRing: assetCache.getGeometry('gdc-p10-award-ring', () => new THREE.TorusGeometry(0.085, 0.014, 10, 24)),
      awardDisc: assetCache.getGeometry('gdc-p10-award-disc', () => new THREE.CylinderGeometry(0.055, 0.055, 0.016, 18)),
      acrylicBlade: assetCache.getGeometry('gdc-p10-acrylic-blade', () => new THREE.BoxGeometry(0.13, 0.24, 0.024)),
      acrylicCore: assetCache.getGeometry('gdc-p10-acrylic-core', () => new THREE.BoxGeometry(0.07, 0.17, 0.012)),
      obelisk: assetCache.getGeometry('gdc-p10-obelisk', () => new THREE.CylinderGeometry(0.02, 0.048, 0.26, 4)),
      plaqueBoard: assetCache.getGeometry('gdc-p10-plaque-board', () => new THREE.BoxGeometry(0.24, 0.18, 0.018)),
      plaquePlate: assetCache.getGeometry('gdc-p10-plaque-plate', () => new THREE.BoxGeometry(0.18, 0.12, 0.006)),

      // Certificate Frames
      certFramePortrait: assetCache.getGeometry('gdc-p10-cert-fr-p', () => new THREE.BoxGeometry(0.28, 0.34, 0.022)),
      certFacePortrait: assetCache.getGeometry('gdc-p10-cert-fc-p', () => new THREE.PlaneGeometry(0.23, 0.29)),
      certFrameLand: assetCache.getGeometry('gdc-p10-cert-fr-l', () => new THREE.BoxGeometry(0.36, 0.27, 0.022)),
      certFaceLand: assetCache.getGeometry('gdc-p10-cert-fc-l', () => new THREE.PlaneGeometry(0.31, 0.22)),
      easelProp: assetCache.getGeometry('gdc-p10-easel', () => new THREE.BoxGeometry(0.025, 0.18, 0.018)),
    }
  }, [])
}

type ExhibitionMats = ReturnType<typeof useExhibitionMaterials>
type ExhibitionGeos = ReturnType<typeof useExhibitionGeometries>

function MiniatureDisplayTable({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.149, 0]} geometry={geos.tableTop} material={mats.walnutDark} />
      {[
        [-0.21, 0.069, 0.11],
        [0.21, 0.069, 0.11],
        [-0.21, 0.069, -0.11],
        [0.21, 0.069, -0.11],
      ].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]} geometry={geos.tableLeg} material={mats.blackMetal} />
      ))}
    </group>
  )
}

function SteppedWalnutPedestal({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.045, 0]} geometry={geos.pedestalStep1} material={mats.blackMetal} />
      <mesh position={[0, 0.135, 0]} geometry={geos.pedestalStep2} material={mats.walnutDark} />
    </group>
  )
}

function DisplayRiser({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.021, 0]} geometry={geos.riserBase} material={mats.blackMetal} />
      <mesh position={[0, 0.051, 0]} geometry={geos.riserTop} material={mats.walnutDark} />
    </group>
  )
}

function TraditionalBonsai({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.0275, 0]} geometry={geos.potRect} material={mats.potCeramicDark} />
      <mesh position={[0, 0.054, 0]} geometry={geos.potSoilRect} material={mats.potSoil} />
      <group position={[0, 0.05, 0]}>
        <mesh geometry={geos.sTrunk} material={mats.barkWood} />
        <mesh geometry={geos.sBranchL} material={mats.barkWood} />
        <mesh geometry={geos.sBranchR} material={mats.barkWood} />
        {/* Layered organic foliage pads */}
        <mesh position={[-0.12, 0.185, 0.03]} scale={[1.25, 0.42, 0.95]} geometry={geos.foliageCluster} material={mats.foliageDeep} />
        <mesh position={[0.13, 0.235, -0.02]} scale={[1.15, 0.38, 0.9]} geometry={geos.foliageCluster} material={mats.foliageMid} />
        <mesh position={[-0.01, 0.26, 0]} scale={[1.4, 0.45, 1.05]} geometry={geos.foliageCluster} material={mats.foliageDeep} />
        <mesh position={[0.03, 0.275, 0.02]} scale={[0.9, 0.35, 0.8]} geometry={geos.foliageCluster} material={mats.foliageMid} />
      </group>
    </group>
  )
}

function OrnamentalIndoorTree({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.06, 0]} geometry={geos.potCylinder} material={mats.potCeramicStone} />
      <mesh position={[0, 0.118, 0]} geometry={geos.potSoilRound} material={mats.potSoil} />
      <group position={[0, 0.115, 0]}>
        <mesh geometry={geos.treeTrunk} material={mats.barkWood} />
        <mesh position={[-0.05, 0.28, 0.02]} scale={[1.1, 0.65, 0.95]} geometry={geos.foliageCluster} material={mats.foliageDeep} />
        <mesh position={[0.05, 0.31, -0.02]} scale={[1.15, 0.7, 1.0]} geometry={geos.foliageCluster} material={mats.foliageMid} />
        <mesh position={[0, 0.35, 0.01]} scale={[1.25, 0.65, 1.1]} geometry={geos.foliageCluster} material={mats.foliageDeep} />
      </group>
    </group>
  )
}

function CascadeBonsai({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.0275, 0]} geometry={geos.potBowl} material={mats.potCeramicDark} />
      <group position={[-0.03, 0.05, 0]}>
        <mesh geometry={geos.cascadeTrunk} material={mats.barkWood} />
        <mesh position={[0.06, 0.13, 0.01]} scale={[1.1, 0.4, 0.9]} geometry={geos.foliageCluster} material={mats.foliageDeep} />
        <mesh position={[0.13, 0.16, 0.01]} scale={[1.2, 0.42, 0.95]} geometry={geos.foliageCluster} material={mats.foliageMid} />
      </group>
    </group>
  )
}

function CompactTwinBonsai({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.0275, 0]} geometry={geos.potHex} material={mats.potCeramicCeladon} />
      <group position={[0, 0.05, 0]} scale={[0.85, 0.85, 0.85]}>
        <mesh geometry={geos.sTrunk} material={mats.barkWood} />
        <mesh position={[-0.06, 0.19, 0]} scale={[1.05, 0.42, 0.85]} geometry={geos.foliageCluster} material={mats.foliageMid} />
        <mesh position={[0.03, 0.24, 0]} scale={[1.25, 0.44, 0.95]} geometry={geos.foliageCluster} material={mats.foliageDeep} />
      </group>
    </group>
  )
}

function ClassicCupTrophy({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.0325, 0]} geometry={geos.trophyBaseLg} material={mats.walnutDark} />
      <mesh position={[0, 0.0325, 0.071]} geometry={geos.trophyEngravePlate} material={mats.brushedGold} />
      <group position={[0, 0.065, 0]}>
        <mesh geometry={geos.cupLathe} material={mats.brushedGold} />
        <mesh geometry={geos.cupHandle} material={mats.brushedGold} />
        <mesh rotation={[0, Math.PI, 0]} geometry={geos.cupHandle} material={mats.brushedGold} />
      </group>
    </group>
  )
}

function SilverGobletTrophy({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.025, 0]} geometry={geos.trophyBaseSm} material={mats.blackMetal} />
      <mesh position={[0, 0.05, 0]} geometry={geos.gobletLathe} material={mats.brushedSilver} />
    </group>
  )
}

function SculpturalTwinArcTrophy({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.0325, 0]} geometry={geos.trophyBaseLg} material={mats.walnutDark} />
      <mesh position={[0, 0.0325, 0.071]} geometry={geos.trophyEngravePlate} material={mats.brushedBronze} />
      <group position={[0, 0.065, 0]}>
        <mesh geometry={geos.ribbonArc} material={mats.brushedBronze} />
        <mesh rotation={[0, Math.PI, 0]} geometry={geos.ribbonArc} material={mats.brushedGold} />
        <mesh position={[0, 0.34, 0]} geometry={geos.crestSphere} material={mats.brushedGold} />
      </group>
    </group>
  )
}

function ModernPrismTrophy({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.025, 0]} geometry={geos.trophyBaseSm} material={mats.blackMetal} />
      <mesh position={[0, 0.19, 0]} rotation={[0, Math.PI / 4, 0]} geometry={geos.spirePrism} material={mats.brushedSilver} />
    </group>
  )
}

function AcrylicFlameAward({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.025, 0]} geometry={geos.trophyBaseSm} material={mats.walnutDark} />
      <mesh position={[0, 0.17, 0]} geometry={geos.acrylicBlade} material={mats.clearAcrylic} renderOrder={1} />
      <mesh position={[0, 0.16, 0]} geometry={geos.acrylicCore} material={mats.brushedGold} />
    </group>
  )
}

function BronzeRingAward({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.025, 0]} geometry={geos.trophyBaseSm} material={mats.blackMetal} />
      <mesh position={[0, 0.15, 0]} geometry={geos.awardRing} material={mats.brushedBronze} />
      <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={geos.awardDisc} material={mats.brushedGold} />
    </group>
  )
}

function ObeliskAward({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.025, 0]} geometry={geos.trophyBaseSm} material={mats.walnutDark} />
      <mesh position={[0, 0.18, 0]} rotation={[0, Math.PI / 4, 0]} geometry={geos.obelisk} material={mats.brushedGold} />
    </group>
  )
}

function RecognitionPlaqueStand({ position, mats, geos }: { position: [number, number, number]; mats: ExhibitionMats; geos: ExhibitionGeos }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.095, 0]} rotation={[-0.18, 0, 0]} geometry={geos.plaqueBoard} material={mats.walnutDark} />
      <mesh position={[0, 0.097, 0.012]} rotation={[-0.18, 0, 0]} geometry={geos.plaquePlate} material={mats.brushedBronze} />
      <mesh position={[0, 0.08, -0.04]} rotation={[0.25, 0, 0]} geometry={geos.easelProp} material={mats.blackMetal} />
    </group>
  )
}

function FramedCertificate({
  position,
  orientation = 'portrait',
  variant = 'ivory',
  mats,
  geos,
}: {
  position: [number, number, number]
  orientation?: 'portrait' | 'landscape'
  variant?: 'ivory' | 'warm'
  mats: ExhibitionMats
  geos: ExhibitionGeos
}) {
  const isPortrait = orientation === 'portrait'
  const centerY = isPortrait ? 0.172 : 0.136

  return (
    <group position={position}>
      <group position={[0, centerY, 0]} rotation={[-0.12, 0, 0]}>
        <mesh
          geometry={isPortrait ? geos.certFramePortrait : geos.certFrameLand}
          material={isPortrait ? mats.walnutDark : mats.blackMetal}
        />
        <mesh
          position={[0, 0, 0.012]}
          geometry={isPortrait ? geos.certFacePortrait : geos.certFaceLand}
          material={variant === 'ivory' ? mats.certIvory : mats.certWarm}
        />
      </group>
      <mesh position={[0, 0.085, -0.035]} rotation={[0.25, 0, 0]} geometry={geos.easelProp} material={mats.blackMetal} />
    </group>
  )
}

/**
 * Institutional Heritage Exhibition Object Arrangement (Phase 10).
 * Mounted as children of GlassDisplayCabinet, strictly within interior shelf clearances.
 */
export function GlassCabinetExhibitionCollection() {
  const mats = useExhibitionMaterials()
  const geos = useExhibitionGeometries()

  const yDeck = 0.21
  const yS1 = getGlassCabinetShelfTopY(0)
  const yS2 = getGlassCabinetShelfTopY(1)
  const yS3 = getGlassCabinetShelfTopY(2)
  const yS4 = getGlassCabinetShelfTopY(3)
  const yS5 = getGlassCabinetShelfTopY(4)

  // Bay centers: Bay1=-1.104, Bay2=-0.368, Bay3=+0.368, Bay4=+1.104
  return (
    <group name="GlassCabinetExhibitionCollection">
      {/* LEVEL 0: Lower Interior Deck (Furniture, Bonsai, Sculptural Trophy, Ornamental Tree) */}
      <MiniatureDisplayTable position={[-1.1, yDeck, 0]} mats={mats} geos={geos} />
      <TraditionalBonsai position={[-1.1, yDeck + 0.16, 0]} mats={mats} geos={geos} />
      <SilverGobletTrophy position={[-0.37, yDeck, 0]} mats={mats} geos={geos} />
      <SculpturalTwinArcTrophy position={[0.37, yDeck, 0]} mats={mats} geos={geos} />
      <SteppedWalnutPedestal position={[1.1, yDeck, 0]} mats={mats} geos={geos} />
      <OrnamentalIndoorTree position={[1.1, yDeck + 0.18, 0]} mats={mats} geos={geos} />

      {/* LEVEL 1: Shelf 01 (Framed Certificate, Acrylic Flame Award, Prism Trophy, Glass Award) */}
      <FramedCertificate position={[-1.1, yS1, -0.02]} orientation="portrait" variant="ivory" mats={mats} geos={geos} />
      <AcrylicFlameAward position={[-0.37, yS1, 0]} mats={mats} geos={geos} />
      <ModernPrismTrophy position={[0.37, yS1, 0]} mats={mats} geos={geos} />
      <AcrylicFlameAward position={[1.1, yS1, 0]} mats={mats} geos={geos} />

      {/* LEVEL 2: Shelf 02 (Cascade Bonsai, Obelisk Award, Main Cup Trophy on Riser, Plaque) */}
      <CascadeBonsai position={[-1.1, yS2, 0]} mats={mats} geos={geos} />
      <ObeliskAward position={[-0.37, yS2, 0]} mats={mats} geos={geos} />
      <DisplayRiser position={[0.37, yS2, 0]} mats={mats} geos={geos} />
      <ClassicCupTrophy position={[0.37, yS2 + 0.06, 0]} mats={mats} geos={geos} />
      <RecognitionPlaqueStand position={[1.1, yS2, -0.02]} mats={mats} geos={geos} />

      {/* LEVEL 3: Shelf 03 (Bronze Award, Bronze Ring on Riser, Silver Goblet, Landscape Certificate) */}
      <BronzeRingAward position={[-1.1, yS3, 0]} mats={mats} geos={geos} />
      <DisplayRiser position={[-0.37, yS3, 0]} mats={mats} geos={geos} />
      <BronzeRingAward position={[-0.37, yS3 + 0.06, 0]} mats={mats} geos={geos} />
      <SilverGobletTrophy position={[0.37, yS3, 0]} mats={mats} geos={geos} />
      <FramedCertificate position={[1.1, yS3, -0.02]} orientation="landscape" variant="warm" mats={mats} geos={geos} />

      {/* LEVEL 4: Shelf 04 (Plaque, Obelisk Award, Classic Cup Trophy, Compact Bonsai) */}
      <RecognitionPlaqueStand position={[-1.1, yS4, -0.02]} mats={mats} geos={geos} />
      <ObeliskAward position={[-0.37, yS4, 0]} mats={mats} geos={geos} />
      <ClassicCupTrophy position={[0.37, yS4, 0]} mats={mats} geos={geos} />
      <CompactTwinBonsai position={[1.1, yS4, 0]} mats={mats} geos={geos} />

      {/* LEVEL 5: Shelf 05 Upper Display Zone (Curated Framed Certificates & Awards) */}
      <FramedCertificate position={[-1.1, yS5, -0.02]} orientation="portrait" variant="warm" mats={mats} geos={geos} />
      <FramedCertificate position={[-0.37, yS5, -0.02]} orientation="landscape" variant="ivory" mats={mats} geos={geos} />
      <ModernPrismTrophy position={[0.37, yS5, 0]} mats={mats} geos={geos} />
      <FramedCertificate position={[1.1, yS5, -0.02]} orientation="landscape" variant="ivory" mats={mats} geos={geos} />
    </group>
  )
}
