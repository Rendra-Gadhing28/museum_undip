/**
 * Sembunyikan/tampilkan seluruh bilah kontrol UI (Zona, Layar Penuh, Suara, TTS, dll)
 * dengan satu class di <html>, persist ke localStorage.
 * Seleksi elemen yang ikut tersembunyi didefinisikan di index.css (.gr-ui-hidden ...).
 */

const STORAGE_KEY = 'undip_hide_ui'
const HIDDEN_CLASS = 'gr-ui-hidden'

export function isUiHidden(): boolean {
  return document.documentElement.classList.contains(HIDDEN_CLASS)
}

export function setUiHidden(hidden: boolean): void {
  document.documentElement.classList.toggle(HIDDEN_CLASS, hidden)
  window.localStorage.setItem(STORAGE_KEY, hidden ? '1' : '0')
}

export function toggleUiHidden(): boolean {
  const next = !isUiHidden()
  setUiHidden(next)
  return next
}

/** Panggil sekali sebelum React render agar pilihan tersimpan langsung berlaku. */
export function initHideUi(): void {
  if (window.localStorage.getItem(STORAGE_KEY) === '1') {
    document.documentElement.classList.add(HIDDEN_CLASS)
  }
}
