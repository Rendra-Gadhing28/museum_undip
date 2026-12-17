# Performance & Repo Baseline (Fase 0)

Tanggal pengukuran: 2026-12-14  
Lingkungan uji: `vite preview` (production build `dist/`), headless Chrome `1280x720`, `?hud=1&skipPreloader=1`, cache dinonaktifkan.

---

## 1. Kebersihan Repo & Ukuran `dist/`

Paket mentah (`*2K-JPG`, `*4K-JPG`, `slate_floor_2k`, `stone_tiles_2k` — total 20 direktori termasuk seluruh file `.blend` dan `.exr` sumber tekstur) telah dipindahkan dari `public/textures/` ke `assets-src/textures/`.  
`assets-src/` telah ditambahkan ke `.gitignore` dan `.vercelignore`.

> Catatan: 3 file HDRI runtime aktif (`public/textures/hdri/*.exr`, total 8.07 MB) dan tekstur PBR WebP teroptimasi (`public/textures/pbr/`, 40.00 MB) tetap dipertahankan di `public/textures/` karena direferensikan langsung oleh runtime Zona 1–3.

- **Total ukuran `dist/` (audit O-0):** **83,12 MB** (`87.156.989` bytes, 313 file) — **memenuhi target `< ~95 MB`** (turun dari 104,62 MB pada pengukuran awal Fase 0). Total `public/` = **79,49 MB** (`83.352.125` bytes, 280 file).

| Folder di `dist/` | Ukuran (MB) |
| --- | ---: |
| `textures/` (KTX2 + HDRI + emblem) | 37,26 |
| `audio/` (144 MP3 lazy-load) | 17,62 |
| `assets/` (JS/CSS chunks + GLB + exhibit) | 14,59 |
| `video/` (`undip-profile.mp4` + poster) | 12,76 |
| `basis/` (`basis_transcoder.wasm/.js`) | 0,56 |
| `data/` & root (`og-image.jpg`, `favicon.svg`, `index.html`) | 0,34 |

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


---

## 6. Guard Anggaran Performa & Telemetri (O-6)

### A. Cara Menjalankan & Membaca Guard Anggaran (`npm run budget`)

Jalankan pemeriksaan otomatis terhadap `dist/`, `public/`, dan `src/gallery/runtime/ktx2Manifest.json` menggunakan:

```bash
npm run budget
```

Skrip `scripts/check-budget.mjs` membandingkan nilai terukur terhadap `perf-budget.json` dan keluar dengan kode `1` apabila ada aturan berstatus `FAIL`.

| Kategori / Aturan | Batas (`perf-budget.json`) | Keterangan |
| --- | --- | --- |
| Total `dist/` | `<= 95 MB` | Menjaga ukuran deploy tetap ramping |
| `dist/textures/`, `audio/`, `video/`, `assets/`, `basis/` | `40 / 19 / 18 / 18 / 1 MB` | Batas per kategori |
| Chunk JS tunggal terbesar (raw) | `<= 550 KB` | Mencegah bundle vendor/zona membengkak |
| Total CSS (raw) | `<= 120 KB` | Menjaga CSS jalur kritis tetap ringan |
| GLB tunggal / total | `<= 1,7 MB` / `<= 6,0 MB` | Batas aset 3D di `public/` |
| Estimasi jalur kritis (`low` / `mid` / `high`) | `<= 10 / 18 / 22 MB` | Target first-load HP lemah `<= 10 MB` |
| Resolusi KTX2 | Maks `2048px`; peta linear (`roughness`/`ao`/`metalness`) maks `1024px` | Mencegah tekstur frekuensi-rendah 2K |
| Kebersihan aset & header | `0` file 0-byte, `0` orphan, `0` broken ref, `0` `immutable` non-hash | Mencegah aset mati dan cache stale |

### B. Anggaran Runtime per Ruang (Pengukuran Perangkat Nyata)

Metrik runtime tidak dapat diuji secara statis oleh CI dan harus diukur melalui `?hud=1` (`window.__ZONE_GFX_METRICS__` & `window.__MUSEUM_GPU__`):

