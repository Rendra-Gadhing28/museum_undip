# Panduan Delivery: Vercel + Cloudflare R2 (Fase 9)

## 1. Setup Bucket Cloudflare R2, CDN, dan CORS

1. Buat bucket R2 di Cloudflare Dashboard (mis. `museum-virtual-undip-assets`).
2. Aktifkan **Public Access** melalui **Custom Domain** (mis. `https://cdn.museum-undip.id`) atau `r2.dev` subdomain.
3. Terapkan kebijakan CORS dari [r2-cors.json](../r2-cors.json) pada bucket R2 (mengizinkan `GET` & `HEAD`, header `Range`, `Origin`, `Accept`, serta mengekspos `Content-Length`, `Content-Range`, `ETag`, `Accept-Ranges` agar streaming video `Range` dan tekstur WebGL bekerja).

## 2. Upload Aset Berhash & Versioning (`manifest.json`)

Skrip [upload-assets.mjs](../scripts/upload-assets.mjs) memetakan aset berat ke prefix R2:
- `/models/` ← GLB (`public/assets/*.glb`, `public/assets/models/*.glb`)
- `/textures/ktx2/` ← tekstur PBR / KTX2 / arsip (`public/textures/pbr*`, `public/assets/archives/*.webp`, `undip-emblem.webp`)
- `/env/` ← HDRI `.hdr` (`public/textures/hdri/*.hdr`)
- `/audio/` ← TTS & SFX (`public/audio/`)
- `/video/` ← Video & poster (`public/video/`)

Setiap file diberi hash konten SHA-256 8-karakter (`nama.<hash>.ext`), di-upload dengan header:
`Cache-Control: public, max-age=31536000, immutable`
dan dipetakan di [manifest.json](../src/gallery/runtime/manifest.json) yang dibaca oleh `resolveAssetUrl()` di [AssetCatalog.ts](../src/gallery/runtime/AssetCatalog.ts).

### Variabel Lingkungan
```env
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET=museum-virtual-undip-assets
R2_PUBLIC_URL=https://cdn.museum-undip.id
VITE_CDN_BASE_URL=https://cdn.museum-undip.id
```

### Perintah
- Dry-run lokal (generate `manifest.json` tanpa upload): `node scripts/upload-assets.mjs --dry-run`
- Upload ke R2: `npm run assets:upload`
- Upload + Build Vercel: `npm run build:cdn`

> Setelah `VITE_CDN_BASE_URL` diset dan aset di-upload ke R2, uncomment baris `public/audio/`, `public/video/`, `public/textures/...`, dan `public/assets/*.glb` di [.vercelignore](../.vercelignore) agar deployment Vercel hanya berisi kode dan aset ringan (`index.html`, JS/CSS, `basis/`, `data/`).

---

## 3. Limit Terbaru Vercel & Cloudflare R2 (Referensi Dokumentasi)

### Vercel
- **Max Source File Count per Deploy (CLI):** `15,000` file (gunakan `--archive=tgz` jika melebihi).
- **Max Static File Size:** **100 MB** per file (Hobby) / **1 GB** per file (Pro).
- **Total Deployment Storage (kumulatif deployment tersimpan):** **10 GB** per team (Hobby; memblokir deploy baru jika penuh hingga deployment lama dihapus) / **$0.10 per GB-month** (Pro).
- **Serverless Function Bundle:** **250 MB** uncompressed.

### Cloudflare R2
- **Free Tier Bulanan (Standard Storage):**
  - Storage: **10 GB-month**
  - Class A Operations (write/put/list): **1 juta request/bulan** (setelahnya `$4.50 / juta`)
  - Class B Operations (read/get/head): **10 juta request/bulan** (setelahnya `$0.36 / juta`)
  - **Data Egress (Bandwidth keluar):** **$0.00 / Gratis permanen** (100 Gbps shared default).
- **Catatan Tarif Standard Storage:** Penyesuaian tarif dari `$0.015/GB-month` menjadi `$0.0185/GB-month` (berlaku mulai 1 Jan 2027 untuk akun baru, 15 Mar 2027 untuk akun pay-as-you-go lama). Dengan total aset proyek ini (~`78 MB` di `manifest.json`), pemakaian tetap jauh di bawah batas **10 GB Free Tier** R2.
