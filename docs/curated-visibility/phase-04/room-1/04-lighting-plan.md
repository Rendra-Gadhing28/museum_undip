# Phase 04 — Lighting Plan: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY  
**Sumber:** `src/gallery/Zone1/room01/Room01Lighting.tsx`.

---

## 1. Tujuan Penyesuaian Pencahayaan
1. Mengangkat keterbacaan **Primary Anchor (`RoomIntroBoard`)** dari jarak `~50.9 m` (`Main Hall View A`) menembus kaca `PortalDoor` (`opacity 0.22`), mengompensasi perbedaan *exposure* Aula (`0.92`) vs SubRoom (`1.14`).
2. Menjaga keseimbangan agar tidak *overexposed / blown-out* saat pengunjung berada di dalam Room 1 (`exposure 1.14`).
3. **Zero Shadow / Light Bloat:** Tidak menambah `light` atau `castShadow` baru (Aturan Mutlak #3).

---

## 2. Rencana Penyesuaian Parameter (`Room01Lighting.tsx`)

| Lampu | Lokasi / Target | Parameter Lama (`H / M / L`) | Parameter Baru (`H / M / L`) | Dampak Shadow & Performa |
| --- | --- | --- | --- | --- |
| `rearSpotRef` (`spotLight`) | `[0, 7.52, -10.2]` → `RoomIntroBoard` `[0, 2.95, -13.76]` | `intensity: 26 / 22 / off`, `castShadow: H only` | `intensity: 34 / 28 / off`, `penumbra: 0.72` (tetap) | **0** tambahan shadow caster (tetap 1 di High, 0 di Med/Low). |
| `prasastiSpotRef` (`spotLight`) | `[6.4, 7.52, 0]` → `Prasasti` `[9.54, 3.2, 0]` | `intensity: 28 / 24 / off`, `castShadow: false` | `intensity: 31 / 26 / off` | **0** shadow cost tambahan. |
| 2x `wallWash` (`pointLight`) | `[±6.2, 5.8, 0]` | `intensity: 5.5 / 4.8 / off` | `intensity: 6.2 / 5.4 / off` | **0** cost tambahan (lampu sudah ada). |
| Mode **Glass Visible (saat di Aula)** — Kontrol *Adaptive* | Seluruh `Room01Lighting` saat `activeRoomId !== 'yayasan-pendiri'` | Tidak aktif (`visible=false`) | Saat di Aula: matikan `castShadow` pada `Room01Lighting` (pakai *baked/ambient + emissive + non-shadow spot/fill* pada `High/Med`, dan hanya `ambient/directional` tanpa shadow pada `Low`) | Mencegah *double shadow-map pass* saat `AtriumLighting` juga aktif di Aula! |
