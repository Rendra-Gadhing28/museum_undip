import imamImg from '../../../assets/imam.webp'
import sudartoImg from '../../../assets/sudarto.webp'
import rektor1Img from '../../../assets/rektorat/1.webp'
import rektor2Img from '../../../assets/rektorat/2.webp'
import rektor3Img from '../../../assets/rektorat/3.webp'
import rektor4Img from '../../../assets/rektorat/4.webp'
import rektor5Img from '../../../assets/rektorat/5.webp'
import rektor6Img from '../../../assets/rektorat/6.webp'
import rektor7Img from '../../../assets/rektorat/7.webp'
import rektor8Img from '../../../assets/rektorat/8.webp'
import rektor9Img from '../../../assets/rektorat/9.webp'
import rektor10Img from '../../../assets/rektorat/10.webp'
import rektor11Img from '../../../assets/rektorat/11.webp'
import rektor12Img from '../../../assets/rektorat/12.webp'
import rektor13Img from '../../../assets/rektorat/13.webp'

export interface Founder {
  id: string
  name: string
  title: string
  years: string
  tenure?: string
  role: string
  description: string
  quote?: string
  imagePath?: string
  category?: 'pendiri-utama' | 'rektorat'
}

export interface HistoryExhibit {
  id: string
  title: string
  category: 'history' | 'campus-photo' | 'decree' | 'archive' | 'Prestasi'
  period: string
  shortLabel: string
  description: string
  fullContent: string
  imagePath?: string
  galleryImages?: string[]
  highlights?: string[]
  orientation?: 'landscape' | 'portrait' | 'square'
  size?: 'large' | 'medium' | 'small'
  dataYear?: string
  source?: string
}

/**
 * 8 TOKOH PENDIRI UTAMA UNIVERSITAS DIPONEGORO
 * (Dewan Pengurus Yayasan Universitas Semarang - Akta Notaris No. 59 Tahun 1956)
 */
export const UNDIP_FOUNDERS_8: Founder[] = [
  {
    id: 'mr-soedarto',
    name: 'Mr. Soedarto',
    title: 'Ketua Yayasan Universitas Semarang (Akta Notaris No. 59)',
    years: '1956',
    tenure: '1956',
    role: 'Ketua pertama Yayasan Universitas Semarang (1956) serta salah satu dari empat jaksa perintis pendiri.',
    description: 'Mr. Soedarto adalah tokoh sentral di balik pendirian Yayasan Universitas Semarang pada tanggal 21 Desember 1956. Beliau bersama Mr. Dan Sulaiman dan Mr. Susanto Kartoatmodjo menghadap Notaris R.M. Soeprapto untuk mendirikan yayasan, di mana beliau ditetapkan sebagai Ketua pertama pengurus yayasan.',
    imagePath: sudartoImg,
    category: 'pendiri-utama',
  },
  {
    id: 'mr-dan-sulaiman',
    name: 'Mr. Dan Sulaiman',
    title: 'Wakil Ketua Yayasan Universitas Semarang (Akta Notaris No. 59)',
    years: '1956',
    tenure: '1956',
    role: 'Jaksa di Kejaksaan Negeri Semarang yang menerima pimpinan mahasiswa pada akhir tahun 1956 dan menjadi pemantik lahirnya gagasan pendirian universitas di Kota Semarang.',
    description: 'Berdasarkan catatan resmi Narasi Sejarah Pendirian Undip, pada akhir tahun 1956, pertemuan sejumlah pimpinan mahasiswa dengan Mr. Dan Sulaiman menjadi titik awal lahirnya gagasan mendirikan universitas di Kota Semarang. Dalam Akta Notaris No. 59 tanggal 21 Desember 1956, beliau ditetapkan sebagai Wakil Ketua pertama Yayasan.',
    category: 'pendiri-utama',
  },
  {
    id: 'mr-susanto-kartoatmodjo',
    name: 'Mr. Soesanto Kartoatmodjo',
    title: 'Panitera Yayasan Universitas Semarang (Akta Notaris No. 59)',
    years: '1956',
    tenure: '1956',
    role: 'Jaksa di Kejaksaan Negeri Semarang dan perintis pendiri yayasan yang mengawal legalitas formal pendirian serta menjabat sebagai Panitera pertama.',
    description: 'Mr. Soesanto Kartoatmodjo merupakan salah satu dari empat jaksa di Kejaksaan Negeri Semarang yang mempelopori pembentukan universitas baru di Jawa Tengah. Pada tanggal 21 Desember 1956, beliau bersama Mr. Soedarto dan Mr. Dan Sulaiman menghadap Notaris R.M. Soeprapto dan ditetapkan sebagai Panitera pertama pengurus harian yayasan.',
    category: 'pendiri-utama',
  },
  {
    id: 'achmad-tjokrokusumo',
    name: 'Achmad Tjokrokusumo',
    title: 'Bendahara Yayasan Universitas Semarang (Akta Notaris No. 59)',
    years: '1956',
    tenure: '1956',
    role: 'Bendahara pertama Pengurus Yayasan Universitas Semarang yang mengelola pendanaan awal dan gotong royong masyarakat Semarang bagi berdirinya universitas.',
    description: 'Berdasarkan Turunan Akta Notaris No. 59 tanggal 21 Desember 1956, Achmad Tjokrokusumo dipercaya menjabat sebagai Bendahara pertama Yayasan Universitas Semarang untuk mengawal dukungan dana dan fasilitas awal pendirian universitas.',
    category: 'pendiri-utama',
  },
  {
    id: 'mr-imam-bardjo',
    name: 'Mr. Imam Bardjo',
    title: 'Pembantu Pengurus Yayasan & Presiden Pertama Universitas Semarang (1957)',
    years: '1956–1957',
    tenure: '1956–1957',
    role: 'Presiden pertama Universitas Semarang yang meresmikan pembukaan perkuliahan perdana pada 9 Januari 1957 dan salah satu dari empat jaksa perintis pendiri.',
    description: 'Berdasarkan dokumen resmi Narasi Sejarah Pendirian Undip, pada 9 Januari 1957 Universitas Semarang resmi dibuka dengan Presiden Universitas yang pertama adalah Mr. Imam Bardjo. Beliau bersama para jaksa di Kejaksaan Negeri Semarang memperjuangkan berdirinya perguruan tinggi di Semarang.',
    imagePath: imamImg,
    category: 'pendiri-utama',
  },
  {
    id: 'mr-goenawan-goetomo',
    name: 'Mr. Goenawan',
    title: 'Pembantu Pengurus Yayasan (Akta Notaris No. 59)',
    years: '1956',
    tenure: '1956',
    role: 'Anggota Pembantu Pengurus Yayasan Universitas Semarang yang turut merintis pendirian perguruan tinggi di Jawa Tengah.',
    description: 'Mr. Goenawan (Goenawan Goetomo) tercatat dalam Akta Notaris No. 59 tanggal 21 Desember 1956 sebagai salah satu Pembantu Pengurus Yayasan Universitas Semarang.',
    category: 'pendiri-utama',
  },
  {
    id: 'mr-tan-tjing-hak',
    name: 'Mr. Tan Tjing Hak',
    title: 'Pembantu Pengurus Yayasan (Akta Notaris No. 59)',
    years: '1956',
    tenure: '1956',
    role: 'Anggota Pembantu Pengurus Yayasan Universitas Semarang yang mendukung legalitas dan operasional awal pendirian universitas.',
    description: 'Mr. Tan Tjing Hak tercatat dalam Akta Notaris No. 59 tanggal 21 Desember 1956 sebagai salah satu Pembantu Pengurus Yayasan Universitas Semarang.',
    category: 'pendiri-utama',
  },
  {
    id: 'mr-koo-swan-ik',
    name: 'Mr. Koo Swan Ik',
    title: 'Pembantu Pengurus Yayasan (Akta Notaris No. 59)',
    years: '1956',
    tenure: '1956',
    role: 'Anggota Pembantu Pengurus Yayasan Universitas Semarang yang turut berkontribusi pada masa awal pendirian universitas.',
    description: 'Mr. Koo Swan Ik tercatat dalam Akta Notaris No. 59 tanggal 21 Desember 1956 sebagai salah satu Pembantu Pengurus Yayasan Universitas Semarang.',
    category: 'pendiri-utama',
  },
]

