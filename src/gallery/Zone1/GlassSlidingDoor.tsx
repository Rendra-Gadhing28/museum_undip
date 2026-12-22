import { useMemo, type RefObject } from 'react'
import * as THREE from 'three'
import { assetCache } from './cache'
import { ARCHWAY_DIMENSIONS } from './atrium/archwayLayout'
import {
  GLASS_DOOR_MATERIAL_CONFIG,
  getPhase3DecorativeGlassMaterials,
} from './glassDoorPattern'

export const GLASS_SLIDING_DOOR_SPEC = {
  openingWidth: ARCHWAY_DIMENSIONS.clearWidth, // 3.10m
  doorHeight: ARCHWAY_DIMENSIONS.springingY - 0.08, // 3.17m
  panelGap: 0.008, // 8mm center meeting seam
  frameProfileWidth: 0.036, // 36mm slim minimalist black aluminum stile/rail
  frameProfileDepth: 0.042, // 42mm frame depth
  glassThickness: 0.012, // 12mm tempered glass thickness
  floorClearance: 0.012, // 12mm clearance above floor guide rail
  upperRailWidth: ARCHWAY_DIMENSIONS.clearWidth * 1.9, // 5.89m
  upperRailHeight: 0.048,
  upperRailDepth: 0.105,
  lowerRailWidth: ARCHWAY_DIMENSIONS.clearWidth * 1.9,
  lowerRailHeight: 0.012,
  lowerRailDepth: 0.09,
  panelChannelOffsetZ: 0.014, // Left = -0.014m, Right = +0.014m (separate non-intersecting tracks)
} as const

export interface GlassSlidingDoorProps {
  position?: [number, number, number]
  leftPanelRef?: RefObject<THREE.Group | null>
  rightPanelRef?: RefObject<THREE.Group | null>
  leftHandleRef?: RefObject<THREE.Group | null>
  rightHandleRef?: RefObject<THREE.Group | null>
  showArchTransom?: boolean
}

/**
 * PHASE 05 — MATERIAL & PBR DEVELOPMENT
 * Modern Minimalist Architectural Double Glass Sliding Door
 */
