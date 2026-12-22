import { motion, useAnimationFrame, useMotionValue, useTransform } from 'framer-motion'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Burst, GameShell, SHAKE, SPARK, idle, pick, preload, say, sfx, shuffle, teks, usePasLayar } from '../ui.jsx'
import { sleep } from './Robot.jsx'
import { tumpukan } from '../kata/util.js'
import { BAHAN, KUE, LEVEL, N_JENIS, N_TAKAR, inti, warnaAdonan, warnaMatang } from './kueData.js'

const Kue3D = lazy(() => import('../three/Kue3D.jsx')) // kue 3D setelah keluar oven (Three.js dimuat terpisah)
const Panggang3D = lazy(() => import('../three/Panggang3D.jsx')) // adonan dituang ke loyang, lalu loyang masuk oven (3D)
const Adonan3D = lazy(() => import('../three/Adonan3D.jsx')) // mangkuk 3D: bahan masuk dan diaduk, kamera bisa diputar

const INK = '#1B2346'
const CREAM = '#FFF3D6'
const FB = { transformBox: 'fill-box', transformOrigin: 'center' } // skala SVG dari titik tengahnya sendiri

// nama bahan di rak dan kartu dari kueData.js (44 bahan); ucapan cadangan bila rekaman kue-<bahan>.mp3 belum ada
const ING = Object.fromEntries(Object.entries(BAHAN).map(([k, b]) => [k, b.nama]))
teks({ ...Object.fromEntries(Object.entries(BAHAN).map(([k, b]) => [`kue-${k}`, b.ucap])), 'kue-beri': 'Beri!', 'kue-kiwi': 'Kiwi!', 'kue-permen': 'Permen!', 'kue-urut': 'Ikuti urutan di kartu, ya.' })
const KRIM = { pink: ['#FF9EC4', 'merah muda'], putih: ['#FFFFFF', 'putih'], coklat: ['#8A5A3C', 'coklat'], mint: ['#8FE3C8', 'hijau muda'] }
const TOP = { stroberi: 'Stroberi', ceri: 'Ceri', bintang: 'Bintang', beri: 'Beri', kiwi: 'Kiwi', permen: 'Permen' }
const SHAPES = ['bulat', 'kotak', 'hati', 'bintang', 'bunga']

/* Resep = langkah + masukan. Tiap ronde memakai satu dari 100 kue sungguhan di kueData.js (bolu pandan, nastar,
   brownies, red velvet, ...). Kue tiap level diambil dari kumpulan level itu seperti setumpuk kartu yang dikocok
   (tersimpan di localStorage): semua kue di level itu keluar dulu sebelum ada yang terulang.
   Bahan, takaran, dan urutan memasukkan bahan diacak tiap main tapi tetap mengikuti kelompok resep aslinya
   (kocok telur + gula/mentega → bahan kering → bahan basah → potongan buah/keju); bahan khas kue selalu ada.
   Makin ke belakang bahannya makin banyak (3 → 6 jenis, total 3 → 7 takaran). */
const URUT = true // bahan wajib dimasukkan sesuai urutan kartu (seperti resep sungguhan)
function buatResep(round, bebas) {
  const nJenis = N_JENIS[round]
  let kue = KUE[pick(KUE.length) - 1] // hias bebas: kuenya hanya untuk bentuk dan warna
  if (!bebas) {
    const tum = tumpukan(`kue-level-${round + 1}`, LEVEL[round].length)
    kue = KUE[LEVEL[round][tum.now]]
    tum.next() // ronde berikutnya di level ini memakai kue lain
  }
  const semua = kue.grup.flat()
  const wajib = inti(kue)
  // sisa jatah bahan diisi acak, telur lalu gula didahulukan (hampir semua kue memakainya)
  const mutu = (k) => (k === 'telur' ? 2 : k === 'gula' ? 1 : 0)
  const lain = shuffle(semua.filter((k) => !wajib.includes(k))).sort((x, y) => mutu(y) - mutu(x))
  const pilih = new Set([...wajib, ...lain].slice(0, Math.max(nJenis, wajib.length)))
  const urut = kue.grup.flatMap((g) => shuffle(g)).filter((k) => pilih.has(k))
  const total = Math.max(N_TAKAR[round], urut.length)
  const need = Object.fromEntries(urut.map((k) => [k, 1]))
  let sisa = total - urut.length
  for (let t = 0; sisa > 0 && t < 60; t++) { const k = urut[pick(urut.length) - 1]; if (need[k] < BAHAN[k].maks) { need[k]++; sisa-- } }
  const mentah = warnaAdonan(need)
  return {
    id: kue.id, nama: kue.nama, need, urut,
    warna: warnaMatang(mentah), // warna adonan, kulit, dan sisi kue matang (pandan hijau, red velvet merah, ...)
    shape: SHAPES[pick(SHAPES.length) - 1],
    krim: Object.keys(KRIM)[pick(4) - 1],
    top: Object.keys(TOP)[pick(6) - 1],
    n: 2 + pick(2), // 3 atau 4 hiasan
  }
}
// hias bebas: kue sudah matang; ronde makin ke belakang pilihan krim dan hiasannya makin banyak
const BEBAS = [{ nk: 2, nt: 3 }, { nk: 3, nt: 3 }, { nk: 3, nt: 4 }, { nk: 4, nt: 5 }, { nk: 4, nt: 6 }]
const SLOT = [[40, 49], [60, 49], [50, 64], [50, 54], [34, 62], [66, 62], [50, 40]] // letak hiasan di kue
// efek suara tiap aksi (public/sfx); tunda = ms sampai bunyinya cocok dengan gerakan (telur retak saat menyentuh tepi mangkuk)
const FXS = {
  telur: ['kue-telur-pecah', 550], tepung: ['kue-tepung', 500], susu: ['kue-tuang', 600], mentega: ['kue-mentega', 450], gula: ['kue-gula', 500],
  pengembang: ['kue-tepung', 500], coklat: ['kue-tepung', 500], garam: ['kue-gula', 500], vanili: ['kue-tuang', 650],
}
// bahan baru memakai efek sesuai cara masuknya
const FXJ = { telur: ['kue-telur-pecah', 550], bubuk: ['kue-tepung', 500], cair: ['kue-tuang', 600], padat: ['kue-mentega', 450], butir: ['kue-gula', 500] }
const fxOf = (k) => FXS[k] ?? FXJ[BAHAN[k]?.jenis] ?? FXJ.bubuk
const FX = ['kue-telur-pecah', 'kue-tepung', 'kue-tuang', 'kue-mentega', 'kue-gula', 'kue-aduk', 'kue-oven-nyala', 'kue-oven-ting', 'kue-krim', 'kue-topping', 'kue-tarik-loyang']
const STIR_SEC = 3.2 // lama mengaduk sampai rata (detik)

/* ---------- bentuk loyang/kue (viewBox 100, pusat 50,54) ---------- */
const STAR = 'M' + Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 22 : 46, a = -Math.PI / 2 + (i * Math.PI) / 5
  return `${(50 + r * Math.cos(a)).toFixed(1)} ${(54 + r * Math.sin(a)).toFixed(1)}`
}).join('L') + 'Z'
const HEART = 'M50 92C14 66 8 42 14 30C22 14 44 16 50 36C56 16 78 14 86 30C92 42 86 66 50 92Z'

function Sh({ s, scale = 1, fill }) {
  let body
  if (s === 'bulat') body = <circle cx="50" cy="54" r="40" fill={fill} />
  else if (s === 'kotak') body = <rect x="10" y="14" width="80" height="80" rx="14" fill={fill} />
  else if (s === 'bunga') {
    body = (
      <g fill={fill}>
        <circle cx="50" cy="54" r="29" />
        {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={50 + 28 * Math.cos((i * Math.PI) / 4)} cy={54 + 28 * Math.sin((i * Math.PI) / 4)} r="15" />)}
      </g>
    )
  } else body = <path d={s === 'hati' ? HEART : STAR} fill={fill} stroke={fill} strokeWidth={s === 'bintang' ? 7 : 0} strokeLinejoin="round" />
  return <g transform={`translate(50 54) scale(${scale}) translate(-50 -54)`}>{body}</g>
}

