import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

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
  const { gl, scene, camera, size } = useThree()
  const pipelineRef = useRef<{
    composer: EffectComposer
    rt: THREE.WebGLRenderTarget
    bloomPass: UnrealBloomPass
  } | null>(null)

  useEffect(() => {
    const rt = new THREE.WebGLRenderTarget(
      Math.max(1, size.width),
      Math.max(1, size.height),
      {
        type: THREE.HalfFloatType,
        samples: 0,
      },
    )

    const composer = new EffectComposer(gl, rt)
    composer.setPixelRatio(gl.getPixelRatio())
    composer.setSize(size.width, size.height)

    const renderPass = new RenderPass(scene, camera)
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, size.width), Math.max(1, size.height)),
      0.06,
      0.28,
      1.45,
    )
    const contrastPass = new ShaderPass(FilmicContrastShader)
    const outputPass = new OutputPass()

    composer.addPass(renderPass)
    composer.addPass(bloomPass)
    composer.addPass(contrastPass)
    composer.addPass(outputPass)

    pipelineRef.current = { composer, rt, bloomPass }

    return () => {
      pipelineRef.current = null
      bloomPass.dispose()
      composer.dispose()
      rt.dispose()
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
    pipelineRef.current?.composer.render(delta)
  }, 1)

  return null
}
