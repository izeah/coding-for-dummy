import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { tumpukan } from '../kata/util.js'
import { Bito, Burst, GameShell, SPARK, pick, say, sfx, usePasLayar } from '../ui.jsx'
import { FIGS, engselKaki, kotak, layout } from './tangramData.js'
import HEWAN from './tangramHewan.js'
import KATA_HEWAN from '../kata/hewan.js'
import Latar from './tangramScene.jsx'

/* Tangram: potongan berwarna (sudah menghadap benar, tanpa putar) diseret ke siluet gelap.
   Dilepas dekat tempatnya, potongan menempel sendiri. Semua digambar dalam satu SVG berukuran tetap
   (koordinat 0–100 × 0–142), jadi tata letaknya sama di semua layar dan hanya diskalakan.
   Tiap mode punya 100 gambar (20 per level); ronde ke-n memakai level n dan memilih acak dari 20 gambar level itu. */
const W = 100, H = 142
const K = '#3A3350'
const CREAM = '#FFF3D6'
const FB = { transformBox: 'fill-box', transformOrigin: 'center' }
const WARNA = {
  coral: ['var(--mf-coral)', 'merah'], sun: ['var(--mf-sun)', 'kuning'], mint: ['var(--mf-mint)', 'hijau'],
  ungu: ['var(--mf-ungu)', 'ungu'], blush: ['var(--mf-blush)', 'merah muda'],
}

// benda tambahan boleh belum ada: import.meta.glob mengembalikan {} kalau filenya tidak ada, jadi permainan tetap jalan
const BENDA = Object.values(import.meta.glob('./tangramBenda.js', { eager: true, import: 'default' }))[0] ?? []
const SEMUA = { hewan: [...FIGS.hewan, ...HEWAN], benda: [...FIGS.benda, ...BENDA] }

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const str = (pts) => pts.map((q) => q.join(',')).join(' ')

// mode dev saja: ?fig=unta di alamat langsung membuka gambar itu (di mode mana pun)
const DEV_FIG = import.meta.env.DEV ? new URLSearchParams(location.search).get('fig') : null

/* Randomizer: gambar tiap level dikocok seperti tumpukan kartu (pola Kenal kata), jadi 20 gambar level itu keluar
   semua sebelum ada yang terulang, dan posisinya disimpan di localStorage per mode + level. Hanya membaca kartu teratas;
   tumpukan maju lewat maju() di efek (sekali per ronde, juga di StrictMode yang memanggil penginisialisasi dua kali). */
const maju = (mode, round) => { const n = SEMUA[mode].filter((f) => f.lv === round + 1).length; if (n && !DEV_FIG) tumpukan(`tangram-${mode}-${round + 1}`, n).next() }
function pilih(mode, round) {
  if (DEV_FIG) {
    const f = SEMUA[mode].find((g) => g.id === DEV_FIG) ?? [...SEMUA.hewan, ...SEMUA.benda].find((g) => g.id === DEV_FIG)
    if (f) return f
  }
  const lv = round + 1
  const pool = SEMUA[mode].filter((f) => f.lv === lv)
  if (!pool.length) return SEMUA[mode][round % SEMUA[mode].length]
  return pool[tumpukan(`tangram-${mode}-${lv}`, pool.length).now]
}

// suara nama gambar: 'kata:hewan-kuda' = rekaman Kenal kata, selain itu file di public/suara; belum ada = suara perangkat
const suaraNama = (fig) => {
  const s = fig.suara ?? `tangram-${fig.id}`
  return { file: s.startsWith('kata:') ? `kata/suara/${s.slice(5)}` : `suara/${s}`, teks: `${fig.nama}!` }
}

/* Gambar hewan jadi: tanpa pujian. "<Nama>! <deskripsi suaranya>" (suara/tangram-hewan-<id>), lalu suara asli hewan itu:
   rekaman asli kata/suara-hewan/<kunci>, cadangannya efek suara buatan AI kata/suara-hewan-ai/<kunci>. Kunci diambil dari
   kolom ke-4 src/kata/hewan.js (sama dengan Kenal kata). Klip deskripsi belum ada = nama saja seperti dulu. */
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const KUNCI = Object.fromEntries(KATA_HEWAN.map((h) => [slug(h.nama), h.suara]))
const suaraHewan = (fig) => {
  const nama = suaraNama(fig)
  const k = KUNCI[fig.suara?.startsWith('kata:hewan-') ? fig.suara.slice(11) : fig.id]
  return [
    { file: `suara/tangram-hewan-${fig.id}`, cadangan: nama.file, teks: nama.teks },
    ...(k ? [{ file: `kata/suara-hewan/${k}`, cadangan: `kata/suara-hewan-ai/${k}` }] : []),
  ]
}

/* ---------- hiasan saat jadi (koordinat petak, bergaya Bito: mata bulat, pipi merah muda) ---------- */
const Eye = ({ x, y, r = 0.3 }) => (
  <g>
    <ellipse cx={x} cy={y} rx={r} ry={r * 1.3} fill={K} />
    <circle cx={x + r * 0.35} cy={y - r * 0.5} r={r * 0.35} fill={CREAM} />
  </g>
)
const Cheek = ({ x, y, r = 0.35 }) => <circle cx={x} cy={y} r={r} fill="#FF8C7A" opacity=".6" />
const line = { fill: 'none', stroke: K, strokeWidth: 0.12, strokeLinecap: 'round' }

