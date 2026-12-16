import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useGraphicsQuality } from '../graphics'
import { ROOM_HALF_WIDTH } from './room04Dimensions'
import { ROOM04_PALETTE } from './room04Materials'

interface Room04LightingProps {
  active?: boolean
  isMobile?: boolean
}

const noopRaycast: THREE.Object3D['raycast'] = () => {}

const FRAME_Z_POSITIONS = [-8.0, 0.0, 8.0] as const
const OUTER_MAQUETTE_Z = [-7.4, 7.4] as const

interface SpotSpec {
  key: string
  pos: [number, number, number]
  target: [number, number, number]
  color: string
  intensity: number
  distance: number
  angle: number
  penumbra: number
  decay: number
}

function SpotLightWithTarget({ spec }: { spec: SpotSpec }) {
  const lightRef = useRef<THREE.SpotLight>(null)
  const targetRef = useRef<THREE.Object3D>(null)

  useLayoutEffect(() => {
    if (lightRef.current && targetRef.current) {
      lightRef.current.target = targetRef.current
      targetRef.current.updateMatrixWorld()
    }
  }, [spec.target])

  return (
    <group name={`r4-light-${spec.key}`}>
      <object3D ref={targetRef} position={spec.target} />
      <spotLight
        ref={lightRef}
        position={spec.pos}
        color={spec.color}
        intensity={spec.intensity}
        distance={spec.distance}
        angle={spec.angle}
        penumbra={spec.penumbra}
        decay={spec.decay}
        castShadow={false}
      />
    </group>
  )
}

function createRadialWashTexture(hex: string, centerAlpha: number): THREE.CanvasTexture {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const col = new THREE.Color(hex)
  const r = Math.round(col.r * 255)
  const g = Math.round(col.g * 255)
  const b = Math.round(col.b * 255)

  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2)
  grad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, ${centerAlpha})`)
  grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${centerAlpha * 0.45})`)
  grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`)

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function MobileFallbackWashes() {
  const resources = useMemo(() => {
    const washTex = createRadialWashTexture(ROOM04_PALETTE.warmSpot, 0.48)
    const poolTex = createRadialWashTexture(ROOM04_PALETTE.warmSpot, 0.36)

    const washMat = new THREE.MeshBasicMaterial({
      map: washTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })

    const poolMat = new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    })

    const washGeo = new THREE.PlaneGeometry(3.2, 2.5)
    const poolGeo = new THREE.CircleGeometry(1.9, 32)
    poolGeo.rotateX(-Math.PI / 2)

    return { washTex, poolTex, washMat, poolMat, washGeo, poolGeo }
  }, [])

  useEffect(() => {
    return () => {
      resources.washTex.dispose()
      resources.poolTex.dispose()
      resources.washMat.dispose()
      resources.poolMat.dispose()
      resources.washGeo.dispose()
      resources.poolGeo.dispose()
    }
  }, [resources])

  return (
    <group name="r4-mobile-light-washes">
      {[-1, 1].map((side) =>
        FRAME_Z_POSITIONS.map((z) => (
          <mesh
            key={`r4-wall-wash-${side}-${z}`}
            name={`r4-wall-wash-${side}-${z}`}
            position={[side * (ROOM_HALF_WIDTH - 0.04), 2.55, z]}
            rotation={[0, side === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}
            geometry={resources.washGeo}
            material={resources.washMat}
            raycast={noopRaycast}
          />
        )),
      )}
      {OUTER_MAQUETTE_Z.map((z) => (
        <mesh
          key={`r4-maquette-pool-${z}`}
          name={`r4-maquette-pool-${z}`}
          position={[0, 0.006, z]}
          geometry={resources.poolGeo}
          material={resources.poolMat}
          raycast={noopRaycast}
        />
      ))}
    </group>
  )
}

export function Room04Lighting({ active = true, isMobile = false }: Room04LightingProps) {
  const { isLowQuality } = useGraphicsQuality()
  const isReducedTier = isMobile || isLowQuality

  const moonlightSpec = useMemo<SpotSpec>(
    () => ({
      key: 'moonlight',
      pos: [0, 12.6, 0],
      target: [0, 0, 0],
      color: ROOM04_PALETTE.moonlight,
      intensity: 180,
      distance: 18,
      angle: 0.25,
      penumbra: 0.65,
      decay: 1.5,
    }),
    [],
  )

  const desktopSpotSpecs = useMemo<SpotSpec[]>(() => {
    const specs: SpotSpec[] = []

    // 6 Spotlight hangat untuk bingkai SalonItem
    for (const side of [-1, 1]) {
      for (const z of FRAME_Z_POSITIONS) {
        specs.push({
          key: `frame-${side > 0 ? 'R' : 'L'}-${z}`,
          pos: [side * 7.0, 5.8, z],
          target: [side * 11.36, 2.55, z],
          color: ROOM04_PALETTE.warmSpot,
          intensity: 34,
          distance: 10,
          angle: 0.26,
          penumbra: 0.55,
          decay: 1.6,
        })
      }
    }

    // 2 Spotlight hangat sempit untuk maket luar (z = ±7.4)
    for (const z of OUTER_MAQUETTE_Z) {
      specs.push({
        key: `maquette-${z}`,
        pos: [0, 9.0, z],
        target: [0, 0.9, z],
        color: ROOM04_PALETTE.warmSpot,
        intensity: 55,
        distance: 13,
        angle: 0.15,
        penumbra: 0.5,
        decay: 1.6,
      })
    }

    return specs
  }, [])

  if (!active) return null

  return (
    <group name="r4-lighting-rig">
      <ambientLight color={ROOM04_PALETTE.ambientBlue} intensity={0.35} />
      <hemisphereLight args={[ROOM04_PALETTE.moonlight, ROOM04_PALETTE.floorBlack, 0.28]} />

      <SpotLightWithTarget spec={moonlightSpec} />

      {!isReducedTier ? (
        desktopSpotSpecs.map((spec) => <SpotLightWithTarget key={spec.key} spec={spec} />)
      ) : (
        <MobileFallbackWashes />
      )}
    </group>
  )
}
