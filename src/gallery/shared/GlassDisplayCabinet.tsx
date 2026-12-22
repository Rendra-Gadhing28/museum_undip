import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { assetCache } from '../Zone1/cache'
import { useGraphicsQuality, type GraphicsQualityMode } from '../graphics'
import { useSceneLifecycle } from '../runtime'
import { museumAudio } from '../audio'
import { useDoorAnimation, type DoorMotionState } from './doorAnimation'
import { computeResponsiveCabinetDistance } from './glassCabinetCamera'
import { GLASS_CABINET_DIMS, getGlassCabinetShelfTopY } from './glassCabinetConfig'
import { useTapProtect } from './tapProtect'

export { GLASS_CABINET_DIMS, getGlassCabinetShelfTopY }

export interface GlassDisplayCabinetProps {
  position?: [number, number, number]
  rotationY?: number
  name?: string
  isHovered?: boolean
  onHover?: (id: string | null) => void
  onDoorStateChange?: (state: DoorMotionState) => void
  children?: React.ReactNode
}

interface CabinetMaterials {
  plinth: THREE.MeshStandardMaterial
  shadowGap: THREE.MeshStandardMaterial
  walnutVertical: THREE.MeshStandardMaterial
  walnutHorizontal: THREE.MeshStandardMaterial
  frame: THREE.MeshStandardMaterial
  glass: THREE.Material
  bracket: THREE.MeshStandardMaterial
  gasket: THREE.MeshStandardMaterial
  ledChannel: THREE.MeshStandardMaterial
  ledDiffuserTop: THREE.MeshStandardMaterial
  ledDiffuserAccent: THREE.MeshStandardMaterial
}

function mergeBoxParts(parts: Array<{ w: number; h: number; d: number; x: number; y: number; z: number }>): THREE.BufferGeometry {
  const geoms = parts.map(({ w, h, d, x, y, z }) => {
    const g = new THREE.BoxGeometry(w, h, d)
    g.translate(x, y, z)
    const nonIdx = g.index ? g.toNonIndexed() : g
    if (nonIdx !== g) g.dispose()
    return nonIdx
  })
  const merged = mergeGeometries(geoms, false)
  geoms.forEach((g) => g.dispose())
  merged.computeVertexNormals()
  return merged
}

function applyInstanceMatrices(mesh: THREE.InstancedMesh | null, positions: Array<[number, number, number]>) {
  if (!mesh) return
  const dummy = new THREE.Object3D()
  positions.forEach(([x, y, z], idx) => {
    dummy.position.set(x, y, z)
    dummy.rotation.set(0, 0, 0)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    mesh.setMatrixAt(idx, dummy.matrix)
  })
  mesh.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere()
}

function createEnclosureGlassMaterial(tier: GraphicsQualityMode): THREE.Material {
  return assetCache.getMaterial(`gdc-p9-enclosure-glass-${tier}`, () => {
    if (tier === 'low') {
      return new THREE.MeshStandardMaterial({
        color: '#edf4f8',
        transparent: true,
        opacity: 0.2,
        roughness: 0.14,
        metalness: 0.1,
        envMapIntensity: 0.65,
        depthWrite: false,
        depthTest: true,
        side: THREE.FrontSide,
      })
    }

    const isHigh = tier === 'high'
    return new THREE.MeshPhysicalMaterial({
      color: '#f3f7fa',
      transparent: true,
      opacity: isHigh ? 0.14 : 0.16,
      roughness: isHigh ? 0.035 : 0.055,
      metalness: 0.05,
      ior: 1.52,
      reflectivity: isHigh ? 0.88 : 0.74,
      specularIntensity: 1.0,
      specularColor: new THREE.Color('#ffffff'),
      clearcoat: isHigh ? 1.0 : 0.7,
      clearcoatRoughness: isHigh ? 0.035 : 0.06,
      envMapIntensity: isHigh ? 1.4 : 1.18,
      depthWrite: false,
      depthTest: true,
      side: THREE.FrontSide,
    })
  })
}

