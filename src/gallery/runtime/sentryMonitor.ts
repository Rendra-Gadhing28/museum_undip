import * as Sentry from '@sentry/react'
import type { ZoneId } from '../graphics/zoneGfxConfig'
import type { GraphicsQualityMode } from '../graphics/GraphicsQualityContext'

let sentryInitialized = false
let lastPerfReportAt = 0
const PERF_REPORT_INTERVAL_MS = 10_000
const MAX_ASSET_ERRORS_PER_SESSION = 15
const MAX_WEBGL_EVENTS_PER_SESSION = 5
const OSCILLATION_WINDOW_MS = 120_000
const OSCILLATION_THRESHOLD = 3

// Fixed frame-time histogram upper bounds (ms) -> zero array growth, zero GC
const FRAME_BUCKETS_MS = [17, 21, 26, 34, 50, 100, Infinity] as const
const FRAME_BUCKET_MIDPOINTS_MS = [16.7, 19, 23.5, 30, 42, 75, 120] as const

interface RoomTierHistogram {
  zone: string
  tier: GraphicsQualityMode
  samples: number
  buckets: number[]
}

interface LoadLifecycleTimings {
  t_shell_ms: number | null
  t_preloader_ms: number | null
  t_critical_ms: number | null
  t_ready_ms: number | null
  t_first_stable_ms: number | null
  critical_transfer_bytes: number | null
  initial_tier: GraphicsQualityMode | null
  tier_reason: 'detected' | 'manual' | null
  flushed: boolean
}

const state = {
  activeZone: 'zone1' as ZoneId,
  activeRoom: 'main-atrium',
  activeTier: 'high' as GraphicsQualityMode,
  load: {
    t_shell_ms: null,
    t_preloader_ms: null,
    t_critical_ms: null,
    t_ready_ms: null,
    t_first_stable_ms: null,
    critical_transfer_bytes: null,
    initial_tier: null,
    tier_reason: null,
    flushed: false,
  } as LoadLifecycleTimings,
  seenAssetErrors: new Set<string>(),
  assetErrorCount: 0,
  assetErrorsLog: [] as Array<{
    asset_type: string
    file_name: string
    http_status: number | string
    retry_count: number
  }>,
  webglEventCount: 0,
  contextLostAt: null as number | null,
  contextLostCount: 0,
  tierChangeTimestamps: [] as number[],
  longTaskCount: 0,
  longTaskTotalMs: 0,
  longTaskMaxMs: 0,
  longTaskZone: 'zone1',
  histograms: new Map<string, RoomTierHistogram>(),
  lastPlateau: { geometries: 0, textures: 0 },
  sessionSummaryFlushed: false,
  observersAttached: false,
}

function getEnv(key: string): string {
  try {
    if (typeof import.meta !== 'undefined') {
      return (import.meta as unknown as { env?: Record<string, string> }).env?.[key] || ''
    }
  } catch {
    // Ignore
  }
  return ''
}

function scheduleIdle(fn: () => void) {
  try {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
    }
    if (typeof win.requestIdleCallback === 'function') {
      win.requestIdleCallback(fn, { timeout: 2000 })
    } else {
      window.setTimeout(fn, 120)
    }
  } catch {
    // Ignore
  }
}