const DECO = {
  kucing: (
    <>
      <polygon points="2.3,1.8 2.3,2.7 3.2,2.7" fill="#FFB7AA" />
      <polygon points="5.7,1.8 5.7,2.7 4.8,2.7" fill="#FFB7AA" />
      <Eye x={3.1} y={4.9} /><Eye x={4.9} y={4.9} />
      <Cheek x={2.6} y={5.9} /><Cheek x={5.4} y={5.9} />
      <polygon points="3.8,5.5 4.2,5.5 4,5.8" fill="var(--mf-coral)" />
      <path d="M4 5.8Q3.7 6.3 3.3 6.1M4 5.8Q4.3 6.3 4.7 6.1M2.1 5.6L1 5.3M2.1 6L1 6.3M5.9 5.6L7 5.3M5.9 6L7 6.3" {...line} />
    </>
  ),
  ikan: (
    <>
      <Eye x={2.8} y={3.9} r={0.4} /><Cheek x={2.2} y={5} r={0.32} />
      <path d="M0.4 4.2Q1 4.7 1.6 4.4M3.9 2.7Q3.2 4 3.9 5.3M6 3.4V4.6" {...line} opacity=".7" />
      <g fill="none" stroke="var(--mf-ungu)" strokeWidth=".1"><circle cx="-0.7" cy="3.3" r=".22" /><circle cx="-1.2" cy="2.5" r=".16" /></g>
    </>
  ),
  bebek: (
    <>
      <path d="M2 4.1Q4 3.7 5 5.1Q3 6 2 4.1Z" fill="#EAD08C" />
      <Eye x={6.2} y={1.9} r={0.22} /><Cheek x={5.5} y={2.5} r={0.3} />
    </>
  ),
  kelinci: (
    <>
      <polygon points="4.2,1.2 4.2,2.8 4.7,2.8" fill="#FFB7AA" />
      <polygon points="6.8,1.2 6.8,2.8 6.3,2.8" fill="#FFB7AA" />
      <ellipse cx="4.2" cy="8.4" rx="1.2" ry="1.5" fill={CREAM} opacity=".75" />
      <Eye x={5.7} y={4.2} r={0.25} /><Cheek x={5.4} y={5.2} />
      <circle cx="6.85" cy="4.9" r=".22" fill="var(--mf-coral)" />
      <path d="M6.7 5.2Q6.4 5.6 6 5.4M6.7 9.2V10M7.3 9.2V10" {...line} />
    </>
  ),
  unta: (
    <>
      <path d="M1.4 5.5H6.6M1.4 6.2H6.6" fill="none" stroke="#EAD08C" strokeWidth=".25" strokeDasharray=".7 .5" />
      <polygon points="9.5,2 9.7,1.2 10.1,2" fill="var(--mf-ungu)" />
      <Eye x={10.1} y={2.9} r={0.22} /><Cheek x={9.7} y={3.5} r={0.3} />
      <circle cx="10.8" cy="3.4" r=".12" fill={K} />
      <path d="M10.9 3.7Q10.5 4 10.1 3.8" {...line} />
    </>
  ),
  rumah: (
    <>
      <circle cx="4" cy="3.1" r=".55" fill={CREAM} stroke={K} strokeWidth=".12" />
    </>
  ),
  perahu: (
    <>
      <polygon points="4,2.6 4,3.4 1.96,3.4 2.44,2.6" fill={CREAM} opacity=".85" />
      <path d="M4 -0.2V5" {...line} strokeWidth=".18" />
      <polygon points="4,-0.2 5.5,0.3 4,0.8" fill="var(--mf-sun)" />
      <circle cx="3.2" cy="6" r=".38" fill={CREAM} stroke={K} strokeWidth=".12" /><circle cx="4.8" cy="6" r=".38" fill={CREAM} stroke={K} strokeWidth=".12" />
      <path d="M-1 7.6q.8 -.7 1.6 0t1.6 0t1.6 0t1.6 0t1.6 0t1.6 0t1.6 0" fill="none" stroke="var(--mf-ungu)" strokeWidth=".22" strokeLinecap="round" />
    </>
  ),
  pesawat: (
    <>
      <path d="M1 4.7H7" fill="none" stroke="var(--mf-coral)" strokeWidth=".25" />
      {[2.8, 3.9, 5].map((x) => <circle key={x} cx={x} cy="4" r=".3" fill={CREAM} stroke={K} strokeWidth=".1" />)}
      <polygon points="7.3,3.5 8.2,4 7.3,4.2" fill={CREAM} />
    </>
  ),
  roket: (
    <>
      <path d="M2 5.3H6" {...line} stroke={CREAM} strokeWidth=".2" />
      <circle cx="4" cy="3.9" r=".85" fill={CREAM} stroke={K} strokeWidth=".15" />
      <circle cx="4" cy="3.9" r=".5" fill="var(--mf-mint)" />
      <polygon points="3.6,8.2 4.4,8.2 4,9.2" fill={CREAM} opacity=".85" />
      <g fill={CREAM} stroke={K} strokeWidth=".08" opacity=".85"><circle cx="2.8" cy="10.4" r=".4" /><circle cx="5.2" cy="10.6" r=".35" /></g>
    </>
  ),
  istana: (
    <>
      <rect x="1.1" y="5" width=".8" height="1.3" rx=".4" fill={K} /><rect x="8.1" y="5" width=".8" height="1.3" rx=".4" fill={K} />
      <circle cx="5" cy="4.2" r=".3" fill={CREAM} />
      <path d="M1.5 1V-.5M8.5 1V-.5" {...line} />
    </>
  ),
}

/* ---------- animasi "hidup" setelah semua potongan pas ----------
   Urutannya: gambar membal (pop), kilau menyapu, lalu gambar bergerak sesuai bendanya (ikan berenang, kelinci melompat,
   roket menyala) berulang sampai ronde berganti. Partikel di HIDUP memakai koordinat petak, sama seperti DECO. */
const ALIVE = {
  kucing: { animate: { rotate: [0, -5, 5, -3, 0], y: [0, -3, 0, 0, 0] }, transition: { duration: 1.3 } },
  ikan: { animate: { x: [0, 8, 0, -8, 0], y: [0, -4, 0, 3, 0], rotate: [0, 4, 0, -4, 0] }, transition: { duration: 3 } },
  bebek: { animate: { rotate: [-5, 5, -5], y: [0, -1.5, 0, -1.5, 0] }, transition: { duration: 0.9 } },
  kelinci: { animate: { y: [0, -14, 0, 0], scaleY: [1, 1.06, 0.9, 1] }, transition: { duration: 0.9, times: [0, 0.4, 0.75, 1] } },
  unta: { animate: { y: [0, -1.2, 0], rotate: [-1, 1, -1] }, transition: { duration: 0.6 } }, // tanah yang bergeser, unta melangkah di tempat
  rumah: { animate: { scale: [1, 1.015, 1] }, transition: { duration: 2 } },
  perahu: { animate: { rotate: [-5, 5, -5], y: [0, 2, 0] }, transition: { duration: 2 } },
  pesawat: { animate: { x: [0, 8, 0, -4, 0], y: [0, -6, 0, -3, 0], rotate: [-3, 3, -3] }, transition: { duration: 2.4 } },
  roket: { animate: { y: [0, -1, 0, -12, -12, 0], x: [0, -0.8, 0.8, 0, 0, 0] }, transition: { duration: 2.4, times: [0, 0.1, 0.2, 0.5, 0.75, 1] } },
  istana: { animate: { scale: [1, 1.025, 1] }, transition: { duration: 1.4 } },
}
const loop = (t, extra = {}) => ({ repeat: Infinity, ease: 'easeInOut', ...t, ...extra })

/* gerak tiap potongan setelah jadi (indeks = urutan potongan di tangramData): kaki melangkah, telinga bergoyang,
   ekor mengibas, layar berkibar. o = titik putar di dalam potongan itu sendiri. */
