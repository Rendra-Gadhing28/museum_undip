import './room05Hud.css'

export type Room05Theme = 'dark' | 'light'

interface Room05HUDProps {
  theme: Room05Theme
  isLowQuality?: boolean
  isMobile?: boolean
  onToggleTheme: () => void
  onResetCamera: () => void
  onExitRoom: () => void
}

/**
 * Room05HUD — Overlay Glassmorphism khusus Ruang 5 (Muladi Dome).
 * Menyediakan Top Bar minimalis dan Bottom Dock dengan Toggle Tema Dark/Light,
 * Reset Kamera, serta slot Prev/Next hotspot (disabled hingga aksi disetujui).
 */
export function Room05HUD({
  theme,
  isLowQuality = false,
  isMobile = false,
  onToggleTheme,
  onResetCamera,
  onExitRoom,
}: Room05HUDProps) {
  const noBlurClass = isLowQuality || isMobile ? ' r5-no-blur' : ''

  return (
    <div className={`r5-ui-root${noBlurClass}`} data-theme={theme}>
      {/* Top Bar */}
      <header className="r5-topbar" aria-label="Navigasi Ruang 5">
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
          Ruang 5 <span className="r5-topbar-dot" aria-hidden="true">·</span> Muladi Dome
        </span>
      </header>

      {/* Bottom Dock */}
      <nav className="r5-dock" aria-label="Kontrol Cepat Ruang 5">
        <button
          type="button"
          className="r5-dock-btn"
          disabled
          aria-disabled="true"
          title="Hotspot sebelumnya (segera hadir)"
          aria-label="Hotspot sebelumnya"
        >
          <span aria-hidden="true">‹</span>
          <span className="r5-dock-label">Prev</span>
        </button>

        <button
          type="button"
          className="r5-dock-btn"
          disabled
          aria-disabled="true"
          title="Hotspot berikutnya (segera hadir)"
          aria-label="Hotspot berikutnya"
        >
          <span className="r5-dock-label">Next</span>
          <span aria-hidden="true">›</span>
        </button>

        <span className="r5-dock-divider" aria-hidden="true" />

        <button
          type="button"
          className="r5-dock-btn"
          onClick={onResetCamera}
          title="Reset posisi kamera"
          aria-label="Reset kamera"
        >
          <span aria-hidden="true">↺</span>
          <span className="r5-dock-label">Reset</span>
        </button>

        <button
          type="button"
          className="r5-dock-btn"
          onClick={onToggleTheme}
          aria-pressed={theme === 'light'}
          title={theme === 'dark' ? 'Ubah ke Light Mode' : 'Ubah ke Dark Mode'}
          aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
        >
          <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
          <span className="r5-dock-label">{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </nav>
    </div>
  )
}