export function GlassSlidingDoor({
  position = [0, 0, 0],
  leftPanelRef,
  rightPanelRef,
  leftHandleRef,
  rightHandleRef,
  showArchTransom = true,
}: GlassSlidingDoorProps) {
  const {
    openingWidth,
    doorHeight,
    panelGap,
    frameProfileWidth,
    frameProfileDepth,
    glassThickness,
    floorClearance,
    upperRailWidth,
    upperRailHeight,
    upperRailDepth,
    lowerRailWidth,
    lowerRailHeight,
    lowerRailDepth,
    panelChannelOffsetZ,
  } = GLASS_SLIDING_DOOR_SPEC

  const panelWidth = openingWidth / 2 - panelGap / 2
  const panelCenterY = floorClearance + doorHeight / 2
  const glassWidth = panelWidth - frameProfileWidth * 2
  const glassHeight = doorHeight - frameProfileWidth * 2

  const doorMats = useMemo(() => {
    const decorativeGlass = getPhase3DecorativeGlassMaterials()
    const matCfg = GLASS_DOOR_MATERIAL_CONFIG
    return {
      blackAluminum: assetCache.getPBRMaterial('door-metal-anodized-black-pbr', 'metal-anodized-black', {
        color: matCfg.metalColor,
        repeat: [1, 2],
        roughness: matCfg.metalRoughness,
        metalness: matCfg.metalness,
        normalScale: matCfg.metalNormalIntensity,
        metalnessMap: true,
        envMapIntensity: matCfg.metalEnvMapIntensity,
      }),
      oakVertical: assetCache.getPBRMaterial('door-wood-oak-vertical-pbr', 'wood-oak-natural', {
        color: matCfg.woodColor,
        repeat: [0.5, 2.2],
        roughness: matCfg.woodRoughness,
        metalness: 0.02,
        normalScale: matCfg.woodNormalIntensity,
        ao: true,
        aoMapIntensity: matCfg.woodAoIntensity,
        envMapIntensity: matCfg.woodEnvMapIntensity,
      }),
      oakHorizontal: assetCache.getPBRMaterial('door-wood-oak-horizontal-pbr', 'wood-oak-natural', {
        color: matCfg.woodColor,
        repeat: [2.4, 0.45],
        roughness: matCfg.woodRoughness,
        metalness: 0.02,
        normalScale: matCfg.woodNormalIntensity,
        ao: true,
        aoMapIntensity: matCfg.woodAoIntensity,
        envMapIntensity: matCfg.woodEnvMapIntensity,
      }),
      oakHandle: assetCache.getPBRMaterial('door-wood-oak-handle-pbr', 'wood-oak-natural', {
        color: matCfg.woodColor,
        repeat: [0.4, 0.4],
        roughness: matCfg.woodRoughness - 0.04,
        metalness: 0.02,
        normalScale: matCfg.woodNormalIntensity * 0.85,
        ao: true,
        aoMapIntensity: matCfg.woodAoIntensity,
        envMapIntensity: matCfg.woodEnvMapIntensity + 0.06,
      }),
      rubberGasket: assetCache.getMaterial('door-rubber-gasket-mat', () =>
        new THREE.MeshStandardMaterial({
          color: matCfg.rubberColor,
          roughness: matCfg.rubberRoughness,
          metalness: 0.02,
        }),
      ),
      architecturalCoveLight: assetCache.getMaterial('door-arch-cove-light-mat', () =>
        new THREE.MeshStandardMaterial({
          color: matCfg.coveLightColor,
          emissive: matCfg.coveLightEmissive,
          emissiveIntensity: matCfg.coveLightIntensity,
          roughness: 0.35,
          metalness: 0.0,
        }),
      ),
      leftGlass: decorativeGlass.leftGlass,
      rightGlass: decorativeGlass.rightGlass,
      archGlass: decorativeGlass.archFrostedGlass,
    }
  }, [])

  const sculpturalGripGeom = useMemo(() => {
    return assetCache.getGeometry('phase4-sculptural-semicircle-grip', () => {
      const shape = new THREE.Shape()
      const r = 0.088
      shape.moveTo(0, -r)
      shape.absarc(0, 0, r, -Math.PI / 2, Math.PI / 2, false)
      shape.lineTo(0, -r)
      return new THREE.ExtrudeGeometry(shape, {
        depth: 0.02,
        bevelEnabled: true,
        bevelThickness: 0.007,
        bevelSize: 0.007,
        bevelSegments: 3,
        curveSegments: 24,
      })
    })
  }, [])

  const panels = [
    {
      name: 'LeftSlidingPanel',
      frameName: 'LeftFrame',
      glassName: 'LeftGlass',
      handleName: 'HandleSystem-left',
      glassMat: doorMats.leftGlass,
      ref: leftPanelRef,
      handleRef: leftHandleRef,
      side: -1 as const,
      x: -(panelWidth / 2 + panelGap / 2),
      z: -panelChannelOffsetZ,
    },
    {
      name: 'RightSlidingPanel',
      frameName: 'RightFrame',
      glassName: 'RightGlass',
      handleName: 'HandleSystem-right',
      glassMat: doorMats.rightGlass,
      ref: rightPanelRef,
      handleRef: rightHandleRef,
      side: 1 as const,
      x: panelWidth / 2 + panelGap / 2,
      z: panelChannelOffsetZ,
    },
  ] as const

  const topRailY = floorClearance + doorHeight + upperRailHeight / 2
  const woodSideWidth = 0.24
  const woodSideDepth = 0.14
  const woodTotalHeight = floorClearance + doorHeight + upperRailHeight + 0.024
  const headerHeight = 0.16
  const headerY = woodTotalHeight + headerHeight / 2

  return (
    <group name="DoorAssembly" position={position}>
      {/* =================================================================
          1. MAIN PERIMETER FRAME COMPONENTS
          ================================================================= */}
      <group name="FrameComponents">
        {/* Left & Right Outer Perimeter Vertical Jambs */}
        {([-1, 1] as const).map((side) => (
          <mesh
            key={`outer-jamb-${side}`}
            name={side === -1 ? 'OuterLeftVerticalFrame' : 'OuterRightVerticalFrame'}
            position={[
              side * (openingWidth / 2 + frameProfileWidth / 2),
              (floorClearance + doorHeight) / 2,
              0,
            ]}
            material={doorMats.blackAluminum}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[frameProfileWidth, floorClearance + doorHeight, upperRailDepth]} />
          </mesh>
        ))}

        {/* Top Horizontal Perimeter Header */}
        <mesh
          name="OuterTopHorizontalFrame"
          position={[0, topRailY + upperRailHeight / 2 + 0.012, 0]}
          material={doorMats.blackAluminum}
          castShadow
        >
          <boxGeometry
            args={[openingWidth + frameProfileWidth * 2, 0.024, upperRailDepth + 0.008]}
          />
        </mesh>
      </group>

      {/* =================================================================
          1B. WOODEN ARCHITECTURAL SURROUNDING (Natural Light Oak)
          ================================================================= */}
      <group name="WoodenSurrounding">
        {/* Left & Right Wooden Side Panels (Vertical Grain) */}
        {([-1, 1] as const).map((side) => {
          const panelX = side * (openingWidth / 2 + frameProfileWidth + woodSideWidth / 2)
          const trimX = side * (openingWidth / 2 + frameProfileWidth + 0.01)
          return (
            <group key={`wood-side-${side}`}>
              <mesh
                name={side === -1 ? 'LeftWoodenSidePanel' : 'RightWoodenSidePanel'}
                position={[panelX, woodTotalHeight / 2, 0]}
                material={doorMats.oakVertical}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[woodSideWidth, woodTotalHeight, woodSideDepth]} />
              </mesh>
              {/* Vertical Wooden Edge Trim */}
              <mesh
                name={side === -1 ? 'LeftWoodenEdgeTrim' : 'RightWoodenEdgeTrim'}
                position={[trimX, woodTotalHeight / 2, woodSideDepth / 2 + 0.004]}
                material={doorMats.oakVertical}
              >
                <boxGeometry args={[0.02, woodTotalHeight, 0.012]} />
              </mesh>
            </group>
          )
        })}

        {/* Upper Wooden Header (Horizontal Grain) */}
        <mesh
          name="UpperWoodenHeader"
          position={[0, headerY, 0]}
          material={doorMats.oakHorizontal}
          castShadow
          receiveShadow
        >
          <boxGeometry
            args={[
              openingWidth + frameProfileWidth * 2 + woodSideWidth * 2,
              headerHeight,
              woodSideDepth + 0.01,
            ]}
          />
        </mesh>

        {/* Horizontal Wooden Edge Trim at Header-Frame Junction */}
        <mesh
          name="UpperWoodenEdgeTrim"
          position={[0, woodTotalHeight + 0.01, woodSideDepth / 2 + 0.006]}
          material={doorMats.oakHorizontal}
        >
          <boxGeometry args={[openingWidth + frameProfileWidth * 2 + 0.04, 0.02, 0.014]} />
        </mesh>

        {/* Recessed Warm-Neutral Architectural Cove Light Strip Under Header Soffit */}
        <mesh
          name="ArchitecturalHeaderCoveLight"
          position={[0, woodTotalHeight - 0.006, woodSideDepth / 2 - 0.012]}
          material={doorMats.architecturalCoveLight}
        >
          <boxGeometry args={[openingWidth - 0.08, 0.01, 0.016]} />
        </mesh>

        {/* Floor Threshold Oak Transition */}
        <mesh
          name="FloorWoodenTransition"
          position={[0, 0.006, 0]}
          material={doorMats.oakHorizontal}
          receiveShadow
        >
          <boxGeometry
            args={[openingWidth + frameProfileWidth * 2 + woodSideWidth * 2, 0.012, 0.22]}
          />
        </mesh>
      </group>

      {/* =================================================================
          2. SLIDING RAIL SYSTEM (UpperRail & LowerRail with Dual Channels)
          ================================================================= */}
      <group name="UpperRail" position={[0, topRailY, 0]}>
        {/* Main Upper Sliding Track Housing */}
        <mesh material={doorMats.blackAluminum} castShadow>
          <boxGeometry args={[upperRailWidth, upperRailHeight, upperRailDepth]} />
        </mesh>
        {/* Center Channel Divider Separating Left & Right Track Grooves (Rubber Insert) */}
        <mesh position={[0, -upperRailHeight / 2 - 0.004, 0]} material={doorMats.rubberGasket}>
          <boxGeometry args={[upperRailWidth, 0.008, 0.012]} />
        </mesh>
      </group>

      <group name="LowerRail" position={[0, lowerRailHeight / 2, 0]}>
        {/* Floor Guide Track Base */}
        <mesh material={doorMats.blackAluminum} receiveShadow>
          <boxGeometry args={[lowerRailWidth, lowerRailHeight, lowerRailDepth]} />
        </mesh>
        {/* Center Floor Guide Rib (Rubber Insert) */}
        <mesh position={[0, lowerRailHeight / 2 + 0.003, 0]} material={doorMats.rubberGasket}>
          <boxGeometry args={[lowerRailWidth, 0.006, 0.01]} />
        </mesh>
      </group>

      {/* =================================================================
          2B. UPPER ARCH TRANSOM GLASS (Seals Semicircular Archway Above Header)
          ================================================================= */}
      {showArchTransom && (
        <group name="UpperArchTransom" position={[0, topRailY + upperRailHeight / 2, 0]}>
          {/* Semicircular Glass Transom */}
          <mesh position={[0, 0, 0.006]} material={doorMats.archGlass}>
            <circleGeometry args={[openingWidth / 2, 32, 0, Math.PI]} />
          </mesh>
          <mesh
            position={[0, 0, -0.006]}
            rotation={[0, Math.PI, 0]}
            material={doorMats.archGlass}
          >
            <circleGeometry args={[openingWidth / 2, 32, 0, Math.PI]} />
          </mesh>
          {/* Slim Black Aluminum Arch Perimeter Trim */}
          <mesh material={doorMats.blackAluminum}>
            <torusGeometry
              args={[openingWidth / 2, frameProfileWidth / 2, 10, 32, Math.PI]}
            />
          </mesh>
        </group>
      )}

      {/* =================================================================
          3. DOUBLE SLIDING PANELS (LeftSlidingPanel & RightSlidingPanel)
          ================================================================= */}
      {panels.map((panel) => (
        <group key={panel.name} ref={panel.ref} name={`${panel.name}SlideTrack`} position={[0, 0, 0]}>
          <group name={panel.name} position={[panel.x, panelCenterY, panel.z]}>
          {/* Slim Black Anodized Aluminum Frame */}
          <group name={panel.frameName}>
            {/* Left Vertical Stile */}
            <mesh
              position={[-panelWidth / 2 + frameProfileWidth / 2, 0, 0]}
              material={doorMats.blackAluminum}
              castShadow
            >
              <boxGeometry args={[frameProfileWidth, doorHeight, frameProfileDepth]} />
            </mesh>
            {/* Right Vertical Stile (Central Meeting Stile on Left Panel) */}
            <mesh
              position={[panelWidth / 2 - frameProfileWidth / 2, 0, 0]}
              material={doorMats.blackAluminum}
              castShadow
            >
              <boxGeometry args={[frameProfileWidth, doorHeight, frameProfileDepth]} />
            </mesh>
            {/* Top Horizontal Rail */}
            <mesh
              position={[0, doorHeight / 2 - frameProfileWidth / 2, 0]}
              material={doorMats.blackAluminum}
              castShadow
            >
              <boxGeometry args={[glassWidth, frameProfileWidth, frameProfileDepth]} />
            </mesh>
            {/* Bottom Horizontal Rail */}
            <mesh
              position={[0, -doorHeight / 2 + frameProfileWidth / 2, 0]}
              material={doorMats.blackAluminum}
              castShadow
            >
              <boxGeometry args={[glassWidth, frameProfileWidth, frameProfileDepth]} />
            </mesh>
          </group>

          {/* Separate 3D Glass Panel (12mm Thickness, Frosted + Gradient Vertical Stripes) */}
          <mesh name={panel.glassName} material={panel.glassMat}>
            <boxGeometry args={[glassWidth, glassHeight, glassThickness]} />
          </mesh>

          {/* 04. Sculptural Semicircular Wooden Handle (Mounted on Meeting Stile Edge) */}
          <group
            ref={panel.handleRef}
            name={panel.handleName}
            position={[
              -panel.side * (panelWidth / 2 - frameProfileWidth - 0.02),
              -0.22,
              0,
            ]}
          >
            {([-1, 1] as const).map((face) => (
              <group key={`handle-face-${face}`} position={[0, 0, face * (frameProfileDepth / 2 + 0.004)]}>
                {/* Circular Back Plate */}
                <mesh
                  name="HandleCircularBackPlate"
                  rotation={[Math.PI / 2, 0, 0]}
                  material={doorMats.oakHandle}
                  castShadow
                >
                  <cylinderGeometry args={[0.095, 0.095, 0.012, 28]} />
                </mesh>

                {/* Sculptural Semicircular Grip (Solid Carved Half-Moon Profile) */}
                <mesh
                  name="HandleSemicircularGrip"
                  position={[0, 0, face > 0 ? 0.006 : -0.026]}
                  rotation={[0, 0, panel.side === -1 ? Math.PI : 0]}
                  geometry={sculpturalGripGeom}
                  material={doorMats.oakHandle}
                  castShadow
                />

                {/* Rubber/Dark Mounting Collar & Standoff Details */}
                <mesh
                  name="HandleMountingCollar"
                  position={[panel.side * 0.02, 0, -face * 0.006]}
                  rotation={[Math.PI / 2, 0, 0]}
                  material={doorMats.rubberGasket}
                >
                  <cylinderGeometry args={[0.016, 0.016, 0.014, 12]} />
                </mesh>
              </group>
            ))}
          </group>
          </group>
        </group>
      ))}
    </group>
  )
}