/* bahan baru (revisi Desember): gambar datar bergaya sama, viewBox 100 */
const Botol = ({ c, tutup = '#1B2346', label = '#FFF3D6', children }) => (
  <>
    <rect x="43" y="12" width="14" height="14" rx="3" fill={tutup} />
    <path d="M36 34Q36 26 44 26H56Q64 26 64 34V86Q64 92 58 92H42Q36 92 36 86Z" fill={c} />
    <rect x="36" y="50" width="28" height="24" fill={label} />
    {children}
  </>
)
const Kantong = ({ c, lipat, children }) => (
  <>
    <path d="M26 34Q22 70 26 86Q28 92 36 92H64Q72 92 74 86Q78 70 74 34Z" fill={c} />
    <path d="M30 34Q50 44 70 34L68 24Q50 32 32 24Z" fill={lipat} />
    {children}
  </>
)
const Kaleng = ({ c, tutup, label = '#FFF3D6', children }) => (
  <>
    <rect x="24" y="32" width="52" height="58" rx="8" fill={c} />
    <ellipse cx="50" cy="32" rx="26" ry="8" fill={tutup} />
    <rect x="24" y="50" width="52" height="24" fill={label} />
    {children}
  </>
)
const BARU = {
  pandan: <Botol c="#2E8B3E" tutup="#1B2346"><path d="M42 70Q46 54 58 52Q56 66 42 70Z" fill="#3FA34D" /><path d="M43 69L56 54" stroke="#1F6B2C" strokeWidth="1.6" /></Botol>,
  minyak: <Botol c="#FFE27A" tutup="#FF8A2A"><path d="M50 54Q57 64 50 70Q43 64 50 54Z" fill="#FFC23A" /></Botol>,
  pewarna: (
    <>
      <path d="M44 14Q44 8 50 8Q56 8 56 14V30H44Z" fill="#1B2346" />
      <rect x="40" y="28" width="20" height="8" rx="3" fill="#FFF3D6" />
      <path d="M34 42Q34 36 40 36H60Q66 36 66 42V86Q66 92 60 92H40Q34 92 34 86Z" fill="#D7263D" />
      <rect x="34" y="56" width="32" height="18" fill="#FFF3D6" />
      <path d="M50 58Q55 65 50 70Q45 65 50 58Z" fill="#D7263D" />
    </>
  ),
  santan: (
    <>
      <path d="M28 38L38 16H62L72 38Z" fill="#C6E9C9" />
      <rect x="28" y="34" width="44" height="58" rx="6" fill="#fff" />
      <rect x="28" y="50" width="44" height="28" fill="#5BBF6A" />
      <circle cx="50" cy="64" r="10" fill="#8A5A3C" /><circle cx="50" cy="64" r="6.5" fill="#fff" />
    </>
  ),
  skm: (
    <Kaleng c="#6EC6FF" tutup="#DCE3F5" label="#fff">
      <path d="M50 54Q57 63 50 70Q43 63 50 54Z" fill="#FFF6DC" stroke="#E8D7A8" strokeWidth="2" />
      <ellipse cx="50" cy="32" rx="16" ry="4" fill="#B9C0D9" />
    </Kaleng>
  ),
  yogurt: (
    <>
      <path d="M26 34H74L68 88Q67 92 62 92H38Q33 92 32 88Z" fill="#fff" stroke="#EAD8F0" strokeWidth="2" />
      <rect x="23" y="26" width="54" height="10" rx="4" fill="#FF9EC4" />
      <path d="M30 54H70L68 74H32Z" fill="#FF9EC4" />
      <circle cx="44" cy="64" r="4" fill="#fff" /><circle cx="56" cy="62" r="3" fill="#fff" />
    </>
  ),
  madu: (
    <>
      <path d="M28 40Q28 32 36 32H64Q72 32 72 40V84Q72 92 64 92H36Q28 92 28 84Z" fill="#F2A51A" />
      <rect x="26" y="24" width="48" height="12" rx="5" fill="#8A5A3C" />
      <path d="M34 52Q50 46 66 52V66Q50 72 34 66Z" fill="#FFF3D6" />
      <path d="M44 59l3-3h6l3 3-3 3h-6z" fill="#F2A51A" />
      <path d="M70 26L84 10" stroke="#C98A4B" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="68" cy="30" rx="5" ry="7" fill="#C98A4B" transform="rotate(40 68 30)" />
    </>
  ),
  kopi: (
    <>
      <path d="M40 24Q36 16 42 10M52 24Q48 16 54 10" fill="none" stroke="#C9BB95" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M22 34H70V74Q70 90 54 90H38Q22 90 22 74Z" fill="#fff" stroke="#DCE3F5" strokeWidth="3" />
      <ellipse cx="46" cy="36" rx="22" ry="5" fill="#4A2A18" />
      <path d="M70 44Q84 44 84 56Q84 68 68 68" fill="none" stroke="#fff" strokeWidth="7" />
      <path d="M70 44Q84 44 84 56Q84 68 68 68" fill="none" stroke="#DCE3F5" strokeWidth="2" />
      <rect x="22" y="52" width="48" height="8" fill="#FF6B57" />
    </>
  ),
  lemon: (
    <>
      <path d="M14 56Q20 30 50 28Q80 30 86 56Q80 80 50 82Q20 80 14 56Z" fill="#FFE34A" />
      <circle cx="14" cy="56" r="4" fill="#FFE34A" /><circle cx="86" cy="56" r="4" fill="#E8C82A" />
      <path d="M50 28Q58 14 72 16Q66 30 50 28Z" fill="#5BBF6A" />
      <path d="M28 46Q34 38 44 36" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
    </>
  ),
  jeruk: (
    <>
      <circle cx="50" cy="58" r="32" fill="#FFA41C" />
      <path d="M50 26Q56 12 70 14Q66 28 50 26Z" fill="#5BBF6A" />
      <circle cx="50" cy="28" r="3" fill="#8A5A3C" />
      <path d="M30 48Q34 38 44 34" fill="none" stroke="#FFD08A" strokeWidth="4" strokeLinecap="round" />
      {[[60, 62], [40, 70], [66, 44]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.6" fill="#E8861A" />)}
    </>
  ),
  apel: (
    <>
      <path d="M50 34Q36 24 26 34Q14 48 22 70Q30 90 44 88Q50 86 56 88Q70 90 78 70Q86 48 74 34Q64 24 50 34Z" fill="#FF4F5E" />
      <path d="M50 34Q50 22 54 14" fill="none" stroke="#6B3E22" strokeWidth="4" strokeLinecap="round" />
      <path d="M54 22Q64 12 74 18Q64 28 54 22Z" fill="#5BBF6A" />
      <path d="M30 46Q32 38 40 36" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
    </>
  ),
  nanas: (
    <>
      <path d="M50 30L40 8L48 20L50 4L52 20L60 8Z" fill="#3FA34D" />
      <path d="M34 30Q30 24 40 26L50 34L60 26Q70 24 66 30Z" fill="#2E8B3E" />
      <ellipse cx="50" cy="62" rx="24" ry="30" fill="#FFC23A" />
      <path d="M30 46L66 82M34 76L70 40M28 62L52 88M48 34L72 58M28 54L56 32M44 90L72 66" stroke="#D9902A" strokeWidth="2.5" />
    </>
  ),
  pisang: (
    <>
      <path d="M22 28Q24 74 70 82Q82 82 84 74Q44 70 34 26Z" fill="#FFD84A" />
      <path d="M22 28Q24 74 70 82" fill="none" stroke="#E8B82A" strokeWidth="3" />
      <path d="M22 28L34 26L30 18Z" fill="#6B3E22" />
      <circle cx="84" cy="74" r="3" fill="#6B3E22" />
    </>
  ),
  keju: (
    <>
      <path d="M14 68L84 50V80L14 88Z" fill="#F2B22A" />
      <path d="M14 68L58 30L84 50Z" fill="#FFD45C" />
      <circle cx="56" cy="44" r="5" fill="#F2B22A" /><circle cx="42" cy="78" r="5" fill="#D9902A" /><circle cx="68" cy="70" r="4" fill="#D9902A" />
    </>
  ),
  krimkeju: (
    <>
      <rect x="16" y="40" width="68" height="44" rx="8" fill="#DCE3F5" />
      <rect x="16" y="40" width="68" height="14" rx="7" fill="#C6CEE6" />
      <rect x="28" y="58" width="44" height="18" rx="4" fill="#6EC6FF" />
      <path d="M38 66Q50 58 62 66" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  wortel: (
    <>
      <path d="M36 30Q44 24 56 30L52 88Q50 92 48 88Z" fill="#FF8A2A" transform="rotate(-25 48 60)" />
      <path d="M38 44H48M42 58H50M40 72H48" stroke="#E86A1A" strokeWidth="3" strokeLinecap="round" transform="rotate(-25 48 60)" />
      <path d="M52 26Q50 10 58 6Q58 18 56 26M56 26Q66 12 74 14Q66 24 58 28M50 28Q40 16 42 8Q50 18 54 26" fill="#3FA34D" transform="rotate(-25 48 60)" />
    </>
  ),
  kayumanis: (
    <>
      {[[30, '#9A5B2E'], [46, '#B26E3A'], [62, '#8A4A22']].map(([x, c]) => (
        <g key={x} transform={`rotate(-12 ${x + 6} 56)`}>
          <rect x={x} y="18" width="14" height="72" rx="7" fill={c} />
          <path d={`M${x + 7} 22V86`} stroke="#6B3418" strokeWidth="2" opacity=".6" />
          <ellipse cx={x + 7} cy="20" rx="7" ry="3" fill="#C98A4B" />
        </g>
      ))}
    </>
  ),
  jahe: (
    <>
      <path d="M20 62Q18 46 32 46Q34 34 46 36Q52 26 62 32Q74 30 76 44Q88 50 82 64Q78 76 62 74Q50 82 38 76Q22 76 20 62Z" fill="#D9B26A" />
      <path d="M32 50Q38 56 46 54M56 42Q60 50 68 50M40 68Q50 64 60 68" fill="none" stroke="#B88E44" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  kacang: (
    <>
      {[[34, 46, -30], [62, 58, 20], [40, 74, 60]].map(([x, y, r]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M-14 0Q-14 -11 -5 -9Q0 -4 5 -9Q14 -11 14 0Q14 11 5 9Q0 4 -5 9Q-14 11 -14 0Z" fill="#E2B27A" />
          <path d="M-9 -2H-4M4 2H9" stroke="#B8834A" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
    </>
  ),
  kismis: (
    <>
      {[[36, 54], [52, 48], [66, 56], [44, 66], [60, 70], [50, 80], [30, 70], [72, 72]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="7.5" ry="5.5" fill={i % 2 ? '#5A2E3A' : '#4A2230'} transform={`rotate(${i * 37} ${x} ${y})`} />
      ))}
      <circle cx="49" cy="47" r="1.6" fill="#fff" opacity=".5" />
    </>
  ),
  bluberi: (
    <>
      {[[36, 60], [62, 58], [50, 76]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="15" fill="#4B4FB8" />
          <path d={`M${x - 4} ${y - 10}l4 4 4-4`} fill="none" stroke="#2A2C7A" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx={x - 6} cy={y + 2} r="3" fill="#8C8FE6" opacity=".6" />
        </g>
      ))}
    </>
  ),
  stroberi: (
    <>
      <path d="M50 88Q20 66 22 44Q24 30 38 32Q44 34 50 36Q56 34 62 32Q76 30 78 44Q80 66 50 88Z" fill="#FF4F5E" />
      <path d="M36 30L42 24L50 32L58 24L64 30L58 36L50 32L42 36Z" fill="#3FA34D" />
      {[[38, 46], [50, 50], [62, 46], [44, 62], [56, 62], [50, 74], [34, 56], [66, 56]].map(([x, y]) => <ellipse key={x + y} cx={x} cy={y} rx="1.6" ry="2.4" fill="#FFE08A" />)}
    </>
  ),
  labu: (
    <>
      <ellipse cx="50" cy="62" rx="36" ry="26" fill="#FFA22E" />
      <path d="M38 38Q30 62 38 86M62 38Q70 62 62 86M50 36V88" fill="none" stroke="#E8821A" strokeWidth="4" />
      <path d="M48 38Q46 26 54 20" fill="none" stroke="#5A7A2A" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  kelapa: (
    <>
      <path d="M12 52Q12 86 50 88Q88 86 88 52Z" fill="#8A5A3C" />
      <ellipse cx="50" cy="52" rx="38" ry="12" fill="#6B3E22" />
      <ellipse cx="50" cy="52" rx="32" ry="9" fill="#FFFDF6" />
      <path d="M30 40Q36 26 50 30Q62 22 70 38Q60 44 50 42Q40 46 30 40Z" fill="#fff" />
      {[[40, 34], [54, 30], [62, 36], [46, 40]].map(([x, y]) => <path key={x} d={`M${x} ${y}l5 2`} stroke="#E4E8F0" strokeWidth="2" strokeLinecap="round" />)}
    </>
  ),
  ubi: (
    <>
      <path d="M14 58Q20 36 52 38Q80 40 88 56Q82 76 50 76Q20 76 14 58Z" fill="#7B3FB5" />
      <ellipse cx="78" cy="57" rx="8" ry="13" fill="#B98AE6" />
      <ellipse cx="78" cy="57" rx="5" ry="9" fill="#9A5ED6" />
      <path d="M30 50Q34 46 40 46M50 64H58" stroke="#5A2A8A" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  nangka: (
    <>
      {[[36, 54, -20], [60, 50, 15], [48, 74, 80]].map(([x, y, r]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M-12 0Q-14 -16 0 -18Q14 -16 12 0Q14 16 0 18Q-14 16 -12 0Z" fill="#FFC23A" />
          <path d="M-6 -6Q0 -12 6 -6" fill="none" stroke="#E8A21A" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
    </>
  ),
  gulamerah: (
    <>
      {[[50, 76], [34, 54], [66, 54]].map(([x, y]) => (
        <g key={x + y}>
          <path d={`M${x - 16} ${y - 6}V${y + 8}Q${x} ${y + 16} ${x + 16} ${y + 8}V${y - 6}Z`} fill="#6B3418" />
          <ellipse cx={x} cy={y - 6} rx="16" ry="7" fill="#8A4A22" />
          <ellipse cx={x - 4} cy={y - 7} rx="5" ry="2" fill="#B26E3A" />
        </g>
      ))}
    </>
  ),
  kurma: (
    <>
      {[[34, 60, -30], [56, 52, 10], [52, 76, 70]].map(([x, y, r]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
          <ellipse rx="18" ry="10" fill="#7A3E1E" />
          <path d="M-12 -2Q0 -7 12 -2" fill="none" stroke="#5A2A12" strokeWidth="2" />
          <ellipse cx="-6" cy="-4" rx="5" ry="2" fill="#A8603A" />
        </g>
      ))}
    </>
  ),
  matcha: (
    <Kaleng c="#5E9A3A" tutup="#7DB24A" label="#FFF3D6">
      <path d="M40 68Q42 54 58 54Q56 68 40 68Z" fill="#7DB24A" /><path d="M41 67L55 56" stroke="#3E6E22" strokeWidth="1.6" />
    </Kaleng>
  ),
  tapioka: (
    <Kantong c="#F4F7FB" lipat="#B9C0D9">
      <circle cx="50" cy="62" r="14" fill="#6EC6FF" />
      <path d="M42 66Q50 50 58 58" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </Kantong>
  ),
  oat: (
    <>
      <path d="M14 52Q14 86 50 88Q86 86 86 52Z" fill="#FF6B57" />
      <ellipse cx="50" cy="52" rx="36" ry="10" fill="#E8D3A2" />
      {[[34, 46], [46, 42], [58, 46], [66, 50], [40, 52], [54, 52], [28, 52], [70, 44]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="5" ry="3" fill={i % 2 ? '#F4E2B8' : '#D9BE84'} transform={`rotate(${i * 30} ${x} ${y})`} />
      ))}
    </>
  ),
  ragi: (
    <>
      <rect x="26" y="24" width="48" height="66" rx="6" fill="#FFD45C" />
      <path d="M26 30H74" stroke="#E8B82A" strokeWidth="4" strokeDasharray="4 3" />
      <circle cx="50" cy="60" r="14" fill="#FFF3D6" />
      {[[45, 56], [54, 58], [48, 65], [56, 66], [44, 62]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="2.4" fill="#C9A86A" />)}
    </>
  ),
  keping: (
    <>
      {[[30, 66], [50, 62], [70, 66], [40, 80], [60, 80], [50, 46], [36, 48], [64, 48]].map(([x, y], i) => (
        <path key={i} d={`M${x - 9} ${y + 6}Q${x - 6} ${y - 8} ${x} ${y - 10}Q${x + 6} ${y - 8} ${x + 9} ${y + 6}Z`} fill={i % 2 ? '#4A2614' : '#5A3218'} />
      ))}
    </>
  ),
  kentang: (
    <>
      <path d="M16 56Q18 34 46 32Q78 30 84 52Q88 74 56 78Q20 82 16 56Z" fill="#D9B27A" />
      {[[34, 46], [62, 44], [50, 62], [70, 62], [30, 64]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="2.6" ry="1.8" fill="#A8803E" />)}
    </>
  ),
  rempah: (
    <>
      <rect x="30" y="30" width="40" height="62" rx="8" fill="#F4F7FB" stroke="#DCE3F5" strokeWidth="3" />
      <rect x="28" y="20" width="44" height="14" rx="5" fill="#FF6B57" />
      <rect x="32" y="50" width="36" height="38" rx="4" fill="#7A4A2A" />
      {[[40, 60, '#C98A4B'], [52, 66, '#3A2A1C'], [60, 58, '#D9B26A'], [44, 76, '#8A4A22'], [58, 78, '#C98A4B']].map(([x, y, c]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill={c} />)}
    </>
  ),
  tape: (
    <>
      <path d="M10 70Q30 40 70 44Q86 46 92 60Q60 84 10 70Z" fill="#3FA34D" />
      <path d="M14 69Q50 62 90 58" fill="none" stroke="#2E8B3E" strokeWidth="2.5" />
      {[[36, 56, -10], [58, 52, 8], [48, 66, -4]].map(([x, y, r]) => <rect key={x} x={x - 12} y={y - 6} width="24" height="12" rx="6" fill="#FFF3C4" stroke="#EAD08C" strokeWidth="2" transform={`rotate(${r} ${x} ${y})`} />)}
    </>
  ),
  jagung: (
    <>
      <path d="M50 14Q68 20 66 54Q64 86 50 90Q36 86 34 54Q32 20 50 14Z" fill="#FFD33D" />
      {[22, 32, 42, 52, 62, 72, 82].map((y) => <path key={y} d={`M38 ${y}H62`} stroke="#E8B82A" strokeWidth="2" />)}
      {[42, 50, 58].map((x) => <path key={x} d={`M${x} 18V88`} stroke="#E8B82A" strokeWidth="2" />)}
      <path d="M34 54Q22 70 30 92Q44 86 46 66ZM66 54Q78 70 70 92Q56 86 54 66Z" fill="#5BBF6A" />
    </>
  ),
}

/* ---------- gambar bahan (viewBox 100), bergaya Bito: warna datar, bulat ---------- */
function IngArt({ k }) {
  if (BARU[k]) return BARU[k]
  if (k === 'tepung') return (
    <>
      <path d="M26 34Q22 70 26 86Q28 92 36 92H64Q72 92 74 86Q78 70 74 34Z" fill="#F4EEDD" />
      <path d="M32 26Q50 12 68 26" fill="none" stroke="#C9BB95" strokeWidth="6" strokeLinecap="round" />
      <path d="M30 34Q50 44 70 34L68 26Q50 34 32 26Z" fill="#D9CDAF" />
      <circle cx="50" cy="62" r="14" fill="#FFD45C" />
      <path d="M50 70V54M50 62Q44 58 44 54M50 62Q56 58 56 54" fill="none" stroke="#C9A22E" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="31" cy="82" r="3" fill="#fff" />
      <circle cx="70" cy="80" r="2.5" fill="#fff" />
    </>
  )
  if (k === 'pengembang') return ( // kaleng baking powder
    <>
      <rect x="28" y="26" width="44" height="66" rx="8" fill="#FF6B57" />
      <rect x="26" y="20" width="48" height="12" rx="5" fill="#E7ECFA" />
      <rect x="28" y="44" width="44" height="28" fill="#FFF3D6" />
      <path d="M38 64Q44 48 50 56Q56 48 62 64Z" fill="#F6E3A8" />
      <circle cx="44" cy="52" r="2.5" fill="#fff" /><circle cx="56" cy="50" r="2" fill="#fff" /><circle cx="50" cy="46" r="1.6" fill="#fff" />
    </>
  )
  if (k === 'vanili') return ( // botol kecil vanili + polong
    <>
      <rect x="44" y="14" width="12" height="16" rx="3" fill="#1B2346" />
      <path d="M38 34Q38 28 44 28H56Q62 28 62 34V86Q62 92 56 92H44Q38 92 38 86Z" fill="#8A5A3C" />
      <rect x="38" y="48" width="24" height="26" fill="#FFF3D6" />
      <path d="M50 54Q56 60 50 68Q44 60 50 54Z" fill="#FFD45C" />
      <path d="M64 88Q76 60 70 30" fill="none" stroke="#3A2A1C" strokeWidth="5" strokeLinecap="round" />
    </>
  )
  if (k === 'coklat') return ( // kaleng coklat bubuk
    <>
      <rect x="24" y="34" width="52" height="56" rx="8" fill="#6B3E22" />
      <ellipse cx="50" cy="34" rx="26" ry="8" fill="#8A5A3C" />
      <path d="M32 34Q50 10 68 34Z" fill="#5A3218" />
      <rect x="24" y="52" width="52" height="18" fill="#FFF3D6" />
      <path d="M36 61H64" stroke="#6B3E22" strokeWidth="5" strokeLinecap="round" />
    </>
  )
  if (k === 'garam') return ( // tempat garam berlubang
    <>
      <path d="M32 40Q32 30 40 30H60Q68 30 68 40V86Q68 92 60 92H40Q32 92 32 86Z" fill="#EAF6FF" stroke="#BFE8FF" strokeWidth="3" />
      <path d="M34 30Q34 16 50 16Q66 16 66 30Z" fill="#B9C0D9" />
      {[[44, 22], [50, 20], [56, 22], [47, 26], [53, 26]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="1.6" fill="#1B2346" />)}
      <rect x="36" y="62" width="28" height="24" rx="4" fill="#fff" />
    </>
  )
  if (k === 'mentega') return (
    <>
      <rect x="14" y="38" width="72" height="46" rx="10" fill="#FFD45C" />
      <rect x="14" y="38" width="72" height="16" rx="8" fill="#FFF0A0" />
      <rect x="14" y="60" width="72" height="24" rx="8" fill="#DCE3F5" />
      <rect x="14" y="68" width="72" height="5" fill="#8C6BFF" />
    </>
  )
  if (k === 'susu') return (
    <>
      <path d="M28 38L38 16H62L72 38Z" fill="#BFE8FF" />
      <rect x="28" y="34" width="44" height="58" rx="6" fill="#fff" />
      <rect x="28" y="50" width="44" height="28" fill="#6EC6FF" />
      <path d="M50 54Q57 64 50 70Q43 64 50 54Z" fill="#fff" />
    </>
  )
  if (k === 'gula') return (
    <>
      <rect x="24" y="30" width="52" height="62" rx="14" fill="#EAF6FF" />
      {[[32, 66], [52, 66], [42, 48]].map(([x, y]) => <rect key={x + y} x={x} y={y} width="17" height="17" rx="4" fill="#fff" stroke="#BFE8FF" strokeWidth="3" />)}
      <rect x="22" y="20" width="56" height="14" rx="7" fill="#FF6B57" />
      <path d="M32 40Q30 62 34 80" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".8" />
    </>
  )
  return ( // telur
    <>
      <ellipse cx="50" cy="56" rx="26" ry="34" fill="#FBEAB8" stroke="#EAD08C" strokeWidth="3" />
      <path d="M36 42Q40 32 48 29" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".8" />
      <circle cx="58" cy="66" r="2.5" fill="#EAD08C" />
      <circle cx="44" cy="76" r="2" fill="#EAD08C" />
      <circle cx="62" cy="48" r="2" fill="#EAD08C" />
    </>
  )
}
const Ing = ({ k, className }) => <svg viewBox="0 0 100 100" className={className} aria-hidden="true"><IngArt k={k} /></svg>

/* ---------- hiasan (digambar di sekitar 0,0, selebar ±10) ---------- */
function TopArt({ t }) {
  if (t === 'stroberi') return (
    <>
      <path d="M0 9C-9 4 -9 -4 -6 -6Q0 -8 6 -6C9 -4 9 4 0 9Z" fill="#FF4F5E" />
      <path d="M-5 -6Q0 -12 5 -6Q0 -8 -5 -6Z" fill="#1F9D74" />
      {[[-3, -1], [3, -1], [0, 3], [-2, 5]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r=".9" fill="#FFE79A" />)}
    </>
  )
  if (t === 'ceri') return (
    <>
      <path d="M-4 3Q-2 -8 5 -9M4 4Q4 -4 5 -9" fill="none" stroke="#1F9D74" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="-4" cy="4" r="5" fill="#D6264A" />
      <circle cx="4" cy="5" r="5" fill="#E8365B" />
      <circle cx="-5.5" cy="2.5" r="1.3" fill="#fff" opacity=".7" />
      <circle cx="2.5" cy="3.5" r="1.3" fill="#fff" opacity=".7" />
    </>
  )
  if (t === 'bintang') return <path d={SPARK} transform="translate(-10 -10)" fill="#FFD45C" stroke="#C9A22E" strokeWidth=".8" />
  if (t === 'beri') return (
    <>
      <circle r="6.5" fill="#6B4EE6" />
      <circle cx="-2" cy="-2.5" r="1.6" fill="#fff" opacity=".6" />
      <circle cy="-5" r="1.6" fill="#4B36B0" />
    </>
  )
  if (t === 'kiwi') return (
    <>
      <circle r="7.5" fill="#7BD389" />
      <circle r="5" fill="#C8F0A8" />
      <circle r="1.6" fill="#fff" />
      {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={3.4 * Math.cos((i * Math.PI) / 3)} cy={3.4 * Math.sin((i * Math.PI) / 3)} r=".7" fill="#3A3350" />)}
    </>
  )
  return ( // permen
    <>
      <path d="M-6 0L-11 -4V4ZM6 0L11 -4V4Z" fill="#FFD45C" />
      <circle r="6.5" fill="#FF8C7A" />
      <path d="M-5 -3Q0 0 5 -3M-5 3Q0 6 5 3" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </>
  )
}
const Top = ({ t, className }) => <svg viewBox="-12 -12 24 24" className={className} aria-hidden="true"><TopArt t={t} /></svg>

/* ---------- kue: loyang + adonan/kue + krim + hiasan ---------- */
function CakeG({ shape, baked, krim, tops = [], coklat }) {
  return (
    <>
      <Sh s={shape} fill="#B9C0D9" />
      <Sh s={shape} scale={0.9} fill={coklat ? (baked ? '#6B3E22' : COKLAT) : baked ? '#E8B05B' : '#F6E3A8'} />
      {krim && (
        <motion.g key={krim} style={FB} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <Sh s={shape} scale={0.78} fill={KRIM[krim][0]} />
        </motion.g>
      )}
      {tops.map((t, i) => (
        <g key={i} transform={`translate(${SLOT[i][0]} ${SLOT[i][1]})`}>
          <motion.g style={FB} initial={{ scale: 0, y: -30 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 14 }}>
            <g transform="scale(.9)"><TopArt t={t} /></g>
          </motion.g>
        </g>
      ))}
    </>
  )
}
const Cake = (p) => <svg viewBox="0 0 100 100" className="w-full" aria-hidden="true"><CakeG {...p} /></svg>
const PanIcon = ({ shape, className }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <Sh s={shape} fill="#9AA5D6" />
    <Sh s={shape} scale={0.82} fill="#C9D0EE" />
  </svg>
)
const KrimIcon = ({ k, className }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <path d="M30 10H70L56 72H44Z" fill={KRIM[k][0]} stroke="#C9BB95" strokeWidth="3" strokeLinejoin="round" />
    {[[90, 17], [84, 11], [78, 6]].map(([y, rx], i) => <ellipse key={y} cx="50" cy={y} rx={rx} ry={5 - i} fill={KRIM[k][0]} stroke="#C9BB95" strokeWidth="2.5" />)}
  </svg>
)
const SpoonIcon = ({ className }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <g transform="rotate(-35 50 50)">
      <rect x="44" y="6" width="12" height="60" rx="6" fill="#D9A066" />
      <ellipse cx="50" cy="76" rx="17" ry="16" fill="#C98A4B" />
    </g>
  </svg>
)

/* ---------- mangkuk: bahan masuk satu per satu, meninggalkan jejak, lalu diaduk jadi adonan ---------- */
const CLR = { tepung: '#F4ECD2', mentega: '#F7D95E', susu: '#FBFAF4', gula: '#F3EEDF', telur: '#F5C94A', pengembang: '#FBFAF4', vanili: '#E8D2A0', coklat: '#7A4A2C', garam: '#F7F7F7' } // warna permukaan sesuai isi
const BATTER = '#F2D88A' // warna adonan setelah rata
const OFF = [[-26, -1], [24, 1], [0, 5], [-8, -6], [14, -7], [-32, 4], [32, 3]] // letak jejak bahan di permukaan (x, y)
const PD = { telur: 1500, tepung: 1500, susu: 1600, mentega: 1000, gula: 1500, pengembang: 1500, coklat: 1500, garam: 1400, vanili: 1500 } // lama efek masuk (ms)
const COKLAT = '#8A5A3C' // adonan dan kue coklat
// gambar 2D cadangan (tanpa WebGL): bahan baru memakai gerak bahan lama yang cara masuknya sama
const WAKIL = { telur: 'telur', bubuk: 'tepung', cair: 'susu', padat: 'mentega', butir: 'gula' }
const wakil = (k) => (CLR[k] ? k : WAKIL[BAHAN[k]?.jenis] ?? 'tepung')
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const hexOf = (v) => '#' + v.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')
const mixc = (a, b, t) => { const B = rgb(b); return hexOf(rgb(a).map((v, i) => v + (B[i] - v) * t)) }
// jejak ikut berputar searah pengaduk di permukaan yang gepeng (perspektif)
const tpos = (i, a) => {
  const [x, y] = OFF[i], u = y / 0.32, c = Math.cos(a), s = Math.sin(a)
  return [(x * c - u * s).toFixed(1), ((x * s + u * c) * 0.32).toFixed(1)]
}
const levelY = (n, total) => 76 - 16 * Math.min(1, n / total) // permukaan adonan naik sesuai jumlah takaran

const POP = { type: 'spring', stiffness: 220, damping: 12 }
const BASE = { transformBox: 'fill-box', transformOrigin: '50% 100%' }
const GRAINS = [[-18, -1], [-10, 3], [-3, -3], [6, 2], [14, -2], [20, 3], [-14, -5], [0, 4], [10, -5], [-22, 2]]

/* jejak bahan yang tertinggal di permukaan adonan (digambar di sekitar 0,0) */
function Trace({ k }) {
  if (k === 'telur') return (
    <>
      <motion.ellipse style={FB} rx="15" ry="5.5" fill="#FFFDF4" opacity=".92" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...POP, delay: 1.3 }} />
      <motion.g style={FB} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...POP, delay: 1.4 }}>
        <ellipse rx="6.5" ry="4.2" fill="#FFC83A" />
        <ellipse cx="-2" cy="-1.3" rx="2" ry="1" fill="#fff" opacity=".7" />
      </motion.g>
    </>
  )
  if (k === 'coklat' || k === 'pengembang') {
    const [top, bot] = k === 'coklat' ? ['#7A4A2C', '#5A3218'] : ['#FFFFFF', '#E4E8F0']
    const w = k === 'coklat' ? 15 : 10
    return (
      <motion.g style={BASE} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...POP, delay: 0.85 }}>
        <path d={`M${-w} 3Q${-w * 0.6} -8 0 -9Q${w * 0.6} -8 ${w} 3Z`} fill={top} />
        <path d={`M${-w} 3Q0 6 ${w} 3Q${w * 0.6} -2 0 -3Q${-w * 0.6} -2 ${-w} 3Z`} fill={bot} opacity=".6" />
      </motion.g>
    )
  }
  if (k === 'vanili') return (
    <>
      {[[-5, 0], [3, 2], [6, -2]].map(([x, y], j) => (
        <motion.ellipse key={j} cx={x} cy={y} rx="3.2" ry="1.6" fill="#8A5A3C" opacity=".85" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...POP, delay: 0.9 + j * 0.15 }} style={FB} />
      ))}
    </>
  )
  if (k === 'garam') return (
    <>
      {GRAINS.slice(0, 5).map(([x, y], j) => (
        <g key={j} transform={`translate(${x * 0.6} ${y})`}>
          <motion.rect style={FB} x="-1.3" y="-1.3" width="2.6" height="2.6" rx=".6" fill="#fff" stroke="#C8D2E0" strokeWidth=".6" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...POP, delay: 0.7 + j * 0.06 }} />
        </g>
      ))}
    </>
  )
  if (k === 'tepung') return (
    <motion.g style={BASE} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...POP, delay: 0.85 }}>
      <path d="M-19 4Q-13 -10 0 -11Q13 -10 19 4Z" fill="#FBF8EE" />
      <path d="M-19 4Q0 8 19 4Q13 -3 0 -4Q-13 -3 -19 4Z" fill="#E4DCC3" opacity=".6" />
      <circle cx="-23" cy="3" r="1.4" fill="#fff" />
      <circle cx="22" cy="2" r="1.2" fill="#fff" />
    </motion.g>
  )
  if (k === 'susu') return <motion.ellipse style={FB} rx="26" ry="6" fill="#fff" initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: 0.6, scale: 1 }} transition={{ delay: 0.9, duration: 0.6 }} />
  if (k === 'mentega') return (
    <>
      <motion.ellipse style={FB} rx="19" ry="5.5" fill="#FFE27A" initial={{ scale: 0.2 }} animate={{ scale: 1 }} transition={{ delay: 0.6, duration: 3, ease: 'easeOut' }} />
      <motion.g
        style={BASE}
        initial={{ scaleY: 0, scaleX: 1.3 }}
        animate={{ scaleY: [0, 1.1, 0.9, 0.5, 0.28], scaleX: [1.3, 1, 1.05, 1.2, 1.4], opacity: [1, 1, 1, 0.9, 0.7] }}
        transition={{ delay: 0.55, duration: 5, times: [0, 0.08, 0.2, 0.6, 1] }}
      >
        <rect x="-9" y="-12" width="18" height="12" rx="4" fill="#FFD45C" />
        <rect x="-9" y="-12" width="18" height="5" rx="3" fill="#FFF0A0" />
      </motion.g>
    </>
  )
  return ( // gula: butiran bertebaran
    <>
      {GRAINS.map(([x, y], j) => (
        <g key={j} transform={`translate(${x} ${y})`}>
          <motion.rect style={FB} x="-2" y="-2" width="4" height="4" rx="1" fill="#fff" stroke="#BFE8FF" strokeWidth=".8" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...POP, delay: 0.7 + j * 0.05 }} />
        </g>
      ))}
    </>
  )
}

