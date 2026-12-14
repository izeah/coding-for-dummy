import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Bito, Burst, GameShell, SPARK, pick, say, sfx, shuffle } from '../ui.jsx'
import { FIGS } from './tangramData.js'
import Latar from './tangramScene.jsx'

/* Tangram: potongan berwarna (sudah menghadap benar, tanpa putar) diseret ke siluet gelap.
   Dilepas dekat tempatnya, potongan menempel sendiri. Semua digambar dalam satu SVG berukuran tetap
   (koordinat 0–100 × 0–142), jadi tata letaknya sama di semua layar dan hanya diskalakan. */
const W = 100, H = 142
const GAP = 6
const K = '#3A3350'
const CREAM = '#FFF3D6'
const FB = { transformBox: 'fill-box', transformOrigin: 'center' }
const WARNA = {
  coral: ['var(--mf-coral)', 'merah'], sun: ['var(--mf-sun)', 'kuning'], mint: ['var(--mf-mint)', 'hijau'],
  ungu: ['var(--mf-ungu)', 'ungu'], blush: ['var(--mf-blush)', 'merah muda'],
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const str = (pts) => pts.map((q) => q.join(',')).join(' ')

// nama bentuk untuk label aksesibilitas
function bentuk(p) {
  if (p.length === 3) return 'segitiga'
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const dot = (a, b, c) => (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])
  if (Math.abs(dot(p[0], p[1], p[2])) < 1e-6) return Math.abs(d(p[0], p[1]) - d(p[1], p[2])) < 1e-6 ? 'kotak' : 'persegi panjang'
  return 'jajar genjang'
}

/* Susun: papan siluet setinggi gambarnya, sisa tinggi SVG jadi kotak potongan. Skala dicari yang terbesar
   (maks 11 satuan per petak) sampai potongan acak muat di kotak; kalau tidak muat, skala dikecilkan sedikit demi sedikit. */
function pack(order, ps, PACK) {
  const box = (i) => ({ w: Math.max(ps[i].w, 14), h: Math.max(ps[i].h, 14) }) // potongan kecil diberi ruang selebar area ketuk
  const rows = []
  let cur = { items: [], w: 0, h: 0 }
  for (const i of order) {
    const b = box(i)
    if (b.w > PACK.w) return null
    if (cur.items.length && cur.w + GAP + b.w > PACK.w) { rows.push(cur); cur = { items: [], w: 0, h: 0 } }
    cur.w += (cur.items.length ? GAP : 0) + b.w
    cur.h = Math.max(cur.h, b.h)
    cur.items.push(i)
  }
  rows.push(cur)
  const total = rows.reduce((s, r) => s + r.h, 0) + GAP * (rows.length - 1)
  if (total > PACK.h) return null
  const pos = []
  let y = PACK.y + (PACK.h - total) / 2
  for (const r of rows) {
    let x = PACK.x + (PACK.w - r.w) / 2
    for (const i of r.items) {
      const b = box(i)
      pos[i] = [x + (b.w - ps[i].w) / 2, y + (r.h - ps[i].h) / 2]
      x += b.w + GAP
    }
    y += r.h + GAP
  }
  return pos
}

