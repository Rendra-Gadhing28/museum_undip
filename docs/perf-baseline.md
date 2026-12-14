# Performance & Repo Baseline (Fase 0)

Tanggal pengukuran: 2026-12-14  
Lingkungan uji: `vite preview` (production build `dist/`), headless Chrome `1280x720`, `?hud=1&skipPreloader=1`, cache dinonaktifkan.

---

## 1. Kebersihan Repo & Ukuran `dist/`

Paket mentah (`*2K-JPG`, `*4K-JPG`, `slate_floor_2k`, `stone_tiles_2k` — total 20 direktori termasuk seluruh file `.blend` dan `.exr` sumber tekstur) telah dipindahkan dari `public/textures/` ke `assets-src/textures/`.  
`assets-src/` telah ditambahkan ke `.gitignore` dan `.vercelignore`.

> Catatan: 3 file HDRI runtime aktif (`public/textures/hdri/*.exr`, total 8.07 MB) dan tekstur PBR WebP teroptimasi (`public/textures/pbr/`, 40.00 MB) tetap dipertahankan di `public/textures/` karena direferensikan langsung oleh runtime Zona 1–3.

- **Total ukuran `dist/`:** **104.62 MB** (`109,705,265` bytes) — **memenuhi target `< ~150 MB`** (turun dari ~880 MB sebelum pembersihan).

| Folder di `dist/` | Ukuran (MB) |
| --- | ---: |
| `textures/` | 48.11 |
| `assets/` | 28.49 |
| `audio/` | 26.12 |
| `draco/` | 1.01 |
| `basis/` | 0.56 |
| `data/` | 0.03 |

---

## 2. Waktu Load Awal (Desktop vs Fast 3G)

Diukur menggunakan `PerformanceNavigationTiming` dan `PerformancePaintTiming` dengan `Network.setCacheDisabled(true)`:

| Metrik | Desktop (Unthrottled) | Fast 3G (1.6 Mbps / 750 Kbps / 150 ms RTT) |
| --- | ---: | ---: |
| `DOMContentLoaded` | 261 ms (rentang 207–352 ms) | 6,228 ms |
| `load` event | 262 ms (rentang 208–353 ms) | 6,228 ms |
| First Contentful Paint (`FCP`) | 484–528 ms | 6,288 ms |
| Transfer awal hingga mount scene | ~36.47 MB (72–78 request) | 12.09 MB (39 request pada jendela awal; aset 3D lanjutan masih streaming) |

---

## 3. Waktu Build Geometri Prosedural (`performance.now()`)

Diinstrumentasikan langsung pada builder geometri prosedural Atrium Zona 1 (`src/gallery/Zone1/atrium/geometry/corinthianOrder.ts` dan `archwayGeometry.ts`), terekspos di `window.__PROC_GEO_TIMINGS__`:

