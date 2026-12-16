# Dokumentasi Arsitektur dan Struktur Sistem
Museum Virtual Universitas Diponegoro (Versi 1.0)

Dokumen ini disusun untuk memberikan pemahaman menyeluruh kepada para pengembang selanjutnya (*next developers*), arsitek sistem, dan pengelola teknis mengenai struktur kode sumber, alur kerja sistem, hierarki komponen, dan tumpukan teknologi yang membangun Museum Virtual Universitas Diponegoro (Undip).

---

## 1. Tumpukan Teknologi Utama (*Core Technology Stack*)

Aplikasi ini dibangun menggunakan arsitektur antarmuka modern yang berfokus pada kecepatan, stabilitas memori, dan kemudahan perawatan:

* **Kerangka Kerja Inti (*Core Framework*)**: React 19 (berbasis komponen deklaratif dengan React Hooks).
* **Alat Pembangun (*Build Tool & Bundler*)**: Vite 8 (pembongkaran modul instan / *Hot Module Replacement* secepat kilat).
* **Bahasa Pemrograman**: TypeScript 6 (pemberian tipe data statis ketat untuk mencegah galat saat waktu jalan).
* **Mesin Grafis 3D (*3D Graphics Engine*)**: Three.js (r187) melalui jembatan **React Three Fiber (@react-three/fiber v9)**.
* **Pustaka Pembantu 3D (*3D Utility Ecosystem*)**: **@react-three/drei (v10)** (pengendali kamera, *loaders*, geometri bantu, *billboard*, *environment*).
* **Mesin Fisika & Tabrakan (*Physics & Collision Engine*)**: **@react-three/rapier** (mesin simulasi fisika rigid body berbasis *WebAssembly / WASM*).
* **Penyimpanan Lokal & PWA**: IndexedDB murni berbobot ringan didukung *Service Worker* untuk *caching* aset statis.
* **Format Model 3D**: GLTF / GLB terkompresi Draco (`draco_decoder.wasm`).
* **Format Citra / Tekstur**: WebP terkompresi dan KTX2 / Basis Universal.
* **Aksesibilitas Suara (*Audio Accessibility*)**: Cloud Text-to-Speech (TTS) dengan *fallback* ke peramban Web Speech API.

---

## 2. Diagram Arsitektur Tiga Lapisan (*Three-Layer Architecture*)

Sistem dibagi secara tegas menjadi tiga lapisan mandiri:

flowchart TD
    subgraph Layer_1_DOM [Lapisan 1: Antarmuka Pengguna / React DOM Layer]
        SplashGate["Layar Sambutan (Splash Gate)"]
        SidebarNav["Bilah Sisi (Navigasi Zona 1-3)"]
        BottomBarTour["Bilah Bawah (Panduan & Tutorial)"]
        ModalHistory["Modal Diorama & Biografi Rektor"]
        GraphicsMenu["Menu Pengalih Grafis Real-Time"]
        AudioController["Pengontrol Audio (BGM & SFX)"]
    end

    subgraph Layer_2_State [Lapisan 2: Pengelola Status / Application State Layer]
        ZoneManager["Pengelola Zona Aktif (ZoneManager)"]
        RoomLoader["Pengelola Pemuatan Ruangan Dinamis (RoomLoader)"]
        PerfContext["Konteks Performa & Kualitas Grafis (Low/Med/High)"]
        AudioContext["Konteks Audio & TTS Player"]
        AssetCache["Manajer Aset & Antrean Prioritas (CentralAssetManager)"]
    end

    subgraph Layer_3_Canvas [Lapisan 3: Dunia 3D / WebGL R3F Canvas Layer]
        PhysicsWorld["Rapier Physics World (WASM)"]
        
        subgraph PlayerGroup [Hierarki Karakter Pemain]
            PlayerRigidBody["Capsule Collider (RigidBody)"]
            RobloxMesh["Avatar Roblox Low-Poly Modular"]
            FollowCamera["Kamera Orang Ketiga (Spring Arm)"]
        end

        subgraph EnvironmentGroup [Hierarki Lingkungan & Diorama]
            MuladiDomeGLB["Gedung Muladi Dome (Draco Compressed)"]
            ZoneHubHall["Aula Utama Zona Aktif"]
            PortalTriggers["Pintu Portal Berkontras Tinggi (5 Pintu)"]
            ActiveSubRoom["Ruangan Sub-Bab Terpilih (Dynamic Mount)"]
        end
    end

    %% Relasi Alur
    SplashGate -->|"Mulai Eksplorasi (Buka Kunci Audio)"| AudioController
    SplashGate -->|"Inisialisasi Titik Mulai"| ZoneManager
    GraphicsMenu <-->|"Ubah Level Grafis"| PerfContext
    PerfContext -->|"Aktifkan / Nonaktifkan Komponen"| EnvironmentGroup

    SidebarNav -->|"Pindah Zona"| ZoneManager
    ZoneManager -->|"Render Aula Zona"| ZoneHubHall
    
    PortalTriggers -->|"Pemain Masuk Area Sensor"| RoomLoader
    RoomLoader -->|"Unmount Ruang Lama & Mount Ruang Baru"| ActiveSubRoom

    PlayerGroup -->|"Berinteraksi [E]"| ModalHistory
    ModalHistory -->|"Putar Narasi"| AudioContext


