# Phase 00 — Interior Map: Room 2 (`penegerian-soekarno` / Ruang Patriotisme Diponegoro)

**Status Dokumen:** READ-ONLY Audit (Phase 00)  
**Target:** Room 2 (`penegerian-soekarno` — *Ruang Patriotisme Diponegoro*)  
**Sistem Koordinat:** Three.js / R3F right-handed, `+Y` atas, satuan **meter (m)**, koordinat lokal `GalleryRoom02` (`[0, 0, 0]`).

---

## 1. Lokasi Sumber `[TERVERIFIKASI]`

| Peran | Path File | Bukti |
| --- | --- | --- |
| Definisi Portal & Dimensi | `src/gallery/Zone1/subRooms.ts` | `ZONE1_PORTAL_DOORS[1]` (`L61-75`), `computeSubRoomDimensions` (`L183-203`) |
| Router & Mount Sub-Ruang | `src/gallery/Zone1/Zone1SubRoom.tsx`, `src/gallery/Zone1/Zone1.tsx` | `Zone1SubRoom` (`L255-268`), `Zone1.tsx:527-548` |
| Scene Utama Room 2 | `src/gallery/Zone1/GalleryRoom02.tsx` | `GalleryRoom02` (`L391-681`), `GabledArchivalVitrine` (`L47-167`), `InteractiveAudiovisualKiosk` (`L173-263`), `MonumentalRecessedPortal` (`L273-378`) |
| Pencahayaan & Dekorasi | `src/gallery/Zone1/SubRoomLighting.tsx`, `src/gallery/Zone1/ParallelDecorativeLights.tsx` | `SubRoomLighting` (`L14-52`), `ParallelDecorativeLights` (`L600-607`) |
| Patung & Papan | `src/gallery/Zone1/DiponegoroStatue.tsx`, `src/gallery/Zone1/RoomIntroBoard.tsx` | `DiponegoroStatue` (`L363-373`), `RoomIntroBoard` (`L351-358`) |
| Glass Portal (Base Zone) | `src/gallery/Zone1/PortalDoor.tsx`, `src/gallery/Zone1/atrium/archwayLayout.ts` | `PortalDoor` (`L573-589` Vista Bay `room02`), `ARCHWAY_DIMENSIONS` (`L15-41`) |
| Cinematic Shots | `src/gallery/cinematic/roomShots.ts` | `R2-S01` s.d. `R2-S06` (`L186-310`) |

---

## 2. Arsitektur & Dimensi Ruangan `[TERVERIFIKASI]`

- **Dimensi (`subRooms.ts:183-202`, `GalleryRoom02.tsx:401-405`):**
  - **Lebar (X):** `22.0 m` (`halfWidth = 11.0`, `X ∈ [-11.0, +11.0]`)
  - **Panjang (Z):** `28.0 m` (`zFront = +14.0`, `zBack = -14.0`, `Z ∈ [-14.0, +14.0]`)
  - **Tinggi (Y):** `6.8 m` (plafon datar + 7 rusuk melintang `rib` + *cornice* tepi + *suspended track rod* di `y = 5.95 m`).
- **Dinding & Lantai (`GalleryRoom02.tsx:503-572`):**
  - Dinding navy Prussian (`#2e4b73`) + *wainscoting* walnut (`y ≤ 1.22 m`) + 12 pilaster ivory (`Z ∈ {±12.0, ±7.2, ±2.4}`).
  - Lantai parket/marmer gelap + karpet merah tua (*crimson*, lebar `3.4 m`, panjang `22.5 m`, pusat `z = +0.5`).
- **Pintu Keluar (Interior Room 2):**
  - `PortalDoor` (`id="exit-to-base-zone-02"`, `variant="exit"`) di `[0, 0, 13.96]`, `rotationY = Math.PI` (`GalleryRoom02.tsx:659-669`). Dinding depan `z = +14.0` saat ini solid (`planeGeometry(22.0, 6.8)`, `L567-569`).
- **Glass Portal (Base Zone):**
  - Dinding **kanan** aula: `[+22.46, 0, +12.0]`, `rotationY = -Math.PI / 2` (menghadap `-X` ke tengah aula; `subRooms.ts:66-67`).
  - Bukaan lengkung `3.10 m x 4.80 m` (`archwayLayout.ts:17-24`), `returnPosition: [19.9, 1.65, 12.0]`.
- **Jendela / Bukaan Lain:** `[TIDAK DITEMUKAN]`.

---

## 3. Hubungan Koordinat terhadap Base Zone `[TERVERIFIKASI]`

- Room 2 **tidak** di-mount saat pengunjung berada di Base Zone (`Zone1.tsx:527-548` hanya me-render `activePortal` on-demand saat `activeRoomId === 'penegerian-soekarno'`).
- Saat di Base Zone, `PortalDoor` di `[+22.46, 0, +12.0]` menampilkan *Vista Bay* tiruan (`room02`, bingkai Diponegoro merah + podium di `PortalDoor.tsx:573-589`).

---

## 4. Diagram ASCII Denah Room 2 (Tampak Atas, `X: -11..+11`, `Z: -14..+14`)

```text
                zBack = -14.0m (Dinding Belakang Navy)
  x = -11.0m +--------------------------------------------------+ x = +11.0m
             |         [MonumentalRecessedPortal z=-13.85]      |
             |            [RoomIntroBoard y=3.55]               |
             |            [DiponegoroStatue z=-12.65]           |
  z = -8.6m  |  [Bench]               |                         |
  z = -4.8m  | [Panel: Jujur]         |       [Panel: Amanat]   |
  z = -2.0m  | [GabledVitrine Kiri]   | Karpet [GabledVitrine]  |
             |   5.6m x 1.3m          | 3.4m   [Kanan 5.6x1.3m] |
  z = +4.8m  | [Panel: Adil]          |       [Panel: 1960-61]  |
  z = +6.6m  |  [Bench]               |       [Kiosk Soekarno]  |
             +---------------------[ x=0, z=+13.96 ]------------+
                zFront = +14.0m (Exit Portal ke Aula Utama)
```

---

## 5. Sirkulasi Pengunjung `[TERVERIFIKASI]`

- **Spawn:** `[0, 1.65, 11.6]` (`subRooms.ts:195`).
- **Bounds:** `X ∈ [-10.1, +10.1]`, `Z ∈ [-13.1, +13.1]`, `maxY = 6.3 m`.
- **Obstacles / Collider:** `undefined` (`subRooms.ts:183-202`). Pengunjung hanya dibatasi `bounds` dinding.
- **Jalur Utama:** Karpet merah tengah (`X ∈ [-1.7, +1.7]`) terbuka penuh dari pintu keluar hingga `DiponegoroStatue` (`z = -12.65`).
