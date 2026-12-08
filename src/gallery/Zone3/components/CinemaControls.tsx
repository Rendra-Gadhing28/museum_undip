import { useState } from 'react'
import {
  HERITAGE_TIMELINE_ENTRIES,
  TIMELINE_PERIOD_GROUPS,
  type TimelinePeriodEntry,
} from '../data/heritageTimeline'
import type { VideoPlaybackState } from './CurvedProjectionScreen'

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

interface CinemaControlsProps {
  playback: VideoPlaybackState
  onCommand: (action: 'play' | 'pause' | 'restart' | 'seek' | 'mute' | 'unmute', value?: number) => void
  onOpenKiosk: () => void
  hidden?: boolean
}

/**
 * On-Demand Theater Playback Control Dock (Play / Pause / Resume / Restart / Progress / Mute)
 */
export function CinemaControls({
  playback,
  onCommand,
  onOpenKiosk,
  hidden = false,
}: CinemaControlsProps) {
  if (hidden) return null

  const { isPlaying, isMuted, currentTime, duration, hasStarted, hasError } = playback
  const safeDuration = duration > 0 ? duration : 1

  return (
    <div className="z3-cinema-dock" role="region" aria-label="Kontrol Teater Kurasi Zona 3">
      <div className="z3-cinema-controls-row">
        <button
          type="button"
          className="z3-cinema-btn z3-cinema-btn-primary"
          onClick={() => onCommand(isPlaying ? 'pause' : 'play')}
        >
          {isPlaying ? 'Pause' : hasStarted ? 'Resume' : 'Play Film'}
        </button>

        <button
          type="button"
          className="z3-cinema-btn"
          onClick={() => onCommand('restart')}
          title="Putar ulang dari awal"
        >
          Restart
        </button>

        <div className="z3-cinema-progress-wrap">
          <input
            type="range"
            min={0}
            max={safeDuration}
            step={0.5}
            value={Math.min(currentTime, safeDuration)}
            onChange={(e) => onCommand('seek', Number(e.target.value))}
            aria-label="Progres pemutaran video"
            className="z3-cinema-slider"
            disabled={!hasStarted || hasError}
          />
          <span className="z3-cinema-time">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>

        <button
          type="button"
          className="z3-cinema-btn"
          onClick={() => onCommand(isMuted ? 'unmute' : 'mute')}
          title={isMuted ? 'Aktifkan suara' : 'Bisukan suara'}
        >
          {isMuted ? 'Unmute' : 'Mute'}
        </button>

        <button
          type="button"
          className="z3-cinema-btn z3-cinema-btn-kiosk"
          onClick={onOpenKiosk}
        >
          Interactive Kiosk
        </button>
      </div>

      {hasError && (
        <p className="z3-cinema-fallback-msg">
          Pemutaran video tidak tersedia di browser ini. Gunakan Kiosk Interaktif untuk menjelajahi arsip sejarah.
        </p>
      )}
    </div>
  )
}

interface HeritageKioskModalProps {
  isOpen: boolean
  initialPeriod: '1956–1961' | '1962–1979' | '1980–1995'
  onClose: () => void
  onSelectEntry: (entry: TimelinePeriodEntry) => void
}

/**
 * Interactive Heritage Kiosk & Timeline Explorer Modal
 * Allows visitors to select historical periods and inspect verified UNDIP milestones.
 */
export function HeritageKioskModal({
  isOpen,
  initialPeriod,
  onClose,
  onSelectEntry,
}: HeritageKioskModalProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<'1956–1961' | '1962–1979' | '1980–1995'>(
    initialPeriod,
  )

  if (!isOpen) return null

  const activeGroup = TIMELINE_PERIOD_GROUPS.find((g) => g.id === selectedPeriod) ?? TIMELINE_PERIOD_GROUPS[0]
  const filteredEntries = HERITAGE_TIMELINE_ENTRIES.filter((e) => e.periodGroup === selectedPeriod)

  return (
    <div className="z3-kiosk-backdrop" role="dialog" aria-modal="true" aria-label="Interactive Heritage Kiosk">
      <div className="z3-kiosk-modal">
        <header className="z3-kiosk-head">
          <div>
            <span className="z3-kiosk-tag">INTERACTIVE HERITAGE KIOSK • ZONA 3</span>
            <h2 className="z3-kiosk-title">Eksplorasi Linimasa Sejarah Universitas Diponegoro</h2>
          </div>
          <button type="button" className="z3-kiosk-close" onClick={onClose} aria-label="Tutup kiosk">
            ×
          </button>
        </header>

        <div className="z3-kiosk-tabs">
          {TIMELINE_PERIOD_GROUPS.map((group) => (
            <button
              key={group.id}
              type="button"
              className={`z3-kiosk-tab ${selectedPeriod === group.id ? 'is-active' : ''}`}
              onClick={() => setSelectedPeriod(group.id)}
            >
              {group.label}
            </button>
          ))}
        </div>

        <p className="z3-kiosk-summary">{activeGroup.summary}</p>

        <div className="z3-kiosk-grid">
          {filteredEntries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className="z3-kiosk-card"
              onClick={() => {
                onSelectEntry(entry)
                onClose()
              }}
            >
              <span className="z3-kiosk-year">{entry.year}</span>
              <strong className="z3-kiosk-card-title">{entry.title}</strong>
              <p className="z3-kiosk-card-desc">{entry.description}</p>
              <span className="z3-kiosk-card-src">Sumber: {entry.source}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
