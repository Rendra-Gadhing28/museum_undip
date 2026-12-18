import { useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { gpuResourceRegistry } from '../runtime'

const FilmicContrastShader = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.0 },
    uVignette: { value: 0.08 },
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
    uniform float uContrast;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb;

      // Filmic micro-contrast in linear space
      col = max(vec3(0.0), (col - 0.18) * uContrast + 0.18);

      // Subtle atmospheric vignette
      float dist = distance(vUv, vec2(0.5));
      float vig = smoothstep(0.38, 0.92, dist);
      col *= (1.0 - vig * uVignette);

      gl_FragColor = vec4(col, texel.a);
    }
  `,
}

/**
 * Zone1PostProcessing — Pipeline grafis High/FPS khusus Zona 1:
 * - MSAA HalfFloat render target
 * - Selective HDR UnrealBloomPass (hanya menyinari jendela matahari HDR, sunbeam, kristal, dan kilau brass)
 * - Filmic micro-contrast & soft vignette ShaderPass
 * - OutputPass (ACESFilmicToneMapping + sRGB conversion tunggal)
 */
export function Zone1PostProcessing() {
  const [composerFailed, setComposerFailed] = useState(false)
  if (composerFailed) return null
  return <Zone1PostProcessingComposer onError={() => setComposerFailed(true)} />
}

function Zone1PostProcessingComposer({ onError }: { onError: () => void }) {
  const { gl, scene, camera, size, invalidate } = useThree()
  const pipelineRef = useRef<{
    composer: EffectComposer
    rt: THREE.WebGLRenderTarget
    bloomPass: UnrealBloomPass
  } | null>(null)

  useEffect(() => {
    const prevAutoReset = gl.info.autoReset
    let composer: EffectComposer | null = null
    let bloomPass: UnrealBloomPass | null = null
    let contrastPass: ShaderPass | null = null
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
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, size.width), Math.max(1, size.height)),
        0.05,
        0.26,
        1.58,
      )
      contrastPass = new ShaderPass(FilmicContrastShader)
      outputPass = new OutputPass()

      composer.addPass(renderPass)
      composer.addPass(bloomPass)
      composer.addPass(contrastPass)
      composer.addPass(outputPass)

      pipelineRef.current = { composer, rt, bloomPass }
      // composer.dispose() disposes rt (renderTarget1), renderTarget2, and copyPass
      gpuResourceRegistry.acquire(
        'zone1-postprocessing-rt',
        {
          dispose: () => {
            bloomPass?.dispose()
            contrastPass?.dispose()
            outputPass?.dispose()
            composer?.dispose()
          },
        },
        {
          type: 'render-target',
          category: 'main-atrium',
          owner: 'main-atrium',
        },
      )

      gl.info.autoReset = false
    } catch (err) {
      console.warn('[Zone1PostProcessing] Inisialisasi EffectComposer gagal, fallback ke render standar:', err)
      bloomPass?.dispose()
      contrastPass?.dispose()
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
      gpuResourceRegistry.releaseResource('zone1-postprocessing-rt', 'main-atrium')
      invalidate()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera])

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
    gl.info.reset()
    p.composer.render(delta)
  }, 1)

  return null
}
