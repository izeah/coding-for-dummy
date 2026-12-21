// 95 hewan Tangram (selain 5 hewan pertama di tangramData.js), 19 per level. Skema sama dengan tangramBenda.js:
// { id, nama, lv (jumlah potongan = lv + 2), pieces, mata?, latar, gerak, kaki?, kalimat, suara }.
// Tambahan opsional untuk hiasan saat jadi (koordinat petak): bintik [[x, y, r, warna?, ry?]] (warna: 'gelap' | 'krim' | kunci palet),
// hias [d | [d, warna, tebal]] (garis; tebal 0 = bidang terisi). Semua suara memakai rekaman Kenal kata ("Ini kuda!").
// Bentuk dicek dengan scripts/tangram-cek.mjs (tidak saling menimpa, bersambung lewat sisi, muat di papan).
const P = (c, ...p) => ({ c, p })
const R = (c, x, y, w, h) => P(c, [x, y], [x + w, y], [x + w, y + h], [x, y + h]) // persegi panjang
const kata = (id) => `kata:hewan-${id}`

const L1 = [
  { id: 'kupu-kupu', nama: 'Kupu-kupu', pieces: [
    R('ungu', 3.5, 1, 1, 6),
    P('coral', [0, 1], [3.5, 2.5], [3.5, 5.5], [1, 7]),
    P('sun', [8, 1], [7, 7], [4.5, 5.5], [4.5, 2.5]),
  ], mata: [[3.75, 1.7, 0.18], [4.25, 1.7, 0.18]], pipi: false,
  bintik: [[1.8, 3.3, 0.55, 'krim'], [6.2, 3.3, 0.55, 'krim'], [2, 5.4, 0.35, 'krim'], [6, 5.4, 0.35, 'krim']],
  hias: ['M3.8 1Q3.3 0 2.6 -.3M4.2 1Q4.7 0 5.4 -.3'],
  latar: 'taman', gerak: 'terbang', kaki: [1, 2], kalimat: 'kupu-kupu terbang di taman bunga' },

  { id: 'siput', nama: 'Siput', pieces: [
    P('coral', [1.5, 0.5], [4.5, 0.5], [6, 2], [6, 5], [0, 5], [0, 2]),
    R('sun', 6, 2, 1.5, 3),
    P('mint', [0, 5], [7.5, 5], [8.5, 6], [0, 6]),
  ], mata: [[6.9, 2.9]],
  bintik: [[6.2, 0.7, 0.22, 'gelap'], [7.6, 0.7, 0.22, 'gelap']],
  hias: ['M3 2.8m-.3 0a.3 .3 0 1 1 .6 0a.9 .9 0 1 1 -1.8 0a1.5 1.5 0 1 1 3 0', 'M6.6 2L6.2 .8M7.2 2L7.6 .8'],
  latar: 'taman', gerak: 'merayap', kalimat: 'siput merayap pelan di taman' },

  { id: 'cacing', nama: 'Cacing', pieces: [
    P('blush', [0, 5], [2, 4], [2, 5.5], [0, 6.5]),
    P('coral', [2, 4], [4, 5], [4, 6.5], [2, 5.5]),
    P('blush', [4, 5], [6, 4], [6, 5.5], [4, 6.5]),
  ], mata: [[5.3, 4.9, 0.22]],
  hias: ['M1 4.6V6.1M3 4.6V6.1', 'M5.2 5.6Q5.6 5.8 5.9 5.4'],
  latar: 'sawah', gerak: 'merayap', kalimat: 'cacing merayap di tanah yang gembur' },

  { id: 'ulat', nama: 'Ulat', pieces: [
    R('mint', 0, 4, 3, 2),
    R('sun', 3, 3, 3, 3),
    R('mint', 6, 2, 2.5, 2.5),
  ], mata: [[7.6, 3]],
  bintik: [[1.5, 5, 0.35, 'krim'], [4.5, 4.5, 0.4, 'krim']],
  hias: ['M1 6V6.6M2 6V6.6M4 6V6.6M5 6V6.6', 'M7 2L6.6 1M7.8 2L8.2 1'],
  latar: 'taman', gerak: 'merayap', kalimat: 'ulat merayap di daun' },

  { id: 'kepik', nama: 'Kepik', pieces: [
    P('coral', [3.5, 2], [3.5, 8], [2, 8], [0.5, 6.5], [0.5, 3.5], [1.5, 2]),
    P('coral', [3.5, 2], [5.5, 2], [6.5, 3.5], [6.5, 6.5], [5, 8], [3.5, 8]),
    P('ungu', [2, 2], [5, 2], [4.5, 0.5], [2.5, 0.5]),
  ], mata: [[3, 1.2, 0.2], [4, 1.2, 0.2]], pipi: false,
  bintik: [[2, 4, 0.6], [5, 4, 0.6], [2.2, 6.3, 0.5], [4.8, 6.3, 0.5]],
  hias: ['M3 .5L2.4 -.5M4 .5L4.6 -.5', 'M.5 4.5L-.3 4M.5 6L-.3 6.4M6.5 4.5L7.3 4M6.5 6L7.3 6.4'],
  latar: 'taman', gerak: 'merayap', kalimat: 'kepik merayap di daun' },

  { id: 'rubah', nama: 'Rubah', pieces: [
    P('coral', [0, 3], [8, 3], [4, 8]),
    P('sun', [0.5, 3], [1, 0], [3, 3]),
    P('sun', [5, 3], [7, 0], [7.5, 3]),
  ], mata: [[2.8, 4.4], [5.2, 4.4]],
  bintik: [[4, 7.1, 0.45]],
  hias: [['M2.6 5.6L5.4 5.6L4 7.8Z', 'krim', 0], 'M3.6 7.5Q4 7.9 4.4 7.5'],
  latar: 'hutan', gerak: 'goyang', kalimat: 'rubah mengintip di hutan' },

  { id: 'beruang', nama: 'Beruang', pieces: [
    P('sun', [2, 2], [6, 2], [7.5, 3.5], [7.5, 6], [6, 7.5], [2, 7.5], [0.5, 6], [0.5, 3.5]),
    R('coral', 1.5, 0.5, 2, 1.5),
    R('coral', 4.5, 0.5, 2, 1.5),
  ], mata: [[2.9, 4], [5.1, 4]],
  bintik: [[4, 5.7, 1.3, 'krim', 1.1], [4, 5.2, 0.45]],
  hias: ['M4 5.6V6.2M3.4 6.4Q4 6.9 4.6 6.4'],
  latar: 'hutan', gerak: 'goyang', kalimat: 'beruang mencari madu di hutan' },

  { id: 'panda', nama: 'Panda', pieces: [
    P('sun', [2, 2], [6, 2], [7.5, 3.5], [7.5, 6], [6, 7.5], [2, 7.5], [0.5, 6], [0.5, 3.5]),
    P('ungu', [0.5, 3.5], [2, 2], [0.5, 0.5], [-1, 2]),
    P('ungu', [6, 2], [7.5, 3.5], [9, 2], [7.5, 0.5]),
  ], mata: [[2.8, 4.2], [5.2, 4.2]],
  bintik: [[2.7, 4.3, 0.85, 'gelap', 1.15], [5.3, 4.3, 0.85, 'gelap', 1.15], [2.8, 4.2, 0.42, 'krim'], [5.2, 4.2, 0.42, 'krim'], [4, 5.6, 0.45]],
  hias: ['M3.4 6.3Q4 6.8 4.6 6.3'],
  latar: 'hutan', gerak: 'goyang', kalimat: 'panda makan bambu di hutan' },

  { id: 'koala', nama: 'Koala', pieces: [
    P('ungu', [2, 2], [6, 2], [7.5, 3.5], [7.5, 6], [6, 7.5], [2, 7.5], [0.5, 6], [0.5, 3.5]),
    P('blush', [0.5, 3.5], [0.5, 6], [-1.5, 5.5], [-2, 3.5], [-0.5, 2]),
    P('blush', [7.5, 3.5], [7.5, 6], [9.5, 5.5], [10, 3.5], [8.5, 2]),
  ], mata: [[2.6, 4], [5.4, 4]],
  bintik: [[4, 5.1, 0.8, 'gelap', 1.1], [-0.6, 4.1, 0.75, 'krim'], [8.6, 4.1, 0.75, 'krim']],
  latar: 'hutan', gerak: 'goyang', kalimat: 'koala memeluk pohon' },

  { id: 'tikus', nama: 'Tikus', pieces: [
    P('ungu', [1.5, 6], [1.5, 4], [3.5, 2.5], [6, 3.5], [8, 6]),
    P('blush', [3.5, 2.5], [6, 3.5], [7, 1], [4.5, 0]),
    P('blush', [1.5, 5], [1.5, 6], [-2, 7], [-2, 6]),
  ], mata: [[6.2, 4.4, 0.25]],
  bintik: [[8, 5.9, 0.3, 'coral'], [5.3, 1.7, 0.7, 'krim']],
  hias: ['M7.4 5.5L9 5.1M7.4 5.8L9 6.1', 'M3 6V6.7M6 6V6.7'],
  latar: 'rumah', gerak: 'lari', kalimat: 'tikus berlari di dalam rumah' },

  { id: 'ubur-ubur', nama: 'Ubur-ubur', pieces: [
    P('ungu', [1, 4], [1.5, 2], [3, 0.5], [5, 0.5], [6.5, 2], [7, 4]),
    P('blush', [2, 4], [3, 4], [2.5, 8], [1.5, 8]),
    P('blush', [5, 4], [6, 4], [6.5, 8], [5.5, 8]),
  ], mata: [[3, 2.6], [5, 2.6]],
  hias: [['M4 4Q4.6 5 4 6T4 8', 'ungu', 0.3], ['M3.6 4Q3.2 5 3.6 6.2', 'blush', 0.25], ['M4.4 4Q4.8 5 4.4 6.2', 'blush', 0.25]],
  latar: 'bawahLaut', gerak: 'renang', kaki: [1, 2], kalimat: 'ubur-ubur melayang di laut' },

  { id: 'paus', nama: 'Paus', pieces: [
    P('ungu', [2, 2.5], [7.5, 2.5], [9.5, 4], [9.5, 6], [8, 7], [2, 7]),
    P('mint', [2, 3.5], [2, 6.5], [0, 5], [0, 4]),
    P('ungu', [0, 4], [0, 5], [-2.5, 6.5], [-2.5, 2.5]),
  ], mata: [[7.8, 4.3, 0.3]],
  hias: [['M2.2 6.3Q6 7.2 8.6 6.4L8 7H2.2Z', 'krim', 0], 'M9.4 5.3Q8 5.9 6.6 5.3', ['M7 2.3V.8M7 1.2Q6 0 5.3 .5M7 1.2Q8 0 8.7 .5', '#5FB3EC', 0.3]],
  latar: 'laut', gerak: 'renang', kaki: [2], kalimat: 'paus menyemburkan air di laut' },

  { id: 'hiu', nama: 'Hiu', pieces: [
    P('ungu', [1.5, 3.5], [8, 3.5], [10.5, 5], [8, 6.5], [1.5, 6.5]),
    P('mint', [4, 3.5], [7, 3.5], [4.5, 1]),
    P('mint', [1.5, 3.5], [1.5, 6.5], [-1, 2]),
  ], mata: [[8.3, 4.5, 0.25]], pipi: false,
  hias: [['M2 5.6Q6 6.8 9.6 5.6L8 6.5H1.6Z', 'krim', 0], 'M6.8 4.3V5.5M6.2 4.4V5.4', 'M8.6 5.9Q9.4 6 9.9 5.5'],
  latar: 'bawahLaut', gerak: 'renang', kaki: [2], kalimat: 'hiu berenang di dalam laut' },

  { id: 'lalat', nama: 'Lalat', pieces: [
    P('ungu', [3.5, 1], [4.5, 1], [5, 2], [5, 6], [4.5, 7], [3.5, 7], [3, 6], [3, 2]),
    P('mint', [3, 2.5], [3, 4.5], [0, 7], [0.5, 4]),
    P('mint', [5, 2.5], [7.5, 4], [8, 7], [5, 4.5]),
  ], mata: [[3.5, 1.8, 0.2], [4.5, 1.8, 0.2]], pipi: false,
  bintik: [[3.5, 1.8, 0.55, 'coral'], [4.5, 1.8, 0.55, 'coral']],
  hias: [['M3 4.8H5M3 5.8H5', 'gelap', 0.3], 'M3 5L1.8 6.5M5 5L6.2 6.5M3.3 6.5L2.6 8M4.7 6.5L5.4 8'],
  latar: 'dapur', gerak: 'terbang', kaki: [1, 2], kalimat: 'lalat terbang di dapur' },

  { id: 'semut', nama: 'Semut', pieces: [
    P('coral', [1.5, 1.5], [4.5, 2], [4.5, 4.5], [1.5, 5], [0.5, 3.5]),
    R('sun', 4.5, 2.5, 1.5, 1.5),
    R('coral', 6, 2, 2, 2.5),
  ], mata: [[7.3, 2.9, 0.25]],
  hias: ['M4.9 4L4 6M5.3 4V6.2M5.7 4L6.6 6', 'M7.5 2Q8 .8 9 .8M6.8 2Q6.8 .8 7.4 .3'],
  latar: 'taman', gerak: 'jalan', kalimat: 'semut berbaris mencari makan' },

  { id: 'lebah', nama: 'Lebah', pieces: [
    P('sun', [1, 3], [5.5, 3], [5.5, 6], [1, 6], [0, 4.5]),
    R('ungu', 5.5, 3.5, 2, 2),
    P('mint', [2.5, 3], [4.5, 3], [5, 1], [3, 0.5]),
  ], mata: [[6.8, 4.2, 0.25]],
  hias: [['M2.5 3.1V5.9M4 3.1V5.9', 'gelap', 0.5], 'M7 3.5L7.6 2.5M6.3 3.5L6.4 2.4', 'M2.5 6V6.7M4 6V6.7'],
  latar: 'taman', gerak: 'terbang', kaki: [2], kalimat: 'lebah terbang mencari bunga' },

  { id: 'anak-ayam', nama: 'Anak ayam', pieces: [
    P('sun', [2, 1], [6, 1], [7.5, 2.5], [7.5, 6], [6, 7.5], [2, 7.5], [0.5, 6], [0.5, 2.5]),
    P('coral', [7.5, 3], [9, 3.5], [7.5, 4.5]),
    P('blush', [3.5, 1], [5, 1], [4, -0.5]),
  ], mata: [[5.9, 3]],
  hias: ['M2 4.2Q3.5 6.6 5 4.6', ['M3.5 7.5V8.6M5 7.5V8.6M3 8.6H4M4.5 8.6H5.5', 'coral', 0.25]],
  latar: 'padang', gerak: 'lompat', kalimat: 'anak ayam mencari induknya' },

  { id: 'katak', nama: 'Katak', pieces: [
    P('mint', [0.5, 3], [9.5, 3], [10, 5], [9, 7], [1, 7], [0, 5]),
    P('sun', [1, 3], [1, 2], [2, 1], [3.5, 1], [4.5, 2], [4.5, 3]),
    P('sun', [5.5, 3], [5.5, 2], [6.5, 1], [8, 1], [9, 2], [9, 3]),
  ], mata: [[2.75, 2.2, 0.45], [7.25, 2.2, 0.45]],
  bintik: [[2.75, 2.1, 1, 'krim'], [7.25, 2.1, 1, 'krim']],
  hias: ['M2.5 4.8Q5 6.8 7.5 4.8', 'M4.6 3.9V4.1M5.4 3.9V4.1'],
  latar: 'kolam', gerak: 'lompat', kalimat: 'katak melompat di kolam' },

  { id: 'monyet', nama: 'Monyet', pieces: [
    P('coral', [2, 2], [6, 2], [7.5, 3.5], [7.5, 6], [6, 7.5], [2, 7.5], [0.5, 6], [0.5, 3.5]),
    P('blush', [0.5, 3.5], [0.5, 6], [-1, 5.5], [-1.5, 4.5], [-1, 3.5]),
    P('blush', [7.5, 3.5], [9, 3.5], [9.5, 4.5], [9, 5.5], [7.5, 6]),
  ], mata: [[3, 4.1], [5, 4.1]], pipi: false,
  bintik: [[3, 4.1, 1.1, 'krim'], [5, 4.1, 1.1, 'krim'], [4, 5.9, 1.9, 'krim', 1.2], [3.7, 5.4, 0.12], [4.3, 5.4, 0.12]],
  hias: ['M3.2 6.2Q4 6.9 4.8 6.2'],
  latar: 'hutan', gerak: 'goyang', kalimat: 'monyet tersenyum di atas pohon' },
]

