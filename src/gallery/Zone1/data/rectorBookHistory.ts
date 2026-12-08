import type { Founder, HistoryExhibit } from './exhibits'

interface RectorArchiveEntry {
  highlights: string[]
  skChronology: string
}

const RECTOR_ARCHIVE_MAP: Record<string, RectorArchiveEntry> = {
  'prof-mr-imam-bardjo': {
    highlights: [
      'Presiden Universitas pertama sejak pembukaan resmi perkuliahan pada 9 Januari 1957',
      'Salah satu dari empat jaksa perintis pendiri Universitas Semarang (cikal bakal UNDIP)',
    ],
    skChronology:
      'Memimpin fondasi awal penyelenggaraan perguruan tinggi sejak 9 Januari 1957 hingga masa penegerian Universitas Diponegoro.',
  },
  'mr-soedarto-rektor': {
    highlights: [
      'SK Menteri PTIP RI No. 38924/CIII/P.T.I.P. (27 Juni 1961): Pejabat Presiden Undip terhitung 1 Januari 1961 (Arsip, hlm. 1)',
      'SK Menteri PTIP RI No. 7167/UP/II/62 (8 Juni 1962): Diangkat sebagai Presiden Undip terhitung 1 Desember 1961 (Arsip, hlm. 2)',
      'SK Menteri PTIP RI No. 4340/UP/II/63 (14 Mei 1963): Penugasan ke luar negeri; diberhentikan dengan hormat melalui SK No. 9294/UP/II/63 (Arsip, hlm. 3, 6–7)',
    ],
    skChronology:
      '• Tahun 1961: Berdasarkan SK Menteri PTIP RI No. 38924/CIII/P.T.I.P. tanggal 27 Juni 1961, Mr. M.E. Soedarto diangkat untuk sementara sebagai Pejabat Presiden Universitas Diponegoro di Semarang, terhitung mulai 1 Januari 1961. (Arsip, hlm. 1.)\n• Tahun 1962: Berdasarkan SK Menteri PTIP RI No. 7167/UP/II/62 tanggal 8 Juni 1962, Mr. Soedarto (sebelumnya Lektor Kepala Hukum Pidana FHPM Undip) diangkat sebagai Presiden Universitas Diponegoro, terhitung mulai 1 Desember 1961. (Arsip, hlm. 2.)\n• Tahun 1963: Berdasarkan SK Menteri PTIP RI No. 4340/UP/II/63 tanggal 14 Mei 1963, ditugaskan mempersiapkan penugasan ke luar negeri sebelum diberhentikan dengan hormat melalui SK No. 9294/UP/II/63 tanggal 13 September 1963. (Arsip, hlm. 3, 6–7.)',
  },
  'gubernur-mochtar': {
    highlights: [
      'SK Menteri PTIP RI No. 4340/UP/II/63 (14 Mei 1963): Ketua Presidium Sementara terhitung 15 Mei 1963 (Arsip, hlm. 3)',
      'SK Menteri PTIP RI No. 9294/UP/II/63 (13 September 1963): Pembubaran Presidium Sementara (Arsip, hlm. 6–7)',
    ],
    skChronology:
      '• Tahun 1963: Berdasarkan SK Menteri PTIP RI No. 4340/UP/II/63 tanggal 14 Mei 1963, terhitung mulai tanggal 15 Mei 1963 kepemimpinan Universitas Diponegoro diserahkan kepada Presidium Sementara yang diketuai oleh Mochtar, Gubernur/Kepala Daerah Tingkat I Jawa Tengah. Presidium Sementara dibubarkan melalui SK Menteri PTIP RI No. 9294/UP/II/63 tanggal 13 September 1963. (Arsip, hlm. 3, 6–7.)',
  },
  'prof-mr-sunario': {
    highlights: [
      'Keppres RI No. 217/M Tahun 1963 (7 September 1963): Diangkat sebagai Rektor Undip terhitung 1 September 1963 (Arsip, hlm. 4–5)',
      'SK Menteri PTIP RI No. 9294/UP/II/63 (13 September 1963): Ditetapkan sebagai Pejabat Rektor terhitung 14 September 1963 (Arsip, hlm. 6–7)',
      'SK Deputi Menteri Perguruan Tinggi No. 2197/Sekret/BUP/66 (14 April 1966): Pemberhentian dengan hormat (Arsip, hlm. 8–9)',
    ],
    skChronology:
      '• Tahun 1963: Berdasarkan Keppres RI No. 217/M Tahun 1963 tanggal 7 September 1963, Prof. Sunario, S.H. (mantan Menlu RI & Dubes RI di London) diangkat sebagai Rektor Undip di Semarang, terhitung mulai 1 September 1963. Melalui SK Menteri PTIP RI No. 9294/UP/II/63 tanggal 13 September 1963, beliau juga ditetapkan sebagai Pejabat Rektor terhitung 14 September 1963. (Arsip, hlm. 4–7.)\n• Tahun 1966: Diberhentikan dengan hormat melalui SK Deputi Menteri Perguruan Tinggi RI No. 2197/Sekret/BUP/66 tanggal 14 April 1966. (Arsip, hlm. 8–9.)',
  },
  'prof-jakub-rais': {
    highlights: [
      'SK Deputi Menteri Perguruan Tinggi No. 2197/Sekret/BUP/66 (14 April 1966): Caretaker Rektor Undip (Arsip, hlm. 8–9)',
      'SK Dirjen Perguruan Tinggi No. 7330/Sekret/BUP/66 (22 November 1966): Pemberhentian dengan hormat (Arsip, hlm. 10–11)',
    ],
    skChronology:
      '• Tahun 1966: Berdasarkan SK Deputi Menteri Perguruan Tinggi RI No. 2197/Sekret/BUP/66 tanggal 14 April 1966, Prof. Ir. J. Rais (Guru Besar Fakultas Teknik Undip) diangkat sebagai Caretaker Rektor Universitas Diponegoro terhitung mulai 14 April 1966, hingga diberhentikan dengan hormat melalui SK Dirjen Perguruan Tinggi RI No. 7330/Sekret/BUP/66 tanggal 22 November 1966. (Arsip, hlm. 8–11.)',
  },
  'prof-suroyo': {
    highlights: [
      'SK Dirjen Perguruan Tinggi No. 7330/Sekret/BUP/66 (22 Nov 1966): Caretaker Rektor terhitung 1 Nov 1966 (Arsip, hlm. 10–11)',
      'Keppres RI No. 39/M Tahun 1969 (21 Maret 1969): Rektor Undip terhitung 1 Agustus 1968 (Arsip, hlm. 12–13)',
      'SK Mendikbud No. 20049/C/I/1972 & Keppres RI No. 183/M Tahun 1973: Perpanjangan & pengangkatan kembali (Arsip, hlm. 14–17)',
    ],
    skChronology:
      '• Tahun 1966: Berdasarkan SK Dirjen Perguruan Tinggi RI No. 7330/Sekret/BUP/66 tanggal 22 November 1966, Kolonel dr. A. Surojo (Kepala RS Kodam VII/Diponegoro) diangkat sebagai Caretaker Rektor terhitung mulai 1 November 1966. (Arsip, hlm. 10–11.)\n• Tahun 1969: Berdasarkan Keppres RI No. 39/M Tahun 1969 tanggal 21 Maret 1969 (Presiden Soeharto), Brigjen TNI dr. A. Surojo diangkat sebagai Rektor Undip terhitung 1 Agustus 1968. (Arsip, hlm. 12–13.)\n• Tahun 1972–1973: Dilanjutkan melalui SK Mendikbud No. 20049/C/I/1972 dan diangkat kembali melalui Keppres RI No. 183/M Tahun 1973 tanggal 23 Oktober 1973, hingga diberhentikan dengan hormat pada 31 Oktober 1977. (Arsip, hlm. 14–20.)',
  },
  'prof-soedarto': {
    highlights: [
      'Keppres RI No. 130/M Tahun 1977 (31 Oktober 1977): Diangkat sebagai Rektor Undip (Arsip, hlm. 18–20)',
      'Keppres RI No. 210/M Tahun 1981: Pengangkatan kembali untuk periode kedua (Arsip, hlm. 21)',
      'Keppres RI No. 2/M Tahun 1986 (6 Januari 1986): Pemberhentian dengan hormat (Arsip, hlm. 21–22)',
    ],
    skChronology:
      '• Tahun 1977: Berdasarkan Keppres RI No. 130/M Tahun 1977 tanggal 31 Oktober 1977, Prof. Sudarto, S.H. diangkat sebagai Rektor Universitas Diponegoro di Semarang menggantikan dr. A. Soeroyo. (Arsip, hlm. 18–20.)\n• Tahun 1981: Keppres RI No. 210/M Tahun 1981 tercatat sebagai dasar pengangkatan kembali Prof. Sudarto, S.H. sebagai Rektor Undip. (Arsip, hlm. 21.)\n• Tahun 1986: Diberhentikan dengan hormat melalui Keppres RI No. 2/M Tahun 1986 tanggal 6 Januari 1986. (Arsip, hlm. 21–22.)',
  },
  'prof-moeljono': {
    highlights: [
      'Keppres RI No. 2/M Tahun 1986 (6 Januari 1986): Rektor Undip periode 1986–1990 (Arsip, hlm. 21–22)',
      'Surat Pernyataan Pelantikan No. 417/C/1986 (14 Januari 1986): Dilantik Mendikbud Prof. Dr. Fuad Hassan pada 11 Januari 1986 (Arsip, hlm. 23)',
      'Keppres RI No. 31/M Tahun 1990 (6 Februari 1990): Diangkat kembali untuk periode 1990–1994 (Arsip, hlm. 24–26)',
    ],
    skChronology:
      '• Tahun 1986: Berdasarkan Keppres RI No. 2/M Tahun 1986 tanggal 6 Januari 1986, Prof. dr. Moeljono Soegiarto Trastotenojo diangkat sebagai Rektor Undip periode 1986–1990 dan dilantik pada 11 Januari 1986 oleh Mendikbud Prof. Dr. Fuad Hassan (Surat Pernyataan Pelantikan No. 417/C/1986). (Arsip, hlm. 21–23.)\n• Tahun 1990: Diangkat kembali untuk periode 1990–1994 melalui Keppres RI No. 31/M Tahun 1990 tanggal 6 Februari 1990, hingga diberhentikan dengan hormat pada 22 Februari 1994. (Arsip, hlm. 24–29.)',
  },
  'prof-muladi': {
    highlights: [
      'Keppres RI No. 63/M Tahun 1994 (22 Februari 1994): Diangkat sebagai Rektor Undip periode 1994–1998 (Arsip, hlm. 27–29)',
    ],
    skChronology:
      '• Tahun 1994: Berdasarkan Keppres RI No. 63/M Tahun 1994 tanggal 22 Februari 1994, Prof. Dr. Muladi, S.H. diangkat sebagai Rektor Universitas Diponegoro untuk periode 1994–1998 menggantikan Prof. dr. Moeljono Soegiarto Trastotenojo. (Arsip, hlm. 27–29.)',
  },
  'prof-eko-budihardjo': {
    highlights: [
      'Keppres RI No. 100/M Tahun 1998 (18 April 1998): Rektor Undip masa jabatan 1998–2002; dilantik 19 Mei 1998 (Arsip, hlm. 30–32)',
      'Keppres RI No. 99/M Tahun 2002 (5 Juni 2002): Diangkat kembali masa jabatan 2002–2006; dilantik 15 Juni 2002 (Arsip, hlm. 34–38)',
      'SK Mendiknas No. 119/MPN.A4/KP/2006 (5 Juni 2006): Pejabat Rektor hingga pelantikan rektor definitif (Arsip, hlm. 39–40)',
    ],
    skChronology:
      '• Tahun 1998: Berdasarkan Keppres RI No. 100/M Tahun 1998 tanggal 18 April 1998, Prof. Ir. Eko Budihardjo, M.Sc. diangkat sebagai Rektor Undip masa jabatan 1998–2002 dan dilantik oleh Mendikbud Prof. Wiranto Arismunandar pada 19 Mei 1998. (Arsip, hlm. 30–32.)\n• Tahun 2002: Menjabat Pejabat Rektor (SK Mendiknas No. 119/MPN.A4/KP/2002) lalu diangkat kembali melalui Keppres RI No. 99/M Tahun 2002 tanggal 5 Juni 2002 untuk masa jabatan 2002–2006 dan dilantik oleh Mendiknas A. Malik Fadjar pada 15 Juni 2002. (Arsip, hlm. 33–38.)\n• Tahun 2006: Ditunjuk sebagai Pejabat Rektor mulai 15 Juni 2006 hingga diberhentikan dengan hormat melalui Keppres RI No. 132/M Tahun 2006. (Arsip, hlm. 39–43.)',
  },
  'prof-susilo-wibowo': {
    highlights: [
      'Keppres RI No. 132/M Tahun 2006 (6 November 2006): Diangkat sebagai Rektor Undip masa jabatan 2006–2010 (Arsip, hlm. 41–43)',
      'Surat Pernyataan Pelantikan No. 189/MPN.A4/KP/2006 (10 November 2006): Dilantik Mendiknas Prof. Dr. Bambang Sudibyo pada 9 November 2006 (Arsip, hlm. 43–45)',
      'SK Mendiknas No. 190/MPN.A4/KP/2010 (9 Desember 2010): Pemberhentian dengan hormat (Arsip, hlm. 46)',
    ],
    skChronology:
      '• Tahun 2006: Berdasarkan Keppres RI No. 132/M Tahun 2006 tanggal 6 November 2006 (Presiden Susilo Bambang Yudhoyono), Prof. Dr. dr. Soesilo Wibowo, M.S.Med., Sp.And. diangkat sebagai Rektor Undip masa jabatan 2006–2010 dan dilantik pada 9 November 2006 oleh Mendiknas Prof. Dr. Bambang Sudibyo, MBA. (Arsip, hlm. 41–45.)\n• Tahun 2010: Diberhentikan dengan hormat melalui SK Mendiknas RI No. 190/MPN.A4/KP/2010 tanggal 9 Desember 2010. (Arsip, hlm. 46.)',
  },
  'prof-sudharto': {
    highlights: [
      'SK Mendiknas No. 190/MPN.A4/KP/2010 (9 Desember 2010): Rektor Undip masa jabatan 2010–2014 (Arsip, hlm. 46)',
      'Surat Pernyataan Pelantikan No. 191/MPN.A4/KP/2010: Dilantik Mendiknas Mohammad Nuh pada 18 Desember 2010 di Hall Rektorat Tembalang (Arsip, hlm. 47–51)',
      'SK Menristekdikti No. 251/MPK.A4/KP/2014 (12 November 2014): Perpanjangan masa jabatan hingga pelantikan rektor 2015–2019 (Arsip, hlm. 52–53)',
    ],
    skChronology:
      '• Tahun 2010: Berdasarkan SK Mendiknas RI No. 190/MPN.A4/KP/2010 tanggal 9 Desember 2010, Prof. Drs. Sudharto Prawata Hadi, MES., Ph.D. diangkat sebagai Rektor Undip masa jabatan 2010–2014 dan dilantik oleh Mendiknas Mohammad Nuh pada 18 Desember 2010 di Hall Rektorat Kampus Undip Tembalang. (Arsip, hlm. 46–51.)\n• Tahun 2014–2015: Masa jabatan diperpanjang melalui SK Menristekdikti RI No. 251/MPK.A4/KP/2014 tanggal 12 November 2014 hingga diberhentikan dengan hormat melalui SK Menristekdikti RI No. 146/M/Kp/IV/2015 tanggal 9 April 2015. (Arsip, hlm. 52–53.)',
  },
  'prof-yos-johan-utama': {
    highlights: [
      'SK Menristekdikti No. 146/M/Kp/IV/2015 (9 April 2015): Rektor Undip periode 2015–2019; dilantik 13 April 2015 (Arsip, hlm. 52–55)',
      'Keputusan MWA Undip No. 02/UN7.1/HK/2019 (11 April 2019): Perpanjangan masa jabatan (Arsip, hlm. 56–57, 59)',
      'Keputusan MWA Undip No. 03/UN7.1/HK/2019 (29 April 2019): Diangkat kembali untuk periode 2019–2024; diambil sumpah di Gedung Prof. Sudarto, S.H. (Arsip, hlm. 58, 60–62)',
    ],
    skChronology:
      '• Tahun 2015: Berdasarkan SK Menristekdikti RI No. 146/M/Kp/IV/2015 tanggal 9 April 2015, Prof. Dr. Yos Johan Utama, S.H., M.Hum. diangkat sebagai Rektor Undip periode 2015–2019 dan dilantik pada 13 April 2015 oleh Menristekdikti Mohamad Nasir di Jakarta. (Arsip, hlm. 52–55.)\n• Tahun 2019: Masa jabatan diperpanjang melalui Keputusan MWA Undip No. 02/UN7.1/HK/2019 tanggal 11 April 2019, lalu diangkat kembali sebagai Rektor Undip periode 2019–2024 melalui Keputusan MWA Undip No. 03/UN7.1/HK/2019 tanggal 29 April 2019 dan diambil sumpahnya oleh Ketua MWA Prof. Muliaman Dharmansyah Hadad di Gedung Prof. Sudarto, S.H., Tembalang. (Arsip, hlm. 56–62.)',
  },
  'prof-suharnomo': {
    highlights: [
      'Rektor Universitas Diponegoro periode 2025–2030 dengan visi "Undip Bermartabat, Undip Bermanfaat"',
      'Fokus pada hilirisasi riset, pengabdian berdampak, dan reputasi World Class University',
    ],
    skChronology:
      'Melanjutkan kepemimpinan Universitas Diponegoro di era PTN-BH untuk periode 2025–2030 guna memperluas dampak riset, inovasi, dan daya saing global.',
  },
}

/**
 * Membangun objek HistoryExhibit khusus buku prasasti untuk masing-masing rektor
 * agar dapat dibuka dan dibaca langsung di ExhibitInformationPanel.
 */
export function buildRectorBookExhibit(founder: Founder): HistoryExhibit {
  const archive = RECTOR_ARCHIVE_MAP[founder.id]

  return {
    id: `book-rector-${founder.id}`,
    title: `Sejarah Kepemimpinan: ${founder.name}`,
    category: 'archive',
    period: founder.years,
    shortLabel: founder.title,
    description: founder.description,
    highlights: archive?.highlights ?? [founder.role],
    imagePath: founder.imagePath,
    fullContent: [
      `${founder.title} (${founder.years})`,
      '',
      founder.role,
      '',
      founder.description,
      ...(archive
        ? ['', 'Arsip Surat Keputusan & Pelantikan (Kantor Kearsipan UNDIP):', archive.skChronology]
        : []),
    ].join('\n'),
    orientation: 'portrait',
    size: 'medium',
  }
}
