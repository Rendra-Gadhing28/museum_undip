# Phase 01 — Movable & Adjustable Object Inventory: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY  
**Sumber:** Inventaris Phase 00 (`00-object-inventory.md`).

---

## 1. Objek `Movable` (Boleh Ditempatkan Ulang / Dirotasi) `[TERVERIFIKASI]`

Objek berikut bukan bagian struktur terkunci dan tidak memiliki urutan narasi historis yang terikat posisi absolut:

| ID / Nama | Posisi Saat Ini `(x, y, z)` | Jenis | Alasan Klasifikasi `Movable` | Batas Aman Penataan |
| --- | --- | --- | --- | --- |
| `Bookshelf` (Kiri) | `(-7.2, 0, -13.52)` | Furnitur pendukung | Furnitur arsip non-historis; tidak direferensikan oleh `roomShots.ts` maupun `exhibits.ts`. | Tetap di dalam `bounds` (`X ∈ [-9, +9]`, `Z ∈ [-13, +13]`), tidak masuk Circulation Boundary, tidak menutupi `RoomIntroBoard` atau `TheFoundersPrasasti`. |
| `Bookshelf` (Kanan) | `(7.2, 0, -13.52)` | Furnitur pendukung | Sama dengan di atas. | Sama dengan di atas. |
| 4x Sloped Archival Cases (`caseBase`, `caseTop`, `caseGlass`) | `(-9.58, 0.39..0.91, 7.5 / 2.5 / -2.5 / -7.5)` | Display pendukung (instanced) | Etalase kaca dekoratif di bawah 4 bingkai arsip; tidak punya ID interaksi atau target kamera di `roomShots.ts`. | Bila digeser, harus memperbarui matriks instancing di `Room01WallArchitecture.tsx:151-156` dan tidak boleh masuk ke Circulation Boundary atau menabrak pilaster. |
| Center Floor Runner & Border (`centerRunner`, `centerBorder`) | `(0, 0.004..0.008, 0)` | Dekorasi lantai | Elemen visual penuntun lantai (`4.8m x 22.0m`), tidak memengaruhi collider. | Boleh disesuaikan jika tata letak focal point/jalur tetap selaras. |

---

## 2. Objek `Adjustable` (Boleh Disesuaikan Intensitas / Arah / Materialnya) `[TERVERIFIKASI]`

| ID / Nama | Lokasi Saat Ini | Jenis | Alasan Klasifikasi `Adjustable` | Batas Aman Penyesuaian |
| --- | --- | --- | --- | --- |
| `Room01Lighting` — `ambientLight`, `hemisphereLight`, 2x `directionalLight` | Global Room 1 | Pencahayaan dasar | Boleh disesuaikan intensitas/warna untuk konsistensi dari kaca aula. | Jangan menambah *shadow caster* di luar batas preset (`H:2, M:1, L:0`). |
| `Room01Lighting` — 3x Chandelier `pointLight` & mesh | `[0, 7.05..8.10, 7.5 / 0 / -7.5]` | Practical lighting | Boleh diatur intensitas/warna; hanya aktif di High/Medium. | Jaga tinggi di bawah soffit/plafon (`y = 7.05..8.10m`) agar tidak masuk ruang pandang rendah. |
| `Room01Lighting` — 2x Wall-Wash `pointLight`, 1x Entrance `pointLight`, Cove Strips | `[±6.2, 5.8, 0]`, `[0, 6.6, 11.4]`, `[±6.12, 7.64, 0]` | Pencahayaan aksen | Boleh disesuaikan untuk mengangkat keterbacaan interior dari aula. | Nonaktif di Low/Mobile; jaga konsistensi warna heritage (`3500K–4200K`). |
| `Room01Lighting` — `spotLight` (Rear Hero & Prasasti) + `trackCan` | `[0, 7.52, -10.2]` & `[6.4, 7.52, 0]` | Hero spotlight | Boleh diarahkan ulang jika target focal point berubah. | Jika target berubah, pastikan `castShadow` tetap maks 1 spot di High (`0` di Medium/Low). |
| Material Dekoratif (`Room01WallArchitecture` ornament / `glassBlockout`) | Dinding / plafon / vitrine | Material pendukung | Boleh disesuaikan *roughness/emissive* kecil untuk keterbacaan tanpa mengubah identitas koleksi. | Tidak boleh menambah render pass transparan berat (`transmission`). |