const kaki = (a, d) => ({ o: '50% 0%', animate: { rotate: [a, -a, a] }, transition: { duration: d } })
const GERAK = {
  unta: { 3: { o: '0% 100%', animate: { rotate: [-4, 4, -4] }, transition: { duration: 0.6 } }, 4: { o: '0% 100%', animate: { rotate: [-6, 6, -6], y: [0, 0.6, 0] }, transition: { duration: 0.6 } }, 5: kaki(16, 0.6), 6: kaki(-16, 0.6) },
  kelinci: { 0: { o: '50% 100%', animate: { rotate: [0, -14, 0, 0] }, transition: { duration: 0.9 } }, 1: { o: '50% 100%', animate: { rotate: [0, 14, 0, 0] }, transition: { duration: 0.9 } }, 5: { o: '0% 0%', animate: { rotate: [0, -25, 10, 0] }, transition: { duration: 0.9, times: [0, 0.4, 0.75, 1] } } },
  kucing: { 1: { o: '50% 100%', animate: { rotate: [0, -16, 0, 0, 0] }, transition: { duration: 1.3 } }, 2: { o: '50% 100%', animate: { rotate: [0, 0, 0, 16, 0] }, transition: { duration: 1.3 } } },
  ikan: { 3: { o: '0% 50%', animate: { scaleX: [1, 0.55, 1], skewY: [0, 10, 0] }, transition: { duration: 0.45 } }, 2: { o: '50% 100%', animate: { rotate: [-8, 8, -8] }, transition: { duration: 0.9 } } },
  bebek: { 2: { o: '100% 100%', animate: { rotate: [-12, 12, -12] }, transition: { duration: 0.45 } }, 3: { o: '50% 100%', animate: { rotate: [0, -6, 0, 4, 0] }, transition: { duration: 1.8 } }, 4: { o: '0% 50%', animate: { scaleY: [1, 1, 0.6, 1, 1] }, transition: { duration: 1.8 } } },
  perahu: { 0: { o: '100% 100%', animate: { scaleX: [1, 1.08, 0.96, 1] }, transition: { duration: 1.2 } } },
  pesawat: { 3: { o: '50% 0%', animate: { scaleY: [1, 0.92, 1] }, transition: { duration: 1.2 } }, 4: { o: '50% 100%', animate: { scaleY: [1, 0.92, 1] }, transition: { duration: 1.2 } } },
  roket: { 2: { o: '100% 0%', animate: { rotate: [-3, 3, -3] }, transition: { duration: 0.3 } }, 3: { o: '0% 0%', animate: { rotate: [3, -3, 3] }, transition: { duration: 0.3 } } },
}
const engsel = (o) => ({ transformBox: 'fill-box', transformOrigin: o })
// pintu dan daun jendela yang membuka lalu menutup lagi
const Buka = ({ o, d = 0, children }) => (
  <motion.g style={engsel(o)} animate={{ scaleX: [1, 1, 0.12, 0.12, 1] }} transition={loop({ duration: 4.4, times: [0, 0.15, 0.35, 0.8, 1], delay: d })}>{children}</motion.g>
)
function Jendela({ x, y, w, d }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={w} rx=".1" fill="#FFE08A" stroke={K} strokeWidth=".12" />
      <motion.circle cx={x + w / 2} cy={y + w / 2} r={w * 0.22} fill="#FFF6D0" animate={{ opacity: [0, 0, 1, 1, 0] }} transition={loop({ duration: 4.4, times: [0, 0.15, 0.35, 0.8, 1], delay: d })} />
      <Buka o="0% 50%" d={d}><rect x={x} y={y} width={w / 2} height={w} fill={CREAM} stroke={K} strokeWidth=".12" /><path d={`M${x + w / 4} ${y + 0.15}V${y + w - 0.15}`} {...line} /></Buka>
      <Buka o="100% 50%" d={d}><rect x={x + w / 2} y={y} width={w / 2} height={w} fill={CREAM} stroke={K} strokeWidth=".12" /><path d={`M${x + (3 * w) / 4} ${y + 0.15}V${y + w - 0.15}`} {...line} /></Buka>
    </g>
  )
}
const Heart = ({ x, y, d }) => (
  <motion.path
    d={`M${x} ${y + 0.35}c-.6-.45-.9-.75-.9-1.05a.45.45 0 0 1 .9-.2a.45.45 0 0 1 .9.2c0 .3-.3.6-.9 1.05z`}
    fill="var(--mf-coral)" initial={{ opacity: 0 }}
    animate={{ y: [0, -2.4], opacity: [0, 1, 0], scale: [0.6, 1.2] }} style={FB}
    transition={{ repeat: Infinity, duration: 1.6, delay: d }}
  />
)
const Puff = ({ x, y, dx = 0, dy = -2.2, r = 0.45, d = 0, fill = CREAM, dur = 1.6 }) => (
  <motion.circle cx={x} cy={y} r={r} fill={fill} initial={{ opacity: 0 }}
    animate={{ x: [0, dx], y: [0, dy], opacity: [0, 0.85, 0], scale: [0.5, 1.6] }} style={FB}
    transition={{ repeat: Infinity, duration: dur, delay: d, ease: 'easeOut' }} />
)
const Note = ({ x, y, d }) => (
  <motion.text x={x} y={y} fontSize="1.1" fontWeight="800" fill="var(--mf-ungu-2)" initial={{ opacity: 0 }}
    animate={{ y: [0, -2], x: [0, 0.8], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1.5, delay: d }}>♪</motion.text>
)
function Firework({ x, y, d, c }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: 8 }, (_, k) => {
        const a = (k / 8) * Math.PI * 2
        return (
          <motion.circle key={k} r=".18" fill={c} initial={{ opacity: 0 }}
            animate={{ cx: [0, Math.cos(a) * 1.4], cy: [0, Math.sin(a) * 1.4], opacity: [0, 1, 0] }}
            transition={{ repeat: Infinity, duration: 1.1, delay: d, repeatDelay: 0.6, ease: 'easeOut' }} />
        )
      })}
    </g>
  )
}
const HIDUP = {
  kucing: <>{[0, 0.55, 1.1].map((d, i) => <Heart key={i} x={3 + i} y={1.2} d={d} />)}</>,
  ikan: <>{[0, 0.5, 1].map((d, i) => <Puff key={i} x={-0.6 + i * 0.2} y={3.4} dy={-3} r={0.25} d={d} fill="none" />)}
    {[0, 0.5, 1].map((d, i) => <motion.circle key={`b${i}`} cx={-0.6} cy={3.4} r=".25" fill="none" stroke="var(--mf-ungu)" strokeWidth=".1" initial={{ opacity: 0 }} animate={{ cy: [3.4, 0], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1.5, delay: d }} />)}</>,
  bebek: <>
    {[0, 0.6].map((d, i) => <Note key={i} x={9.2} y={1.6} d={d} />)}
    {[[2.5, 18], [5.5, -18]].map(([x, a]) => (
      <motion.path key={x} d={`M${x} 6V6.9M${x - 0.4} 6.9H${x + 0.4}`} fill="none" stroke="var(--mf-coral)" strokeWidth=".25" strokeLinecap="round"
        style={engsel('50% 0%')} animate={{ rotate: [a, -a, a] }} transition={loop({ duration: 0.45 })} />
    ))}
  </>,
  kelinci: <>{[-1, 1].map((s, i) => <Puff key={i} x={4} y={10.1} dx={s * 1.8} dy={-0.4} r={0.35} d={0.5} dur={0.9} />)}</>,
  unta: <>{[0, 0.4, 0.8].map((d, i) => <Puff key={i} x={1.5} y={9} dx={-1.6} dy={-0.6} r={0.3} d={d} fill="#EAD08C" dur={1.2} />)}</>,
  rumah: <>
    {[0, 0.55, 1.1].map((d, i) => <Puff key={i} x={5.6} y={1.6} dx={0.8} dy={-2.6} r={0.4} d={d} dur={1.7} />)}
    {/* pintu: di baliknya ruangan yang terang */}
    <rect x="2.5" y="5.8" width="1.4" height="2.2" rx=".15" fill="#FFD36B" />
    <rect x="2.75" y="6.9" width=".9" height="1.1" rx=".2" fill="#E9A23B" opacity=".6" />
    <Buka o="0% 50%"><rect x="2.5" y="5.8" width="1.4" height="2.2" rx=".15" fill="var(--mf-ungu-2)" stroke={K} strokeWidth=".1" /><circle cx="3.7" cy="6.95" r=".1" fill="var(--mf-sun)" /></Buka>
    <Jendela x={4.4} y={5} w={1.2} d={0.4} />
    <Jendela x={6.5} y={6.4} w={1} d={0.8} />
  </>,
  perahu: <>{[1, 3.5, 6].map((x, i) => <motion.path key={i} d={`M${x} 8.1q.5 -.5 1 0`} fill="none" stroke={CREAM} strokeWidth=".16" strokeLinecap="round" animate={{ opacity: [0, 1, 0], x: [0, -0.8] }} transition={loop({ duration: 1.4, delay: i * 0.4 })} />)}</>,
  pesawat: <>{[[2, 0], [6.6, 1.1]].map(([y, d], i) => (
    <motion.g key={i} initial={{ x: 11 }} animate={{ x: [11, -3] }} transition={{ repeat: Infinity, duration: 2.2, delay: d, ease: 'linear' }}>
      <ellipse cx="0" cy={y} rx="1" ry=".45" fill={CREAM} opacity=".85" /><ellipse cx=".7" cy={y - 0.25} rx=".6" ry=".45" fill={CREAM} opacity=".85" />
    </motion.g>
  ))}</>,
  roket: <>
    <motion.polygon points="3.3,10 4.7,10 4,12.4" fill="var(--mf-sun)" style={{ transformBox: 'fill-box', transformOrigin: '50% 0%' }} animate={{ scaleY: [0.7, 1.3, 0.8, 1.2], opacity: [0.9, 1, 0.9] }} transition={loop({ duration: 0.3 })} />
    <motion.polygon points="3.6,10 4.4,10 4,11.4" fill="var(--mf-coral)" style={{ transformBox: 'fill-box', transformOrigin: '50% 0%' }} animate={{ scaleY: [1.2, 0.7, 1.3] }} transition={loop({ duration: 0.25 })} />
    {[0, 0.3, 0.6].map((d, i) => <Puff key={i} x={4} y={11.6} dx={(i - 1) * 1.6} dy={1.2} r={0.4} d={d} dur={1} />)}
  </>,
  istana: <>
    <clipPath id="tg-gerbang"><path d="M4.4 7V6.1A.6 .6 0 0 1 5.6 6.1V7Z" /></clipPath>
    <path d="M4.4 7V6.1A.6 .6 0 0 1 5.6 6.1V7Z" fill="#FFD36B" />
    <g clipPath="url(#tg-gerbang)">
      <Buka o="0% 50%"><rect x="4.4" y="5.4" width=".6" height="1.7" fill="#8A5A3B" stroke={K} strokeWidth=".06" /></Buka>
      <Buka o="100% 50%"><rect x="5" y="5.4" width=".6" height="1.7" fill="#8A5A3B" stroke={K} strokeWidth=".06" /></Buka>
    </g>
    <motion.polygon points="1.5,-.5 2.7,-.1 1.5,.3" fill="var(--mf-sun)" style={engsel('0% 50%')} animate={{ scaleX: [1, 0.75, 1], skewY: [0, 8, 0] }} transition={loop({ duration: 0.7 })} />
    <motion.polygon points="8.5,-.5 7.3,-.1 8.5,.3" fill="var(--mf-sun)" style={engsel('100% 50%')} animate={{ scaleX: [1, 0.75, 1], skewY: [0, -8, 0] }} transition={loop({ duration: 0.7, delay: 0.2 })} />
    <Firework x={1.5} y={-1.8} d={0} c="var(--mf-sun)" />
    <Firework x={8.5} y={-1.6} d={0.5} c="var(--mf-mint)" />
    <Firework x={5} y={0.6} d={1} c="var(--mf-coral)" />
  </>,
}

