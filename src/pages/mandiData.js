/* Data Mandi Bito: aturan urutan mandi + 100 urutan acak (20 per level). Urutannya dibangkitkan dan diperiksa
   dengan skrip (lihat komentar di URUTAN), jadi tidak ada urutan yang tidak masuk akal atau kembar. */

// 13 langkah mandi, ditulis dalam urutan rutinitas yang paling umum
export const LANGKAH = ['lepas', 'sikat', 'kumur', 'muka', 'sampo', 'gayung', 'sabun', 'bilas', 'handuk', 'kering', 'bedak', 'baju', 'sisir']

// langkah yang memakai air (badan, rambut, mulut, atau muka basah)
const AIR = ['sikat', 'kumur', 'muka', 'sampo', 'gayung', 'sabun', 'bilas']

/* Aturan "harus sebelum": [a, b] = kalau a dan b ada di satu urutan, a harus dikerjakan lebih dulu. */
export const SEBELUM = [
  ...LANGKAH.filter((t) => t !== 'lepas').map((t) => ['lepas', t]), // buka baju dulu sebelum apa pun
  ['sikat', 'kumur'], // sikat gigi dulu, baru berkumur
  ['sabun', 'bilas'], // sabunan dulu, baru dibilas
  ['sampo', 'gayung'], // keramas dulu, baru rambutnya dibilas
  ['sampo', 'bilas'],
  ...AIR.flatMap((a) => ['handuk', 'kering', 'bedak', 'baju', 'sisir'].map((b) => [a, b])), // semua yang basah selesai dulu, baru mengeringkan dan berpakaian
  ['handuk', 'kering'], // badan dihanduki dulu, baru rambut dikeringkan
  ['handuk', 'bedak'], // bedak di badan yang sudah kering
  ['handuk', 'baju'],
  ['handuk', 'sisir'],
  ['kering', 'sisir'], // rambut kering dulu, baru disisir
  ['bedak', 'baju'], // bedak dulu, baru pakai baju
]

/* Aturan "butuh": langkah ini hanya masuk akal kalau salah satu langkah di daftarnya juga ada di urutan. */
export const BUTUH = {
  lepas: ['bilas', 'gayung'], // buka baju karena mau mandi (diguyur)
  kumur: ['sikat'], // berkumur sesudah sikat gigi
  sabun: ['bilas'], // sabun harus dibilas pakai shower
  sampo: ['gayung', 'bilas'], // busa sampo harus dibilas
  handuk: ['bilas', 'gayung', 'muka'], // ada yang basah untuk dihanduki
  kering: ['bilas', 'gayung'], // rambut basah untuk dikeringkan
  bedak: ['handuk'], // badan kering dulu
}

// urutan sah? (tanpa kembar, semua langkah dikenal, aturan sebelum dan butuh dipenuhi)
export function sah(seq) {
  if (new Set(seq).size !== seq.length || seq.some((t) => !LANGKAH.includes(t))) return false
  if (SEBELUM.some(([a, b]) => seq.includes(a) && seq.includes(b) && seq.indexOf(a) > seq.indexOf(b))) return false
  if (Object.entries(BUTUH).some(([t, alt]) => seq.includes(t) && !alt.some((a) => seq.includes(a)))) return false
  // pakai baju sesudah diguyur air harus dihanduki dulu
  if (seq.includes('baju') && (seq.includes('bilas') || seq.includes('gayung')) && !seq.includes('handuk')) return false
  return true
}

// boleh dikerjakan sekarang? semua langkah yang harus sebelumnya (dan ada di urutan ini) sudah selesai.
// Dipakai mode "Susun sendiri": urutan lain yang juga benar ikut diterima, mis. cuci muka sebelum sikat gigi.
export const boleh = (tool, used, seq) => seq.includes(tool) && !used.includes(tool)
  && SEBELUM.every(([a, b]) => b !== tool || !seq.includes(a) || used.includes(a))

/* 100 urutan: level 1-5 berisi 3, 4, 5, 6, 7 langkah, masing-masing 20 urutan berbeda.
   Dibangkitkan dan diperiksa dengan sah() oleh skrip /tmp/mandi/gen.mjs (acak bertingkat, langkah yang jarang muncul diutamakan). */
