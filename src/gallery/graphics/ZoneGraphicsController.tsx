import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { ZoneGraphicsManager } from './ZoneGraphicsManager'
import { useGraphicsQuality, type GraphicsQualityMode } from './GraphicsQualityContext'
import type { ZoneId } from './zoneGfxConfig'
import { useSceneLifecycle } from '../runtime/SceneLifecycleContext'
import { recordTierChange } from '../runtime/sentryMonitor'

interface ZoneGraphicsControllerProps {
  zone: ZoneId
}

const SAMPLE_FRAMES = 15
const DOWNGRADE_MS_THRESHOLD = 36 // < ~28 FPS sustained
const UPGRADE_MS_THRESHOLD = 19 // > ~52 FPS sustained (hysteresis gap)
const DOWNGRADE_WINDOWS_REQUIRED = 8 // ~4s at 30fps
const UPGRADE_WINDOWS_REQUIRED = 16 // ~4s+ at 60fps
const ADAPT_COOLDOWN_MS = 15_000

function rankQuality(mode: GraphicsQualityMode): number {
  return mode === 'low' ? 0 : mode === 'medium' ? 1 : 2
}

/**
 * ZoneGraphicsController
 * Ditempatkan di dalam <Canvas> tiap zona. Mengaitkan WebGLRenderer aktif
 * ke ZoneGraphicsManager untuk setup shadow map, tone mapping, PMREM,
 * live telemetry, dan adaptasi kualitas berbasis frame-time berkelanjutan.
 */
export function ZoneGraphicsController({ zone }: ZoneGraphicsControllerProps) {
  const { gl, scene, camera, invalidate } = useThree()
  const { quality, isManualOverride, deviceCeiling, setAutoQuality } = useGraphicsQuality()
  const { hasEnteredMuseum, isIntroActive } = useSceneLifecycle()

  const frameCount = useRef(0)
  const elapsedWindow = useRef(0)
  const emaFrameMs = useRef(16.67)
  const slowStreak = useRef(0)
  const fastStreak = useRef(0)
  const lastAdaptAt = useRef(0)
  const resumeSkipFrames = useRef(0)

  useEffect(() => {
    const ok = ZoneGraphicsManager.applyZone(zone, gl, scene, camera)
    if (!ok && quality !== 'low') {
      recordTierChange({ fromTier: quality, toTier: 'low', reason: 'apply_zone_fallback' })
      setAutoQuality('low')
    } else {
      ZoneGraphicsManager.requestShadowUpdate(gl)
    }
    invalidate()

    return () => {
      ZoneGraphicsManager.releaseZone(zone)
    }
  }, [zone, quality, gl, scene, camera, invalidate, setAutoQuality])

  // Reset hysteresis counters when quality or zone changes
  useEffect(() => {
    slowStreak.current = 0
    fastStreak.current = 0
  }, [quality, zone])

  // Reset delta window & hysteresis counters saat tab kembali aktif
  useEffect(() => {
    const onVisibilityChange = () => {
      if (!document.hidden) {
        frameCount.current = 0
        elapsedWindow.current = 0
        resumeSkipFrames.current = 2
        invalidate()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [invalidate])

  // Sample performa rata-rata setiap 15 frame dan evaluasi adaptasi perangkat
  useFrame((_, delta) => {
    if (resumeSkipFrames.current > 0) {
      resumeSkipFrames.current -= 1
      return
    }
    const clampedDelta = Math.min(delta, 0.25)
    frameCount.current++
    elapsedWindow.current += clampedDelta

    if (frameCount.current < SAMPLE_FRAMES) return

    const avgDelta = elapsedWindow.current / frameCount.current
    frameCount.current = 0
    elapsedWindow.current = 0

    ZoneGraphicsManager.sampleFrame(gl, avgDelta, scene)

    if (isManualOverride || !hasEnteredMuseum || isIntroActive) {
      slowStreak.current = 0
      fastStreak.current = 0
      return
    }

    const windowMs = avgDelta * 1000
    emaFrameMs.current = emaFrameMs.current * 0.7 + windowMs * 0.3

    const now = performance.now()
    if (now - lastAdaptAt.current < ADAPT_COOLDOWN_MS) return

    // Auto-downgrade if estimated VRAM exceeds budget (±250 MB mobile, ±500 MB desktop)
    const latestMetrics = ZoneGraphicsManager.getMetrics()
    if (
      latestMetrics.vramBudgetMB > 0 &&
      latestMetrics.vramEstimatedMB > latestMetrics.vramBudgetMB
    ) {
      const nextMode: GraphicsQualityMode | null =
        quality === 'high' ? 'medium' : quality === 'medium' ? 'low' : null
      if (nextMode) {
        lastAdaptAt.current = now
        slowStreak.current = 0
        recordTierChange({ fromTier: quality, toTier: nextMode, reason: 'vram_budget' })
        setAutoQuality(nextMode)
        return
      }
    }

    if (emaFrameMs.current > DOWNGRADE_MS_THRESHOLD) {
      slowStreak.current++
      fastStreak.current = 0
      if (slowStreak.current >= DOWNGRADE_WINDOWS_REQUIRED) {
        const nextMode: GraphicsQualityMode | null =
          quality === 'high' ? 'medium' : quality === 'medium' ? 'low' : null
        if (nextMode) {
          lastAdaptAt.current = now
          slowStreak.current = 0
          recordTierChange({ fromTier: quality, toTier: nextMode, reason: 'ema_frame_time' })
          setAutoQuality(nextMode)
        }
      }
    } else if (emaFrameMs.current < UPGRADE_MS_THRESHOLD) {
      fastStreak.current++
      slowStreak.current = 0
      if (
        fastStreak.current >= UPGRADE_WINDOWS_REQUIRED &&
        rankQuality(quality) < rankQuality(deviceCeiling)
      ) {
        const nextMode: GraphicsQualityMode | null =
          quality === 'low' ? 'medium' : quality === 'medium' ? 'high' : null
        if (nextMode && rankQuality(nextMode) <= rankQuality(deviceCeiling)) {
          lastAdaptAt.current = now
          fastStreak.current = 0
          recordTierChange({ fromTier: quality, toTier: nextMode, reason: 'ema_frame_time' })
          setAutoQuality(nextMode)
        }
      }
    } else {
      slowStreak.current = 0
      fastStreak.current = 0
    }
  })

  return null
}