---

## 3. Struktur Direktori Kode Sumber (*Source Code Structure*)

Berikut adalah peta struktur berkas di dalam folder `src/`:


d:/pkl/Museum_Virtual_Undip/src/
├── assets/                  # Berkas gambar statis dan foto biografi rektor (.webp)
├── docs/                    # Dokumentasi lengkap proyek (arsitektur, kebahasaan, dsb.)
├── gallery/                 # Komponen utama museum dan diorama 3D
│   ├── cinematic/           # Pengendali sinematik kamera (intro dan fokus bingkai foto)
│   ├── common/              # Komponen 3D pakai ulang (lantai, dinding, pintu, pencahayaan)
│   ├── graphics/            # Efek visual khusus (partikel debu, shader marmer, pantulan)
│   ├── MuladiDome/          # Pemuat model 3D gedung Muladi Dome (kompresi Draco)
│   ├── quality/             # Komponen pembungkus kualitas grafis (Primer/Sekunder/Tersier)
│   ├── Zone1/               # Aula Zona 1 dan 5 ruangan sub-bab diorama sejarah
│   ├── Zone2/               # Aula Zona 2 (pameran capaian akademik dan penelitian)
│   ├── Zone3/               # Aula Zona 3 (visi masa depan dan pameran interaktif)
│   ├── MasterMuseum.tsx     # Komponen kanvas induk penggabung seluruh ekosistem 3D
│   └── index.ts             # Ekspor titik masuk modul galeri
├── perf/                    # Modul optimasi performa dan sistem PWA
│   ├── config/              # Konfigurasi batas toleransi performa dan profil perangkat
│   │   └── performance.ts   # Konfigurasi single-source-of-truth (DeviceTier, DPR, kuota cache)
│   ├── core/                # Modul inti optimasi
│   │   ├── assetManager.ts  # Antrean prioritas pengunduhan dan deduplikasi aset
│   │   ├── deviceProfile.ts # Deteksi otomatis spesifikasi perangkat keras (GPU/RAM)
│   │   ├── EntityCulling.tsx# Pemangkas komponen di luar jangkauan pandang
│   │   └── memoryGuard.ts   # Penjaga kebocoran memori (VRAM disposal guard)
│   ├── culling/             # Algoritma pemangkasan ruang (ChunkGrid & LODController)
│   ├── debug/               # Panel indikator performa (FPS, Draw Calls, Poligon)
│   └── pwa/                 # PWA Service Worker & IndexedDB StorageManager
├── App.tsx                  # Titik temu antarmuka DOM (Splash, Sidebar, Modal) dan Kanvas 3D
├── main.tsx                 # Titik masuk aplikasi React
└── index.css                # Gaya dasar CSS, tipografi baku, dan reset gaya


---

## 4. Panduan untuk Pengembang Selanjutnya (*Developer Guidelines*)

Bagi pengembang yang akan melanjutkan atau memelihara kode sumber ini:

1. **Menambahkan Objek atau Diorama Baru**:
   - Selalu bungkus objek 3D baru ke dalam komponen klasifikasi kualitas grafis:
     - Jika objek adalah struktur esensial: tandai sebagai **Primer** (selalu tampil).
     - Jika objek adalah lampu sorot atau ornamen pelengkap: tandai sebagai **Sekunder**.
     - Jika objek adalah efek partikel atau pantulan mewah: tandai sebagai **Tersier**.
