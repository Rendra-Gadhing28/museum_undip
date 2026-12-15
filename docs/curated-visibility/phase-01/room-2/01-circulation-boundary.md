# Phase 01 — Circulation Boundary: Room 2 (`penegerian-soekarno`)

**Mode:** READ-ONLY  
**Satuan:** meter (m), koordinat lokal `GalleryRoom02`.

---

## 1. Data Navigasi Dasar `[TERVERIFIKASI]`
- **Spawn:** `[0, 1.65, 11.6]` (`subRooms.ts:195`).
- **Bounds:** `X ∈ [-10.1, +10.1]`, `Z ∈ [-13.1, +13.1]`, `maxY = 6.3`.
- **Pintu Keluar:** `[0, 0, 13.96]`, bukaan bersih `3.10 m` (`X ∈ [-1.55, +1.55]`).

## 2. Zona Bebas Hambatan (Circulation Boundary)

| Zona | Koordinat `(X, Z)` | Lebar Minimum | Fungsi |
| --- | --- | --- | --- |
| **1. Threshold & Spawn** | `X ∈ [-2.2, +2.2]`, `Z ∈ [+10.0, +13.96]` | `4.4 m` | Area masuk/keluar pintu `exit-to-base-zone-02` & titik spawn. |
| **2. Koridor Utama (Karpet Crimson)** | `X ∈ [-1.7, +1.7]`, `Z ∈ [-10.5, +10.0]` | `3.4 m` | Sumbu lurus dari pintu ke `DiponegoroStatue`. |
| **3. Sirkulasi Keliling Vitrine Kiri** | `X ∈ [-9.5, -2.5]`, `Z ∈ [-6.0, +2.0]` (di luar footprint vitrine `[-6.93..-5.47, -4.88..+0.88]`) | `~1.8 m` celah sisi | Akses melihat 4 naskah dari segala sisi vitrine kiri. |
| **4. Sirkulasi Keliling Vitrine Kanan & Kiosk** | `X ∈ [+2.5, +9.5]`, `Z ∈ [-6.0, +8.5]` (di luar footprint vitrine & kiosk) | `~1.8 m` celah sisi | Akses melihat vitrine kanan dan mengklik `Kiosk` (`z = +6.6`). |
| **5. Akses Pandang Patung Diponegoro** | `X ∈ [-3.0, +3.0]`, `Z ∈ [-11.5, -9.5]` | `2.0 m` kedalaman | Ruang berdiri di depan `DiponegoroStatue` (`z = -12.65`). |
