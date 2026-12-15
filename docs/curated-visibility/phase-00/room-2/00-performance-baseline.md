# Phase 00 — Performance Baseline: Room 2 (`penegerian-soekarno`)

**Mode:** READ-ONLY

---

## 1. Sistem Rendering yang Ada `[TERVERIFIKASI]`
- **Mounting:** On-demand di `Zone1.tsx:527-548` (tidak memakai `ResidencySceneGroup` persisten saat di Base Zone; langsung unmount saat keluar ruangan).
- **LOD:** `DiponegoroStatue` memiliki LOD (`patung_kuda_lod1.glb`, `patung_kuda_lod2.glb`); objek lain (2 `GabledArchivalVitrine`, `Kiosk`, 12 pilaster, 7 rusuk plafon, 4 panel boiserie) **tidak memiliki LOD** dan tidak memakai `InstancedMesh`.
- **Pencahayaan (`SubRoomLighting.tsx:14-51`):**
  - `0` shadow casters di semua preset (`High`, `Medium`, `Low`).
  - `3` `pointLight` koridor dinonaktifkan saat `isMobile=true`.
- **Objek Transparan:** 2x `GabledArchivalVitrine` (masing-masing 2 bidang kaca miring + 2 bidang kaca ujung = 8 mesh kaca transparan `opacity 0.28`).

## 2. Baseline Metrik Per Preset

| Metrik | High | Medium | Low | Status |
| --- | --- | --- | --- | --- |
| FPS / Frame Time | `[TIDAK DITEMUKAN]` | `[TIDAK DITEMUKAN]` | `[TIDAK DITEMUKAN]` | Perlu ukur manual (`?hud=1`) |
| Draw Calls (Room 2) | `[TIDAK DITEMUKAN]` | `[TIDAK DITEMUKAN]` | `[TIDAK DITEMUKAN]` | Perlu ukur manual (`?hud=1`) |
| Triangle Count (Room 2) | `[TIDAK DITEMUKAN]` | `[TIDAK DITEMUKAN]` | `[TIDAK DITEMUKAN]` | Perlu ukur manual (`?hud=1`) |
| Shadow Casters | `0` | `0` | `0` | `[TERVERIFIKASI]` (`SubRoomLighting.tsx`) |
| Objek Transparan | `8` mesh kaca vitrine | `8` mesh kaca vitrine | `8` mesh kaca vitrine | `[TERVERIFIKASI]` (`GalleryRoom02.tsx:143-163`) |

**Cara Pengukuran Manual:** Sama dengan Room 1 (`npm run preview`, `?hud=1&skipPreloader=1`, `1280x720`, masuk ke **Ruang 02**, diam di `[0, 1.65, 11.6]` menghadap `-Z`).