const L2 = [
  { id: 'burung', nama: 'Burung', pieces: [
    P('sun', [1, 3], [6, 3], [6, 5], [4.5, 6.5], [1, 6.5]),
    R('coral', 4.5, 1, 2.5, 2),
    P('sun', [7, 1.5], [8.5, 2], [7, 2.5]),
    P('ungu', [1, 3], [1, 5], [-1.5, 2.5]),
  ], mata: [[6, 1.8, 0.25]],
  hias: ['M2 4Q3.5 5.8 5 4', ['M3 6.5V7.7M4.5 6.5V7.7', 'coral', 0.25]],
  latar: 'taman', gerak: 'berbunyi', kalimat: 'burung berkicau di taman' },

  { id: 'merpati', nama: 'Merpati', pieces: [
    P('ungu', [1.5, 3], [6, 3], [7, 4.5], [5.5, 6], [2.5, 6]),
    P('blush', [5, 3], [5, 1.5], [6, 0.5], [7, 1.5], [7, 3]),
    P('sun', [7, 1.5], [8, 2], [7, 2.5]),
    P('mint', [1.5, 3], [2.5, 6], [0.5, 7], [-0.5, 4]),
  ], mata: [[6.1, 1.9, 0.22]],
  hias: ['M3 4Q4.5 5.6 6 4', ['M4 6V7.2M5 6V7.2', 'coral', 0.25]],
  latar: 'kota', gerak: 'jalan', kalimat: 'merpati berjalan di taman kota' },

  { id: 'burung-gagak', nama: 'Burung gagak', pieces: [
    P('ungu', [0, 4.5], [2, 4], [7, 4], [7, 6], [2, 6]),
    R('blush', 7, 4, 1.5, 2),
    P('sun', [8.5, 4.5], [10.5, 5], [8.5, 5.5]),
    P('mint', [3, 4], [6, 4], [4, 0.5], [1, 0.5]),
  ], mata: [[7.8, 4.7, 0.22]],
  hias: ['M2 1.5L3.5 3.5M3 1L4.5 3'],
  latar: 'sawah', gerak: 'terbang', kaki: [3], kalimat: 'burung gagak terbang di atas sawah' },

  { id: 'ayam', nama: 'Ayam', pieces: [
    P('sun', [2, 4], [8, 4], [8, 6], [6.5, 7.5], [3, 7.5]),
    R('blush', 6, 1.5, 2, 2.5),
    P('coral', [6, 1.5], [8, 1.5], [7, 0]),
    P('ungu', [2, 4], [3, 7.5], [0, 2]),
  ], mata: [[7.2, 2.5]],
  hias: [['M8 2.5L9 3L8 3.5Z', 'sun', 0], ['M8 3.5Q8.6 4.3 8 4.6Z', 'coral', 0], 'M3.5 5Q5 7 6.5 5', ['M4 7.5V9M5.5 7.5V9', 'coral', 0.25]],
  latar: 'sawah', gerak: 'jalan', kalimat: 'ayam mencari makan di pinggir sawah' },

  { id: 'ikan-hias', nama: 'Ikan hias', pieces: [
    P('coral', [3, 3], [6, 3], [7.5, 4.5], [6, 6], [3, 6]),
    P('ungu', [3, 3.5], [3, 5.5], [0, 8], [0, 1]),
    P('blush', [3.5, 3], [6, 3], [4, 1]),
    P('blush', [3.5, 6], [6, 6], [4, 8]),
  ], mata: [[6.1, 4.2, 0.25]],
  hias: ['M2.5 4.5L.5 2.5M2.5 4.5H.5M2.5 4.5L.5 6.5', 'M7.2 4.8Q6.9 5 6.6 4.9'],
  latar: 'kolam', gerak: 'renang', kaki: [1], kalimat: 'ikan hias berenang di kolam' },

  { id: 'ikan-buntal', nama: 'Ikan buntal', pieces: [
    P('sun', [2.5, 1], [6, 1], [8, 3], [8, 6], [6, 8], [2.5, 8], [1, 6], [1, 3]),
    P('mint', [1, 3.5], [1, 5.5], [-1, 7], [-1, 2]),
    P('mint', [3.5, 1], [5, 1], [4.5, -0.5]),
    P('mint', [3.5, 8], [5, 8], [4.5, 9.5]),
  ], mata: [[6, 3.5, 0.35]],
  bintik: [[8, 4.6, 0.3, 'coral'], [3, 3, 0.25], [4.2, 5.8, 0.25], [2.6, 5, 0.2], [5.6, 6.6, 0.2]],
  hias: ['M2.2 1.6L1.4 .6M6.6 1.6L7.4 .8M8 3.6H9M8 5.4H9M7 7L7.8 7.8M2.2 7.4L1.4 8.2M1 3L.2 2.6M1 6L.2 6.4'],
  latar: 'bawahLaut', gerak: 'mengembung', kaki: [1], kalimat: 'ikan buntal menggembung di laut' },

  { id: 'lumba-lumba', nama: 'Lumba-lumba', pieces: [
    P('ungu', [2, 5], [8, 3], [9, 4.5], [3, 7]),
    P('blush', [8, 3], [10.5, 3], [9, 4.5]),
    P('mint', [5, 4], [6.5, 3.5], [5, 2]),
    P('mint', [2, 5], [3, 7], [-0.5, 6.5]),
  ], mata: [[7.7, 3.9, 0.22]],
  hias: [['M3.4 6.4L8.6 4.4L8.9 4.6L3.3 6.8Z', 'krim', 0], 'M9.3 3.6Q9.8 3.7 10.2 3.3'],
  latar: 'laut', gerak: 'lompat', kaki: [3], kalimat: 'lumba-lumba melompat di laut' },

  { id: 'paus-biru', nama: 'Paus biru', pieces: [
    R('ungu', 2, 3, 6, 3),
    P('mint', [8, 3], [10, 3.5], [11, 5], [8, 6]),
    P('blush', [2, 3.5], [2, 5.5], [-0.5, 6.5], [-0.5, 2.5]),
    P('mint', [5, 6], [7, 6], [5, 7.5]),
  ], mata: [[9.1, 4.2, 0.25]],
  hias: ['M8.2 5.2H10.6M8.2 5.6H10.4', ['M9 3.2V1.6M9 2Q8.2 1 7.6 1.3M9 2Q9.8 1 10.4 1.3', '#5FB3EC', 0.3]],
  latar: 'laut', gerak: 'renang', kaki: [2], kalimat: 'paus biru berenang di laut lepas' },

  { id: 'cumi-cumi', nama: 'Cumi-cumi', pieces: [
    P('blush', [1.5, 2], [5.5, 2], [3.5, 0]),
    R('coral', 2, 2, 3, 4),
    R('blush', 2.5, 6, 2, 1.5),
    P('coral', [2.5, 7.5], [4.5, 7.5], [5.5, 10], [1.5, 10]),
  ], mata: [[3, 6.6, 0.25], [4, 6.6, 0.25]], pipi: false,
  hias: ['M2.6 10L2.2 11.2M3.3 10V11.4M4 10L4.2 11.4M4.8 10L5.4 11.2'],
  latar: 'bawahLaut', gerak: 'renang', kaki: [3], kalimat: 'cumi-cumi berenang di laut' },

  { id: 'kura-kura', nama: 'Kura-kura', pieces: [
    P('mint', [1, 5], [1, 3.5], [2.5, 2], [6.5, 2], [8, 3.5], [8, 5]),
    R('sun', 8, 3.5, 2, 1.5),
    R('sun', 2, 5, 1.5, 1.5),
    R('sun', 5.5, 5, 1.5, 1.5),
  ], mata: [[9.2, 4, 0.22]],
  hias: ['M3 4.5L3.6 3.3H5.4L6 4.5M3.6 3.3L3 2.2M5.4 3.3L6 2.2M3 4.5H1.2M6 4.5H7.8', 'M1 4.3L.2 4.6'],
  latar: 'pantai', gerak: 'merayap', kaki: [2, 3], kalimat: 'kura-kura berjalan pelan di pantai' },

  { id: 'kumbang', nama: 'Kumbang', pieces: [
    P('ungu', [1, 4], [3, 4], [3, 9], [2, 9], [1, 8]),
    P('ungu', [3, 4], [5, 4], [5, 8], [4, 9], [3, 9]),
    P('mint', [1.5, 2.5], [4.5, 2.5], [5, 4], [1, 4]),
    R('blush', 2, 1, 2, 1.5),
  ], mata: [[2.5, 1.6, 0.2], [3.5, 1.6, 0.2]], pipi: false,
  hias: [['M2.6 1L3 -.8L3.4 1Z', 'gelap', 0], 'M1 5L0 4.4M1 6.5L0 6.7M1 8L0 8.8M5 5L6 4.4M5 6.5L6 6.7M5 8L6 8.8', ['M2 5V7.5', 'krim', 0.25]],
  latar: 'hutan', gerak: 'merayap', kalimat: 'kumbang merayap di batang pohon' },

  { id: 'kecoak', nama: 'Kecoak', pieces: [
    P('coral', [1.5, 2], [4.5, 2], [5, 3.5], [1, 3.5]),
    P('blush', [1, 3.5], [3, 3.5], [3, 10], [2, 10], [1, 8.5]),
    P('blush', [3, 3.5], [5, 3.5], [5, 8.5], [4, 10], [3, 10]),
    R('ungu', 2, 1, 2, 1),
  ], mata: [[2.5, 1.5, 0.18], [3.5, 1.5, 0.18]], pipi: false,
  hias: ['M2.5 1Q1 -.6 -.5 -1.2M3.5 1Q5 -.6 6.5 -1.2', 'M1 4.5L-.2 4M1 6.5L-.2 7M1 8.5L-.2 9.5M5 4.5L6.2 4M5 6.5L6.2 7M5 8.5L6.2 9.5'],
  latar: 'dapur', gerak: 'lari', kalimat: 'kecoak berlari di dapur' },

  { id: 'jangkrik', nama: 'Jangkrik', pieces: [
    P('mint', [0, 4.5], [4, 3], [4, 5], [1, 5.5]),
    R('sun', 4, 3, 3, 2),
    R('mint', 7, 2.5, 2, 2.5),
    P('coral', [4, 3], [6, 3], [4, 0.5], [2, 0.5]),
  ], mata: [[8, 3.3, 0.25]],
  hias: [['M2 .5L.6 5.6', 'coral', 0.35], 'M8.5 2.5Q10 0 12 0M8 2.5Q8.6 .4 10 -.4', 'M5 5L4.6 6M6 5L6.6 6'],
  latar: 'malam', gerak: 'berbunyi', kalimat: 'jangkrik berbunyi krik krik di malam hari' },

  { id: 'udang', nama: 'Udang', pieces: [
    P('coral', [6, 2], [8.5, 2], [10, 3], [8.5, 4], [6, 4]),
    P('blush', [3.5, 2.5], [6, 2], [6, 4], [4, 4.5]),
    P('coral', [2, 3.5], [3.5, 2.5], [4, 4.5], [2.5, 5.5]),
    P('blush', [2, 3.5], [2.5, 5.5], [1, 7], [0, 5]),
  ], mata: [[8, 2.7, 0.25]],
  hias: ['M9 2.2Q11 0 12.5 .4M8.6 2.2Q10 -.4 11.6 -.6', 'M6.5 4L6.2 5.2M7.3 4L7.2 5.3M5 4.3L4.8 5.3'],
  latar: 'bawahLaut', gerak: 'renang', kaki: [3], kalimat: 'udang berenang di laut' },

  { id: 'nyamuk', nama: 'Nyamuk', pieces: [
    R('ungu', 5, 2, 2, 2),
    R('blush', 7, 2.5, 1.5, 1.5),
    P('coral', [5, 2.5], [5, 4], [0, 6], [0, 4.5]),
    P('mint', [5, 2], [7, 2], [2, 0.5]),
  ], mata: [[7.9, 3, 0.22]], pipi: false,
  hias: ['M5.5 4L4.5 7.5M6.2 4L6.5 8M6.8 4L8.3 7', ['M8.5 3.6L10.5 5', 'gelap', 0.18], ['M1.5 4.8L2 5.8M3 4.2L3.5 5.2', 'krim', 0.25]],
  latar: 'malam', gerak: 'terbang', kaki: [3], kalimat: 'nyamuk terbang berdenging di malam hari' },

  { id: 'ular', nama: 'Ular', pieces: [
    P('mint', [0, 2.5], [2.5, 4], [2.5, 6]),
    P('sun', [2.5, 4], [5, 6.5], [5, 8.5], [2.5, 6]),
    P('mint', [5, 6.5], [8, 3.5], [8, 5.5], [5, 8.5]),
    P('sun', [8, 3.5], [10, 3.5], [10.5, 4.5], [10, 5.5], [8, 5.5]),
  ], mata: [[9.3, 4.1, 0.25]],
  bintik: [[3.7, 6.1, 0.3, 'coral'], [6.5, 6.5, 0.3, 'coral'], [1.6, 4.3, 0.25, 'coral']],
  hias: [['M10.5 4.5H11.4L11.8 4.1M11.4 4.5L11.8 4.9', 'coral', 0.18]],
  latar: 'hutan', gerak: 'melata', kalimat: 'ular melata di rumput' },

  { id: 'anjing', nama: 'Anjing', pieces: [
    P('sun', [3, 1], [6, 1], [7, 2], [7, 5.5], [6, 6.5], [3, 6.5], [2, 5.5], [2, 2]),
    P('coral', [2, 2], [2, 5], [0.5, 6.5], [0.5, 2.5]),
    P('coral', [7, 2], [8.5, 2.5], [8.5, 6.5], [7, 5]),
    P('blush', [4, 6.5], [5, 6.5], [5, 7.5], [4.5, 8], [4, 7.5]),
  ], mata: [[3.6, 3.4], [5.4, 3.4]],
  bintik: [[4.5, 5.3, 1.3, 'krim', 0.95], [4.5, 4.7, 0.45]],
  hias: ['M4.5 5.1V5.7M3.7 5.9Q4.5 6.5 5.3 5.9', 'M4.5 6.6V7.4'],
  latar: 'taman', gerak: 'goyang', kalimat: 'anjing bermain di taman' },

  { id: 'hamster', nama: 'Hamster', pieces: [
    P('sun', [2, 2], [6, 2], [8, 4], [8, 7], [6.5, 8.5], [1.5, 8.5], [0, 7], [0, 4]),
    P('blush', [0.5, 3.5], [1.5, 2.5], [0.5, 1.5], [-0.5, 2.5]),
    P('blush', [6.5, 2.5], [7.5, 3.5], [8.5, 2.5], [7.5, 1.5]),
    P('blush', [2, 8.5], [6, 8.5], [5.5, 9.5], [2.5, 9.5]),
  ], mata: [[2.8, 4.2], [5.2, 4.2]], pipi: [[1.6, 5.4, 0.8], [6.4, 5.4, 0.8]],
  bintik: [[4, 6.6, 2, 'krim', 1.6], [4, 5, 0.3, 'coral']],
  hias: ['M3.3 5.5L1.5 5.2M3.3 5.8L1.5 6.1M4.7 5.5L6.5 5.2M4.7 5.8L6.5 6.1', 'M3.6 5.6Q4 5.9 4.4 5.6'],
  latar: 'rumah', gerak: 'goyang', kalimat: 'hamster menyimpan makanan di pipinya' },

  { id: 'anjing-laut', nama: 'Anjing laut', pieces: [
    P('ungu', [1, 6.5], [2, 4.5], [6, 4.5], [7, 6.5]),
    P('blush', [4.5, 4.5], [5, 2], [7, 1.5], [8.5, 2.5], [7.5, 4.5]),
    P('mint', [3.5, 6.5], [5.5, 6.5], [4, 7.5]),
    P('mint', [1, 6.5], [2, 4.5], [-0.5, 4]),
  ], mata: [[6.9, 2.6, 0.28]],
  bintik: [[8.4, 2.7, 0.25]],
  hias: ['M7.8 3.2L9.3 3M7.8 3.5L9.3 3.7'],
  latar: 'kutub', gerak: 'goyang', kalimat: 'anjing laut bermain di atas es' },
]

