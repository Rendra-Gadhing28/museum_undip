# Phase 04 — Rollback Notes: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY

---

## Strategi Rollback (Untuk Digunakan di Phase 05)

Seluruh perubahan pada blueprint Room 1 bersifat **100% reversibel** dan terisolasi pada 4 titik kode:

1. **Git Branch / Checkpoint:**
   - Sebelum menyentuh kode di Phase 05, buat branch khusus (mis. `feature/curated-room1`) dari commit bersih saat ini.
2. **File yang Akan Terlibat (Daftar Terbatas Phase 05):**
   - `src/gallery/Zone1/Zone1.tsx`: wrapper transform `[-37.22, 0, 20.0]` + `rotationY = Math.PI / 2` & kontrol `active`/`visible` saat di Aula.
   - `src/gallery/Zone1/PortalDoor.tsx`: prop opsional untuk menonaktifkan *Vista Bay* pada `yayasan-pendiri`.
   - `src/gallery/Zone1/room01/Room01WallArchitecture.tsx`: *cutout* `3.10m x 4.80m` pada dinding depan `z = +14.0m`.
   - `src/gallery/Zone1/room01/Room01Lighting.tsx`: penyesuaian angka intensitas & flag shadow saat mode *Glass Visible*.
3. **Prosedur Rollback Cepat:**
   - Jika validasi Phase 06 gagal atau muncul regresi FPS/visual, kembalikan dengan `git checkout -- <file>` pada 4 file di atas atau `git revert` commit Phase 05.
   - Karena tidak ada aset `.glb`/tekstur yang dihapus atau dipindahkan, tidak ada migrasi aset yang perlu dipulihkan.
