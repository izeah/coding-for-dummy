/* Data Bikin kue: 44 bahan dan 100 resep kue sungguhan (kue Indonesia dan internasional yang dipanggang di oven).
   Dipakai src/pages/Kue.jsx (kartu resep, rak bahan, suara) dan src/three/Adonan3D.jsx (bahan jatuh ke mangkuk 3D).

   Tiap bahan:
     nama   = tulisan di kotak rak (pendek supaya muat di HP), ucap = kalimat cadangan bila rekaman belum ada
     jenis  = cara masuk ke mangkuk: telur (dipecah), bubuk (ditabur), cair (dituang), padat (gumpalan jatuh lalu meleleh/lumat),
              butir (potongan kecil yang tetap terlihat di adonan)
     warna  = warna bahan di permukaan adonan sebelum diaduk
     cat    = seberapa kuat bahan mewarnai adonan setelah rata (0 = tidak), mis. pandan hijau, ubi ungu, pewarna merah
     maks   = takaran terbanyak di kartu resep
     butir  = bentuk potongan 3D untuk jenis butir: [bentuk, warna, ukuran]
   Rekaman nama bahan: public/suara/kue-<kunci>.mp3 (naskah di SUARA.md bagian Bikin kue). */
export const BAHAN = {
  tepung: { nama: 'Tepung', ucap: 'Tepung!', jenis: 'bubuk', warna: '#FBF6E8', cat: 0, maks: 3 },
  mentega: { nama: 'Mentega', ucap: 'Mentega!', jenis: 'padat', warna: '#FFD45C', cat: 0.1, maks: 2 },
  susu: { nama: 'Susu', ucap: 'Susu!', jenis: 'cair', warna: '#FDFDFB', cat: 0, maks: 2 },
  gula: { nama: 'Gula', ucap: 'Gula!', jenis: 'bubuk', warna: '#FFFFFF', cat: 0, maks: 2 },
  telur: { nama: 'Telur', ucap: 'Telur!', jenis: 'telur', warna: '#FFC83A', cat: 0.1, maks: 3 },
  pengembang: { nama: 'Pengembang', ucap: 'Pengembang kue!', jenis: 'bubuk', warna: '#FFFFFF', cat: 0, maks: 1 },
  vanili: { nama: 'Vanili', ucap: 'Vanili!', jenis: 'cair', warna: '#B9874E', cat: 0.04, maks: 1 },
  coklat: { nama: 'Coklat', ucap: 'Coklat bubuk!', jenis: 'bubuk', warna: '#6B3E22', cat: 0.78, maks: 2 },
  garam: { nama: 'Garam', ucap: 'Garam, sedikit saja!', jenis: 'bubuk', warna: '#F4F7FB', cat: 0, maks: 1 },
  // bahan baru (revisi Desember)
  pandan: { nama: 'Pandan', ucap: 'Pandan!', jenis: 'cair', warna: '#3FA34D', cat: 0.68, maks: 1 },
  pisang: { nama: 'Pisang', ucap: 'Pisang!', jenis: 'padat', warna: '#F3DC8A', cat: 0.2, maks: 3 },
  keju: { nama: 'Keju', ucap: 'Keju!', jenis: 'butir', warna: '#FFC93C', cat: 0.12, maks: 2, butir: ['serut', '#FFC93C', 1] },
  krimkeju: { nama: 'Keju krim', ucap: 'Keju krim!', jenis: 'padat', warna: '#FFFBEF', cat: 0.3, maks: 2 },
  wortel: { nama: 'Wortel', ucap: 'Wortel!', jenis: 'butir', warna: '#FF8A2A', cat: 0.18, maks: 2, butir: ['serut', '#FF8A2A', 1] },
  kayumanis: { nama: 'Kayu manis', ucap: 'Kayu manis!', jenis: 'bubuk', warna: '#9A5B2E', cat: 0.22, maks: 1 },
  jahe: { nama: 'Jahe', ucap: 'Jahe!', jenis: 'bubuk', warna: '#D9B26A', cat: 0.12, maks: 1 },
  kacang: { nama: 'Kacang', ucap: 'Kacang!', jenis: 'butir', warna: '#C98E4E', cat: 0, maks: 2, butir: ['kotak', '#D9A066', 1.1] },
  kismis: { nama: 'Kismis', ucap: 'Kismis!', jenis: 'butir', warna: '#5A2E3A', cat: 0, maks: 2, butir: ['bola', '#4A2230', 0.8] },
  bluberi: { nama: 'Bluberi', ucap: 'Bluberi!', jenis: 'butir', warna: '#4B4FB8', cat: 0.05, maks: 2, butir: ['bola', '#3E3F9E', 1.2] },
  stroberi: { nama: 'Stroberi', ucap: 'Stroberi!', jenis: 'butir', warna: '#FF4F5E', cat: 0.22, maks: 2, butir: ['kerucut', '#FF4F5E', 1.3] },
  labu: { nama: 'Labu', ucap: 'Labu kuning!', jenis: 'padat', warna: '#FFA22E', cat: 0.45, maks: 2 },
  kelapa: { nama: 'Kelapa', ucap: 'Kelapa parut!', jenis: 'butir', warna: '#FFFFFF', cat: 0.05, maks: 2, butir: ['serut', '#FFFDF6', 1] },
  santan: { nama: 'Santan', ucap: 'Santan!', jenis: 'cair', warna: '#FFFDF4', cat: 0.06, maks: 2 },
  yogurt: { nama: 'Yogurt', ucap: 'Yogurt!', jenis: 'cair', warna: '#FFFFFF', cat: 0.06, maks: 2 },
  madu: { nama: 'Madu', ucap: 'Madu!', jenis: 'cair', warna: '#F2A51A', cat: 0.2, maks: 2 },
  minyak: { nama: 'Minyak', ucap: 'Minyak!', jenis: 'cair', warna: '#FFE27A', cat: 0.04, maks: 2 },
  matcha: { nama: 'Matcha', ucap: 'Bubuk matcha!', jenis: 'bubuk', warna: '#7DB24A', cat: 0.62, maks: 1 },
  ubi: { nama: 'Ubi ungu', ucap: 'Ubi ungu!', jenis: 'padat', warna: '#7B3FB5', cat: 0.78, maks: 2 },
  nangka: { nama: 'Nangka', ucap: 'Nangka!', jenis: 'butir', warna: '#FFC23A', cat: 0.08, maks: 2, butir: ['kotak', '#FFC23A', 1.3] },
  gulamerah: { nama: 'Gula merah', ucap: 'Gula merah!', jenis: 'bubuk', warna: '#8A4A22', cat: 0.42, maks: 2 },
  lemon: { nama: 'Lemon', ucap: 'Lemon!', jenis: 'cair', warna: '#FFF06A', cat: 0.1, maks: 1 },
  jeruk: { nama: 'Jeruk', ucap: 'Jeruk!', jenis: 'cair', warna: '#FFA41C', cat: 0.22, maks: 1 },
  apel: { nama: 'Apel', ucap: 'Apel!', jenis: 'butir', warna: '#FFF0B8', cat: 0, maks: 2, butir: ['kotak', '#FFF1BE', 1.3] },
  nanas: { nama: 'Nanas', ucap: 'Nanas!', jenis: 'butir', warna: '#FFD23A', cat: 0.05, maks: 2, butir: ['kotak', '#FFD84A', 1.3] },
  kopi: { nama: 'Kopi', ucap: 'Kopi!', jenis: 'cair', warna: '#4A2A18', cat: 0.55, maks: 1 },
  kurma: { nama: 'Kurma', ucap: 'Kurma!', jenis: 'butir', warna: '#7A3E1E', cat: 0.1, maks: 2, butir: ['lonjong', '#6B3418', 1.2] },
  pewarna: { nama: 'Pewarna', ucap: 'Pewarna merah!', jenis: 'cair', warna: '#D7263D', cat: 0.86, maks: 1 },
  tapioka: { nama: 'Tapioka', ucap: 'Tepung tapioka!', jenis: 'bubuk', warna: '#FFFFFF', cat: 0.08, maks: 3 },
  ragi: { nama: 'Ragi', ucap: 'Ragi!', jenis: 'bubuk', warna: '#D8C29A', cat: 0, maks: 1 },
  keping: { nama: 'Choco chip', ucap: 'Keping coklat!', jenis: 'butir', warna: '#4A2614', cat: 0, maks: 2, butir: ['kerucut', '#4A2614', 0.9] },
  oat: { nama: 'Oat', ucap: 'Oat!', jenis: 'bubuk', warna: '#E8D3A2', cat: 0.15, maks: 3 },
  kentang: { nama: 'Kentang', ucap: 'Kentang!', jenis: 'padat', warna: '#F6E6A8', cat: 0.12, maks: 2 },
  skm: { nama: 'Kental manis', ucap: 'Susu kental manis!', jenis: 'cair', warna: '#FFF6DC', cat: 0.1, maks: 2 },
  rempah: { nama: 'Rempah', ucap: 'Bumbu rempah!', jenis: 'bubuk', warna: '#7A4A2A', cat: 0.36, maks: 1 },
  tape: { nama: 'Tape', ucap: 'Tape singkong!', jenis: 'padat', warna: '#FFF3C4', cat: 0.1, maks: 2 },
  jagung: { nama: 'Jagung', ucap: 'Jagung!', jenis: 'butir', warna: '#FFD33D', cat: 0.25, maks: 2, butir: ['bola', '#FFD33D', 1] },
}