function useCabinetMaterials(quality: GraphicsQualityMode): CabinetMaterials {
  return useMemo(
    () => ({
      plinth: assetCache.getPBRMaterial('gdc-p9-recessed-base', 'metal-anodized-black', {
        color: '#1b1d21',
        repeat: [2, 1],
        roughness: 0.58,
        metalness: 0.45,
        normalScale: 0.18,
        envMapIntensity: 0.4,
      }),
      shadowGap: assetCache.getMaterial(
        'gdc-p9-shadow-gap',
        () =>
          new THREE.MeshStandardMaterial({
            color: '#111214',
            roughness: 0.9,
            metalness: 0.0,
            envMapIntensity: 0.15,
          }),
      ) as THREE.MeshStandardMaterial,
      walnutVertical: assetCache.getPBRMaterial('gdc-p9-walnut-vertical', 'atrium-walnut', {
        color: '#63432d',
        repeat: [3.2, 2.2],
        roughness: 0.5,
        metalness: 0.03,
        normalScale: 0.36,
        envMapIntensity: 0.48,
      }),
      walnutHorizontal: assetCache.getPBRMaterial('gdc-p9-walnut-horizontal', 'atrium-walnut', {
        color: '#6a4831',
        repeat: [2.6, 0.5],
        roughness: 0.48,
        metalness: 0.03,
        normalScale: 0.34,
        envMapIntensity: 0.5,
      }),
      frame: assetCache.getPBRMaterial('gdc-p9-anodized-frame', 'metal-anodized-black', {
        color: '#1e2126',
        repeat: [1, 2],
        roughness: 0.32,
        metalness: 0.86,
        metalnessMap: true,
        normalScale: 0.22,
        envMapIntensity: 0.95,
      }),
      glass: createEnclosureGlassMaterial(quality),
      bracket: assetCache.getPBRMaterial('gdc-p9-anodized-hardware', 'metal-anodized-black', {
        color: '#2a2e34',
        repeat: [1, 1],
        roughness: 0.28,
        metalness: 0.88,
        metalnessMap: true,
        normalScale: 0.2,
        envMapIntensity: 1.0,
      }),
      gasket: assetCache.getMaterial(
        'gdc-p9-gasket-epdm',
        () =>
          new THREE.MeshStandardMaterial({
            color: '#121316',
            roughness: 0.88,
            metalness: 0.0,
            envMapIntensity: 0.2,
          }),
      ) as THREE.MeshStandardMaterial,
      ledChannel: assetCache.getMaterial(
        'gdc-p9-led-channel',
        () =>
          new THREE.MeshStandardMaterial({
            color: '#181a1e',
            roughness: 0.42,
            metalness: 0.8,
          }),
      ) as THREE.MeshStandardMaterial,
      ledDiffuserTop: assetCache.getMaterial(
        'gdc-p9-led-amber-top',
        () =>
          new THREE.MeshStandardMaterial({
            color: '#ffe8c2',
            emissive: '#ffb86c',
            emissiveIntensity: 1.45,
            roughness: 0.32,
            metalness: 0.0,
          }),
      ) as THREE.MeshStandardMaterial,
      ledDiffuserAccent: assetCache.getMaterial(
        'gdc-p9-led-amber-accent',
        () =>
          new THREE.MeshStandardMaterial({
            color: '#ffe3b8',
            emissive: '#ffa952',
            emissiveIntensity: 1.3,
            roughness: 0.35,
            metalness: 0.0,
          }),
      ) as THREE.MeshStandardMaterial,
    }),
    [quality],
  )
}

