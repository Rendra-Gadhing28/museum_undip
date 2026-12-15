# Phase 03 — Visual Hierarchy: Room 1 (`yayasan-pendiri`)

**Mode:** READ-ONLY

---

## Urutan Pergerakan Mata Pengunjung (Dari Kaca Aula ke Dalam Ruangan)

1. **Tahap 1 — Penangkapan Pertama dari Aula (`Main Hall A` & `B1`, jarak `12–22 m`):**
   - Mata melewati bingkai lengkung `PortalDoor` dan kaca bening (`clearGlass`), mengikuti garis lantai *centerRunner* (`4.8 m`) dan deretan **3 Chandelier** di atas → langsung terkunci pada **Primary Anchor (`RoomIntroBoard` + bingkai walnut + sorotan cahaya belakang)** di `[0, 2.95, -13.76]`.
2. **Tahap 2 — Penegasan Skala & Pembingkaian (`Approaching B2–B3`, jarak `2.6–6 m`):**
   - Saat mendekati pintu kaca, **Secondary #3 (2x `Bookshelf` di `x = ±7.2`, pilaster Korintian, dan coffered ceiling `8.2 m`)** masuk ke bingkai pandang, memberi rasa kedalaman dan skala monumental.
3. **Tahap 3 — Pengungkapan Sisi Samping (`Oblique C1/C2` & Tepi Pintu `B3`):**
   - Bergeser sedikit ke kiri/kanan di depan kaca atau melangkah masuk membuka **Secondary #1 (`TheFoundersPrasasti` emas di dinding kanan)** dan **Secondary #2 (4 `SalonItem` arsip di dinding kiri)**.
4. **Tahap 4 — Eksplorasi Aktif di Dalam Ruangan (`Interior Active`):**
   - Pengunjung berada di `[0, 1.65, 11.4]` menghadap `RoomIntroBoard`, lalu bebas berbelok ke kanan (`TheFoundersPrasasti` + 2 Panel Info) atau kiri (4 Arsip Sejarah berurutan).

```text
  [Mata di Aula]
       |
       v  (1) Hero Sightline: menembus Glass Portal
  [Center Runner + 3 Chandeliers]  ---> Leading Lines
       |
       v  (2) Primary Anchor (Terkunci di Ujung Sumbu)
  [RoomIntroBoard + Rear Podium]   ---> Diapit 2x Bookshelf (B2-B3)
       |
       +---> (3a) Kanan (Oblique C1 / Masuk): TheFoundersPrasasti (Secondary #1)
       |
       +---> (3b) Kiri  (Oblique C2 / Masuk): 4x SalonItem Arsip   (Secondary #2)
```
