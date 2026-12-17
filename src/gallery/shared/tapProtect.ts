import { useCallback, useRef } from 'react'

export const DEFAULT_TAP_COOLDOWN_MS = 500

export interface TapGuard {
  /** Returns true on the first tap and false while within the cooldown window. */
  canProceed: (key?: string) => boolean
  /** Wraps a handler so repeated calls within cooldownMs are ignored. */
  protect: <TArgs extends unknown[]>(
    fn: (...args: TArgs) => void,
    key?: string,
  ) => (...args: TArgs) => void
  /** Clears cooldown state for one key or all keys. */
  reset: (key?: string) => void
}

/**
 * Leading-edge tap/click spam protection.
 * Executes the first interaction immediately, then ignores repeat taps for `cooldownMs` (default 500ms).
 */
export function createTapGuard(cooldownMs: number = DEFAULT_TAP_COOLDOWN_MS): TapGuard {
  const lastTapByKey = new Map<string, number>()

  const canProceed = (key = 'default'): boolean => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const last = lastTapByKey.get(key)
    if (last !== undefined && now - last < cooldownMs) {
      return false
    }
    lastTapByKey.set(key, now)
    return true
  }

  const protect = <TArgs extends unknown[]>(
    fn: (...args: TArgs) => void,
    key = 'default',
  ) => {
    return (...args: TArgs) => {
      if (!canProceed(key)) return
      fn(...args)
    }
  }

  const reset = (key?: string) => {
    if (key === undefined) {
      lastTapByKey.clear()
    } else {
      lastTapByKey.delete(key)
    }
  }

  return { canProceed, protect, reset }
}

/**
 * React hook wrapper around `createTapGuard` with stable callback identities.
 */
export function useTapProtect(cooldownMs: number = DEFAULT_TAP_COOLDOWN_MS): TapGuard {
  const guardRef = useRef<TapGuard | null>(null)
  if (!guardRef.current) {
    guardRef.current = createTapGuard(cooldownMs)
  }

  const canProceed = useCallback((key?: string) => {
    return guardRef.current!.canProceed(key)
  }, [])

  const protect = useCallback(
    <TArgs extends unknown[]>(fn: (...args: TArgs) => void, key?: string) => {
      return guardRef.current!.protect(fn, key)
    },
    [],
  )

  const reset = useCallback((key?: string) => {
    guardRef.current!.reset(key)
  }, [])

  return { canProceed, protect, reset }
}