/* ---------- gambar baru (tangramHewan.js, tangramBenda.js): hiasan, gerak, dan partikel umum dari datanya ----------
   Koordinat petak, sama dengan DECO/HIDUP di atas. Gambar yang punya entri khusus di DECO/ALIVE/GERAK/HIDUP tetap memakai itu. */
const WARNA_HIAS = { gelap: K, krim: CREAM, putih: '#fff' }
const warnaHias = (c = 'gelap') => WARNA_HIAS[c] ?? WARNA[c]?.[0] ?? c

// arah hadap: mata di separuh kanan = menghadap kanan (benda tanpa mata dianggap menghadap kanan)
function hadap(fig) {
  const { minx, maxx } = kotak(fig)
  const m = fig.mata?.[0]
  return m && m[0] < (minx + maxx) / 2 ? -1 : 1
}

// bintik, garis hias, pipi, lalu mata bergaya Bito
function Hias({ fig }) {
  const { minx, maxx } = kotak(fig)
  const cx = (minx + maxx) / 2
  const mata = fig.mata ?? []
  const pipi = fig.pipi === false ? [] : fig.pipi
    ?? mata.map(([x, y, r = 0.3]) => [x + (mata.length > 1 ? (x < cx ? -0.6 : 0.6) : x > cx ? -0.5 : 0.5), y + r * 3, 0.38])
  return (
    <>
      {(fig.bintik ?? []).map(([x, y, r, c, ry], i) => <ellipse key={`b${i}`} cx={x} cy={y} rx={r} ry={ry ?? r} fill={warnaHias(c)} />)}
      {(fig.hias ?? []).map((h, i) => {
        const [d, c, t = 0.14] = typeof h === 'string' ? [h] : h
        return t === 0 ? <path key={`h${i}`} d={d} fill={warnaHias(c)} /> : <path key={`h${i}`} d={d} {...line} stroke={warnaHias(c)} strokeWidth={t} />
      })}
      {pipi.map(([x, y, r], i) => <Cheek key={`p${i}`} x={x} y={y} r={r} />)}
      {mata.map(([x, y, r], i) => <Eye key={`m${i}`} x={x} y={y} r={r} />)}
    </>
  )
}

