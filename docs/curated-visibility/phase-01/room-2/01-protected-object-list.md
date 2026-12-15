# Phase 01 — Protected Object List: Room 2 (`penegerian-soekarno`)

**Mode:** READ-ONLY

---

## Daftar Objek `Protected` `[TERVERIFIKASI]`

| ID / Nama | Posisi Saat Ini `(x, y, z)` | Alasan Perlindungan (Historis / Narasi / Kode) | Batas Gerak yang Masih Aman |
| --- | --- | --- | --- |
| `DiponegoroStatue` (`artwork-diponegoro-center`) | `(0, 0, -12.65)` | **Artefak Utama & Dependensi Kode:** Patung Pangeran Diponegoro sebagai simbol patriotisme ruang; dirujuk `roomShots.ts` (`R2-S01`, `R2-S05`, `R2-S06`). | Tetap di sumbu tengah depan `MonumentalRecessedPortal` (tidak digeser). |
| `RoomIntroBoard` (`penegerian-soekarno`) | `(0, 3.55, -13.69)` | **Identitas Ruang:** Menempel di dalam `MonumentalRecessedPortal`. | Tetap di relung belakang menghadap `+Z`. |
| `GabledArchivalVitrine` (Kiri) | `(-6.2, 0, -2.0)` | **Artefak Arsip & Dependensi Kode:** Menyimpan naskah pidato Bung Karno & dekrit; dirujuk `roomShots.ts` (`R2-S02`, `R2-S03`). | Tidak digeser agar target kamera tur & akses 360° aman. |
| `GabledArchivalVitrine` (Kanan) | `(6.2, 0, -2.0)` | **Artefak Arsip & Dependensi Kode:** Pasangan etalase kanan; dirujuk `roomShots.ts` (`R2-S04`). | Tetap simetris di `x = +6.2` agar koridor tengah & sisi kanan bebas. |
| `InteractiveAudiovisualKiosk` (`archives-soekarno-1960`) | `(6.2, 0, 6.6)` | **Artefak Interaktif & Dependensi Kode:** Kios pidato Presiden Soekarno 9 Jan 1960; dirujuk `roomShots.ts` (`R2-S04`). | Tetap di `[6.2, 0, 6.6]`, `ry = -π/5`. |
| 4x Side Value Panels (Boiserie) | `(±10.92, 3.15, ±4.8)` | **Urutan Nilai & Kronologi:** Kejujuran & Keberanian, Keadilan & Pengabdian, Amanat 9 Jan 1960, Penegerian 1960–61. | Tetap menempel di dinding kiri/kanan. |
