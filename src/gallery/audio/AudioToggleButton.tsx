import { useEffect, useState } from 'react'
import { museumAudio } from './MuseumAudioEngine'

/**
 * Tombol Mute / Unmute SFX bergaya Navy & Gold
 */
export function AudioToggleButton() {
  const [muted, setMuted] = useState(() => museumAudio.isMuted())

  useEffect(() => {
    return museumAudio.subscribe(setMuted)
  }, [])

  const handleToggle = () => {
    const nextMuted = museumAudio.toggleMute()
    if (!nextMuted) {
      museumAudio.playUiClick()
    }
  }

  return (
    <button
      type="button"
      className="gr-audio-toggle-btn"
      onClick={handleToggle}
      title={muted ? 'Nyalakan Efek Suara' : 'Matikan Efek Suara'}
      aria-label={muted ? 'Nyalakan efek suara' : 'Matikan efek suara'}
      aria-pressed={!muted}
      style={{
        position: 'fixed',
        top: 'max(14px, env(safe-area-inset-top))',
        right: 'max(14px, env(safe-area-inset-right))',
        zIndex: 92,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '44px',
        height: '44px',
        padding: 0,
        borderRadius: '50%',
        background: 'rgba(10, 14, 23, 0.88)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        border: muted
          ? '1px solid rgba(148, 163, 184, 0.4)'
          : '1px solid rgba(212, 175, 55, 0.55)',
        color: muted ? '#94a3b8' : '#ffd700',
        cursor: 'pointer',
        boxShadow: '0 6px 20px rgba(0, 0, 0, 0.4)',
        transition: 'all 0.2s ease',
      }}
    >
      {muted ? (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <line x1="23" y1="9" x2="17" y2="15" />
          <line x1="17" y1="9" x2="23" y2="15" />
        </svg>
      ) : (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        </svg>
      )}
    </button>
  )
}
