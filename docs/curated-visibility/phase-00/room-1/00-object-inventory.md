# Phase 00 — Object Inventory: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY  
**Satuan:** meter (m), koordinat lokal `GalleryRoom01` (`[0, 0, 0]`).

---

## 1. Koleksi & Pameran Utama `[TERVERIFIKASI]`

| ID / Nama | Jenis | Posisi `(x, y, z)` | Rotasi `(rx, ry, rz)` | Skala | Bounding Size `(P x L x T)` | Triangle | Material | Status LOD | Historis / Berurutan | Bukti |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `RoomIntroBoard` (`yayasan-pendiri`) | Papan Intro Monumen | `(0, 2.95, -13.76)` | `(0, 0, 0)` | `1` | `5.40 x 2.60 x ~0.2` | `[TIDAK DITEMUKAN]` (prosedural) | Canvas texture + `walnutPanel` frame | Tidak ada | Ya (Identitas Ruang) | `Room01ExhibitionIntegration.tsx:115-123` |
| `TheFoundersPrasasti` (8 medali pendiri) | Monumen Interaktif | `(9.54, 0.20, 0)` | `(0, -π/2, 0)` | `1` | `9.40 x 5.40 x ~0.52` (slab+pedestal) | `[TIDAK DITEMUKAN]` (prosedural + 8x cylinder 36 seg) | Black-Coral Granite + Gold Metal + Canvas | Tidak ada | Ya (8 Tokoh Pendiri Akta 1956) | `Room01ExhibitionIntegration.tsx:147-156`, `TheFoundersPrasasti.tsx:472-591` |
| `history-sejarah-lahirnya-undip` | Bingkai Arsip (`SalonItem`) | `(-9.86, 2.85, 7.5)` | `(0, +π/2, 0)` | `1` | `2.20 x 1.75 x ~0.1` | `[TIDAK DITEMUKAN]` | Frame `#b2935d` + tekstur arsip | Tidak ada | Ya (Urutan 1) | `GalleryRoom01.tsx:185-209`, `subRooms.ts:53-58` |
| `archives-notary-1956` | Bingkai Arsip (`SalonItem`) | `(-9.86, 2.85, 2.5)` | `(0, +π/2, 0)` | `1` | `2.20 x 1.75 x ~0.1` | `[TIDAK DITEMUKAN]` | Frame `#b2935d` + tekstur arsip | Tidak ada | Ya (Urutan 2) | `GalleryRoom01.tsx:185-209`, `subRooms.ts:53-58` |
| `decree-sk-mendikbud-1960` | Bingkai Arsip (`SalonItem`) | `(-9.86, 2.85, -2.5)` | `(0, +π/2, 0)` | `1` | `2.20 x 1.75 x ~0.1` | `[TIDAK DITEMUKAN]` | Frame `#b2935d` + tekstur arsip | Tidak ada | Ya (Urutan 3) | `GalleryRoom01.tsx:185-209`, `subRooms.ts:53-58` |
| `decree-sk-1961` | Bingkai Arsip (`SalonItem`) | `(-9.86, 2.85, -7.5)` | `(0, +π/2, 0)` | `1` | `2.20 x 1.75 x ~0.1` | `[TIDAK DITEMUKAN]` | Frame `#b2935d` + tekstur arsip | Tidak ada | Ya (Urutan 4) | `GalleryRoom01.tsx:185-209`, `subRooms.ts:53-58` |
| Info Panel `AKTA PENDIRIAN 1956` | Panel Teks Dinding Kanan | `(9.86, 2.85, 7.5)` | `(0, -π/2, 0)` | `1` | `3.00 x 2.00 x 0.08` | `[TIDAK DITEMUKAN]` | `walnutCase` + `accentMutedBrass` + Drei `<Text>` | Tidak ada | Ya (Kronologi 1956) | `GalleryRoom01.tsx:85-89, 214-245` |
| Info Panel `PERESMIAN 9 JANUARI 1957` | Panel Teks Dinding Kanan | `(9.86, 2.85, -7.5)` | `(0, -π/2, 0)` | `1` | `3.00 x 2.00 x 0.08` | `[TIDAK DITEMUKAN]` | `walnutCase` + `accentMutedBrass` + Drei `<Text>` | Tidak ada | Ya (Kronologi 1957) | `GalleryRoom01.tsx:91-94, 214-245` |

---

## 2. Furnitur, Display & Pedestal `[TERVERIFIKASI]`