// seluruh gambar bergerak sesuai `gerak` (latarnya ikut bergeser untuk jalan, lari, melaju, terbang, dll.)
const GERAK_UMUM = {
  jalan: { animate: { y: [0, -1, 0], rotate: [-1, 1, -1] }, transition: { duration: 0.7 } },
  lari: { animate: { y: [0, -2.5, 0], rotate: [-2, 2, -2] }, transition: { duration: 0.45 } },
  lompat: { animate: { y: [0, -14, 0, 0], scaleY: [1, 1.05, 0.92, 1] }, transition: { duration: 1, times: [0, 0.4, 0.75, 1] } },
  renang: { animate: { x: [0, 6, 0, -6, 0], y: [0, -3, 0, 3, 0], rotate: [0, 3, 0, -3, 0] }, transition: { duration: 3 } },
  terbang: { animate: { y: [0, -6, 0], x: [0, 2, 0], rotate: [-3, 3, -3] }, transition: { duration: 1.6 } },
  merayap: { animate: { x: [0, 1.5, 0], scaleX: [1, 1.04, 1] }, transition: { duration: 1.6 } },
  melata: { animate: { x: [-3, 3, -3], skewX: [-4, 4, -4] }, transition: { duration: 1.4 } },
  goyang: { animate: { rotate: [0, -4, 4, -3, 0] }, transition: { duration: 1.6 } },
  melaju: { animate: { y: [0, -0.7, 0] }, transition: { duration: 0.3 } },
  berlayar: { animate: { rotate: [-4, 4, -4], y: [0, 2, 0] }, transition: { duration: 2 } },
  meluncur: { animate: { y: [0, -1, 0, -12, -12, 0], x: [0, -0.8, 0.8, 0, 0, 0] }, transition: { duration: 2.4, times: [0, 0.1, 0.2, 0.5, 0.75, 1] } },
  berputar: { animate: { scale: [1, 1.02, 1] }, transition: { duration: 2 } },
  menyala: { animate: { scale: [1, 1.03, 1] }, transition: { duration: 1.2 } },
  berbunyi: { animate: { rotate: [0, -3, 3, -3, 3, 0], y: [0, -2, 0, 0, 0, 0] }, transition: { duration: 1.2 } },
  diam: { animate: { scale: [1, 1.015, 1] }, transition: { duration: 2.2 } },
  mengembung: { animate: { scale: [1, 1.2, 1.2, 1] }, transition: { duration: 2.6, times: [0, 0.3, 0.7, 1] } },
}

/* potongan `kaki` bergerak sendiri: berayun/mengepak di engselnya (titik tengah sisi yang menempel ke badan),
   roda dan baling-baling segi delapan berputar di tengahnya, nyala api berdenyut. urut = urutan di daftar kaki (selang-seling arah). */
function gayaKaki(fig, i) {
  const urut = (fig.kaki ?? []).indexOf(i)
  if (urut < 0) return null
  const g = fig.gerak, e = engselKaki(fig, i), sg = urut % 2 ? -1 : 1
  const ayun = (a, d, extra = {}) => ({ o: e.o, animate: { rotate: [a * sg, -a * sg, a * sg] }, transition: { duration: d, ...extra } })
  if (g === 'berputar') return { putar: true } // diputar bersama mengelilingi poros gabungan (lihat Susun)
  const bulat = e.n >= 8 && e.w / e.h > 0.6 && e.w / e.h < 1.6 // roda, bola, baling-baling bundar
  const putar = (d) => ({ o: '50% 50%', animate: { rotate: [0, 360] }, transition: { duration: d, ease: 'linear' } })
  if (g === 'terbang' && e.datar && e.w > e.h * 2.5) return { o: e.o, animate: { scaleX: [1, -1, 1] }, transition: { duration: 0.25, ease: 'linear' } } // baling-baling tipis dilihat dari samping
  if (bulat && g !== 'menyala') return putar(g === 'melaju' ? 0.6 : 0.35)
  if (g === 'melaju') return ayun(6, 0.5)
  switch (g) {
    case 'menyala': return { o: e.o, animate: { scale: [1, 1.14, 0.94, 1], opacity: [1, 0.7, 1, 0.85, 1] }, transition: { duration: 0.7, delay: urut * 0.25 } }
    case 'terbang':
      return e.datar ? ayun(22, 0.4) : { o: e.o, animate: { scaleX: [1, 0.55, 1], rotate: [0, 6 * sg, 0] }, transition: { duration: 0.35 } }
    case 'jalan': return ayun(14, 0.7)
    case 'lari': return ayun(22, 0.45)
    case 'merayap': return ayun(8, 1.6)
    case 'lompat': return { o: e.o, animate: { rotate: [0, -20 * sg, 10 * sg, 0] }, transition: { duration: 1, times: [0, 0.4, 0.75, 1] } }
    case 'renang': case 'mengembung': return ayun(14, 0.6)
    case 'melata': return ayun(6, 1.4)
    case 'berlayar': return { o: e.o, animate: { scaleX: [1, 1.08, 0.96, 1] }, transition: { duration: 1.2 } }
    case 'berbunyi': return ayun(10, 0.25)
    case 'meluncur': return { o: e.o, animate: { scaleY: [0.8, 1.2, 0.9, 1.1] }, transition: { duration: 0.3 } }
    case 'diam': return ayun(4, 2.4)
    default: return ayun(12, 1.4) // goyang
  }
}
// poros putar gabungan untuk gerak 'berputar' (kincir, bianglala): rata-rata engsel semua potongan kaki, dalam petak
function poros(fig) {
  const es = (fig.kaki ?? []).map((i) => engselKaki(fig, i))
  return es.length ? [es.reduce((a, e) => a + e.x, 0) / es.length, es.reduce((a, e) => a + e.y, 0) / es.length] : [0, 0]
}

