import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface GodRaysShaderProps {
  /** Intensitas berkas cahaya matahari */
  intensity?: number
  isMobile?: boolean
  active?: boolean
}

function createFloorSunPatchTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 124)
  grad.addColorStop(0.0, 'rgba(255, 242, 210, 0.05)')
  grad.addColorStop(0.5, 'rgba(255, 232, 184, 0.02)')
  grad.addColorStop(1.0, 'rgba(255, 224, 168, 0.0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * SunDustMotes — Partikel debu emas berkilau yang melayang di dalam berkas sinar matahari (1 Draw Call GPU).
 */
function SunDustMotes({ zPositions, active = true }: { zPositions: number[]; active?: boolean }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null)

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#ffe9b8') },
    }),
    [],
  )

  const geometry = useMemo(() => {
    const count = 220
    const positions = new Float32Array(count * 3)
    const phases = new Float32Array(count)
    const sizes = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      const zAnchor = zPositions[i % zPositions.length]
      const t = (i * 0.6180339887) % 1
      const jitterX = (Math.sin(i * 12.9898) * 0.5) * 3.2
      const jitterZ = (Math.cos(i * 78.233) * 0.5) * 2.8
      positions[i * 3] = 3.2 - t * 6.8 + jitterX
      positions[i * 3 + 1] = 20.5 - t * 18.0
      positions[i * 3 + 2] = zAnchor + jitterZ
      phases[i] = (i * 0.37) % (Math.PI * 2)
      sizes[i] = 10.0 + (i % 5) * 3.5
    }

    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
    geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    return geom
  }, [zPositions])

  useFrame((_, delta) => {
    if (!active) return
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value += delta
    }
  })

  return (
    <points geometry={geometry}>
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={/* glsl */ `
          uniform float uTime;
          attribute float aPhase;
          attribute float aSize;
          varying float vAlpha;

          void main() {
            vec3 pos = position;
            pos.y += sin(uTime * 0.45 + aPhase) * 0.35;
            pos.x += cos(uTime * 0.3 + aPhase * 1.3) * 0.28;
            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = clamp(aSize / max(1.0, -mvPosition.z), 1.5, 6.5);
            vAlpha = 0.14 + 0.2 * (sin(uTime * 1.4 + aPhase * 2.0) * 0.5 + 0.5);
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={/* glsl */ `
          uniform vec3 uColor;
          varying float vAlpha;

          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float soft = smoothstep(0.5, 0.05, d);
            gl_FragColor = vec4(uColor, soft * vAlpha);
          }
        `}
      />
    </points>
  )
}

/**
 * GodRaysShader — Berkas Cahaya Matahari Volumetrik Menembus Jendela Clerestory + Partikel Kilau & Patch Lantai
 */
export function GodRaysShader({
  intensity = 1.0,
  isMobile = false,
  active = true,
}: GodRaysShaderProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null)

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#ffefc8') },
      uIntensity: { value: intensity },
      uNoiseScale: { value: 0.12 },
    }),
    [intensity],
  )

  useFrame((_, delta) => {
    if (!active) return
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value += delta * 0.45
    }
  })

  // Selaras dengan skylight atrium (y = 21.2m) mengikuti sudut matahari 65° ESE
  const beamConfigs = useMemo(
    () => [
      { startPos: [2.8, 21.2, -12.0] as [number, number, number], rotY: 0.04, length: 22.0, widthTop: 2.2, widthBottom: 4.6 },
      { startPos: [2.8, 21.2, -4.0] as [number, number, number], rotY: 0.02, length: 22.0, widthTop: 2.4, widthBottom: 5.0 },
      { startPos: [2.8, 21.2, 8.0] as [number, number, number], rotY: -0.02, length: 22.0, widthTop: 2.4, widthBottom: 5.0 },
      { startPos: [2.8, 21.2, 20.0] as [number, number, number], rotY: -0.04, length: 22.0, widthTop: 2.2, widthBottom: 4.6 },
    ],
    [],
  )

  const beamGeometries = useMemo(() => {
    return beamConfigs.map((cfg) => {
      const geom = new THREE.CylinderGeometry(
        cfg.widthTop * 0.5,
        cfg.widthBottom * 0.5,
        cfg.length,
        isMobile ? 12 : 20,
        1,
        true,
      )
      geom.translate(0, -cfg.length / 2, 0)
      return geom
    })
  }, [beamConfigs, isMobile])

  const customShaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying vec3 vViewDir;

        void main() {
          vUv = uv;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uIntensity;
        uniform float uNoiseScale;

        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying vec3 vViewDir;

        void main() {
          float vGrad = pow(max(0.0001, 1.0 - vUv.y), 1.45);
          float rim = abs(dot(vViewDir, vNormal));
          float beamRim = smoothstep(0.0, 0.48, rim);

          float noise1 = sin(vWorldPos.y * 0.7 - uTime * 0.8 + vWorldPos.z * 0.5) * 0.5 + 0.5;
          float noise2 = cos(vWorldPos.y * 1.3 + uTime * 0.6 + vWorldPos.x * 0.6) * 0.5 + 0.5;
          float turbulence = mix(0.8, 1.22, (noise1 + noise2) * 0.5);

          float alpha = vGrad * beamRim * turbulence * uIntensity * 0.11;
          if (alpha < 0.004) discard;

          vec3 finalColor = uColor * (0.95 + vGrad * 0.2);
          gl_FragColor = vec4(finalColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  }, [uniforms])

  const floorPatchTex = useMemo(() => createFloorSunPatchTexture(), [])

  return (
    <group name="museum-god-rays-group">
      {beamConfigs.map((cfg, idx) => (
        <group key={`godray-beam-${idx}`}>
          <mesh
            position={cfg.startPos}
            rotation={[0.06, cfg.rotY, 0.36]}
            geometry={beamGeometries[idx]}
            material={customShaderMaterial}
          />
          <mesh position={[-1.4, 0.022, cfg.startPos[2]]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[7.2, 4.4]} />
            <meshBasicMaterial
              map={floorPatchTex}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      ))}

      {!isMobile && <SunDustMotes zPositions={[-12, -4, 8, 20]} active={active} />}
    </group>
  )
}