| ID / Nama | Jenis | Posisi `(x, y, z)` | Rotasi | Skala | Bounding Size | Triangle | Material | Status LOD | Bukti |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `Bookshelf` (Kiri) | Rak Buku Arsip | `(-7.2, 0, -13.52)` | `0` | `1` | `1.90 x 0.50 x 3.60` | Instanced (56 buku + trim) | Teakwood + Gold + Book instanced | **Ada** (Drei `<Detailed>`, pindah ke block di `>20m`) | `GalleryRoom01.tsx:179`, `MuseumFurniture.tsx:16-60` |
| `Bookshelf` (Kanan) | Rak Buku Arsip | `(7.2, 0, -13.52)` | `0` | `1` | `1.90 x 0.50 x 3.60` | Instanced | Teakwood + Gold + Book instanced | **Ada** (Drei `<Detailed>` `>20m`) | `GalleryRoom01.tsx:180`, `MuseumFurniture.tsx:16-60` |
| Sloped Archival Cases (4x) | Vitrine Kaca Miring (Instanced) | `(-9.58, 0.39..0.91, z)` untuk `z ∈ {7.5, 2.5, -2.5, -7.5}` | `0` (`glass` miring `rz=-0.12`) | `1` | `0.68 x 3.66 x ~1.01` | Instanced (3 draw calls) | `walnutCase`, `accentMutedBrass`, `glassBlockout` (transparan `opacity 0.24`) | Tidak ada | `Room01WallArchitecture.tsx:84-86, 151-156, 329-331` |
| Rear Stepped Podium | Pedestal `RoomIntroBoard` | `(0, 0.08..0.23, -13.4..-13.55)` | `0` | `1` | `7.80 x 1.20 x 0.30` | 2 box | `plinthDark`, `plinthMid` | Tidak ada | `Room01ExhibitionIntegration.tsx:45-46, 73-74` |
| Right Wall Podium | Pedestal `TheFoundersPrasasti` | `(9.42, 0.09..0.19, 0)` | `0` | `1` | `1.16 x 10.30 x 0.22` | 2 box | `plinthDark`, `stoneWarm` | Tidak ada | `Room01ExhibitionIntegration.tsx:57-58, 132-133` |

---

## 3. Arsitektur Struktural & Dekorasi Pendukung `[TERVERIFIKASI]`

| Komponen | Lokasi | Catatan | Bukti |
| --- | --- | --- | --- |
| Dinding & Dado + Entablature | Keliling `X=±10, Z=±14` | Dado tinggi `1.22m`, Entablature `y=6.62..7.59m` | `Room01WallArchitecture.tsx:246-383` |
| Pilasters (9+4 sudut = 13x instanced) | Dinding kiri/kanan & sudut | Tinggi hingga `y=5.95m` + capital | `Room01WallArchitecture.tsx:25-27, 128-136` |
| Arched Bays, Medallions & Dentils | Dinding kiri/kanan | Medallion & dentil disembunyikan saat `isMobile=true` | `Room01WallArchitecture.tsx:333-339` |
| Coffered Ceiling, Beams, Rosettes | `y=7.60..8.20m` | Rosettes disembunyikan saat `isMobile=true` | `Room01CeilingArchitecture.tsx:128-181` |
| `Room01EntranceFeature` + `PortalDoor` (`exit`) | `z=+14.0m` (`x ∈ [-2.88, +2.88]`) | Surround klasik + pintu keluar ke Base Zone | `Room01EntranceFeature.tsx:54-160` |
| 3 Chandeliers + Track Canisters + Coves | Plafon tengah (`z=7.5, 0, -7.5`) | Instanced (`stem, ring, 18 globes`) | `Room01Lighting.tsx:91-108, 196-224` |

---

## 4. Ringkasan Pencahayaan Room 1 (`Room01Lighting.tsx`) `[TERVERIFIKASI]`

| Jenis | Posisi | Warna | Intensitas (`H / M / L`) | `castShadow` | Bukti |
| --- | --- | --- | --- | --- | --- |
| `ambientLight` | Global | `#faf6ee` | `2.65 / 2.80 / 3.10` | Tidak | `L163-166` |
| `hemisphereLight` | Global | `#fffdf8` / `#6e7480` | `1.45 / 1.50 / 1.55` | Tidak | `L167-169` |
| `directionalLight` (Key) | `[6, 12, 8]` → `[0, 0, 0]` | `#fff8ec` | `1.65 / 1.60 / 1.50` | Ya (H/M; `2048²`/`1024²`), Tidak (L) | `L174-190` |
| `directionalLight` (Counter) | `[-6, 10, -8]` | `#f2f6fc` | `0.95` (semua tier) | Tidak | `L191` |
| 3x `pointLight` (Chandelier) | `[0, 7.05, 7.5/0/-7.5]` | `#ffe8cc` | `7.5 / 6.8 / off` | Tidak | `L205-214` |
| 2x `pointLight` (Wall-wash) | `[±6.2, 5.8, 0]` | `#fff0da` | `5.5 / 4.8 / off` | Tidak | `L227-236` |
| 1x `pointLight` (Entrance) | `[0, 6.6, 11.4]` | `#ffecd0` | `4.8 / 4.2 / off` | Tidak | `L239-245` |
| `spotLight` (Rear Hero) | `[0, 7.52, -10.2]` → `[0, 2.95, -13.76]` | `#ffeed6` | `26 / 22 / off` | Ya (H only, `1024²`), Tidak (M/L) | `L250-262` |
| `spotLight` (Prasasti) | `[6.4, 7.52, 0]` → `[9.54, 3.2, 0]` | `#ffecd2` | `28 / 24 / off` | Tidak | `L264-273` |