const Kilau = ({ x, y, d }) => (
  <motion.path d={`M${x} ${y - 0.7}L${x + 0.2} ${y - 0.2}L${x + 0.7} ${y}L${x + 0.2} ${y + 0.2}L${x} ${y + 0.7}L${x - 0.2} ${y + 0.2}L${x - 0.7} ${y}L${x - 0.2} ${y - 0.2}Z`}
    fill="var(--mf-sun)" style={FB} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0], scale: [0.4, 1.3, 0.4], rotate: [0, 90] }}
    transition={{ repeat: Infinity, duration: 1.4, delay: d }} />
)
// partikel umum setelah jadi: debu di kaki, gelembung, angin, nada, kilau, hati
function HidupUmum({ fig, mode }) {
  const { minx, maxx, miny, maxy } = kotak(fig)
  const dir = hadap(fig), cx = (minx + maxx) / 2
  const depan = dir > 0 ? maxx : minx, belakang = dir > 0 ? minx : maxx
  const g = fig.gerak
  if (['jalan', 'lari', 'merayap', 'melaju'].includes(g)) {
    const lama = g === 'merayap' ? 2 : g === 'lari' ? 0.8 : 1.1
    return <>{[0, 0.4, 0.8].map((d, i) => <Puff key={i} x={belakang + dir * 1.2} y={maxy - 0.3} dx={-dir * 2} dy={-0.7} r={0.35} d={d} dur={lama} />)}</>
  }
  if (g === 'lompat') return <>{[-1, 1].map((s, i) => <Puff key={i} x={cx} y={maxy} dx={s * 2} dy={-0.4} r={0.4} d={0.5} dur={1} />)}</>
  if (g === 'renang' || g === 'mengembung') {
    return <>{[0, 0.5, 1].map((d, i) => <motion.circle key={i} cx={depan + dir * 0.6} cy={(miny + maxy) / 2} r={0.22 + i * 0.06} fill="none" stroke="#fff" strokeWidth=".1"
      initial={{ opacity: 0 }} animate={{ cy: [(miny + maxy) / 2, miny - 2], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1.5, delay: d }} />)}</>
  }
  if (g === 'terbang') {
    return <>{[0.25, 0.55, 0.8].map((f, i) => <motion.path key={i} d={`M${belakang} ${miny + (maxy - miny) * f}h${-dir * 1.6}`} {...line} stroke="#fff" strokeWidth=".18"
      initial={{ opacity: 0 }} animate={{ x: [0, -dir * 2.4], opacity: [0, 0.9, 0] }} transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.3 }} />)}</>
  }
  if (g === 'berbunyi') return <>{[0, 0.6].map((d, i) => <Note key={i} x={depan - dir * 0.5} y={miny + 0.5} d={d} />)}</>
  if (g === 'berlayar') {
    return <>{[0.2, 0.5, 0.8].map((f, i) => <motion.path key={i} d={`M${minx + (maxx - minx) * f} ${maxy + 0.3}q.5 -.5 1 0`} fill="none" stroke={CREAM} strokeWidth=".16" strokeLinecap="round"
      animate={{ opacity: [0, 1, 0], x: [0, -0.8] }} transition={loop({ duration: 1.4, delay: i * 0.4 })} />)}</>
  }
  if (g === 'meluncur') return <>{[0, 0.3, 0.6].map((d, i) => <Puff key={i} x={cx} y={maxy + 0.5} dx={(i - 1) * 1.6} dy={1.2} r={0.4} d={d} dur={1} />)}</>
  if (mode === 'hewan' && !['menyala', 'berputar'].includes(g)) return <>{[0, 0.55, 1.1].map((d, i) => <Heart key={i} x={cx - 1 + i} y={miny - 0.2} d={d} />)}</>
  return <>{[[minx - 0.5, miny + 0.5], [maxx + 0.5, miny + 1.5], [cx, miny - 0.8]].map(([x, y], i) => <Kilau key={i} x={x} y={y} d={i * 0.45} />)}</>
}

