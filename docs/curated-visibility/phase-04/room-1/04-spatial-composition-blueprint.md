# Phase 04 — Spatial Composition Blueprint: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY (Blueprint; belum implementasi)  
**Prasyarat:** Phase 00–03 Room 1 disetujui; seluruh koleksi & furnitur **tidak diubah/digeser**.

---

## 1. Komposisi Ruang (Foreground / Midground / Background)

- **Foreground (`Z_room ∈ [+10.0, +14.0]` & Ceruk Portal `0.72 m`):**
  - Bingkai lengkung `PortalDoor` (`3.10m x 4.80m`) + kaca `clearGlass` (`opacity 0.22`) berfungsi sebagai **bingkai arsitektural alami** (*visual framing*).
  - Dinding depan Room 1 (`z = +14.0m`) dibuka (*cutout* `3.10m x 4.80m`) sehingga koridor lantai marmer & *centerRunner* langsung tersambung secara visual dari ambang pintu aula.
- **Midground (`Z_room ∈ [-10.0, +10.0]`):**
  - **Negative Space Tengah (`4.8 m` lebar):** Koridor `centerRunner` dibiarkan terbuka penuh (tidak menaruh objek di tengah) agar *Hero Sightline* tidak terputus dan sirkulasi tetap leluasa.
  - **Asimetri Terkendali Sisi Kiri vs Kanan:**
    - Sisi kanan (`X = +9.54`): `TheFoundersPrasasti` (`9.4m x 5.4m` emas & granit) + 2 Info Panel (`z = ±7.5`).
    - Sisi kiri (`X = -9.86`): 4 `SalonItem` arsip (`2.2m x 1.75m`) + 4 *sloped archival cases* dalam *arched bays*.
  - **Depth Perception:** 3 Chandelier (`z = +7.5, 0, -7.5`, `y = 7.25..8.10m`), 5 pasang pilaster Korintian (`z = ±10, ±5, 0`), dan ritme *coffered ceiling* (`8.2 m`) menciptakan lapisan perspektif kuat.
- **Background (`Z_room ∈ [-14.0, -10.0]`):**
  - **Primary Anchor:** `RoomIntroBoard` (`[0, 2.95, -13.76]`, `5.4m x 2.6m`) di atas Rear Stepped Podium, diapit Pilaster Korintian (`x = ±3.8`) dan 2 `Bookshelf` (`x = ±7.2, z = -13.52`).

---

## 2. Object Spacing & Circulation Preservation `[TERVERIFIKASI]`

Karena seluruh koleksi dan furnitur dipertahankan pada posisi asalnya:
- Jarak `RoomIntroBoard` ke pintu: `27.76 m` (sumbu tengah bebas hambatan).
- Jarak `Bookshelf` (`x = ±7.2`) ke batas koridor utama (`x = ±2.4`): `3.85 m` (aman dari Circulation Boundary).
- Jarak *sloped cases* kiri (`x = -9.58`, tepi `-9.24`) ke koridor utama: `6.84 m`.
- Jarak podium `TheFoundersPrasasti` (`x = 9.42`, tepi `8.84`) ke koridor utama: `6.44 m`.
- **0 overlap / collision**, seluruh 5 zona Circulation Boundary (`Phase 01`) terjaga 100%.

---

## 3. Denah ASCII: Kondisi Lama vs Baru

### Kondisi Lama (Saat di Aula Base Zone)
```text
  Aula Base Zone (-X) --> | Glass Portal | [Vista Bay Palsu 5.4x5.6m] | (Tertutup)
  Room 1 Asli: berada di [0,0,0] terpisah dengan visible = false
```

### Kondisi Baru (Blueprint Curated Visibility — World-Space Transform saat di Aula)
```text
  Aula Base Zone          Ceruk    Room 1 Asli (diputar +90 deg Y, origin [-37.22, 0, 20])
  [x > -22.46]   --->   | Kaca |  [Cutout 3.1x4.8m di z=+14]
                            |        |
                            |        v  (Koridor 4.8m kosong + 3 Chandeliers)
                   +--------+--------+--------+
                   | 4x SalonItem    |        |  TheFoundersPrasasti
                   | (-X lokal)      |  Hero  |  (+X lokal, emas)
                   |                 |  Line  |
                   | [Bookshelf]     v        |  [Bookshelf]
                   |        [RoomIntroBoard]  |  (Sorot belakang ditingkatkan)
                   +--------------------------+
```

---

## 4. Verifikasi On-Paper (Perbandingan Sightline Sebelum vs Sesudah) `[INFERENSI]`

| Sudut Pandang | Sebelum (Eksisting) | Sesudah (Blueprint) | Status Sirkulasi & Collision |
| --- | --- | --- | --- |
| **A. Main Hall** (`22.46 m`) | 0% interior asli (Vista Bay palsu) | **Hero Sightline aktif:** `RoomIntroBoard` + Rear Podium + Chandelier belakang terlihat penuh & lebih terang | Aman (0 objek di koridor) |
| **B1–B3. Approaching** (`12 m`, `6 m`, `2.6 m`) | 0% interior asli | Di `6 m`: + 2 `Bookshelf`; di `2.6 m`: seluruh dinding belakang, pilaster, tepi `Prasasti` & `decree-sk-1961` terlihat | Aman |
| **C1. Oblique Kiri** (`45°`) | 0% interior asli | **Secondary #1 (`TheFoundersPrasasti`)** & Info Panel `1956` terlihat jelas menembus kaca | Aman |
| **C2. Oblique Kanan** (`45°`) | 0% interior asli | **Secondary #2 (4x `SalonItem` & *sloped cases*)** terlihat berderet | Aman |