function detectCoarseTags(): Record<string, string> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {}
  }
  const isMobileLike =
    window.innerWidth <= 820 ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
  const nav = navigator as Navigator & {
    deviceMemory?: number
    connection?: { effectiveType?: string }
  }

  let memBucket = 'unknown'
  if (typeof nav.deviceMemory === 'number') {
    memBucket = nav.deviceMemory <= 2 ? '<=2gb' : nav.deviceMemory <= 4 ? '4gb' : '8gb+'
  }

  let cpuBucket = 'unknown'
  if (typeof nav.hardwareConcurrency === 'number') {
    cpuBucket = nav.hardwareConcurrency <= 2 ? '<=2' : nav.hardwareConcurrency <= 4 ? '4' : '8+'
  }

  const ua = navigator.userAgent || ''
  let osFamily = 'other'
  if (/Android/i.test(ua)) osFamily = 'android'
  else if (/iPhone|iPad|iPod/i.test(ua)) osFamily = 'ios'
  else if (/Windows/i.test(ua)) osFamily = 'windows'
  else if (/Macintosh|Mac OS/i.test(ua)) osFamily = 'macos'
  else if (/Linux/i.test(ua)) osFamily = 'linux'

  let browserFamily = 'other'
  if (/Edg\//i.test(ua)) browserFamily = 'edge'
  else if (/Chrome\//i.test(ua)) browserFamily = 'chrome'
  else if (/Firefox\//i.test(ua)) browserFamily = 'firefox'
  else if (/Safari\//i.test(ua)) browserFamily = 'safari'

  return {
    'device.class': isMobileLike ? 'mobile' : 'desktop',
    'device.mem_bucket': memBucket,
    'device.cpu_bucket': cpuBucket,
    'net.effective_type': nav.connection?.effectiveType || 'unknown',
    'ua.os_family': osFamily,
    'ua.browser_family': browserFamily,
  }
}

function attachSessionObservers() {
  if (state.observersAttached || typeof window === 'undefined') return
  state.observersAttached = true

  // 1. Long Task Observer (only supported in Chromium-based browsers)
  try {
    if (typeof PerformanceObserver !== 'undefined') {
      const obs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          state.longTaskCount += 1
          state.longTaskTotalMs += entry.duration
          if (entry.duration > state.longTaskMaxMs) {
            state.longTaskMaxMs = entry.duration
            state.longTaskZone = `${state.activeZone}/${state.activeRoom}`
          }
        }
      })
      obs.observe({ type: 'longtask', buffered: true })
    }
  } catch {
    // Safari / Firefox fallback: ignore unsupported observer
  }

  // 2. Flush session summary once on pagehide / visibilitychange hidden
  const flushOnce = () => {
    if (state.sessionSummaryFlushed || !sentryInitialized) return
    state.sessionSummaryFlushed = true
    try {
      const summary = getSessionPerformanceReport()
      Sentry.addBreadcrumb({
        category: 'perf.session_summary',
        level: 'info',
        message: `Session summary: ${summary.longTasks.count} long tasks, ${summary.assetErrors.length} asset errors`,
        data: summary,
      })
      Sentry.captureMessage('perf.session_summary', {
        level: 'info',
        extra: summary,
      })
      void Sentry.flush(1000)
    } catch {
      // Silent fail
    }
  }

  window.addEventListener('pagehide', flushOnce)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushOnce()
    }
  })
}

export function initSentry() {
  if (sentryInitialized) return
  attachSessionObservers()

  if (getEnv('VITE_TELEMETRY_ENABLED') === 'false') return
  const dsn = getEnv('VITE_SENTRY_DSN')
  if (!dsn) return

  const rawRate = Number.parseFloat(getEnv('VITE_TELEMETRY_SAMPLE_RATE') || '0.1')
  const sampleRate = Number.isFinite(rawRate) ? Math.min(1, Math.max(0, rawRate)) : 0.1

  try {
    Sentry.init({
      dsn,
      integrations: [Sentry.browserTracingIntegration()],
      tracesSampleRate: sampleRate,
      environment: getEnv('MODE') || 'production',
    })
    const tags = detectCoarseTags()
    for (const [k, v] of Object.entries(tags)) {
      Sentry.setTag(k, v)
    }
    sentryInitialized = true
  } catch {
    sentryInitialized = false
  }
}

export function setTelemetryContext(ctx: {
  zone?: ZoneId
  room?: string
  tier?: GraphicsQualityMode
}) {
  if (ctx.zone) state.activeZone = ctx.zone
  if (ctx.room) state.activeRoom = ctx.room
  if (ctx.tier) state.activeTier = ctx.tier
  if (!sentryInitialized) return
  try {
    if (ctx.zone) Sentry.setTag('museum.zone', ctx.zone)
    if (ctx.tier) Sentry.setTag('museum.tier', ctx.tier)
  } catch {
    // Silent fail
  }
}

export function recordInitialTier(tier: GraphicsQualityMode, reason: 'detected' | 'manual') {
  state.activeTier = tier
  state.load.initial_tier = tier
  state.load.tier_reason = reason
  setTelemetryContext({ tier })
}

export function markLoadStage(
  stage: 'shell' | 'preloader' | 'critical' | 'ready' | 'first_stable',
) {
  const now = Math.round(performance.now())
  if (stage === 'shell' && state.load.t_shell_ms === null) state.load.t_shell_ms = now
  if (stage === 'preloader' && state.load.t_preloader_ms === null) state.load.t_preloader_ms = now
  if (stage === 'critical' && state.load.t_critical_ms === null) state.load.t_critical_ms = now
  if (stage === 'ready' && state.load.t_ready_ms === null) state.load.t_ready_ms = now
  if (stage === 'first_stable' && state.load.t_first_stable_ms === null) {
    state.load.t_first_stable_ms = now
    flushLoadLifecycle()
  }
}

