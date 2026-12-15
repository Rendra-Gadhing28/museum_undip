import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { assetCache } from '../cache'
import { useGraphicsQuality } from '../../graphics'
import { getRoom01PBRMaterials } from './room01Materials'

const LEFT_BAY_ZS = [7.5, 2.5, -2.5, -7.5] as const
const RIGHT_INFO_ZS = [7.5, -7.5] as const
const CHANDELIER_ZS = [7.5, 0.0, -7.5] as const

interface Room01LightingProps {
  zFront: number
  zBack: number
  halfW: number
  isMobile?: boolean
  isPreviewMode?: boolean
}

function applyMatrices(mesh: THREE.InstancedMesh | null, list: THREE.Matrix4[]) {
  if (!mesh) return
  list.forEach((m, i) => mesh.setMatrixAt(i, m))
  mesh.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere()
}

/**
 * Phase 06 — Optimized & Brightened Museum Lighting for Room 01:
 * - InstancedMesh for chandeliers (3 stems, 3 rings, 18 globes) and track canisters (32 -> 4 draw calls)
 * - Raised ambient, hemisphere, key directional, chandelier, and wall-wash brightness
 * - Consolidated to 2 shadow casters on High (1 directional + 1 hero spot), 1 on Medium, 0 on Low
 * - Consistent, welcoming gallery visibility across High / Medium / Low presets
 */
