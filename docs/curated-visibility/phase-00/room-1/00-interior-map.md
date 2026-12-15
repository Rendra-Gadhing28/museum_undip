# Phase 00 — Interior Map: Room 1 (`yayasan-pendiri` / Ruang Prakarsa Undip For All)

**Status Dokumen:** READ-ONLY Audit (Phase 00)  
**Target:** Room 1 (`yayasan-pendiri` — *Ruang Prakarsa Undip For All*)  
**Sistem Koordinat:** Three.js / React Three Fiber right-handed, sumbu atas `+Y`, satuan **meter (m)**.  
- Ruang 1 dirender dalam **koordinat lokal** terhadap `<group>` di `GalleryRoom01` (`[0, 0, 0]`), terpisah dari `main-atrium` Base Zone (`src/gallery/Zone1/Zone1.tsx:497-524`).

---

## 1. Lokasi Sumber (Source Files)

| Peran | Path File | Bukti |
| --- | --- | --- |
| Definisi Portal & Dimensi | `src/gallery/Zone1/subRooms.ts` | `ZONE1_PORTAL_DOORS[0]` (`L42-59`), `computeSubRoomDimensions` (`L161-181`) |
| Router Sub-Ruang | `src/gallery/Zone1/Zone1SubRoom.tsx` | `Zone1SubRoom` (`L233-258`) |
| Scene Utama Room 1 | `src/gallery/Zone1/GalleryRoom01.tsx` | `GalleryRoom01` (`L44-248`) |
| Arsitektur Dinding | `src/gallery/Zone1/room01/Room01WallArchitecture.tsx` | `Room01WallArchitecture` (`L41-386`) |
| Arsitektur Plafon | `src/gallery/Zone1/room01/Room01CeilingArchitecture.tsx` | `Room01CeilingArchitecture` (`L33-183`) |
| Pintu Keluar & Surround | `src/gallery/Zone1/room01/Room01EntranceFeature.tsx` | `Room01EntranceFeature` (`L28-162`) |
| Integrasi Pameran | `src/gallery/Zone1/room01/Room01ExhibitionIntegration.tsx` | `Room01ExhibitionIntegration` (`L30-160`) |
| Pencahayaan | `src/gallery/Zone1/room01/Room01Lighting.tsx` | `Room01Lighting` (`L32-278`) |
| Material PBR | `src/gallery/Zone1/room01/room01Materials.ts` | `getRoom01PBRMaterials` (`L37-217`) |
| Builder Geometri | `src/gallery/Zone1/room01/room01Geometry.ts` | `createMoldedFrameGeometry`, dll. |
| Glass Portal (Base Zone) | `src/gallery/Zone1/PortalDoor.tsx` | `PortalDoor` (`L36-799`), `ARCHWAY_DIMENSIONS` di `src/gallery/Zone1/atrium/archwayLayout.ts:15-41` |
| Data Koleksi | `src/gallery/Zone1/data/exhibits.ts` | `UNDIP_FOUNDERS_8` / `UNDIP_FOUNDERS_5`, `HISTORY_EXHIBITS` |
| Monumen & Papan | `src/gallery/Zone1/TheFoundersPrasasti.tsx`, `src/gallery/Zone1/RoomIntroBoard.tsx`, `src/gallery/Zone1/MuseumFurniture.tsx` | `TheFoundersPrasasti`, `RoomIntroBoard`, `Bookshelf` |
| Residency & Prefetch | `src/gallery/Zone1/Zone1.tsx`, `src/gallery/runtime/ResidencySceneGroup.tsx`, `src/gallery/runtime/PredictivePrefetcher.tsx` | `ResidencySceneGroup` (`L498-523`), `PredictivePrefetcher` (`L451-455`) |
| Cinematic Shots | `src/gallery/cinematic/roomShots.ts` | `R1-S01` s.d. `R1-S06` (`L55-180`) |

---

## 2. Arsitektur & Dimensi Ruangan `[TERVERIFIKASI]`

- **Dimensi Ruangan (`computeSubRoomDimensions`, `src/gallery/Zone1/subRooms.ts:161-181`):**
  - **Lebar (X):** `20.0 m` (`halfWidth = 10.0`, `X ∈ [-10.0, +10.0]`)
  - **Panjang (Z):** `28.0 m` (`zFront = +14.0`, `zBack = -14.0`, `Z ∈ [-14.0, +14.0]`)
  - **Tinggi (Y):** `8.2 m` (*clear ceiling tray* `y = 8.20 m`; *dropped perimeter soffit* `y = 7.60 m` ke `8.20 m`, `Room01CeilingArchitecture.tsx:128-148`)
- **Dinding & Lantai (`Room01WallArchitecture.tsx:246-272`, `GalleryRoom01.tsx:105-125`):**
  - 4 dinding solid: Kiri (`x = -10.0`), Kanan (`x = +10.0`), Depan (`z = +14.0`), Belakang (`z = -14.0`).
  - Lantai marmer hitam (`20m x 28m`) dengan *center runner* (`4.8m x 22.0m`) + border (`5.16m x 22.36m`) di `x = 0`.