function useCabinetGeometries() {
  const {
    width: w,
    height: h,
    depth: d,
    plinthHeight,
    plinthCoreHeight,
    shadowGapHeight,
    deckThickness,
    frameThickness: f,
    headerHeight,
    doorFrameWidth: dfw,
    glassThickness: gt,
    shelfThickness: st,
    shelfWidth,
    shelfDepth,
    bayCount,
    panelClearance,
  } = GLASS_CABINET_DIMS

  return useMemo(() => {
    const dimKey = `p9-${w}-${h}-${d}`
    const innerW = w - f * 2
    const innerD = d - f * 2
    const postHeight = h - plinthHeight
    const lowerTopY = plinthHeight + f
    const upperBottomY = h - headerHeight
    const interiorH = upperBottomY - lowerTopY
    const bayWidth = innerW / bayCount
    const doorGlassW = bayWidth - dfw * 2 - panelClearance
    const doorGlassH = interiorH - dfw * 2 - panelClearance * 2

    return {
      // Base / Plinth
      plinthCore: assetCache.getGeometry(
        `gdc-plinth-core-${dimKey}`,
        () => new THREE.BoxGeometry(w - 0.016, plinthCoreHeight, d - 0.024),
      ),
      shadowGap: assetCache.getGeometry(
        `gdc-shadow-gap-${dimKey}`,
        () => new THREE.BoxGeometry(w - 0.032, shadowGapHeight, d - 0.036),
      ),
      interiorDeck: assetCache.getGeometry(
        `gdc-interior-deck-${dimKey}`,
        () => new THREE.BoxGeometry(innerW - 0.004, deckThickness, innerD - 0.004),
      ),

      // Main Structural Frame
      verticalPost: assetCache.getGeometry(
        `gdc-vertical-post-${dimKey}`,
        () => new THREE.BoxGeometry(f, postHeight, f),
      ),
      lowerRailFB: assetCache.getGeometry(
        `gdc-lower-rail-fb-${dimKey}`,
        () => new THREE.BoxGeometry(innerW, f, f),
      ),
      lowerRailLR: assetCache.getGeometry(
        `gdc-lower-rail-lr-${dimKey}`,
        () => new THREE.BoxGeometry(f, f, innerD),
      ),
      upperHeaderFB: assetCache.getGeometry(
        `gdc-upper-header-fb-${dimKey}`,
        () => new THREE.BoxGeometry(innerW, headerHeight, f),
      ),
      upperHeaderLR: assetCache.getGeometry(
        `gdc-upper-header-lr-${dimKey}`,
        () => new THREE.BoxGeometry(f, headerHeight, innerD),
      ),

      // Dark Walnut Interior Enclosure (Back, Sides, Top Soffit, Bay Ribs)
      backWalnutPanel: assetCache.getGeometry(
        `gdc-back-walnut-${dimKey}`,
        () => new THREE.BoxGeometry(innerW, interiorH, 0.02),
      ),
      sideWalnutPanel: assetCache.getGeometry(
        `gdc-side-walnut-${dimKey}`,
        () => new THREE.BoxGeometry(0.018, interiorH, innerD - 0.01),
      ),
      topWalnutSoffit: assetCache.getGeometry(
        `gdc-top-walnut-${dimKey}`,
        () => new THREE.BoxGeometry(innerW, 0.016, innerD - 0.01),
      ),
      bayVerticalDivider: assetCache.getGeometry(
        `gdc-bay-divider-${dimKey}`,
        () => new THREE.BoxGeometry(0.02, interiorH - 0.01, 0.06),
      ),

      // 4-Panel Sliding Glass Doors (Merged Slim Black Frame + Merged Gaskets + Glass)
      doorFrameMerged: assetCache.getGeometry(`gdc-door-frame-merged-${dimKey}`, () => {
        const stileX = bayWidth / 2 - dfw / 2
        const railY = (interiorH - panelClearance * 2) / 2 - dfw / 2
        const stileH = interiorH - panelClearance * 2
        const railW = bayWidth - dfw * 2
        return mergeBoxParts([
          { w: dfw, h: stileH, d: 0.018, x: -stileX, y: 0, z: 0 },
          { w: dfw, h: stileH, d: 0.018, x: stileX, y: 0, z: 0 },
          { w: railW, h: dfw, d: 0.018, x: 0, y: railY, z: 0 },
          { w: railW, h: dfw, d: 0.018, x: 0, y: -railY, z: 0 },
        ])
      }),
      doorGasketMerged: assetCache.getGeometry(`gdc-door-gasket-merged-${dimKey}`, () => {
        const stileX = bayWidth / 2 - dfw / 2
        const railY = (interiorH - panelClearance * 2) / 2 - dfw / 2
        const gasketX = stileX - dfw / 2 - 0.0015
        const gasketY = railY - dfw / 2 - 0.0015
        return mergeBoxParts([
          { w: 0.003, h: doorGlassH + 0.004, d: 0.015, x: -gasketX, y: 0, z: 0 },
          { w: 0.003, h: doorGlassH + 0.004, d: 0.015, x: gasketX, y: 0, z: 0 },
          { w: doorGlassW + 0.004, h: 0.003, d: 0.015, x: 0, y: gasketY, z: 0 },
          { w: doorGlassW + 0.004, h: 0.003, d: 0.015, x: 0, y: -gasketY, z: 0 },
        ])
      }),
      doorPanelGlass: assetCache.getGeometry(
        `gdc-door-glass-${dimKey}`,
        () => new THREE.BoxGeometry(doorGlassW, doorGlassH, gt),
      ),

      // 5 Horizontal Walnut Display Shelves
      shelfWalnut: assetCache.getGeometry(
        `gdc-shelf-walnut-${dimKey}`,
        () => new THREE.BoxGeometry(shelfWidth, st, shelfDepth),
      ),

      // Supporting Hardware
      shelfBracket: assetCache.getGeometry(
        `gdc-shelf-bracket-${dimKey}`,
        () => new THREE.BoxGeometry(0.018, 0.016, 0.02),
      ),
      hingeBarrel: assetCache.getGeometry(
        `gdc-hinge-barrel-${dimKey}`,
        () => new THREE.CylinderGeometry(0.008, 0.008, 0.036, 10),
      ),
      doorPullHandle: assetCache.getGeometry(
        `gdc-door-pull-${dimKey}`,
        () => new THREE.BoxGeometry(0.012, 0.28, 0.016),
      ),
      cornerGusset: assetCache.getGeometry(
        `gdc-corner-gusset-${dimKey}`,
        () => new THREE.BoxGeometry(0.032, 0.004, 0.032),
      ),
      shelfFrontEdgeLip: assetCache.getGeometry(
        `gdc-shelf-edge-lip-${dimKey}`,
        () => new THREE.BoxGeometry(shelfWidth, 0.005, 0.005),
      ),
      shelfRearCleat: assetCache.getGeometry(
        `gdc-shelf-rear-cleat-${dimKey}`,
        () => new THREE.BoxGeometry(shelfWidth - 0.04, 0.012, 0.012),
      ),
      toeKickTrim: assetCache.getGeometry(
        `gdc-toe-kick-trim-${dimKey}`,
        () => new THREE.BoxGeometry(w - 0.02, 0.014, d - 0.028),
      ),

      // Warm Amber Integrated LED Channels & Diffusers
      topLedHousing: assetCache.getGeometry(
        `gdc-top-led-housing-${dimKey}`,
        () => new THREE.BoxGeometry(innerW - 0.06, 0.008, 0.014),
      ),
      topLedDiffuser: assetCache.getGeometry(
        `gdc-top-led-diffuser-${dimKey}`,
        () => new THREE.BoxGeometry(innerW - 0.068, 0.005, 0.009),
      ),
      verticalLedHousing: assetCache.getGeometry(
        `gdc-vert-led-housing-${dimKey}`,
        () => new THREE.BoxGeometry(0.01, interiorH - 0.04, 0.01),
      ),
      verticalLedDiffuser: assetCache.getGeometry(
        `gdc-vert-led-diffuser-${dimKey}`,
        () => new THREE.BoxGeometry(0.006, interiorH - 0.048, 0.006),
      ),
      shelfLedHousing: assetCache.getGeometry(
        `gdc-shelf-led-housing-${dimKey}`,
        () => new THREE.BoxGeometry(shelfWidth - 0.06, 0.006, 0.01),
      ),
      shelfLedDiffuser: assetCache.getGeometry(
        `gdc-shelf-led-diffuser-${dimKey}`,
        () => new THREE.BoxGeometry(shelfWidth - 0.068, 0.004, 0.007),
      ),
    }
  }, [
    w,
    h,
    d,
    plinthHeight,
    plinthCoreHeight,
    shadowGapHeight,
    deckThickness,
    f,
    headerHeight,
    dfw,
    gt,
    st,
    shelfWidth,
    shelfDepth,
    bayCount,
    panelClearance,
  ])
}

