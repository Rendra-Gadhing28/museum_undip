# Phase 00 — Performance Baseline: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY  
**Catatan:** Pengukuran runtime live (FPS, draw calls per preset di dalam Room 1) belum dijalankan pada sesi audit ini karena belum ada instrumentasi khusus per-subroom dan tidak boleh mengubah kode proyek. Data di bawah memisahkan fakta kode/dokumen yang `[TERVERIFIKASI]` dan metrik yang `[TIDAK DITEMUKAN]` (beserta cara mengukurnya).

---

## 1. Konfigurasi Rendering & Sistem yang Sudah Ada `[TERVERIFIKASI]`

1. **Preset Kualitas (`src/gallery/graphics/GraphicsQualityContext.tsx`, `MaterialLibrary.ts`, `Room01Lighting.tsx`):**
   - **High (`!isLowQuality && !isMediumQuality && !isMobile`):**
     - `Room01Lighting`: `2` shadow casters (`1 directionalLight` `2048²` + `1 spotLight` rear `1024²`), `3` chandelier `pointLight`, `2` wall-wash `pointLight`, `1` entrance `pointLight`, `2` `spotLight`, cove glow strips, `8` track canisters.
     - `Room01WallArchitecture` & `CeilingArchitecture`: seluruh ornamen aktif (`bayMedallion`, `friezeMedallion`, `dentil`, `rosettes`).
     - `glassBlockout`: `MeshPhysicalMaterial` (`clearcoat: 1.0`, `transparent: true`, `opacity: 0.24`, `depthWrite: false`).
   - **Medium (`isMediumQuality`):**
     - `Room01Lighting`: `1` shadow caster (`1 directionalLight` `1024²`; `rearSpotRef` `castShadow={false}`), semua practical light tetap aktif dengan intensitas lebih rendah.
   - **Low (`isLowQuality || isMobile`):**
     - `Room01Lighting`: `0` shadow casters, semua `pointLight`, `spotLight`, cove strips, dan track canisters **tidak dirender**. Hanya `ambientLight`, `hemisphereLight`, 2 `directionalLight`, dan instanced chandelier meshes.
     - `Room01WallArchitecture` & `CeilingArchitecture`: `bayMedallion`, `friezeMedallion`, `dentil`, `rosettes` **tidak dirender**.
     - `glassBlockout`: fallback `MeshStandardMaterial` (`transparent: true`, `opacity: 0.22`).
2. **LOD & Instancing (`Room01WallArchitecture.tsx:37-40`, `Room01CeilingArchitecture.tsx:29-32`, `MuseumFurniture.tsx:15-17`):**
   - Instancing aktif pada pilaster (6 draw calls), arched bays (6), archival cases (3), beams/borders/rosettes (~17), chandeliers & track cans (4).
   - LOD `<Detailed>` (>20m) hanya ada pada `Bookshelf` (2 unit). Tidak ada LOD pada `TheFoundersPrasasti` atau `RoomIntroBoard`.
3. **Scene Residency & Prefetch (`SceneResidencyManager.ts:34-56`, `PredictivePrefetcher.tsx:6-7`, `Zone1.tsx:498-523`):**
   - `RESIDENCY_POLICIES`: `high` (`maxResidentScenes: 3`, `maxGeometries: 900`, `maxTextures: 220`, `gracePeriodMs: 60s`), `medium` (`2`, `650`, `160`, `25s`), `low` (`1`, `450`, `110`, `5s`).
   - `PredictivePrefetcher` memicu prefetch Room 1 saat jarak avatar `<= 8.5m` atau hover `portal-yayasan-pendiri`, dan membatalkan di `>= 12.5m`.
4. **Hybrid Adaptive Visibility:** `[TIDAK DITEMUKAN]` di codebase saat ini (belum diimplementasikan).

---

## 2. Baseline Metrik Per Preset

Dari `docs/perf-baseline.md` (diukur `2026-12-14`, `1280x720`, headless Chrome vs browser lokal `?hud=1`), data spesifik **inside Room 1** belum dipisahkan:

| Metrik | High | Medium | Low | Status |
| --- | --- | --- | --- | --- |
| FPS (rata-rata / 1% low) | `[TIDAK DITEMUKAN]` | `[TIDAK DITEMUKAN]` | `[TIDAK DITEMUKAN]` | Perlu pengukuran manual |
| Draw Calls (inside Room 1) | `[TIDAK DITEMUKAN]` | `[TIDAK DITEMUKAN]` | `[TIDAK DITEMUKAN]` | Perlu pengukuran manual |
| Triangle Count (Room 1) | `[TIDAK DITEMUKAN]` | `[TIDAK DITEMUKAN]` | `[TIDAK DITEMUKAN]` | Perlu pengukuran manual |
| Memori Geometri / Tekstur | `732 geom / 68 tex` (Zona 1 High keseluruhan) | `[TIDAK DITEMUKAN]` | `[TIDAK DITEMUKAN]` | Dari `docs/perf-baseline.md:65-66` |
| Shadow Casters (Room 1) | `2` (`1 dir 2048²` + `1 spot 1024²`) | `1` (`1 dir 1024²`) | `0` | `[TERVERIFIKASI]` (`Room01Lighting.tsx:180,259`) |
| Objek Transparan (Room 1) | `4` sloped case glass (1 instanced mesh) + `8` medali/teks/salon overlay | Sama | Sama (fallback `MeshStandardMaterial`) | `[TERVERIFIKASI]` |

---

## 3. Cara Mengukur Baseline Secara Manual (Tanpa Mengubah Kode Proyek)

Aplikasi sudah memiliki `GraphicsDebugHUD` (`?hud=1`). Untuk mendapatkan baseline akurat Room 1 sebelum implementasi Phase 05:
1. Jalankan `npm run build` lalu `npm run preview`.
2. Buka browser dengan URL `http://localhost:4173/?hud=1&skipPreloader=1` pada resolusi `1280x720` (catat GPU yang digunakan, mis. integrated vs NVIDIA).
3. Masuk ke **Ruang 01 (`yayasan-pendiri`)**, diam di titik spawn `[0, 1.65, 11.4]` menghadap `-Z` (`RoomIntroBoard`).
4. Catat nilai `FPS`, `frameTimeMs`, `Draw Calls`, `Triangles`, `Geometries`, `Textures` dari `GraphicsDebugHUD` untuk masing-masing preset **High**, **Medium**, dan **Low**.
5. **Usulan instrumentasi opsional (butuh persetujuan terpisah):** Menambahkan *triangle/draw-call counter* khusus saat `activeRoomId === 'yayasan-pendiri'` atau logging `1% low FPS` selama 10 detik.
