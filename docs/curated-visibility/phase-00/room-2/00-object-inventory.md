# Phase 00 — Object Inventory: Room 2 (`penegerian-soekarno`)

**Mode:** READ-ONLY  
**Satuan:** meter (m), koordinat lokal `GalleryRoom02` (`[0, 0, 0]`).

---

## 1. Koleksi & Pameran Utama `[TERVERIFIKASI]`

| ID / Nama | Jenis | Posisi `(x, y, z)` | Rotasi | Skala | Bounding Size | Material / Catatan | Status LOD | Historis / Berurutan | Bukti |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `DiponegoroStatue` (`artwork-diponegoro-center`) | Patung Monumental | `(0, 0, -12.65)` (`zBack + 1.2`) | `0` | `0.95` | `~1.8 x 1.4 x ~3.5` (estimasi) | GLB (`patung_kuda`) + pedestal marmer | **Ada** (`patung_kuda_lod1/2.glb` di `DiponegoroStatue.tsx`) | Ya (Focal Heritage) | `GalleryRoom02.tsx:361-374` |
| `RoomIntroBoard` (`penegerian-soekarno`) | Papan Intro | `(0, 3.55, -13.69)` (`zBack + 0.16`) | `0` | `1` | `5.50 x 1.42 x ~0.15` | Canvas texture (`prussian-regal`) | Tidak ada | Ya (Identitas Ruang) | `GalleryRoom02.tsx:351-358` |
| `InteractiveAudiovisualKiosk` (`archives-soekarno-1960`) | Kios Interaktif Pidato 1960 | `(6.2, 0, 6.6)` | `ry = -π/5` | `1` | `1.44 x 0.54 x ~1.5` | Walnut + Gold + Screen Emissive + `<Text>` | Tidak ada | Ya (Pidato Soekarno 1960) | `GalleryRoom02.tsx:173-263, 626-635` |
| `GabledArchivalVitrine` (Kiri) | Etalase Kaca Prisma (4 dokumen) | `(-6.2, 0, -2.0)` | `0` | `1` | `1.46 x 5.76 x 1.34` | Walnut, Navy, Gold, `glass` (`opacity 0.28`) | Tidak ada | Ya (Naskah Pidato & Dekrit) | `GalleryRoom02.tsx:47-167, 610-617` |
| `GabledArchivalVitrine` (Kanan) | Etalase Kaca Prisma (4 dokumen) | `(6.2, 0, -2.0)` | `0` | `1` | `1.46 x 5.76 x 1.34` | Sama dengan di atas | Tidak ada | Ya (Naskah Pidato & Dekrit) | `GalleryRoom02.tsx:618-625` |
| 4x Side Value Panels (Boiserie) | Panel Nilai & Kronologi | `(±10.92, 3.15, ±4.8)` | `±π/2` | `1` | `3.40 x 2.35 x 0.08` | Gold frame + `#182b45` + `<Text>` | Tidak ada | Ya (4 nilai & milestone 1960–61) | `GalleryRoom02.tsx:473-498, 549-564` |

---

## 2. Furnitur, Arsitektur & Pencahayaan `[TERVERIFIKASI]`

| ID / Nama | Jenis | Posisi `(x, y, z)` | Ukuran / Jumlah | Material / Intensitas | Bukti |
| --- | --- | --- | --- | --- | --- |
| 2x `Bench` | Bangku Galeri | `(-6.2, 0, 6.6)` & `(-6.2, 0, -8.6)` | `0.95 x 2.70 x 0.48` | Walnut + Velvet `#1b2f4a` | `GalleryRoom02.tsx:636-644` |
| `MonumentalRecessedPortal` | Bingkai Relung Belakang | `(0, 0, -13.85)` | Lebar `~7.9 m`, tinggi `~5.6 m` | Ivory + Walnut + Navy Velvet | `GalleryRoom02.tsx:273-348` |
| 12x Pilasters + `HeritageWallSconce` | Arsitektur Dinding | `(±10.92, 3.85, ±12/±7.2/±2.4)` | 6 per sisi | Ivory + Gold + Sconce | `GalleryRoom02.tsx:533-546` |
| Plafon 7 Rusuk + Track Canisters + `regal-lantern` | Plafon & Lampu Hias | `y = 5.95..6.8 m` | 7 rusuk, 9 canisters, lanterns | Ivory + Gold + Emissive | `GalleryRoom02.tsx:573-607` |
| `SubRoomLighting` (`slate-gallery`) | Pencahayaan | Global + `z = ±7.84, 0` (`y = 6.2`) | `ambient 3.35`, `hemi 1.0`, `dir 1.08` (no shadow), 3 `pointLight 3.4` (non-mobile) | **0 shadow caster** | `SubRoomLighting.tsx:14-51` |
