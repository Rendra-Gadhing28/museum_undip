import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { QUALITY } from './MaterialLibrary'
import { getQualityPreset } from './zoneGfxConfig'
import { ZoneGraphicsManager } from './ZoneGraphicsManager'
import { recordInitialTier } from '../runtime/sentryMonitor'

export type GraphicsQualityMode = 'high' | 'medium' | 'low'

const STORAGE_KEY = 'undip_museum_gfx_quality'

function detectDeviceDefaultQuality(): GraphicsQualityMode {
  if (typeof window === 'undefined') return 'high'
  const isCoarseOrSmall =
    window.innerWidth <= 820 ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
  if (isCoarseOrSmall) return 'low'

  const nav = navigator as Navigator & { deviceMemory?: number }
  if (
    (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) ||
    (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4)
  ) {
    return 'medium'
  }
  return 'high'
}

function detectDeviceCeiling(): GraphicsQualityMode {
  if (typeof window === 'undefined') return 'high'
  const isCoarseOrSmall =
    window.innerWidth <= 820 ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
  if (!isCoarseOrSmall) return 'high'

  const nav = navigator as Navigator & { deviceMemory?: number }
  const ua = navigator.userAgent || ''
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints ?? 0) > 1)

  if (isIOS) {
    // Safari/iOS tidak mengekspos deviceMemory: izinkan naik ke medium hanya pada iPad/perangkat >=6 core
    const minScreen = Math.min(window.screen?.width ?? 0, window.screen?.height ?? 0)
    if ((nav.hardwareConcurrency ?? 0) >= 6 || minScreen >= 768) {
      return 'medium'
    }
    return 'low'
  }

  // Android / mobile lain: hanya izinkan medium jika RAM >= 6GB dan >= 6 core
  if (
    typeof nav.deviceMemory === 'number' &&
    nav.deviceMemory >= 6 &&
    (nav.hardwareConcurrency ?? 0) >= 6
  ) {
    return 'medium'
  }
  return 'low'
}

function readInitialQuality(): GraphicsQualityMode {
  if (typeof window === 'undefined') return 'high'
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'low' || saved === 'medium' || saved === 'high') return saved
  } catch {
    // Ignore storage access errors
  }
  return detectDeviceDefaultQuality()
}

function syncQualityGlobals(mode: GraphicsQualityMode) {
  const preset = getQualityPreset(mode)
  Object.assign(QUALITY.current, preset)
  ZoneGraphicsManager.setQualityMode(mode)
}

interface GraphicsQualityContextValue {
  quality: GraphicsQualityMode
  isLowQuality: boolean
  isMediumQuality: boolean
  isManualOverride: boolean
  deviceCeiling: GraphicsQualityMode
  setQuality: (mode: GraphicsQualityMode) => void
  setAutoQuality: (mode: GraphicsQualityMode) => void
  fallbackToSafeQuality: (forceLow?: boolean) => void
  toggleQuality: () => void
}

const GraphicsQualityContext = createContext<GraphicsQualityContextValue>({
  quality: 'high',
  isLowQuality: false,
  isMediumQuality: false,
  isManualOverride: false,
  deviceCeiling: 'high',
  setQuality: () => {},
  setAutoQuality: () => {},
  fallbackToSafeQuality: () => {},
  toggleQuality: () => {},
})

function hasSavedQualityPreference(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    return saved === 'low' || saved === 'medium' || saved === 'high'
  } catch {
    return false
  }
}

export function GraphicsQualityProvider({ children }: { children: ReactNode }) {
  const [deviceCeiling] = useState<GraphicsQualityMode>(() => detectDeviceCeiling())
  const [isManualOverride, setIsManualOverride] = useState<boolean>(() => hasSavedQualityPreference())
  const [quality, setQualityState] = useState<GraphicsQualityMode>(() => {
    const initial = readInitialQuality()
    syncQualityGlobals(initial)
    recordInitialTier(initial, hasSavedQualityPreference() ? 'manual' : 'detected')
    return initial
  })

  useEffect(() => {
    syncQualityGlobals(quality)
    if (!isManualOverride) return
    try {
      window.localStorage.setItem(STORAGE_KEY, quality)
    } catch {
      // Ignore storage access errors
    }
  }, [quality, isManualOverride])

  const setQuality = useCallback((mode: GraphicsQualityMode) => {
    setIsManualOverride(true)
    setQualityState(mode)
  }, [])

  const setAutoQuality = useCallback((mode: GraphicsQualityMode) => {
    setQualityState((prev) => (prev === mode ? prev : mode))
  }, [])

  const fallbackToSafeQuality = useCallback((forceLow = false) => {
    setQualityState((prev) => {
      if (forceLow || prev === 'medium') return 'low'
      if (prev === 'high') return 'medium'
      return 'low'
    })
  }, [])

  const toggleQuality = useCallback(() => {
    setIsManualOverride(true)
    setQualityState((prev) => (prev === 'high' ? 'medium' : prev === 'medium' ? 'low' : 'high'))
  }, [])

  const value = useMemo<GraphicsQualityContextValue>(
    () => ({
      quality,
      isLowQuality: quality === 'low',
      isMediumQuality: quality === 'medium',
      isManualOverride,
      deviceCeiling,
      setQuality,
      setAutoQuality,
      fallbackToSafeQuality,
      toggleQuality,
    }),
    [quality, isManualOverride, deviceCeiling, setQuality, setAutoQuality, fallbackToSafeQuality, toggleQuality],
  )

  return (
    <GraphicsQualityContext.Provider value={value}>
      {children}
    </GraphicsQualityContext.Provider>
  )
}

export function useGraphicsQuality(): GraphicsQualityContextValue {
  return useContext(GraphicsQualityContext)
}
