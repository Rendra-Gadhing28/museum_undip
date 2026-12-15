# Phase 01 — Movable & Adjustable Object Inventory: Room 2 (`penegerian-soekarno`)

**Mode:** READ-ONLY

---

## 1. Objek `Movable` (Boleh Ditempatkan Ulang / Dirotasi) `[TERVERIFIKASI]`

| ID / Nama | Posisi Saat Ini `(x, y, z)` | Jenis | Alasan Klasifikasi `Movable` | Batas Aman Penataan |
| --- | --- | --- | --- | --- |
| 2x `Bench` | `(-6.2, 0, 6.6)` & `(-6.2, 0, -8.6)` | Furnitur duduk pengunjung | Tidak memiliki konteks historis spesifik dan tidak dirujuk oleh `roomShots.ts`. | Tetap di dalam `bounds` (`X ∈ [-10.1, +10.1]`), di luar Circulation Boundary, tidak menghalangi vitrine atau patung. |
| `carpetCrimson` & Gold Borders | `(0, 0.012..0.015, 0.5)` | Dekorasi lantai (`3.4m x 22.5m`) | Elemen visual penuntun lantai datar, tidak memengaruhi collider. | Menjaga sumbu lurus ke `DiponegoroStatue`. |

---

## 2. Objek `Adjustable` (Boleh Disesuaikan Intensitas / Arah / Materialnya) `[TERVERIFIKASI]`

| ID / Nama | Lokasi Saat Ini | Jenis | Alasan Klasifikasi `Adjustable` | Batas Aman Penyesuaian |
| --- | --- | --- | --- | --- |
| `SubRoomLighting` (`variant="slate-gallery"`) | Global + 3 `pointLight` di `[0, 6.2, ±7.84/0]` | Pencahayaan utama | Boleh disesuaikan intensitas/warna hangat heritage agar `DiponegoroStatue` & relung belakang terbaca dari kaca aula. | Jangan menambah shadow caster berlebih (`0` di Medium/Low; maks `1` terarah di High bila perlu, sesuai Aturan Mutlak #3). |
| `ParallelDecorativeLights` (`regal-lantern`) & 12 `HeritageWallSconce` | Plafon & pilaster dinding | Pencahayaan dekoratif | Boleh disesuaikan emissive/intensitas agar konsisten dari aula ke interior. | Nonaktif/ringan di Low/Mobile. |
| Track Canisters & Cove Gold Strips | `y = 5.85..6.72 m` | Aksen plafon | Boleh disesuaikan intensitas emissive. | Tetap mempertahankan warna heritage tanpa mengubah warna asli patung/dokumen secara menyesatkan. |