2. **Menjaga Pembersihan Memori (*Memory Disposal*)**:
   - Jika membuat komponen 3D kustom yang memuat geometri atau tekstur secara mandiri, pastikan menambahkan fungsi pembersihan pada `useEffect`:
     typescript
     useEffect(() => {
       return () => {
         geometry.dispose()
         material.dispose()
       }
     }, [])
    
3. **Pemuatan Berkas 3D**:
   - Jangan pernah memasukkan berkas `.glb` mentah yang belum dikompresi. Gunakan perintah `gltf-transform optimize` dengan opsi Draco atau Meshopt sebelum menaruh berkas di folder `public/assets/models/`.
4. **Kepatuhan Bahasa**:
   - Konsultasikan setiap teks baru dengan dokumen `docs/PEDOMAN_KEBAHASAAN.md` sebelum melakukan *commit* kode.

## 6. Redesign & Refactoring Safety Rules (Existing Rooms)
1. **Logic Preservation (CRITICAL):** Saat merombak visual, material, pencahayaan, atau UI ruangan yang sudah ada, DILARANG menghapus atau merusak event listener (`onClick`, `onPointerOver`), state kamera, serta pemanggilan data/API yang sudah berjalan.
2. **Coordinate Integrity:** Jika posisi atau skala mesh ruangan diubah saat redesign, agen WAJIB memeriksa dan menyesuaikan ulang koordinat `hotspotPosition`, `cameraPosition`, dan `cameraTarget` agar titik fokus tidak melenceng atau menembus dinding.
3. **Asset & Texture Replacement:** Saat mengganti tekstur PBR (Albedo, Normal, Roughness, AO) atau material lama dengan yang baru, pastikan tekstur lama di-dispose dengan bersih dan UV scale/tiling disesuaikan agar tidak terlihat melar (stretched).
4. **Incremental Visual Diff:** Lakukan perubahan visual secara bertahap (1. Struktur & Material -> 2. Pencahayaan & Atmosfer -> 3. UI Overlay/HUD) agar mudah di-rollback jika FPS turun atau visual kurang sesuai.

@[file_ruangan_3d] @[file_data_hotspot] @[folder_textures_atau_models]

Saya ingin melakukan **redesign visual dan atmosfer** pada ruangan diorama yang sudah ada: **[Nama Ruangan]**.

### Arah Redesign (Visual & Estetika):
- **Konsep / Tema Baru:** [Misal: Ubah suasana menjadi lebih klasik-modern dengan material marmer hangat, aksen logam kuningan/perunggu tua, dan pencahayaan galeri yang dramatis.]
- **Perubahan Material & Tekstur:**
  - `[Nama Mesh 1, misal: Lantai / Dinding]` -> Ganti material menggunakan set tekstur PBR di `@public/textures/[nama_folder_tekstur]` (atur `repeat` / tiling dan `roughness` agar pantulan cahaya realistis).
  - `[Nama Mesh 2, misal: Bingkai / Pedestal]` -> Ubah menjadi material logam dengan `metalness` dan `roughness` yang natural.
- **Perubahan Pencahayaan & Mood:**
  - Sesuaikan warna dan intensitas `AmbientLight` / `Environment` serta tambahkan `SpotLight` terarah pada objek utama.
  - Atur `toneMappingExposure` dan warna latar belakang/fog ruangan agar kedalaman ruang (depth) lebih terasa.

### Yang WAJIB Dipertahankan (Do Not Break):
1. Seluruh fungsi klik hotspot, transisi kamera, dan navigasi antar objek harus tetap berfungsi seperti semula.
2. Jika ada objek yang digeser posisinya, sesuaikan koordinat hotspot dan target kameranya di `@[file_data_hotspot]`.
3. Pertahankan performa render (jangan menambah shadow-casting light berlebihan).

### Langkah Eksekusi:
1. Analisis struktur mesh dan material pada `@[file_ruangan_3d]` saat ini.
2. Jabarkan rencana perubahan material, pencahayaan, dan penyesuaian koordinat (jika ada) sebelum memodifikasi kode.

@[file_ui_hud] @[file_info_card] @[file_global_css]

