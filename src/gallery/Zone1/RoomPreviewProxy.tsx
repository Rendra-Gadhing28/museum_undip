import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { GraphicsQualityMode } from '../graphics'
import type { Zone1PortalDoor } from './subRooms'

interface RoomPreviewProxyProps {
  portal: Zone1PortalDoor
  quality: GraphicsQualityMode
  visible: boolean
  clipPlane?: THREE.Plane | null
}

let sharedPlaceholderTex: THREE.CanvasTexture | null = null
function getPlaceholderProxyTexture(): THREE.CanvasTexture {
  if (sharedPlaceholderTex) return sharedPlaceholderTex
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128)
    grad.addColorStop(0, '#3a2f24')
    grad.addColorStop(0.48, '#261e17')
    grad.addColorStop(1, '#14110f')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)

    const radial = ctx.createRadialGradient(64, 48, 4, 64, 48, 56)
    radial.addColorStop(0, 'rgba(255, 224, 168, 0.36)')
    radial.addColorStop(1, 'rgba(255, 224, 168, 0)')
    ctx.fillStyle = radial
    ctx.fillRect(0, 0, 128, 128)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  sharedPlaceholderTex = tex
  return tex
}

/**
 * RoomPreviewProxy (O-4)
 * Proxy ringan di balik pintu kaca portal: 1 draw call, tanpa light, tanpa shadow, tanpa Text.
 * - Low/Mid: bidang datar dengan gradien hangat prosedural (placeholder hingga gambar proxy tersedia).
 * - High: shader interior-mapping sederhana dengan efek kedalaman parallax ruang.
 */
export function RoomPreviewProxy({
  portal,
  quality,
  visible,
  clipPlane = null,
}: RoomPreviewProxyProps) {
  const isHigh = quality === 'high'

  const material = useMemo(() => {
    const planes = clipPlane ? [clipPlane] : null
    if (isHigh) {
      return new THREE.ShaderMaterial({
        uniforms: {
          uWarmGlow: { value: new THREE.Color('#ffdfa8') },
          uWallTint: { value: new THREE.Color('#2c241d') },
          uFloorTint: { value: new THREE.Color('#171310') },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vViewPos;
          void main() {
            vUv = uv;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPos.xyz;
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uWarmGlow;
          uniform vec3 uWallTint;
          uniform vec3 uFloorTint;
          varying vec2 vUv;
          varying vec3 vViewPos;

          void main() {
            // Simple procedural interior depth parallax
            vec2 centered = vUv * 2.0 - 1.0;
            vec2 parallax = normalize(vViewPos).xy * 0.14;
            vec2 p = centered - parallax;

            float depthMask = smoothstep(1.15, 0.15, length(p));
            float floorMask = smoothstep(-0.15, -0.75, p.y);
            float ceilingLight = smoothstep(0.65, 0.15, length(p - vec2(0.0, 0.42)));

            vec3 col = mix(uWallTint * 0.55, uWallTint, depthMask);
            col = mix(col, uFloorTint, floorMask * 0.75);
            col += uWarmGlow * (0.28 * ceilingLight + 0.10 * depthMask);

            gl_FragColor = vec4(col, 0.96);
          }
        `,
        transparent: true,
        depthWrite: true,
        clipping: Boolean(planes),
        clippingPlanes: planes ?? [],
      })
    }

    const tex = getPlaceholderProxyTexture()
    return new THREE.MeshBasicMaterial({
      map: tex,
      color: '#f5e6cc',
      transparent: true,
      opacity: 0.94,
      depthWrite: true,
      clippingPlanes: planes,
    })
  }, [isHigh, clipPlane])

  useEffect(() => {
    return () => {
      material.dispose()
    }
  }, [material])

  if (!visible) return null

  return (
    <group
      name={`room-preview-proxy-${portal.id}`}
      position={portal.position}
      rotation={[0, portal.rotationY, 0]}
    >
      <mesh position={[0, 2.35, -0.42]} material={material}>
        <planeGeometry args={[3.6, 4.7]} />
      </mesh>
    </group>
  )
}
