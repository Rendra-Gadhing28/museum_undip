# Phase 00 — Safe Change Boundary (Usulan): Room 1

**Mode:** READ-ONLY (Dokumen usulan untuk dikunci pada Phase 01)

---

## 1. Zona & Elemen yang Tidak Boleh Diubah (Dikunci / Dilindungi) `[TERVERIFIKASI]`

1. **Struktur & Dimensi Ruangan (`computeSubRoomDimensions`, `subRooms.ts:161-180`):**
   - `20.0m x 28.0m x 8.2m` (`halfWidth = 10`, `length = 28`, `height = 8.2`) — **DIKUNCI** (Aturan Mutlak #1).
2. **Posisi & Geometri Pintu Keluar (`Room01EntranceFeature.tsx:149-159`) & Glass Portal Base Zone (`subRooms.ts:48-49`):**
   - `exit-to-base-zone` di `[0, 0, 13.96]`, `rotationY = Math.PI`.
   - `PortalDoor` Room 1 di Base Zone `[-22.46, 0, 20.0]`, `rotationY = Math.PI / 2`.
   - Sirkulasi spawn `[0, 1.65, 11.4]` dan `bounds` navigasi.
3. **Urutan Sejarah & Identitas Koleksi (`subRooms.ts:52-58`, `exhibits.ts`):**
   - 8 Tokoh Pendiri pada `TheFoundersPrasasti`.
   - 4 Arsip Sejarah berurutan (`history-sejarah-lahirnya-undip` → `archives-notary-1956` → `decree-sk-mendikbud-1960` → `decree-sk-1961`).
   - 2 Panel Info kronologis (`1956` & `1957`).
4. **Target Kamera Cinematic Director (`roomShots.ts:55-180`):**
   - `R1-S01` s.d. `R1-S06` mereferensikan koordinat `RoomIntroBoard` `[0, 2.95, -13.76]`, `TheFoundersPrasasti` `[9.54, 3.0..3.2, 0]`, dan `leftBayZs` `[-9.86, 2.85, 7.5..-7.5]`. Jika salah satu koleksi ini digeser, target kamera `roomShots.ts` akan meleset (perlu ditandai sebagai dependensi kode di Phase 01).
5. **Single Renderer / No Duplicate Scene Graph (Aturan Mutlak #3):**
   - Dilarang menambah `<Canvas>`, kamera preview, atau *render target* tambahan.

---

## 2. Batas Perubahan yang Aman (Usulan Awal)

- **Penataan Koleksi / Pedestal / Furnitur Non-Struktural:**
  - `Bookshelf` (`x = ±7.2, z = -13.52`) dan/atau penataan ulang posisi display dalam batas `bounds` selama menjaga koridor sirkulasi dari pintu keluar (`z = +13.96`) tetap bebas hambatan.
  - Penyesuaian intensitas/arah `Room01Lighting` (spot/wall-wash/cove) tanpa menambah *shadow caster* berlebih (saat ini maks 2 di High, 1 di Medium, 0 di Low).
- **Integrasi Visibilitas dari Glass Portal (untuk dievaluasi di Phase 01–04):**
  - Penggantian *Vista Bay* palsu di `PortalDoor.tsx` dengan mekanisme **Hybrid Adaptive Visibility** yang merender interior asli `GalleryRoom01` (tanpa duplikasi scene graph/renderer).
