import { useEffect, useState } from 'react'

const TTS_ENABLED_KEY = 'undip_tts_accessibility_enabled'
const TTS_RATE_KEY = 'undip_tts_accessibility_rate'

export interface TTSSnapshot {
  isSupported: boolean
  isEnabled: boolean
  isSpeaking: boolean
  rate: number
}

export interface SpeakOptions {
  force?: boolean
  audioId?: string
}

type TTSListener = (snapshot: TTSSnapshot) => void

function readStoredRate(): number {
  try {
    if (typeof window === 'undefined') return 1.0
    const parsed = Number(window.localStorage.getItem(TTS_RATE_KEY))
    return Number.isFinite(parsed) && parsed >= 0.7 && parsed <= 1.5 ? parsed : 1.0
  } catch {
    return 1.0
  }
}

function splitIntoChunks(text: string, maxLen = 180): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (!cleaned) return []

  const sentences = cleaned.split(/(?<=[.!?])\s+/)
  const chunks: string[] = []
  let buffer = ''

  for (const sentence of sentences) {
    if (buffer.length + sentence.length + 1 <= maxLen) {
      buffer = buffer ? `${buffer} ${sentence}` : sentence
    } else {
      if (buffer) chunks.push(buffer)
      if (sentence.length <= maxLen) {
        buffer = sentence
      } else {
        const parts = sentence.split(/(?<=,)\s+/)
        let sub = ''
        for (const p of parts) {
          if (sub.length + p.length + 1 <= maxLen) {
            sub = sub ? `${sub} ${p}` : p
          } else {
            if (sub) chunks.push(sub)
            if (p.length <= maxLen) {
              sub = p
            } else {
              // Split oversized comma-less clause by words so Web Speech API never stalls
              const words = p.split(' ')
              let wordBuf = ''
              for (const w of words) {
                if (wordBuf.length + w.length + 1 <= maxLen) {
                  wordBuf = wordBuf ? `${wordBuf} ${w}` : w
                } else {
                  if (wordBuf) chunks.push(wordBuf)
                  wordBuf = w
                }
              }
              sub = wordBuf
            }
          }
        }
        buffer = sub
      }
    }
  }
  if (buffer) chunks.push(buffer)
  return chunks
}

