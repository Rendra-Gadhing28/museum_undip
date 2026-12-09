import { useMemo, useEffect, useRef } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { HALL, HALL_LENGTH } from './layout'

interface SSAOShaderProps {
  /** Aktifkan postprocessing SSAO / GTAO tingkat lanjut di desktop */
  enableScreenSpace?: boolean
  isMobile?: boolean
}

/**
 * SSAOShader — Penguat Bayangan Sudut & Pertemuan Objek Galeri (SSAO & Ground Contact Occlusion)
 *
 * Menggabungkan dua pendekatan arsitektural:
 * 1. GTAOPass (Ground Truth Ambient Occlusion) di layar: Memperdalam bayangan pada celah sempit,
 *    pahatan patung, lipatan jubah, dan pertemuan antar objek 3D secara real-time.
 * 2. Architectural Contact Occlusion Strips: Gradien oklusi fisik pada pertemuan lantai-dinding
 *    dan di bawah alas monumen/podium, menjamin sudut selalu grounded dan memiliki kedalaman kontras tinggi.
 */
function SSAOComposer({ isMobile }: { isMobile: boolean }) {
  const { gl, scene, camera, size } = useThree()
  const composerRef = useRef<EffectComposer | null>(null)

  useEffect(() => {
    if (isMobile) return

    try {
      const composer = new EffectComposer(gl)
      composer.setSize(size.width, size.height)

      const renderPass = new RenderPass(scene, camera)
      composer.addPass(renderPass)

      const gtaoPass = new GTAOPass(scene, camera, size.width, size.height)
      gtaoPass.blendIntensity = 0.85
      gtaoPass.pdRings = 2
      gtaoPass.pdSamples = 16
      composer.addPass(gtaoPass)

      const outputPass = new OutputPass()
      composer.addPass(outputPass)

      composerRef.current = composer
    } catch (e) {
      console.warn('SSAO / GTAOPass initialization skipped:', e)
      composerRef.current = null
    }

    return () => {
      composerRef.current?.dispose()
      composerRef.current = null
    }
  }, [isMobile, gl, scene, camera, size])

  useEffect(() => {
    composerRef.current?.setSize(size.width, size.height)
  }, [size])

  useFrame((_, delta) => {
    composerRef.current?.render(delta)
  }, 1)

  return null
}

export function SSAOShader({ enableScreenSpace = true, isMobile = false }: SSAOShaderProps) {

  // 2. Architectural Corner Contact Occlusion Shader Material
  const contactMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          // Gradien kuadratik gelap di pertemuan sudut (vUv.y = 0) dan memudar ke 0 (vUv.y = 1)
          float ao = pow(max(0.0001, 1.0 - vUv.y), 2.2) * 0.45;
          gl_FragColor = vec4(0.04, 0.06, 0.1, ao);
        }
      `,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  }, [])

  const halfW = HALL.halfWidth
  const zFront = HALL.zFront
  const zBack = HALL.zBack
  const len = HALL_LENGTH

  return (
    <group name="museum-ambient-contact-occlusion">
      {enableScreenSpace && !isMobile && <SSAOComposer isMobile={isMobile} />}
      {/* Pertemuan Lantai & Dinding Samping Kiri */}
      <mesh
        position={[-halfW + 0.35, 0.005, (zFront + zBack) / 2]}
        rotation={[-Math.PI / 2, 0, Math.PI / 2]}
        material={contactMaterial}
      >
        <planeGeometry args={[len, 0.7]} />
      </mesh>

      {/* Pertemuan Lantai & Dinding Samping Kanan */}
      <mesh
        position={[halfW - 0.35, 0.005, (zFront + zBack) / 2]}
        rotation={[-Math.PI / 2, 0, -Math.PI / 2]}
        material={contactMaterial}
      >
        <planeGeometry args={[len, 0.7]} />
      </mesh>

      {/* Pertemuan Lantai & Dinding Depan */}
      <mesh
        position={[0, 0.005, zFront - 0.35]}
        rotation={[-Math.PI / 2, 0, Math.PI]}
        material={contactMaterial}
      >
        <planeGeometry args={[halfW * 2, 0.7]} />
      </mesh>

      {/* Pertemuan Lantai & Dinding Belakang */}
      <mesh
        position={[0, 0.005, zBack + 0.35]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={contactMaterial}
      >
        <planeGeometry args={[halfW * 2, 0.7]} />
      </mesh>
    </group>
  )
}