Saya ingin melakukan **redesign antarmuka (UI/UX)** pada overlay diorama tanpa mengubah logic scene 3D di belakangnya.

### Spesifikasi Desain Baru:
- **Gaya Visual:** Neo-Minimalism & Glassmorphism (`backdrop-blur`, border tipis semi-transparan, kontras teks yang jelas di atas kanvas 3D).
- **Layout & Spacing:** Gunakan ukuran dan jarak yang konsisten berbasis kelipatan **4px atau 8px**. Pastikan elemen UI tidak menutupi area tengah layar tempat objek 3D berada.
- **Tema:** Wajib mendukung toggle **Dark Mode dan Light Mode** secara mulus.
- **Komponen yang Dirombak:**
  1. **Info Card Artefak:** [Misal: Buat panel melayang di sisi kanan dengan transisi masuk yang halus, berisi judul, kategori, deskripsi ringkas, dan tombol tutup.]
  2. **Bottom Navigation Bar:** [Misal: Buat dock minimalis di bagian bawah untuk tombol Prev/Next Hotspot, Reset Kamera, dan Toggle Tema.]

### Batasan Teknis:
- Jangan ubah props, state management, atau event handler yang terhubung ke komponen 3D (`Canvas` / `CameraRig`).
- Pastikan seluruh tombol dan panel responsif untuk layar Desktop maupun Mobile (touch-friendly).

Tunjukkan rencana perubahan layout dan class styling terlebih dahulu sebelum mengubah file.

# Project Rules: 3D Virtual Diorama Web Application

## 1. Role & Communication
- Bertindak sebagai Senior Creative Technologist & Full-Stack WebGL/3D Developer.
- Berikan penjelasan teknis dalam Bahasa Indonesia yang ringkas, lugas, dan langsung pada solusi.
- Gunakan Bahasa Inggris untuk seluruh penamaan variabel, fungsi, komponen, class, dan komentar kode.

## 2. Tech Stack & Architecture
- Core 3D Engine: Three.js / React Three Fiber (@react-three/fiber, @react-three/drei) [Sesuaikan jika memakai Vanilla Three.js / Babylon.js]
- Frontend & Styling: React / Vite / Tailwind CSS [Sesuaikan dengan package.json]
- Asset Formats: `.glb` / `.gltf` (terkompresi Draco/KTX2) dan tekstur PBR (Albedo, Normal, Roughness, AO).

## 3. 3D Performance & Memory Management (CRITICAL)
1. **Dispose Resources:** Setiap kali komponen 3D di-unmount atau diganti, wajib membersihkan `geometry`, `material`, dan `texture` (`.dispose()`) untuk mencegah memory leak pada GPU.
2. **Render Loop:** Dilarang melakukan alokasi objek baru (`new THREE.Vector3()`, `new THREE.Color()`, dll.) di dalam `useFrame` atau `requestAnimationFrame`. Deklarasikan di luar loop dan gunakan `.set()` atau `.copy()`.
3. **Lighting & Shadows:** Batasi jumlah real-time shadow-casting lights (maksimal 1–2 DirectionalLight/SpotLight). Gunakan Environment Map (HDRI) dan baked lighting/AO untuk pencahayaan ambient yang realistis namun ringan.
4. **Asset Loading:** Selalu bungkus pemuatan model 3D dengan `<Suspense>` dan sediakan fallback loading progress indicator yang informatif.

## 4. UI/UX & Styling Rules
- Terapkan desain **Neo-Minimalism & Glassmorphism** pada elemen HUD/overlay agar tidak menutupi visual diorama 3D.
- Gunakan sistem jarak/spacing yang konsisten berbasis kelipatan **4px atau 8px** (misal: `p-2`, `p-4`, `gap-4`, `gap-6`).
- Dukung mode tema **Dark & Light Mode** pada panel informasi dan kontrol navigasi.
- Pastikan seluruh kontrol kamera (OrbitControls / CameraRig) responsif untuk perangkat Desktop (mouse/keyboard) maupun Mobile (touch/pinch).

## 5. Workflow Protocol
- Sebelum memodifikasi lebih dari 2 file, sajikan daftar rencana file yang akan diubah terlebih dahulu.
- Dilarang mengubah file konfigurasi inti (`vite.config.*`, `tsconfig.json`, `.env`) tanpa izin eksplisit.