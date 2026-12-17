import type { Zone1RoomId } from './subRooms'

export type RoomResidencyFlags = Record<Zone1RoomId, boolean>

const ALL_ROOM_IDS: Zone1RoomId[] = [
  'yayasan-pendiri',
  'penegerian-soekarno',
  'rektorat-pimpinan',
  'pembangunan-kampus',
  'muladi-dome',
]

function parseFlagList(raw: string | null | undefined, out: RoomResidencyFlags) {
  if (!raw) return
  const tokens = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  for (const t of tokens) {
    if (t === 'all' || t === '1' || t === 'true') {
      for (const id of ALL_ROOM_IDS) out[id] = true
      return
    }
    if (t === 'none' || t === '0' || t === 'false') {
      for (const id of ALL_ROOM_IDS) out[id] = false
      return
    }
    if ((ALL_ROOM_IDS as string[]).includes(t)) {
      out[t as Zone1RoomId] = true
    }
  }
}

/**
 * Feature flag per ruang untuk O-4 (Tahap 2: aktif untuk Ruang 1–5; ?residency=none untuk kembali ke perilaku lama).
 * Urutan override: URL ?residency=... > localStorage > VITE_ROOM_RESIDENCY_FLAGS.
 */
export function getRoomResidencyFlags(): RoomResidencyFlags {
  const flags: RoomResidencyFlags = {
    'yayasan-pendiri': true,
    'penegerian-soekarno': true,
    'rektorat-pimpinan': true,
    'pembangunan-kampus': true,
    'muladi-dome': true,
  }

  try {
    const envRaw =
      typeof import.meta !== 'undefined'
        ? (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_ROOM_RESIDENCY_FLAGS
        : undefined
    parseFlagList(envRaw, flags)
  } catch {
    // Ignore
  }

  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem('undip_room_residency_flags')
      parseFlagList(saved, flags)
    } catch {
      // Ignore
    }
    try {
      const param = new URLSearchParams(window.location.search).get('residency')
      parseFlagList(param, flags)
    } catch {
      // Ignore
    }
  }

  return flags
}