/* kemasan bahan terbang ke atas mangkuk, miring, lalu pergi. (x, y) = titik tengahnya saat menuang */
function Tipper({ k, sc, x, y, rot, from }) {
  return (
    <g transform={`translate(${x - 50 * sc} ${y - 56 * sc}) scale(${sc})`}>
      <motion.g style={FB} initial={{ opacity: 0 }} animate={{ x: [from, 0, 0, 0, from], y: [-40, 0, 0, 0, -50], rotate: [0, 0, rot, rot, 0], opacity: [0, 1, 1, 1, 0] }} transition={{ duration: 1.4, times: [0, 0.2, 0.4, 0.8, 1] }}>
        <IngArt k={k} />
      </motion.g>
    </g>
  )
}
// butiran jatuh dari mulut kemasan ke permukaan
const Grains = ({ from, to, n, r, fill, stroke, delay }) => (
  <g transform={`translate(${from[0]} ${from[1]})`}>
    {Array.from({ length: n }, (_, i) => {
      const d = delay + i * 0.05, j = ((i * 37) % 11) / 11 - 0.5
      return (
        <motion.circle
          key={i} r={r * (0.7 + ((i * 5) % 4) / 6)} fill={fill} stroke={stroke} strokeWidth=".8" initial={{ opacity: 0 }}
          animate={{ x: [0, to[0] - from[0] + j * 18], y: [0, to[1] - from[1]], opacity: [0, 1, 1, 0] }}
          transition={{ x: { delay: d, duration: 0.5, ease: 'easeIn' }, y: { delay: d, duration: 0.5, ease: 'easeIn' }, opacity: { delay: d, duration: 0.5, times: [0, 0.15, 0.8, 1] } }}
        />
      )
    })}
  </g>
)
const SHELL_TOP = 'M13 0L8 4L4 -1L0 4L-4 -1L-8 4L-13 0A13 17 0 0 1 13 0Z'
const SHELL_BOT = 'M-13 0L-8 -4L-4 1L0 -4L4 1L8 -4L13 0A13 17 0 0 1 -13 0Z'