class MuseumTTSEngine {
  private isEnabled = false
  private isSpeaking = false
  private rate = readStoredRate()
  private listeners = new Set<TTSListener>()
  private preferredVoice: SpeechSynthesisVoice | null = null
  private queueId = 0
  private currentAudio: HTMLAudioElement | null = null
  private prefetchedUrls = new Set<string>()

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.pickIndonesianVoice()
      window.speechSynthesis.addEventListener('voiceschanged', this.pickIndonesianVoice)
    }
  }

  private pickIndonesianVoice = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const voices = window.speechSynthesis.getVoices()
    if (!voices.length) return
    this.preferredVoice =
      voices.find((v) => v.lang.toLowerCase() === 'id-id') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('id')) ??
      null
  }

  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      (typeof Audio !== 'undefined' || 'speechSynthesis' in window)
    )
  }

  getSnapshot(): TTSSnapshot {
    return {
      isSupported: this.isSupported(),
      isEnabled: this.isEnabled,
      isSpeaking: this.isSpeaking,
      rate: this.rate,
    }
  }

  private emit() {
    const snap = this.getSnapshot()
    this.listeners.forEach((fn) => fn(snap))
  }

  subscribe(listener: TTSListener): () => void {
    this.listeners.add(listener)
    listener(this.getSnapshot())
    return () => {
      this.listeners.delete(listener)
    }
  }

  setEnabled(next: boolean, _announce = false) {
    this.isEnabled = next
    try {
      window.localStorage.setItem(TTS_ENABLED_KEY, String(next))
    } catch {
      // Ignore storage errors
    }

    if (!next) {
      this.stop()
    }
    this.emit()
  }

  toggleEnabled(): boolean {
    const next = !this.isEnabled
    this.setEnabled(next, false)
    return next
  }

  setRate(nextRate: number) {
    this.rate = Math.max(0.75, Math.min(1.5, nextRate))
    if (this.currentAudio) {
      this.currentAudio.playbackRate = this.rate
    }
    try {
      window.localStorage.setItem(TTS_RATE_KEY, String(this.rate))
    } catch {
      // Ignore storage errors
    }
    this.emit()
  }

  stop() {
    this.queueId += 1
    if (this.currentAudio) {
      this.currentAudio.onended = null
      this.currentAudio.onerror = null
      this.currentAudio.pause()
      this.currentAudio.currentTime = 0
      this.currentAudio = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    if (this.isSpeaking) {
      this.isSpeaking = false
      this.emit()
    }
  }

  private speakViaWebSpeech(text: string, expectedQueueId: number) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.isSpeaking = false
      this.emit()
      return
    }

    const chunks = splitIntoChunks(text)
    if (!chunks.length) {
      this.isSpeaking = false
      this.emit()
      return
    }

    const speakNext = (index: number) => {
      if (expectedQueueId !== this.queueId) return
      if (index >= chunks.length) {
        this.isSpeaking = false
        this.emit()
        return
      }

      const utterance = new SpeechSynthesisUtterance(chunks[index])
      utterance.lang = 'id-ID'
      utterance.rate = this.rate
      utterance.pitch = 1.0
      if (this.preferredVoice) {
        utterance.voice = this.preferredVoice
      }

      utterance.onend = () => {
        if (expectedQueueId !== this.queueId) return
        speakNext(index + 1)
      }

      utterance.onerror = () => {
        if (expectedQueueId !== this.queueId) return
        this.isSpeaking = false
        this.emit()
      }

      try {
        window.speechSynthesis.resume()
      } catch {
        // Ignore resume errors in browsers that do not support it
      }
      window.speechSynthesis.speak(utterance)
    }

    // Small delay avoids Chromium cancelling the new utterance right after speechSynthesis.cancel()
    window.setTimeout(() => {
      if (expectedQueueId !== this.queueId) return
      speakNext(0)
    }, 40)
  }

  /**
   * Prefetch daftar audioId untuk zona aktif secara on-demand (hanya saat zona dimasuki).
   * Menggunakan <link rel="prefetch"> agar tidak memblokir thread atau AudioContext.
   */
  public prefetchZoneAudio(audioIds: string[]) {
    if (typeof document === 'undefined') return
    for (const id of audioIds) {
      const url = `/audio/tts/${encodeURIComponent(id)}.mp3`
      if (this.prefetchedUrls.has(url)) continue
      this.prefetchedUrls.add(url)
      const link = document.createElement('link')
      link.rel = 'prefetch'
      link.as = 'audio'
      link.href = url
      document.head.appendChild(link)
    }
  }

  speak(text: string, options?: SpeakOptions) {
    if (!this.isSupported()) return
    if (!options?.force && !this.isEnabled) return
    if (!text.trim() && !options?.audioId) return

    this.stop()
    const currentQueueId = this.queueId
    this.isSpeaking = true
    this.emit()

    if (options?.audioId && typeof Audio !== 'undefined') {
      const audio = new Audio(`/audio/tts/${encodeURIComponent(options.audioId)}.mp3`)
      audio.preload = 'none'
      audio.playbackRate = this.rate
      this.currentAudio = audio

      audio.onended = () => {
        if (currentQueueId !== this.queueId) return
        this.currentAudio = null
        this.isSpeaking = false
        this.emit()
      }

      audio.onerror = () => {
        if (currentQueueId !== this.queueId) return
        this.currentAudio = null
        if (text.trim()) {
          this.speakViaWebSpeech(text, currentQueueId)
        } else {
          this.isSpeaking = false
          this.emit()
        }
      }

      audio.play().catch(() => {
        if (currentQueueId !== this.queueId) return
        this.currentAudio = null
        if (text.trim()) {
          this.speakViaWebSpeech(text, currentQueueId)
        } else {
          this.isSpeaking = false
          this.emit()
        }
      })
      return
    }

    this.speakViaWebSpeech(text, currentQueueId)
  }
}

export const ttsEngine = new MuseumTTSEngine()

export function useTTSState(): TTSSnapshot {
  const [snapshot, setSnapshot] = useState<TTSSnapshot>(() => ttsEngine.getSnapshot())

  useEffect(() => {
    return ttsEngine.subscribe(setSnapshot)
  }, [])

  return snapshot
}