type CabinetGeometries = ReturnType<typeof useCabinetGeometries>

function MainStructure({
  mats,
  geoms,
}: {
  mats: CabinetMaterials
  geoms: CabinetGeometries
}) {
  const {
    width: w,
    height: h,
    depth: d,
    plinthHeight,
    plinthCoreHeight,
    shadowGapHeight,
    deckThickness,
    frameThickness: f,
    headerHeight,
    bayCount,
  } = GLASS_CABINET_DIMS

  const innerW = w - f * 2
  const bayWidth = innerW / bayCount
  const postX = w / 2 - f / 2
  const postZ = d / 2 - f / 2
  const innerPostEdgeX = w / 2 - f
  const postY = plinthHeight + (h - plinthHeight) / 2
  const lowerRailY = plinthHeight + f / 2
  const upperHeaderY = h - headerHeight / 2
  const lowerTopY = plinthHeight + f
  const upperBottomY = h - headerHeight
  const interiorCenterY = (lowerTopY + upperBottomY) / 2
  const deckY = lowerTopY + deckThickness / 2

  return (
    <group name="MainStructure">
      <group name="BottomPlinth">
        <mesh
          name="PlinthCore"
          position={[0, plinthCoreHeight / 2, 0]}
          geometry={geoms.plinthCore}
          material={mats.plinth}
          castShadow
          receiveShadow
        />
        <mesh
          name="PlinthToeKickTrim"
          position={[0, 0.007, 0]}
          geometry={geoms.toeKickTrim}
          material={mats.gasket}
          receiveShadow
        />
        <mesh
          name="PlinthShadowGap"
          position={[0, plinthCoreHeight + shadowGapHeight / 2, 0]}
          geometry={geoms.shadowGap}
          material={mats.shadowGap}
          receiveShadow
        />
        <mesh
          name="InteriorDeckPad"
          position={[0, deckY, 0]}
          geometry={geoms.interiorDeck}
          material={mats.walnutHorizontal}
          receiveShadow
        />
      </group>

      <group name="VerticalFrame">
        {[
          [-postX, postZ],
          [postX, postZ],
          [-postX, -postZ],
          [postX, -postZ],
        ].map(([x, z], idx) => (
          <mesh
            key={`post-${idx}`}
            name={`VerticalPost0${idx + 1}`}
            position={[x, postY, z]}
            geometry={geoms.verticalPost}
            material={mats.frame}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      <group name="HorizontalFrame">
        <mesh
          name="LowerRailFront"
          position={[0, lowerRailY, postZ]}
          geometry={geoms.lowerRailFB}
          material={mats.frame}
          receiveShadow
        />
        <mesh
          name="LowerRailBack"
          position={[0, lowerRailY, -postZ]}
          geometry={geoms.lowerRailFB}
          material={mats.frame}
          receiveShadow
        />
        <mesh
          name="LowerRailLeft"
          position={[-postX, lowerRailY, 0]}
          geometry={geoms.lowerRailLR}
          material={mats.frame}
          receiveShadow
        />
        <mesh
          name="LowerRailRight"
          position={[postX, lowerRailY, 0]}
          geometry={geoms.lowerRailLR}
          material={mats.frame}
          receiveShadow
        />
      </group>

      <group name="TopFrame">
        <mesh
          name="UpperHeaderFront"
          position={[0, upperHeaderY, postZ]}
          geometry={geoms.upperHeaderFB}
          material={mats.frame}
          castShadow
          receiveShadow
        />
        <mesh
          name="UpperHeaderBack"
          position={[0, upperHeaderY, -postZ]}
          geometry={geoms.upperHeaderFB}
          material={mats.frame}
          castShadow
          receiveShadow
        />
        <mesh
          name="UpperHeaderLeft"
          position={[-postX, upperHeaderY, 0]}
          geometry={geoms.upperHeaderLR}
          material={mats.frame}
          castShadow
          receiveShadow
        />
        <mesh
          name="UpperHeaderRight"
          position={[postX, upperHeaderY, 0]}
          geometry={geoms.upperHeaderLR}
          material={mats.frame}
          castShadow
          receiveShadow
        />
      </group>

      {/* Dark Warm Walnut Interior Enclosure */}
      <group name="WalnutInterior">
        <mesh
          name="BackWalnutPanel"
          position={[0, interiorCenterY, -(d / 2 - f - 0.01)]}
          geometry={geoms.backWalnutPanel}
          material={mats.walnutVertical}
          receiveShadow
        />
        <mesh
          name="LeftWalnutPanel"
          position={[-(innerPostEdgeX - 0.009), interiorCenterY, 0]}
          geometry={geoms.sideWalnutPanel}
          material={mats.walnutVertical}
          receiveShadow
        />
        <mesh
          name="RightWalnutPanel"
          position={[innerPostEdgeX - 0.009, interiorCenterY, 0]}
          geometry={geoms.sideWalnutPanel}
          material={mats.walnutVertical}
          receiveShadow
        />
        <mesh
          name="TopWalnutSoffit"
          position={[0, upperBottomY - 0.008, 0]}
          geometry={geoms.topWalnutSoffit}
          material={mats.walnutHorizontal}
        />
        {/* 3 Vertical Interior Bay Dividers separating the 4 bays */}
        {[-bayWidth, 0, bayWidth].map((bx, idx) => (
          <mesh
            key={`bay-div-${idx}`}
            name={`InteriorBayDivider0${idx + 1}`}
            position={[bx, interiorCenterY, -(d / 2 - f - 0.04)]}
            geometry={geoms.bayVerticalDivider}
            material={mats.walnutVertical}
          />
        ))}
      </group>
    </group>
  )
}

function FramedGlassPanel({
  name,
  mats,
  geoms,
}: {
  name: string
  mats: CabinetMaterials
  geoms: CabinetGeometries
}) {
  return (
    <group name={name}>
      <mesh geometry={geoms.doorFrameMerged} material={mats.frame} />
      <mesh geometry={geoms.doorGasketMerged} material={mats.gasket} />
      <mesh geometry={geoms.doorPanelGlass} material={mats.glass} renderOrder={2} />
    </group>
  )
}

function GlassEnclosure({
  mats,
  geoms,
  leftHingeRef,
  rightHingeRef,
}: {
  mats: CabinetMaterials
  geoms: CabinetGeometries
  leftHingeRef: RefObject<THREE.Group | null>
  rightHingeRef: RefObject<THREE.Group | null>
}) {
  const { width: w, height: h, depth: d, plinthHeight, frameThickness: f, headerHeight, bayCount } =
    GLASS_CABINET_DIMS

  const innerW = w - f * 2
  const bayWidth = innerW / bayCount
  const postZ = d / 2 - f / 2
  const lowerTopY = plinthHeight + f
  const upperBottomY = h - headerHeight
  const glassCenterY = (lowerTopY + upperBottomY) / 2
  const hingeYOffset = (upperBottomY - lowerTopY) / 2 - 0.04

  return (
    <group name="GlassEnclosure">
      {/* Left Hinged Double-Panel Wing (Panel01 + Panel02) */}
      <group ref={leftHingeRef} name="LeftDoorHinge" position={[-innerW / 2, glassCenterY, postZ]}>
        <mesh position={[0, hingeYOffset, 0.006]} geometry={geoms.hingeBarrel} material={mats.bracket} />
        <mesh position={[0, -hingeYOffset, 0.006]} geometry={geoms.hingeBarrel} material={mats.bracket} />
        <group position={[bayWidth * 0.5, 0, 0]}>
          <FramedGlassPanel name="Panel01" mats={mats} geoms={geoms} />
        </group>
        <group position={[bayWidth * 1.5, 0, 0]}>
          <FramedGlassPanel name="Panel02" mats={mats} geoms={geoms} />
        </group>
        {/* Slim vertical pull handle near center meeting edge */}
        <mesh position={[bayWidth * 2 - 0.022, -0.35, 0.016]} geometry={geoms.doorPullHandle} material={mats.bracket} />
      </group>

      {/* Right Hinged Double-Panel Wing (Panel03 + Panel04) */}
      <group ref={rightHingeRef} name="RightDoorHinge" position={[innerW / 2, glassCenterY, postZ]}>
        <mesh position={[0, hingeYOffset, 0.006]} geometry={geoms.hingeBarrel} material={mats.bracket} />
        <mesh position={[0, -hingeYOffset, 0.006]} geometry={geoms.hingeBarrel} material={mats.bracket} />
        <group position={[-bayWidth * 1.5, 0, 0]}>
          <FramedGlassPanel name="Panel03" mats={mats} geoms={geoms} />
        </group>
        <group position={[-bayWidth * 0.5, 0, 0]}>
          <FramedGlassPanel name="Panel04" mats={mats} geoms={geoms} />
        </group>
        {/* Slim vertical pull handle near center meeting edge */}
        <mesh position={[-(bayWidth * 2 - 0.022), -0.35, 0.016]} geometry={geoms.doorPullHandle} material={mats.bracket} />
      </group>
    </group>
  )
}

function DisplayShelves({
  mats,
  geoms,
}: {
  mats: CabinetMaterials
  geoms: CabinetGeometries
}) {
  const { shelfYPositions, shelfThickness: st, shelfDepth } = GLASS_CABINET_DIMS

  return (
    <group name="DisplayShelves">
      {shelfYPositions.map((shelfY, idx) => (
        <group key={`shelf-${idx}`} name={`Shelf0${idx + 1}Group`}>
          <mesh
            name={`Shelf0${idx + 1}`}
            position={[0, shelfY, -0.02]}
            geometry={geoms.shelfWalnut}
            material={mats.walnutHorizontal}
            receiveShadow
          />
          {/* Subtle anodized front edge trim & concealed rear ledger cleat */}
          <mesh
            position={[0, shelfY, -0.02 + shelfDepth / 2 + 0.002]}
            geometry={geoms.shelfFrontEdgeLip}
            material={mats.bracket}
          />
          <mesh
            position={[0, shelfY - st / 2 - 0.006, -0.02 - shelfDepth / 2 + 0.006]}
            geometry={geoms.shelfRearCleat}
            material={mats.bracket}
          />
        </group>
      ))}
    </group>
  )
}

function SupportingComponents({
  mats,
  geoms,
}: {
  mats: CabinetMaterials
  geoms: CabinetGeometries
}) {
  const { width: w, height: h, depth: d, plinthHeight, headerHeight, frameThickness: f, shelfThickness: st, shelfYPositions } =
    GLASS_CABINET_DIMS

  const postX = w / 2 - f / 2
  const postZ = d / 2 - f / 2
  const lowerTopY = plinthHeight + f
  const upperBottomY = h - headerHeight
  const innerPostEdgeX = w / 2 - f
  const innerPostEdgeZ = d / 2 - f
  const bracketX = innerPostEdgeX - 0.024
  const bracketZ = innerPostEdgeZ - 0.024

  const gussetPositions = useMemo<Array<[number, number, number]>>(
    () => [
      [-postX, lowerTopY + 0.002, postZ],
      [postX, lowerTopY + 0.002, postZ],
      [-postX, lowerTopY + 0.002, -postZ],
      [postX, lowerTopY + 0.002, -postZ],
      [-postX, upperBottomY - 0.002, postZ],
      [postX, upperBottomY - 0.002, postZ],
      [-postX, upperBottomY - 0.002, -postZ],
      [postX, upperBottomY - 0.002, -postZ],
    ],
    [postX, postZ, lowerTopY, upperBottomY],
  )

  const bracketPositions = useMemo<Array<[number, number, number]>>(() => {
    const list: Array<[number, number, number]> = []
    for (const shelfY of shelfYPositions) {
      const bracketY = shelfY - st / 2 - 0.008
      list.push(
        [-bracketX, bracketY, bracketZ - 0.02],
        [bracketX, bracketY, bracketZ - 0.02],
        [-bracketX, bracketY, -bracketZ],
        [bracketX, bracketY, -bracketZ],
      )
    }
    return list
  }, [shelfYPositions, st, bracketX, bracketZ])

  const gussetRef = useRef<THREE.InstancedMesh>(null)
  const bracketRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    applyInstanceMatrices(gussetRef.current, gussetPositions)
    applyInstanceMatrices(bracketRef.current, bracketPositions)
  }, [gussetPositions, bracketPositions])

  return (
    <group name="SupportingComponents">
      <instancedMesh
        ref={gussetRef}
        name="CornerGussets"
        args={[geoms.cornerGusset, mats.bracket, gussetPositions.length]}
      />
      <instancedMesh
        ref={bracketRef}
        name="ShelfBrackets"
        args={[geoms.shelfBracket, mats.bracket, bracketPositions.length]}
      />
    </group>
  )
}

function CabinetLighting({
  mats,
  geoms,
  quality,
}: {
  mats: CabinetMaterials
  geoms: CabinetGeometries
  quality: GraphicsQualityMode
}) {
  const {
    width: w,
    height: h,
    depth: d,
    plinthHeight,
    deckThickness,
    frameThickness: f,
    headerHeight,
    bayCount,
    shelfThickness: st,
    shelfDepth,
    shelfYPositions,
  } = GLASS_CABINET_DIMS

  const innerW = w - f * 2
  const bayWidth = innerW / bayCount
  const innerPostEdgeX = w / 2 - f
  const innerPostEdgeZ = d / 2 - f
  const lowerTopY = plinthHeight + f
  const upperBottomY = h - headerHeight
  const glassCenterY = (lowerTopY + upperBottomY) / 2

  const topLedZ = innerPostEdgeZ - 0.036
  const vertLedZ = -(innerPostEdgeZ - 0.026)
  const shelfLedZ = -(shelfDepth / 2 - 0.004)
  const deckLedY = lowerTopY + deckThickness + 0.003

  // Vertical LED strips along the side walls and interior bay dividers
  const verticalLedXs = [
    -(innerPostEdgeX - 0.024),
    -bayWidth,
    0,
    bayWidth,
    innerPostEdgeX - 0.024,
  ]

  // Instanced Vertical & Under-Shelf LEDs (cuts 20 draw calls down to 4)
  const vertHousingPositions = useMemo<Array<[number, number, number]>>(
    () => verticalLedXs.map((lx) => [lx, glassCenterY, vertLedZ]),
    [verticalLedXs, glassCenterY, vertLedZ],
  )
  const vertDiffuserPositions = useMemo<Array<[number, number, number]>>(
    () => verticalLedXs.map((lx) => [lx, glassCenterY, vertLedZ + 0.004]),
    [verticalLedXs, glassCenterY, vertLedZ],
  )
  const shelfHousingPositions = useMemo<Array<[number, number, number]>>(
    () => shelfYPositions.map((sy) => [0, sy - st / 2 - 0.004, shelfLedZ]),
    [shelfYPositions, st, shelfLedZ],
  )
  const shelfDiffuserPositions = useMemo<Array<[number, number, number]>>(
    () => shelfYPositions.map((sy) => [0, sy - st / 2 - 0.0065, shelfLedZ + 0.002]),
    [shelfYPositions, st, shelfLedZ],
  )

  const vertHousingRef = useRef<THREE.InstancedMesh>(null)
  const vertDiffuserRef = useRef<THREE.InstancedMesh>(null)
  const shelfHousingRef = useRef<THREE.InstancedMesh>(null)
  const shelfDiffuserRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    applyInstanceMatrices(vertHousingRef.current, vertHousingPositions)
    applyInstanceMatrices(vertDiffuserRef.current, vertDiffuserPositions)
    applyInstanceMatrices(shelfHousingRef.current, shelfHousingPositions)
    applyInstanceMatrices(shelfDiffuserRef.current, shelfDiffuserPositions)
  }, [vertHousingPositions, vertDiffuserPositions, shelfHousingPositions, shelfDiffuserPositions])

  return (
    <group name="CabinetLighting">
      {/* 1. Concealed Upper Interior Amber LED Strips */}
      {[-topLedZ, topLedZ].map((lz, idx) => (
        <group key={`top-led-${idx}`} position={[0, upperBottomY - 0.018, lz]}>
          <mesh geometry={geoms.topLedHousing} material={mats.ledChannel} />
          <mesh position={[0, -0.003, 0]} geometry={geoms.topLedDiffuser} material={mats.ledDiffuserTop} />
        </group>
      ))}

      {/* 2. Instanced Vertical Warm Amber LED Strips across the 4 Bays */}
      <instancedMesh
        ref={vertHousingRef}
        args={[geoms.verticalLedHousing, mats.ledChannel, vertHousingPositions.length]}
      />
      <instancedMesh
        ref={vertDiffuserRef}
        args={[geoms.verticalLedDiffuser, mats.ledDiffuserAccent, vertDiffuserPositions.length]}
      />

      {/* 3. Instanced Concealed Horizontal Under-Shelf Amber LED Strips */}
      <instancedMesh
        ref={shelfHousingRef}
        args={[geoms.shelfLedHousing, mats.ledChannel, shelfHousingPositions.length]}
      />
      <instancedMesh
        ref={shelfDiffuserRef}
        args={[geoms.shelfLedDiffuser, mats.ledDiffuserAccent, shelfDiffuserPositions.length]}
      />

      {/* 4. Subtle Rear Deck-Edge Warm Amber Wash */}
      <group position={[0, deckLedY, vertLedZ + 0.01]}>
        <mesh geometry={geoms.shelfLedHousing} material={mats.ledChannel} />
        <mesh position={[0, 0.0025, 0.002]} geometry={geoms.shelfLedDiffuser} material={mats.ledDiffuserAccent} />
      </group>

      {/* 5. Controlled Warm Amber Interior Fill Lights (0 on LOW, 1 on MEDIUM, 2 on HIGH) */}
      {quality === 'medium' && (
        <pointLight
          position={[0, 2.5, 0.04]}
          color="#ffd093"
          intensity={1.15}
          distance={5.0}
          decay={1.8}
          castShadow={false}
        />
      )}
      {quality === 'high' && (
        <>
          <pointLight
            position={[0, 3.35, 0.04]}
            color="#ffd093"
            intensity={0.95}
            distance={3.8}
            decay={1.8}
            castShadow={false}
          />
          <pointLight
            position={[0, 1.45, 0.04]}
            color="#ffc478"
            intensity={0.85}
            distance={3.8}
            decay={1.8}
            castShadow={false}
          />
        </>
      )}
    </group>
  )
}