/* efek masuknya bahan (sebentar saja, di atas mangkuk). lx = tempat jatuh, ly = tinggi permukaan di situ */
function Pour({ k, ox, ly }) {
  const lx = 100 + ox
  if (k === 'telur') return (
    <g transform={`translate(${lx} 0)`}>
      <motion.g initial={{ opacity: 0 }} animate={{ x: [-60, -50, 0, 0], y: [-34, -28, 14, 14], rotate: [-30, -25, 0, 0], opacity: [0, 1, 1, 0] }} transition={{ duration: 0.75, times: [0, 0.15, 0.9, 1], ease: 'easeIn' }}>
        <ellipse rx="13" ry="17" fill="#FBEAB8" stroke="#EAD08C" strokeWidth="2.5" />
        <path d="M-7 -9Q-5 -13 -1 -14" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" />
      </motion.g>
      <g transform="translate(0 14)">
        <motion.path d={SHELL_TOP} fill="#FBEAB8" stroke="#EAD08C" strokeWidth="2" strokeLinejoin="round" style={FB} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0], rotate: [0, -40, -55, -65], x: [0, -14, -18, -20], y: [0, -8, 0, 22] }} transition={{ delay: 0.72, duration: 0.8, times: [0, 0.2, 0.7, 1] }} />
        <motion.path d={SHELL_BOT} fill="#FBEAB8" stroke="#EAD08C" strokeWidth="2" strokeLinejoin="round" style={FB} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0], rotate: [0, 40, 55, 65], x: [0, 14, 18, 20], y: [0, -4, 4, 24] }} transition={{ delay: 0.72, duration: 0.8, times: [0, 0.2, 0.7, 1] }} />
      </g>
      <motion.ellipse cx="0" cy="16" rx="6" ry="9" fill="#FFFDF4" initial={{ opacity: 0 }} animate={{ y: [0, ly - 16], scaleY: [0.6, 1.8], opacity: [0, 1, 1, 0] }} transition={{ delay: 0.8, duration: 0.55, ease: 'easeIn' }} style={FB} />
      <motion.circle cx="0" cy="16" r="6.5" fill="#FFC83A" initial={{ opacity: 0 }} animate={{ y: [0, ly - 16], opacity: [0, 1, 1, 0] }} transition={{ delay: 0.85, duration: 0.55, ease: 'easeIn' }} />
    </g>
  )
  if (k === 'tepung') return (
    <>
      <Tipper k="tepung" sc={0.6} x={131 + ox} y={-30} rot={-105} from={80} />
      <Grains from={[110 + ox, -24]} to={[lx, ly]} n={9} r={2.4} fill="#fff" stroke="#E4DCC3" delay={0.5} />
      {[0, 1, 2].map((i) => (
        <motion.circle key={i} cx={lx + (i - 1) * 10} cy={ly - 2} r="5" fill="#fff" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.7, 0], scale: [0.3, 1.6, 2] }} transition={{ delay: 0.95 + i * 0.1, duration: 0.6 }} style={FB} />
      ))}
    </>
  )
  if (k === 'susu') return (
    <>
      <Tipper k="susu" sc={0.55} x={79 + ox} y={-22} rot={70} from={-80} />
      <motion.rect x={lx - 4} y={-30} width="8" height={ly + 30} rx="3" fill="#FDFDFF" stroke="#D6E6F7" strokeWidth="1" style={{ transformBox: 'fill-box', transformOrigin: '50% 0%' }} initial={{ scaleY: 0 }} animate={{ scaleY: [0, 1, 1], opacity: [1, 1, 0] }} transition={{ delay: 0.55, duration: 0.9, times: [0, 0.25, 1] }} />
      {[0, 1].map((i) => (
        <motion.ellipse key={i} cx={lx} cy={ly} rx="8" ry="2.5" fill="none" stroke="#fff" strokeWidth="2" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.9, 0], scale: [0.4, 2.4] }} transition={{ delay: 0.85 + i * 0.3, duration: 0.7 }} style={FB} />
      ))}
    </>
  )
  if (k === 'mentega') return (
    <>
      <g transform={`translate(${lx - 22.5} ${ly - 37.8}) scale(.45)`}>
        <motion.g style={FB} initial={{ opacity: 0 }} animate={{ y: [-200, 0], rotate: [-20, 0], opacity: [1, 1, 0] }} transition={{ duration: 0.6, ease: 'easeIn', opacity: { duration: 0.62, times: [0, 0.9, 1] } }}>
          <IngArt k="mentega" />
        </motion.g>
      </g>
      {[-1, 1, -0.5, 0.5].map((d, i) => (
        <motion.circle key={i} cx={lx} cy={ly} r="2.5" fill="#FFD45C" initial={{ opacity: 0 }} animate={{ x: [0, d * 16], y: [0, -14, 0], opacity: [0, 1, 0] }} transition={{ delay: 0.55, duration: 0.5 }} />
      ))}
    </>
  )
  if (k === 'pengembang' || k === 'coklat' || k === 'garam') {
    const g = { pengembang: ['#fff', '#E4E8F0', 7, 2], coklat: ['#7A4A2C', '#5A3218', 10, 2.4], garam: ['#fff', '#BFD0E0', 6, 1.4] }[k]
    return (
      <>
        <Tipper k={k} sc={0.5} x={127 + ox} y={-30} rot={k === 'garam' ? -150 : -105} from={80} />
        <Grains from={[110 + ox, -24]} to={[lx, ly]} n={g[2]} r={g[3]} fill={g[0]} stroke={g[1]} delay={0.5} />
        {k === 'coklat' && [0, 1].map((i) => (
          <motion.circle key={i} cx={lx + (i - 0.5) * 12} cy={ly - 2} r="5" fill="#A07050" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.6, 0], scale: [0.3, 1.6, 2] }} transition={{ delay: 0.95 + i * 0.1, duration: 0.6 }} style={FB} />
        ))}
      </>
    )
  }
  if (k === 'vanili') return (
    <>
      <Tipper k="vanili" sc={0.45} x={84 + ox} y={-26} rot={120} from={-80} />
      {[0, 1, 2].map((i) => (
        <motion.ellipse key={i} cx={lx} cy={-14} rx="2.6" ry="3.6" fill="#8A5A3C" initial={{ opacity: 0 }} animate={{ y: [0, ly + 14], opacity: [0, 1, 1, 0] }} transition={{ delay: 0.6 + i * 0.22, duration: 0.45, ease: 'easeIn' }} />
      ))}
    </>
  )
  return ( // gula
    <>
      <Tipper k="gula" sc={0.5} x={127 + ox} y={-30} rot={-100} from={80} />
      <Grains from={[110 + ox, -24]} to={[lx, ly]} n={12} r={1.8} fill="#fff" stroke="#8CC8F0" delay={0.5} />
    </>
  )
}