function Susun({ round, onWin, mode }) {
  const [root, papan, kertas] = usePasLayar(300, 720) // papan (termasuk baki kepingan) setinggi sisa layar
  const [{ fig, L, KK, PO }] = useState(() => {
    const fig = pilih(mode, round)
    const L = layout(fig)
    const [px, py] = poros(fig)
    return { fig, L, KK: fig.pieces.map((_, i) => GERAK[fig.id]?.[i] ?? gayaKaki(fig, i)), PO: [px * L.s + L.ox, py * L.s + L.oy] }
  })
  const hidup = ALIVE[fig.id] ?? GERAK_UMUM[fig.gerak] ?? GERAK_UMUM.diam
  const n = L.ps.length
  const SNAP = clamp(L.s * 0.9, 8, 12) // jarak tempel (satuan SVG, ±30–40 px di HP)
  const svg = useRef(null)
  const drag = useRef(null)
  const spoken = useRef(false)
  const [offs, setOffs] = useState(() => L.ps.map((p) => p.tray))
  const [slotOf, setSlotOf] = useState(() => Array(n).fill(-1)) // potongan i menempel di tempat j
  const [order, setOrder] = useState(() => L.ps.map((_, i) => i)) // urutan gambar: yang terakhir disentuh paling atas
  const [grab, setGrab] = useState(-1)
  const [near, setNear] = useState(-1)
  const [hint, setHint] = useState(-1)
  const [idle, setIdle] = useState(0) // naik tiap sentuhan; petunjuk diam menghitung ulang dari nol
  const placed = slotOf.filter((j) => j >= 0).length
  const done = placed === n

  const majuSekali = useRef(false)
  useEffect(() => { if (!majuSekali.current) { majuSekali.current = true; maju(mode, round) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (round === 0) say(`tangram-${mode}`) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // mode dev saja: window.__tgJadi() memasang semua potongan (untuk cek tampilan akhir di browser tanpa menyeret)
  useEffect(() => { if (import.meta.env.DEV) window.__tgJadi = () => { setOffs(L.ps.map(() => [0, 0])); setSlotOf(L.ps.map((_, i) => i)); jadi() } }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // semua potongan menempel. Hewan: nama + deskripsi suara + suara asli (rangkaian panjang sampai ±14 dtk, tunggu paling lama 16 dtk);
  // benda: nama + pujian seperti biasa
  const jadi = () => {
    if (SEMUA.hewan.includes(fig)) { say(...suaraHewan(fig)); onWin(16000) }
    else { say(suaraNama(fig), `benar-${pick(3)}`); onWin() }
  }

  // anak diam lama: satu potongan berdenyut dan bayangannya menyala
  useEffect(() => {
    if (done) return
    const t = setTimeout(() => {
      setHint(slotOf.findIndex((j) => j < 0))
      if (!spoken.current) { spoken.current = true; say('tangram-coba') }
    }, 12000)
    return () => clearTimeout(t)
  }, [idle, placed, done]) // eslint-disable-line react-hooks/exhaustive-deps

  const pt = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM().inverse())

  // tempat kosong terdekat yang bentuknya sama dengan potongan i, bila potongan digeser ke (dx, dy)
  const nearest = (i, dx, dy) => {
    let best = { j: -1, d: Infinity }
    L.ps.forEach((q, j) => {
      if (slotOf.includes(j) || q.sig !== L.ps[i].sig) return
      const d = Math.hypot(dx - (q.min[0] - L.ps[i].min[0]), dy - (q.min[1] - L.ps[i].min[1]))
      if (d < best.d) best = { j, d }
    })
    return best
  }

  const down = (i, e) => {
    if (done || slotOf[i] >= 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = pt(e)
    drag.current = { i, sx: p.x, sy: p.y, ox: offs[i][0], oy: offs[i][1], cur: offs[i], moved: false }
    setGrab(i)
    setHint(-1)
    setIdle((v) => v + 1)
    setOrder((o) => [...o.filter((k) => k !== i), i])
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    const p = pt(e), q = L.ps[d.i]
    if (Math.hypot(p.x - d.sx, p.y - d.sy) > 1.2) d.moved = true
    // potongan tidak boleh keluar dari gambar
    d.cur = [clamp(d.ox + p.x - d.sx, 1 - q.min[0], W - 1 - q.min[0] - q.w), clamp(d.oy + p.y - d.sy, 1 - q.min[1], H - 1 - q.min[1] - q.h)]
    setOffs((o) => o.map((v, k) => (k === d.i ? d.cur : v)))
    const b = nearest(d.i, ...d.cur)
    setNear(b.d < SNAP ? b.j : -1)
  }
  const up = () => {
    const d = drag.current
    drag.current = null
    setGrab(-1)
    setNear(-1)
    if (!d) return
    if (!d.moved) { // sekadar diketuk: tunjukkan bayangannya
      setHint(d.i)
      setTimeout(() => setHint((h) => (h === d.i ? -1 : h)), 1800)
      return
    }
    const b = nearest(d.i, ...d.cur)
    if (b.d >= SNAP) return // dilepas jauh dari bayangan: diam di tempatnya, boleh diambil lagi
    const next = slotOf.map((v, k) => (k === d.i ? b.j : v))
    setOffs((o) => o.map((v, k) => (k === d.i ? [L.ps[b.j].min[0] - L.ps[d.i].min[0], L.ps[b.j].min[1] - L.ps[d.i].min[1]] : v)))
    setSlotOf(next)
    setHint(-1)
    const count = next.filter((j) => j >= 0).length
    sfx('benar', count - 1)
    if (count === n) jadi()
  }

  const tf = (i) => `translate(${offs[i][0]}px, ${offs[i][1]}px)`
  const slide = (i) => (grab === i ? 'none' : 'transform .22s ease-out')
  const vis = [...order].sort((a, b) => (slotOf[a] >= 0 ? 0 : 1) - (slotOf[b] >= 0 ? 0 : 1)) // yang sudah menempel di bawah
  const free = (j) => !slotOf.includes(j) && hint >= 0 && L.ps[j].sig === L.ps[hint].sig
  const hintSlot = hint < 0 || slotOf[hint] >= 0 ? -1 : free(hint) ? hint : L.ps.findIndex((_, j) => free(j))

  return (
    <div ref={root} className="grid gap-2.5 lega:gap-4">
      <div ref={kertas} className="mf-paper mf-paper--tilt relative grid justify-items-center gap-1 px-3 pb-3 pt-2 text-center sm:px-6 lega:pb-4 lega:pt-5">
        <span className="mf-kicker pendek:hidden">geser potongannya ke bayangan</span>
        <div className="flex items-center justify-center gap-3 ringkas:[&_svg]:w-10">
          <h1 className="font-display text-[clamp(20px,4.6vw,30px)] font-bold leading-tight lega:text-[clamp(22px,4.6vw,34px)]">
            {done ? <><span className="mf-hl">{fig.nama}</span>!</> : mode === 'hewan' ? <>Hewan apa <span className="mf-hl">ini</span>?</> : <>Benda apa <span className="mf-hl">ini</span>?</>}
          </h1>
          <motion.span className="block" animate={done ? { y: [0, -16, 0, -10, 0], rotate: [0, -8, 8, 0] } : { y: 0 }} transition={{ duration: 0.9 }}>
            <Bito size={52} happy={done} />
          </motion.span>
        </div>

        {/* tinggi wadah diatur usePasLayar; papan selebar yang muat di wadah dengan rasio pas 100:142 (cqw/cqh), jadi baki kepingan
            di bagian bawah papan langsung terlihat. Area sentuh di atas SVG berupa div (touch-action tidak berlaku di elemen SVG) */}
        <div ref={papan} className="w-full [container-type:size]">
        <div className="relative mx-auto" style={{ width: `min(100cqw, 100cqh * ${W} / ${H})`, aspectRatio: `${W} / ${H}` }}>
          <svg
            ref={svg}
            viewBox={`0 0 ${W} ${H}`}
            className="block size-full select-none"
            role="group"
            aria-label={`Papan tangram, ${n} potongan, ${placed} sudah menempel`}
          >
            {done && <Latar id={fig.id} latar={fig.latar} gerak={fig.gerak} gy={L.gy} s={L.s} />}
            <rect x="2" y={L.tray.y} width="96" height={L.tray.h} rx="5" fill="rgba(27,35,70,.07)" stroke="rgba(27,35,70,.28)" strokeWidth=".5" strokeDasharray="2 1.6" opacity={done ? 0 : 1} style={{ transition: 'opacity .3s' }} />

            {/* siluet gelap = bayangan tempat tiap potongan */}
            {L.ps.map((p, j) => (
              <g key={j} opacity={done ? 0 : 1} style={{ transition: 'opacity .3s' }}>
                <polygon data-slot={j} points={str(p.pts)} fill="var(--mf-navy-3)" stroke="var(--mf-navy-3)" strokeWidth=".7" strokeLinejoin="round" />
                <circle data-slotc={j} cx={p.min[0] + p.w / 2} cy={p.min[1] + p.h / 2} r=".4" fill="none" />
              </g>
            ))}
            {near >= 0 && <polygon points={str(L.ps[near].pts)} fill="var(--mf-sun)" fillOpacity=".6" stroke="var(--mf-sun)" strokeWidth=".7" strokeLinejoin="round" pointerEvents="none" />}
            {hintSlot >= 0 && (
              <motion.polygon
                points={str(L.ps[hintSlot].pts)} fill="var(--mf-sun)" stroke="var(--mf-sun)" strokeWidth=".7" strokeLinejoin="round" pointerEvents="none"
                animate={{ fillOpacity: [0.1, 0.7, 0.1] }} transition={{ repeat: Infinity, duration: 1.1 }}
              />
            )}

            {/* potongan berwarna; setelah semuanya pas, potongan + hiasan dibungkus satu grup yang "hidup" */}
            <motion.g
              style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
              animate={done ? { scale: [1, 1.14, 0.94, 1.04, 1], y: [0, -6, 0, -2, 0] } : { scale: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.1 }}
            >
            <motion.g
              style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
              animate={done ? hidup.animate : { x: 0, y: 0, rotate: 0, scale: 1, scaleX: 1, scaleY: 1, skewX: 0 }}
              transition={done ? loop(hidup.transition, { delay: 0.9 }) : { duration: 0.2 }}
            >
            {vis.map((i) => {
              const p = L.ps[i], on = slotOf[i] >= 0
              return (
                <g key={i} style={{ transform: tf(i), transition: slide(i), filter: grab === i ? 'drop-shadow(0 1.4px 1px rgba(3,5,18,.45))' : undefined }}>
                  <motion.g
                    style={FB}
                    animate={grab === i ? { scale: 1.06 } : hint === i && !on ? { scale: [1, 1.16, 1] } : on ? { scale: [1.14, 1] } : { scale: 1 }}
                    transition={hint === i && !on && grab !== i ? { repeat: Infinity, duration: 1.1 } : { duration: 0.25 }}
                  >
                    {done && KK[i]?.putar ? (
                      // kincir/bianglala: semua potongan kaki diputar bersama mengelilingi satu poros (satuan SVG, dikurangi geser potongan)
                      <g>
                        <animateTransform attributeName="transform" type="rotate" from={`0 ${PO[0] - offs[i][0]} ${PO[1] - offs[i][1]}`} to={`360 ${PO[0] - offs[i][0]} ${PO[1] - offs[i][1]}`} dur="5s" repeatCount="indefinite" />
                        <polygon points={str(p.pts)} style={{ fill: WARNA[p.c][0] }} stroke="var(--mf-ink)" strokeWidth=".4" strokeLinejoin="round" />
                      </g>
                    ) : done && KK[i] ? (
                      <motion.g style={engsel(KK[i].o)} animate={KK[i].animate} transition={loop(KK[i].transition, { delay: 0.9 })}>
                        <polygon points={str(p.pts)} style={{ fill: WARNA[p.c][0] }} stroke="var(--mf-ink)" strokeWidth=".4" strokeLinejoin="round" />
                      </motion.g>
                    ) : <polygon points={str(p.pts)} style={{ fill: WARNA[p.c][0] }} stroke="var(--mf-ink)" strokeWidth=".4" strokeLinejoin="round" />}
                  </motion.g>
                </g>
              )
            })}

            {done && (
              <>
                {/* kilau menyapu sekali, terpotong rapi mengikuti siluet */}
                <clipPath id={`tg-kilau-${fig.id}`}>{L.ps.map((p, j) => <polygon key={j} points={str(p.pts)} />)}</clipPath>
                <g clipPath={`url(#tg-kilau-${fig.id})`} pointerEvents="none">
                  <g transform="skewX(-20)">
                    <motion.rect
                      y="-20" width="12" height={H + 40} fill="#fff" opacity=".55"
                      initial={{ x: -40 }} animate={{ x: [-40, 160] }} transition={{ delay: 0.5, duration: 0.9, ease: 'easeInOut', repeat: Infinity, repeatDelay: 2.4 }}
                    />
                  </g>
                </g>
                <g transform={`translate(${L.ox} ${L.oy}) scale(${L.s})`} pointerEvents="none">
                  <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15, duration: 0.4 }}>{DECO[fig.id] ?? <Hias fig={fig} />}</motion.g>
                  <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.3 }}>{HIDUP[fig.id] ?? <HidupUmum fig={fig} mode={mode} />}</motion.g>
                </g>
              </>
            )}
            </motion.g>
            </motion.g>
            {done && [[12, 18], [88, 22], [16, 60], [84, 56], [50, 8]].map(([x, y], k) => (
              <g key={k} transform={`translate(${x - 2.5} ${y - 2.5}) scale(.25)`} pointerEvents="none">
                <motion.path d={SPARK} fill={['var(--mf-sun)', 'var(--mf-mint)', 'var(--mf-coral)', 'var(--mf-ungu)', 'var(--mf-sun)'][k]}
                  initial={{ scale: 0 }} animate={{ scale: [0, 1.4, 0.8, 1.2], rotate: [0, 90, 180] }} style={FB}
                  transition={{ delay: 0.4 + k * 0.12, duration: 1.4, repeat: Infinity, repeatType: 'reverse' }} />
              </g>
            ))}
          </svg>
          {!done && L.ps.map((p, i) => {
            // kotak sentuh: seukuran potongan + 2 satuan di tiap sisi, minimal 15 satuan (±46 px di HP terkecil), di tengah potongan
            const w = Math.max(p.w + 4, 15), h = Math.max(p.h + 4, 15)
            return slotOf[i] < 0 && (
              <div
                key={i}
                data-hit={i}
                data-hitc={i}
                role="button"
                aria-label={`Potongan ${p.label}`}
                className={`absolute touch-none ${grab === i ? 'cursor-grabbing' : 'cursor-grab'}`}
                style={{ left: `${((p.min[0] + p.w / 2 + offs[i][0] - w / 2) / W) * 100}%`, top: `${((p.min[1] + p.h / 2 + offs[i][1] - h / 2) / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` }}
                onPointerDown={(e) => down(i, e)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
              />
            )
          })}
          <Burst fire={done ? 1 : 0} count={14} radius={170} />
        </div>
        </div>
      </div>
      <p className="text-center" aria-live="polite">
        <span className="mf-note max-w-[92%] text-[20px] leading-tight" style={{ whiteSpace: 'normal' }}>{done ? `pas semua, hebat! ${fig.kalimat ?? ''}` : placed === 0 ? 'ayo pasang potongannya' : `tinggal ${n - placed} potongan lagi`}</span>
      </p>
    </div>
  )
}

const Hewan = (p) => <Susun {...p} mode="hewan" />
const Benda = (p) => <Susun {...p} mode="benda" />

export default function Tangram() {
  return (
    <GameShell
      eyebrow="Tangram · 2–5 tahun"
      modes={[['hewan', 'Hewan', Hewan], ['benda', 'Benda', Benda]]}
      note={<>
        <b>Memecah gambar jadi bagian kecil</b> disebut dekomposisi. Programmer juga memecah masalah besar jadi langkah-langkah kecil, lalu
        menyusunnya lagi. Di sini si kecil juga belajar <i>pola</i>: bentuk yang sama bisa dipakai berulang, seperti dua atap menara yang kembar.
        Ajak bicara sambil main: "segitiga yang mana ya yang pas di sini?"
      </>}
    />
  )
}