/* 100 kue. Format: 'nama | kelompok 1 ; kelompok 2 ; ... | bahan khas'
   Kelompok = urutan memasukkan bahan seperti resep aslinya: biasanya kocok telur + gula (atau mentega + gula) dulu,
   lalu bahan kering (tepung, pengembang, bubuk), lalu bahan basah/rasa (susu, santan, perasa), terakhir tambahan
   (potongan buah, keju, kacang). Muffin dan scone memakai cara muffin/scone: bahan kering dulu, lalu bahan basah.
   Di dalam satu kelompok urutannya diacak tiap main. Bahan khas selalu masuk kartu (bolu pandan selalu pakai pandan).
   Semua kue di sini dipanggang di oven (kue kukus dan kue yang dimasak di wajan tidak dimasukkan, karena adegannya oven). */
const RESEP = [
  'kue mentega kering | mentega gula ; tepung garam |',
  'kue kelapa | telur gula ; kelapa ; vanili | kelapa',
  'kue pisang oat | pisang ; oat ; kismis |',
  'kastengel | mentega keju ; telur ; tepung | keju',
  'lidah kucing | mentega gula ; telur ; tepung vanili |',
  'bolu gulung | telur gula ; tepung ; mentega vanili |',
  'kue sus | mentega susu ; tepung garam ; telur |',
  'kue oat madu | mentega madu ; oat tepung ; kismis | madu oat',
  'kue sagu keju | mentega gula ; telur ; tapioka keju | keju',
  'lapis surabaya | telur gula ; tepung ; mentega coklat | coklat',
  'kue semprit | mentega gula ; telur ; tepung susu vanili |',
  'putri salju | mentega gula ; telur ; tepung kacang vanili | kacang',
  'nastar | mentega gula ; telur ; tepung susu ; nanas | nanas',
  'kue kacang | kacang tepung gula ; minyak garam ; telur | kacang',
  'pai apel | tepung mentega garam ; gula kayumanis ; apel | apel',
  'lapis legit | telur gula ; mentega skm ; tepung rempah | rempah',
  'lapis legit pandan | telur gula ; mentega skm ; tepung pandan | pandan',
  'bika ambon | ragi tapioka ; telur gula ; santan pandan | santan',
  'bolu gula merah | gulamerah telur ; tepung pengembang ; santan minyak | gulamerah',
  'bolu labu kuning | telur gula ; tepung pengembang ; labu minyak | labu',
  'bolu kelapa | telur gula ; tepung pengembang ; santan ; kelapa | kelapa',
  'chiffon kopi | telur gula ; tepung pengembang ; kopi minyak | kopi',
  'brownies pisang | mentega coklat ; gula telur ; pisang ; tepung | pisang coklat',
  'brownies ubi ungu | mentega coklat ; gula telur ; ubi ; tepung | ubi coklat',
  'madeleine | telur gula ; tepung pengembang ; mentega lemon madu | lemon',
  'pai susu | tepung mentega gula ; telur ; susu skm vanili | susu',
  'tart keju | tepung mentega gula ; telur ; krimkeju susu | krimkeju',
  'tart coklat | tepung mentega gula ; telur ; susu coklat | coklat',
  'kue keju panggang | krimkeju gula ; telur ; tepung ; susu vanili lemon | krimkeju',
  'cheesecake jepang | krimkeju mentega susu ; telur ; tepung ; gula lemon | krimkeju',
  'bolu coklat | telur gula ; tepung coklat pengembang ; susu mentega | coklat',
  'bolu pandan | telur gula ; tepung pengembang ; santan pandan mentega | pandan',
  'bolu keju | mentega gula ; telur ; tepung pengembang ; susu keju | keju',
  'bolu jeruk | mentega gula ; telur ; tepung pengembang ; jeruk susu | jeruk',
  'chiffon jeruk | telur gula ; tepung pengembang ; jeruk minyak | jeruk',
  'bolu madu | telur madu gula ; tepung pengembang ; minyak susu | madu',
  'bolu kopi | telur gula ; tepung pengembang ; kopi mentega susu | kopi',
  'bolu matcha | telur gula ; tepung matcha pengembang ; susu mentega | matcha',
  'bolu ubi ungu | telur gula ; tepung pengembang ; ubi susu minyak | ubi',
  'bolu nangka | telur gula ; tepung pengembang ; mentega susu ; nangka | nangka',
  'bolu stroberi | mentega gula ; telur ; tepung pengembang ; susu stroberi | stroberi',
  'bolu yogurt | telur gula ; tepung pengembang ; yogurt minyak lemon | yogurt',
  'kue mentega | mentega gula ; telur ; tepung garam ; vanili susu | mentega',
  'bolu susu | telur gula ; tepung pengembang ; susu skm mentega | susu',
  'bolu jagung | telur gula ; tepung pengembang ; jagung santan minyak | jagung',
  'bolu santan | telur gula ; tepung pengembang ; santan mentega vanili | santan',
  'brownies keju | mentega coklat ; gula telur ; tepung garam ; keju | keju coklat',
  'brownies kacang | mentega coklat ; gula telur ; tepung garam ; kacang | kacang coklat',
  'brownies matcha | mentega gula ; telur ; tepung matcha garam ; keping | matcha',
  'muffin keju | tepung pengembang garam ; telur susu mentega ; keju | keju',
  'muffin stroberi | tepung gula pengembang ; telur yogurt minyak ; stroberi | stroberi',
  'muffin labu | tepung gula pengembang kayumanis ; labu telur minyak | labu',
  'cupcake vanila | mentega gula ; telur ; tepung pengembang ; susu vanili | vanili',
  'cupcake coklat | mentega gula ; telur ; tepung coklat pengembang ; susu | coklat',
  'cupcake pandan | mentega gula ; telur ; tepung pengembang ; santan pandan | pandan',
  'cupcake pisang | mentega gula ; telur ; tepung pengembang ; pisang susu | pisang',
  'cupcake jeruk | mentega gula ; telur ; tepung pengembang ; jeruk yogurt | jeruk',
  'kue kayu manis | mentega gula ; telur ; tepung pengembang kayumanis ; yogurt | kayumanis',
  'bingka labu | telur gula ; labu ; tepung ; santan mentega | labu',
  'bolu zebra | telur gula ; tepung pengembang ; minyak susu vanili coklat | coklat',
  'chiffon coklat | telur gula ; tepung coklat pengembang ; minyak susu | coklat',
  'bolu vanila | telur gula ; tepung pengembang garam ; susu mentega vanili | vanili',
  'chiffon pandan | telur gula ; tepung pengembang garam ; santan pandan minyak | pandan',
  'bolu pisang | mentega gula ; telur ; tepung pengembang kayumanis ; pisang susu | pisang',
  'bolu marmer | mentega gula ; telur ; tepung pengembang ; susu vanili coklat | coklat',
  'bolu tape | telur gula ; tape ; tepung pengembang ; mentega skm | tape',
  'prol tape | telur gula ; tape skm mentega ; tepung ; keju | tape',
  'bolu lemon | mentega gula ; telur ; tepung pengembang garam ; lemon yogurt | lemon',
  'bolu kurma | mentega gulamerah ; telur ; tepung pengembang kayumanis ; kurma susu | kurma',
  'kue apel kayu manis | mentega gula ; telur ; tepung pengembang kayumanis ; susu ; apel | apel kayumanis',
  'bolu nanas | mentega gulamerah ; telur gula ; tepung pengembang ; susu ; nanas | nanas',
  'cheesecake bluberi | krimkeju gula ; telur ; tepung ; yogurt vanili ; bluberi | bluberi',
  'brownies | mentega coklat ; gula telur ; tepung garam ; vanili keping | coklat',
  'muffin bluberi | tepung gula pengembang garam ; telur susu minyak ; bluberi | bluberi',
  'muffin coklat | tepung coklat gula pengembang ; telur susu minyak ; keping | coklat',
  'muffin pisang | pisang ; gula telur minyak ; tepung pengembang kayumanis ; kacang | pisang',
  'muffin apel | tepung gula pengembang kayumanis ; telur susu minyak ; apel | apel',
  'muffin oat | oat susu ; telur madu minyak ; tepung pengembang ; kismis | oat',
  'muffin wortel | tepung gula pengembang kayumanis ; telur minyak ; wortel kismis | wortel',
  'muffin jagung | tepung gula pengembang garam ; telur susu mentega ; jagung | jagung',
  'cupcake stroberi | mentega gula ; telur ; tepung pengembang ; yogurt stroberi vanili | stroberi',
  'pai labu | tepung mentega garam ; labu gula telur ; kayumanis jahe susu | labu',
  'tart stroberi | tepung mentega gula ; telur ; susu vanili ; stroberi | stroberi',
  'bingka kentang | telur gula ; kentang ; tepung ; santan mentega vanili | kentang',
  'kue lumpur | kentang gula ; telur ; tepung ; santan mentega vanili ; kismis | kentang',
  'klappertaart | susu gula tepung ; telur mentega ; kelapa ; kismis kayumanis | kelapa',
  'scone kismis | tepung pengembang gula garam ; mentega ; susu telur ; kismis | kismis',
  'donat panggang | tepung gula pengembang garam ; telur susu mentega vanili |',
  'roti kayu manis | tepung ragi gula ; susu telur mentega ; kayumanis gulamerah | kayumanis',
  'roti pisang | mentega gulamerah ; telur pisang ; tepung pengembang garam ; kacang | pisang',
  'kue jahe | mentega gulamerah madu ; telur ; tepung jahe kayumanis | jahe',
  'bolu jahe | mentega gulamerah ; telur madu ; tepung jahe kayumanis pengembang ; susu | jahe',
  'kue coklat chip | mentega gula gulamerah ; telur vanili ; tepung pengembang garam ; keping | keping',
  'kue oat kismis | mentega gulamerah ; telur vanili ; tepung oat kayumanis pengembang ; kismis | oat kismis',
  'bolu pisang keju | mentega gula ; telur ; tepung pengembang ; pisang susu ; keju | pisang keju',
  'bolu coklat keju | telur gula ; tepung coklat pengembang ; susu mentega ; keju | coklat keju',
  'bolu marmer pandan | mentega gula ; telur ; tepung pengembang ; santan pandan coklat | pandan coklat',
  'kue wortel | telur gula minyak ; tepung pengembang kayumanis garam ; wortel ; kacang kismis | wortel',
  'red velvet | minyak gula ; telur ; tepung coklat pengembang garam ; yogurt pewarna vanili | pewarna',
  'cupcake red velvet | mentega gula ; telur ; tepung coklat garam ; yogurt pewarna vanili | pewarna',
]

