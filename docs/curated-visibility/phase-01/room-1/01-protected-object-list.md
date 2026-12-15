# Phase 01 — Protected Object List: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY  
**Kebijakan:** Objek historis, koleksi dengan urutan narasi, serta objek dengan dependensi kode/kamera berstatus **Protected**.

---

## Daftar Objek `Protected` `[TERVERIFIKASI]`

| ID / Nama | Posisi Saat Ini `(x, y, z)` | Alasan Perlindungan (Historis / Narasi / Kode) | Batas Gerak yang Masih Aman |
| --- | --- | --- | --- |
| `RoomIntroBoard` (`yayasan-pendiri`) + Rear Stepped Podium | `(0, 2.95, -13.76)` (podium `z = -13.4..-13.55`) | **Identitas ruang & Dependensi Kode:** Menampilkan semboyan *"Wiyata Hangreksa Gapuraning Nagara"*. Direferensikan langsung oleh `roomShots.ts:70-71, 164, 175` (`R1-S01`, `R1-S06`) dan `Room01Lighting.tsx:157` (`rearTargetRef`). | **Sangat terbatas / Sebaiknya tetap.** Bila harus digeser (hanya jika `roomShots.ts` & `rearTargetRef` diperbarui bersamaan dengan izin eksplisit), tetap menghadap `+Z` di sumbu visual utama. |
| `TheFoundersPrasasti` (8 Medali Pendiri) + Right Wall Podium | `(9.54, 0.20, 0)` (slab pusat `y = 3.35`, podium `x = 9.42`) | **Konteks Historis & Dependensi Kode:** Memuat 8 Tokoh Pendiri Akta Notaris No. 59 Tahun 1956 (`UNDIP_FOUNDERS_8`). Direferensikan oleh `roomShots.ts:101, 112-113, 122, 133-134` (`R1-S03`, `R1-S04`) dan `Room01Lighting.tsx:158` (`prasastiTargetRef`). | **Boleh geser sangat terbatas hanya jika diperlukan & disetujui**, mis. menempel dinding (`x = 9.54`) atau bergeser sepanjang `Z` bila target `roomShots.ts` & `prasastiTargetRef` ikut disinkronkan. Tidak boleh dipecah atau diubah urutan 8 medalinya. |
| `history-sejarah-lahirnya-undip` (SalonItem #1) | `(-9.86, 2.85, 7.5)` | **Urutan Narasi Sejarah (Urutan 1 dari 4) & Dependensi Kode:** Mengawali kronologi lahirnya Undip (`subRooms.ts:53-54`), dirujuk `roomShots.ts:143` (`R1-S05`). | Tidak boleh mendahului atau bertukar urutan dengan arsip #2–#4. Posisi tetap di `leftBayZs[0]`. |
| `archives-notary-1956` (SalonItem #2) | `(-9.86, 2.85, 2.5)` | **Urutan Narasi Sejarah (Urutan 2 dari 4) & Dependensi Kode:** Akta Notaris 1956 (`subRooms.ts:55`), dirujuk `roomShots.ts:143`. | Harus tetap berada setelah #1 dan sebelum #3. |
| `decree-sk-mendikbud-1960` (SalonItem #3) | `(-9.86, 2.85, -2.5)` | **Urutan Narasi Sejarah (Urutan 3 dari 4) & Dependensi Kode:** SK Mendikbud 1960 (`subRooms.ts:56`), dirujuk `roomShots.ts:143`. | Harus tetap berada setelah #2 dan sebelum #4. |
| `decree-sk-1961` (SalonItem #4) | `(-9.86, 2.85, -7.5)` | **Urutan Narasi Sejarah (Urutan 4 dari 4) & Dependensi Kode:** PP No. 7 Tahun 1961 (`subRooms.ts:57`), dirujuk `roomShots.ts:143`. | Harus tetap berada paling akhir dalam rangkaian 4 arsip. |
| Info Panel `AKTA PENDIRIAN 1956` | `(9.86, 2.85, 7.5)` | **Kronologi Historis:** Berpasangan secara kronologis (1956) dengan panel 1957 di sisi kanan. | Boleh disesuaikan posisi bay-nya hanya jika tetap menjaga urutan kronologi 1956 → 1957 sebelum memasuki area utama. |
| Info Panel `PERESMIAN 9 JANUARI 1957` | `(9.86, 2.85, -7.5)` | **Kronologi Historis:** Melanjutkan kronologi setelah Akta 1956. | Tetap berada setelah panel 1956 dalam alur baca. |
