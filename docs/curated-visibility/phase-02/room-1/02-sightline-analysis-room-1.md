# Phase 02 — Glass Portal Sightline Analysis: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY  
**Prasyarat:** Phase 00 & Phase 01 Room 1 disetujui.  
**Metode Analisis:** Analisis geometri *ray/frustum* 3D dari koordinat proyek `[INFERENSI]` pada skenario **post-cutout** (bukaan dinding depan `3.10m x 4.80m` disetujui di Phase 01, Room 1 ditempatkan di belakang ceruk `PortalDoor` pada `[-37.22, 0, 20.0]` dengan `rotationY = +π/2`, dan *Vista Bay* dimatikan). Kondisi eksisting sebelum implementasi (*Vista Bay* aktif, `ResidencySceneGroup visible=false`) ditandai `[TERVERIFIKASI]`.  
**Parameter Kamera Default Proyek (`Zone1.tsx:375`, `layout.ts:22`):** `EYE_HEIGHT = 1.65 m`, `FOV = 56°` (Desktop).

---

## 0. Kondisi Eksisting Saat Ini `[TERVERIFIKASI]`
Sebelum Phase 05 diimplementasikan, dari ketiga sudut pandang (Main Hall, Approaching, Oblique), **0% interior asli Room 1 terlihat** karena `ResidencySceneGroup` menyetel `visible={false}` saat di Base Zone (`Zone1.tsx:498-523`) dan `PortalDoor.tsx:486-571` menampilkan kotak *Vista Bay* palsu sedalam `5.6 m`. Seluruh analisis di bawah adalah proyeksi geometri jika interior asli Room 1 dibuka di balik kaca portal.

---

## 1. Definisi Tiga Sudut Pandang (Titik Kamera Konkret)

Portal Room 1 di Base Zone berada di `[-22.46, 0, 20.0]`, `rotationY = +π/2`, bukaan bersih `3.10 m` (`Z_world ∈ [18.45, 21.55]`), `apexY = 4.80 m`, `revealDepth = 0.72 m` (`archwayLayout.ts:17-26`).

| Sudut Pandang | Titik Kamera `(X, Y, Z)` World | Target Pandang | Jarak ke Kaca | FOV |
| --- | --- | --- | --- | --- |
| **A. Main Hall View** | `[0.0, 1.65, 20.0]` (tengah aula) | `[-22.46, 1.65, 20.0]` (`-X`) | `22.46 m` | `56°` |
| **B1. Approaching (Jauh)** | `[-10.46, 1.65, 20.0]` | `[-22.46, 1.65, 20.0]` (`-X`) | `12.00 m` | `56°` |
| **B2. Approaching (Sedang)** | `[-16.46, 1.65, 20.0]` | `[-22.46, 1.65, 20.0]` (`-X`) | `6.00 m` | `56°` |
| **B3. Approaching (Dekat / Return)** | `[-19.86, 1.65, 20.0]` (`subRooms.ts:50`) | `[-22.46, 1.65, 20.0]` (`-X`) | `2.60 m` | `56°` |
| **C1. Oblique Kiri (Selatan)** | `[-16.46, 1.65, 26.0]` (sudut `45°`) | `[-22.46, 1.65, 20.0]` | `8.49 m` | `56°` |
| **C2. Oblique Kanan (Utara)** | `[-16.46, 1.65, 14.0]` (sudut `45°`) | `[-22.46, 1.65, 20.0]` | `8.49 m` | `56°` |

---

## 2. Hasil Analisis Visibilitas per Sudut Pandang `[INFERENSI]`

### A. Main Hall View (`[0.0, 1.65, 20.0]`, jarak `22.46 m`)
- **Sudut buka horizontal efektif lewat ceruk portal:** `±3.82°` (`atan(1.55 / 23.18)`). Lebar bidang pandang di dinding belakang (`Z_room = -13.76`, total jarak `50.94 m`) adalah `±3.41 m` (`6.82 m`).
- **Terlihat Penuh:** `RoomIntroBoard` (`X ∈ [-2.70, +2.70]`), *center floor runner* (`Z_room < +6.5m`), *wall medallion* belakang (`Y = 7.01m`).
- **Terlihat Sebagian:** Rear Stepped Podium (`±3.41 m` dari `±3.90 m`), Rear Pilasters (`X = ±3.8m` terpotong tepi jamb), Chandelier belakang (`Z = -7.5m`, hanya bagian ring bawah `Y ≈ 7.25m`).
- **Tidak Terlihat:** `TheFoundersPrasasti` (`X = +9.54`), 4x `SalonItem` (`X = -9.86`), 2x Info Panel (`X = +9.86`), 2x `Bookshelf` (`X = ±7.2`).
- **Pembagian Kedalaman:**
  - *Foreground:* Kusen & daun pintu kaca `PortalDoor` (`0..0.72 m`).
  - *Midground:* Lantai `centerRunner` kosong & bayangan cahaya tengah (`Z_room ∈ [+6.5, -8.0]`).
  - *Background:* `RoomIntroBoard` + Rear Stepped Podium + dinding belakang (`Z_room = -13.76`).

