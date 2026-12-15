# Phase 02 — Glass Portal Sightline Analysis: Room 2 (`penegerian-soekarno`)

**Mode:** READ-ONLY  
**Prasyarat:** Phase 00 & 01 Room 2 disetujui.  
**Metode:** Analisis geometri *ray/frustum* 3D `[INFERENSI]` pada skenario **post-cutout** (`3.10m x 4.80m` pada `z = +14.0m`, Room 2 di `[+37.22, 0, +12.0]`, `rotationY = -π/2`, *Vista Bay* dimatikan). Kondisi eksisting (*Vista Bay* aktif, tidak di-mount) ditandai `[TERVERIFIKASI]`.  
**Parameter Kamera:** `EYE_HEIGHT = 1.65 m`, `FOV = 56°`.

---

## 0. Kondisi Eksisting `[TERVERIFIKASI]`
Room 2 belum di-mount saat di Base Zone (`Zone1.tsx:527-548`) dan `PortalDoor.tsx:573-589` menampilkan *Vista Bay* tiruan (`room02`). Saat ini **0% interior asli** terlihat dari aula.

---

## 1. Definisi Tiga Sudut Pandang (Portal di `[+22.46, 0, +12.0]`, `ry = -π/2`)

| Sudut Pandang | Titik Kamera `(X, Y, Z)` World | Target Pandang | Jarak ke Kaca | FOV |
| --- | --- | --- | --- | --- |
| **A. Main Hall View** | `[0.0, 1.65, 12.0]` | `[+22.46, 1.65, 12.0]` (`+X`) | `22.46 m` | `56°` |
| **B1. Approaching (Jauh)** | `[10.46, 1.65, 12.0]` | `[+22.46, 1.65, 12.0]` | `12.00 m` | `56°` |
| **B2. Approaching (Sedang)** | `[16.46, 1.65, 12.0]` | `[+22.46, 1.65, 12.0]` | `6.00 m` | `56°` |
| **B3. Approaching (Dekat / Return)** | `[19.86, 1.65, 12.0]` (`subRooms.ts:68`) | `[+22.46, 1.65, 12.0]` | `2.60 m` | `56°` |
| **C1. Oblique Kiri (Utara)** | `[16.46, 1.65, 6.0]` (sudut `45°`) | `[+22.46, 1.65, 12.0]` | `8.49 m` | `56°` |
| **C2. Oblique Kanan (Selatan)** | `[16.46, 1.65, 18.0]` (sudut `45°`) | `[+22.46, 1.65, 12.0]` | `8.49 m` | `56°` |

---

## 2. Hasil Analisis Visibilitas per Sudut Pandang `[INFERENSI]`

- **A. Main Hall View (`22.46 m`, sudut buka `±3.82°`, lebar di `z=-12.65` adalah `±3.33 m`):**
  - *Terlihat Penuh:* `DiponegoroStatue` (`[0, 0, -12.65]`), karpet crimson (`Z_room < +6.5m`), rusuk plafon belakang, *track lighting* tengah.
  - *Terlihat Sebagian:* `MonumentalRecessedPortal` (`±3.33 m` dari `±3.95 m`), `RoomIntroBoard` (`[0, 3.55, -13.69]` — bagian bawah tertutup siluet patung).
  - *Tidak Terlihat:* 2x `GabledArchivalVitrine` (`±6.2`), `Kiosk` (`+6.2`), 2x `Bench`, 4x Side Value Panels.
  - *Kedalaman:* Foreground = kaca `PortalDoor`; Midground = karpet crimson & rusuk plafon; Background = `DiponegoroStatue` + `MonumentalRecessedPortal`.
