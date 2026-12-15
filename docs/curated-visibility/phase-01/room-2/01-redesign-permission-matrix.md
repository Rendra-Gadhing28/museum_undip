# Phase 01 — Redesign Permission Matrix: Room 2 (`penegerian-soekarno`)

**Mode:** READ-ONLY

---

| Objek | Kelas | Boleh Geser? | Boleh Rotasi? | Boleh Skala? | Boleh Ganti Material? | Syarat |
| --- | --- | --- | --- | --- | --- | --- |
| Volume Ruangan (`22m x 28m x 6.8m`) | `Locked` | Tidak | Tidak | Tidak | Tidak | Aturan Mutlak #1. |
| Dinding, Wainscoting, 12 Pilasters, Plafon 7 Rusuk, `MonumentalRecessedPortal` | `Locked` | Tidak | Tidak | Tidak | Tidak | Struktur utama; kecuali *cutout* bukaan pintu `3.10m x 4.80m` pada dinding depan `z=+14.0m` bila disetujui. |
| `PortalDoor` (`exit-to-base-zone-02` & Base Zone `penegerian-soekarno`) | `Locked` (Vista Bay: `Adjust`) | Tidak | Tidak | Tidak | Tidak | Posisi/ukuran dikunci; *Vista Bay* `room02` wajib dimatikan saat *Hybrid Adaptive Visibility* aktif. |
| `DiponegoroStatue` (`artwork-diponegoro-center`) | `Protected` | Tidak | Tidak | Tidak | Tidak | Terikat `roomShots.ts` (`R2-S01`, `R2-S05`, `R2-S06`) dan sumbu focal heritage. |
| `RoomIntroBoard` (`penegerian-soekarno`) | `Protected` | Tidak | Tidak | Tidak | Tidak | Menempel di dalam `MonumentalRecessedPortal`. |
| 2x `GabledArchivalVitrine` | `Protected` | Tidak | Tidak | Tidak | Tidak | Terikat `roomShots.ts` (`R2-S02`..`R2-S04`). |
| `InteractiveAudiovisualKiosk` | `Protected` | Tidak | Tidak | Tidak | Tidak | Terikat `roomShots.ts` (`R2-S04`) & narasi 1960. |
| 4x Side Value Panels (Boiserie) | `Protected` | Tidak | Tidak | Tidak | Tidak | Urutan nilai & kronologi 1960–61 terjaga. |
| 2x `Bench` | `Movable` | **Tidak (Dikunci user)** | Tidak | Tidak | Tidak | Dikunci user (Phase 01): isi ruangan tetap tanpa digeser. |
| `carpetCrimson` & Gold Borders | `Movable` | Ya | Tidak | Ya | Tidak | Menjaga sumbu lurus tanpa mengganggu sirkulasi. |
| `SubRoomLighting`, `ParallelDecorativeLights`, Sconce | `Adjustable` | Tidak | Tidak | N/A | Ya (intensitas/suhu warna) | Mendukung suasana hangat heritage tanpa mengubah warna asli koleksi secara menyesatkan; jaga batas shadow caster. |

---

## Keputusan Terkunci Phase 01 (Disetujui User)
1. Bukaan (*cutout*) pintu `3.10m x 4.80m` pada dinding depan `GalleryRoom02` (`z = +14.0m`): **disetujui**.
2. Seluruh isi ruangan Room 2 (termasuk 2x `Bench`): **tetap di tempatnya tanpa digeser**.
