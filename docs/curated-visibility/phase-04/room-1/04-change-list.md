# Phase 04 — Change List: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY (Daftar perubahan terencana untuk dieksekusi di Phase 05 setelah Gate A)  
**Catatan:** Sesuai keputusan user, **0 koleksi dan 0 furnitur** di dalam Room 1 yang diubah atau digeser posisinya.

---

## Tabel Perubahan Terencana

| Objek / Komponen | Posisi / Kondisi Lama | Posisi / Kondisi Baru | Rotasi Lama / Baru | Alasan | Dampak Sightline | Dampak Sirkulasi | Dampak Performa | Reversibel? |
| --- | --- | --- | --- | --- | --- | --- | --- | :---: |
| Wrapper `<group>` `GalleryRoom01` di `Zone1.tsx` | `[0, 0, 0]`, `visible={activeRoomId === 'yayasan-pendiri'}` | Saat di Aula: `[-37.22, 0, 20.0]`, `visible=true` (Glass Visible); saat masuk Room 1: `[0, 0, 0]` | `0` → `+π/2` (saat di Aula) / `0` (saat di dalam) | Menempatkan interior asli Room 1 tepat di belakang Glass Portal Aula tanpa duplikasi scene graph (Aturan Mutlak #2 & #3) | Mengaktifkan visibilitas 100% interior asli dari 3 sudut pandang | Tidak ada (di dalam Room 1 tetap `[0,0,0]`, `bounds` & `roomShots.ts` utuh) | Room 1 ikut dirender saat di Aula (perlu kontrol *Hybrid Adaptive Visibility* & ukur di Phase 06) | Ya |
| `Vista Bay` pada `PortalDoor` (`yayasan-pendiri`, `PortalDoor.tsx:486-647`) | Aktif untuk semua portal (`5.4x5.6x5.8m` preview palsu) | Dinonaktifkan khusus untuk `yayasan-pendiri` (`disableVistaBay`) | Tetap | Menghapus preview palsu agar tidak menghalangi interior asli (Aturan Mutlak #2) | Menghilangkan oklusi total oleh kotak preview | Tidak ada | **Mengurangi** draw call & mesh Vista Bay di Base Zone | Ya |
| Dinding Depan `Room01WallArchitecture.tsx:261-266` (`z = +14.0m`) | `PlaneGeometry(20, 8.2)` solid penuh | Dinding dengan bukaan (*cutout*) `3.10m x 4.80m` (archway `ARCHWAY_DIMENSIONS`) di `x=0` | Tetap `(0, Math.PI, 0)` | Membuka pandangan menembus pintu keluar ke dalam Room 1 (disetujui Phase 01) | Membuka jendela pandang bersih `3.10m x 4.80m` | Tidak ada (pintu keluar & `Room01EntranceFeature` tetap) | Netral (`+~1` shape/extrude mesh di-cache `assetCache`) | Ya |
| `Room01Lighting.tsx` (Spot & Wall-Wash) | `rearSpotRef` (`26/22`), `wallWash` (`5.5/4.8`) | `rearSpotRef` (`34/28`), `wallWash` (`6.2/5.4`), `prasastiSpot` (`30/25`) | Tetap | Menjaga keterbacaan `RoomIntroBoard` dari jarak `50.9 m` melewati kaca `opacity 0.22` | Meningkatkan kontras & fokus Primary/Secondary Anchor dari aula | Tidak ada | **0** draw call/shadow caster tambahan | Ya |
| Seluruh Koleksi & Furnitur (`RoomIntroBoard`, `Prasasti`, 4x `SalonItem`, 2x `Bookshelf`, 4x Cases) | Posisi & rotasi eksisting | **TIDAK DIUBAH** | **TIDAK DIUBAH** | Keputusan user & `Protected Object List` | Terjaga penuh sesuai `roomShots.ts` | 100% aman | 0 perubahan | N/A |
