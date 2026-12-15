# Phase 00 — Safe Change Boundary (Usulan): Room 2 (`penegerian-soekarno`)

**Mode:** READ-ONLY

---

## 1. Elemen Terkunci / Dilindungi `[TERVERIFIKASI]`
- **Struktur & Dimensi:** `22.0m x 28.0m x 6.8m` (`subRooms.ts:183-202`) — dikunci (Aturan Mutlak #1).
- **Pintu Keluar & Glass Portal:** `exit-to-base-zone-02` (`[0, 0, 13.96]`) dan `PortalDoor` Base Zone (`[+22.46, 0, +12.0]`, `rotationY = -π/2`).
- **Dependensi Kamera `roomShots.ts` (`R2-S01` s.d. `R2-S06`, `L186-310`):**
  - `MonumentalRecessedPortal` & `DiponegoroStatue` (`zBack = -14.0`, `z = -12.65`) → `R2-S01`, `R2-S05`, `R2-S06`.
  - `GabledArchivalVitrine` kiri (`[-6.2, 0, -2.0]`) → `R2-S02`, `R2-S03`.
  - `InteractiveAudiovisualKiosk` (`[6.2, 0, 6.6]`) & vitrine kanan (`[6.2, 0, -2.0]`) → `R2-S04`.
  - `spawnPosition` (`[0, 1.65, 11.6]`) → `R2-S01`, `R2-S06`.
- **Konteks Historis:** `DiponegoroStatue`, `InteractiveAudiovisualKiosk` (Amanat Soekarno 1960), 2x `GabledArchivalVitrine`, dan 4 Panel Boiserie nilai kepahlawanan & kronologi 1960–1961.

## 2. Batas Perubahan Aman (Usulan)
- Membuka *cutout* `3.10m x 4.80m` pada dinding depan `z = +14.0m` (`GalleryRoom02.tsx:567-569`).
- Mematikan *Vista Bay* `room02` pada `PortalDoor.tsx` & memasang wrapper *Hybrid Adaptive Visibility* (seperti pola Room 1).
- Penyesuaian pencahayaan *heritage* (`SubRoomLighting`) agar `DiponegoroStatue` & relung belakang terbaca jelas dari kaca tanpa mengubah warna asli patung/dinding secara menyesatkan.