const BUBBLES = [[-30, 1], [-10, 5], [14, -1], [34, 4], [2, -6]]

function Bowl({ items, total, prog, stirring, spoon, fx, akhir }) {
  const frac = Math.min(1, items.length / total)
  const sy = levelY(items.length, total)
  const base = items.length ? hexOf(items.reduce((s, k) => s.map((v, i) => v + rgb(CLR[k] ?? BAHAN[k]?.warna ?? '#F4ECD2')[i]), [0, 0, 0]).map((v) => v / items.length)) : '#F4ECD2'
  const color = mixc(base, akhir ?? (items.includes('coklat') ? COKLAT : BATTER), prog)
  const white = items.some((k) => ['tepung', 'susu', 'gula'].includes(wakil(k)))
  const yel = items.some((k) => ['telur', 'mentega'].includes(wakil(k)))
  const live = useRef(false)
  live.current = spoon && stirring
  const ang = useMotionValue(0)
  const sp = useRef(0), ta = useRef(0), sw = useRef(null), tr = useRef([])
  const sx = useTransform(ang, (a) => Math.cos(a) * 26)
  const sv = useTransform(ang, (a) => Math.sin(a) * 7)
  // pengaduk berputar selama ada ketukan/gesekan, melambat dan berhenti bila anak berhenti
  useAnimationFrame((_, dt) => {
    sp.current += ((live.current ? 1 : 0) - sp.current) * Math.min(1, dt / 150)
    if (sp.current < 0.01) return
    ang.set(ang.get() + dt * 0.0075 * sp.current)
    ta.current += dt * 0.0032 * sp.current
    sw.current?.setAttribute('transform', `rotate(${(ta.current * 57.3).toFixed(1)})`)
    tr.current.forEach((el, i) => { if (el) { const p = tpos(i, ta.current); el.setAttribute('transform', `translate(${p[0]} ${p[1]})`) } })
  })
  const lvl = { type: 'spring', stiffness: 90, damping: 16 }
  return (
    <svg viewBox="0 -60 200 210" className="w-full" aria-hidden="true">
      <defs><clipPath id="kue-rim"><ellipse cx="100" cy="62" rx="76" ry="19" /></clipPath></defs>
      <ellipse cx="100" cy="146" rx="70" ry="5" fill="rgba(27,35,70,.15)" />
      <ellipse cx="100" cy="62" rx="82" ry="22" fill="#4129A0" />
      <g clipPath="url(#kue-rim)">
        <g transform="translate(100 0)">
          <motion.g initial={false} animate={{ y: sy, opacity: items.length ? 1 : 0 }} transition={lvl}>
            <motion.ellipse initial={false} animate={{ rx: 56 + 20 * frac, ry: 13 + 4 * frac, fill: color }} stroke="rgba(27,35,70,.12)" strokeWidth="2" />
            <ellipse cy="-2" rx={(56 + 20 * frac) * 0.6} ry={(13 + 4 * frac) * 0.45} fill="#fff" opacity=".16" />
            <motion.g initial={false} animate={{ opacity: 1 - prog }}>
              {items.map((k, i) => (
                <g key={i} ref={(el) => { tr.current[i] = el }} transform={`translate(${tpos(i, ta.current).join(' ')})`}><Trace k={wakil(k)} /></g>
              ))}
            </motion.g>
            <g transform="scale(1 .32)">
              <g ref={sw} fill="none" strokeLinecap="round">
                <g opacity={Math.min(prog * 8, 1) * (1 - prog) * 0.9}>
                  {white && <path d="M-46 0A46 46 0 0 1 0 -46" stroke="#fff" strokeWidth="12" />}
                  {white && <path d="M0 26A26 26 0 0 1 26 0" stroke="#fff" strokeWidth="12" />}
                  {yel && <path d="M46 0A46 46 0 0 1 0 46" stroke="#FFC83A" strokeWidth="12" />}
                  {yel && <path d="M0 -26A26 26 0 0 1 -26 0" stroke="#FFC83A" strokeWidth="12" />}
                </g>
                <g opacity={prog * 0.45}>
                  <path d="M-36 0A36 36 0 0 1 36 0" stroke="#fff" strokeWidth="8" />
                  <path d="M30 0A30 30 0 0 1 -30 0" stroke="#E8C77A" strokeWidth="8" />
                </g>
              </g>
            </g>
            {stirring && prog > 0.12 && BUBBLES.map(([x, y], i) => (
              <motion.circle key={i} cx={x} cy={y} r="3" fill="#fff" stroke="#E8C77A" strokeWidth=".8" initial={{ opacity: 0 }} animate={{ y: [0, -12], opacity: [0, 0.9, 0], scale: [0.4, 1.2] }} transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.18 }} style={FB} />
            ))}
          </motion.g>
        </g>
      </g>
      {fx.map((e) => <Pour key={e.id} k={wakil(e.k)} ox={e.ox} ly={e.ly} />)}
      {spoon && (
        <g transform="translate(100 0)">
          <motion.g initial={false} animate={{ y: sy }} transition={lvl}>
            <motion.g style={{ x: sx, y: sv }}>
              <motion.g initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }}>
                {stirring && [0, 1].map((i) => (
                  <motion.ellipse key={i} cy="2" rx="8" ry="2.4" fill="none" stroke="#fff" strokeWidth="2" initial={{ opacity: 0.7, scale: 0.5 }} animate={{ opacity: 0, scale: 2.4 }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.4 }} style={FB} />
                ))}
                <path d="M0 0L18 -92" stroke="#D9A066" strokeWidth="9" strokeLinecap="round" />
                <ellipse rx="12" ry="7" fill="#C98A4B" />
                <ellipse cx="-3" cy="-1.5" rx="5" ry="2" fill="#fff" opacity=".3" />
              </motion.g>
            </motion.g>
          </motion.g>
        </g>
      )}
      <path d="M18 62Q100 92 182 62Q182 142 100 142Q18 142 18 62Z" fill="#8C6BFF" />
      <path d="M18 62Q100 92 182 62" fill="none" stroke="#B9A4FF" strokeWidth="5" strokeLinecap="round" />
      <path d="M34 90Q42 120 70 132" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".35" />
    </svg>
  )
}

