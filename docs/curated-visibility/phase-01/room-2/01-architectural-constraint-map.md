# Phase 01 — Architectural Constraint Map: Room 2 (`penegerian-soekarno`)

**Mode:** READ-ONLY  
**Prasyarat:** Phase 00 Room 2 (`docs/curated-visibility/phase-00/room-2/`).  
**Sistem Koordinat:** Three.js / R3F right-handed, `+Y` atas, satuan **meter (m)**, koordinat lokal `GalleryRoom02` (`[0, 0, 0]`).

---

## 1. Elemen Struktural Terkunci (`Locked`) `[TERVERIFIKASI]`

| Elemen | Koordinat / Dimensi | Alasan Penguncian | Bukti |
| --- | --- | --- | --- |
| Volume Ruangan (`computeSubRoomDimensions`) | `22.0m (X) x 28.0m (Z) x 6.8m (Y)` (`X ∈ [-11, +11]`, `Z ∈ [-14, +14]`) | Aturan Mutlak #1 (*No Architecture Replacement*) | `subRooms.ts:183-202`, `GalleryRoom02.tsx:401-405` |
| Dinding Luar, Wainscoting & 12 Pilasters | `X = ±11.0m`, `Z = ±14.0m`, Wainscoting `y ≤ 1.22m`, Pilasters `Z ∈ {±12, ±7.2, ±2.4}` | Struktur arsitektural utama ruangan | `GalleryRoom02.tsx:517-572` |
| Plafon 7 Rusuk & Cornice | `y = 6.8m`, 7 rusuk melintang `Z ∈ {±10.5, ±7, ±3.5, 0}` | Struktur plafon utama | `GalleryRoom02.tsx:573-587` |
| Lantai Dasar Parket/Marmer | `22.0m x 28.0m` di `y = -0.01` | Bidang lantai utama | `GalleryRoom02.tsx:503-505` |
| `MonumentalRecessedPortal` (Arsitektur Relung Belakang) | `zBack = -13.85`, lebar `~7.9m`, tinggi `~5.6m` | Bingkai struktural dinding belakang | `GalleryRoom02.tsx:273-348` |
| Pintu Keluar (`exit-to-base-zone-02`) | `[0, 0, 13.96]`, `rotationY = Math.PI` | Pintu keluar & trigger kembali ke Base Zone | `GalleryRoom02.tsx:659-669` |
| Glass Portal Base Zone (`PortalDoor`) | `[+22.46, 0, +12.0]`, `rotationY = -π/2`, bukaan `3.10m x 4.80m` | Pintu masuk utama dari Aula Utama | `subRooms.ts:66-67`, `archwayLayout.ts:17-24` |

---

## 2. Dependensi Tersembunyi di Kode `[TERVERIFIKASI]`

| Objek / Elemen | File & Baris Referensi | Jenis Dependensi | Risiko Jika Dipindah |
| --- | --- | --- | --- |
| `DiponegoroStatue` `[0, 0, -12.65]` & `MonumentalRecessedPortal` | `roomShots.ts:200-202, 273-286, 294-307` (`R2-S01`, `R2-S05`, `R2-S06`) | Target `lookAt` Cinematic Director & interaksi `artwork-diponegoro-center` | Kamera tur menabrak/meleset dari patung |
| `GabledArchivalVitrine` Kiri `[-6.2, 0, -2.0]` | `roomShots.ts:210, 221-223, 231, 242-244` (`R2-S02`, `R2-S03`) | Target `parallax-reveal` & `slow-pan` (Shallow DoF) | Kamera menyorot lantai kosong |
| `InteractiveAudiovisualKiosk` `[6.2, 0, 6.6]` & Vitrine Kanan `[6.2, 0, -2.0]` | `roomShots.ts:252, 263-265` (`R2-S04`), `GalleryRoom02.tsx:626-635` | Target `lateral-track` & interaksi `archives-soekarno-1960` | Kamera meleset dari kios |
| `spawnPosition` `[0, 1.65, 11.6]` | `subRooms.ts:195`, `roomShots.ts:189, 198, 304` | Titik spawn avatar & transisi awal/akhir tur | Avatar terjepit jika koridor depan diblok |

---

## 3. Peta Zona Kendala (Tampak Atas, `X: -11..+11`, `Z: -14..+14`)

```text
               zBack = -14.0m [LOCKED WALL + MONUMENTAL PORTAL]
  x = -11.0m +--------------------------------------------------+ x = +11.0m
             |         [P] RoomIntroBoard (z=-13.69)            |
             |         [P] DiponegoroStatue (z=-12.65)          |
  z = -8.6m  | [M] Bench  +-------------------------------+     |
  z = -4.8m  | [P] Panel  |   [CIRCULATION CORRIDOR]      | [P] Panel
  z = -2.0m  | [P] Vitrine|   Bebas Hambatan (Min 3.4m)   | [P] Vitrine
             |  (-6.2)    |   X in [-1.7, +1.7]           |  (+6.2)
  z = +4.8m  | [P] Panel  |   Z in [-10.5, +13.0]         | [P] Panel
  z = +6.6m  | [M] Bench  +-------------------------------+ [P] Kiosk (+6.2)
             +---------------------[ x=0, z=+13.96 ]------------+
               zFront = +14.0m [LOCKED WALL + EXIT DOOR]
```
Legenda: `[P]` Protected, `[M]` Movable.