/**
 * GlassDisplayCabinet — Master-Reference-Matched Contemporary Museum Display Cabinet (Phase 09).
 * Local origin [0, 0, 0] sits at the center of the floor footprint.
 */
export function GlassDisplayCabinet({
  position = [0, 0, 0],
  rotationY = 0,
  name = 'GlassDisplayCabinet',
  isHovered = false,
  onHover,
  onDoorStateChange,
  children,
}: GlassDisplayCabinetProps) {
  const { quality } = useGraphicsQuality()
  const { draggedRef } = useSceneLifecycle()
  const { canProceed } = useTapProtect(500)
  const mats = useCabinetMaterials(quality)
  const geoms = useCabinetGeometries()

  const [isOpen, setIsOpen] = useState(false)
  const doorStateRef = useRef<DoorMotionState>('CLOSED')
  const leftHingeRef = useRef<THREE.Group>(null)
  const rightHingeRef = useRef<THREE.Group>(null)

  useDoorAnimation({
    isOpen,
    config: {
      mechanism: 'swing',
      openDirection: 'outward',
      openAngleRad: (90 * Math.PI) / 180,
      anticipationDurationSec: 0.08,
      openDurationSec: 1.05,
      closeDurationSec: 0.85,
    },
    leftHingeRef,
    rightHingeRef,
    onStateChange: (nextState) => {
      doorStateRef.current = nextState
      onDoorStateChange?.(nextState)
    },
  })

  useEffect(() => {
    const hw = mats.bracket as THREE.MeshStandardMaterial
    if (isHovered) {
      hw.emissive.set('#4a3c28')
      hw.emissiveIntensity = 0.35
      if (typeof document !== 'undefined') document.body.style.cursor = 'pointer'
    } else {
      hw.emissive.set('#000000')
      hw.emissiveIntensity = 0
      if (typeof document !== 'undefined' && document.body.style.cursor === 'pointer') {
        document.body.style.cursor = 'auto'
      }
    }
    return () => {
      if (typeof document !== 'undefined' && document.body.style.cursor === 'pointer') {
        document.body.style.cursor = 'auto'
      }
    }
  }, [isHovered, mats.bracket])

  const handleToggleDoor = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      if (draggedRef.current || !canProceed(`cabinet-${name}`)) return
      museumAudio.unlock()
      museumAudio.playUiClick()
      setIsOpen((prev) => !prev)
    },
    [canProceed, draggedRef, name],
  )

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      onHover?.(name)
    },
    [name, onHover],
  )

  const handlePointerOut = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      onHover?.(null)
    },
    [onHover],
  )

  const focusLocalOffset = useMemo<[number, number, number]>(() => {
    const isMobileViewport = typeof window !== 'undefined' && window.innerWidth <= 820
    const aspect =
      typeof window !== 'undefined' && window.innerHeight > 0
        ? window.innerWidth / window.innerHeight
        : 16 / 9
    const fov = isMobileViewport ? 66 : 56
    const dist = computeResponsiveCabinetDistance(
      GLASS_CABINET_DIMS.width,
      GLASS_CABINET_DIMS.height,
      fov,
      aspect,
      1.18,
    )
    return [0, -0.04, dist]
  }, [])

  return (
    <group
      name={name}
      position={position}
      rotation={[0, rotationY, 0]}
      userData={{
        focusLocalOffset,
        focusLookAtOffset: [0, -0.04, 0],
      }}
      onClick={handleToggleDoor}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      <MainStructure mats={mats} geoms={geoms} />
      <GlassEnclosure
        mats={mats}
        geoms={geoms}
        leftHingeRef={leftHingeRef}
        rightHingeRef={rightHingeRef}
      />
      <DisplayShelves mats={mats} geoms={geoms} />
      <SupportingComponents mats={mats} geoms={geoms} />
      <CabinetLighting mats={mats} geoms={geoms} quality={quality} />
      {children}
    </group>
  )
}
