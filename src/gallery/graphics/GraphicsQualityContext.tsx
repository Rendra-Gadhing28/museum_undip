import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { QUALITY } from './MaterialLibrary'
import { ZoneGraphicsManager } from './ZoneGraphicsManager'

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
  const isLow = mode === 'low'
  const isMed = mode === 'medium'
  QUALITY.current.pixelRatioMax = isLow ? 1.0 : isMed ? 1.25 : 1.5
  QUALITY.current.physicalMaterials = !isLow
  QUALITY.current.sheen = mode === 'high'
  QUALITY.current.microDetailBump = false
  QUALITY.current.particles = isLow ? 0 : isMed ? 0.5 : 1.0
  QUALITY.current.shadows = !isLow
  ZoneGraphicsManager.setQualityMode(mode)
}

interface GraphicsQualityContextValue {
  quality: GraphicsQualityMode
  isLowQuality: boolean
  isMediumQuality: boolean
  setQuality: (mode: GraphicsQualityMode) => void
  toggleQuality: () => void
}

const GraphicsQualityContext = createContext<GraphicsQualityContextValue>({
  quality: 'high',
  isLowQuality: false,
  isMediumQuality: false,
  setQuality: () => {},
  toggleQuality: () => {},
})

export function GraphicsQualityProvider({ children }: { children: ReactNode }) {
  const [quality, setQualityState] = useState<GraphicsQualityMode>(() => {
    const initial = readInitialQuality()
    syncQualityGlobals(initial)
    return initial
  })

  useEffect(() => {
    syncQualityGlobals(quality)
    try {
      window.localStorage.setItem(STORAGE_KEY, quality)
    } catch {
      // Ignore storage access errors
    }
  }, [quality])

  const setQuality = useCallback((mode: GraphicsQualityMode) => {
    setQualityState(mode)
  }, [])

  const toggleQuality = useCallback(() => {
    setQualityState((prev) => (prev === 'high' ? 'medium' : prev === 'medium' ? 'low' : 'high'))
  }, [])

  const value = useMemo<GraphicsQualityContextValue>(
    () => ({
      quality,
      isLowQuality: quality === 'low',
      isMediumQuality: quality === 'medium',
      setQuality,
      toggleQuality,
    }),
    [quality, setQuality, toggleQuality],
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
