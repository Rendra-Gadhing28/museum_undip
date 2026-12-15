import { useEffect, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import { ZoneGraphicsManager } from '../graphics'

const STATUS_COLOR_RED = new THREE.Color('#ef4444')
const STATUS_COLOR_AMBER = new THREE.Color('#f59e0b')
const STATUS_COLOR_GREEN = new THREE.Color('#22c55e')
const _tempStatusColor = new THREE.Color()

export type DoorOpenDirection = 'inward' | 'outward'

export interface DoorAnimationConfig {
  /** Maximum swing angle in radians for each door leaf (default ~88 deg) */
  openAngleRad: number
  /** Swing direction relative to the door front (+Z): inward (-Z) or outward (+Z) */
  openDirection: DoorOpenDirection
  /** Duration in seconds for handle engage / anticipation before leaf swing */
  anticipationDurationSec: number
  /** Duration in seconds for main double-leaf opening swing */
  openDurationSec: number
  /** Duration in seconds for closing swing */
  closeDurationSec: number
  /** Handle rotation angle in radians during anticipation */
  handleTurnRad: number
}

export const DEFAULT_DOOR_ANIMATION_CONFIG: DoorAnimationConfig = {
  openAngleRad: (96 * Math.PI) / 180,
  openDirection: 'inward',
  anticipationDurationSec: 0.24,
  openDurationSec: 1.95,
  closeDurationSec: 0.65,
  handleTurnRad: 0.49,
}

interface DoorAnimationProxy {
  leftAngle: number
  rightAngle: number
  handleAngle: number
  portalGlow: number
  progress: number
}

export interface UseDoorAnimationOptions {
  isOpen: boolean
  config?: Partial<DoorAnimationConfig>
  leftHingeRef: RefObject<THREE.Group | null>
  rightHingeRef: RefObject<THREE.Group | null>
  leftHandleRef?: RefObject<THREE.Group | null>
  rightHandleRef?: RefObject<THREE.Group | null>
  portalGlowMatRef?: RefObject<THREE.MeshStandardMaterial | null>
  statusLightMatRef?: RefObject<THREE.MeshStandardMaterial | null>
  onHandleEngage?: () => void
  onOpenStart?: () => void
  onOpenComplete?: () => void
  onCloseComplete?: () => void
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Reusable GSAP + useFrame door animation controller.
 * - Orchestrates handle anticipation, synchronized double-leaf swing, and settle via GSAP timeline.
 * - Applies transforms in `useFrame` directly on Three.js refs (zero React re-renders).
 * - Triggers `ZoneGraphicsManager.requestShadowUpdate(gl)` only while door angle changes.
 * - Cleans up deterministically via `gsap.context().revert()` on unmount or state change.
 */
export function useDoorAnimation({
  isOpen,
  config,
  leftHingeRef,
  rightHingeRef,
  leftHandleRef,
  rightHandleRef,
  portalGlowMatRef,
  statusLightMatRef,
  onHandleEngage,
  onOpenStart,
  onOpenComplete,
  onCloseComplete,
}: UseDoorAnimationOptions) {
  const { gl } = useThree()
  const proxyRef = useRef<DoorAnimationProxy>({
    leftAngle: 0,
    rightAngle: 0,
    handleAngle: 0,
    portalGlow: 0,
    progress: 0,
  })
  const lastAppliedAngleRef = useRef(0)
  const wasOpenRef = useRef(false)
  const callbacksRef = useRef({
    onHandleEngage,
    onOpenStart,
    onOpenComplete,
    onCloseComplete,
  })

  useEffect(() => {
    callbacksRef.current = {
      onHandleEngage,
      onOpenStart,
      onOpenComplete,
      onCloseComplete,
    }
  }, [onHandleEngage, onOpenStart, onOpenComplete, onCloseComplete])

  const mergedConfig: DoorAnimationConfig = {
    ...DEFAULT_DOOR_ANIMATION_CONFIG,
    ...config,
  }
  const directionSign = mergedConfig.openDirection === 'inward' ? 1 : -1

  useEffect(() => {
    const proxy = proxyRef.current
    const reduced = prefersReducedMotion()

    if (!isOpen && !wasOpenRef.current && proxy.progress === 0) {
      return
    }

    const ctx = gsap.context(() => {
      gsap.killTweensOf(proxy)

      if (isOpen) {
        wasOpenRef.current = true
        if (reduced) {
          proxy.handleAngle = 0
          proxy.leftAngle = mergedConfig.openAngleRad
          proxy.rightAngle = mergedConfig.openAngleRad
          proxy.portalGlow = 1
          proxy.progress = 1
          callbacksRef.current.onHandleEngage?.()
          callbacksRef.current.onOpenStart?.()
          callbacksRef.current.onOpenComplete?.()
          return
        }

        const tl = gsap.timeline()
        tl.to(proxy, {
          handleAngle: mergedConfig.handleTurnRad,
          duration: mergedConfig.anticipationDurationSec,
          ease: 'power2.out',
          onStart: () => {
            callbacksRef.current.onHandleEngage?.()
          },
        })
          .to(
            proxy,
            {
              leftAngle: mergedConfig.openAngleRad,
              progress: 1,
              duration: mergedConfig.openDurationSec,
              ease: 'back.out(0.35)',
              onStart: () => {
                callbacksRef.current.onOpenStart?.()
              },
            },
            '-=0.04',
          )
          .to(
            proxy,
            {
              rightAngle: mergedConfig.openAngleRad,
              duration: mergedConfig.openDurationSec,
              ease: 'back.out(0.35)',
              onComplete: () => {
                callbacksRef.current.onOpenComplete?.()
              },
            },
            '<+0.03',
          )
          .to(
            proxy,
            {
              portalGlow: 1,
              duration: mergedConfig.openDurationSec * 0.72,
              ease: 'sine.out',
            },
            '<+0.12',
          )
          .to(
            proxy,
            {
              handleAngle: 0,
              duration: 0.24,
              ease: 'power2.out',
            },
            '<+0.04',
          )
      } else {
        wasOpenRef.current = false
        if (reduced) {
          proxy.handleAngle = 0
          proxy.leftAngle = 0
          proxy.rightAngle = 0
          proxy.portalGlow = 0
          proxy.progress = 0
          callbacksRef.current.onCloseComplete?.()
          return
        }

        gsap.to(proxy, {
          leftAngle: 0,
          rightAngle: 0,
          handleAngle: 0,
          portalGlow: 0,
          progress: 0,
          duration: mergedConfig.closeDurationSec,
          ease: 'power2.inOut',
          onComplete: () => {
            callbacksRef.current.onCloseComplete?.()
          },
        })
      }
    })

    return () => {
      ctx.revert()
    }
  }, [
    isOpen,
    mergedConfig.anticipationDurationSec,
    mergedConfig.closeDurationSec,
    mergedConfig.handleTurnRad,
    mergedConfig.openAngleRad,
    mergedConfig.openDurationSec,
  ])

  useFrame(() => {
    const proxy = proxyRef.current
    const leftHinge = leftHingeRef.current
    const rightHinge = rightHingeRef.current

    if (leftHinge) {
      leftHinge.rotation.y = directionSign * proxy.leftAngle
    }
    if (rightHinge) {
      rightHinge.rotation.y = -directionSign * proxy.rightAngle
    }
    if (leftHandleRef?.current) {
      leftHandleRef.current.rotation.z = -proxy.handleAngle
    }
    if (rightHandleRef?.current) {
      rightHandleRef.current.rotation.z = proxy.handleAngle
    }
    if (portalGlowMatRef?.current) {
      portalGlowMatRef.current.emissiveIntensity = 1.6 + proxy.portalGlow * 1.15
    }
    if (statusLightMatRef?.current) {
      const p = THREE.MathUtils.clamp(proxy.progress, 0, 1)
      if (p < 0.5) {
        _tempStatusColor.lerpColors(STATUS_COLOR_RED, STATUS_COLOR_AMBER, p * 2)
      } else {
        _tempStatusColor.lerpColors(STATUS_COLOR_AMBER, STATUS_COLOR_GREEN, (p - 0.5) * 2)
      }
      statusLightMatRef.current.color.copy(_tempStatusColor)
      statusLightMatRef.current.emissive.copy(_tempStatusColor)
      statusLightMatRef.current.emissiveIntensity = 1.25 + p * 1.15
    }

    const avgAngle = (proxy.leftAngle + proxy.rightAngle) * 0.5
    if (Math.abs(avgAngle - lastAppliedAngleRef.current) > 0.0005) {
      lastAppliedAngleRef.current = avgAngle
      ZoneGraphicsManager.requestShadowUpdate(gl)
    }
  })

  return proxyRef
}