function flushLoadLifecycle() {
  if (state.load.flushed) return
  state.load.flushed = true

  try {
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    let transferTotal = 0
    for (const e of entries) {
      if (typeof e.transferSize === 'number' && e.transferSize > 0) {
        transferTotal += e.transferSize
      }
    }
    state.load.critical_transfer_bytes = transferTotal > 0 ? transferTotal : null
  } catch {
    // Ignore Resource Timing unavailability
  }

  if (!sentryInitialized) return
  scheduleIdle(() => {
    try {
      Sentry.addBreadcrumb({
        category: 'perf.load_lifecycle',
        level: 'info',
        message: `Loaded in ${state.load.t_ready_ms ?? 0} ms (tier=${state.load.initial_tier})`,
        data: { ...state.load },
      })
      if (state.load.t_ready_ms !== null) {
        Sentry.setMeasurement('load_ready_ms', state.load.t_ready_ms, 'millisecond')
      }
      if (state.load.critical_transfer_bytes !== null) {
        Sentry.setMeasurement('critical_transfer_bytes', state.load.critical_transfer_bytes, 'byte')
      }
    } catch {
      // Silent fail
    }
  })
}

export function recordAssetLoadError(info: {
  assetType: 'ktx2' | 'glb' | 'hdri' | 'audio' | 'video' | 'transcoder' | 'other'
  url: string
  bytes?: number
  durationMs?: number
  httpStatus?: number | string
  retryCount?: number
}) {
  const cleanName = info.url.split('?')[0].split('/').pop() || info.url
  const dedupKey = `${info.assetType}:${cleanName}`
  if (state.seenAssetErrors.has(dedupKey)) return
  state.seenAssetErrors.add(dedupKey)

  if (state.assetErrorCount >= MAX_ASSET_ERRORS_PER_SESSION) return
  state.assetErrorCount += 1

  const payload = {
    asset_type: info.assetType,
    file_name: cleanName,
    bytes: info.bytes ?? 0,
    duration_ms: Math.round(info.durationMs ?? 0),
    http_status: info.httpStatus ?? 'unknown',
    retry_count: info.retryCount ?? 0,
  }
  state.assetErrorsLog.push({
    asset_type: payload.asset_type,
    file_name: payload.file_name,
    http_status: payload.http_status,
    retry_count: payload.retry_count,
  })

  if (!sentryInitialized) return
  scheduleIdle(() => {
    try {
      Sentry.captureMessage(`asset.load_error: ${payload.asset_type}/${payload.file_name}`, {
        level: 'warning',
        extra: payload,
      })
    } catch {
      // Silent fail
    }
  })
}

export function recordWebGLContextEvent(
  event: 'lost' | 'restored' | 'boundary',
  extra?: { message?: string },
) {
  let recoveryMs = 0
  if (event === 'lost') {
    state.contextLostAt = performance.now()
    state.contextLostCount += 1
  } else if (event === 'restored' && state.contextLostAt !== null) {
    recoveryMs = Math.round(performance.now() - state.contextLostAt)
    state.contextLostAt = null
  }

  if (!sentryInitialized || state.webglEventCount >= MAX_WEBGL_EVENTS_PER_SESSION) return
  state.webglEventCount += 1

  try {
    Sentry.captureMessage(`webgl.context_event: ${event}`, {
      level: event === 'restored' ? 'info' : 'error',
      extra: {
        event,
        lost_count: state.contextLostCount,
        recovery_ms: recoveryMs,
        active_zone: state.activeZone,
        active_room: state.activeRoom,
        message: extra?.message,
      },
    })
  } catch {
    // Silent fail
  }
}

export function recordTierChange(info: {
  fromTier: GraphicsQualityMode
  toTier: GraphicsQualityMode
  reason: 'ema_frame_time' | 'vram_budget' | 'apply_zone_fallback'
}) {
  const now = performance.now()
  state.tierChangeTimestamps.push(now)
  while (
    state.tierChangeTimestamps.length > 0 &&
    now - state.tierChangeTimestamps[0] > OSCILLATION_WINDOW_MS
  ) {
    state.tierChangeTimestamps.shift()
  }
  const oscillationFlag = state.tierChangeTimestamps.length > OSCILLATION_THRESHOLD
  state.activeTier = info.toTier
  setTelemetryContext({ tier: info.toTier })

  if (!sentryInitialized) return
  try {
    const data = {
      from_tier: info.fromTier,
      to_tier: info.toTier,
      reason: info.reason,
      oscillation_flag: oscillationFlag,
    }
    Sentry.addBreadcrumb({
      category: 'perf.tier_change',
      level: oscillationFlag ? 'warning' : 'info',
      message: `Tier ${info.fromTier} -> ${info.toTier} (${info.reason})`,
      data,
    })
    if (oscillationFlag) {
      Sentry.captureMessage('perf.tier_oscillation', {
        level: 'warning',
        extra: data,
      })
    }
  } catch {
    // Silent fail
  }
}

