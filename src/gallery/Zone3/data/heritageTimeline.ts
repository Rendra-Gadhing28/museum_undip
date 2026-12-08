import zone3Data from './zone3.json'

export interface TimelinePeriodEntry {
  id: string
  year: string
  periodGroup: '1956–1961' | '1962–1979' | '1980–1995'
  title: string
  description: string
  source: string
  category: string
}

/**
 * Verified Historical Timeline entries sourced strictly from zone3.json
 */
export const HERITAGE_TIMELINE_ENTRIES: TimelinePeriodEntry[] = [
  {
    id: 'tl-1956',
    year: '4 Des 1956',
    periodGroup: '1956–1961',
    title: zone3Data.documents[0].title,
    description: zone3Data.documents[0].description,
    source: zone3Data.documents[0].source,
    category: 'Pendirian Yayasan',
  },
  {
    id: 'tl-1957',
    year: '9 Jan 1957',
    periodGroup: '1956–1961',
    title: zone3Data.photos[0].title,
    description: zone3Data.inscription.transcript,
    source: zone3Data.photos[0].source,
    category: 'Kuliah Perdana',
  },
  {
    id: 'tl-1958',
    year: '1958',
    periodGroup: '1956–1961',
    title: zone3Data.photos[6].title,
    description: zone3Data.documents[4].description,
    source: zone3Data.photos[6].source,
    category: 'Pengembangan Awal',
  },
  {
    id: 'tl-1960',
    year: '9 Jan 1960',
    periodGroup: '1956–1961',
    title: zone3Data.photos[1].title,
    description: zone3Data.documents[3].description,
    source: zone3Data.documents[3].source,
    category: 'Penganugerahan Nama Diponegoro',
  },
  {
    id: 'tl-1961',
    year: '1961',
    periodGroup: '1956–1961',
    title: zone3Data.documents[1].title,
    description: zone3Data.documents[1].description,
    source: zone3Data.documents[1].source,
    category: 'Penegerian Universitas',
  },
  {
    id: 'tl-1968',
    year: '1968',
    periodGroup: '1962–1979',
    title: zone3Data.photos[8].title,
    description: zone3Data.artifacts[5].description,
    source: zone3Data.photos[8].source,
    category: 'Riset Kemaritiman',
  },
  {
    id: 'tl-1971',
    year: '1971',
    periodGroup: '1962–1979',
    title: zone3Data.photos[5].title,
    description: zone3Data.audiovisual.tvWall[2].title,
    source: zone3Data.photos[5].source,
    category: 'Pengabdian KKN',
  },
  {
    id: 'tl-1977',
    year: '1977',
    periodGroup: '1962–1979',
    title: zone3Data.documents[8].title,
    description: zone3Data.documents[8].description,
    source: zone3Data.documents[8].source,
    category: 'PIP Bina Kelautan',
  },
  {
    id: 'tl-1986',
    year: '1986',
    periodGroup: '1980–1995',
    title: zone3Data.documents[6].title,
    description: zone3Data.documents[6].description,
    source: zone3Data.documents[6].source,
    category: 'Masterplan Tembalang',
  },
  {
    id: 'tl-1989',
    year: '1989–1992',
    periodGroup: '1980–1995',
    title: zone3Data.photos[19].title,
    description: `${zone3Data.photos[19].title} & ${zone3Data.photos[20].title}.`,
    source: zone3Data.photos[19].source,
    category: 'Kampus Tembalang',
  },
]

export const TIMELINE_PERIOD_GROUPS: Array<{
  id: '1956–1961' | '1962–1979' | '1980–1995'
  label: string
  summary: string
}> = [
  {
    id: '1956–1961',
    label: '1956–1961 • Era Pendirian & Penegerian',
    summary: 'Dari Akta Notaris 1956, Kuliah Perdana Universitas Semarang 1957, hingga penganugerahan nama Diponegoro (1960) dan PP No. 7 Tahun 1961.',
  },
  {
    id: '1962–1979',
    label: '1962–1979 • Konsolidasi & PIP Bina Kelautan',
    summary: 'Pengembangan fakultas eksakta & kedokteran, pemberangkatan KKN perintis (1971), dan penetapan Pola Ilmiah Pokok Bina Kelautan (1977).',
  },
  {
    id: '1980–1995',
    label: '1980–1995 • Transformasi Kampus Tembalang',
    summary: 'Pembebasan lahan 180 Ha Tembalang (1986), pembangunan Gedung Widya Puraya (1989), dan dimulainya perkuliahan di Tembalang (1992).',
  },
]
