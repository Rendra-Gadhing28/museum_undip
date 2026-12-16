import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useGraphicsQuality } from '../graphics'
import { LIGHT_WELL_TOP_Y, OCULUS_RADIUS, OCULUS_Y } from './room04Dimensions'
import { ROOM04_PALETTE } from './room04Materials'

interface Room04AtmosphereProps {
  active?: boolean
  isMobile?: boolean
}

const noopRaycast: THREE.Object3D['raycast'] = () => {}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function createShaftGradientTexture(): THREE.CanvasTexture {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const col = new THREE.Color(ROOM04_PALETTE.moonlight)
  const r = Math.round(col.r * 255)
  const g = Math.round(col.g * 255)
  const b = Math.round(col.b * 255)

  // y=0 adalah v=1 (puncak kerucut di oculus), y=size adalah v=0 (lantai)
  const grad = ctx.createLinearGradient(0, 0, 0, size)
  grad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, 0.95)`)
  grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.42)`)
  grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0.0)`)

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createFloorPoolTexture(): THREE.CanvasTexture {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const col = new THREE.Color(ROOM04_PALETTE.moonlight)
  const r = Math.round(col.r * 255)
  const g = Math.round(col.g * 255)
  const b = Math.round(col.b * 255)

  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2)
  grad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, 0.36)`)
  grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.16)`)
  grad.addColorStop(0.85, `rgba(${r}, ${g}, ${b}, 0.04)`)
  grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0.0)`)

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createLightWellGradientTexture(): THREE.CanvasTexture {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  // y=0 adalah v=1 (puncak di y=12.8 terang), y=size adalah v=0 (oculus y=11.6 gelap)
  const grad = ctx.createLinearGradient(0, 0, 0, size)
  grad.addColorStop(0.0, ROOM04_PALETTE.oculusSky)
  grad.addColorStop(0.55, '#46618A')
  grad.addColorStop(1.0, ROOM04_PALETTE.ceilingDark)

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createOculusHaloTexture(): THREE.CanvasTexture {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const col = new THREE.Color(ROOM04_PALETTE.moonlight)
  const r = Math.round(col.r * 255)
  const g = Math.round(col.g * 255)
  const b = Math.round(col.b * 255)

  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.28, size / 2, size / 2, size / 2)
  grad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, 0.0)`)
  grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.55)`)
  grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0.0)`)

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createDustDotTexture(): THREE.CanvasTexture {
  const size = 32
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)')
  grad.addColorStop(0.45, 'rgba(210, 228, 255, 0.55)')
  grad.addColorStop(1.0, 'rgba(210, 228, 255, 0.0)')

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function Room04Atmosphere({ active = true, isMobile = false }: Room04AtmosphereProps) {
  const { isLowQuality } = useGraphicsQuality()
  const particleCount = isMobile || isLowQuality ? 50 : 150
  const pointsRef = useRef<THREE.Points>(null)

  const res = useMemo(() => {
    const shaftTex = createShaftGradientTexture()
    const poolTex = createFloorPoolTexture()
    const wellTex = createLightWellGradientTexture()
    const haloTex = createOculusHaloTexture()
    const dustTex = createDustDotTexture()

    const outerShaftMat = new THREE.MeshBasicMaterial({
      map: shaftTex,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })

    const innerShaftMat = new THREE.MeshBasicMaterial({
      map: shaftTex,
      transparent: true,
      opacity: 0.07,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })

    const floorPoolMat = new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    })

    const oculusSkyMat = new THREE.MeshBasicMaterial({
      color: ROOM04_PALETTE.oculusSky,
      toneMapped: false,
      fog: false,
    })

    const wellWallMat = new THREE.MeshBasicMaterial({
      map: wellTex,
      fog: false,
    })

    const oculusHaloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })

    const dustMat = new THREE.PointsMaterial({
      map: dustTex,
      color: ROOM04_PALETTE.moonlight,
      size: 0.09,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })

    const outerShaftGeo = new THREE.CylinderGeometry(OCULUS_RADIUS, 3.2, OCULUS_Y, 40, 1, true)
    const innerShaftGeo = new THREE.CylinderGeometry(1.45, 2.35, OCULUS_Y, 36, 1, true)

    const floorPoolGeo = new THREE.CircleGeometry(3.2, 48)
    floorPoolGeo.rotateX(-Math.PI / 2)

    const oculusSkyGeo = new THREE.CircleGeometry(OCULUS_RADIUS - 0.01, 40)
    oculusSkyGeo.rotateX(Math.PI / 2)

    const wellWallGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(OCULUS_RADIUS - 0.01, LIGHT_WELL_TOP_Y),
        new THREE.Vector2(OCULUS_RADIUS - 0.01, OCULUS_Y),
      ],
      40,
    )

    const oculusHaloGeo = new THREE.PlaneGeometry(5.6, 5.6)
    oculusHaloGeo.rotateX(Math.PI / 2)

    const dustGeo = new THREE.BufferGeometry()
    const positions = new Float32Array(particleCount * 3)
    const phases = new Float32Array(particleCount)
    for (let i = 0; i < particleCount; i++) {
      const r = Math.sqrt(seededUnit(i * 3 + 1)) * 2.45
      const theta = seededUnit(i * 3 + 2) * Math.PI * 2
      const y = 0.5 + seededUnit(i * 3 + 3) * 10.5
      positions[i * 3] = Math.cos(theta) * r
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = Math.sin(theta) * r
      phases[i] = seededUnit(i * 3 + 4) * Math.PI * 2
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    return {
      textures: [shaftTex, poolTex, wellTex, haloTex, dustTex],
      materials: [
        outerShaftMat,
        innerShaftMat,
        floorPoolMat,
        oculusSkyMat,
        wellWallMat,
        oculusHaloMat,
        dustMat,
      ],
      geometries: [
        outerShaftGeo,
        innerShaftGeo,
        floorPoolGeo,
        oculusSkyGeo,
        wellWallGeo,
        oculusHaloGeo,
        dustGeo,
      ],
      outerShaftMat,
      innerShaftMat,
      floorPoolMat,
      oculusSkyMat,
      wellWallMat,
      oculusHaloMat,
      dustMat,
      outerShaftGeo,
      innerShaftGeo,
      floorPoolGeo,
      oculusSkyGeo,
      wellWallGeo,
      oculusHaloGeo,
      dustGeo,
      phases,
    }
  }, [particleCount])

  useEffect(() => {
    return () => {
      res.textures.forEach((t) => t.dispose())
      res.materials.forEach((m) => m.dispose())
      res.geometries.forEach((g) => g.dispose())
    }
  }, [res])

  useFrame(({ clock }, delta) => {
    const pts = pointsRef.current
    if (!active || !pts) return
    const posAttr = pts.geometry.attributes.position as THREE.BufferAttribute
    const arr = posAttr.array as Float32Array
    const t = clock.elapsedTime
    const dt = Math.min(delta, 0.05)

    for (let i = 0; i < particleCount; i++) {
      const idx = i * 3
      const phase = res.phases[i]
      arr[idx + 1] += dt * (0.14 + (i % 3) * 0.04)
      arr[idx] += Math.sin(t * 0.45 + phase) * dt * 0.05
      arr[idx + 2] += Math.cos(t * 0.4 + phase) * dt * 0.05
      if (arr[idx + 1] > 11.0) {
        arr[idx + 1] = 0.5
      }
    }
    posAttr.needsUpdate = true
  })

  if (!active) return null

  return (
    <group name="r4-atmosphere">
      {/* Shaft cahaya bulan (2 kerucut bersarang) */}
      <mesh
        name="r4-moonlight-shaft-outer"
        position={[0, OCULUS_Y / 2, 0]}
        geometry={res.outerShaftGeo}
        material={res.outerShaftMat}
        raycast={noopRaycast}
      />
      <mesh
        name="r4-moonlight-shaft-inner"
        position={[0, OCULUS_Y / 2, 0]}
        geometry={res.innerShaftGeo}
        material={res.innerShaftMat}
        raycast={noopRaycast}
      />

      {/* Pool cahaya bulan di lantai */}
      <mesh
        name="r4-moonlight-floor-pool"
        position={[0, 0.006, 0]}
        geometry={res.floorPoolGeo}
        material={res.floorPoolMat}
        raycast={noopRaycast}
      />

      {/* Langit bulan pada cap disc & gradasi dinding light well */}
      <mesh
        name="r4-oculus-sky-cap"
        position={[0, LIGHT_WELL_TOP_Y - 0.005, 0]}
        geometry={res.oculusSkyGeo}
        material={res.oculusSkyMat}
        raycast={noopRaycast}
      />
      <mesh
        name="r4-light-well-gradient"
        geometry={res.wellWallGeo}
        material={res.wellWallMat}
        raycast={noopRaycast}
      />
      <mesh
        name="r4-oculus-halo"
        position={[0, OCULUS_Y - 0.02, 0]}
        geometry={res.oculusHaloGeo}
        material={res.oculusHaloMat}
        raycast={noopRaycast}
      />

      {/* Partikel debu di dalam shaft */}
      <points
        ref={pointsRef}
        name="r4-moonlight-dust"
        geometry={res.dustGeo}
        material={res.dustMat}
        raycast={noopRaycast}
      />
    </group>
  )
}