export const UNDIP_FOUNDERS_5: Founder[] = UNDIP_FOUNDERS_8

export const UNDIP_LEADERSHIP_13: Founder[] = [
  // 1. Imam Bardjo (1957–1961)
  {
    id: 'prof-mr-imam-bardjo',
    name: 'Mr. Imam Bardjo, S.H.',
    title: 'Presiden Universitas Diponegoro 1957–1961',
    years: '1957–1961',
    tenure: '1957–1961',
    role: 'Presiden Universitas pertama yang membuka perkuliahan resmi perdana pada 9 Januari 1957 dan salah satu dari empat jaksa perintis pendiri universitas.',
    description: 'Berdasarkan dokumen resmi Narasi Sejarah Pendirian Undip, pada 9 Januari 1957 Universitas Semarang resmi dibuka dengan Presiden Universitas yang pertama adalah Mr. Imam Bardjo. Bersama empat tokoh perintis jaksa di Kejaksaan Negeri Semarang, beliau memperjuangkan terwujudnya perguruan tinggi kebanggaan masyarakat Semarang dan Jawa Tengah.',
    imagePath: rektor1Img,
    category: 'rektorat',
  },

  // 2. Mr. Soedarto (Plt Rektor: 1958–1960)
  {
    id: 'mr-soedarto-rektor',
    name: 'Mr. Soedarto, S.H.',
    title: 'Plt Rektor Universitas Diponegoro 1958–1960',
    years: '1958–1960',
    tenure: '1958–1960',
    role: 'Ketua pertama Pengurus Yayasan Universitas Semarang (Akta Notaris No. 59 Tahun 1956) sekaligus pelaksana tugas pimpinan universitas pada periode 1958–1960.',
    description: 'Berdasarkan Turunan Akta Notaris No. 59 tanggal 21 Desember 1956, beliau ditunjuk sebagai Ketua pertama Pengurus Yayasan Universitas Semarang. Pada periode 1958–1960, beliau menjabat sebagai Pelaksana Tugas (Plt) pimpinan universitas saat masih menyandang gelar Mr. (Meester in de Rechten) dan mengawal fondasi awal penyelenggaraan Universitas Semarang.',
    imagePath: rektor6Img,
    category: 'rektorat',
  },

  // 3. Mochtar (15 Mei – 30 Agustus 1963)
  {
    id: 'gubernur-mochtar',
    name: 'Mochtar',
    title: 'Rektor Universitas Diponegoro 15 Mei – 30 Agustus 1963',
    years: '15 Mei – 30 Agustus 1963',
    tenure: '15 Mei – 30 Agustus 1963',
    role: 'Ketua Presidium dan Dewan Pelindung Universitas Diponegoro pada masa transisi penegerian tahun 1963.',
    description: 'Memimpin Universitas Diponegoro pada masa awal penegerian periode 15 Mei – 30 Agustus 1963 berdasarkan SK Menteri Pendidikan, Pengajaran, dan Kebudayaan No. 101247/UU dan PP No. 7 Tahun 1961.',
    imagePath: rektor2Img,
    category: 'rektorat',
  },

  // 4. Sunario (1–13 September 1963)
  {
    id: 'prof-mr-sunario',
    name: 'Prof. Mr. Sunario Sastrowardoyo',
    title: 'Rektor Universitas Diponegoro 1–13 September 1963',
    years: '1–13 September 1963',
    tenure: '1–13 September 1963',
    role: 'Rektor Universitas Diponegoro periode 1–13 September 1963 yang memperkuat tata kelola akademik pascapenegerian.',
    description: 'Tokoh nasional dan akademisi yang memimpin penguatan struktur fakultas serta tradisi ilmiah Universitas Diponegoro pada tahun 1963.',
    imagePath: rektor3Img,
    category: 'rektorat',
  },

  // 5. JC Rais (14 April – 21 September 1966)
  {
    id: 'prof-jakub-rais',
    name: 'Prof. Dr. Ir. Jakub Rais (JC Rais)',
    title: 'Rektor Universitas Diponegoro 14 April – 21 September 1966',
    years: '14 April – 21 September 1966',
    tenure: '14 April – 21 September 1966',
    role: 'Caretaker Rektor Universitas Diponegoro pada masa transisi kelembagaan tahun 1966.',
    description: 'Menjaga kesinambungan roda akademik dan administrasi Universitas Diponegoro pada periode 14 April – 21 September 1966.',
    imagePath: rektor4Img,
    category: 'rektorat',
  },

  // 6. Suroyo (1966–1976)
  {
    id: 'prof-suroyo',
    name: 'Prof. Dr. dr. A. Suroyo',
    title: 'Rektor Universitas Diponegoro 1966–1976',
    years: '1966–1976',
    tenure: '1966–1976',
    role: 'Rektor Universitas Diponegoro periode 1966–1976 yang memantapkan pengembangan fakultas dan kampus Pleburan.',
    description: 'Memimpin Universitas Diponegoro selama sepuluh tahun (1966–1976), memperluas kapasitas fakultas, penelitian, dan infrastruktur kampus Pleburan.',
    imagePath: rektor5Img,
    category: 'rektorat',
  },

  // 7. Prof. Soedarto (1977–1986)
  {
    id: 'prof-soedarto',
    name: 'Prof. Soedarto, S.H.',
    title: 'Rektor Universitas Diponegoro 1977–1986',
    years: '1977–1986',
    tenure: '1977–1986',
    role: 'Rektor Universitas Diponegoro periode 1977–1986 yang merintis rencana strategis perluasan kampus menuju kawasan Tembalang.',
    description: 'Menjabat sebagai Rektor definitif Universitas Diponegoro pada periode 1977–1986 (dua masa bakti berturut-turut: 1977–1982 dan 1982–1986) setelah menyandang gelar profesor sebagai Prof. Soedarto, S.H., serta merintis rencana strategis perluasan kampus Universitas Diponegoro menuju kawasan Tembalang.',
    imagePath: rektor6Img,
    category: 'rektorat',
  },

  // 7. Prof. Dr. dr. R. Moeljono S. Trastotenojo (1986–1993)
  {
    id: 'prof-moeljono',
    name: 'Prof. Dr. dr. R. Moeljono S. Trastotenojo',
    title: 'Rektor Universitas Diponegoro 1986–1993',
    years: '1986–1993',
    tenure: '1986–1993',
    role: 'Rektor pelopor pembangunan Kampus Terpadu Tembalang (1986–1993).',
    description: 'Memimpin peletakan batu pertama dan pembangunan besar-besaran Kampus Terpadu Tembalang serta peresmian Gedung Widya Puraya.',
    imagePath: rektor7Img,
    category: 'rektorat',
  },

  // 8. Prof. Dr. Muladi, S.H. (1994–1997)
  {
    id: 'prof-muladi',
    name: 'Prof. Dr. Muladi, S.H.',
    title: 'Rektor Universitas Diponegoro 1994–1997',
    years: '1994–1997',
    tenure: '1994–1997',
    role: 'Rektor Universitas Diponegoro (1994–1997) & Guru Besar Ilmu Hukum yang membawa reputasi nasional dan internasional.',
    description: 'Memimpin akselerasi akademik dan tata kelola modern Universitas Diponegoro periode 1994–1997 sebelum mengemban amanah sebagai Menteri Kehakiman RI.',
    imagePath: rektor8Img,
    category: 'rektorat',
  },

  // 9. Prof. Ir. Eko Budihardjo, M.Sc. (1998–2006)
  {
    id: 'prof-eko-budihardjo',
    name: 'Prof. Ir. Eko Budihardjo, M.Sc.',
    title: 'Rektor Universitas Diponegoro 1998–2006',
    years: '1998–2006',
    tenure: '1998–2006',
    role: 'Rektor Universitas Diponegoro periode 1998–2006 yang menguatkan visi arsitektur berkelanjutan dan budaya akademik.',
    description: 'Memimpin pengembangan kawasan kampus Tembalang berbasis wawasan lingkungan serta penguatan otonomi keilmuan pada 1998–2006.',
    imagePath: rektor9Img,
    category: 'rektorat',
  },

  // 10. Prof. Dr. dr. Susilo Wibowo (2006–2010)
  {
    id: 'prof-susilo-wibowo',
    name: 'Prof. Dr. dr. Susilo Wibowo, M.S., Sp.And.',
    title: 'Rektor Universitas Diponegoro 2006–2010',
    years: '2006–2010',
    tenure: '2006–2010',
    role: 'Rektor Universitas Diponegoro periode 2006–2010 yang memperkuat riset kesehatan dan layanan pendidikan tinggi.',
    description: 'Mendorong transformasi Undip menuju universitas riset dan pengembangan fasilitas kesehatan akademik periode 2006–2010.',
    imagePath: rektor10Img,
    category: 'rektorat',
  },

  // 11. Prof. Dr. Sudharto P. Hadi (2010–2015)
  {
    id: 'prof-sudharto',
    name: 'Prof. Dr. Sudharto P. Hadi, M.E.S., Ph.D.',
    title: 'Rektor Universitas Diponegoro 2010–2015',
    years: '2010–2015',
    tenure: '2010–2015',
    role: 'Rektor Universitas Diponegoro periode 2010–2015 yang mengantarkan Undip menuju status PTN-BH dan kampus hijau berkelanjutan.',
    description: 'Memimpin pencapaian peringkat kampus berkelanjutan dunia serta persiapan transisi menuju Perguruan Tinggi Negeri Badan Hukum (PTN-BH) periode 2010–2015.',
    imagePath: rektor11Img,
    category: 'rektorat',
  },

  // 12. Prof. Dr. Yos Johan Utama (2015–2024)
  {
    id: 'prof-yos-johan-utama',
    name: 'Prof. Dr. Yos Johan Utama, S.H., M.Hum.',
    title: 'Rektor Universitas Diponegoro 2015–2024',
    years: '2015–2024',
    tenure: '2015–2024',
    role: 'Rektor Universitas Diponegoro periode 2015–2024 yang memimpin era PTN-BH dan lompatan peringkat dunia.',
    description: 'Memimpin konsolidasi PTN-BH, pembangunan fasilitas ikonik modern termasuk Gedung Muladi Dome, dan akselerasi peringkat Undip di tingkat global pada 2015–2024.',
    imagePath: rektor12Img,
    category: 'rektorat',
  },

  // 13. Prof. Dr. Suharnomo (2025–2030)
  {
    id: 'prof-suharnomo',
    name: 'Prof. Dr. Suharnomo, S.E., M.Si.',
    title: 'Rektor Universitas Diponegoro 2025–2030',
    years: '2025–2030',
    tenure: '2025–2030',
    role: 'Rektor Universitas Diponegoro periode 2025–2030 dengan visi "Undip Bermartabat, Undip Bermanfaat".',
    description: 'Memimpin penguatan hilirisasi riset, dampak nyata bagi masyarakat, dan reputasi internasional menuju World Class University pada periode 2025–2030.',
    imagePath: rektor13Img,
    category: 'rektorat',
  },
]

