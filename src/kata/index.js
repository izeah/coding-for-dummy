import hewan from './hewan.js'
import angkasa from './angkasa.js'
import buah from './buah.js'
import kendaraan from './kendaraan.js'
import benda from './benda.js'
import tubuh from './tubuh.js'
import warna from './warna.js'
import { cap } from './util.js'

/* Kategori game Kenal kata. Tiap kategori 100 kata.
   kalimat(item) = apa yang diucapkan saat gambar muncul; tanya(item) = soal di mode Cari. */
// "buah naga" sudah memuat kata buah; yang lain diberi awalan "buah" (Ini buah apel!)
const buah_ = (n) => (n.startsWith('buah ') ? n : `buah ${n}`)

export const KATEGORI = [
  {
    id: 'hewan', nama: 'Hewan', ikon: '🐈', tone: 'mf-ic--sun', items: hewan,
    kalimat: (it) => `Ini ${it.nama}!`,
    tanya: (it) => `Mana ${it.nama}?`,
    bunyi: (it) => (it.bunyi ? `${cap(it.nama)} bunyinya, ${it.bunyi}!` : null),
  },
  {
    id: 'angkasa', nama: 'Luar angkasa', ikon: '🪐', tone: 'mf-ic--ungu', items: angkasa,
    kalimat: (it) => `Ini ${it.nama}. ${cap(it.info)}!`,
    tanya: (it) => `Mana ${it.nama}?`,
    bunyi: () => null,
  },
  {
    id: 'buah', nama: 'Buah', ikon: '🍎', tone: 'mf-ic--coral', items: buah,
    kalimat: (it) => `Ini ${buah_(it.nama)}! Nyam nyam!`,
    tanya: (it) => `Mana ${buah_(it.nama)}?`,
    bunyi: () => null,
  },
  {
    id: 'kendaraan', nama: 'Kendaraan', ikon: '🚗', tone: 'mf-ic--mint', items: kendaraan,
    kalimat: (it) => `Ini ${it.nama}!`,
    tanya: (it) => `Mana ${it.nama}?`,
    bunyi: (it) => (it.bunyi ? `${cap(it.nama)} bunyinya, ${it.bunyi}!` : null),
  },
  {
    id: 'benda', nama: 'Benda di rumah', ikon: '🧸', tone: 'mf-ic--sun', items: benda,
    kalimat: (it) => `Ini ${it.nama}!`,
    tanya: (it) => `Mana ${it.nama}?`,
    bunyi: () => null,
  },
  {
    id: 'tubuh', nama: 'Anggota tubuh', ikon: null, contoh: 'kepala', tone: 'mf-ic--ungu', items: tubuh,
    kalimat: (it) => `Ini ${it.nama}!`,
    tanya: (it) => `Mana ${it.nama}?`,
    bunyi: () => null,
  },
  {
    id: 'warna', nama: 'Warna', ikon: null, contoh: 'merah', tone: 'mf-ic--coral', items: warna,
    kalimat: (it) => `Ini warna ${it.nama}!`,
    tanya: (it) => `Mana warna ${it.nama}?`,
    bunyi: () => null,
  },
]

export { BENDA, cap, kode, slug, tumpukan } from './util.js'