const L3 = [
  { id: 'singa', nama: 'Singa', pieces: [
    R('sun', 3, 3, 4, 4),
    P('coral', [1.5, 1.5], [5, 0.5], [8.5, 1.5], [7, 3], [3, 3]),
    P('coral', [3, 7], [7, 7], [8.5, 8.5], [5, 9.5], [1.5, 8.5]),
    P('blush', [1.5, 1.5], [3, 3], [3, 7], [1.5, 8.5], [0.5, 5]),
    P('blush', [7, 3], [8.5, 1.5], [9.5, 5], [8.5, 8.5], [7, 7]),
  ], mata: [[4.2, 4.5], [5.8, 4.5]],
  bintik: [[5, 6, 1.3, 'krim', 0.9]],
  hias: [['M4.5 5.3H5.5L5 5.9Z', 'gelap', 0], 'M5 5.9V6.3M4.4 6.5Q5 6.9 5.6 6.5'],
  latar: 'padang', gerak: 'berbunyi', kalimat: 'singa mengaum di padang rumput' },

  { id: 'penguin', nama: 'Penguin', pieces: [
    P('ungu', [2, 1], [5, 1], [6, 2.5], [6, 8], [5, 9], [2, 9], [1, 8], [1, 2.5]),
    P('mint', [1, 3], [1, 6], [-0.5, 7], [-0.5, 4]),
    P('mint', [6, 3], [7.5, 4], [7.5, 7], [6, 6]),
    R('sun', 1.5, 9, 1.5, 1),
    R('sun', 4, 9, 1.5, 1),
  ], mata: [[2.8, 2.7, 0.25], [4.2, 2.7, 0.25]],
  bintik: [[3.5, 6, 1.9, 'krim', 2.6], [3.5, 2.8, 1.5, 'krim', 1.1]],
  hias: [['M3 3.4H4L3.5 4.2Z', 'sun', 0]],
  latar: 'kutub', gerak: 'goyang', kaki: [1, 2], kalimat: 'penguin berjalan di atas es' },

  { id: 'burung-hantu', nama: 'Burung hantu', pieces: [
    P('sun', [1, 2], [7, 2], [7, 4.5], [6, 5.5], [2, 5.5], [1, 4.5]),
    P('coral', [1, 2], [3, 2], [1, 0]),
    P('coral', [5, 2], [7, 2], [7, 0]),
    P('coral', [2, 5.5], [6, 5.5], [7, 7.5], [6, 9], [2, 9], [1, 7.5]),
    R('mint', 0, 9, 8, 1),
  ], mata: [[2.9, 3.6, 0.45], [5.1, 3.6, 0.45]], pipi: false,
  bintik: [[2.9, 3.6, 1.05, 'krim'], [5.1, 3.6, 1.05, 'krim']],
  hias: [['M3.6 4.3H4.4L4 5.1Z', 'coral', 0], 'M3 6.8Q3.5 7.4 4 6.8M4 6.8Q4.5 7.4 5 6.8M3.5 7.8Q4 8.4 4.5 7.8', ['M3 9V8.6M3.4 9V8.5M4.6 9V8.5M5 9V8.6', 'sun', 0.25]],
  latar: 'malam', gerak: 'goyang', kalimat: 'burung hantu bertengger di malam hari' },

  { id: 'kelelawar', nama: 'Kelelawar', pieces: [
    R('ungu', 4, 2, 2, 4.5),
    P('mint', [4, 2], [4, 5], [2, 6.5], [2, 1]),
    P('blush', [2, 1], [2, 6.5], [0.5, 5], [-0.5, 2]),
    P('mint', [6, 2], [8, 1], [8, 6.5], [6, 5]),
    P('blush', [8, 1], [10.5, 2], [9.5, 5], [8, 6.5]),
  ], mata: [[4.5, 3, 0.22], [5.5, 3, 0.22]],
  hias: [['M4.1 2L4.4 .8L5 2ZM5 2L5.6 .8L5.9 2Z', 'ungu', 0], ['M4.7 4L4.8 4.4L4.9 4M5.1 4L5.2 4.4L5.3 4', 'krim', 0.12], 'M2 1L3 4M8 1L7 4'],
  latar: 'malam', gerak: 'terbang', kaki: [2, 4], kalimat: 'kelelawar terbang di malam hari' },

  { id: 'elang', nama: 'Elang', pieces: [
    R('coral', 4, 3, 2, 4),
    P('sun', [4, 3], [4, 1.5], [5, 0.5], [6, 1.5], [6, 3]),
    P('ungu', [4, 3], [4, 5], [0, 5], [-1, 2.5]),
    P('ungu', [6, 3], [11, 2.5], [10, 5], [6, 5]),
    P('mint', [4, 7], [6, 7], [7, 9], [3, 9]),
  ], mata: [[4.6, 1.7, 0.2], [5.4, 1.7, 0.2]], pipi: false,
  hias: [['M4.7 2.3H5.3L5 3.1Z', 'sun', 0], 'M0 5L-.2 5.8M1 5L.9 5.8M2 5L2 5.8M8 5L8 5.8M9 5L9.1 5.8M10 5L10.2 5.8', ['M4.5 7V7.6M5.5 7V7.6', 'sun', 0.25]],
  latar: 'langit', gerak: 'terbang', kaki: [2, 3], kalimat: 'elang terbang tinggi di langit' },

  { id: 'angsa', nama: 'Angsa', pieces: [
    P('ungu', [1, 5.5], [7, 5.5], [8, 6.5], [7, 8], [2, 8]),
    P('blush', [1, 5.5], [2, 8], [-0.5, 4]),
    P('mint', [6, 5.5], [7, 5.5], [6, 2], [5, 2]),
    R('sun', 5, 0.5, 2, 1.5),
    P('coral', [7, 1], [8.5, 1.5], [7, 2]),
  ], mata: [[6.2, 1.1, 0.22]],
  hias: ['M2.5 6.6Q4.5 5.2 6.5 6.6'],
  latar: 'kolam', gerak: 'renang', kalimat: 'angsa berenang di danau' },

  { id: 'soang', nama: 'Soang', pieces: [
    P('sun', [1, 5], [7.5, 5], [8, 6.5], [6, 8], [2.5, 8]),
    P('ungu', [1, 5], [2.5, 8], [-0.5, 6]),
    R('mint', 6.5, 2, 1, 3),
    R('blush', 6.5, 0.5, 2, 1.5),
    P('coral', [8.5, 1], [10, 1.5], [8.5, 2]),
  ], mata: [[7.7, 1.1, 0.22]],
  bintik: [[8.6, 0.9, 0.3, 'coral']],
  hias: ['M2.5 6Q4.5 7.4 6.5 6', ['M4 8V9.5M5.5 8V9.5M3.5 9.5H4.5M5 9.5H6', 'coral', 0.25]],
  latar: 'sawah', gerak: 'jalan', kalimat: 'soang berjalan di pematang sawah' },

  { id: 'gurita', nama: 'Gurita', pieces: [
    P('ungu', [1, 5], [1.5, 2], [3, 0.5], [6, 0.5], [7.5, 2], [8, 5]),
    P('blush', [1, 5], [2.5, 5], [1.5, 8.5], [0, 8.5]),
    R('coral', 3, 5, 1.5, 3.5),
    R('blush', 4.5, 5, 1.5, 3.5),
    P('coral', [6.5, 5], [8, 5], [9, 8.5], [7.5, 8.5]),
  ], mata: [[3.3, 3, 0.35], [5.7, 3, 0.35]],
  bintik: [[3.75, 6.2, 0.22, 'krim'], [3.75, 7.4, 0.22, 'krim'], [5.25, 6.2, 0.22, 'krim'], [5.25, 7.4, 0.22, 'krim']],
  hias: [['M.7 8.5Q0 9.6 .9 9.8M3.7 8.5Q3.4 9.6 4.2 9.6M5.3 8.5Q5.6 9.6 4.9 9.8M8.3 8.5Q9 9.6 8.1 9.8', 'ungu', 0.3], 'M3.9 4Q4.5 4.5 5.1 4'],
  latar: 'bawahLaut', gerak: 'renang', kaki: [1, 2, 3, 4], kalimat: 'gurita berenang dengan delapan kaki' },

  { id: 'kepiting', nama: 'Kepiting', pieces: [
    P('coral', [2, 4], [8, 4], [9, 5.5], [8, 7], [2, 7], [1, 5.5]),
    P('sun', [2, 4], [3.5, 4], [2.5, 1.5], [0.5, 0.5]),
    P('sun', [8, 4], [9.5, 0.5], [7.5, 1.5], [6.5, 4]),
    P('blush', [1, 5.5], [2, 7], [0.5, 8.5], [-0.5, 7]),
    P('blush', [9, 5.5], [10.5, 7], [9.5, 8.5], [8, 7]),
  ], mata: [[4, 4.9, 0.3], [6, 4.9, 0.3]],
  hias: ['M1.6 1L2.3 2.2M8.4 1L7.7 2.2', 'M4.3 6Q5 6.5 5.7 6', 'M2 7.5L1.4 8.6M8 7.5L8.6 8.6'],
  latar: 'pantai', gerak: 'jalan', kaki: [1, 2], kalimat: 'kepiting berjalan menyamping di pantai' },

  { id: 'kalajengking', nama: 'Kalajengking', pieces: [
    R('coral', 3, 5, 4, 1.5),
    R('sun', 1.5, 3.5, 1.5, 3),
    P('coral', [1.5, 3.5], [3, 3.5], [4, 1.5], [2.5, 1.5]),
    P('ungu', [2.5, 1.5], [4, 1.5], [4.5, 0]),
    P('sun', [7, 5], [7, 6.5], [9.5, 6], [9.5, 4]),
  ], mata: [[6.3, 5.5, 0.2]], pipi: false,
  hias: ['M4 6.5L3.4 7.6M5 6.5V7.7M6 6.5L6.6 7.6', 'M9.5 5L8.5 5'],
  latar: 'gurun', gerak: 'merayap', kaki: [3], kalimat: 'kalajengking merayap di gurun' },

  { id: 'kadal', nama: 'Kadal', pieces: [
    R('mint', 3, 4, 4, 1.5),
    P('sun', [3, 4], [3, 5.5], [-2, 5.5]),
    P('sun', [7, 4], [8.5, 4], [9.5, 5], [8.5, 5.5], [7, 5.5]),
    P('coral', [3.5, 5.5], [4.5, 5.5], [4, 7], [3, 7]),
    P('coral', [5.5, 5.5], [6.5, 5.5], [7, 7], [6, 7]),
  ], mata: [[8.3, 4.6, 0.22]],
  bintik: [[4, 4.7, 0.25, 'krim'], [5.2, 4.8, 0.25, 'krim'], [6.3, 4.6, 0.25, 'krim'], [1.5, 5, 0.2, 'krim']],
  hias: ['M4 7L3.6 7.5M4 7L4.4 7.5M7 7L6.6 7.5M7 7L7.4 7.5'],
  latar: 'gurun', gerak: 'merayap', kaki: [3, 4], kalimat: 'kadal berjemur di atas batu' },

  { id: 'tupai', nama: 'Tupai', pieces: [
    P('coral', [3, 4], [6, 4], [6.5, 8], [2.5, 8]),
    P('sun', [5, 4], [5, 2], [7, 2], [8, 3], [7, 4]),
    P('blush', [5, 2], [6, 2], [5, 0.5]),
    P('ungu', [3, 4], [2.5, 8], [0, 7], [0.5, 3]),
    P('mint', [0.5, 3], [3, 4], [3.5, 1], [1, 0]),
  ], mata: [[6.5, 2.8, 0.25]],
  bintik: [[4.6, 6.2, 1, 'krim', 1.4], [8, 3, 0.2]],
  hias: ['M6 5.5Q6.8 5.8 6.6 6.6'],
  latar: 'hutan', gerak: 'lompat', kaki: [4], kalimat: 'tupai melompat di dahan pohon' },

  { id: 'landak', nama: 'Landak', pieces: [
    P('sun', [1, 6], [1.5, 4], [3, 3], [6, 3], [7.5, 4], [7.5, 6]),
    P('blush', [7.5, 4.5], [7.5, 6], [9.5, 6]),
    P('coral', [3, 3], [4.5, 3], [4, 1.5]),
    P('coral', [4.5, 3], [6, 3], [5.5, 1.5]),
    P('coral', [1.5, 4], [3, 3], [1.5, 2.5]),
  ], mata: [[7, 4.9, 0.22]],
  bintik: [[9.4, 5.9, 0.25]],
  hias: [['M2.5 4.6L1.8 3.6M4 4L3.6 3.1M5.5 4L5.4 3.1M6.8 4.5L7.2 3.6M3.3 5.2L2.9 4.3M4.8 5L4.7 4.1', 'coral', 0.3], 'M2.5 6V6.7M6 6V6.7'],
  latar: 'hutan', gerak: 'merayap', kalimat: 'landak berjalan di bawah dedaunan' },

  { id: 'flamingo', nama: 'Flamingo', pieces: [
    P('blush', [1, 5], [2, 4], [7, 4], [7.5, 5], [6, 6.5], [2.5, 6.5]),
    R('coral', 6, 0.5, 1, 3.5),
    R('blush', 7, 0.5, 1.5, 1),
    P('ungu', [8.5, 0.5], [9.5, 1], [9, 2.5], [8.5, 1.5]),
    R('coral', 4, 6.5, 0.5, 4.5),
  ], mata: [[7.6, 0.9, 0.2]], pipi: false,
  hias: [['M4.25 7.5L5.8 8.4L4.5 9', 'coral', 0.3], 'M2.5 5Q4 6.2 5.5 5', ['M3.5 11H5', 'coral', 0.3]],
  latar: 'kolam', gerak: 'diam', kalimat: 'flamingo berdiri dengan satu kaki' },

  { id: 'merak', nama: 'Merak', pieces: [
    P('ungu', [4, 5], [6, 5], [6.5, 10], [3.5, 10]),
    R('mint', 4.5, 3, 1, 2),
    P('sun', [4.5, 3], [5.5, 3], [7, 0], [3, 0]),
    P('mint', [4, 5], [3.5, 10], [0, 8], [0, 3]),
    P('mint', [6, 5], [10, 3], [10, 8], [6.5, 10]),
  ], mata: [[5, 3.8, 0.2]], pipi: false,
  bintik: [[1.5, 5, 0.6, 'ungu'], [1.8, 7.6, 0.5, 'ungu'], [8.5, 5, 0.6, 'ungu'], [8.2, 7.6, 0.5, 'ungu'], [5, 1.2, 0.6, 'ungu'],
    [1.5, 5, 0.25, 'sun'], [1.8, 7.6, 0.2, 'sun'], [8.5, 5, 0.25, 'sun'], [8.2, 7.6, 0.2, 'sun'], [5, 1.2, 0.25, 'sun']],
  hias: [['M5.5 4.2L6.1 4.4L5.5 4.6Z', 'sun', 0], ['M4.6 10V10.8M5.4 10V10.8', 'sun', 0.25]],
  latar: 'taman', gerak: 'goyang', kalimat: 'merak membuka ekornya yang indah' },

  { id: 'burung-beo', nama: 'Burung beo', pieces: [
    R('mint', 3, 1, 2.5, 2.5),
    P('sun', [5.5, 1.5], [7, 2.5], [5.5, 3.5]),
    P('coral', [2.5, 3.5], [5.5, 3.5], [5.5, 7], [4.5, 8], [2.5, 8]),
    P('ungu', [2.5, 8], [3.5, 8], [2.5, 11], [1.5, 11]),
    R('sun', 3.5, 8, 5, 1),
  ], mata: [[4.6, 2, 0.25]],
  hias: ['M3 4.5Q2.7 6.5 4 7.5', ['M4.2 8V8.6M5 8V8.6', 'gelap', 0.2]],
  latar: 'hutan', gerak: 'berbunyi', kalimat: 'burung beo pintar meniru suara' },

  { id: 'burung-dodo', nama: 'Burung dodo', pieces: [
    P('ungu', [2, 3], [6, 3], [7.5, 4.5], [7.5, 6.5], [6, 8], [2, 8], [0.5, 6.5], [0.5, 4.5]),
    R('blush', 5, 0.5, 2.5, 2.5),
    P('sun', [7.5, 1], [9.5, 2.5], [7.5, 3]),
    R('sun', 2.5, 8, 1.5, 1.5),
    R('sun', 4.5, 8, 1.5, 1.5),
  ], mata: [[6.4, 1.6, 0.25]],
  hias: ['M.6 5Q-.4 4 .1 3.2M.6 5.5Q-.8 5 -.8 4.2', 'M2.5 5Q4 7 5.5 5.2', 'M8.8 2.4Q9.4 2.8 9 3.2'],
  latar: 'hutan', gerak: 'jalan', kaki: [3, 4], kalimat: 'burung dodo berjalan di pulau' },

  { id: 'babi', nama: 'Babi', pieces: [
    P('blush', [1.5, 3], [6.5, 3], [7, 3.5], [7, 6], [6.5, 6.5], [1.5, 6.5], [1, 6], [1, 3.5]),
    P('coral', [7, 3], [9, 3], [10, 4], [10, 5.5], [7, 5.5]),
    P('blush', [7.5, 3], [9, 3], [8, 1.5]),
    R('coral', 2, 6.5, 1.5, 1.5),
    R('coral', 5, 6.5, 1.5, 1.5),
  ], mata: [[8.3, 3.9, 0.25]],
  bintik: [[10, 4.75, 0.45, 'blush', 0.7], [9.9, 4.5, 0.13], [9.9, 5, 0.13]],
  hias: ['M1 4Q0 3.6 .3 3.1Q.8 2.8 .7 3.5'],
  latar: 'sawah', gerak: 'jalan', kaki: [3, 4], kalimat: 'babi bermain lumpur di dekat sawah' },

  { id: 'kalkun', nama: 'Kalkun', pieces: [
    P('coral', [3, 4], [7, 4], [8, 5.5], [7, 7.5], [3, 7.5], [2, 5.5]),
    P('sun', [2, 5.5], [3, 4], [3, 0.5], [0.5, 0], [-1, 2.5]),
    R('blush', 6.5, 1, 1.5, 3),
    R('sun', 4, 7.5, 1, 1.5),
    R('sun', 5.5, 7.5, 1, 1.5),
  ], mata: [[7.3, 1.8, 0.22]],
  hias: [['M8 1.6L8.8 2L8 2.4Z', 'sun', 0], ['M8 2.5Q8.7 3.5 8 4Z', 'coral', 0], ['M2.6 4L1.6 1M2.2 4.6L.2 2.2', 'coral', 0.3], 'M4 5.2Q5.5 6.8 7 5.2'],
  latar: 'sawah', gerak: 'jalan', kaki: [3, 4], kalimat: 'kalkun mengembangkan ekornya' },
]
const L4 = [
  { id: 'kuda', nama: 'Kuda', pieces: [
    R('coral', 2, 4, 6, 2.5),
    R('sun', 7, 1.5, 1.5, 2.5),
    R('coral', 8.5, 1.5, 2.5, 1.5),
    R('sun', 6.5, 6.5, 1, 3),
    R('sun', 2.5, 6.5, 1, 3),
    P('ungu', [2, 4], [2, 5], [0.5, 7], [0.5, 6]),
  ], mata: [[9.2, 2, 0.22]],
  hias: [['M7 1.6V4', 'ungu', 0.4], ['M7.2 1.5L7.5 .4L8 1.5Z', 'sun', 0], ['M6.5 9.5H7.5M2.5 9.5H3.5', 'gelap', 0.35], 'M10.6 2.4V2.6'],
  latar: 'padang', gerak: 'lari', kaki: [3, 4], kalimat: 'kuda berlari di padang rumput' },

  { id: 'zebra', nama: 'Zebra', pieces: [
    R('sun', 2, 4, 6, 2.5),
    R('mint', 7, 1.5, 1.5, 2.5),
    R('sun', 8.5, 1.5, 2.5, 1.5),
    R('mint', 6.5, 6.5, 1, 3),
    R('mint', 2.5, 6.5, 1, 3),
    P('ungu', [2, 4], [2, 5], [0.5, 7], [0.5, 6]),
  ], mata: [[9.2, 2, 0.22]],
  hias: [['M3 4V6.5M4.3 4V6.5M5.6 4V6.5M6.9 4V6.2M7 2.4H8.5M7 3.3H8.5M2.5 7.5H3.5M2.5 8.5H3.5M6.5 7.5H7.5M6.5 8.5H7.5M9.6 1.5V2.4', 'gelap', 0.35], ['M7 1.6V4', 'gelap', 0.45]],
  latar: 'padang', gerak: 'lari', kaki: [3, 4], kalimat: 'zebra bergaris hitam putih berlari di padang' },

  { id: 'keledai', nama: 'Keledai', pieces: [
    R('ungu', 2, 4, 5.5, 2.5),
    P('blush', [6.5, 4], [7.5, 4], [8, 2], [7, 2]),
    R('ungu', 7, 0.5, 3, 1.5),
    P('blush', [7, 0.5], [8, 0.5], [7.5, -2]),
    R('blush', 6, 6.5, 1, 2.5),
    R('blush', 2.5, 6.5, 1, 2.5),
  ], mata: [[8.4, 1.1, 0.22]],
  bintik: [[9.5, 1.3, 0.6, 'krim', 0.55], [4.8, 5.5, 1.6, 'krim', 0.7]],
  hias: ['M2 4.3Q1 5.5 1.2 7', ['M1.2 7L.9 7.6L1.5 7.6Z', 'gelap', 0]],
  latar: 'padang', gerak: 'jalan', kaki: [4, 5], kalimat: 'keledai membawa barang di desa' },

  { id: 'domba', nama: 'Domba', pieces: [
    P('sun', [2, 3], [7, 3], [8, 4], [8, 6], [7, 7], [2, 7], [1, 6], [1, 4]),
    P('ungu', [8, 4], [9.5, 3.5], [10.5, 5], [9.5, 6.5], [8, 6]),
    P('blush', [8, 4], [9.5, 3.5], [8, 2.5]),
    R('ungu', 2, 7, 1, 2),
    R('ungu', 6, 7, 1, 2),
    R('blush', 0, 4, 1, 1.5),
  ], mata: [[9.4, 4.6, 0.22]],
  bintik: [[2.5, 3.2, 0.8, 'krim'], [4, 3, 0.8, 'krim'], [5.5, 3, 0.8, 'krim'], [7, 3.2, 0.8, 'krim'], [1.3, 4.6, 0.7, 'krim'], [1.3, 6, 0.7, 'krim'],
    [3, 6.8, 0.75, 'krim'], [4.5, 7, 0.75, 'krim'], [6, 6.8, 0.75, 'krim'], [4.5, 5, 1.6, 'krim', 1.4]],
  latar: 'padang', gerak: 'jalan', kaki: [3, 4], kalimat: 'domba makan rumput di padang' },

  { id: 'kambing', nama: 'Kambing', pieces: [
    R('sun', 2, 4, 5.5, 2.5),
    P('coral', [7.5, 3], [9, 2.5], [10, 4], [9, 5], [7.5, 5]),
    P('ungu', [7.5, 3], [9, 2.5], [6.5, 0.5]),
    P('blush', [8, 5], [9, 5], [8.5, 6.5]),
    R('coral', 2.5, 6.5, 1, 2.5),
    R('coral', 6, 6.5, 1, 2.5),
  ], mata: [[8.8, 3.4, 0.22]],
  hias: ['M2 4.3L1.4 3.4', ['M7.6 3.6L6.8 4.3L7.6 4.4Z', 'coral', 0]],
  latar: 'padang', gerak: 'jalan', kaki: [4, 5], kalimat: 'kambing mengembik di padang rumput' },

  { id: 'babi-hutan', nama: 'Babi hutan', pieces: [
    P('ungu', [1, 4.5], [2, 3.5], [5, 2.5], [7, 3], [7, 6.5], [1, 6.5]),
    P('coral', [7, 3], [9, 4], [10.5, 4.5], [10.5, 6], [7, 6]),
    R('blush', 10.5, 4.5, 0.5, 1.5),
    P('blush', [7, 3], [8, 3.5], [7, 1.5]),
    R('blush', 1.5, 6.5, 1.5, 2),
    R('blush', 5.5, 6.5, 1.5, 2),
  ], mata: [[8.3, 4.3, 0.22]],
  hias: [['M9.8 6Q11.2 6.2 11.2 5Q10.8 5.6 9.8 5.5Z', 'krim', 0], ['M2 3.5L1.8 2.8M3 3.1L2.9 2.3M4 2.8L4 2M5 2.5L5.2 1.8M6 2.7L6.3 2', 'gelap', 0.2], 'M1 4.8Q.2 5.2 .4 6'],
  latar: 'hutan', gerak: 'lari', kaki: [4, 5], kalimat: 'babi hutan berlari di hutan' },

  { id: 'sapi', nama: 'Sapi', pieces: [
    R('sun', 1.5, 3.5, 6.5, 3),
    P('blush', [8, 3], [10, 3], [10.5, 5.5], [8, 5.5]),
    P('mint', [8.5, 3], [9.5, 3], [9, 1.5]),
    R('ungu', 2, 6.5, 1.5, 2.5),
    R('ungu', 6, 6.5, 1.5, 2.5),
    P('ungu', [1.5, 3.5], [1.5, 4.5], [0, 6.5], [0, 5.5]),
  ], mata: [[9, 3.9, 0.22]],
  bintik: [[3, 4.6, 0.8, 'gelap', 0.6], [5.8, 5.2, 0.7], [4.3, 6, 0.5], [9.5, 5, 0.9, 'krim', 0.45], [9.2, 5, 0.1], [9.8, 5, 0.1]],
  hias: [['M4.5 6.5Q5 7.4 5.5 6.5Z', 'blush', 0], ['M8 3.3L7.2 3L7.7 3.8Z', 'blush', 0], ['M9.6 3L10.2 1.8L10.1 3Z', 'mint', 0]],
  latar: 'padang', gerak: 'jalan', kaki: [3, 4], kalimat: 'sapi makan rumput di padang' },

  { id: 'rusa', nama: 'Rusa', pieces: [
    R('coral', 2, 4, 5.5, 2.5),
    P('sun', [6.5, 4], [7.5, 4], [8, 2], [7, 2]),
    P('coral', [7, 2], [7, 0.5], [8.5, 0.5], [10, 1.5], [10, 2]),
    P('ungu', [7, 0.5], [8, 0.5], [9, -2.5], [7.5, -2.5]),
    R('sun', 2.5, 6.5, 1, 3),
    R('sun', 6, 6.5, 1, 3),
  ], mata: [[8.6, 1.2, 0.22]],
  bintik: [[3, 4.8, 0.3, 'krim'], [4.2, 5, 0.3, 'krim'], [5.3, 4.7, 0.3, 'krim'], [10, 1.7, 0.2]],
  hias: [['M8.6 -1.2L9.8 -1.8M8.2 -.2L6.8 -.8M8.4 -2.2L7.6 -3', 'ungu', 0.35], ['M2 4.2L1.5 3.6L2.3 3.7Z', 'krim', 0]],
  latar: 'hutan', gerak: 'lari', kaki: [4, 5], kalimat: 'rusa berlari di hutan' },

  { id: 'rakun', nama: 'Rakun', pieces: [
    R('ungu', 2, 4, 5, 2.5),
    P('sun', [7, 3], [9, 3], [10.5, 4.5], [9, 6], [7, 6]),
    P('blush', [7, 3], [8.5, 3], [7.5, 1.5]),
    P('mint', [2, 4], [2, 5.5], [-1, 6.5], [-1, 5]),
    R('mint', 2.5, 6.5, 1, 2),
    R('mint', 5.5, 6.5, 1, 2),
  ], mata: [[8.5, 4.1, 0.22]],
  bintik: [[8.5, 4.1, 0.38, 'krim'], [10.3, 4.6, 0.22]],
  hias: [['M7.4 4.3Q8.4 3.5 9.7 4.4', 'gelap', 0.7], ['M-.2 5.1L.1 6.3M.8 4.8L1.1 6', 'gelap', 0.4]],
  latar: 'malam', gerak: 'jalan', kaki: [4, 5], kalimat: 'rakun mencari makan di malam hari' },

  { id: 'sigung', nama: 'Sigung', pieces: [
    R('ungu', 2.5, 4, 5, 2.5),
    P('blush', [7.5, 4], [9, 4], [10, 5.5], [9, 6.5], [7.5, 6.5]),
    P('mint', [2.5, 4], [2.5, 5.5], [0.5, 3], [0.5, 1.5]),
    P('sun', [0.5, 1.5], [2.5, 4], [5, 4], [3, 1.5]),
    R('sun', 3, 6.5, 1, 2),
    R('sun', 6, 6.5, 1, 2),
  ], mata: [[8.6, 5, 0.22]],
  bintik: [[10, 5.5, 0.22]],
  hias: [['M9 4.2Q6 3.9 3.2 4.3M1.2 2.4Q2.2 2.6 3 3.6', 'krim', 0.5]],
  latar: 'hutan', gerak: 'jalan', kaki: [4, 5], kalimat: 'sigung mengangkat ekornya yang lebat' },

  { id: 'luak', nama: 'Luak', pieces: [
    R('sun', 1.5, 4.5, 6, 2),
    P('coral', [7.5, 4], [9, 4.5], [10.5, 5.5], [9, 6.5], [7.5, 6.5]),
    P('blush', [7.5, 4], [9, 4.5], [7.5, 2.5]),
    P('ungu', [1.5, 4.5], [1.5, 5.5], [-1.5, 6.5], [-1.5, 5.5]),
    R('ungu', 2, 6.5, 1, 1.5),
    R('ungu', 6, 6.5, 1, 1.5),
  ], mata: [[8.7, 5.2, 0.22]],
  bintik: [[2.6, 5.2, 0.25], [3.8, 5.6, 0.25], [5, 5.1, 0.25], [6.2, 5.6, 0.25], [3.2, 6, 0.2], [5.6, 6.1, 0.2], [10.4, 5.5, 0.2]],
  hias: [['M-.5 5.6V6.4M.5 5.2V6', 'gelap', 0.3]],
  latar: 'hutan', gerak: 'jalan', kaki: [4, 5], kalimat: 'luak berjalan di kebun kopi' },

  { id: 'berang-berang', nama: 'Berang-berang', pieces: [
    R('coral', 2, 4, 5, 2),
    P('sun', [7, 3.5], [9, 3.5], [10, 4.5], [9, 6], [7, 6]),
    P('blush', [7.5, 3.5], [9, 3.5], [8, 2.5]),
    P('ungu', [2, 4.5], [2, 6], [-1, 5.5]),
    R('blush', 6, 6, 1, 1),
    R('blush', 2.5, 6, 1, 1),
  ], mata: [[8.3, 4.4, 0.22]],
  bintik: [[9.9, 4.6, 0.22], [8.6, 5.3, 0.8, 'krim', 0.55]],
  hias: ['M8.8 5.2L10.2 5M8.8 5.5L10.2 5.7'],
  latar: 'kolam', gerak: 'renang', kaki: [4, 5], kalimat: 'berang-berang berenang di sungai' },

  { id: 'bever', nama: 'Bever', pieces: [
    R('coral', 2, 3.5, 5.5, 3),
    P('sun', [7.5, 3.5], [9, 3.5], [10, 4.5], [10, 5.5], [7.5, 5.5]),
    P('blush', [7.5, 3.5], [9, 3.5], [8, 2.5]),
    P('ungu', [2, 5.5], [2, 6.5], [-1, 7], [-2, 6.5], [-1, 5.5]),
    R('mint', 2.5, 6.5, 1.5, 1),
    R('mint', 5.5, 6.5, 1.5, 1),
  ], mata: [[8.6, 4.2, 0.22]],
  bintik: [[10, 4.6, 0.22]],
  hias: [['M9.4 5.5H9.9V6.3H9.4Z', 'krim', 0], ['M-1.5 6L1.5 6.4M-1 5.8L-1.4 6.8M0 5.6V6.8M1 5.6V6.6', 'gelap', 0.12]],
  latar: 'kolam', gerak: 'jalan', kaki: [4, 5], kalimat: 'bever membangun bendungan di sungai' },

  { id: 'buaya', nama: 'Buaya', pieces: [
    P('sun', [-0.5, 5.5], [3.5, 4], [3.5, 5.5]),
    R('mint', 3.5, 4, 4, 1.5),
    P('sun', [7.5, 4], [9, 3.5], [11.5, 4.5], [7.5, 4.5]),
    P('coral', [7.5, 4.5], [11, 6], [7.5, 5.5]),
    P('blush', [4, 5.5], [5, 5.5], [4.5, 7], [3.5, 7]),
    P('blush', [6.5, 5.5], [7.5, 5.5], [8, 7], [7, 7]),
  ], mata: [[8.6, 3.9, 0.2]], pipi: false,
  bintik: [[8.6, 3.7, 0.4, 'mint']],
  hias: [['M4 4L4.4 3.4L4.8 4M5.2 4L5.6 3.4L6 4M6.4 4L6.8 3.4L7.2 4M2 4.6L2.3 4.1L2.6 4.4', 'mint', 0.25], ['M8.5 4.5L8.8 4.9L9.1 4.5L9.4 4.9L9.7 4.5L10 4.9L10.3 4.5', 'krim', 0.15]],
  latar: 'kolam', gerak: 'merayap', kaki: [4, 5], kalimat: 'buaya berjemur di tepi sungai' },

  { id: 'harimau', nama: 'Harimau', pieces: [
    R('coral', 2, 4, 5.5, 2.5),
    P('sun', [7.5, 3], [9.5, 3], [10.5, 4.5], [9.5, 6], [7.5, 6]),
    P('blush', [7.5, 3], [9, 3], [8, 2]),
    P('sun', [2, 4], [2, 5], [-1, 3], [-1, 2]),
    R('sun', 2.5, 6.5, 1, 2.5),
    R('sun', 6, 6.5, 1, 2.5),
  ], mata: [[8.7, 4.1, 0.22]],
  bintik: [[10.4, 4.6, 0.22], [9.4, 5.2, 0.8, 'krim', 0.55]],
  hias: [['M3 4V5.4M4.2 4V5.8M5.4 4V5.4M6.6 4V5.8M0 2.6L.4 3.6M1 3.2L1.3 4.2M7.6 3.6H8.2M7.6 4.6H8.1M8.8 3V3.6', 'gelap', 0.35]],
  latar: 'hutan', gerak: 'jalan', kaki: [4, 5], kalimat: 'harimau berjalan di hutan' },

  { id: 'macan-tutul', nama: 'Macan tutul', pieces: [
    R('sun', 1.5, 4.5, 6, 2),
    P('blush', [7.5, 4], [9, 4], [10, 5], [9, 6.5], [7.5, 6.5]),
    P('coral', [7.5, 4], [9, 4], [8, 3]),
    P('coral', [1.5, 4.5], [1.5, 5.5], [-1.5, 7], [-1.5, 6]),
    R('coral', 2, 6.5, 1, 2),
    R('coral', 6, 6.5, 1, 2),
  ], mata: [[8.6, 4.9, 0.22]],
  bintik: [[2.6, 5.1, 0.3], [3.6, 5.8, 0.3], [4.6, 5, 0.3], [5.6, 5.8, 0.3], [6.6, 5.1, 0.3], [-0.4, 6.3, 0.22], [0.6, 5.8, 0.22], [9.9, 5.1, 0.2]],
  latar: 'padang', gerak: 'lari', kaki: [4, 5], kalimat: 'macan tutul berlari sangat cepat' },

  { id: 'serigala', nama: 'Serigala', pieces: [
    P('ungu', [1.5, 9], [2, 5], [4, 3.5], [6, 3.5], [6, 9]),
    P('sun', [4, 3.5], [6, 3.5], [8, 0.5], [5.5, 0.5]),
    P('blush', [4, 3.5], [5.5, 0.5], [3, 1]),
    R('blush', 6, 5, 1, 4),
    P('mint', [1.5, 9], [2, 5], [-0.5, 8]),
    R('sun', 2.5, 9, 2, 1),
  ], mata: [[6, 2, 0.22]],
  bintik: [[8, 0.6, 0.22], [4, 6.5, 1.1, 'krim', 1.6]],
  hias: ['M7 1.6Q7.6 2 7.4 2.6', ['M8.6 -.4Q9.4 -.8 9.6 -1.6M9 .6Q10 .4 10.4 -.2', 'krim', 0.2]],
  latar: 'malam', gerak: 'berbunyi', kalimat: 'serigala melolong di malam hari' },

  { id: 'anjing-pudel', nama: 'Anjing pudel', pieces: [
    P('blush', [2.5, 4], [6.5, 4], [7, 5], [6.5, 6], [2.5, 6], [2, 5]),
    P('sun', [5.5, 2], [6.5, 1], [8, 1], [9, 2], [9, 3], [8, 4], [5.5, 4]),
    P('ungu', [5.5, 2], [5.5, 4], [4.5, 3.5], [4.5, 2.5]),
    R('sun', 3, 6, 1, 2.5),
    R('sun', 5.5, 6, 1, 2.5),
    P('ungu', [2, 5], [2.5, 4], [1.5, 2.5]),
  ], mata: [[7.6, 2.4, 0.22]],
  bintik: [[3.5, 8.5, 0.75, 'blush'], [6, 8.5, 0.75, 'blush'], [1.5, 2.3, 0.75, 'blush'], [7.2, 0.9, 0.9, 'blush', 0.6], [9, 2.6, 0.22]],
  hias: ['M7.8 3.3Q8.4 3.6 8.8 3.2'],
  latar: 'taman', gerak: 'lompat', kaki: [3, 4], kalimat: 'anjing pudel melompat-lompat di taman' },

  { id: 'laba-laba', nama: 'Laba-laba', pieces: [
    P('ungu', [3.5, 0.5], [6.5, 0.5], [7.5, 1.5], [7.5, 3], [6.5, 4], [3.5, 4], [2.5, 3], [2.5, 1.5]),
    R('coral', 4, 4, 2, 2),
    P('sun', [4, 4], [4, 5], [1, 5.5], [1, 4.5]),
    P('sun', [4, 5], [4, 6], [1.5, 8], [1.5, 7]),
    P('sun', [6, 4], [9, 4.5], [9, 5.5], [6, 5]),
    P('sun', [6, 5], [8.5, 7], [8.5, 8], [6, 6]),
  ], mata: [[4.6, 4.8, 0.25], [5.4, 4.8, 0.25]], pipi: false,
  bintik: [[5, 2.2, 0.7, 'coral']],
  hias: [['M5 .5V-1.5', 'gelap', 0.12], ['M1 4.5L.2 6M1 5.5L.4 6.6M9 4.5L9.8 6M9 5.5L9.6 6.6M1.5 7L1.2 8.6M8.5 7L8.8 8.6', 'sun', 0.3]],
  latar: 'hutan', gerak: 'goyang', kaki: [2, 3, 4, 5], kalimat: 'laba-laba bergantung di benangnya' },
]
const L5 = [
  { id: 'gajah', nama: 'Gajah', pieces: [
    R('ungu', 1, 3, 5.5, 4),
    P('blush', [6.5, 2], [8, 1.5], [8, 6], [6.5, 6.5]),
    R('ungu', 8, 2, 2, 3),
    R('mint', 9, 5, 1, 2),
    P('sun', [9, 7], [10, 7], [11, 8.5], [10, 8.5]),
    R('mint', 1.5, 7, 1.5, 2.5),
    R('mint', 4.5, 7, 1.5, 2.5),
  ], mata: [[8.9, 3, 0.25]],
  hias: [['M8.6 4.8Q8.6 6.2 7.6 6.6Q8.2 5.8 8.2 4.8Z', 'krim', 0], 'M1 3.6Q.2 4.6 .4 5.8', ['M7.1 2.8Q7.6 4.2 7.1 5.6', 'coral', 0.3]],
  latar: 'padang', gerak: 'jalan', kaki: [5, 6], kalimat: 'gajah menyemprotkan air dengan belalainya' },

  { id: 'mamut', nama: 'Mamut', pieces: [
    P('coral', [1, 4], [3, 2], [6, 2], [7, 3], [7, 7], [1, 7]),
    P('sun', [7, 3], [9, 2.5], [10, 4], [10, 6], [7, 6]),
    R('blush', 9, 6, 1, 2),
    P('ungu', [9, 8], [10, 8], [11, 9], [10, 9.5]),
    P('ungu', [1, 4.5], [1, 5.5], [-0.5, 6.5]),
    R('ungu', 1.5, 7, 1.5, 2.5),
    R('ungu', 5, 7, 1.5, 2.5),
  ], mata: [[8.4, 3.8, 0.25]],
  hias: [['M7.6 6Q7.4 8.8 10.6 9.4Q11.2 9.2 10.8 8.8Q8.6 8.6 8.4 6Z', 'krim', 0], ['M2 4.5V6M3 3.5V6.4M4 3V6M5 3.2V6.4M6 3.5V6', 'gelap', 0.12]],
  latar: 'kutub', gerak: 'jalan', kaki: [5, 6], kalimat: 'mamut berbulu tebal hidup di zaman es' },

  { id: 'jerapah', nama: 'Jerapah', pieces: [
    R('sun', 1, 6.5, 5.5, 2),
    R('coral', 1.5, 8.5, 1, 3.5),
    R('coral', 5, 8.5, 1, 3.5),
    P('coral', [5, 6.5], [6.5, 6.5], [7.5, 3.5], [6, 3.5]),
    P('sun', [6, 3.5], [7.5, 3.5], [8, 1.5], [6.5, 1.5]),
    P('coral', [6.5, 1.5], [6.5, 0], [8.5, 0], [10, 1], [10, 1.5]),
    P('ungu', [1, 6.5], [1, 7.5], [-0.5, 9.5]),
  ], mata: [[8.3, 0.7, 0.22]],
  bintik: [[2, 7.2, 0.35, 'coral'], [3.3, 7.8, 0.4, 'coral'], [4.6, 7.1, 0.35, 'coral'], [5.6, 7.9, 0.3, 'coral'], [7, 2.5, 0.3, 'coral'], [6.6, 4.8, 0.3, 'sun'], [6.2, 5.8, 0.25, 'sun'], [6.9, 0.3, 0.2, 'gelap'], [7.6, 0.3, 0.2, 'gelap']],
  hias: ['M7 0L6.9 -.8M7.6 0L7.7 -.8', 'M9.6 1.2Q9.3 1.4 9 1.2'],
  latar: 'padang', gerak: 'jalan', kaki: [1, 2], kalimat: 'jerapah makan daun di pohon yang tinggi' },

  { id: 'dinosaurus', nama: 'Dinosaurus', pieces: [
    P('sun', [3, 4.5], [4, 7.5], [-1, 7]),
    P('mint', [3, 4.5], [6, 3], [8.5, 3], [8.5, 5.5], [7, 7.5], [4, 7.5]),
    P('sun', [7, 3], [7, 0.5], [10, 0.5], [11, 1.5], [11, 2.5], [9, 3]),
    P('blush', [8.5, 3.5], [11, 3], [8.5, 4.5]),
    P('coral', [8.5, 4.5], [8.5, 5.5], [10, 6]),
    R('ungu', 4, 7.5, 1.5, 2.5),
    R('ungu', 6, 7.5, 1, 2.5),
  ], mata: [[8.5, 1.5, 0.25]],
  hias: [['M9.4 2.5L9.6 3L9.8 2.5L10 3L10.2 2.5L10.4 2.9', 'krim', 0.15], ['M3.6 4.2L3.9 3.5L4.4 3.9M4.6 3.7L5 3L5.4 3.4', 'mint', 0.25], 'M10.6 1.1V1.3', ['M3.6 10H5.9M5.8 10H7.4', 'gelap', 0.3]],
  latar: 'hutan', gerak: 'jalan', kaki: [5, 6], kalimat: 'dinosaurus berjalan di hutan purba' },

  { id: 'brontosaurus', nama: 'Brontosaurus', pieces: [
    P('mint', [1.5, 6], [3, 4], [7.5, 4], [9, 6], [9, 7.5], [1.5, 7.5]),
    P('sun', [6, 4], [7.5, 4], [9, 2], [7.5, 2]),
    P('coral', [7.5, 2], [9, 2], [10, 0], [8.5, 0]),
    R('blush', 8.5, -1, 2, 1),
    P('coral', [1.5, 6], [1.5, 7.5], [-1, 8.5]),
    R('ungu', 2.5, 7.5, 1.5, 2.5),
    R('ungu', 6.5, 7.5, 1.5, 2.5),
  ], mata: [[9.8, -0.5, 0.2]],
  bintik: [[4, 5.2, 0.35, 'krim'], [5.5, 4.8, 0.35, 'krim'], [6.6, 5.6, 0.3, 'krim']],
  hias: ['M10.1 -.2Q10.3 -.1 10.4 -.3'],
  latar: 'hutan', gerak: 'jalan', kaki: [5, 6], kalimat: 'brontosaurus berleher panjang makan daun' },

  { id: 'kuda-nil', nama: 'Kuda nil', pieces: [
    P('ungu', [1.5, 3], [7, 3], [7, 7], [1.5, 7], [0.5, 6], [0.5, 4]),
    R('blush', 7, 3, 2, 3),
    R('sun', 9, 3.5, 2, 3),
    P('coral', [7, 3], [8.5, 3], [7.5, 2]),
    R('coral', 1.5, 7, 1.5, 1.5),
    R('coral', 5, 7, 1.5, 1.5),
    P('sun', [0.5, 4], [0.5, 5.5], [-0.5, 5]),
  ], mata: [[8, 3.9, 0.25]],
  bintik: [[9.8, 3.9, 0.15], [10.5, 3.9, 0.15]],
  hias: ['M9.2 5.4H10.9', ['M9.6 5.4V5.9H9.9V5.4ZM10.3 5.4V5.9H10.6V5.4Z', 'krim', 0]],
  latar: 'kolam', gerak: 'jalan', kaki: [4, 5], kalimat: 'kuda nil berendam di sungai' },

  { id: 'badak', nama: 'Badak', pieces: [
    P('ungu', [1.5, 3.5], [7, 3], [7.5, 4], [7.5, 7], [1.5, 7], [1, 5.5]),
    P('coral', [7.5, 4], [9, 4], [10.5, 5.5], [10.5, 6.5], [7.5, 6.5]),
    P('sun', [9.5, 4.5], [10.5, 5.5], [11, 3]),
    P('sun', [8, 4], [9, 4], [9, 2.5]),
    R('mint', 2, 7, 1.5, 2),
    R('mint', 5.5, 7, 1.5, 2),
    P('mint', [1, 5.5], [1.5, 7], [0, 6.5]),
  ], mata: [[8.4, 5, 0.22]],
  hias: [['M7.6 4.2L7.4 3.2L8 3.8Z', 'coral', 0], ['M3 4V6.6M5.5 3.8V6.6', 'gelap', 0.12]],
  latar: 'padang', gerak: 'jalan', kaki: [4, 5], kalimat: 'badak bercula berjalan di padang' },

  { id: 'kanguru', nama: 'Kanguru', pieces: [
    P('coral', [3, 4], [5.5, 4], [5.5, 8], [2.5, 8]),
    P('sun', [4, 4], [4.5, 2], [6, 1.5], [7.5, 2.5], [6.5, 4]),
    P('blush', [4.5, 2], [6, 1.5], [4.5, 0]),
    P('blush', [5.5, 5], [5.5, 6], [7, 6.5]),
    P('ungu', [2.5, 8], [5.5, 8], [5, 9.5], [3, 9.5]),
    R('sun', 3, 9.5, 4.5, 1),
    P('mint', [2.5, 8], [3, 9.5], [-0.5, 10.5]),
  ], mata: [[6, 2.6, 0.22]],
  bintik: [[7.4, 2.6, 0.2]],
  hias: ['M3.5 6.4Q4.4 7.6 5.4 6.4'],
  latar: 'gurun', gerak: 'lompat', kaki: [3], kalimat: 'kanguru melompat jauh sekali' },

  { id: 'bison', nama: 'Bison', pieces: [
    P('coral', [3, 2.5], [6, 1.5], [7.5, 3], [7.5, 7], [3, 7]),
    R('sun', 0.5, 3.5, 2.5, 3.5),
    P('ungu', [7.5, 3], [9.5, 4], [10, 6.5], [8.5, 7.5], [7.5, 7]),
    P('blush', [8.5, 3.5], [9.5, 4], [9.5, 2.5]),
    R('ungu', 1, 7, 1.5, 2),
    R('ungu', 5, 7, 1.5, 2),
    P('blush', [0.5, 3.5], [0.5, 4.5], [-0.5, 6]),
  ], mata: [[8.7, 4.8, 0.22]],
  hias: [['M8.6 7.4Q8.4 8.6 9.2 8.6L9.4 7.2Z', 'gelap', 0], ['M3.6 3L3.8 5M4.8 2.4L5 4.6M6 2.2L6.2 4.4M7 3L7 5', 'gelap', 0.15]],
  latar: 'padang', gerak: 'jalan', kaki: [4, 5], kalimat: 'bison berjalan di padang rumput' },

  { id: 'kerbau', nama: 'Kerbau', pieces: [
    R('ungu', 1.5, 3.5, 6, 3),
    P('sun', [7.5, 3.5], [9.5, 3.5], [10, 5], [9.5, 6.5], [7.5, 6.5]),
    P('mint', [7.5, 3.5], [8.5, 3.5], [6, 1.5], [5, 2]),
    P('mint', [8.5, 3.5], [9.5, 3.5], [11, 1.5], [10.5, 1]),
    R('coral', 2, 6.5, 1.5, 2.5),
    R('coral', 5.5, 6.5, 1.5, 2.5),
    P('blush', [1.5, 3.5], [1.5, 4.5], [0, 6.5], [0, 5.5]),
  ], mata: [[8.7, 4.5, 0.22]],
  bintik: [[9.7, 5.7, 0.12], [9.3, 5.9, 0.12], [3.5, 6, 0.6, 'coral', 0.3], [6, 6.1, 0.5, 'coral', 0.3]],
  latar: 'sawah', gerak: 'jalan', kaki: [4, 5], kalimat: 'kerbau membajak sawah' },

  { id: 'banteng', nama: 'Banteng', pieces: [
    R('coral', 1.5, 4, 6, 3),
    P('sun', [7.5, 3.5], [9.5, 3.5], [10, 5], [9.5, 6.5], [7.5, 6.5]),
    P('mint', [7.5, 3.5], [8.5, 3.5], [7.5, 1.5]),
    P('mint', [8.5, 3.5], [9.5, 3.5], [10, 1.5]),
    R('ungu', 2, 7, 1.5, 2.5),
    R('ungu', 5.5, 7, 1.5, 2.5),
    P('ungu', [1.5, 4], [1.5, 5], [0, 7], [0, 6]),
  ], mata: [[8.7, 4.5, 0.22]],
  bintik: [[2.4, 5.6, 0.7, 'krim', 0.9], [9.7, 5.7, 0.12]],
  hias: [['M2 8.6H3.5M5.5 8.6H7', 'krim', 0.5]],
  latar: 'padang', gerak: 'lari', kaki: [4, 5], kalimat: 'banteng berlari kencang di padang' },

  { id: 'llama', nama: 'Llama', pieces: [
    R('sun', 1.5, 5.5, 5, 2.5),
    R('coral', 5, 1.5, 1.5, 4),
    P('sun', [5, 1.5], [5, 0], [7.5, 0], [8, 1], [7.5, 1.5]),
    P('blush', [5, 0], [6, 0], [5.5, -1.5]),
    R('coral', 2, 8, 1, 2.5),
    R('coral', 5, 8, 1, 2.5),
    P('blush', [1.5, 5.5], [1.5, 6.5], [0.5, 5]),
  ], mata: [[6.6, 0.7, 0.22]],
  bintik: [[2.5, 6, 0.6, 'krim'], [3.7, 5.8, 0.6, 'krim'], [4.9, 6, 0.6, 'krim'], [5.75, 2.4, 0.5, 'krim'], [5.75, 4, 0.5, 'krim']],
  hias: ['M7.7 1.1Q7.4 1.3 7.1 1.1'],
  latar: 'padang', gerak: 'jalan', kaki: [4, 5], kalimat: 'llama berjalan di pegunungan' },

  { id: 'rusa-besar', nama: 'Rusa besar', pieces: [
    P('ungu', [1.5, 4], [5, 3], [7, 3.5], [7, 7], [1.5, 7]),
    P('coral', [7, 3.5], [8.5, 3.5], [10.5, 5], [10.5, 6], [7, 6]),
    P('sun', [7, 3.5], [8.5, 3.5], [10, 1.5], [9.5, 0.5], [6.5, 0.5], [6, 2]),
    P('blush', [8, 6], [9, 6], [8.5, 7.5]),
    R('sun', 2, 7, 1, 3),
    R('sun', 5.5, 7, 1, 3),
    P('coral', [1.5, 4], [1.5, 5], [0.5, 5.5]),
  ], mata: [[8.3, 4.4, 0.22]],
  bintik: [[10.3, 5.3, 0.2]],
  hias: [['M6.5 .5L6.3 -.3M7.4 .5L7.3 -.4M8.3 .5L8.4 -.4M9.2 .5L9.5 -.3M9.9 1.2L10.6 .9', 'sun', 0.35]],
  latar: 'hutan', gerak: 'jalan', kaki: [4, 5], kalimat: 'rusa besar bertanduk lebar di hutan' },

  { id: 'gorila', nama: 'Gorila', pieces: [
    P('ungu', [4, 0.5], [6, 0.5], [7, 1.5], [7, 3], [3, 3], [3, 1.5]),
    P('blush', [2, 3], [8, 3], [7.5, 6], [2.5, 6]),
    P('ungu', [2.5, 6], [7.5, 6], [7, 8], [3, 8]),
    P('coral', [2, 3], [2.5, 6], [1, 9], [0, 8.5], [0.5, 4]),
    P('coral', [8, 3], [9.5, 4], [10, 8.5], [9, 9], [7.5, 6]),
    R('coral', 3, 8, 1.5, 2),
    R('coral', 5.5, 8, 1.5, 2),
  ], mata: [[4.3, 1.8, 0.22], [5.7, 1.8, 0.22]], pipi: false,
  bintik: [[5, 2.1, 1.5, 'krim', 0.95], [4.7, 2.4, 0.12], [5.3, 2.4, 0.12]],
  hias: [['M3.6 1.4Q5 .9 6.4 1.4', 'gelap', 0.3], 'M4.4 2.7Q5 3 5.6 2.7', 'M3.5 4.5Q4.2 5.2 5 4.5Q5.8 5.2 6.5 4.5'],
  latar: 'hutan', gerak: 'goyang', kaki: [3, 4], kalimat: 'gorila memukul dadanya di hutan' },

  { id: 'orang-utan', nama: 'Orang utan', pieces: [
    R('mint', 0, 0, 11, 1),
    P('coral', [2, 1], [3, 1], [4, 5], [3, 5]),
    P('coral', [8, 1], [9, 1], [8, 5], [7, 5]),
    P('coral', [3, 5], [8, 5], [7.5, 8.5], [3.5, 8.5]),
    P('sun', [4, 5], [4.5, 3], [6.5, 3], [7, 5]),
    P('blush', [3.5, 8.5], [5, 8.5], [4.5, 10.5], [3, 10.5]),
    P('blush', [6, 8.5], [7.5, 8.5], [8, 10.5], [6.5, 10.5]),
  ], mata: [[5, 3.8, 0.22], [6, 3.8, 0.22]], pipi: false,
  bintik: [[5.5, 4.4, 1, 'krim', 0.55], [5.3, 4.4, 0.1], [5.7, 4.4, 0.1]],
  hias: [['M1 0Q1.6 -1 2.2 0ZM7.5 0Q8.2 -1 8.9 0Z', 'mint', 0], 'M4.6 6.2Q5.5 7.4 6.4 6.2'],
  latar: 'hutan', gerak: 'goyang', kaki: [5, 6], kalimat: 'orang utan bergelantungan di dahan' },

  { id: 'beruang-kutub', nama: 'Beruang kutub', pieces: [
    P('sun', [1.5, 4], [3, 3], [7, 3], [7.5, 4], [7.5, 7], [1.5, 7]),
    P('mint', [7.5, 4], [9, 4], [9.5, 4.5], [9.5, 6], [7.5, 6]),
    R('blush', 9.5, 4.5, 1.5, 1.5),
    P('coral', [7.5, 4], [8.5, 4], [7.5, 3]),
    R('coral', 2, 7, 1.5, 2.5),
    R('coral', 5.5, 7, 1.5, 2.5),
    P('mint', [1.5, 4], [1.5, 5], [0.5, 4]),
  ], mata: [[8.7, 4.8, 0.22]],
  bintik: [[10.9, 4.8, 0.25]],
  hias: ['M10.2 5.7Q10.5 5.9 10.8 5.6', ['M2 9.5H3.5M5.5 9.5H7', 'gelap', 0.25]],
  latar: 'kutub', gerak: 'jalan', kaki: [4, 5], kalimat: 'beruang kutub berjalan di atas es' },

  { id: 'kungkang', nama: 'Kungkang', pieces: [
    R('mint', 0, 0, 10.5, 1),
    P('sun', [2, 1], [3, 1], [3.5, 3], [2.5, 3]),
    P('sun', [4, 1], [5, 1], [4.5, 3], [3.5, 3]),
    P('sun', [6, 1], [7, 1], [7.5, 3], [6.5, 3]),
    P('sun', [8, 1], [9, 1], [8.5, 3], [7.5, 3]),
    R('coral', 2, 3, 6.5, 2.5),
    R('blush', 8.5, 3, 2, 2),
  ], mata: [[9.2, 3.9, 0.2], [10, 3.9, 0.2]], pipi: false,
  bintik: [[9.5, 4, 1, 'krim', 0.8]],
  hias: [['M8.8 3.7L9.6 4.1M10.4 3.7L9.6 4.1', 'gelap', 0.3], 'M9.2 4.5Q9.6 4.8 10 4.5', ['M2.3 1L2.2 .2M2.8 1L2.9 .2M4.2 1L4.1 .2M4.8 1L4.9 .2M6.3 1L6.2 .2M6.8 1L6.9 .2M8.2 1L8.1 .2M8.8 1L8.9 .2', 'gelap', 0.15]],
  latar: 'hutan', gerak: 'diam', kalimat: 'kungkang bergelantungan pelan sekali' },

  { id: 'ayam-jago', nama: 'Ayam jago', pieces: [
    P('coral', [2.5, 4.5], [7, 4.5], [7.5, 6], [6, 8], [3.5, 8]),
    R('sun', 6, 2, 2, 2.5),
    P('coral', [6, 2], [8, 2], [7.5, 0.5], [6.5, 0.5]),
    P('ungu', [8, 2.5], [9.5, 3], [8, 3.5]),
    P('mint', [2.5, 4.5], [4.5, 4.5], [2, 1], [0.5, 1.5]),
    P('blush', [2.5, 4.5], [3.5, 8], [0.5, 7], [0, 4]),
    R('sun', 4.5, 8, 1, 1.5),
  ], mata: [[7, 3, 0.25]],
  hias: [['M8 3.6Q8.6 4.6 8 4.8Z', 'coral', 0], ['M6.5 .5L6.8 0L7.1 .5M7.1 .5L7.4 0L7.7 .5', 'coral', 0.2], ['M5.8 8V9.5', 'sun', 0.3], 'M3.5 5.6Q5 7.2 6.5 5.6'],
  latar: 'sawah', gerak: 'berbunyi', kaki: [4, 5], kalimat: 'ayam jago berkokok kukuruyuk di pagi hari' },

  { id: 'lobster', nama: 'Lobster', pieces: [
    R('coral', 3, 3, 3, 3.5),
    P('blush', [3, 6.5], [6, 6.5], [5.5, 8], [3.5, 8]),
    P('coral', [3.5, 8], [5.5, 8], [5, 9.5], [4, 9.5]),
    P('blush', [4, 9.5], [5, 9.5], [6.5, 11], [2.5, 11]),
    P('sun', [3, 3], [3, 4.5], [1, 2.5], [0.5, 0]),
    P('sun', [6, 3], [8.5, 0], [8, 2.5], [6, 4.5]),
    P('blush', [3.5, 3], [5.5, 3], [4.5, 1.5]),
  ], mata: [[4, 3.7, 0.22], [5, 3.7, 0.22]], pipi: false,
  hias: ['M4 1.5Q2 -.5 2.6 -1.5M5 1.5Q7 -.5 6.4 -1.5', 'M1.2 .4L1.9 1.6M7.8 .4L7.1 1.6', 'M3 5L2 5.6M3 5.8L2 6.6M6 5L7 5.6M6 5.8L7 6.6', 'M3.4 7.2H5.6M3.8 8.7H5.2'],
  latar: 'bawahLaut', gerak: 'merayap', kaki: [4, 5], kalimat: 'lobster bercapit besar di dasar laut' },
]

const tambah = (lv, xs) => xs.map((f) => ({ ...f, lv, suara: f.suara ?? kata(f.id) }))
export default [...tambah(1, L1), ...tambah(2, L2), ...tambah(3, L3), ...tambah(4, L4), ...tambah(5, L5)]