export function Room01Lighting({
  zFront,
  zBack,
  halfW,
  isMobile = false,
  isPreviewMode = false,
}: Room01LightingProps) {
  const { isLowQuality, isMediumQuality } = useGraphicsQuality()
  const isLowTier = isLowQuality || isMobile
  const isHighTier = !isLowTier && !isMediumQuality

  const mats = useMemo(() => {
    const pbr = getRoom01PBRMaterials()
    return {
      brass: pbr.accentMutedBrass,
      bronze: pbr.ceilingSlot,
      bulbGlow: assetCache.getMaterial('r1-p6-bulb-glow', () =>
        new THREE.MeshStandardMaterial({
          color: '#fff8ec',
          emissive: '#ffe0b2',
          emissiveIntensity: 2.0,
          roughness: 0.25,
        }),
      ),
      coveGlow: assetCache.getMaterial('r1-p6-cove-glow', () =>
        new THREE.MeshStandardMaterial({
          color: '#fff6e4',
          emissive: '#ffe2b8',
          emissiveIntensity: 1.45,
          roughness: 0.4,
        }),
      ),
    }
  }, [])

  const geoms = useMemo(() => {
    return {
      chandStem: assetCache.getGeometry('r1-p4-chand-stem', () => new THREE.CylinderGeometry(0.03, 0.03, 0.85, 10)),
      chandRing: assetCache.getGeometry('r1-p4-chand-ring', () => new THREE.TorusGeometry(0.68, 0.035, 8, 28)),
      chandGlobe: assetCache.getGeometry('r1-p4-chand-globe', () => new THREE.SphereGeometry(0.09, 10, 8)),
      trackCan: assetCache.getGeometry('r1-p4-track-can', () => new THREE.CylinderGeometry(0.055, 0.065, 0.20, 12)),
      coveStripLong: assetCache.getGeometry('r1-p4-cove-long', () => new THREE.BoxGeometry(0.04, 0.04, 20.2)),
    }
  }, [])

  const instances = useMemo(() => {
    const dummy = new THREE.Object3D()
    const makeM = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
      dummy.position.set(x, y, z)
      dummy.rotation.set(rx, ry, rz)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      return dummy.matrix.clone()
    }

    const stems: THREE.Matrix4[] = []
    const rings: THREE.Matrix4[] = []
    const globes: THREE.Matrix4[] = []
    const cans: THREE.Matrix4[] = []

    for (const cz of CHANDELIER_ZS) {
      stems.push(makeM(0, 8.10 - 0.425, cz))
      rings.push(makeM(0, 8.10 - 0.85, cz, Math.PI / 2, 0, 0))
      for (let gi = 0; gi < 6; gi++) {
        const ang = (gi / 6) * Math.PI * 2
        globes.push(makeM(Math.cos(ang) * 0.68, 8.10 - 0.80, cz + Math.sin(ang) * 0.68))
      }
    }

    // Track canisters: 1 rear hero + 1 right Prasasti + 4 left bays + 2 right info
    cans.push(makeM(0, 7.52, zBack + 3.8, 0.85, 0, 0))
    cans.push(makeM(halfW - 3.6, 7.52, 0, 0, 0, -0.75))
    for (const bz of LEFT_BAY_ZS) {
      cans.push(makeM(-3.2, 7.52, bz, 0, 0, 0.72))
    }
    for (const rz of RIGHT_INFO_ZS) {
      cans.push(makeM(3.2, 7.52, rz, 0, 0, -0.72))
    }

    return { stems, rings, globes, cans }
  }, [halfW, zBack])

  const stemRef = useRef<THREE.InstancedMesh>(null)
  const ringRef = useRef<THREE.InstancedMesh>(null)
  const globeRef = useRef<THREE.InstancedMesh>(null)
  const canRef = useRef<THREE.InstancedMesh>(null)

  const keyDirRef = useRef<THREE.DirectionalLight>(null)
  const keyTargetRef = useRef<THREE.Object3D>(null)
  const rearSpotRef = useRef<THREE.SpotLight>(null)
  const rearTargetRef = useRef<THREE.Object3D>(null)
  const prasastiSpotRef = useRef<THREE.SpotLight>(null)
  const prasastiTargetRef = useRef<THREE.Object3D>(null)

  useEffect(() => {
    applyMatrices(stemRef.current, instances.stems)
    applyMatrices(ringRef.current, instances.rings)
    applyMatrices(globeRef.current, instances.globes)
    if (!isLowTier) {
      applyMatrices(canRef.current, instances.cans)
    }
  }, [instances, isLowTier])

  useEffect(() => {
    if (keyDirRef.current && keyTargetRef.current) {
      keyDirRef.current.target = keyTargetRef.current
      if (keyDirRef.current.shadow.map) {
        keyDirRef.current.shadow.map.dispose()
        keyDirRef.current.shadow.map = null
      }
      keyDirRef.current.shadow.needsUpdate = true
    }
    if (rearSpotRef.current && rearTargetRef.current) {
      rearSpotRef.current.target = rearTargetRef.current
    }
    if (prasastiSpotRef.current && prasastiTargetRef.current) {
      prasastiSpotRef.current.target = prasastiTargetRef.current
    }
  }, [isHighTier, isMediumQuality, isLowTier])

  const dirShadowSize: [number, number] = isHighTier ? [2048, 2048] : [1024, 1024]

  return (
    <group name="Room01Lighting">
      {/* Light Targets */}
      <object3D ref={keyTargetRef} position={[0, 0, 0]} />
      <object3D ref={rearTargetRef} position={[0, 2.95, zBack + 0.24]} />
      <object3D ref={prasastiTargetRef} position={[halfW - 0.46, 3.2, 0]} />

      {!isPreviewMode && (
        <>
          {/* ================================================================
              LAYER 1: NEUTRAL-WARM AMBIENT & HEMISPHERE FILL (3800K–4200K)
              ================================================================ */}
          <ambientLight
            color="#faf6ee"
            intensity={isLowTier ? 3.10 : isMediumQuality ? 2.80 : 2.65}
          />
          <hemisphereLight
            args={['#fffdf8', '#6e7480', isLowTier ? 1.55 : isMediumQuality ? 1.50 : 1.45]}
          />

          {/* ================================================================
              LAYER 2: ARCHITECTURAL KEY & COUNTER-FILL (3500K)
              ================================================================ */}
          <directionalLight
            key={`r1-key-${dirShadowSize[0]}-${isLowTier}-${isPreviewMode}`}
            ref={keyDirRef}
            position={[6, 12, 8]}
            color="#fff8ec"
            intensity={isLowTier ? 1.50 : isMediumQuality ? 1.60 : 1.65}
            castShadow={!isLowTier && !isPreviewMode}
            shadow-mapSize={dirShadowSize}
            shadow-camera-near={1}
            shadow-camera-far={34}
            shadow-camera-left={-14}
            shadow-camera-right={14}
            shadow-camera-top={16}
            shadow-camera-bottom={-16}
            shadow-bias={-0.00025}
            shadow-normalBias={0.02}
          />
          <directionalLight position={[-6, 10, -8]} color="#f2f6fc" intensity={0.95} />
        </>
      )}

      {/* ================================================================
          LAYER 3: INSTANCED CHANDELIERS, COVES & WALL-WASH PRACTICALS
          ================================================================ */}
      <instancedMesh ref={stemRef} args={[geoms.chandStem, mats.brass, instances.stems.length]} />
      <instancedMesh ref={ringRef} args={[geoms.chandRing, mats.brass, instances.rings.length]} />
      <instancedMesh ref={globeRef} args={[geoms.chandGlobe, mats.bulbGlow, instances.globes.length]} />

      {!isLowTier && (
        <>
          <instancedMesh ref={canRef} args={[geoms.trackCan, mats.bronze, instances.cans.length]} />

          {/* 3 Warm Chandelier Practical Point Lights */}
          {CHANDELIER_ZS.map((cz) => (
            <pointLight
              key={`r1-chand-pt-${cz}`}
              position={[0, 7.05, cz]}
              color="#ffe8cc"
              intensity={isHighTier ? 7.5 : 6.8}
              distance={26}
              decay={1.4}
            />
          ))}

          {/* Concealed Ceiling Cove Glow Strips */}
          {[-6.12, 6.12].map((cx) => (
            <mesh
              key={`r1-cove-strip-${cx}`}
              position={[cx, 7.64, 0]}
              geometry={geoms.coveStripLong}
              material={mats.coveGlow}
            />
          ))}

          {/* Balanced Side Gallery Wall-Wash Fill Lights */}
          {[-6.2, 6.2].map((wx) => (
            <pointLight
              key={`r1-wallwash-${wx}`}
              position={[wx, 5.8, 0]}
              color="#fff0da"
              intensity={isHighTier ? 5.5 : 4.8}
              distance={22}
              decay={1.4}
            />
          ))}

          {/* Entrance Pediment & Plaque Accent Light */}
          <pointLight
            position={[0, 6.6, zFront - 2.6]}
            color="#ffecd0"
            intensity={isHighTier ? 4.8 : 4.2}
            distance={14}
            decay={1.4}
          />

          {/* ==============================================================
              LAYER 4: FOCUSED HERO EXHIBITION SPOTLIGHTS (3100K–3300K)
              ============================================================== */}
          <spotLight
            ref={rearSpotRef}
            position={[0, 7.52, zBack + 3.8]}
            color="#ffeed6"
            intensity={isHighTier ? 26 : 22}
            angle={0.54}
            penumbra={0.72}
            distance={20}
            decay={1.3}
            castShadow={isHighTier && !isPreviewMode}
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0002}
          />

          <spotLight
            ref={prasastiSpotRef}
            position={[halfW - 3.6, 7.52, 0]}
            color="#ffecd2"
            intensity={isHighTier ? 28 : 24}
            angle={0.74}
            penumbra={0.74}
            distance={18}
            decay={1.3}
          />
        </>
      )}
    </group>
  )
}