* **Target Mobile (`low`):** `>= 30 FPS`, `drawCalls <= 150`, `vramEstimatedMB <= 250 MB`.
* **Target Desktop (`high`):** `>= 60 FPS`, `vramEstimatedMB <= 500 MB`.

| Ruang / Zona | Tier | Baseline Draw Calls | Baseline Triangles | `<Text>` | Light Dinamis | Baseline VRAM (MB) | FPS Terukur |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Atrium Utama | Low / High | | | ~2+ | 7 | | |
| Ruang 1 (`yayasan-pendiri`) | Low / High | | | 2 | — | | |
| Ruang 2 (`penegerian-soekarno`) | Low / High | | | 4 | 1+ | | |
| Ruang 3 (`rektorat-pimpinan`) | Low / High | | | 6 | 6+ | | |
| Ruang 4 (`pembangunan-kampus`) | Low / High | | | 4 | 1+ | | |
| Ruang 5 (`muladi-dome`) | Low / High | | | 20 | 1+ | | |
| Zona 2 Hub | Low / High | | | 8 | 4 | | |
| Zona 3 Theater | Low / High | | | — | 5 | | |

### C. Membaca Dashboard Sentry

Jika `VITE_SENTRY_DSN` aktif, periksa tag dan event berikut:
* **Tag segmentasi:** `museum.tier`, `device.class`, `device.mem_bucket`, `device.cpu_bucket`, `net.effective_type`, `ua.os_family`, `ua.browser_family`.
* **Metrik & Event:** `perf.load_lifecycle` (waktu muat & byte kritis), `asset.load_error` (kegagalan KTX2/GLB/video/audio), `webgl.context_event`, `perf.tier_change` (osilasi tier), `room.transition` (durasi mount & plateau GPU), serta `perf.session_summary` (distribusi P50/P95 frame-time & long task).

### D. Bagaimana Mengubah Anggaran Dengan Sengaja

Batas di `perf-budget.json` **tidak boleh** dinaikkan hanya agar CI lolos tanpa alasan teknis. Jika penambahan fitur memang membutuhkan penyesuaian batas:
1. Dokumentasikan alasan teknis, aset/chunk penyebab kenaikan, dan alternatif optimasi yang sudah dicoba pada deskripsi PR.
2. Perbarui nilai di `perf-budget.json` dan perbarui tabel baseline di `docs/perf-baseline.md` dalam commit yang sama.
3. Jalankan `npm run budget` dan verifikasi ulang metrik runtime di `?hud=1` pada perangkat target.

### E. Protokol Uji Perangkat Nyata (HP Lemah & Laptop Standar)

1. **Persiapan URL & Perangkat:**
   * Buka URL build/preview dengan `?hud=1` (contoh: `https://.../ ?hud=1` atau `http://localhost:4173/?hud=1`).
   * **Perangkat uji minimal:** 1 HP Android kelas bawah/menengah (RAM 3–4 GB) via `chrome://inspect` dan 1 laptop standar.
2. **Pengukuran First Load (Throttling Jaringan):**
   * Buka DevTools → Network → centang *Disable cache* → uji pada profil **Fast 4G** dan **Slow 4G**.
   * Catat waktu hingga tombol **"Masuk Museum"** aktif dan total transfer (MB).
3. **Urutan Kunjungan & Siklus 10x:**
   * Berjalan di **Atrium** (±10 detik) → masuk **Ruang 1** → keluar ke Atrium → masuk **Ruang 5 (Muladi Dome)** → keluar → uji **Zona 2** dan **Zona 3**.
   * Lakukan siklus masuk-keluar ruang berulang (10x) untuk memverifikasi `geometries` dan `textures` kembali ke plateau yang stabil (`leakSuspected: false`).
4. **Ekspor Laporan Sesi:**
   * Buka **GFX HUD** (pojok kiri/tombol HUD) → klik **"Salin Laporan Sesi (JSON)"** → tempelkan JSON ringkas tersebut untuk evaluasi bersama tim.