| Builder Geometri | Waktu Build (Desktop) |
| --- | ---: |
| `createCorinthianCapitalGeometry(0.559)` | 38.2 – 41.3 ms |
| `createCorinthianCapitalGeometry(0.205)` | 9.8 – 17.5 ms |
| `createWallWithArchCutoutsGeometry(55x14.5)` (#1) | 1.5 – 2.9 ms |
| `createWallWithArchCutoutsGeometry(55x14.5)` (#2) | 1.3 – 3.0 ms |
| `createArchBarrelSoffitGeometry(r=1.55)` | 0.4 – 0.6 ms |
| **Total build geometri prosedural Atrium** | **~51 – 64 ms** |

---

## 4. Baseline `GraphicsDebugHUD` (Zona 1 — `ULTRA` / `HIGH`)

Pengukuran di headless Chrome sandbox (`WebKit WebGL`, `DPR 1.00`, `Shadow Map 4096² px`, `PCF`) vs browser lokal (`HIGH`):

| Metrik HUD (`ZoneGraphicsManager`) | Nilai Teramati (Headless Sandbox) | Nilai Browser Lokal (`?hud=1`, High) |
| --- | --- | --- |
| `FPS` / `frameTimeMs` | 144 FPS (`6.95 ms`) *(loop idle sebelum `<Suspense>` selesai)* | _Belum dicatat_ |
| `renderer.info.render.calls` (`Draw Calls`) | `0` *(Suspense Zona 1 belum selesai di headless sandbox)* | `1` *(terbaca dari `OutputPass` `FullScreenQuad` di akhir `EffectComposer`)* |
| `renderer.info.render.triangles` (`Triangles`) | `0` *(idem)* | `1` *(idem)* |
| `info.memory.textures` (`VRAM Textures`) | `0` *(idem)* | `68` |
| `info.memory.geometries` (`Geometries`) | `0` *(idem)* | `732` |

> **Catatan:** Pada mode `High` di Zona 1, `Zone1PostProcessing` (`EffectComposer`) menjalankan beberapa pass (`RenderPass` → `UnrealBloomPass` → `ShaderPass` → `OutputPass`). Karena `gl.info.autoReset` aktif, `gl.info.render.calls` dan `triangles` yang terbaca pada `sampleFrame()` berikutnya hanya mencerminkan pass terakhir (`OutputPass` 1 quad = 1 call, 1 triangle), sedangkan `info.memory.textures` (`68`) dan `info.memory.geometries` (`732`) mencerminkan total resource GPU yang teralokasi di scene. Untuk melihat draw calls & triangles scene sebenarnya, bisa diukur saat `Medium`/`Low` (tanpa `EffectComposer`) atau dengan menjumlahkan `gl.info.render` sebelum `composer.render()`.

---

## 5. Fase 1: Lighting & Shadow

Perubahan yang diterapkan:
- **Konsolidasi light Atrium:** Dikurangi dari ~23 light (pada `High`) menjadi **7 light konstan** di semua tier (`High` / `Medium` / `Low`) di `AtriumLighting.tsx`: `1 directionalLight` (sun), `1 hemisphereLight`, `1 ambientLight`, `1 spotLight` (statue key), dan `3 pointLight` fill strategis (tanpa mount/unmount antar tier, hanya penskalaan intensitas & `castShadow`).
- **Penggantian `RectAreaLight` & point light dekoratif:** 4 `RectAreaLight` (termasuk `RectAreaLightUniformsLib`, sehingga chunk `vendor-three-addons` turun dari **432.71 kB** ke **185.55 kB**) diganti dengan strip emissive di `ArchitecturalCornice.tsx` + HDRI environment; 3 point light chandelier dan 5 point light sconce diganti bulb emissive saja.
- **Shadow map & `autoUpdate = false`:** Resolusi shadow map sun diturunkan dari `4096² px` menjadi **`2048² px`** (`1024² px` di mobile), `gl.shadowMap.autoUpdate = false` diset di `ZoneGraphicsManager.ts`, dan `ZoneGraphicsManager.requestShadowUpdate(gl)` dipanggil sekali setelah scene siap & `gl.compileAsync(scene, camera)` selesai di `CanvasReadyNotifier` (`Zone1.tsx`).
- **Blob shadow avatar:** Ditambahkan mesh radial-gradient blob shadow ringan di bawah kaki avatar (`RobloxAvatar.tsx`, `castShadow = false` pada mesh avatar agar tidak meninggalkan bayangan statis saat bergerak).
- **Akurasi `GraphicsDebugHUD` pada `High`:** `Zone1PostProcessing.tsx` kini mengatur `gl.info.autoReset = false` dan memanggil `gl.info.reset()` di awal frame sebelum `composer.render()`, sehingga `Draw Calls` dan `Triangles` di HUD mencerminkan seluruh pass frame.

| Metrik Fase 1 | Nilai Teramati (Headless Sandbox) | Nilai Browser Lokal (`?hud=1`, High) |
| --- | --- | --- |
| `Shadow Map` | `2048² px` | _Verifikasi visual & FPS di browser lokal_ |
| `FPS` / `frameTimeMs` | 145 FPS (`6.91 ms`) | _Lengkapi setelah `npm run preview`_ |
| `Draw Calls` (akumulasi pass) | `0` *(headless Suspense)* | _Lengkapi setelah `npm run preview`_ |
| `Triangles` (akumulasi pass) | `0` *(headless Suspense)* | _Lengkapi setelah `npm run preview`_ |
| `vendor-three-addons` bundle | `185.55 kB` (turun 247.16 kB) | — |