- **B. Approaching View:**
  - **B1 (`12.0 m`, `±6.95°`, `±4.80 m` di `z=-12.65`):** `MonumentalRecessedPortal` penuh; vitrine masih di luar frustum.
  - **B2 (`6.0 m`, `±12.99°`, `±7.69 m` di `z=-12.65`):** Ujung belakang kedua `GabledArchivalVitrine` (`X=±6.2`, tepi `±5.47 m`) mulai masuk di sisi kiri-kanan!
  - **B3 (`2.6 m`, `±25.02°`, `±14.01 m` di `z=-12.65`, `±9.02 m` di `z=-2.0`):** **Kedua `GabledArchivalVitrine`**, `Bench` belakang (`[-6.2, 0, -8.6]`), dan sebagian Panel Boiserie belakang (`Z=-4.8`) terlihat penuh! Hanya `Kiosk` (`[6.2, 0, 6.6]`) & `Bench` depan (`[-6.2, 0, 6.6]`) belum masuk.
- **C. Oblique View (`45°`, `8.49 m`):**
  - **C1 (Utara):** Melihat ke sisi kiri Room 2 (`-X_room`): **`GabledArchivalVitrine` Kiri**, **`Bench` depan**, dan Panel `KEADILAN & PENGABDIAN`. `DiponegoroStatue` tertutup jamb.
  - **C2 (Selatan):** Melihat ke sisi kanan Room 2 (`+X_room`): **`InteractiveAudiovisualKiosk` (`[6.2, 0, 6.6]`)**, **`GabledArchivalVitrine` Kanan**, dan Panel `PENEGERIAN 1960–1961`.

---

## 3. Occlusion Map `[INFERENSI]`

1. **Jamb Portal (`±1.55 m`):** Menutup vitrine & `Kiosk` dari tengah aula (`A`, `B1`).
2. **Meeting Stile Tengah (`0.22 m` di `X_room = 0`):** Membelah tepat sumbu tengah `DiponegoroStatue` dari `A` dan `B`.
3. **Oklusi Internal (`DiponegoroStatue` → `RoomIntroBoard`):** Bagian kepala/tombak patung di `z = -12.65` (`Y ≈ 2.8..3.5m`) menumpangi bagian bawah `RoomIntroBoard` (`z = -13.69`, `Y = 2.84..4.26m`).

```text
  [Kamera A/B] ---> | Jamb | [Kaca + Stile 0.22m] | Jamb |
                    |      v  (Hero Sightline)    |      |
   (Vitrine Kiri)   |  Karpet Crimson (3.4m)      |  (Vitrine Kanan + Kiosk)
                    |      v                      |
                    |  [DiponegoroStatue z=-12.65]|
                    |  [MonumentalPortal + Board] |
```

---

## 4. Pengaruh Rangka, Kaca & Pencahayaan `[INFERENSI]`
- Dinding navy `#2e4b73` cukup gelap dan `SubRoomLighting` saat ini memiliki **0 spotlight khusus** ke `DiponegoroStatue`, sehingga patung berisiko kurang menonjol dari aula tanpa aksen sorot hangat heritage.

## 5. Anchors, Sightlines & Single-Angle Objects
- **Kandidat Primary Anchor:** **`DiponegoroStatue` + `MonumentalRecessedPortal` (`[0, 0, -12.65..-13.85]`)** (terlihat penuh dari `A` hingga `B3`).
- **Kandidat Secondary Anchors:** `GabledArchivalVitrine` Kiri & Kanan (`B2–B3`, `C1–C2`), `InteractiveAudiovisualKiosk` (`C2`), serta deretan 7 rusuk plafon + *regal lanterns*.
- **Hero Sightline:** `[0, 1.65, 12.0]` → Glass Portal → karpet crimson → **`DiponegoroStatue` & `MonumentalRecessedPortal`**.
- **Secondary Sightlines:** `C1` → Vitrine Kiri; `C2` → `Kiosk` Soekarno & Vitrine Kanan.
- **Single-Angle Objects:** `InteractiveAudiovisualKiosk` (`[6.2, 0, 6.6]`) hanya terlihat dari **Oblique Kanan (`C2`)**.

---

## Pertanyaan Terbuka Phase 02 (Room 2)
1. Apakah penambahan/penyesuaian sorot hangat (`spotLight` atau penguatan `SubRoomLighting` pada `DiponegoroStatue` & `MonumentalRecessedPortal`) di Phase 04 disetujui agar patung tetap kontras dan tidak gelap di balik kaca?
