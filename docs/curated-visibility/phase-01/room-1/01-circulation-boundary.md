# Phase 01 — Circulation Boundary: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY  
**Satuan:** meter (m), koordinat lokal `GalleryRoom01`.

---

## 1. Data Navigasi Dasar `[TERVERIFIKASI]`

- **Spawn Pengunjung:** `[0, 1.65, 11.4]` (`subRooms.ts:173`).
- **Navigasi `bounds` (`subRooms.ts:174-179`):** `X ∈ [-9.0, +9.0]`, `Z ∈ [-13.0, +13.0]`, `maxY = 7.7`.
- **Pintu Keluar:** `[0, 0, 13.96]`, lebar bukaan bersih `3.10 m` (`X ∈ [-1.55, +1.55]`, `archwayLayout.ts:17`).
- **Obstacles saat ini:** `undefined` (`subRooms.ts:161-181`).

---

## 2. Definisi Zona Bebas Hambatan (Circulation Boundary)

Setiap penataan ulang di Phase 04 **wajib** menjaga zona berikut tetap bebas 100% dari objek, pedestal, atau furnitur (`Y ∈ [0, 2.6m]`):

| Zona | Koordinat `(X, Z)` | Lebar Minimum | Fungsi |
| --- | --- | --- | --- |
| **1. Threshold & Landing Pintu** | `X ∈ [-2.4, +2.4]`, `Z ∈ [+10.0, +13.96]` | `4.8 m` | Area masuk/keluar pintu `exit-to-base-zone` dan titik spawn `[0, 1.65, 11.4]`. |
| **2. Koridor Utama (Central Axis)** | `X ∈ [-2.4, +2.4]`, `Z ∈ [-11.5, +10.0]` | `4.8 m` (mengikuti lebar `centerRunner` `GalleryRoom01.tsx:73`) | Jalur utama pengunjung dari pintu menuju `RoomIntroBoard` & akses ke kiri/kanan. |
| **3. Akses Lihat & Interaksi Kanan (`TheFoundersPrasasti`)** | `X ∈ [+5.0, +8.8]`, `Z ∈ [-5.2, +5.2]` | `3.8 m` | Ruang berdiri & mengklik 8 medali (`prasasti` berada di `x = 9.54`, podium hingga `x = 8.84`). |
| **4. Akses Lihat & Interaksi Kiri (4 Arsip Sejarah)** | `X ∈ [-8.8, -5.5]`, `Z ∈ [-9.0, +9.0]` | `3.3 m` | Ruang berdiri & melihat 4 `SalonItem` di depan *sloped cases* (`x = -9.90..-9.24`). |
| **5. Akses Lihat Belakang (`RoomIntroBoard`)** | `X ∈ [-4.0, +4.0]`, `Z ∈ [-12.5, -10.5]` | `2.0 m` kedalaman | Ruang berdiri di depan podium `RoomIntroBoard` (`z = -12.8..-14.0`). |

---

## 3. Diagram ASCII Circulation Boundary

```text
               zBack = -14.0m
  x = -10m +--------------------------------------------------+ x = +10m
           | [B]        [Rear Podium z=-13.4..-14]        [B] |
           |      +------------------------------------+      |
  z = -11.5|      |     [5] Akses Rear Board (2.0m)    |      |
           |  +---+------------------------------------+---+  |
           |  | [4]   |                            |  [3]  |  |
           |  | Akses |     [2] Koridor Utama      | Akses |  |
           |  | Kiri  |     Lebar Min = 4.8m       | Kanan |  |
           |  | (3.3m)|     X in [-2.4, +2.4]      | (3.8m)|  |
           |  |       |                            |       |  |
           |  +-------+----------------------------+-------+  |
  z = +10.0|          |  [1] Threshold & Spawn     |          |
           |          |      Z in [10.0, 13.96]    |          |
           +----------+---------[x=0,z=13.96]------+----------+
               zFront = +14.0m
```
