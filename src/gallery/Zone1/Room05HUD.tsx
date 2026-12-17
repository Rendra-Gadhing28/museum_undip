import './room05Hud.css'

export type Room05Theme = 'dark' | 'light'

interface Room05HUDProps {
  roomNumber?: string
  roomTitle?: string
  theme?: Room05Theme
  isLowQuality?: boolean
  isMobile?: boolean
  loadingProgress?: number | null
  loadError?: string | null
  onRetryLoad?: () => void
  onExitRoom: () => void
}

/**
 * Room05HUD — Top Bar Glassmorphism tunggal yang dipakai ulang untuk seluruh ruangan (Ruang 1–5).
 * Menyediakan tombol kembali ke Aula Utama, judul ruangan, serta status muat opsional.
 */
export function Room05HUD({
  roomNumber = 'Ruang 5',
  roomTitle = 'Muladi Dome',
  theme = 'dark',
  isLowQuality = false,
  isMobile = false,
  loadingProgress = null,
  loadError = null,
  onRetryLoad,
  onExitRoom,
}: Room05HUDProps) {
  const noBlurClass = isLowQuality || isMobile ? ' r5-no-blur' : ''

  return (
    <div className={`r5-ui-root${noBlurClass}`} data-theme={theme}>
      {/* Top Bar */}
      <header className="r5-topbar" aria-label={`Navigasi ${roomNumber}`}>
        <button
          type="button"
          className="r5-topbar-back"
          onClick={onExitRoom}
          aria-label="Kembali ke Aula Utama"
        >
          <span aria-hidden="true">←</span>
          <span>Kembali ke Aula Utama</span>
        </button>
        <span className="r5-topbar-title">
          {roomNumber} <span className="r5-topbar-dot" aria-hidden="true">·</span> {roomTitle}
        </span>
        {loadingProgress !== null && !loadError && (
          <span style={{ fontSize: '0.78rem', color: '#facc15', fontWeight: 500, marginLeft: '6px' }}>
            • Memuat {loadingProgress}%
          </span>
        )}
        {loadError && onRetryLoad && (
          <button
            type="button"
            onClick={onRetryLoad}
            style={{
              background: 'rgba(239, 68, 68, 0.2)',
              border: '1px solid #ef4444',
              color: '#fca5a5',
              borderRadius: '999px',
              padding: '3px 10px',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
              marginLeft: '6px',
            }}
          >
            Coba Lagi
          </button>
        )}
      </header>
    </div>
  )
}