- **Pintu Keluar (Interior Room 1):**
  - `PortalDoor` (`id="exit-to-base-zone"`, `variant="exit"`) di `[0, 0, 13.96]`, `rotationY = Math.PI` (`Room01EntranceFeature.tsx:149-159`), bingkai monumental selebar `~5.76 m` (`x ∈ [-2.88, +2.88]`).
- **Glass Portal (di Base Zone / Aula Utama):**
  - Posisi di Aula: `[-22.46, 0, 20.0]`, `rotationY = +Math.PI / 2` (menghadap `+X` ke tengah aula; `subRooms.ts:48-49`, `HALL.halfWidth = 22.5` di `layout.ts:13`).
  - Ukuran bukaan lengkung (`archwayLayout.ts:15-26`): lebar bersih `3.10 m`, tinggi *springing* `3.25 m`, radius lengkung `1.55 m` (puncak `4.80 m`), kedalaman ceruk `0.72 m`.
  - Daun pintu kaca transparan (`clearGlass`, `opacity: 0.22`) dengan 2 daun pintu berbingkai kayu (`PortalDoor.tsx:650-730`).
- **Jendela / Bukaan Lain:** `[TIDAK DITEMUKAN]` (tidak ada jendela eksterior; seluruh pencahayaan bersifat interior buatan).

---

## 3. Hubungan Koordinat terhadap Base Zone `[TERVERIFIKASI]`

- **Transformasi:** Room 1 **tidak** berada pada posisi world yang tersambung secara spasial dengan `PortalDoor` di Base Zone (`[-22.46, 0, 20.0]`).
- Di `Zone1.tsx:497-524`, `Zone1SubRoom` (`GalleryRoom01`) dirender di origin lokal `[0, 0, 0]` di dalam `<ResidencySceneGroup sceneId="yayasan-pendiri" active={activeRoomId === 'yayasan-pendiri'} mounted={isRoom01Mounted}>`.
- **Konsekuensi arsitektural saat ini:** Saat pengunjung berada di Base Zone (`visibleRoomId === 'main-atrium'`), `ResidencySceneGroup` menyetel `visible={false}` pada Room 1 (`ResidencySceneGroup.tsx:63`). Yang terlihat di balik kaca `PortalDoor` di Base Zone adalah **Interior Room Vista Bay** (kotak preview miniatur `5.4m x 5.6m x 5.8m` di `PortalDoor.tsx:486-647`), **bukan** interior asli `GalleryRoom01`.

---

## 4. Diagram ASCII Denah Room 1 (Tampak Atas, `X: -10..+10`, `Z: -14..+14`)

```text
                zBack = -14.0m (Dinding Belakang)
  x = -10.0m +--------------------------------------------------+ x = +10.0m
             |  [Bookshelf]   [RoomIntroBoard 5.4x2.6m]  [Bookshelf] |
             |   x=-7.2        Podium + Pilaster x=±3.8   x=+7.2     |
  z = -7.5m  | [Bay 4: SK 1961]   |         |   [Info Panel 1957]    |
             |  + Sloped Case     |  Center |                        |
  z = -2.5m  | [Bay 3: SK 1960]   |  Runner |   +------------------+ |
             |  + Sloped Case     |  4.8m x |   | TheFounders      | |
  z =  0.0m  |   (Pilaster)       |  22.0m  |   | Prasasti         | | z = 0
             |                    |         |   | (9.4m x 5.4m)    | |
  z = +2.5m  | [Bay 2: Akta 1956] |         |   +------------------+ |
  z = +7.5m  | [Bay 1: Lahirnya]  |         |   [Info Panel 1956]    |
             |  + Sloped Case     |         |                        |
             |            [Entrance Feature / Exit Door]             |
             +---------------------[ x=0, z=+13.96 ]-----------------+
                zFront = +14.0m (Pintu Keluar ke Aula Utama)
```

---

## 5. Sirkulasi Pengunjung `[TERVERIFIKASI]`

- **Spawn Pengunjung:** `[0, 1.65, 11.4]` (`zFront - 2.6`, `subRooms.ts:173`), `EYE_HEIGHT = 1.65 m` (`layout.ts:22`).
- **Navigasi & Batas Gerak (`bounds`):** `X ∈ [-9.0, +9.0]`, `Z ∈ [-13.0, +13.0]`, `maxY = 7.7 m` (`subRooms.ts:174-179`, `Zone1.tsx:556`).
- **Obstacles / Collider:** `obstacles` untuk `yayasan-pendiri` bernilai `undefined` (`subRooms.ts:161-181`). Tidak ada collider fisik khusus untuk `Bookshelf`, *sloped archival cases*, maupun podium `RoomIntroBoard` / `TheFoundersPrasasti` di dalam Room 1 (pengunjung hanya dibatasi `bounds` dinding).
- **Jalur Utama:** Koridor tengah (`centerRunner`, lebar `4.8 m`, `z ∈ [-11, +11]`) terbuka penuh dari pintu keluar (`z = +13.96`) menuju `RoomIntroBoard` (`z = -13.76`).
