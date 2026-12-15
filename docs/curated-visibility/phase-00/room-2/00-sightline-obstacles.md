# Phase 00 — Sightline Obstacles: Room 2 (`penegerian-soekarno`)

**Mode:** READ-ONLY

---

## 1. Hambatan Eksisting Saat Ini `[TERVERIFIKASI]`
1. **Tidak Di-mount di Base Zone:** `Zone1.tsx:527-548` hanya me-render Room 2 saat `activeRoomId === 'penegerian-soekarno'`.
2. **Vista Bay Palsu:** `PortalDoor.tsx:573-589` menampilkan kotak preview tiruan (`room02`, bingkai Diponegoro merah + podium) di `[+22.46, 0, +12.0]`.
3. **Dinding Depan Solid:** `GalleryRoom02.tsx:567-569` merender `planeGeometry(22.0, 6.8)` penuh di `z = +14.0m` tanpa bukaan (*cutout*).

---

## 2. Hambatan Sightline Proyeksi (Jika Terhubung ke Glass Portal) `[INFERENSI]`
Titik pandang referensi aula: tengah aula `[0, 1.65, 12.0]` menghadap `+X` ke arah portal `[+22.46, 0, 12.0]`, dan `returnPosition` `[19.9, 1.65, 12.0]` (`subRooms.ts:68`).

1. **Oklusi Vertikal antara `DiponegoroStatue` dan `RoomIntroBoard`:**
   - `DiponegoroStatue` (`scale = 0.95`, kuda + penunggang) berdiri di `[0, 0, -12.65]`, tepat di depan `RoomIntroBoard` (`[0, 3.55, -13.69]`, tinggi `1.42 m`, `Y ∈ [2.84, 4.26]`).
   - Dari ketinggian mata `1.65 m`, bagian atas patung (`Y ≈ 3.0..3.5 m`) berpotensi tumpang tindih (*overlap*) dengan bagian bawah `RoomIntroBoard` (`Y = 2.84 m`), sehingga patung berfungsi sebagai *foreground/background silhouette* di depan papan.
2. **Jamb Pintu (`±1.55 m`) & Stile Tengah (`0.22 m`):**
   - Dari tengah aula (`22.46 m`), lebar pandang di `z = -12.65` hanya `±3.34 m`, sehingga kedua `GabledArchivalVitrine` (`X = ±6.2`) dan `Kiosk` (`X = +6.2`) **tidak terlihat** dari tengah aula; baru terlihat dari sudut *Oblique* atau *Approaching* dekat.
3. **Pencahayaan `SubRoomLighting` (0 shadow caster, dinding `#2e4b73` gelap):**
   - Dinding navy gelap + tidak adanya *spotlight* khusus ke `DiponegoroStatue` membuat patung kurang menonjol dari balik kaca aula dibanding Room 1.
