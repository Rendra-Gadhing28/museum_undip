# Phase 01 — Redesign Permission Matrix: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY  
**Kolom Wajib:** `Objek | Kelas | Boleh Geser? | Boleh Rotasi? | Boleh Skala? | Boleh Ganti Material? | Syarat`

---

| Objek | Kelas | Boleh Geser? | Boleh Rotasi? | Boleh Skala? | Boleh Ganti Material? | Syarat |
| --- | --- | --- | --- | --- | --- | --- |
| Volume Ruangan (`20m x 28m x 8.2m`) | `Locked` | Tidak | Tidak | Tidak | Tidak | Aturan Mutlak #1 (*No Architecture Replacement*). |
| Dinding, Dado, Entablature, Pilasters, Arched Bays | `Locked` | Tidak | Tidak | Tidak | Tidak | Struktur utama; kecuali penyesuaian bukaan kaca portal di `z=+14.0m` jika disetujui untuk *Glass Portal* eksternal. |
| `Room01CeilingArchitecture` (Coffered Ceiling) | `Locked` | Tidak | Tidak | Tidak | Tidak | Struktur plafon utama. |
| `Room01EntranceFeature` & `PortalDoor` (`exit-to-base-zone`) | `Locked` | Tidak | Tidak | Tidak | Tidak | Posisi, rotasi, dan ID trigger wajib tetap. |
| `PortalDoor` (`yayasan-pendiri`, Base Zone) | `Locked` (Vista Bay: `Adjust`) | Tidak | Tidak | Tidak | Tidak | Posisi/ukuran bukaan dikunci; *Vista Bay* preview palsu wajib dimatikan saat *Hybrid Adaptive Visibility* aktif (Aturan Mutlak #2). |
| `RoomIntroBoard` + Rear Podium | `Protected` | **Tidak (Dikunci)** | Tidak | Tidak | Tidak | Dikunci user (Phase 01): tidak digeser; tetap menghadap `+Z` di `[0, 2.95, -13.76]`. |
| `TheFoundersPrasasti` + Right Podium | `Protected` | **Tidak (Dikunci)** | **Tidak (Dikunci)** | Tidak | Tidak | Dikunci user (Phase 01): tidak digeser/rotasi; tetap di `(9.54, 0.20, 0)`. |
| 4x `SalonItem` (Arsip Sejarah Dinding Kiri) | `Protected` | Tidak* | Tidak | Tidak | Tidak | *Urutan kronologis 1→4 tidak boleh bertukar; terikat `roomShots.ts` (`R1-S05`). |
| 2x Info Panels (`1956`, `1957`) | `Protected` | Terbatas | Tidak | Tidak | Tidak | Urutan kronologi 1956 → 1957 harus terjaga; tidak boleh masuk Circulation Boundary. |
| `Bookshelf` (Kiri & Kanan) | `Movable` | Ya | Ya | Terbatas | Tidak | Tetap dalam `bounds`, di luar Circulation Boundary, tidak menutupi koleksi `Protected` atau sightline dari pintu. |
| 4x Sloped Archival Cases (Instanced) | `Movable` | Ya | Ya | Tidak | Tidak | Harus memperbarui matriks instancing `Room01WallArchitecture.tsx` dan bebas dari Circulation Boundary. |
| `centerRunner` & `centerBorder` (Lantai) | `Movable` | Ya | Ya | Ya | Ya | Menyesuaikan sumbu visual tanpa menghalangi sirkulasi (mesh datar `y ≤ 0.01m`). |
| `Room01Lighting` (Ambient, Hemi, Dir, Point, Spot, Coves) | `Adjustable` | Ya (lampu aksen) | Ya | N/A | Ya (warna/intensitas) | Shadow caster maks `2` (High), `1` (Medium), `0` (Low); tidak ada lampu tambahan berlebih (Aturan Mutlak #3). |

---

## Keputusan Terkunci (Disetujui User)
1. `TheFoundersPrasasti` dan `RoomIntroBoard`: **tidak digeser / tidak dirotasi** (tetap di koordinat asal).
2. Bukaan (*cutout*) `3.10m x 4.80m` pada dinding depan `Room01WallArchitecture` (`z = +14.0m`): **disetujui** agar interior asli terlihat dari Glass Portal Base Zone.
