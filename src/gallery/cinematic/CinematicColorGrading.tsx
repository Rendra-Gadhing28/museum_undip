/**
 * CinematicColorGrading — Linear-Space Warm Soft Documentary Grade
 *
 * Uses a single HalfFloatType EffectComposer:
 *   RenderPass -> ShaderPass(WarmSoftGradeShader) -> OutputPass
 *
 * OutputPass performs the sole ACESFilmicToneMapping + SRGBColorSpace conversion,
 * preventing double tone mapping and color-space inconsistencies.
 * Activates strictly during Room 1-5 cinematic playback on High/Medium desktop.
 */

import { useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import type { Zone1RoomId } from '../Zone1/subRooms'
import { useGraphicsQuality } from '../graphics'
import { gpuResourceRegistry, useSceneLifecycle } from '../runtime'
import { CINEMATIC_GRADE_PROFILES, DEFAULT_WARM_SOFT_GRADE } from './colorGrading'
import type { RoomCinematicShot } from './roomShots'

const WarmSoftGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTemperature: { value: DEFAULT_WARM_SOFT_GRADE.temperature },
    uShadowLift: { value: DEFAULT_WARM_SOFT_GRADE.shadowLift },
    uHighlightSoftness: { value: DEFAULT_WARM_SOFT_GRADE.highlightSoftness },
    uGlobalSat: { value: DEFAULT_WARM_SOFT_GRADE.globalSaturation },
    uYellowSat: { value: DEFAULT_WARM_SOFT_GRADE.yellowSaturation },
    uOrangeSat: { value: DEFAULT_WARM_SOFT_GRADE.orangeSaturation },
    uBlueSat: { value: DEFAULT_WARM_SOFT_GRADE.blueSaturation },
    uVignette: { value: 0.04 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTemperature;
    uniform float uShadowLift;
    uniform float uHighlightSoftness;
    uniform float uGlobalSat;
    uniform float uYellowSat;
    uniform float uOrangeSat;
    uniform float uBlueSat;
    uniform float uVignette;
    varying vec2 vUv;

    vec3 rgb2hsl(vec3 c) {
      float maxC = max(max(c.r, c.g), c.b);
      float minC = min(min(c.r, c.g), c.b);
      float l = (maxC + minC) * 0.5;
      float s = 0.0;
      float h = 0.0;
      if (maxC != minC) {
        float d = maxC - minC;
        s = l > 0.5 ? d / (2.0 - maxC - minC) : d / (maxC + minC);
        if (maxC == c.r) h = (c.g - c.b) / d + (c.g < c.b ? 6.0 : 0.0);
        else if (maxC == c.g) h = (c.b - c.r) / d + 2.0;
        else h = (c.r - c.g) / d + 4.0;
        h /= 6.0;
      }
      return vec3(h, s, l);
    }

    float hue2rgb(float p, float q, float t) {
      if (t < 0.0) t += 1.0;
      if (t > 1.0) t -= 1.0;
      if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
      if (t < 0.5) return q;
      if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
      return p;
    }

    vec3 hsl2rgb(vec3 hsl) {
      if (hsl.y <= 0.0001) return vec3(hsl.z);
      float q = hsl.z < 0.5 ? hsl.z * (1.0 + hsl.y) : hsl.z + hsl.y - hsl.z * hsl.y;
      float p = 2.0 * hsl.z - q;
      return vec3(
        hue2rgb(p, q, hsl.x + 1.0 / 3.0),
        hue2rgb(p, q, hsl.x),
        hue2rgb(p, q, hsl.x - 1.0 / 3.0)
      );
    }

    float hueWeight(float h, float centerDeg, float widthDeg) {
      float hDeg = h * 360.0;
      float diff = abs(mod(hDeg - centerDeg + 180.0, 360.0) - 180.0);
      return 1.0 - smoothstep(0.0, widthDeg, diff);
    }

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = max(vec3(0.0), texel.rgb);

      // 1. Subtle warm temperature in linear space (preserves neutral whites)
      col *= vec3(1.0 + uTemperature * 0.5, 1.0 + uTemperature * 0.1, 1.0 - uTemperature * 0.65);

      // 2. Moderately lifted shadows (readable dark wood/slate without milky blacks)
      col += uShadowLift * exp(-col * 8.0);

      // 3. Soft highlight roll-off (protects marble, ivory, and glass vitrines)
      vec3 softHi = 0.72 + (col - 0.72) / (1.0 + max(vec3(0.0), col - 0.72) * (uHighlightSoftness * 4.5));
      col = mix(col, softHi, step(vec3(0.72), col));

      // 4. Targeted HSL saturation control (applied in bounded [0..1] display gamut, then restored)
      float peak = max(1.0, max(col.r, max(col.g, col.b)));
      vec3 normCol = clamp(col / peak, 0.0, 1.0);
      vec3 hsl = rgb2hsl(normCol);

      float wYellow = hueWeight(hsl.x, 55.0, 20.0);
      float wOrange = hueWeight(hsl.x, 28.0, 18.0);
      float wBlue = hueWeight(hsl.x, 218.0, 32.0);

      float satMul = uGlobalSat;
      satMul *= mix(1.0, uYellowSat, wYellow);
      satMul *= mix(1.0, uOrangeSat, wOrange);
      satMul *= mix(1.0, uBlueSat, wBlue);

      hsl.y = clamp(hsl.y * satMul, 0.0, 1.0);
      col = hsl2rgb(hsl) * peak;

      // 5. Optional, restrained vignette (0.0 in bright architectural rooms)
      if (uVignette > 0.001) {
        float dist = distance(vUv, vec2(0.5));
        float vig = smoothstep(0.44, 0.95, dist);
        col *= (1.0 - vig * uVignette);
      }

      gl_FragColor = vec4(col, texel.a);
    }
  `,
}

interface CinematicColorGradingProps {
  active: boolean
  roomId: Zone1RoomId | null
  shot?: RoomCinematicShot | null
}

const _focusVec = new THREE.Vector3()

export function CinematicColorGrading({ active, roomId, shot = null }: CinematicColorGradingProps) {
  const { isLowQuality } = useGraphicsQuality()
  const { isMobile } = useSceneLifecycle()
  const [composerFailed, setComposerFailed] = useState(false)

  const enabled = active && roomId !== null && !isLowQuality && !isMobile && !composerFailed
  if (!enabled || !roomId) return null

  return <CinematicColorGradingComposer roomId={roomId} shot={shot} onError={() => setComposerFailed(true)} />
}

function CinematicColorGradingComposer({
  roomId,
  shot,
  onError,
}: {
  roomId: Zone1RoomId
  shot: RoomCinematicShot | null
  onError: () => void
}) {
  const { gl, scene, camera, size, invalidate } = useThree()
  const { isMediumQuality } = useGraphicsQuality()

  const isHighTier = !isMediumQuality

  const pipelineRef = useRef<{
    composer: EffectComposer
    gradePass: ShaderPass
    bloomPass: UnrealBloomPass | null
    bokehPass: BokehPass | null
  } | null>(null)
  const shotRef = useRef<RoomCinematicShot | null>(shot)
  useEffect(() => {
    shotRef.current = shot
  }, [shot])

  useEffect(() => {
    const prevAutoReset = gl.info.autoReset
    let composer: EffectComposer | null = null
    let bloomPass: UnrealBloomPass | null = null
    let bokehPass: BokehPass | null = null
    let gradePass: ShaderPass | null = null
    let outputPass: OutputPass | null = null

    try {
      const rt = new THREE.WebGLRenderTarget(
        Math.max(1, size.width),
        Math.max(1, size.height),
        {
          type: THREE.HalfFloatType,
          samples: 0,
        },
      )

      composer = new EffectComposer(gl, rt)
      composer.setPixelRatio(gl.getPixelRatio())
      composer.setSize(size.width, size.height)

      const renderPass = new RenderPass(scene, camera)
      composer.addPass(renderPass)

      if (isHighTier) {
        // Restrained highlight bloom (threshold 1.48 prevents glowing walls)
        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(Math.max(1, size.width), Math.max(1, size.height)),
          0.045,
          0.22,
          1.48,
        )
        composer.addPass(bloomPass)

        // Selective shallow DoF (enabled dynamically only on 50mm / 85mm detail shots)
        bokehPass = new BokehPass(scene, camera, {
          focus: 5.0,
          aperture: 0.00018,
          maxblur: 0.0045,
        })
        bokehPass.enabled = false
        composer.addPass(bokehPass)
      }

      gradePass = new ShaderPass(WarmSoftGradeShader)
      outputPass = new OutputPass()

      composer.addPass(gradePass)
      composer.addPass(outputPass)

      pipelineRef.current = { composer, gradePass, bloomPass, bokehPass }

      gpuResourceRegistry.acquire(
        'cinematic-color-grading-rt',
        {
          dispose: () => {
            bloomPass?.dispose()
            bokehPass?.dispose()
            gradePass?.dispose()
            outputPass?.dispose()
            composer?.dispose()
          },
        },
        {
          type: 'render-target',
          category: 'temporary',
          owner: 'main-atrium',
        },
      )

      gl.info.autoReset = false
    } catch (err) {
      console.warn('[CinematicColorGrading] Inisialisasi EffectComposer gagal, fallback ke render standar:', err)
      bloomPass?.dispose()
      bokehPass?.dispose()
      gradePass?.dispose()
      outputPass?.dispose()
      composer?.dispose()
      pipelineRef.current = null
      gl.setRenderTarget(null)
      onError()
      invalidate()
      return
    }

    return () => {
      gl.info.autoReset = prevAutoReset
      gl.setRenderTarget(null)
      pipelineRef.current = null
      gpuResourceRegistry.releaseResource('cinematic-color-grading-rt', 'main-atrium')
      invalidate()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHighTier, gl, scene, camera])

  // Synchronize grading & vignette uniforms when room changes (behind fade veil)
  useEffect(() => {
    const p = pipelineRef.current
    if (!p) return
    const profile = CINEMATIC_GRADE_PROFILES[roomId]
    const u = p.gradePass.uniforms
    u.uTemperature.value = profile.temperature
    u.uShadowLift.value = profile.shadowLift
    u.uHighlightSoftness.value = profile.highlightSoftness
    u.uGlobalSat.value = profile.globalSaturation
    u.uYellowSat.value = profile.yellowSaturation
    u.uOrangeSat.value = profile.orangeSaturation
    u.uBlueSat.value = profile.blueSaturation
    // Disable vignette in bright architectural Room 4 to preserve wall/floor readability
    u.uVignette.value = roomId === 'pembangunan-kampus' ? 0.0 : 0.045
  }, [roomId])

  useEffect(() => {
    const p = pipelineRef.current
    if (!p) return
    p.composer.setPixelRatio(gl.getPixelRatio())
    p.composer.setSize(size.width, size.height)
  }, [gl, size.width, size.height])

  useFrame((_, delta) => {
    const p = pipelineRef.current
    if (!p) {
      gl.setRenderTarget(null)
      gl.render(scene, camera)
      return
    }

    if (p.bokehPass) {
      const activeShot = shotRef.current
      const useShallowDof = Boolean(
        activeShot && (activeShot.lens === '50mm' || activeShot.lens === '85mm'),
      )
      p.bokehPass.enabled = useShallowDof
      if (useShallowDof && activeShot) {
        _focusVec.set(...activeShot.startLookAt)
        const dist = camera.position.distanceTo(_focusVec)
        const uniforms = p.bokehPass.uniforms as Record<string, THREE.IUniform>
        const focusUniform = uniforms.focus
        if (focusUniform) {
          focusUniform.value = THREE.MathUtils.clamp(dist, 1.0, 30.0)
        }
      }
    }

    gl.info.reset()
    p.composer.render(delta)
  }, 1)

  return null
}