/* ---------- oven: kue masuk, jendela menyala selama dipanggang, kue mengembang, "ting!" saat matang ---------- */
function Oven({ shape, baking, ting, coklat }) {
  return (
    <svg viewBox="0 -24 200 194" className="w-full" aria-hidden="true">
      <rect x="14" y="24" width="172" height="134" rx="20" fill="#9AA5D6" />
      <rect x="14" y="24" width="172" height="34" rx="18" fill="#7C88C4" />
      <motion.g style={FB} initial={false} animate={{ rotate: baking ? 130 : 0 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
        <circle cx="44" cy="41" r="8" fill={CREAM} />
        <rect x="42.5" y="34" width="3" height="7" rx="1.5" fill={INK} />
      </motion.g>
      <circle cx="76" cy="41" r="8" fill={CREAM} />
      <motion.circle cx="156" cy="41" r="7" fill="#FFB347" animate={baking ? { opacity: [0.4, 1, 0.4] } : { opacity: 0.4 }} transition={{ repeat: Infinity, duration: 0.8 }} />
      <rect x="32" y="68" width="136" height="76" rx="14" fill={INK} />
      <rect x="42" y="78" width="116" height="56" rx="10" fill="#2B3566" />
      <motion.rect x="42" y="78" width="116" height="56" rx="10" fill="#FFB347" initial={false} animate={{ opacity: baking ? [0.5, 0.95, 0.5] : 0 }} transition={{ repeat: Infinity, duration: 1 }} />
      {[83, 130].map((y) => (
        <motion.path key={y} d={`M48 ${y}Q54 ${y - 5} 60 ${y}T72 ${y}T84 ${y}T96 ${y}T108 ${y}T120 ${y}T132 ${y}T144 ${y}T152 ${y}`} fill="none" strokeWidth="3" strokeLinecap="round" initial={false} animate={{ stroke: baking ? '#FF6B3D' : '#5B6699', opacity: baking ? [0.7, 1, 0.7] : 0.5 }} transition={{ repeat: Infinity, duration: 0.7 }} />
      ))}
      {shape && (
        <svg x="78" y="84" width="44" height="44" viewBox="0 0 100 100">
          <motion.g style={FB} initial={false} animate={baking ? { scale: 1.14 } : { scale: 1 }} transition={{ duration: 2.4 }}>
            <CakeG shape={shape} coklat={coklat} />
            {baking && (
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 2.2 }}>
                <CakeG shape={shape} baked coklat={coklat} />
              </motion.g>
            )}
          </motion.g>
        </svg>
      )}
      <rect x="62" y="150" width="76" height="8" rx="4" fill="#7C88C4" />
      {baking && [70, 100, 130].map((x, i) => (
        <motion.circle key={x} cx={x} cy="14" r="7" fill="#fff" initial={{ opacity: 0 }} animate={{ y: [0, -22], opacity: [0, 0.8, 0], scale: [0.6, 1.3] }} transition={{ repeat: Infinity, duration: 1.4, delay: i * 0.4 }} style={FB} />
      ))}
      {ting && (
        <>
          <g transform="translate(146 31)"><motion.path d={SPARK} fill="#FFD45C" stroke="#C9A22E" strokeWidth="1" initial={{ scale: 0, rotate: -40 }} animate={{ scale: [0, 1.7, 1.3], rotate: 0 }} style={FB} /></g>
          <motion.text x="100" y="12" textAnchor="middle" fontSize="18" fontWeight="800" fill={INK} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>ting!</motion.text>
        </>
      )}
    </svg>
  )
}

/* ---------- Bito memakai topi koki ---------- */
function Koki({ happy }) {
  return (
    <svg viewBox="0 -8 120 138" className="size-full" aria-hidden="true">
      <path d="M60 28c30 0 52 19 52 46s-22 48-52 48S8 101 8 74 30 28 60 28z" fill="#FBEAB8" />
      <g transform="translate(60 78)">
        <g className="mf-blink">
          <ellipse cx="-14" cy="-4" rx="6" ry="8" fill="#3A3350" />
          <circle cx="-12" cy="-7.5" r="2.2" fill={CREAM} />
          <ellipse cx="14" cy="-4" rx="6" ry="8" fill="#3A3350" />
          <circle cx="16" cy="-7.5" r="2.2" fill={CREAM} />
        </g>
        {happy ? <path d="M-9 7q9 12 18 0z" fill="#3A3350" /> : <path d="M-5 9q5 5 10 0" fill="none" stroke="#3A3350" strokeWidth="3" strokeLinecap="round" />}
        <circle cx="-22" cy="9" r="5" fill="#FF8C7A" opacity=".6" />
        <circle cx="22" cy="9" r="5" fill="#FF8C7A" opacity=".6" />
      </g>
      <path d="M30 36Q16 32 20 18Q24 6 38 9Q44 -4 60 0Q76 -4 82 9Q96 6 100 18Q104 32 90 36Z" fill="#fff" />
      <path d="M44 14Q46 24 44 32M76 14Q74 24 76 32" fill="none" stroke="#E7ECFA" strokeWidth="3" strokeLinecap="round" />
      <rect x="31" y="32" width="58" height="12" rx="5" fill="#E7ECFA" />
    </svg>
  )
}

/* kotak di rak: gambar + nama; bergetar saat salah, menyala sebagai petunjuk */
function Tile({ label, glow, shake, dim, wide, onClick, children }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onClick}
      whileTap={{ scale: 0.94 }}
      initial={shake ? { opacity: 1, scale: 1 } : false}
      animate={shake ? SHAKE : glow ? { opacity: 1, scale: [1, 1.1, 1] } : { opacity: dim ? 0.5 : 1, scale: 1 }}
      transition={glow && !shake ? { repeat: Infinity, duration: 1 } : { duration: 0.45 }}
      className={`grid ${wide ? 'w-[clamp(120px,36vw,170px)]' : 'w-[clamp(52px,15.4vw,96px)] pendek:[&>svg]:aspect-auto pendek:[&>svg]:h-[clamp(34px,10vw,64px)]'} cursor-pointer select-none justify-items-center gap-0.5 rounded-2xl p-1 pb-1.5 ${glow ? 'bg-[var(--mf-sun)] ring-4 ring-[var(--mf-sun)]/60' : 'bg-[var(--mf-cream)]'}`}
      style={{ boxShadow: '0 4px 0 rgba(3,5,18,.35)' }}
    >
      {children}
      <span className="pointer-events-none font-display text-[12px] font-bold leading-none text-[var(--mf-ink)] sm:text-[14px]">{label}</span>
    </motion.button>
  )
}

const others = (all, keep, n) => shuffle(all.filter((x) => x !== keep)).slice(0, n)

