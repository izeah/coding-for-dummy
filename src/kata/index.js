import hewan from './hewan.js'
import angkasa from './angkasa.js'

/* Kategori game Kenal kata. Tiap kategori 100 kata.
   kalimat(item) = apa yang diucapkan saat gambar muncul; tanya(item) = soal di mode Cari. */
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
]

// benda tujuan Bito di Pengulangan > Ulangi langkah (gambarnya ikut disalin scripts/kata-gambar.mjs), diacak tiap ronde
export const BENDA = ['🍎', '⭐', '🎈', '🍓', '🦋', '🍌', '🧸', '🍪', '🌸', '🚗', '🐣', '🍩']

export const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1)

// nama file gambar: kode Unicode emoji tanpa variation selector (FE0F), digabung "-", mis. 🐻‍❄️ → 1f43b-200d-2744
export const kode = (emoji) => [...emoji].map((c) => c.codePointAt(0)).filter((c) => c !== 0xfe0f).map((c) => c.toString(16)).join('-')

/* Randomizer: kartu dikocok seperti setumpuk kartu. Semua 100 kata keluar dulu sebelum ada yang terulang,
   dan tumpukannya disimpan di localStorage, jadi besok si kecil melanjutkan kata yang belum dilihat. */
export function tumpukan(id, n) {
  const key = `cfd-kata-${id}`
  let st
  try { st = JSON.parse(localStorage.getItem(key)) } catch { st = null }
  const kocok = (last) => {
    const a = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - 0.5)
    if (a[0] === last && n > 1) [a[0], a[1]] = [a[1], a[0]] // jangan mengulang kata terakhir tepat di awal tumpukan baru
    return a
  }
  if (!st || st.order?.length !== n) st = { order: kocok(), at: 0 }
  const save = () => localStorage.setItem(key, JSON.stringify(st))
  return {
    get now() { return st.order[st.at] },
    get pos() { return st.at },
    next() { st.at++; if (st.at >= n) st = { order: kocok(st.order[n - 1]), at: 0 }; save(); return st.order[st.at] },
    prev() { st.at = Math.max(0, st.at - 1); save(); return st.order[st.at] },
    acak() { st = { order: kocok(st.order[st.at]), at: 0 }; save(); return st.order[0] },
  }
}
