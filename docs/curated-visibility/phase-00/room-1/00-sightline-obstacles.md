# Phase 00 — Sightline Obstacles: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY

---

## 1. Temuan Kritis: Status Visibilitas dari Glass Portal saat Ini `[TERVERIFIKASI]`

1. **Interior Asli Tidak Dirender saat di Aula Utama:**
   - `GalleryRoom01` berada di `<ResidencySceneGroup sceneId="yayasan-pendiri" active={activeRoomId === 'yayasan-pendiri'} mounted={isRoom01Mounted}>` (`src/gallery/Zone1/Zone1.tsx:498-523`).
   - Saat pengunjung berada di Base Zone (`activeRoomId === null`), `visible={false}` (`src/gallery/Zone1/runtime/ResidencySceneGroup.tsx:63`). Bahkan jika `mounted === true` (state `RESIDENT`), geometri asli Room 1 tetap tersembunyi.
2. **Yang Terlihat di Balik Kaca Adalah Preview Statis (Vista Bay):**
   - `PortalDoor` di `[-22.46, 0, 20.0]` merender kotak preview berukuran `5.4m x 5.6m x 5.8m` (`PortalDoor.tsx:175-177, 486-647`) berisi podium tengah tiruan dan 1 bingkai dinding belakang (`L550-571`).
   - Kondisi ini **berkonflik langsung** dengan tujuan program *Curated Visibility* dan Aturan Mutlak #2 (*No Content Falsification*).

---

## 2. Analisis Hambatan Sightline dari Titik Pandang Aula `[INFERENSI]`

**Titik Kamera Referensi di Aula Utama:**  
- Posisi berdiri di depan pintu Room 1: `[-19.9, 1.65, 20.0]` (`returnPosition`, `subRooms.ts:50`), menghadap `-X` ke arah portal `[-22.46, 0, 20.0]`.  
- Posisi tengah koridor aula: `[0, 1.65, 20.0]`, menghadap `-X`.

Jika interior asli Room 1 dihubungkan/terlihat melalui bukaan Glass Portal (`lebar 3.10 m`, `tinggi apex 4.80 m` pada `archwayLayout.ts:17-24`), hambatan yang teridentifikasi dari struktur saat ini:

| No | Objek / Elemen Penghalang | Lokasi | Dampak Sightline | Sumber Bukti |
| --- | --- | --- | --- | --- |
| 1 | `ResidencySceneGroup` (`visible={active}`) + Vista Bay `PortalDoor` | `Zone1.tsx:498`, `PortalDoor.tsx:486-647` | **Blocker total:** interior asli 100% tertutup oleh kotak preview palsu dan flag `visible=false`. | `Zone1.tsx:498-523`, `PortalDoor.tsx:486-571` |
| 2 | Daun Pintu Kaca (`stileW = 0.11m`, palang tengah, `kickplate 0.44m`, transom bar) | `PortalDoor.tsx:657-715` | Mengurangi bukaan bersih di tengah (`x=0` lokal) sebesar `~0.22m` dan bagian bawah (`y < 0.44m`). | `PortalDoor.tsx:678-715` |
| 3 | Posisi `TheFoundersPrasasti` di Dinding Kanan (`x = +9.54, z = 0`) | Dinding kanan Room 1 (`Room01ExhibitionIntegration.tsx:147-156`) | Dari portal pintu (`x=0, z=+14` lokal melihat ke `-Z`), sudut ke `TheFoundersPrasasti` adalah `~34°` ke kanan (`atan2(9.54, 14)`). Hanya sebagian terlihat atau terpotong oleh jamb pintu (`±1.55m` di `z=+14`, half-FOV horizontal efektif melalui pintu dari jarak `2.6m` hanya `atan2(1.55, 2.6) ≈ 30.8°`). | `Room01ExhibitionIntegration.tsx:147-156`, `archwayLayout.ts:18, 40` |
| 4 | Bingkai Arsip Dinding Kiri (`x = -9.86, z = 7.5..-7.5`) | Dinding kiri Room 1 (`GalleryRoom01.tsx:185-209`) | Bay terdepan (`z = +7.5`, jarak `6.5m` dari pintu) berada di sudut `atan2(9.86, 6.5) ≈ 56.6°` — **di luar frustum** pandangan lurus dari aula (`30.8°`). | `GalleryRoom01.tsx:199` |
| 5 | Ketinggian & Jarak `RoomIntroBoard` (`z = -13.76`, jarak `27.76m` dari pintu) | Dinding belakang Room 1 (`Room01ExhibitionIntegration.tsx:115-123`) | Terlihat lurus di sumbu tengah (`x = 0`), tidak terhalang objek tengah (koridor tengah kosong), namun pada jarak `~30.3m` dari aula (`2.6m + 27.76m`), teks `RoomIntroBoard` kemungkinan kecil/kurang dominan sebagai *monumental centerpiece*. | `Room01ExhibitionIntegration.tsx:115-123`, `subRooms.ts:163` |
| 6 | 2x `Bookshelf` (`x = ±7.2, z = -13.52`) | Mengapit `RoomIntroBoard` | Tidak menghalangi `RoomIntroBoard`, berada di pinggir belakang (`atan2(7.2, 27.5) ≈ 14.7°`), masih masuk frustum lurus dari pintu. | `GalleryRoom01.tsx:179-180` |