### B. Approaching View (`12.0 m`, `6.0 m`, `2.6 m`)
| Jarak | Sudut Buka Portal | Lebar Terlihat di `Z=-13.76` | Terlihat Penuh | Terlihat Sebagian | Tidak Terlihat |
| --- | --- | --- | --- | --- | --- |
| **B1 (`12.0 m`)** | `±6.95°` | `±4.93 m` | `RoomIntroBoard`, Rear Podium, Rear Pilasters | Chandelier tengah & belakang | `Bookshelf`, `Prasasti`, 4x `SalonItem`, Info Panels |
| **B2 (`6.0 m`)** | `±12.99°` | `±7.95 m` | `RoomIntroBoard`, Rear Podium, **2x `Bookshelf` (`±7.2`)**, Chandelier belakang & tengah | Dinding samping belakang (`Z < -8m`) | `TheFoundersPrasasti` (ujung belakang di `Z=-4.7` butuh `±9.54m`, baru terbuka `±5.86m`) |
| **B3 (`2.6 m`)** | `±25.02°` | `±14.51 m` (seluruh lebar `20m`!) | `RoomIntroBoard`, 2x `Bookshelf`, seluruh dinding belakang, 2 Chandelier | `TheFoundersPrasasti` (bagian belakang `Z ∈ [-4.7, -3.1]`), `decree-sk-1961` (`Z=-7.5`), Info Panel `1957` (`Z=-7.5`) | `SalonItem` #1–#3 (`Z ≥ -2.5`), Info Panel `1956` (`Z=+7.5`), sisi depan `Prasasti` |

- **Pembagian Kedalaman (B3):**
  - *Foreground:* Daun pintu kaca, `centerRunner` depan, Chandelier depan-tengah.
  - *Midground:* Koridor tengah, tepi belakang `TheFoundersPrasasti` (kanan) & `decree-sk-1961` (kiri).
  - *Background:* `RoomIntroBoard`, Rear Podium, dan 2x `Bookshelf` mengapit.

### C. Oblique View (`45°` dari Kiri & Kanan, jarak `8.49 m`)
- **C1 — Oblique Kiri / Selatan (`[-16.46, 1.65, 26.0]`):**
  - Garis pandang masuk mengarah ke dinding kanan Room 1 (`+X_room`), memotong `X_room = +10.0` di sekitar `Z_room ≈ +4.0 m`.
  - **Terlihat Penuh/Sebagian:** `TheFoundersPrasasti` (`X = +9.54, Z ∈ [-4.7, +4.7]`, khususnya bagian depan-tengah dan medali pendiri!), Info Panel `AKTA PENDIRIAN 1956` (`X = +9.86, Z = +7.5`), sebagian lantai & chandelier.
  - **Tidak Terlihat:** `RoomIntroBoard` (tertutup jamb kanan), dinding kiri (`4x SalonItem`), `Bookshelf`.
- **C2 — Oblique Kanan / Utara (`[-16.46, 1.65, 14.0]`):**
  - Garis pandang masuk mengarah ke dinding kiri Room 1 (`-X_room`), memotong `X_room = -10.0` di sekitar `Z_room ≈ +4.0 m`.
  - **Terlihat Penuh/Sebagian:** `archives-notary-1956` (`Z = +2.5`), `decree-sk-mendikbud-1960` (`Z = -2.5`), sebagian `history-sejarah-lahirnya-undip` (`Z = +7.5`), *sloped archival cases*, dan deretan *arched bays*.
  - **Tidak Terlihat:** `RoomIntroBoard` (tertutup jamb kiri), `TheFoundersPrasasti`, dinding kanan.

---

## 3. Occlusion Map (Siapa Menutup Siapa) `[INFERENSI]`

1. **Jamb & Dinding Portal Base Zone (`X_room = ±1.55m`):** Menutup seluruh bagian samping ruangan (`TheFoundersPrasasti`, 4x `SalonItem`) dari Main Hall (`A`) dan `B1–B2`.
2. **Meeting Stile Daun Pintu Kaca (`stileW = 0.11m x 2 = 0.22m` di `X_room = 0`, `PortalDoor.tsx:678`):** Membelah tepat di tengah garis pandang lurus ke `RoomIntroBoard` pada sudut `A` dan `B`.
3. **Kickplate Bawah Daun Pintu (`tinggi 0.44 m`, `PortalDoor.tsx:706`):** Menutup lantai depan Room 1 (`Z_room > +6.5 m` dari `Main Hall`).
4. **Dinding Depan Room 1 (`z = +14.0m`) saat belum ada cutout:** Menutup 100% ruangan (sudah disetujui untuk *cutout* di Phase 01).
5. **Tidak ada oklusi antar-koleksi di dalam Room 1:** Koridor tengah kosong (`centerRunner`), sehingga `Bookshelf` (`±7.2`), `TheFoundersPrasasti` (`+9.54`), dan `SalonItem` (`-9.86`) tidak saling menutupi satu sama lain.