const slugOf = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const KUE = RESEP.map((s) => {
  const [nama, g, khas = ''] = s.split('|').map((x) => x.trim())
  const grup = g.split(';').map((x) => x.trim().split(/\s+/))
  return { id: slugOf(nama), nama, grup, khas: khas ? khas.split(/\s+/) : [] }
})

// jumlah jenis bahan dan total takaran tiap level (ronde 1–5); takaran tetap bertambah per level
export const N_JENIS = [3, 3, 4, 5, 6]
export const N_TAKAR = [3, 4, 5, 6, 7]
// bahan yang selalu masuk kartu: bahan pembuka (yang dikocok pertama), bahan utama (tepung, tapioka, oat), dan bahan khas
const UTAMA = ['tepung', 'tapioka', 'oat', 'kelapa']
export const inti = (k) => {
  const semua = k.grup.flat()
  return [...new Set([k.grup[0][0], UTAMA.find((u) => semua.includes(u)), ...k.khas].filter(Boolean))]
}
/* Kumpulan kue per level: kue yang bahannya lebih sedikit di level awal (diurutkan dari jumlah bahan),
   masing-masing 20 kue. Tiap level mengambil 20 kue pertama yang belum terpakai dan bahan wajibnya muat di jatah level itu. */
export const LEVEL = (() => {
  const urut = KUE.map((k, i) => ({ i, n: k.grup.flat().length, w: inti(k).length })).sort((a, b) => a.n - b.n || a.w - b.w || a.i - b.i)
  const pakai = new Set()
  return N_JENIS.map((nj, l) => {
    const isi = urut.filter((x) => !pakai.has(x.i) && (l === 4 || x.w <= nj)).slice(0, 20).map((x) => x.i)
    isi.forEach((i) => pakai.add(i))
    return isi
  })
})()

/* warna adonan setelah rata: adonan polos kuning muda, lalu tiap bahan pewarna mencampurkan warnanya
   (yang paling kuat dicampur terakhir supaya warnanya paling terlihat: red velvet merah, pandan hijau, ubi ungu) */
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const hex = (v) => '#' + v.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('')
export const campur = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)) }
export const ADONAN = '#F2D88A' // adonan polos
export function warnaAdonan(need) {
  return Object.entries(need)
    .filter(([k]) => BAHAN[k]?.cat)
    .sort(([a], [b]) => BAHAN[a].cat - BAHAN[b].cat)
    .reduce((c, [k, n]) => campur(c, BAHAN[k].warna, Math.min(0.92, BAHAN[k].cat * (n > 1 ? 1.12 : 1))), ADONAN)
}
// warna kue matang: kulit atas kecokelatan, sisi sedikit lebih gelap dari adonan mentahnya
export function warnaMatang(mentah) {
  const [r, g, b] = rgb(mentah), terang = (r + g + b) / 765
  return {
    mentah,
    kulit: campur(campur(mentah, '#000000', 0.32), '#9A4E1A', 0.45 * terang),
    sisi: campur(campur(mentah, '#000000', 0.1), '#D08A3A', 0.25 * terang),
  }
}