function Kue({ round, onWin, bebas }) {
  const [r] = useState(() => buatResep(round, bebas))
  const [root, dapurRef, rak] = usePasLayar(110, 340) // dapur setinggi sisa layar, supaya rak bahan tetap terlihat
  const shape = r.shape
  const coklat = !!r.need.coklat
  const [phase, setPhase] = useState(bebas ? 'hias' : 'bahan') // bahan → aduk → loyang → oven → panggang → hias → done
  const [bowl, setBowl] = useState([])
  const [prog, setProg] = useState(0) // kemajuan mengaduk 0..1
  const [stirring, setStirring] = useState(false)
  const [fx, setFx] = useState([]) // efek bahan yang sedang masuk
  const [ting, setTing] = useState(false)
  const [pan, setPan] = useState(false)
  const [krim, setKrim] = useState(null)
  const [tops, setTops] = useState([])
  const [wrong, setWrong] = useState(null)
  const [miss, setMiss] = useState(0)
  const [hint, setHint] = useState(false)
  const [beat, setBeat] = useState(0)
  const alive = useRef(true)
  const busy = useRef(false)
  const stirUntil = useRef(0) // sampai kapan pengaduk dianggap sedang digerakkan
  const progRef = useRef(0)
  const stirSnd = useRef(null) // efek aduk (loop), hanya satu
  const ovenSnd = useRef(null)
  const timers = useRef([])
  const later = (fn, ms) => { timers.current.push(setTimeout(() => alive.current && fn(), ms)) }
  const [opts] = useState(() => {
    const keys = Object.keys(r.need), all = Object.keys(ING)
    const b = BEBAS[round]
    return {
      // rak: semua bahan resep + 1–2 bahan pengecoh, posisinya diacak (maks 7 kotak supaya muat di HP)
      shelf: shuffle([...keys, ...shuffle(all.filter((x) => !keys.includes(x))).slice(0, Math.min(7, keys.length + 2) - keys.length)]),
      pans: shuffle([r.shape, ...others(SHAPES, r.shape, 2)]),
      krims: bebas ? shuffle(Object.keys(KRIM)).slice(0, b.nk) : shuffle([r.krim, ...others(Object.keys(KRIM), r.krim, 2)]),
      tops: bebas ? shuffle(Object.keys(TOP)).slice(0, b.nt) : shuffle([r.top, ...others(Object.keys(TOP), r.top, 2)]),
    }
  })

  useEffect(() => {
    alive.current = true
    preload(FX)
    if (bebas) say('kue-hias')
    else say(`kue-resep-${r.id}`, 'kue-urut') // "Ayo bikin bolu pandan!" lalu "Ikuti urutan di kartu, ya."
    return () => { alive.current = false; timers.current.forEach(clearTimeout); stirSnd.current?.stop(0.05); ovenSnd.current?.stop(0.05) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // anak diam lama (mode resep): pilihan yang benar menyala
  useEffect(() => {
    setHint(false)
    if (bebas || phase === 'done') return
    const t = setTimeout(() => setHint(true), 9000)
    return () => clearTimeout(t)
  }, [phase, bowl.length, stirring, krim, tops.length, pan]) // eslint-disable-line react-hooks/exhaustive-deps

  const count = (k) => bowl.filter((x) => x === k).length
  const need = r.urut.map((k) => [k, r.need[k]]) // urutan kartu = urutan memasukkan bahan
  const total = need.reduce((s, [, n]) => s + n, 0)
  const bad = (id, clips) => { setWrong({ id, t: Math.random() }); setMiss((m) => m + 1); sfx('salah'); say(...clips) }
  const good = () => { setWrong(null); setMiss(0); setBeat((b) => b + 1) }
  // langkah berikutnya menunggu suara selesai, supaya tidak terpotong
  const go = (fn, ms = 900) => {
    busy.current = true
    Promise.all([sleep(ms), idle()]).then(() => { busy.current = false; if (alive.current) fn() })
  }

  const addIng = (k) => {
    if (busy.current || phase !== 'bahan') return
    const want = r.need[k], c = count(k)
    if (!want) return bad(k, [`salah-${pick(2)}`, 'kue-bukan'])
    if (c >= want) return bad(k, ['kue-cukup'])
    const giliran = need.find(([i, n]) => count(i) < n)?.[0]
    if (URUT && k !== giliran) return bad(k, [`salah-${pick(2)}`, 'kue-urut'])
    good()
    const i = bowl.length, e = { id: Math.random(), k, ox: OFF[i][0], ly: levelY(i + 1, total) + OFF[i][1] }
    setBowl((b) => [...b, k])
    setFx((a) => [...a.slice(-2), e])
    later(() => setFx((a) => a.filter((x) => x.id !== e.id)), PD[wakil(k)] + 100)
    later(() => sfx(fxOf(k)[0]), fxOf(k)[1])
    say(...(c === 0 ? [`kue-${k}`] : []), `angka-${c + 1}`)
    if (need.every(([i, n]) => (i === k ? c + 1 : count(i)) >= n)) go(() => { setPhase('aduk'); say('kue-aduk') }, 1900)
  }
  // ketukan atau gesekan jari/kursor di dapur: pengaduk bergerak selama ms berikutnya, lalu berhenti sendiri
  const poke = (ms) => { if (!busy.current && phase === 'aduk') stirUntil.current = Math.max(stirUntil.current, Date.now() + ms) }
  useEffect(() => {
    if (phase !== 'aduk') return
    let on = false
    const iv = setInterval(() => {
      if (progRef.current >= 1) return
      const now = Date.now() < stirUntil.current
      if (now !== on) {
        on = now
        setStirring(now)
        if (now) { good(); stirSnd.current ??= sfx('kue-aduk', undefined, { loop: true }) } else { stirSnd.current?.stop(0.2); stirSnd.current = null }
      }
      if (!now) return
      progRef.current = Math.min(1, progRef.current + 0.1 / STIR_SEC)
      setProg(progRef.current)
      if (progRef.current >= 1) {
        stirUntil.current = 0
        setStirring(false)
        stirSnd.current?.stop(0.3); stirSnd.current = null
        sfx('benar', 0)
        go(() => { setPhase('loyang'); say('kue-loyang') }, 1000)
      }
    }, 100)
    return () => { clearInterval(iv); stirSnd.current?.stop(0.1); stirSnd.current = null }
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps
  const pickPan = (s) => {
    if (busy.current || phase !== 'loyang') return
    if (s !== r.shape) return bad(s, [`salah-${pick(2)}`, 'kue-loyang'])
    good(); setPan(true); sfx('benar', 0)
    later(() => sfx('kue-tuang'), 1000) // adonan mulai mengalir dari mangkuk (garis waktu Panggang3D)
    go(() => { setPhase('oven'); say('kue-oven') }, 3400)
  }
  const bake = () => {
    if (busy.current || phase !== 'oven') return
    setPhase('panggang'); sfx('benar', 0)
    // waktunya mengikuti Panggang3D: loyang didorong masuk (0–1,2 dtk), pintu menutup dan oven menyala (1,2–1,8), matang (4,2)
    later(() => sfx('kue-tarik-loyang'), 200)
    later(() => { ovenSnd.current = sfx('kue-oven-nyala', undefined, { loop: true }) }, 1700)
    later(() => { ovenSnd.current?.stop(0.1); ovenSnd.current = null; sfx('kue-oven-ting'); setTing(true) }, 4200)
    go(() => { setTing(false); setPhase('hias'); sfx('kue-tarik-loyang'); say('kue-hias-resep') }, 5000)
  }
  const pickKrim = (k) => {
    if (busy.current || phase !== 'hias') return
    if (!bebas && k !== r.krim) return bad(k, [`salah-${pick(2)}`])
    good(); setKrim(k); sfx('kue-krim')
  }
  const addTop = (t) => {
    if (busy.current || phase !== 'hias') return
    if (!bebas && !krim) return void say('kue-hias-resep')
    if (!bebas && t !== r.top) return bad(t, [`salah-${pick(2)}`])
    if (tops.length >= SLOT.length) return
    const c = tops.length + 1
    good(); setTops((a) => [...a, t]); sfx('kue-topping', c)
    if (bebas) return
    say(...(c === 1 ? [`kue-${t}`] : []), `angka-${c}`)
    if (c === r.n) go(() => { setPhase('done'); say('kue-jadi') /* cukup "Kuenya sudah jadi! Selamat makan!", tanpa pujian benar-* */; onWin() }, 700)
  }
  const selesai = () => {
    if (busy.current || phase !== 'hias') return
    if (!tops.length) return void say('kue-hias')
    busy.current = true
    setPhase('done'); say('kue-jadi') /* cukup "Kuenya sudah jadi! Selamat makan!", tanpa pujian benar-* */; onWin()
  }

  const done = phase === 'done'
  const g = (cond) => !done && !busy.current && cond && (hint || miss >= 2)
  const nextIng = need.find(([k, n]) => count(k) < n)?.[0]
  const shk = (id) => (wrong?.id === id ? wrong.t : 0)
  const tk = (id) => `${id}${shk(id) || ''}`

  // setelah loyang dipilih, satu adegan 3D yang sama dipakai dari menuang adonan sampai kue matang di oven
  const scene = phase === 'hias' || done ? 'kue' : pan ? 'dapur' : 'mangkuk'
  const tahap = phase === 'loyang' ? 'tuang' : phase === 'oven' ? 'siap' : ting ? 'matang' : 'panggang'
  const bowl2D = <div className="grid size-full place-items-center"><div className="w-[clamp(190px,50vw,270px)]"><Bowl items={bowl} total={total} prog={prog} stirring={stirring} spoon={phase === 'aduk'} fx={fx} akhir={r.warna.mentah} /></div></div>
  const dapur2D = phase === 'loyang' ? <Cake shape={shape} coklat={coklat} /> : <Oven shape={shape} baking={phase === 'panggang'} coklat={coklat} />
  const title = bebas
    ? (done ? 'Kuenya cantik sekali!' : <>Hias <span className="mf-hl">kuemu</span> sesukamu!</>)
    : { bahan: <>Masukkan <span className="mf-hl">bahannya</span>!</>, aduk: <><span className="mf-hl">Aduk</span> adonannya!</>, loyang: pan ? <>Adonan masuk <span className="mf-hl">loyang</span>…</> : <>Pilih <span className="mf-hl">loyang</span>nya!</>, oven: <>Masuk <span className="mf-hl">oven</span>!</>, panggang: 'Tunggu sampai matang…', hias: <><span className="mf-hl">Hias</span> kuenya!</>, done: 'Kuenya sudah jadi!' }[phase]
  const line = done ? 'selamat makan!' : wrong ? (phase === 'bahan' ? 'lihat kartu resepnya ya' : 'cocokkan dengan kartu ya') : {
    bahan: 'ketuk bahan sesuai kartu', aduk: stirring ? 'terus diaduk…' : 'gosok di dalam mangkuknya', loyang: pan ? 'dituang pelan-pelan…' : 'loyang yang sama dengan kartu', oven: 'ketuk oven', panggang: 'hmm, harum…', hias: bebas ? 'ketuk krim dan hiasan sesukamu' : krim ? 'tambah hiasan sesuai kartu' : 'beri krim dulu',
  }[phase]

  // kartu resep: tiap baris = satu langkah + jumlahnya (masukan)
  const chips = [
    ...need.map(([k, n], i) => ({ id: k, no: i + 1, name: ING[k], n, got: count(k), art: <Ing k={k} className="size-8" /> })),
    { id: 'aduk', name: 'aduk sampai rata', n: 1, got: prog >= 1 ? 1 : 0, art: <SpoonIcon className="size-8" /> },
    { id: 'loyang', name: `loyang ${r.shape}`, n: 1, got: pan ? 1 : 0, art: <PanIcon shape={r.shape} className="size-8" /> },
    { id: 'krim', name: `krim ${KRIM[r.krim][1]}`, n: 1, got: krim ? 1 : 0, art: <KrimIcon k={r.krim} className="size-8" /> },
    { id: 'top', name: TOP[r.top].toLowerCase(), n: r.n, got: tops.length, art: <Top t={r.top} className="size-8" /> },
  ]

  return (
    <div ref={root} className="grid gap-2.5 lega:gap-5">
      <div className="mf-paper mf-paper--tilt relative grid justify-items-center gap-1.5 px-3 pb-2 pt-2 text-center sm:px-6 sm:pb-3 sm:pt-3 lega:gap-2 lega:pb-4 lega:pt-5">
        <span className="mf-kicker pendek:hidden">{bebas ? 'ketuk krim dan hiasannya, tanpa salah' : `resep ${r.nama} · ikuti langkah 1, 2, 3…`}</span>
        <h1 className="font-display text-[clamp(20px,4.6vw,30px)] font-bold leading-tight lega:text-[clamp(22px,4.6vw,34px)]">{title}</h1>

        {!bebas && (
          <ol className="flex flex-wrap items-center justify-center gap-1.5 pendek:gap-1 pendek:[&>li>svg]:size-6 pendek:[&>li]:py-0 pendek:[&>li]:pr-1.5" aria-label="Kartu resep">
            {chips.map(({ id, no, name, n, got, art }) => (
              <li key={id} aria-label={`${no ? `langkah ${no}, ` : ''}${n > 1 ? `${n} ` : ''}${name}`} className={`relative flex items-center gap-1 rounded-2xl border-2 py-1 pl-1 pr-2 ${got >= n ? 'border-transparent bg-[var(--mf-mint)]' : id === nextIng && phase === 'bahan' ? 'border-[var(--mf-sun)] bg-[var(--mf-cream)]' : 'border-dashed border-[var(--mf-ink)]/35 bg-[var(--mf-cream)]'}`}>
                {no && <span aria-hidden="true" className="absolute -left-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-[var(--mf-ink)] font-display text-[11px] font-bold leading-none text-[var(--mf-cream)]">{no}</span>}
                {art}
                <span className="flex gap-0.5" aria-hidden="true">
                  {Array.from({ length: n }, (_, i) => <motion.span key={i} className={`size-2.5 rounded-full border-2 border-[var(--mf-ink)] ${i < got ? 'bg-[var(--mf-ink)]' : ''}`} animate={i === got - 1 ? { scale: [0.5, 1.4, 1] } : { scale: 1 }} />)}
                </span>
              </li>
            ))}
          </ol>
        )}

        {/* dapur */}
        {/* tinggi dapur diatur usePasLayar; kanvas 3D di dalamnya mengikuti tinggi dapur (cqh) */}
        <div
          ref={dapurRef}
          className="relative grid w-full max-w-[520px] place-items-center overflow-hidden rounded-3xl px-3 py-3 [container-type:size]"
          onPointerDown={() => poke(300)}
          onPointerMove={(e) => (e.buttons || e.pointerType === 'touch') && poke(300)}
          style={{ touchAction: phase === 'aduk' ? 'none' : undefined, backgroundColor: '#FFE9C7', backgroundImage: 'linear-gradient(rgba(255,107,87,.1) 2px, transparent 2px), linear-gradient(90deg, rgba(255,107,87,.1) 2px, transparent 2px)', backgroundSize: '36px 36px' }}
        >
          <motion.div key={scene} className="w-[clamp(190px,50vw,270px)]" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} role="img" aria-label={{ mangkuk: 'Mangkuk adonan', dapur: phase === 'loyang' ? 'Adonan dituang ke loyang' : 'Loyang masuk oven', kue: 'Kue' }[scene]}>
            {scene === 'mangkuk' && (
              <div className="relative -mx-[clamp(20px,8vw,90px)] -my-3 h-[calc(100cqh+24px)]">
                <Suspense fallback={bowl2D}>
                  <Adonan3D items={bowl} total={total} prog={prog} stirring={stirring} spoon={phase === 'aduk'} onAduk={poke} warna={r.warna.mentah} className="absolute inset-0" fallback={bowl2D} />
                </Suspense>
              </div>
            )}
            {scene === 'dapur' && (
              <div className="relative -mx-[clamp(20px,8vw,90px)] -my-3 h-[calc(100cqh+24px)]">
                <Suspense fallback={dapur2D}>
                  <Panggang3D shape={shape} coklat={coklat} warna={r.warna} tahap={tahap} className="absolute inset-0" fallback={dapur2D} />
                </Suspense>
                {ting && (
                  <motion.span className="pointer-events-none absolute right-[12%] top-1 font-display text-[clamp(20px,5vw,28px)] font-extrabold text-[var(--mf-ink)]" initial={{ opacity: 0, y: 10, scale: 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 14 }}>
                    ting!
                  </motion.span>
                )}
              </div>
            )}
            {scene === 'kue' && (
              <div className="relative -mx-[clamp(20px,8vw,90px)] -my-3 h-[calc(100cqh+24px)]">
                <Suspense fallback={<Cake shape={shape} baked krim={krim} tops={tops} coklat={coklat} />}>
                  <Kue3D shape={shape} coklat={coklat} warna={bebas ? null : r.warna} krim={krim && KRIM[krim][0]} tops={tops} panas={!bebas} className="absolute inset-0" fallback={<Cake shape={shape} baked krim={krim} tops={tops} coklat={coklat} />} />
                </Suspense>
              </div>
            )}
          </motion.div>
          <motion.div key={beat} className="absolute bottom-1 left-1 w-[min(clamp(60px,16vw,92px),34cqh)]" style={{ aspectRatio: '120 / 138' }} animate={done ? { y: [0, -14, 0, -10, 0] } : { scale: [1, 1.1, 1] }} transition={{ duration: 0.5 }}>
            <Koki happy={done || beat > 0} />
          </motion.div>
          {phase === 'aduk' && (
            <div className="absolute bottom-2 right-3 h-3 w-24 overflow-hidden rounded-full bg-[var(--mf-ink)]/15" role="progressbar" aria-label="Adonan teraduk" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(prog * 100)}>
              <div className="h-full rounded-full bg-[var(--mf-mint)]" style={{ width: `${prog * 100}%`, transition: 'width .12s linear' }} />
            </div>
          )}
        </div>
        <Burst fire={done ? 1 : 0} count={14} radius={170} />
      </div>

      {/* rak: isinya berganti sesuai langkah */}
      <div ref={rak} className="relative z-10 grid justify-items-center gap-2">
        {phase === 'bahan' && (
          <div className="flex flex-wrap justify-center gap-1 min-[360px]:gap-1.5 sm:gap-4">
            {opts.shelf.map((k) => (
              <Tile key={tk(k)} label={ING[k]} shake={shk(k)} glow={g(k === nextIng)} onClick={() => addIng(k)}>
                <Ing k={k} className="pointer-events-none aspect-square w-full" />
              </Tile>
            ))}
          </div>
        )}
        {phase === 'aduk' && (
          <Tile label={prog >= 1 ? 'Rata!' : prog ? `Aduk ${Math.round(prog * 100)}%` : 'Aduk!'} wide glow={!busy.current && !stirring && prog < 1} onClick={() => poke(800)}>
            <SpoonIcon className="pointer-events-none aspect-square w-3/5" />
          </Tile>
        )}
        {phase === 'loyang' && !pan && (
          <div className="flex flex-wrap justify-center gap-1 min-[360px]:gap-1.5 sm:gap-4">
            {opts.pans.map((s) => (
              <Tile key={tk(s)} label={`Loyang ${s}`} shake={shk(s)} glow={g(s === r.shape)} onClick={() => pickPan(s)}>
                <PanIcon shape={s} className="pointer-events-none aspect-square w-full" />
              </Tile>
            ))}
          </div>
        )}
        {phase === 'oven' && (
          <Tile label="Masuk oven!" wide glow={!busy.current} onClick={bake}>
            <Oven />
          </Tile>
        )}
        {phase === 'hias' && (
          <>
            {/* HP: krim dan hiasan mengalir dalam satu kelompok (hemat satu baris rak); layar lebih besar: dua baris seperti biasa */}
            <div className="flex flex-wrap justify-center gap-1 min-[360px]:gap-1.5 sm:contents">
            <div className="flex flex-wrap justify-center gap-1 min-[360px]:gap-1.5 max-sm:contents sm:gap-4">
              {opts.krims.map((k) => (
                <Tile key={tk(k)} label="Krim" shake={shk(k)} glow={g(!krim && k === r.krim)} dim={!bebas && !!krim && krim !== k} onClick={() => pickKrim(k)}>
                  <KrimIcon k={k} className="pointer-events-none aspect-square w-full" />
                </Tile>
              ))}
            </div>
            <div className="flex flex-wrap justify-center gap-1 min-[360px]:gap-1.5 max-sm:contents sm:gap-4">
              {opts.tops.map((t) => (
                <Tile key={tk(t)} label={TOP[t]} shake={shk(t)} glow={g(!!krim && t === r.top)} onClick={() => addTop(t)}>
                  <Top t={t} className="pointer-events-none aspect-square w-full p-1" />
                </Tile>
              ))}
            </div>
            </div>
            {bebas && (
              <div className="flex justify-center gap-3">
                <button type="button" aria-label="Hapus hiasan" className="mf-btn mf-btn--md min-h-12 min-w-12 px-4" onClick={() => { setTops([]); setKrim(null) }}>↺</button>
                <button type="button" aria-label="Kue sudah jadi" className={`mf-btn mf-btn--md mf-btn--ink min-h-12 px-6 ${tops.length ? '' : 'opacity-50'}`} onClick={selesai}>✓ Sudah jadi</button>
              </div>
            )}
          </>
        )}
      </div>
      <p className="text-center">
        <span className="mf-note text-[20px]">{line}</span>
      </p>
    </div>
  )
}

const Resep = (p) => <Kue {...p} />
const Hias = (p) => <Kue {...p} bebas />

export default function KueGame() {
  return (
    <GameShell
      eyebrow="Bikin kue · 3–5 tahun"
      modes={[['resep', 'Ikuti resep', Resep], ['hias', 'Hias bebas', Hias]]}
      note={<>
        <b>Resep (langkah + masukan).</b> Resep itu daftar langkah yang berurutan, dan tiap langkah punya <b>masukan</b>: berapa
        telur, berapa gula. Ganti angkanya, hasilnya ikut berubah. Program komputer bekerja sama: langkahnya tetap, masukannya
        bisa diganti-ganti. Di "Ikuti resep", si kecil menghitung takaran sesuai kartu. Main di rumah: minta ia membaca
        kartu resep buatannya sendiri, "dua sendok gula, tiga stroberi", lalu ikuti bersama.
      </>}
    />
  )
}