function layout(fig) {
  const all = fig.pieces.flatMap((p) => p.p)
  const minx = Math.min(...all.map((q) => q[0])), maxx = Math.max(...all.map((q) => q[0]))
  const miny = Math.min(...all.map((q) => q[1])), maxy = Math.max(...all.map((q) => q[1]))
  const w = maxx - minx, h = maxy - miny
  for (let s = Math.min(88 / w, 11); s > 3; s -= 0.25) {
    const boardH = h * s + 12 // papan: y 0–boardH, gambar di tengahnya
    const tray = { y: boardH + 2, h: H - 2 - (boardH + 2) } // kotak potongan di bawahnya
    const area = { x: 6, y: tray.y + 4, w: 88, h: tray.h - 8 }
    const ox = 50 - (minx + w / 2) * s, oy = boardH / 2 - (miny + h / 2) * s
    const ps = fig.pieces.map(({ c, p }) => {
      const pts = p.map(([x, y]) => [x * s + ox, y * s + oy])
      const X = pts.map((q) => q[0]), Y = pts.map((q) => q[1])
      const min = [Math.min(...X), Math.min(...Y)]
      const gx = Math.min(...p.map((q) => q[0])), gy = Math.min(...p.map((q) => q[1]))
      return {
        c, pts, min, w: Math.max(...X) - min[0], h: Math.max(...Y) - min[1],
        // potongan sebentuk (mis. dua atap menara) boleh saling bertukar tempat
        sig: p.map((q) => `${q[0] - gx},${q[1] - gy}`).sort().join('|'),
        label: `${bentuk(p)} ${WARNA[c][1]}`,
      }
    })
    for (let t = 0; t < 12; t++) {
      const pos = pack(shuffle(ps.map((_, i) => i)), ps, area)
      if (pos) { ps.forEach((p, i) => { p.tray = [pos[i][0] - p.min[0], pos[i][1] - p.min[1]] }); return { s, ox, oy, ps, tray, gy: maxy * s + oy } }
    }
  }
  throw new Error(`Tangram ${fig.id}: potongan tidak muat`)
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
// kalimat di bawah papan setelah jadi
const KALIMAT = {
  kucing: 'kucing bermain di taman', ikan: 'ikan berenang di laut', bebek: 'bebek berjalan di tepi kolam',
  kelinci: 'kelinci melompat di padang rumput', unta: 'unta berjalan di gurun pasir', rumah: 'pintu dan jendela rumah terbuka',
  perahu: 'perahu berlayar di laut', pesawat: 'pesawat terbang di langit', roket: 'roket meluncur ke luar angkasa', istana: 'gerbang istana terbuka, ada kembang api',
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

// mode dev saja: ?fig=unta di alamat langsung membuka gambar itu
const DEV_FIG = import.meta.env.DEV ? new URLSearchParams(location.search).get('fig') : null

function Susun({ round, onWin, mode }) {
  const fig = (DEV_FIG && FIGS[mode].find((f) => f.id === DEV_FIG)) || FIGS[mode][round]
  const [L] = useState(() => layout(fig))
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

  useEffect(() => { if (round === 0) say(`tangram-${mode}`) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // mode dev saja: window.__tgJadi() memasang semua potongan (untuk cek tampilan akhir di browser tanpa menyeret)
  useEffect(() => { if (import.meta.env.DEV) window.__tgJadi = () => { setOffs(L.ps.map(() => [0, 0])); setSlotOf(L.ps.map((_, i) => i)) } }, []) // eslint-disable-line react-hooks/exhaustive-deps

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
    if (count === n) { say(`tangram-${fig.id}`, `benar-${pick(3)}`); onWin() }
  }

  const tf = (i) => `translate(${offs[i][0]}px, ${offs[i][1]}px)`
  const slide = (i) => (grab === i ? 'none' : 'transform .22s ease-out')
  const vis = [...order].sort((a, b) => (slotOf[a] >= 0 ? 0 : 1) - (slotOf[b] >= 0 ? 0 : 1)) // yang sudah menempel di bawah
  const free = (j) => !slotOf.includes(j) && hint >= 0 && L.ps[j].sig === L.ps[hint].sig
  const hintSlot = hint < 0 || slotOf[hint] >= 0 ? -1 : free(hint) ? hint : L.ps.findIndex((_, j) => free(j))

  return (
    <div className="grid gap-3 md:gap-4">
      <div className="mf-paper mf-paper--tilt relative grid justify-items-center gap-1 px-3 pb-4 pt-5 text-center sm:px-6">
        <span className="mf-kicker">geser potongannya ke bayangan</span>
        <div className="flex items-center justify-center gap-3">
          <h1 className="font-display text-[clamp(22px,4.6vw,34px)] font-bold leading-tight">
            {done ? <><span className="mf-hl">{fig.nama}</span>!</> : mode === 'hewan' ? <>Hewan apa <span className="mf-hl">ini</span>?</> : <>Benda apa <span className="mf-hl">ini</span>?</>}
          </h1>
          <motion.span className="block" animate={done ? { y: [0, -16, 0, -10, 0], rotate: [0, -8, 8, 0] } : { y: 0 }} transition={{ duration: 0.9 }}>
            <Bito size={52} happy={done} />
          </motion.span>
        </div>

        {/* lebar dibatasi supaya kotaknya selalu pas 100:142; area sentuh di atas SVG berupa div (touch-action tidak berlaku di elemen SVG) */}
        <div className="relative mx-auto w-full" style={{ maxWidth: 'calc(min(74dvh, 720px) * 100 / 142)', aspectRatio: `${W} / ${H}` }}>
          <svg
            ref={svg}
            viewBox={`0 0 ${W} ${H}`}
            className="block size-full select-none"
            role="group"
            aria-label={`Papan tangram, ${n} potongan, ${placed} sudah menempel`}
          >
            {done && <Latar id={fig.id} gy={L.gy} s={L.s} />}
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
              animate={done ? ALIVE[fig.id]?.animate ?? { y: [0, -4, 0] } : { x: 0, y: 0, rotate: 0, scale: 1, scaleY: 1 }}
              transition={done ? loop(ALIVE[fig.id]?.transition ?? { duration: 1 }, { delay: 0.9 }) : { duration: 0.2 }}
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
                    {done && GERAK[fig.id]?.[i] ? (
                      <motion.g style={engsel(GERAK[fig.id][i].o)} animate={GERAK[fig.id][i].animate} transition={loop(GERAK[fig.id][i].transition, { delay: 0.9 })}>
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
                  <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15, duration: 0.4 }}>{DECO[fig.id]}</motion.g>
                  <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.3 }}>{HIDUP[fig.id]}</motion.g>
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
      <p className="text-center" aria-live="polite">
        <span className="mf-note text-[20px]">{done ? `pas semua, hebat! ${KALIMAT[fig.id] ?? ''}` : placed === 0 ? 'ayo pasang potongannya' : `tinggal ${n - placed} potongan lagi`}</span>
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