// URUTAN-MULAI
export const URUTAN = [
  // level 1: 3 langkah
  [
    ['sikat', 'kumur', 'baju'],
    ['sabun', 'bilas', 'kering'],
    ['lepas', 'gayung', 'handuk'],
    ['muka', 'bilas', 'sisir'],
    ['muka', 'handuk', 'bedak'],
    ['sampo', 'gayung', 'sisir'],
    ['sampo', 'gayung', 'kering'],
    ['sikat', 'muka', 'baju'],
    ['lepas', 'sabun', 'bilas'],
    ['sikat', 'kumur', 'sisir'],
    ['gayung', 'handuk', 'bedak'],
    ['sabun', 'sampo', 'bilas'],
    ['lepas', 'bilas', 'kering'],
    ['muka', 'handuk', 'baju'],
    ['sikat', 'kumur', 'muka'],
    ['lepas', 'sampo', 'gayung'],
    ['sikat', 'baju', 'sisir'],
    ['bilas', 'handuk', 'bedak'],
    ['lepas', 'gayung', 'kering'],
    ['sabun', 'bilas', 'sisir'],
  ],
  // level 2: 4 langkah
  [
    ['lepas', 'muka', 'bilas', 'gayung'],
    ['sikat', 'kumur', 'baju', 'sisir'],
    ['sabun', 'bilas', 'handuk', 'bedak'],
    ['muka', 'sampo', 'gayung', 'kering'],
    ['lepas', 'bilas', 'kering', 'sisir'],
    ['sampo', 'gayung', 'handuk', 'baju'],
    ['sikat', 'kumur', 'sabun', 'bilas'],
    ['muka', 'handuk', 'bedak', 'baju'],
    ['sampo', 'gayung', 'kering', 'sisir'],
    ['lepas', 'sikat', 'kumur', 'gayung'],
    ['sikat', 'muka', 'handuk', 'bedak'],
    ['lepas', 'sabun', 'bilas', 'sisir'],
    ['sampo', 'sabun', 'bilas', 'kering'],
    ['sikat', 'kumur', 'muka', 'baju'],
    ['gayung', 'handuk', 'kering', 'bedak'],
    ['lepas', 'sampo', 'gayung', 'sisir'],
    ['bilas', 'handuk', 'bedak', 'baju'],
    ['sikat', 'kumur', 'muka', 'sisir'],
    ['lepas', 'sabun', 'sampo', 'bilas'],
    ['gayung', 'handuk', 'kering', 'baju'],
  ],
  // level 3: 5 langkah
  [
    ['muka', 'sikat', 'kumur', 'handuk', 'baju'],
    ['lepas', 'sabun', 'bilas', 'kering', 'sisir'],
    ['sampo', 'gayung', 'handuk', 'kering', 'bedak'],
    ['lepas', 'sikat', 'kumur', 'bilas', 'sisir'],
    ['muka', 'sampo', 'gayung', 'handuk', 'baju'],
    ['sabun', 'bilas', 'handuk', 'bedak', 'baju'],
    ['lepas', 'muka', 'gayung', 'kering', 'sisir'],
    ['sikat', 'kumur', 'sampo', 'sabun', 'bilas'],
    ['sampo', 'gayung', 'handuk', 'sisir', 'bedak'],
    ['lepas', 'sabun', 'sikat', 'kumur', 'bilas'],
    ['muka', 'gayung', 'handuk', 'kering', 'bedak'],
    ['sikat', 'muka', 'handuk', 'bedak', 'baju'],
    ['sampo', 'sabun', 'bilas', 'kering', 'sisir'],
    ['lepas', 'sikat', 'kumur', 'sampo', 'gayung'],
    ['lepas', 'muka', 'sabun', 'bilas', 'kering'],
    ['sikat', 'kumur', 'gayung', 'handuk', 'baju'],
    ['lepas', 'sampo', 'bilas', 'kering', 'sisir'],
    ['muka', 'bilas', 'handuk', 'bedak', 'baju'],
    ['sampo', 'sikat', 'kumur', 'gayung', 'sisir'],
    ['bilas', 'handuk', 'kering', 'bedak', 'baju'],
  ],
  // level 4: 6 langkah
  [
    ['lepas', 'sampo', 'sabun', 'bilas', 'kering', 'sisir'],
    ['sikat', 'kumur', 'muka', 'handuk', 'bedak', 'baju'],
    ['sampo', 'gayung', 'sabun', 'bilas', 'handuk', 'baju'],
    ['lepas', 'sikat', 'muka', 'gayung', 'kering', 'sisir'],
    ['lepas', 'sikat', 'kumur', 'gayung', 'handuk', 'bedak'],
    ['muka', 'bilas', 'handuk', 'baju', 'kering', 'sisir'],
    ['sikat', 'kumur', 'sampo', 'sabun', 'bilas', 'sisir'],
    ['muka', 'sampo', 'gayung', 'handuk', 'bedak', 'baju'],
    ['lepas', 'sikat', 'kumur', 'sabun', 'bilas', 'kering'],
    ['lepas', 'gayung', 'handuk', 'kering', 'bedak', 'sisir'],
    ['lepas', 'sikat', 'kumur', 'muka', 'sabun', 'bilas'],
    ['sampo', 'bilas', 'handuk', 'kering', 'bedak', 'baju'],
    ['muka', 'sampo', 'gayung', 'sabun', 'bilas', 'sisir'],
    ['lepas', 'sikat', 'gayung', 'handuk', 'bedak', 'baju'],
    ['muka', 'sikat', 'kumur', 'gayung', 'kering', 'sisir'],
    ['lepas', 'sabun', 'bilas', 'handuk', 'bedak', 'baju'],
    ['sikat', 'kumur', 'sampo', 'muka', 'gayung', 'kering'],
    ['sabun', 'bilas', 'handuk', 'bedak', 'baju', 'sisir'],
    ['sikat', 'kumur', 'sampo', 'gayung', 'kering', 'sisir'],
    ['sampo', 'sabun', 'bilas', 'handuk', 'bedak', 'baju'],
  ],
  // level 5: 7 langkah
  [
    ['lepas', 'muka', 'sampo', 'gayung', 'handuk', 'kering', 'sisir'],
    ['sabun', 'sikat', 'kumur', 'bilas', 'handuk', 'bedak', 'baju'],
    ['lepas', 'sikat', 'kumur', 'sabun', 'bilas', 'kering', 'sisir'],
    ['sampo', 'muka', 'gayung', 'handuk', 'kering', 'bedak', 'baju'],
    ['lepas', 'sikat', 'muka', 'sampo', 'sabun', 'bilas', 'sisir'],
    ['sikat', 'kumur', 'gayung', 'handuk', 'bedak', 'baju', 'sisir'],
    ['lepas', 'muka', 'sabun', 'sampo', 'gayung', 'bilas', 'kering'],
    ['sikat', 'kumur', 'gayung', 'handuk', 'kering', 'bedak', 'baju'],
    ['lepas', 'muka', 'sabun', 'bilas', 'handuk', 'baju', 'sisir'],
    ['sikat', 'kumur', 'muka', 'sampo', 'gayung', 'handuk', 'bedak'],
    ['lepas', 'sampo', 'sikat', 'kumur', 'bilas', 'kering', 'sisir'],
    ['gayung', 'sabun', 'bilas', 'handuk', 'bedak', 'baju', 'sisir'],
    ['lepas', 'muka', 'sabun', 'sampo', 'bilas', 'kering', 'sisir'],
    ['sikat', 'kumur', 'muka', 'gayung', 'handuk', 'bedak', 'baju'],
    ['lepas', 'sampo', 'sabun', 'bilas', 'handuk', 'kering', 'baju'],
    ['sikat', 'kumur', 'sampo', 'sabun', 'bilas', 'kering', 'sisir'],
    ['lepas', 'sikat', 'kumur', 'gayung', 'handuk', 'bedak', 'baju'],
    ['lepas', 'sampo', 'sikat', 'kumur', 'muka', 'gayung', 'kering'],
    ['muka', 'sabun', 'sampo', 'bilas', 'handuk', 'bedak', 'baju'],
    ['lepas', 'gayung', 'handuk', 'kering', 'bedak', 'baju', 'sisir'],
  ],
]
// URUTAN-SELESAI
