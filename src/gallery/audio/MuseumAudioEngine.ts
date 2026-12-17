/**
 * MuseumAudioEngine — Sistem Audio Prosedural Web Audio API (0 ms Latensi)
 *
 * Menyediakan:
 * 1. Unlock AudioContext resmi saat interaksi pertama pengguna (mematuhi Autoplay Policy)
 * 2. SFX Prosedural & file audio: langkah kaki, lompat, pintu ruangan, zoom, hover, buka/tutup modal, dan klik UI
 * (Musik latar / BGM dinonaktifkan sesuai revisi; efek suara tetap aktif)
 */

type AudioListener = (muted: boolean) => void
type SfxKey = 'walk' | 'run' | 'jump' | 'door' | 'zoom'
type MovementSfxState = 'idle' | 'walk' | 'run'

const SFX_URLS: Record<SfxKey, string> = {
  walk: '/audio/sfx/jalan.mp3',
  run: '/audio/sfx/berlari.mp3',
  jump: '/audio/sfx/lompat.mp3',
  door: '/audio/sfx/buka-pintu.mp3',
  zoom: '/audio/sfx/zoom.mp3',
}

class MuseumAudioEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private muted = false
  private listeners = new Set<AudioListener>()
  private lastHoverTime = 0
  private lastJumpTime = 0
  private lastZoomTime = 0
  private lastDoorTime = 0
  private lastLatchTime = 0
  private lastCreakTime = 0
  private lastThudTime = 0
  private activeCreak: {
    osc: OscillatorNode
    lfo: OscillatorNode
    gain: GainNode
  } | null = null

  private sfxBuffers = new Map<SfxKey, AudioBuffer>()
  private sfxLoading = new Map<SfxKey, Promise<AudioBuffer | null>>()
  private preloaded = false

  private currentMovementState: MovementSfxState = 'idle'
  private movementGen = 0
  private activeMovement: {
    state: 'walk' | 'run'
    source: AudioBufferSourceNode
    gain: GainNode
  } | null = null

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('blur', () => this.setMovementSfx('idle'))
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          this.setMovementSfx('idle')
          if (this.ctx && this.ctx.state === 'running') {
            void this.ctx.suspend().catch(() => {})
          }
        } else if (document.visibilityState === 'visible') {
          if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
            void this.ctx.resume().catch(() => {})
          }
        }
      })
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = this.muted ? 0 : 1
      this.masterGain.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  /** Membuka kunci AudioContext peramban secara sah pada klik pertama */
  public unlock(): void {
    const ctx = this.ensureContext()
    if (ctx && !this.preloaded) {
      this.preloaded = true
      ;(Object.keys(SFX_URLS) as SfxKey[]).forEach((key) => {
        void this.loadSfxBuffer(key)
      })
    }
  }

  private async loadSfxBuffer(key: SfxKey): Promise<AudioBuffer | null> {
    const cached = this.sfxBuffers.get(key)
    if (cached) return cached

    const inFlight = this.sfxLoading.get(key)
    if (inFlight) return inFlight

    const ctx = this.ensureContext()
    if (!ctx) return null

    const promise = fetch(SFX_URLS[key])
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.arrayBuffer()
      })
      .then((buf) => ctx.decodeAudioData(buf))
      .then((decoded) => {
        this.sfxBuffers.set(key, decoded)
        return decoded
      })
      .catch(() => null)
      .finally(() => {
        this.sfxLoading.delete(key)
      })

    this.sfxLoading.set(key, promise)
    return promise
  }

  private playOneShotBuffer(key: SfxKey, volume: number): boolean {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return false
    const buffer = this.sfxBuffers.get(key)
    if (!buffer) {
      void this.loadSfxBuffer(key)
      return false
    }

    const now = ctx.currentTime
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(volume, now)
    source.connect(gain)
    gain.connect(this.masterGain)
    source.start(now)
    return true
  }

  public isMuted(): boolean {
    return this.muted
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted
    if (nextMuted) {
      this.setMovementSfx('idle')
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setTargetAtTime(nextMuted ? 0 : 1, now, 0.08)
    }
    this.listeners.forEach((fn) => fn(this.muted))
  }

  public toggleMute(): boolean {
    this.ensureContext()
    this.setMuted(!this.muted)
    return this.muted
  }

  public subscribe(listener: AudioListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /** BGM dinonaktifkan sesuai revisi (hanya SFX yang tetap aktif) */
  public startBgm(): void {
    /* BGM removed; SFX only */
  }

  public stopBgm(): void {
    /* BGM removed; SFX only */
  }

  /** SFX: Hover pintu atau bingkai pameran */
  public playHover(): void {
    const nowMs = performance.now()
    if (nowMs - this.lastHoverTime < 110) return
    this.lastHoverTime = nowMs

    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(760, now)
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.065)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.035, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)

    osc.connect(gain)
    gain.connect(this.masterGain)

    osc.start(now)
    osc.stop(now + 0.09)
  }

  /** SFX: Klik tombol UI / lanjut intro */
  public playUiClick(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(480, now)
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.055)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.075, now + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07)

    osc.connect(gain)
    gain.connect(this.masterGain)

    osc.start(now)
    osc.stop(now + 0.08)
  }

  /** SFX: Langkah kaki berjalan / berlari (looping responsif tanpa overlap) */
  public setMovementSfx(state: MovementSfxState): void {
    const targetState: MovementSfxState = this.muted ? 'idle' : state
    if (targetState === this.currentMovementState) return

    this.currentMovementState = targetState
    const gen = ++this.movementGen

    if (this.activeMovement) {
      const { source, gain } = this.activeMovement
      this.activeMovement = null
      if (this.ctx) {
        const now = this.ctx.currentTime
        gain.gain.cancelScheduledValues(now)
        gain.gain.setValueAtTime(gain.gain.value, now)
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.08)
        window.setTimeout(() => {
          try {
            source.stop()
          } catch {
            // ignore already stopped
          }
          try {
            source.disconnect()
            gain.disconnect()
          } catch {
            // ignore
          }
        }, 95)
      } else {
        try {
          source.stop()
          source.disconnect()
          gain.disconnect()
        } catch {
          // ignore
        }
      }
    }

    if (targetState === 'idle') return

    const volume = targetState === 'run' ? 0.38 : 0.32
    void this.loadSfxBuffer(targetState).then((buffer) => {
      if (!buffer || gen !== this.movementGen || this.muted) return
      const ctx = this.ensureContext()
      if (!ctx || !this.masterGain) return

      const now = ctx.currentTime
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(volume, now + 0.05)

      source.connect(gain)
      gain.connect(this.masterGain)
      source.start(now)

      this.activeMovement = { state: targetState, source, gain }
    })
  }

  /** SFX: Melompat */
  public playJump(): void {
    const nowMs = performance.now()
    if (nowMs - this.lastJumpTime < 180) return
    this.lastJumpTime = nowMs

    if (!this.playOneShotBuffer('jump', 0.5)) {
      void this.loadSfxBuffer('jump').then((buffer) => {
        if (!buffer || this.muted) return
        this.playOneShotBuffer('jump', 0.5)
      })
    }
  }

  /** SFX: Zoom in kamera saat mengetuk/memilih bingkai pameran */
  public playZoom(): void {
    const nowMs = performance.now()
    if (nowMs - this.lastZoomTime < 240) return
    this.lastZoomTime = nowMs

    if (!this.playOneShotBuffer('zoom', 0.45)) {
      void this.loadSfxBuffer('zoom').then((buffer) => {
        if (!buffer || this.muted) return
        this.playOneShotBuffer('zoom', 0.45)
      })
    }
  }

  /** SFX: Kait/gagang pintu terlepas sebelum daun pintu berayun (bunyi klek ganda yang jelas) */
  public playDoorLatch(): void {
    const nowMs = performance.now()
    if (nowMs - this.lastLatchTime < 180) return
    this.lastLatchTime = nowMs

    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return

    const now = ctx.currentTime
    // Ketukan 1: gagang diputar; Ketukan 2: lidah kunci terlepas
    const taps = [
      { offset: 0, startFreq: 420, endFreq: 180, peak: 0.11, dur: 0.05 },
      { offset: 0.075, startFreq: 680, endFreq: 240, peak: 0.09, dur: 0.055 },
    ]
    for (const tap of taps) {
      const start = now + tap.offset
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(tap.startFreq, start)
      osc.frequency.exponentialRampToValueAtTime(tap.endFreq, start + tap.dur)

      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.linearRampToValueAtTime(tap.peak, start + 0.006)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + tap.dur + 0.015)

      osc.connect(gain)
      gain.connect(this.masterGain)
      osc.start(start)
      osc.stop(start + tap.dur + 0.025)
    }
  }

  /** Hentikan derit pintu secara halus saat transisi dibatalkan */
  public stopDoorCreak(): void {
    if (!this.activeCreak) return
    const { osc, lfo, gain } = this.activeCreak
    this.activeCreak = null
    const ctx = this.ctx
    if (ctx) {
      const now = ctx.currentTime
      gain.gain.cancelScheduledValues(now)
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)
      window.setTimeout(() => {
        try {
          osc.stop()
          lfo.stop()
          osc.disconnect()
          lfo.disconnect()
          gain.disconnect()
        } catch {
          // ignore already stopped
        }
      }, 95)
    } else {
      try {
        osc.stop()
        lfo.stop()
      } catch {
        // ignore
      }
    }
  }

  /** SFX: Derit kayu & engsel kuningan saat daun pintu berat berayun perlahan */
  public playDoorCreak(durationSec = 1.85): void {
    const nowMs = performance.now()
    if (nowMs - this.lastCreakTime < 300) return
    this.lastCreakTime = nowMs

    this.stopDoorCreak()

    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return

    const now = ctx.currentTime
    const dur = Math.max(0.4, durationSec)

    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(108, now)
    osc.frequency.linearRampToValueAtTime(142, now + dur * 0.42)
    osc.frequency.linearRampToValueAtTime(96, now + dur)

    // Modulasi LFO pelan untuk tekstur derit engsel organik
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.type = 'sine'
    lfo.frequency.setValueAtTime(6.5, now)
    lfoGain.gain.setValueAtTime(14, now)
    lfo.connect(lfoGain)
    lfoGain.connect(osc.frequency)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(380, now)
    filter.frequency.linearRampToValueAtTime(520, now + dur * 0.5)
    filter.frequency.linearRampToValueAtTime(320, now + dur)
    filter.Q.value = 3.2

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.042, now + 0.18)
    gain.gain.setValueAtTime(0.036, now + dur * 0.72)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)

    osc.start(now)
    lfo.start(now)
    osc.stop(now + dur + 0.04)
    lfo.stop(now + dur + 0.04)

    this.activeCreak = { osc, lfo, gain }
    window.setTimeout(() => {
      if (this.activeCreak?.osc === osc) {
        this.activeCreak = null
      }
    }, (dur + 0.08) * 1000)
  }

  /** SFX: Dentum lembut berbobot saat daun pintu selesai terbuka penuh atau tertutup */
  public playDoorStopThud(): void {
    const nowMs = performance.now()
    if (nowMs - this.lastThudTime < 180) return
    this.lastThudTime = nowMs

    this.stopDoorCreak()

    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(115, now)
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.16)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.16, now + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.24)
  }

  /** SFX: Masuk atau keluar pintu ruangan sub-bab */
  public playDoorTransition(): void {
    const nowMs = performance.now()
    if (nowMs - this.lastDoorTime < 250) return
    this.lastDoorTime = nowMs

    if (this.playOneShotBuffer('door', 0.6)) return

    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return

    const now = ctx.currentTime

    // 1. Soft filtered whoosh
    const bufferSize = Math.floor(ctx.sampleRate * 0.45)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI)
    }

    const noise = ctx.createBufferSource()
    noise.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(280, now)
    filter.frequency.exponentialRampToValueAtTime(920, now + 0.22)
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.44)
    filter.Q.value = 1.2

    const noiseGain = ctx.createGain()
    noiseGain.gain.setValueAtTime(0.001, now)
    noiseGain.gain.linearRampToValueAtTime(0.09, now + 0.14)
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45)

    noise.connect(filter)
    filter.connect(noiseGain)
    noiseGain.connect(this.masterGain)
    noise.start(now)

    // 2. Warm transition chime
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(523.25, now + 0.05) // C5
    osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.25) // E5

    oscGain.gain.setValueAtTime(0.0001, now + 0.05)
    oscGain.gain.linearRampToValueAtTime(0.06, now + 0.1)
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)

    osc.connect(oscGain)
    oscGain.connect(this.masterGain)
    osc.start(now + 0.05)
    osc.stop(now + 0.52)
  }

  /** SFX: Membuka modal informasi arsip/tokoh */
  public playModalOpen(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return

    const now = ctx.currentTime
    const notes = [587.33, 880.0] // D5 -> A5

    notes.forEach((freq, i) => {
      const start = now + i * 0.075
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, start)

      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.linearRampToValueAtTime(0.065, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.32)

      osc.connect(gain)
      gain.connect(this.masterGain!)
      osc.start(start)
      osc.stop(start + 0.35)
    })
  }

  /** SFX: Menutup modal informasi arsip/tokoh */
  public playModalClose(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(659.25, now)
    osc.frequency.exponentialRampToValueAtTime(440.0, now + 0.14)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.05, now + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.2)
  }
}

export const museumAudio = new MuseumAudioEngine()