export function recordRoomTransition(info: {
  roomId: string
  mountMs?: number
  transitionMs?: number
  preloadFailed?: boolean
  geometries?: number
  textures?: number
}) {
  state.activeRoom = info.roomId
  if (typeof info.geometries === 'number' && typeof info.textures === 'number') {
    state.lastPlateau = { geometries: info.geometries, textures: info.textures }
  }
  if (!sentryInitialized) return
  try {
    Sentry.addBreadcrumb({
      category: 'room.transition',
      level: info.preloadFailed ? 'error' : 'info',
      message: `Room ${info.roomId} (mount=${info.mountMs ?? 0}ms, trans=${info.transitionMs ?? 0}ms)`,
      data: info,
    })
    if (info.preloadFailed) {
      Sentry.captureMessage(`room.preload_failed: ${info.roomId}`, {
        level: 'warning',
        extra: info,
      })
    }
  } catch {
    // Silent fail
  }
}

export function recordFramePerformance(sample: {
  zone: ZoneId
  room?: string
  quality: GraphicsQualityMode
  fps: number
  frameTimeMs: number
  vramEstimatedMB: number
}) {
  // Update lightweight fixed-bucket histogram (zero allocations per frame)
  const roomKey = sample.room || state.activeRoom || 'main'
  const histKey = `${sample.zone}/${roomKey}:${sample.quality}`
  let hist = state.histograms.get(histKey)
  if (!hist) {
    hist = {
      zone: `${sample.zone}/${roomKey}`,
      tier: sample.quality,
      samples: 0,
      buckets: [0, 0, 0, 0, 0, 0, 0],
    }
    state.histograms.set(histKey, hist)
  }
  hist.samples += 1
  for (let i = 0; i < FRAME_BUCKETS_MS.length; i++) {
    if (sample.frameTimeMs <= FRAME_BUCKETS_MS[i]) {
      hist.buckets[i] += 1
      break
    }
  }

  if (!sentryInitialized) return
  const now = performance.now()
  if (now - lastPerfReportAt < PERF_REPORT_INTERVAL_MS) return
  lastPerfReportAt = now

  try {
    Sentry.setTag('museum.zone', sample.zone)
    Sentry.setTag('museum.tier', sample.quality)
    Sentry.setMeasurement('fps', sample.fps, 'none')
    Sentry.setMeasurement('frame_time_ms', sample.frameTimeMs, 'millisecond')
    Sentry.setMeasurement('vram_estimated_mb', sample.vramEstimatedMB, 'megabyte')
    Sentry.addBreadcrumb({
      category: 'perf.frame',
      level: sample.fps < 24 ? 'warning' : 'info',
      message: `${sample.zone} (${sample.quality}): ${sample.fps} FPS / ${sample.frameTimeMs.toFixed(1)} ms`,
      data: sample,
    })
  } catch {
    // Silent fail
  }
}

function estimatePercentileFromHistogram(buckets: number[], total: number, pct: number): number {
  if (total === 0) return 0
  const target = Math.ceil(total * pct)
  let acc = 0
  for (let i = 0; i < buckets.length; i++) {
    acc += buckets[i]
    if (acc >= target) {
      return FRAME_BUCKET_MIDPOINTS_MS[i]
    }
  }
  return FRAME_BUCKET_MIDPOINTS_MS[FRAME_BUCKET_MIDPOINTS_MS.length - 1]
}

export function isDebugHudEnabled(): boolean {
  if (getEnv('MODE') === 'development') return true
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) {
      return true
    }
  } catch {
    // Ignore
  }
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('hud')
}

export function getSessionPerformanceReport() {
  const roomDistributions: Array<{
    space: string
    tier: GraphicsQualityMode
    samples: number
    p50FrameMs: number
    p95FrameMs: number
    p50Fps: number
    p5WorstFps: number
  }> = []

  for (const h of state.histograms.values()) {
    const p50Ms = estimatePercentileFromHistogram(h.buckets, h.samples, 0.5)
    const p95Ms = estimatePercentileFromHistogram(h.buckets, h.samples, 0.95)
    roomDistributions.push({
      space: h.zone,
      tier: h.tier,
      samples: h.samples,
      p50FrameMs: p50Ms,
      p95FrameMs: p95Ms,
      p50Fps: p50Ms > 0 ? Math.round(1000 / p50Ms) : 0,
      p5WorstFps: p95Ms > 0 ? Math.round(1000 / p95Ms) : 0,
    })
  }

  return {
    generatedAt: new Date().toISOString(),
    tags: detectCoarseTags(),
    activeTier: state.activeTier,
    load: { ...state.load },
    roomDistributions,
    longTasks: {
      count: state.longTaskCount,
      totalMs: Math.round(state.longTaskTotalMs),
      maxMs: Math.round(state.longTaskMaxMs),
      worstZone: state.longTaskZone,
    },
    plateau: { ...state.lastPlateau },
    webglContextLostCount: state.contextLostCount,
    assetErrors: [...state.assetErrorsLog],
  }
}
