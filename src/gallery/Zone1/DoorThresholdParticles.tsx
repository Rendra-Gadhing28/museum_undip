import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGraphicsQuality } from '../graphics'

let sharedSoftSpriteTex: THREE.CanvasTexture | null = null

function getSoftParticleTexture(): THREE.CanvasTexture {
  if (sharedSoftSpriteTex) return sharedSoftSpriteTex
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 32
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15)
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
    grad.addColorStop(0.45, 'rgba(255, 244, 222, 0.55)')
    grad.addColorStop(1, 'rgba(255, 244, 222, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 32, 32)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  sharedSoftSpriteTex = tex
  return tex
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

interface DoorThresholdParticlesProps {
  active: boolean
}

/**
 * Partikel debu ambang pintu berat & butiran cahaya hangat yang rapi saat pintu membuka.
 * Menggunakan sprite radial lembut (zero harsh squares) dan deterministic seed (pure render).
 */
export function DoorThresholdParticles({ active }: DoorThresholdParticlesProps) {
  const { isLowQuality, isMediumQuality } = useGraphicsQuality()
  const count = isLowQuality ? 0 : isMediumQuality ? 44 : 84
  const pointsRef = useRef<THREE.Points>(null)
  const matRef = useRef<THREE.PointsMaterial>(null)
  const elapsedRef = useRef(0)

  const spriteTex = useMemo(() => getSoftParticleTexture(), [])

  const { geometry, basePositions, velocities, isDust } = useMemo(() => {
    const safeCount = Math.max(1, count)
    const pos = new Float32Array(safeCount * 3)
    const base = new Float32Array(safeCount * 3)
    const vel = new Float32Array(safeCount * 3)
    const dustMask = new Uint8Array(safeCount)
    const colors = new Float32Array(safeCount * 3)

    const dustColor = new THREE.Color('#d8c7ad')
    const moteColor = new THREE.Color('#ffe2a8')

    for (let i = 0; i < safeCount; i++) {
      const i3 = i * 3
      const r1 = seededUnit(i + 1)
      const r2 = seededUnit(i + 101)
      const r3 = seededUnit(i + 201)
      const r4 = seededUnit(i + 301)

      const dust = i < safeCount * 0.52
      dustMask[i] = dust ? 1 : 0

      if (dust) {
        // Debu halus di ambang lantai & sekitar engsel kiri/kanan
        const side = i % 2 === 0 ? -1 : 1
        base[i3] = side * (0.25 + r1 * 1.25)
        base[i3 + 1] = 0.04 + r2 * 0.55
        base[i3 + 2] = -0.15 + (r3 - 0.5) * 0.6

        vel[i3] = (r4 - 0.5) * 0.22
        vel[i3 + 1] = 0.08 + r2 * 0.16
        vel[i3 + 2] = 0.12 + r3 * 0.22

        colors[i3] = dustColor.r
        colors[i3 + 1] = dustColor.g
        colors[i3 + 2] = dustColor.b
      } else {
        // Butiran cahaya keemasan rapi di celah bukaan portal
        base[i3] = (r1 - 0.5) * 2.5
        base[i3 + 1] = 0.55 + r2 * 2.55
        base[i3 + 2] = -0.45 + r3 * 0.75

        vel[i3] = (r4 - 0.5) * 0.09
        vel[i3 + 1] = 0.06 + r1 * 0.14
        vel[i3 + 2] = 0.08 + r3 * 0.18

        colors[i3] = moteColor.r
        colors[i3 + 1] = moteColor.g
        colors[i3 + 2] = moteColor.b
      }

      pos[i3] = base[i3]
      pos[i3 + 1] = base[i3 + 1]
      pos[i3 + 2] = base[i3 + 2]
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return { geometry: geo, basePositions: base, velocities: vel, isDust: dustMask }
  }, [count])

  useEffect(() => {
    return () => {
      geometry.dispose()
    }
  }, [geometry])

  useEffect(() => {
    if (!active) {
      elapsedRef.current = 0
      const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute
      const arr = posAttr.array as Float32Array
      arr.set(basePositions)
      posAttr.needsUpdate = true
      if (matRef.current) {
        matRef.current.opacity = 0
      }
    }
  }, [active, geometry, basePositions])

  useFrame((_, delta) => {
    if (!active || count === 0 || !pointsRef.current) return
    const dt = Math.min(delta, 0.05)
    elapsedRef.current += dt
    const t = elapsedRef.current

    if (matRef.current) {
      const fadeIn = Math.min(1, t / 0.35)
      matRef.current.opacity = 0.72 * fadeIn
    }

    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute
    const arr = posAttr.array as Float32Array

    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      const cycle = isDust[i] ? (t % 2.4) / 2.4 : (t % 3.2) / 3.2
      const life = isDust[i] ? cycle * 2.2 : cycle * 2.8

      arr[i3] = basePositions[i3] + velocities[i3] * life + Math.sin(t * 1.4 + i) * 0.04
      arr[i3 + 1] = basePositions[i3 + 1] + velocities[i3 + 1] * life
      arr[i3 + 2] = basePositions[i3 + 2] + velocities[i3 + 2] * life
    }

    posAttr.needsUpdate = true
  })

  if (count === 0 || !active) return null

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false} renderOrder={4}>
      <pointsMaterial
        ref={matRef}
        map={spriteTex}
        vertexColors
        size={0.085}
        transparent
        opacity={0}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}
