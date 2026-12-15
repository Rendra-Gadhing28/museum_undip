# Phase 01 — Architectural Constraint Map: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY  
**Prasyarat:** Phase 00 Room 1 (`docs/curated-visibility/phase-00/room-1/`).  
**Sistem Koordinat:** Three.js / R3F right-handed, `+Y` atas, satuan **meter (m)**, koordinat lokal `GalleryRoom01` (`[0, 0, 0]`).

---

## 1. Elemen Struktural Terkunci (`Locked`) `[TERVERIFIKASI]`

Berdasarkan kebijakan dasar (struktur utama, dimensi ruangan, pintu, dan bukaan dikunci):

| Elemen | Koordinat / Dimensi | Alasan Penguncian | Bukti |
| --- | --- | --- | --- |
| Volume Ruangan (`computeSubRoomDimensions`) | `20.0m (X) x 28.0m (Z) x 8.2m (Y)` (`X ∈ [-10, +10]`, `Z ∈ [-14, +14]`) | Aturan Mutlak #1 (*No Architecture Replacement*) | `src/gallery/Zone1/subRooms.ts:161-181` |
| Dinding Luar, Dado & Entablature (`Room01WallArchitecture`) | `X = ±10.0m`, `Z = ±14.0m`, Dado `y ≤ 1.22m`, Entablature `y = 6.62..7.59m` | Struktur arsitektural utama ruangan | `Room01WallArchitecture.tsx:246-383` |
| Pilasters & Arched Bays (`Room01WallArchitecture`) | 13 pilaster (`Z ∈ {±13.55, ±10, ±5, 0}`), 4 bay kiri, 2 bay kanan | Struktur modul dinding klasik ruangan | `Room01WallArchitecture.tsx:23-27, 128-148` |
| Coffered Ceiling & Soffit (`Room01CeilingArchitecture`) | `y = 7.60..8.20m`, balok lintang `Z ∈ {±10, ±5, 0}` | Struktur plafon utama | `Room01CeilingArchitecture.tsx:128-181` |
| Lantai Dasar Marmer (`GalleryRoom01`) | `20.0m x 28.0m` di `y = 0` | Bidang lantai utama | `GalleryRoom01.tsx:105-111` |
| Pintu Keluar (`exit-to-base-zone`) & `Room01EntranceFeature` | `[0, 0, 13.96]`, `rotationY = Math.PI`, surround `x ∈ [-2.88, +2.88]` | Pintu keluar & trigger kembali ke Base Zone | `Room01EntranceFeature.tsx:54-160` |
| Glass Portal di Base Zone (`PortalDoor`) | `[-22.46, 0, 20.0]`, `rotationY = +π/2`, bukaan `3.10m x 4.80m` | Pintu masuk utama dari Aula Utama | `subRooms.ts:48-49`, `archwayLayout.ts:17-24` |

---

## 2. Dependensi Tersembunyi di Kode `[TERVERIFIKASI]`

Pemindahan elemen berikut berisiko mematahkan logika kamera, transisi, atau interaksi bila tidak ditangani:

| Objek / Elemen | File & Baris Referensi | Jenis Dependensi | Risiko Jika Dipindah |
| --- | --- | --- | --- |
| `RoomIntroBoard` `[0, 2.95, -13.76]` | `src/gallery/cinematic/roomShots.ts:70-71, 164, 175` (`R1-S01`, `R1-S06`), `Room01Lighting.tsx:157` (`rearTargetRef`) | Target `lookAt` Cinematic Director & target `spotLight` | Kamera tur dan lampu sorot meleset |
| `TheFoundersPrasasti` `[9.54, 0.20..3.2, 0]` | `src/gallery/cinematic/roomShots.ts:101, 112-113, 122, 133-134` (`R1-S03`, `R1-S04`), `Room01Lighting.tsx:158` (`prasastiTargetRef`) | Target `lookAt` Cinematic Director & target `spotLight` | Kamera tur close-up & sorot meleset |
| 4x `SalonItem` (`leftBayZs`) `[-9.86, 2.85, 7.5..-7.5]` | `src/gallery/cinematic/roomShots.ts:143, 154-155` (`R1-S05`) | Target `lateral-track` & `lookAt` Cinematic Director | Kamera menyapu area kosong |
| `spawnPosition` `[0, 1.65, 11.4]` | `subRooms.ts:173`, `Zone1.tsx:554`, `roomShots.ts:59, 68, 164` | Titik spawn avatar & awal shot `R1-S01` / akhir `R1-S06` | Avatar muncul di dalam objek jika koridor depan diblok |
| `exit-to-base-zone` `[0, 0, 13.96]` | `Room01EntranceFeature.tsx:149-159`, `DoorTransitionController.tsx` | Trigger klik keluar + animasi buka pintu | Sirkulasi keluar gagal |
| `PortalDoor` `yayasan-pendiri` `[-22.46, 0, 20.0]` | `PredictivePrefetcher.tsx:30, 35, 48` | Jarak prefetch (`8.5m`/`12.5m`) dan hover trigger | Prefetch Room 1 tidak aktif |

---

## 3. Peta Zona Kendala (Tampak Atas, `X: -10..+10`, `Z: -14..+14`)

```text
               zBack = -14.0m [LOCKED WALL + DADO]
  x = -10.0m +--------------------------------------------------+ x = +10.0m
             | [M]Bookshelf  [P]RoomIntroBoard   [M]Bookshelf   |
             |               + Rear Podium                      |
             |   +------------------------------------------+   |
  [L]        |   |                                          |   | [L]
  Left       |   |       [CIRCULATION CORRIDOR]             |   | Right
  Wall   [P] |   |       Bebas Hambatan (Min Lebar 4.8m)    |   | Wall
  + Bays     |   |       X in [-2.4, +2.4], Z in [-11.5,+13]| [P] Prasasti
             |   |                                          |   | + Podium
  [M] Sloped |   |   (Area Kanan/Kiri di luar koridor:      |   |
  Cases      |   |    Zona aman penataan Movable/Display)   |   | [P] Info
             |   +------------------------------------------+   | Panels
             |         [L] Room01EntranceFeature / Exit         |
             +---------------------[ x=0, z=+13.96 ]------------+
               zFront = +14.0m [LOCKED WALL + EXIT DOOR]
```
Legenda: `[L]` Locked, `[P]` Protected, `[M]` Movable.