```text
  [Kamera Aula A/B] ---> |  Jamb (-1.55) |  [Kaca + Stile 0.22m]  | Jamb (+1.55)  |
                         |               |                        |               |
   (Tertutup Jamb)       |               v  (Hero Sightline)      |   (Tertutup)  |
   4x SalonItem (-9.86)  |    Koridor Tengah Kosong (27.76m)      |  Prasasti     |
                         |               |                        |  (+9.54)      |
                         |               v                        |               |
                         |       [RoomIntroBoard 5.4x2.6m]        |               |
```

---

## 4. Pengaruh Rangka Pintu, Kaca, & Pencahayaan `[INFERENSI]`

- **Rangka Pintu & Stile:** *Meeting stile* selebar `0.22 m` tepat di sumbu `x = 0` memotong teks tengah `RoomIntroBoard` dari aula. Jika pintu hanya dibuka saat masuk, pengurangan lebar *stile* tengah atau penyesuaian posisi teks/sorotan di dalam Room 1 perlu diperhatikan (tanpa mengubah struktur utama portal).
- **Transparansi & Pantulan Kaca (`clearGlass`):** `opacity: 0.22`, `roughness: 0.08`, `color: '#dcecf8'` (`PortalDoor.tsx:231-239`). Cukup jernih untuk melihat interior, namun karena Room 1 menggunakan dinding beton charcoal gelap (`wallField` `#a8abb0` + bayangan) sedangkan Aula Base Zone sangat terang (`AtriumSky` + `GodRays` + exposure `0.92` vs subroom `1.14`, `Zone1.tsx:71`), **kontras pencahayaan aula vs interior** dapat membuat interior Room 1 tampak agak gelap/redup dari jauh jika pencahayaan *background* (`RoomIntroBoard` + dinding belakang) tidak cukup kuat.

---

## 5. Kandidat Visual Anchors & Sightlines

- **Kandidat Primary Visual Anchor:**
  1. **`RoomIntroBoard` + Rear Stepped Podium + Pilaster Belakang (`[0, 2.95, -13.76]`):** Satu-satunya koleksi yang terlihat **100% penuh dari Main Hall (`A`) hingga Approaching (`B1–B3`)**, berada di sumbu simetris pintu, dan disorot langsung oleh `spotLight` Rear Hero (`Room01Lighting.tsx:250`).
  2. **`TheFoundersPrasasti` (`[9.54, 0.20, 0]`):** Bobot sejarah sangat tinggi (8 pendiri + logo emas), namun **tidak terlihat sama sekali** dari `A`, `B1`, `B2` (baru terlihat dari `Oblique Kiri C1` dan ujungnya di `B3`).
- **Kandidat Secondary Visual Anchors:**
  1. `TheFoundersPrasasti` (terlihat saat berjalan ke sisi selatan/kiri portal `C1` dan saat mendekat `B3`).
  2. Deretan `SalonItem` Arsip Sejarah dinding kiri (`C2` & `B3`).
  3. 3x Chandeliers + Coffered Ceiling + `Bookshelf` kiri-kanan (`B2`–`B3`), memberi kedalaman ruang (*vertical grandeur* `8.2 m`).
- **Hero Sightline (Garis Pandang Terkuat):** Dari tengah aula `[0, 1.65, 20.0]` → menembus Glass Portal `[-22.46, 1.65, 20.0]` → menyusuri *centerRunner* → mengunci **`RoomIntroBoard` (`[0, 2.95, -13.76]`)**.
- **Secondary Sightline:**
  - *Oblique Selatan (`C1`):* dari arah patung/tengah aula selatan → menembus kaca → mengunci **`TheFoundersPrasasti` (`[9.54, 3.2, 0]`)**.
  - *Oblique Utara (`C2`):* dari arah utara aula → menembus kaca → menyapu **4x `SalonItem` dinding kiri (`[-9.86, 2.85, +7.5..-7.5]`)**.
- **Objek yang Hanya Terlihat dari Satu Sudut:**
  - `TheFoundersPrasasti` & Info Panel `1956` hampir eksklusif terlihat dari **Oblique Kiri (`C1`)** (plus ujung belakang di `B3`).
  - `SalonItem` #1–#3 (`Z ≥ -2.5`) hanya terlihat dari **Oblique Kanan (`C2`)**.

---

## Keputusan Terkunci Phase 02 (Disetujui User)
1. Penyesuaian intensitas sorotan `RoomIntroBoard` & dinding belakang pada Phase 04: **disetujui** (tetap menjaga keseimbangan agar tidak *blown-out* saat di dalam Room 1).
2. Isi ruangan (koleksi & furnitur): **tidak diubah / tidak digeser**; fokus kurasi pada pencahayaan dan visibilitas asli melalui Glass Portal.
