const PRELOADER_LAST_ACTIVE_KEY = 'undip_preloader_last_active_at'
const INTRO_STORAGE_KEY = 'undip_cinematic_intro_seen_v1'
const SESSION_PRELOADER_KEY = 'undip_session_preloader_completed'
const MUSEUM_STATE_KEY = 'undip_museum_user_state_v1'

export const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000 // 30 menit

export interface PersistedMuseumState {
  zone: 'zone1' | 'zone2' | 'zone3'
  zone1RoomId?: string | null
  zone2RoomId?: string | null
  position?: [number, number, number]
  yaw?: number
  introDone?: boolean
}

export function getPersistedMuseumState(): PersistedMuseumState | null {
  try {
    if (typeof window === 'undefined') return null
    const raw = window.sessionStorage.getItem(MUSEUM_STATE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PersistedMuseumState
    if (!parsed || (parsed.zone !== 'zone1' && parsed.zone !== 'zone2' && parsed.zone !== 'zone3')) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function savePersistedMuseumState(patch: Partial<PersistedMuseumState>): void {
  try {
    if (typeof window === 'undefined') return
    const prev = getPersistedMuseumState() ?? { zone: 'zone1' as const }
    const next: PersistedMuseumState = { ...prev, ...patch }
    window.sessionStorage.setItem(MUSEUM_STATE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage restriction errors
  }
}

export function clearPersistedMuseumState(): void {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(MUSEUM_STATE_KEY)
    }
  } catch {
    // Ignore storage restriction errors
  }
}

export function hasValidPreloaderSession(): boolean {
  try {
    if (typeof window === 'undefined') return false
    const raw = window.localStorage.getItem(PRELOADER_LAST_ACTIVE_KEY)
    if (!raw) return false
    const lastActive = Number(raw)
    if (!Number.isFinite(lastActive)) return false

    const elapsed = Date.now() - lastActive
    if (elapsed >= SESSION_IDLE_TIMEOUT_MS) {
      clearPreloaderSession()
      return false
    }
    return true
  } catch {
    return false
  }
}

export function touchPreloaderSession(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(PRELOADER_LAST_ACTIVE_KEY, String(Date.now()))
      window.sessionStorage.setItem(SESSION_PRELOADER_KEY, 'true')
    }
  } catch {
    // Ignore storage restriction errors
  }
}

export function clearPreloaderSession(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(PRELOADER_LAST_ACTIVE_KEY)
      window.localStorage.removeItem(INTRO_STORAGE_KEY)
      window.sessionStorage.removeItem(SESSION_PRELOADER_KEY)
      window.sessionStorage.removeItem(MUSEUM_STATE_KEY)
    }
  } catch {
    // Ignore storage restriction errors
  }
}