export const UNDIP_FOUNDERS: Founder[] = [...UNDIP_FOUNDERS_5, ...UNDIP_LEADERSHIP_13]

/**
 * Historical exhibits for the History & Archives Wing:
 * Comprehensive dense collection organized for the authentic Masonry gallery wall layout
 * flanking the 3D Miniature Map of Universitas Diponegoro.
 */
export const HISTORY_EXHIBITS: HistoryExhibit[] = [
  // 1. Centerpiece Monumental Art
  {
    id: 'artwork-diponegoro-center',
    title: 'Lukisan Induk: Api Perjuangan Pangeran Diponegoro (1825–1830)',
    category: 'history',
    period: 'Karya Bersejarah',
    shortLabel: 'Lukisan Induk Diponegoro',
    description: '',
    fullContent: '',
    highlights: [],
    orientation: 'landscape',
    size: 'large',
  },

  // 2. BERDIRINYA UNIVERSITAS DIPONEGORO (Narasi Resmi Arsip Undip)
  {
    id: 'history-sejarah-lahirnya-undip',
    title: 'Berdirinya Universitas Diponegoro',
    category: 'history',
    period: '',
    shortLabel: 'Berdirinya Universitas Diponegoro',
    description: 'Catatan sejarah perintisan perguruan tinggi di Jawa Tengah hingga pengukuhan status negeri pada tahun 1961.',
    fullContent: 'Sejak tahun 1950-an, masyarakat Jawa Tengah bercita-cita menghadirkan lembaga pendidikan tinggi sebagai wadah pembinaan generasi bangsa.\n\nPada akhir 1956, pertemuan para pemimpin mahasiswa dengan Mr. Dan Sulaiman memantik gagasan mendirikan universitas baru di Kota Semarang. Cita-cita luhur tersebut diperjuangkan empat jaksa perintis dari daerah itu, yakni Imam Bardjo, Sudarto, Dan Sulaiman, serta Susanto Kartoatmodjo.\n\nMelalui Akta Notaris R.M. Soeprapto Nomor 59 bertanggal 21 Desember 1956, berdirilah Yayasan Universitas Semarang sebagai landasan hukum awal.\n\nPerkuliahan perdana dibuka secara resmi pada 9 Januari 1957 di bawah kepemimpinan Presiden pertama, Mr. Imam Bardjo. Perkembangan kampus tidak terlepas dari gotong royong tokoh daerah, akademisi, mahasiswa, maupun warga yang menyumbangkan pemikiran, tenaga, serta dana.\n\nBabak baru dimulai pada 9 Januari 1960 ketika Kepala Negara Ir. Soekarno menganugerahkan nama Universitas Diponegoro atas jasa lembaga ini bagi kemajuan pendidikan di Jawa Tengah. Status negeri dikukuhkan melalui Surat Keputusan Menteri Pendidikan, Pengajaran, dan Kebudayaan Nomor 101247/UU tanggal 3 Desember 1960. Landasan hukum tertinggi selanjutnya ditetapkan lewat Peraturan Pemerintah Nomor 7 Tahun 1961. Tanggal 15 Oktober ditetapkan sebagai Dies Natalis karena bertepatan dengan peristiwa bersejarah Pertempuran Lima Hari di Semarang.',
    highlights: [
      '1950-an: Aspirasi masyarakat Jawa Tengah menghadirkan perguruan tinggi',
      'Akhir 1956: Pertemuan mahasiswa bersama Dan Sulaiman memantik pendirian universitas di Semarang',
      '21 Desember 1956: Pembentukan Yayasan Universitas Semarang lewat Akta Notaris Nomor 59',
      '9 Januari 1957: Kuliah perdana dibuka di bawah kepemimpinan Presiden Mr. Imam Bardjo',
      '9 Januari 1960: Ir. Soekarno menganugerahkan nama Universitas Diponegoro',
      '3 Desember 1960: Penegerian disahkan melalui SK Menteri Pendidikan, Pengajaran, dan Kebudayaan',
      '23 Maret 1961: Pengukuhan resmi lewat Peraturan Pemerintah Nomor 7 Tahun 1961',
    ],
    orientation: 'portrait',
    size: 'large',
  },

  // 3. AKTA NOMOR 59 YAYASAN UNIVERSITAS SEMARANG (Sampul & Pasal The Founders)
  {
    id: 'archives-notary-1956',
    title: 'Akta Nomor 59 Yayasan Universitas Semarang',
    category: 'archive',
    period: '21 Desember 1956',
    shortLabel: 'Akta Nomor 59 Yayasan Universitas Semarang',
    description: 'Dokumen pendirian badan hukum Yayasan Universitas Semarang yang menjadi pijakan awal kelahiran perguruan tinggi di Kota Semarang.',
    galleryImages: [
      '/assets/archives/akta_notaris_page_1.webp',
      '/assets/archives/akta_notaris_page_5.webp',
    ],
    imagePath: '/assets/archives/akta_notaris_page_1.webp',
    fullContent: 'Akta Nomor 59 merupakan dokumen legalitas pendirian Yayasan Universitas Semarang yang disahkan di hadapan Wakil Notaris Raden Mas Soeprapto pada tanggal 21 Desember 1956, dan mulai berlaku sejak 4 Desember 1956.\n\nDokumen ini memuat ketentuan dasar pembentukan yayasan sampai dengan pasal mengenai susunan pengurus pertama atau para pendiri (The Founders) yang terdiri atas Ketua, Wakil Ketua, Panitera, Bendahara, serta para pembantu pengurus.\n\nKeberadaan Akta Nomor 59 menjadi tonggak administratif yang memungkinkan dibukanya Fakultas Hukum dan penyelenggaraan perkuliahan perdana Universitas Semarang pada awal tahun 1957.',
    highlights: [
      'Akta Nomor 59 Yayasan Universitas Semarang bertanggal 21 Desember 1956',
      'Mencakup ketentuan dasar yayasan sampai dengan pasal susunan The Founders',
      'Menjadi dasar hukum pembukaan Universitas Semarang pada tahun 1957',
    ],
    orientation: 'portrait',
    size: 'large',
  },

  // 4. Pembukaan Resmi & Kuliah Perdana 9 Januari 1957
  {
    id: 'history-pembukaan-1957',
    title: 'Peresmian Pembukaan Universitas Semarang & Presiden Pertama Mr. Imam Bardjo (1957)',
    category: 'history',
    period: '9 Januari 1957',
    shortLabel: 'Pembukaan Univ Semarang 1957',
    description: '',
    fullContent: '',
    highlights: [],
    orientation: 'landscape',
    size: 'medium',
  },

  // 3. Statuta & Kurikulum Pertama 1957
  {
    id: 'archives-statuta-1957',
    title: 'Naskah Statuta & Kurikulum Perdana (1957)',
    category: 'archive',
    period: '9 Januari 1957',
    shortLabel: 'Statuta Perdana 1957',
    description: '',
    fullContent: '',
    highlights: [],
    orientation: 'portrait',
    size: 'medium',
  },

  // 4. Foto Gedung Perkuliahan Awal (Wisma Perdamaian & Jalan Pemuda)
  {
    id: 'early-photo-panti-budaya',
    title: 'Foto Bersejarah: Lokasi Perkuliahan Awal di Semarang (1957–1966)',
    category: 'campus-photo',
    period: 'Tahun 1957–1966',
    shortLabel: 'Gedung Kuliah Pertama',
    description: '',
    fullContent: '',
    highlights: [],
    orientation: 'landscape',
    size: 'medium',
  },

  // 5. Foto Mahasiswa Angkatan Pertama
  {
    id: 'early-photo-students-1957',
    title: 'Foto Angkatan Pertama Mahasiswa Undip (1957)',
    category: 'campus-photo',
    period: 'Tahun 1957',
    shortLabel: 'Mahasiswa Angkatan 1957',
    description: '',
    fullContent: '',
    highlights: [],
    orientation: 'landscape',
    size: 'small',
  },

  // 6. SK Penegerian Menteri Pendidikan, Pengajaran, dan Kebudayaan (3 Halaman PDF Lengkap)
  {
    id: 'decree-sk-mendikbud-1960',
    title: 'Surat Keputusan Menteri Pendidikan, Pengajaran, dan Kebudayaan Republik Indonesia No. 101247/UU',
    category: 'decree',
    period: '3 Desember 1960',
    shortLabel: 'SK Menteri Pendidikan, Pengajaran, dan Kebudayaan No. 101247/UU',
    description: 'Surat keputusan penegerian Universitas Diponegoro yang diresmikan oleh Jenderal Supardo atas nama Menteri Pendidikan, Pengajaran, dan Kebudayaan pada 3 Desember 1960.',
    galleryImages: [
      '/assets/archives/sk_mendikbud_page_1.webp',
      '/assets/archives/sk_mendikbud_page_2.webp',
      '/assets/archives/sk_mendikbud_page_3.webp',
    ],
    imagePath: '/assets/archives/sk_mendikbud_page_1.webp',
    fullContent: 'Surat Keputusan Nomor 101247/UU merupakan ketetapan resmi pemerintah mengenai penegerian Universitas Diponegoro di Semarang sebagai perguruan tinggi negeri.\n\nDokumen ini ditetapkan di Jakarta pada 3 Desember 1960 dan diresmikan oleh Jenderal Supardo selaku Sekretaris Jenderal atas nama Menteri Pendidikan, Pengajaran, dan Kebudayaan Republik Indonesia.\n\nMelalui ketetapan tersebut, Universitas Diponegoro resmi beralih status dari yayasan swasta menjadi universitas negeri dengan empat fakultas awal, serta menetapkan tanggal 15 Oktober 1960 sebagai Hari Lahir (Dies Natalis) universitas.',
    highlights: [
      'Pejabat yang meresmikan: Jenderal Supardo (atas nama Menteri Pendidikan, Pengajaran, dan Kebudayaan Republik Indonesia)',
      'Pengalihan status Universitas Diponegoro menjadi Perguruan Tinggi Negeri di Semarang',
      'Penetapan 15 Oktober sebagai Hari Lahir (Dies Natalis) resmi Universitas Diponegoro',
    ],
    orientation: 'portrait',
    size: 'large',
  },

  // 7. Peraturan Pemerintah No. 7 Tahun 1961 (2 Halaman PDF Lengkap)
  {
    id: 'decree-sk-1961',
    title: 'Peraturan Pemerintah Nomor 7 Tahun 1961 tentang Pendirian Universitas Diponegoro',
    category: 'decree',
    period: '23 Maret 1961',
    shortLabel: 'Peraturan Pemerintah Nomor 7 Tahun 1961',
    description: 'Peraturan Pemerintah yang menjadi payung hukum tertinggi pendirian Universitas Diponegoro sebagai universitas negeri di Semarang.',
    galleryImages: [
      '/assets/archives/pp7_1961_page_1.webp',
      '/assets/archives/pp7_1961_page_2.webp',
    ],
    imagePath: '/assets/archives/pp7_1961_page_1.webp',
    fullContent: 'Peraturan Pemerintah Nomor 7 Tahun 1961 merupakan landasan hukum tingkat negara yang mengukuhkan berdirinya Universitas Diponegoro secara permanen di Kota Semarang.\n\nPeraturan ini ditetapkan di Jakarta pada tanggal 23 Maret 1961 oleh Presiden Republik Indonesia Soekarno dan diundangkan dalam Lembaran Negara Tahun 1961 Nomor 25 oleh Sekretaris Negara Mohd. Ichsan.\n\nDengan berlakunya peraturan tersebut secara surut sejak 15 Oktober 1960, penyelenggaraan dan tata kelola universitas bersama empat fakultas pertamanya berada di bawah koordinasi Menteri Pendidikan, Pengajaran, dan Kebudayaan.',
    highlights: [
      'Payung hukum tertinggi pendirian Universitas Diponegoro di tingkat Peraturan Pemerintah',
      'Ditetapkan oleh Presiden Republik Indonesia Soekarno pada 23 Maret 1961',
      'Pelaksanaan penyelenggaraan universitas berada di bawah Menteri Pendidikan, Pengajaran, dan Kebudayaan',
    ],
    orientation: 'portrait',
    size: 'large',
  },

  // 8. Salinan Lembaran Negara 1961
  {
    id: 'decree-lembaran-negara',
    title: 'Salinan Lembaran Berita Negara Penegerian Undip',
    category: 'decree',
    period: 'Tahun 1961',
    shortLabel: 'Lembaran Negara 1961',
    description: '',
    fullContent: '',
    highlights: [],
    orientation: 'portrait',
    size: 'small',
  },

  // 9. Naskah Pidato Presiden Soekarno 1960
  {
    id: 'archives-soekarno-1960',
    title: 'Amanat Presiden Ir. Soekarno: Penganugerahan Nama Undip (9 Januari 1960)',
    category: 'archive',
    period: '9 Januari 1960',
    shortLabel: 'Pidato Presiden Soekarno',
    description: '',
    fullContent: '',
    highlights: [],
    orientation: 'landscape',
    size: 'large',
  },

  // 10. Foto Kampus Pleburan & Gedung Rektorat Lama
  {
    id: 'early-campus-pleburan',
    title: 'Foto Kampus Pleburan & Gedung Rektorat (1969–1985)',
    category: 'campus-photo',
    period: '1969–1985',
    shortLabel: 'Kampus Pleburan Lama',
    description: '',
    fullContent: '',
    highlights: [],
    orientation: 'landscape',
    size: 'medium',
  },

  // 11. Masterplan Kampus Tembalang
  {
    id: 'history-masterplan-tembalang',
    title: 'Masterplan & Pembangunan Kampus Tembalang (1985–1990)',
    category: 'history',
    period: '1985–1990-an',
    shortLabel: 'Masterplan Tembalang',
    description: '',
    fullContent: '',
    highlights: [],
    orientation: 'portrait',
    size: 'medium',
  },

  // 12. Peletakan Batu Pertama Tembalang 1987 (NEW)
  {
    id: 'history-groundbreaking-tembalang',
    title: 'Foto Peletakan Batu Pertama Kampus Tembalang (1987)',
    category: 'campus-photo',
    period: 'Tahun 1987',
    shortLabel: 'Batu Pertama Tembalang',
    description: '',
    fullContent: '',
    highlights: [],
    orientation: 'landscape',
    size: 'medium',
  },

  // 13. Pembangunan Widya Puraya & Rektorat (1993) (NEW)
  {
    id: 'history-widya-puraya',
    title: 'Foto Pembangunan Menara Rektorat Widya Puraya (1993)',
    category: 'campus-photo',
    period: 'Tahun 1993',
    shortLabel: 'Pembangunan Widya Puraya',
    description: '',
    fullContent: '',
    highlights: [],
    orientation: 'portrait',
    size: 'medium',
  },

  // 14. Gedung Muladi Dome (NEW)
  {
    id: 'history-muladi-dome',
    title: 'Gedung Muladi Dome: Mahakarya Convention & Expo Hall',
    category: 'history',
    period: '2024–Modern',
    shortLabel: 'Gedung Muladi Dome',
    description:
      'Muladi Dome adalah gedung serbaguna dan convention center Universitas Diponegoro di Kampus Tembalang.',
    fullContent:
      'Muladi Dome adalah gedung serbaguna dan convention center Universitas Diponegoro di Kampus Tembalang. Gedung tiga lantai ini memiliki tribun dan ballroom berukuran 90 x 60 meter di lantai dua.\n\nNamanya dipilih untuk menghormati Prof. Muladi, yang menginisiasi langkah Undip menuju peringkat nasional dan internasional.',
    highlights: [
      'Tiga lantai dengan tribun',
      'Ballroom berukuran 90 x 60 meter di lantai dua',
      'Menjadi tuan rumah UI GreenMetric Indonesia Awarding 2025',
    ],
    orientation: 'landscape',
    size: 'large',
    source: 'Sumber resmi Undip',
  },

  // 15. Rumah Sakit Nasional Diponegoro (RSND) (NEW)
  {
    id: 'history-rsnd',
    title: 'Rumah Sakit Nasional Diponegoro (RSND) & FK Tembalang',
    category: 'campus-photo',
    period: '2014–Modern',
    shortLabel: 'RSND & Kedokteran',
    description: '[PLACEHOLDER: menunggu teks dari tim kurator/humas]',
    fullContent: '[PLACEHOLDER: menunggu teks dari tim kurator/humas]',
    highlights: ['[PLACEHOLDER: menunggu teks dari tim kurator/humas]'],
    orientation: 'landscape',
    size: 'medium',
  },

  // 16. Waduk Undip & Konservasi Hijau (NEW)
  {
    id: 'history-waduk-undip',
    title: 'Waduk Pendidikan Undip & Sabuk Hijau Konservasi',
    category: 'campus-photo',
    period: 'Sejak 2016',
    shortLabel: 'Waduk & Eco-Campus',
    description: '[PLACEHOLDER: menunggu teks dari tim kurator/humas]',
    fullContent: '[PLACEHOLDER: menunggu teks dari tim kurator/humas]',
    highlights: ['[PLACEHOLDER: menunggu teks dari tim kurator/humas]'],
    orientation: 'landscape',
    size: 'small',
  },

  // 17. Wisuda Perdana di Pleburan (NEW)
  {
    id: 'history-wisuda-perdana',
    title: 'Foto Wisuda Sarjana Perdana Universitas Diponegoro (1962)',
    category: 'campus-photo',
    period: 'Tahun 1962',
    shortLabel: 'Wisuda Perdana 1962',
    description: '[PLACEHOLDER: menunggu teks dari tim kurator/humas]',
    fullContent: '[PLACEHOLDER: menunggu teks dari tim kurator/humas]',
    highlights: ['[PLACEHOLDER: menunggu teks dari tim kurator/humas]'],
    orientation: 'portrait',
    size: 'medium',
  },

  // 18. Transformasi Menuju PTN-BH
  {
    id: 'history-transformation',
    title: 'Transformasi Menuju PTN-BH & World Class University',
    category: 'history',
    period: 'Sejak 2015',
    shortLabel: 'Transformasi PTN-BH',
    description: '[PLACEHOLDER: menunggu teks dari tim kurator/humas]',
    fullContent: '[PLACEHOLDER: menunggu teks dari tim kurator/humas]',
    highlights: ['[PLACEHOLDER: menunggu teks dari tim kurator/humas]'],
    orientation: 'landscape',
    size: 'large',
  },

  // 18b. Prestasi Ruang 5 — Peringkat Dunia dan Asia
  // TODO: QS WUR 2027 menempatkan Undip di peringkat =662. Putuskan apakah angka 2027 ditampilkan; sementara memakai angka 2026 dengan label tahun yang jelas.
  {
    id: 'achievement-global-rankings',
    title: 'Peringkat Dunia dan Asia',
    category: 'Prestasi',
    period: '2024–2026',
    shortLabel: 'Naik lima tahun berturut-turut',
    description: 'Undip konsisten naik dalam pemeringkatan universitas dunia dan Asia.',
    fullContent:
      'Undip konsisten naik dalam pemeringkatan universitas dunia dan Asia. Pada QS World University Rankings 2026, Undip menempati peringkat 624 dunia atau naik 101 peringkat dari tahun sebelumnya, serta meraih penghargaan QS di Macau (2024) atas kenaikan peringkat lima tahun berturut-turut.\n\nDi tingkat regional, QS Asia University Rankings 2026 menempatkan Undip di peringkat 106 di Asia (naik dari sebelumnya 134) dan peringkat 25 di Asia Tenggara. Sementara pada QS by Subject 2026, sebanyak 10 bidang studi masuk peringkat dunia, bertambah empat dari tahun sebelumnya.',
    highlights: [
      'QS World University Rankings 2026: peringkat 624 dunia, naik 101 peringkat dari tahun sebelumnya.',
      'Penghargaan QS di Macau (2024) atas kenaikan peringkat lima tahun berturut-turut.',
      'QS Asia University Rankings 2026: peringkat 106 di Asia (sebelumnya 134) dan 25 di Asia Tenggara.',
      'QS by Subject 2026: 10 bidang studi masuk peringkat dunia, bertambah empat dari tahun sebelumnya.',
    ],
    orientation: 'portrait',
    size: 'medium',
    dataYear: '2026',
    source: 'QS Top Universities, undip.ac.id, rektor.undip.ac.id',
  },

  // 18c. Prestasi Ruang 5 — Kampus Hijau Berkelas Dunia
  {
    id: 'achievement-green-campus',
    title: 'Kampus Hijau Berkelas Dunia',
    category: 'Prestasi',
    period: '2025–2026',
    shortLabel: 'Peringkat 2 nasional, tujuh tahun beruntun',
    description: 'Komitmen Undip terhadap kampus berkelanjutan diakui dalam UI GreenMetric.',
    fullContent:
      'Komitmen Undip terhadap kampus berkelanjutan diakui dalam UI GreenMetric. Pada UI GreenMetric 2026, Undip meraih peringkat 20 dunia dengan skor 9.337,5, mempertahankan peringkat 2 nasional selama tujuh tahun berturut-turut serta meraih tiga penghargaan kategori pada 2026.\n\nPada kategori Energy and Climate UI GreenMetric 2025, Undip menempati peringkat 8 dunia sekaligus menjadi yang terbaik di antara kampus Indonesia. Undip juga menjadi tuan rumah UI GreenMetric Indonesia Awarding 2025 di Muladi Dome pada 16 Desember 2025.',
    highlights: [
      'UI GreenMetric 2026: peringkat 20 dunia dengan skor 9.337,5.',
      'Peringkat 2 nasional selama tujuh tahun berturut-turut dan tiga penghargaan kategori pada 2026.',
      'Kategori Energy and Climate UI GreenMetric 2025: peringkat 8 dunia, terbaik di antara kampus Indonesia.',
      'Undip menjadi tuan rumah UI GreenMetric Indonesia Awarding 2025 di Muladi Dome (16 Desember 2025).',
    ],
    orientation: 'portrait',
    size: 'medium',
    dataYear: '2026',
    source: 'undip.ac.id, antaranews.com, goodnewsfromindonesia.id',
  },

  // 18d. Prestasi Ruang 5 — Prestasi Nasional
  // TODO: Verifikasi ulang seluruh angka ke humas Undip sebelum rilis.
  {
    id: 'achievement-national-rankings',
    title: 'Prestasi Nasional',
    category: 'Prestasi',
    period: '2025–2027',
    shortLabel: 'Konsisten di jajaran kampus terbaik Indonesia',
    description: 'Pemeringkatan nasional dari berbagai lembaga menempatkan Undip di jajaran atas.',
    fullContent:
      'Pemeringkatan nasional dari berbagai lembaga menempatkan Undip di jajaran atas. Berdasarkan data publikasi Undip 2025, publikasi ilmiah Undip menempati peringkat 5 di Indonesia, sedangkan Webometrics Januari 2025 menempatkan Undip di peringkat 4 di Indonesia dan peringkat 995 dunia.\n\nPada Times Higher Education World University Rankings 2025, Undip berada di peringkat 8 di Indonesia, dan pada QS Sustainability 2027 menempati urutan 8 di Indonesia (peringkat 790 dunia).',
    highlights: [
      'Publikasi ilmiah Undip: peringkat 5 di Indonesia (data publikasi Undip 2025).',
      'Webometrics Januari 2025: peringkat 4 di Indonesia dan 995 dunia.',
      'Times Higher Education World University Rankings 2025: peringkat 8 di Indonesia.',
      'QS Sustainability 2027: urutan 8 di Indonesia (peringkat 790 dunia).',
    ],
    orientation: 'portrait',
    size: 'medium',
    dataYear: '2025–2027',
    source: 'undip.ac.id, Sindonews',
  },

  // 19. Kronologi Pengangkatan Rektor Universitas Diponegoro (1961–2019)
  {
    id: 'archives-kronologi-rektor-1961-2019',
    title: 'Kronologi Pengangkatan Rektor Universitas Diponegoro (1961–2019)',
    category: 'archive',
    period: '1961–2019',
    shortLabel: 'Arsip SK Rektorat (1961–2019)',
    description:
      'Dokumen arsip Kantor Kearsipan Universitas Diponegoro mengenai kronologi pengangkatan, pelantikan, pemberhentian, dan perpanjangan masa jabatan pimpinan Universitas Diponegoro tahun 1961–2019.',
    highlights: [
      '1961–1963: Mr. M.E. Soedarto (Pejabat Presiden/Presiden Undip) & Presidium Sementara Mochtar',
      '1963–1966: Prof. Sunario, S.H. (Rektor) & Prof. Ir. J. Rais (Caretaker Rektor)',
      '1966–1977: Brigjen TNI dr. A. Surojo (Caretaker hingga Rektor Definitif)',
      '1977–1998: Prof. Sudarto, S.H., Prof. dr. Moeljono S.T., & Prof. Dr. Muladi, S.H.',
      '1998–2019: Prof. Ir. Eko Budihardjo, Prof. Dr. dr. Soesilo Wibowo, Prof. Sudharto P. Hadi, & Prof. Dr. Yos Johan Utama',
    ],
    fullContent: `KRONOLOGI PENGANGKATAN REKTOR UNIVERSITAS DIPONEGORO TAHUN 1961–2019

Berdasarkan dokumen arsip Surat Keputusan Pengangkatan Rektor Universitas Diponegoro Tahun 1961–2019 yang dihimpun oleh Kantor Kearsipan Universitas Diponegoro, berikut kronologi pengangkatan, pelantikan, pemberhentian, dan perpanjangan masa jabatan pimpinan Universitas Diponegoro.

Tahun 1961
• Berdasarkan Surat Keputusan Menteri Perguruan Tinggi dan Ilmu Pengetahuan RI Nomor 38924/CIII/P.T.I.P. tanggal 27 Juni 1961, Mr. M.E. Soedarto diangkat untuk sementara sebagai Pejabat Presiden Universitas Diponegoro di Semarang, terhitung mulai tanggal 1 Januari 1961. (Arsip, hlm. 1.)

Tahun 1962
• Berdasarkan Surat Keputusan Menteri Perguruan Tinggi dan Ilmu Pengetahuan RI Nomor 7167/UP/II/62 tanggal 8 Juni 1962, Mr. Soedarto (sebelumnya Lektor Kepala Hukum Pidana FHPM Undip) diangkat sebagai Presiden Universitas Diponegoro, terhitung mulai tanggal 1 Desember 1961. (Arsip, hlm. 2.)

Tahun 1963
• Berdasarkan SK Menteri PTIP RI Nomor 4340/UP/II/63 tanggal 14 Mei 1963, Soedarto, S.H., selaku Pejabat Rektor Undip ditugaskan mempersiapkan penugasan ke luar negeri. Terhitung mulai 15 Mei 1963, kepemimpinan Undip diserahkan kepada Presidium Sementara yang diketuai Mochtar, Gubernur/KDH Tk. I Jawa Tengah. (Arsip, hlm. 3.)
• Berdasarkan Keppres RI Nomor 217/M Tahun 1963 tanggal 7 September 1963, Prof. Sunario, S.H. (mantan Menlu RI dan Dubes RI di London) diangkat sebagai Rektor Undip terhitung mulai 1 September 1963. (Arsip, hlm. 4–5.)
• Berdasarkan SK Menteri PTIP RI Nomor 9294/UP/II/63 tanggal 13 September 1963, Presidium Sementara dibubarkan, Soedarto, S.H. diberhentikan dengan hormat, dan Prof. Sunarjo, S.H. ditetapkan sebagai Pejabat Rektor terhitung mulai 14 September 1963. (Arsip, hlm. 6–7.)

Tahun 1966
• Berdasarkan SK Deputi Menteri Perguruan Tinggi RI Nomor 2197/Sekret/BUP/66 tanggal 14 April 1966, Prof. Sunario, S.H. diberhentikan dengan hormat, dan Prof. Ir. J. Rais (Guru Besar Fakultas Teknik Undip) diangkat sebagai Caretaker Rektor terhitung mulai 14 April 1966. (Arsip, hlm. 8–9.)
• Berdasarkan SK Dirjen Perguruan Tinggi RI Nomor 7330/Sekret/BUP/66 tanggal 22 November 1966, Prof. Ir. J. Rais diberhentikan dengan hormat, dan Kolonel dr. A. Surojo (Kepala RS Kodam VII/Diponegoro) diangkat sebagai Caretaker Rektor terhitung mulai 1 November 1966. (Arsip, hlm. 10–11.)

Tahun 1969
• Berdasarkan Keppres RI Nomor 39/M Tahun 1969 tanggal 21 Maret 1969 yang ditetapkan Presiden Soeharto, Brigadir Jenderal TNI dr. A. Surojo diangkat sebagai Rektor Undip terhitung mulai 1 Agustus 1968. (Arsip, hlm. 12–13.)

Tahun 1972
• Berdasarkan SK Mendikbud RI Nomor 20049/C/I/1972 tanggal 28 Juli 1972, Brigjen dr. A. Surojo ditugaskan melanjutkan jabatannya sebagai Pejabat Rektor Undip hingga 1 Juli 1973 secara penuh. (Arsip, hlm. 14–15.)

Tahun 1973
• Berdasarkan Keppres RI Nomor 183/M Tahun 1973 tanggal 23 Oktober 1973, Brigjen TNI dr. A. Surojo diberhentikan dengan hormat dan diangkat kembali sebagai Rektor Undip terhitung sejak serah terima jabatan. (Arsip, hlm. 16–17.)

Tahun 1977
• Berdasarkan Keppres RI Nomor 130/M Tahun 1977 tanggal 31 Oktober 1977, dr. A. Soeroyo diberhentikan dengan hormat dan Prof. Sudarto, S.H. diangkat sebagai Rektor Undip di Semarang. (Arsip, hlm. 18–20.)

Tahun 1981
• Keppres RI Nomor 210/M Tahun 1981 tercatat sebagai dasar pengangkatan Prof. Sudarto, S.H. sebagai Rektor Undip dalam bagian pertimbangan Keppres RI Nomor 2/M Tahun 1986. (Arsip, hlm. 21.)

Tahun 1986
• Berdasarkan Keppres RI Nomor 2/M Tahun 1986 tanggal 6 Januari 1986, Prof. Sudarto, S.H. diberhentikan dengan hormat dan Prof. dr. Moeljono Soegiarto Trastotenojo diangkat sebagai Rektor Undip periode 1986–1990. (Arsip, hlm. 21–22.)
• Ditindaklanjuti Surat Pernyataan Pelantikan Nomor 417/C/1986 tanggal 14 Januari 1986 bahwa Prof. dr. Moeljono S.T. dilantik oleh Mendikbud Prof. Dr. Fuad Hassan pada 11 Januari 1986. (Arsip, hlm. 23.)

Tahun 1990
• Berdasarkan Keppres RI Nomor 31/M Tahun 1990 tanggal 6 Februari 1990, Prof. dr. Moeljono Soegiarto Trastotenojo diberhentikan dengan hormat dan diangkat kembali sebagai Rektor Undip periode 1990–1994. (Arsip, hlm. 24–26.)

Tahun 1994
• Berdasarkan Keppres RI Nomor 63/M Tahun 1994 tanggal 22 Februari 1994, Prof. dr. Moeljono Soegiarto Trastotenojo diberhentikan dengan hormat dan Prof. Dr. Muladi, S.H. diangkat sebagai Rektor Undip periode 1994–1998. (Arsip, hlm. 27–29.)

Tahun 1998
• Berdasarkan Keppres RI Nomor 100/M Tahun 1998 tanggal 18 April 1998, Prof. Ir. Eko Budihardjo, M.Sc. diangkat sebagai Rektor Undip masa jabatan 1998–2002. (Arsip, hlm. 30.)
• Ditindaklanjuti Surat Pernyataan Pelantikan Nomor 150/MPK.A2/KP/1998 tanggal 20 Mei 1998 bahwa Prof. Ir. Eko Budihardjo, M.Sc. dilantik oleh Mendikbud Prof. Wiranto Arismunandar pada 19 Mei 1998. (Arsip, hlm. 31–32.)

Tahun 2002
• Berdasarkan SK Mendiknas RI Nomor 119/MPN.A4/KP/2002 tanggal 13 Mei 2002, Prof. Ir. Eko Budihardjo, M.Sc. ditetapkan sebagai Pejabat Rektor Undip mulai 19 Mei 2002 hingga pelantikan rektor definitif. (Arsip, hlm. 33.)
• Berdasarkan Keppres RI Nomor 99/M Tahun 2002 tanggal 5 Juni 2002 (Presiden Megawati Soekarnoputri), Prof. Ir. Eko Budihardjo, M.Sc. diangkat kembali sebagai Rektor Undip masa jabatan 2002–2006. (Arsip, hlm. 34–36.)
• Berdasarkan Surat Pernyataan Pelantikan Nomor 132/MPN.A4/KP/2002 tanggal 26 Juni 2002, Prof. Ir. Eko Budihardjo, M.Sc. dilantik oleh Mendiknas A. Malik Fadjar pada 15 Juni 2002 di Kampus Undip Semarang. (Arsip, hlm. 37–38.)

Tahun 2006
• Berdasarkan SK Mendiknas RI Nomor 119/MPN.A4/KP/2006 tanggal 5 Juni 2006, Prof. Ir. Eko Budihardjo, M.Sc. ditunjuk sebagai Pejabat Rektor mulai 15 Juni 2006 hingga pelantikan rektor definitif. (Arsip, hlm. 39–40.)
• Berdasarkan Keppres RI Nomor 132/M Tahun 2006 tanggal 6 November 2006 (Presiden Susilo Bambang Yudhoyono), Prof. Dr. dr. Soesilo Wibowo, M.S.Med., Sp.And. diangkat sebagai Rektor Undip masa jabatan 2006–2010. (Arsip, hlm. 41–43.)
• Berdasarkan Surat Pernyataan Pelantikan Nomor 189/MPN.A4/KP/2006 tanggal 10 November 2006, Prof. Dr. dr. Soesilo Wibowo dilantik oleh Mendiknas Prof. Dr. Bambang Sudibyo, MBA pada 9 November 2006. (Arsip, hlm. 43–45.)

Tahun 2010
• Berdasarkan SK Mendiknas RI Nomor 190/MPN.A4/KP/2010 tanggal 9 Desember 2010, Prof. Drs. Sudharto Prawata Hadi, MES., Ph.D. diangkat sebagai Rektor Undip masa jabatan 2010–2014. (Arsip, hlm. 46.)
• Berdasarkan Surat Pernyataan Pelantikan Nomor 191/MPN.A4/KP/2010 tanggal 20 Desember 2010, Prof. Drs. Sudharto Prawata Hadi dilantik oleh Mendiknas Mohammad Nuh pada 18 Desember 2010 di Hall Rektorat Kampus Undip Tembalang. (Arsip, hlm. 47–51.)

Tahun 2014
• Berdasarkan SK Menristekdikti RI Nomor 251/MPK.A4/KP/2014 tanggal 12 November 2014, masa jabatan Prof. Drs. Sudharto Prawata Hadi diperpanjang mulai 18 Desember 2014 hingga dilantiknya Rektor Undip periode 2015–2019. (Arsip, hlm. 52–53.)

Tahun 2015
• Berdasarkan SK Menristekdikti RI Nomor 146/M/Kp/IV/2015 tanggal 9 April 2015, Prof. Dr. Yos Johan Utama, S.H., M.Hum. (Guru Besar Fakultas Hukum Undip) diangkat sebagai Rektor Undip periode 2015–2019. (Arsip, hlm. 52–53.)
• Pada 13 April 2015, Prof. Dr. Yos Johan Utama dilantik oleh Menristekdikti Mohamad Nasir di Ruang Sidang Utama Gedung D Lt. 3 Ditjen Dikti, Jakarta. (Arsip, hlm. 54–55.)

Tahun 2019
• Berdasarkan Keputusan Majelis Wali Amanat (MWA) Undip Nomor 02/UN7.1/HK/2019 tanggal 11 April 2019, masa jabatan Prof. Dr. Yos Johan Utama diperpanjang mulai 11 April 2019 hingga pelantikan Rektor periode 2019–2024. (Arsip, hlm. 56–57, 59.)
• Berdasarkan Keputusan MWA Undip Nomor 03/UN7.1/HK/2019 tanggal 29 April 2019, Prof. Dr. Yos Johan Utama diberhentikan dengan hormat dari periode 2015–2019 dan diangkat kembali sebagai Rektor Undip periode 2019–2024. (Arsip, hlm. 58, 60–61.)
• Berdasarkan Berita Acara Pengambilan Sumpah Nomor 04/UN7.1/HK/2019 tanggal 29 April 2019, Prof. Dr. Yos Johan Utama diambil sumpah oleh Ketua MWA Undip Prof. Muliaman Dharmansyah Hadad, S.E., MPA., Ph.D. di Gedung Prof. Sudarto, S.H., Kampus Undip Tembalang. (Arsip, hlm. 62.)`,
    orientation: 'portrait',
    size: 'medium',
  },
]
