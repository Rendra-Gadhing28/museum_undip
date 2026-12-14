import * as Sentry from '@sentry/react'
import type { ZoneId } from '../graphics/zoneGfxConfig'
import type { GraphicsQualityMode } from '../graphics/GraphicsQualityContext'

let sentryInitialized = false
let lastPerfReportAt = 0
const PERF_REPORT_INTERVAL_MS = 10_000

export function initSentry() {
  if (sentryInitialized) return
  const dsn =
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SENTRY_DSN) ||
    ''
  if (!dsn) return

  Sentry.init({
    dsn,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: 0.2,
    environment:
      (typeof import.meta !== 'undefined' &&
        (import.meta as unknown as { env?: Record<string, string> }).env?.MODE) ||
      'production',
  })
  sentryInitialized = true
}

export function recordFramePerformance(sample: {
  zone: ZoneId
  quality: GraphicsQualityMode
  fps: number
  frameTimeMs: number
  vramEstimatedMB: number
}) {
  if (!sentryInitialized) return
  const now = performance.now()
  if (now - lastPerfReportAt < PERF_REPORT_INTERVAL_MS) return
  lastPerfReportAt = now

  Sentry.setTag('museum.zone', sample.zone)
  Sentry.setTag('museum.quality', sample.quality)
  Sentry.setMeasurement('fps', sample.fps, 'none')
  Sentry.setMeasurement('frame_time_ms', sample.frameTimeMs, 'millisecond')
  Sentry.setMeasurement('vram_estimated_mb', sample.vramEstimatedMB, 'megabyte')
  Sentry.addBreadcrumb({
    category: 'perf.frame',
    level: sample.fps < 24 ? 'warning' : 'info',
    message: `${sample.zone} (${sample.quality}): ${sample.fps} FPS / ${sample.frameTimeMs.toFixed(1)} ms`,
    data: sample,
  })
}
