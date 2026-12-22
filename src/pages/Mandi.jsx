import { AnimatePresence, motion, useIsPresent } from 'framer-motion'
import { useEffect, useId, useRef, useState } from 'react'
import { tumpukan } from '../kata/util.js'
import { Burst, GameShell, SHAKE, SPARK, pick, preload, say, sfx, shuffle, usePasLayar } from '../ui.jsx'
import { LANGKAH, URUTAN, boleh } from './mandiData.js'

const INK = '#1B2346'
const CREAM = '#FFF3D6'
const WATER = '#6EC6FF'
const FOAMLINE = '#BFE8FF'
const FB = { transformBox: 'fill-box', transformOrigin: 'center' } // skala/putar SVG dari titik tengahnya sendiri
const BODY = 'M60 28c30 0 52 19 52 46s-22 48-52 48S8 101 8 74 30 28 60 28z'

// 13 langkah mandi. Aturan urutan dan 100 urutan acak (20 per level) ada di mandiData.js.
// clip = suara bicara (public/suara), fx = efek loop selama alat dipakai (public/sfx), d = lama alat dipakai (detik), ono = bunyi di bawah Bito
const TOOLS = {
  lepas: { name: 'Buka baju', clip: 'mandi-buka', fx: 'mandi-baju', d: 2.4, ono: 'srett, lepas!' },
  sikat: { name: 'Sikat gigi', clip: 'mandi-sikat', fx: 'mandi-sikat', d: 2.8, ono: 'srek srek srek!' },
  kumur: { name: 'Kumur', clip: 'mandi-kumur', fx: 'mandi-kumur', d: 2.6, ono: 'gluk gluk gluk!' },
  muka: { name: 'Cuci muka', clip: 'mandi-muka', fx: 'mandi-muka', d: 2.8, ono: 'kucek kucek!' },
  sampo: { name: 'Sampo', clip: 'mandi-sampo', fx: 'mandi-sampo', d: 3, ono: 'busa di rambut!' },
  gayung: { name: 'Gayung', clip: 'mandi-gayung', fx: 'mandi-gayung', d: 2.8, ono: 'byur, byur!' },
  sabun: { name: 'Sabun', clip: 'mandi-sabun', fx: 'mandi-sabun', d: 2.8, ono: 'busa, busa!' },
  bilas: { name: 'Shower', clip: 'mandi-bilas', fx: 'mandi-shower', d: 2.8, ono: 'byurrr!' },
  handuk: { name: 'Handuk', clip: 'mandi-handuk', fx: 'mandi-handuk', d: 2.8, ono: 'gosok, gosok!' },
  kering: { name: 'Pengering', clip: 'mandi-kering', fx: 'mandi-pengering', d: 3, ono: 'wuuusss!' },
  bedak: { name: 'Bedak', clip: 'mandi-bedak', fx: 'mandi-bedak', d: 2.6, ono: 'puk puk puk, wangi!' },
  baju: { name: 'Baju', clip: 'mandi-baju', fx: 'mandi-baju', d: 2.4, ono: 'bajunya bersih!' },
  sisir: { name: 'Sisir', clip: 'mandi-sisir', fx: 'mandi-sisir', d: 2.6, ono: 'sret sret, rapi!' },
}
const FX = [...new Set(Object.values(TOOLS).map((t) => t.fx)), 'mandi-berkilau']
// susun sendiri: alat diacak, tapi langkah urutan tidak pernah kebetulan sudah berurutan di baki
const scramble = (tray, seq) => { let a; do a = shuffle(tray); while (a.filter((x) => seq.includes(x)).every((x, i) => x === seq[i])); return a }

/* ---------- gambar alat (viewBox 100), bergaya Bito: warna datar, bulat ---------- */
// kaos: kotor (lepas baju) atau bersih (pakai baju), viewBox 100 untuk ikon
const TEE = 'M30 20 L42 14 Q50 22 58 14 L70 20 L86 34 L76 46 L70 40 V84 Q70 88 66 88 H34 Q30 88 30 84 V40 L24 46 L14 34 Z'
const Basket = () => (
  <>
    <path d="M14 52H86L78 90Q77 94 72 94H28Q23 94 22 90Z" fill="#D9A066" />
    {[30, 44, 58, 72].map((x) => <path key={x} d={`M${x} 56L${x - 2} 90`} stroke="#B07A45" strokeWidth="3" strokeLinecap="round" />)}
    <path d="M18 70H82" stroke="#B07A45" strokeWidth="3" />
    <rect x="10" y="46" width="80" height="10" rx="5" fill="#C98A50" />
  </>
)
function ToolArt({ tool }) {
  if (tool === 'lepas') return (
    <>
      <g transform="translate(18 -6) rotate(18 50 40) scale(.7)">
        <path d={TEE} fill="#A89F8A" />
        <ellipse cx="44" cy="58" rx="7" ry="5" fill="#7A6142" />
        <ellipse cx="60" cy="72" rx="5" ry="4" fill="#7A6142" />
      </g>
      <Basket />
    </>
  )
  if (tool === 'sikat') return (
    <g transform="rotate(-38 50 50)">
      <rect x="10" y="43" width="56" height="14" rx="7" fill="#8C6BFF" />
      <rect x="18" y="46" width="22" height="4" rx="2" fill="#fff" opacity=".4" />
      <rect x="58" y="40" width="26" height="20" rx="6" fill="#6B4EE6" />
      <rect x="62" y="26" width="5" height="16" rx="2.5" fill="#fff" />
      <rect x="70" y="26" width="5" height="16" rx="2.5" fill="#8FE3C8" />
      <rect x="78" y="26" width="5" height="16" rx="2.5" fill="#fff" />
    </g>
  )
  if (tool === 'kumur') return (
    <>
      <path d="M24 22H76L69 86Q68 93 61 93H39Q32 93 31 86Z" fill="#DDF3FF" />
      <path d="M28 46H72L69 86Q68 93 61 93H39Q32 93 31 86Z" fill={WATER} />
      <path d="M35 28 40 82" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".7" />
      <rect x="20" y="17" width="60" height="8" rx="4" fill="#fff" opacity=".8" />
    </>
  )
  if (tool === 'muka') return (
    <>
      {/* waslap basah + tetes air */}
      <rect x="16" y="30" width="62" height="58" rx="12" fill="#FF9FB2" transform="rotate(-8 47 59)" />
      <path d="M22 44Q47 38 76 40M24 76Q48 70 78 72" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".6" fill="none" transform="rotate(-8 47 59)" />
      {[[80, 22], [90, 40], [72, 10]].map(([x, y]) => <path key={x} d={`M${x} ${y - 8}Q${x + 6} ${y + 2} ${x} ${y + 5}Q${x - 6} ${y + 2} ${x} ${y - 8}Z`} fill={WATER} />)}
    </>
  )
  if (tool === 'sampo') return (
    <>
      {/* botol sampo berpompa */}
      <rect x="44" y="6" width="22" height="7" rx="3" fill="#6B4EE6" />
      <rect x="50" y="10" width="10" height="16" rx="2" fill="#6B4EE6" />
      <rect x="28" y="24" width="48" height="70" rx="14" fill="#C69CFF" />
      <rect x="34" y="28" width="8" height="58" rx="4" fill="#fff" opacity=".35" />
      <rect x="38" y="46" width="30" height="28" rx="8" fill="#fff" />
      {[[48, 58, 5], [58, 64, 4], [56, 54, 3]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="none" stroke="#8C6BFF" strokeWidth="2.5" />)}
    </>
  )
  if (tool === 'gayung') return (
    <>
      {/* gayung mandi: mangkuk bulat bergagang panjang */}
      <path d="M58 46 L92 16" stroke="#2FA36B" strokeWidth="10" strokeLinecap="round" />
      <path d="M8 42H68L62 82Q60 92 50 92H26Q16 92 14 82Z" fill="#45C486" />
      <ellipse cx="38" cy="42" rx="30" ry="8" fill="#2FA36B" />
      <ellipse cx="38" cy="43" rx="25" ry="5" fill={WATER} />
      <path d="M20 54 24 82" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".4" />
    </>
  )
  if (tool === 'sabun') return (
    <>
      <rect x="12" y="38" width="76" height="46" rx="16" fill="#FFD45C" />
      <rect x="12" y="38" width="76" height="14" rx="7" fill="#fff" opacity=".35" />
      <circle cx="32" cy="64" r="4" fill="#C9A22E" opacity=".7" />
      <circle cx="52" cy="70" r="5" fill="#C9A22E" opacity=".7" />
      <circle cx="70" cy="60" r="4" fill="#C9A22E" opacity=".7" />
      <circle cx="30" cy="24" r="9" fill="#fff" stroke={FOAMLINE} strokeWidth="3" />
      <circle cx="52" cy="16" r="6" fill="#fff" stroke={FOAMLINE} strokeWidth="3" />
      <circle cx="72" cy="26" r="8" fill="#fff" stroke={FOAMLINE} strokeWidth="3" />
    </>
  )
  if (tool === 'bilas') return (
    <>
      <path d="M12 14H50Q64 14 64 28V36" fill="none" stroke="#6B4EE6" strokeWidth="9" strokeLinecap="round" />
      <path d="M36 40Q64 26 92 40L86 54H42Z" fill="#9AA5D6" />
      <path d="M44 40Q64 32 84 40" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".5" />
      {[[48, 70], [64, 78], [80, 70], [56, 90], [72, 92]].map(([x, y]) => (
        <path key={x} d={`M${x} ${y - 8}Q${x + 6} ${y + 2} ${x} ${y + 5}Q${x - 6} ${y + 2} ${x} ${y - 8}Z`} fill={WATER} />
      ))}
    </>
  )
  if (tool === 'handuk') return (
    <>
      {/* dua handuk terlipat bertumpuk */}
      <rect x="10" y="58" width="80" height="30" rx="9" fill="#FF8C7A" />
      <path d="M10 70H90" stroke="#fff" strokeWidth="4" opacity=".5" />
      <rect x="16" y="28" width="68" height="32" rx="9" fill="#8FE3C8" />
      <path d="M16 40H84M16 48H84" stroke="#fff" strokeWidth="3.5" opacity=".6" />
      <path d="M84 32Q94 44 84 56" fill="#6CCFB0" />
    </>
  )
  if (tool === 'kering') return (
    <>
      <rect x="10" y="26" width="56" height="32" rx="15" fill="#FF6B57" />
      <rect x="62" y="30" width="20" height="24" rx="5" fill={INK} opacity=".8" />
      <rect x="28" y="52" width="16" height="36" rx="8" fill="#C94A36" />
      <rect x="18" y="31" width="30" height="6" rx="3" fill="#fff" opacity=".4" />
      {[34, 42, 50].map((y) => <path key={y} d={`M86 ${y}H${y === 42 ? 98 : 94}`} stroke={CREAM} strokeWidth="3.5" strokeLinecap="round" />)}
    </>
  )
  if (tool === 'bedak') return (
    <>
      {/* kaleng bedak bayi + spons bedak */}
      <ellipse cx="44" cy="80" rx="34" ry="12" fill="#E7E3F5" />
      <rect x="10" y="58" width="68" height="22" fill="#fff" />
      <ellipse cx="44" cy="58" rx="34" ry="12" fill="#FFB3C4" />
      <circle cx="44" cy="70" r="5" fill="#FFB3C4" />
      <circle cx="70" cy="34" r="20" fill="#FFC9D6" />
      <path d="M58 26Q70 18 82 26" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
      {[[20, 30], [30, 18], [14, 46]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" fill="#fff" stroke="#E7E3F5" strokeWidth="2" />)}
    </>
  )
  if (tool === 'baju') return (
    <>
      <path d={TEE} fill="#4F9DFF" />
      <path d="M30 70H70" stroke="#fff" strokeWidth="5" opacity=".5" />
      <path d={SPARK} transform="translate(39 36) scale(1.1)" fill="#FFD45C" />
    </>
  )
  // sisir
  return (
    <g transform="rotate(-20 50 50)">
      <rect x="10" y="36" width="80" height="16" rx="8" fill="#FF9F43" />
      {Array.from({ length: 11 }, (_, i) => <rect key={i} x={15 + i * 7} y="48" width="3.6" height="22" rx="1.8" fill="#FF9F43" />)}
      <rect x="16" y="40" width="40" height="4" rx="2" fill="#fff" opacity=".45" />
    </g>
  )
}
const Tool = ({ tool, className }) => <svg viewBox="0 0 100 100" className={className} aria-hidden="true"><ToolArt tool={tool} /></svg>

/* ---------- gerak alat: masuk → bekerja bolak-balik → keluar ---------- */
// K(masuk, inti, keluar) menyusun kunci animasi; TM(n) membagi waktunya (masuk a, keluar b, sisanya rata di bagian inti)
const K = (inV, core, outV) => [inV, ...core, outV]
const TM = (n, a = 0.16, b = 0.14) => [0, ...Array.from({ length: n }, (_, i) => a + ((1 - a - b) * i) / (n - 1)), 1]
const zig = (n, v, first = -1) => Array.from({ length: n }, (_, i) => (i % 2 ? -first : first) * v) // -v, v, -v, ...
const ON = (n) => K(0, Array(n).fill(1), 0)

// sikat gigi saat dipakai: kepala sikat menutup deretan gigi, gagang keluar dari mulut ke kanan bawah. Titik (0,0) = tengah kepala sikat.
const Brush = () => (
  <g>
    <rect x="10" y="-1" width="46" height="7" rx="3.5" transform="rotate(16 10 2)" fill="#8C6BFF" />
    <rect x="16" y="2" width="22" height="2.4" rx="1.2" transform="rotate(16 10 2)" fill="#fff" opacity=".4" />
    <rect x="-15" y="-2.5" width="30" height="10" rx="4.5" fill="#6B4EE6" />
    {[-10.5, -3.5, 3.5, 10.5].map((x, i) => <rect key={x} x={x - 2.2} y="-10" width="4.4" height="8.5" rx="2.2" fill={i % 2 ? '#8FE3C8' : '#fff'} />)}
    {[[-13, -11, 3], [0, -12.5, 3.4], [12, -11, 3]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" stroke={FOAMLINE} strokeWidth="1" />)}
  </g>
)

const Squiggle = ({ x, y, color = '#9CB35B', d = 0 }) => (
  <motion.path
    d="M0 0q-5 -5 0 -10t0 -10"
    transform={`translate(${x} ${y})`}
    fill="none" stroke={color} strokeWidth="3" strokeLinecap="round"
    animate={{ y: [0, -7], opacity: [0.9, 0] }}
    transition={{ repeat: Infinity, duration: 1.4, delay: d, ease: 'easeOut' }}
  />
)
const Drip = ({ x, y, d = 0, h = 12 }) => (
  <motion.path d={`M${x} ${y - 5}Q${x + 4} ${y + 2} ${x} ${y + 4}Q${x - 4} ${y + 2} ${x} ${y - 5}Z`} fill={WATER} animate={{ y: [0, h], opacity: [1, 0] }} transition={{ repeat: Infinity, duration: 1.2, delay: d }} />
)

/* kaos di badan Bito: dipotong mengikuti bentuk badan (clip), lengan pendek menonjol di kiri-kanan */
function Shirt({ clip, clean }) {
  const fill = clean ? '#4F9DFF' : '#A89F8A'
  return (
    <g>
      {[-1, 1].map((s) => (
        <rect key={s} x={s < 0 ? 0 : 106} y="92" width="14" height="13" rx="5" fill={fill} transform={`rotate(${s * 28} ${s < 0 ? 7 : 113} 98)`} />
      ))}
      <g clipPath={`url(#${clip})`}>
        <path d="M0 95H48Q60 106 72 95H130V140H0Z" fill={fill} />
        {clean ? (
          <>
            <path d="M0 112H130" stroke="#fff" strokeWidth="4" opacity=".45" />
            <path d={SPARK} transform="translate(51 101) scale(.9)" fill="#FFD45C" />
          </>
        ) : (
          <>
            {[[36, 104, 6, 4], [80, 110, 5, 4], [58, 118, 7, 3]].map(([x, y, rx, ry]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill="#7A6142" opacity=".75" />)}
            <path d="M44 100l4 6M86 101l-3 5" stroke="#7A6142" strokeWidth="2" strokeLinecap="round" opacity=".6" />
          </>
        )}
      </g>
    </g>
  )
}
// handuk melilit badan sesudah dihanduki (sampai pakai baju)
const Wrap = ({ clip }) => (
  <g>
    <g clipPath={`url(#${clip})`}>
      <path d="M0 92Q30 98 60 92T130 92V140H0Z" fill="#8FE3C8" />
      <path d="M0 104Q30 110 60 104T130 104M0 116Q30 122 60 116T130 116" fill="none" stroke="#fff" strokeWidth="3" opacity=".55" />
    </g>
    <path d="M80 91Q92 98 86 112L78 100Z" fill="#6CCFB0" />
  </g>
)

const FOAM = [[36, 44, 10], [58, 36, 12], [81, 42, 11], [97, 58, 8], [22, 62, 8], [32, 98, 9], [88, 102, 9], [60, 54, 7], [48, 112, 8], [72, 113, 8], [14, 82, 6], [106, 84, 6]]
const HAIRFOAM = [[60, 2, 10], [47, 10, 8], [73, 10, 8], [53, -8, 7], [67, -7, 7], [60, 22, 9], [42, 28, 8], [78, 28, 8], [30, 36, 6], [90, 36, 6]]
const MUD = [[30, 60, 8, 6], [92, 58, 7, 9], [36, 106, 10, 6], [86, 100, 8, 6], [60, 116, 9, 4], [62, 44, 6, 4]]
const SMUDGE = [[60, 56, 7, 3.5, -8], [36, 80, 5.5, 3.5, 20], [86, 78, 5, 3.5, -15], [72, 62, 3.5, 2.5, 0]] // cemong di muka
const DUST = [[14, 74], [108, 80], [24, 40], [98, 38], [66, 128], [6, 100]]

/* ---------- Bito di kamar mandi ----------
   seq = langkah ronde ini (bagian tubuh yang dihitung kotor hanya yang punya langkahnya), used = langkah yang sudah selesai,
   act = alat yang sedang dipakai (gerakan + perubahan pelan-pelan), acc = aksesori. Semua keadaan berasal dari used + act
   (aturan urutan menjamin hasilnya sama apa pun urutan yang sah), jadi Bito "sebelum" = used [] dan "sesudah" = used seq. */
function MandiBito({ seq, used, act, acc }) {
  const clip = 'mb' + useId().replace(/[^a-zA-Z0-9_-]/g, '') // id clipPath unik per Bito (layar akhir menggambar dua)
  const tool = act?.tool
  const key = act?.t ?? 0
  const has = (k) => seq.includes(k)
  const done = (k) => used.includes(k)
  const on = (k) => done(k) || tool === k // sudah atau sedang dikerjakan: tujuan perubahan warna
  const D = tool ? TOOLS[tool].d * 0.8 : 0.35 // perubahan berlangsung selama alat dipakai
  const d = tool ? TOOLS[tool].d : 0

  const dirtyTeeth = has('sikat') && !on('sikat')
  const stinkMouth = has('kumur') ? !on('kumur') : has('sikat') && !on('sikat')
  const dirtyBody = has('sabun') && !on('sabun')
  const smudge = has('muka') && !on('muka')
  const foam = on('sabun') && !on('bilas')
  const hairFoam = on('sampo') && !on('gayung') && !on('bilas')
  const wet = (on('bilas') || on('gayung')) && !on('handuk') && !on('kering')
  const hair = on('sisir') ? 'neat' : on('kering') ? 'fluff'
    : on('bilas') || on('gayung') ? (has('kering') || has('sisir') ? 'wet' : 'normal')
      : ['sampo', 'gayung', 'bilas', 'kering', 'sisir'].some(has) ? 'messy' : 'normal'
  const shirt = done('baju') ? 'clean' : has('lepas') && !on('lepas') ? 'dirty' : null
  const wrap = done('handuk') && !done('baju')
  const powder = on('bedak')
  const cleanAll = used.length === seq.length
  const shut = ['kumur', 'bilas', 'kering', 'muka', 'sampo', 'gayung', 'lepas', 'baju'].includes(tool)
  const mouthOpen = has('sikat') || cleanAll
  const teethShown = (mouthOpen || tool === 'sikat') && tool !== 'kumur'
  const fade = (v, delay = 0) => ({ initial: false, animate: { opacity: v ? 1 : 0 }, transition: { duration: D, delay: v ? delay : 0 } })
  const neckTowel = acc.t && !shirt && !wrap && !['lepas', 'baju', 'handuk'].some(has)

  return (
    <svg viewBox="-8 -36 148 176" className="size-full" aria-hidden="true">
      <defs><clipPath id={clip}><path d={BODY} /></clipPath></defs>
      <ellipse cx="60" cy="129" rx="56" ry="8" fill="#8FE3C8" />
      <ellipse cx="60" cy="127" rx="44" ry="4" fill="#fff" opacity=".35" />

      {/* rambut (antena): kusut berdebu, basah layu, biasa, mengembang, atau rapi tersisir */}
      <motion.g animate={tool === 'kering' ? { rotate: [0, -9, 9, -9, 9, -7, 7, -9, 0] } : tool === 'sisir' ? { rotate: [0, 0, -6, 6, -6, 6, -4, 0] } : { rotate: 0 }} transition={tool === 'kering' ? { duration: 3, times: [0, 0.16, 0.28, 0.4, 0.52, 0.64, 0.76, 0.86, 1] } : { duration: tool === 'sisir' ? d : 0.2 }}>
        <motion.g {...fade(hair === 'messy')}>
          <path d="M60 32L51 25L65 17L55 8" fill="none" stroke="#B9A66E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M68 30q9 -4 6 -15M52 22q-8 -3 -9 -11" fill="none" stroke="#B9A66E" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="54" cy="5" r="7" fill="#D9C57E" />
          {[[49, 2], [58, 9], [63, 14]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2" fill="#8F7F58" />)}
        </motion.g>
        <motion.g {...fade(hair === 'wet')}>
          <path d="M60 32Q60 18 46 17" fill="none" stroke="#EAD08C" strokeWidth="4" strokeLinecap="round" />
          <circle cx="43" cy="19" r="7" fill="#FFD45C" />
          <path d="M43 27q3 4 0 6q-3 -2 0 -6z" fill={WATER} />
        </motion.g>
        <motion.g {...fade(hair === 'normal')}>
          <path d="M60 32V14" stroke="#EAD08C" strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="11" r="7" fill="#FFD45C" />
        </motion.g>
        <motion.g {...fade(hair === 'neat')}>
          <path d="M60 32V12" stroke="#EAD08C" strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="8" r="8" fill="#FFD45C" />
          <path d="M55 3q5 -4 10 0M54 8q6 -4 12 0" fill="none" stroke="#E0B43A" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="57" cy="4" r="2" fill="#fff" opacity=".8" />
        </motion.g>
        <motion.g {...fade(hair === 'fluff')}>
          <path d="M60 32V14" stroke="#EAD08C" strokeWidth="4" strokeLinecap="round" />
          {[[60, 6, 9], [47, 11, 8], [73, 11, 8], [53, -3, 7], [67, -3, 7]].map(([x, y, r], i) => (
            <motion.circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? '#FFE79A' : '#FFD45C'} style={FB} initial={false} animate={{ scale: hair === 'fluff' ? 1 : 0 }} transition={{ type: 'spring', stiffness: 300, damping: 12, delay: i * 0.06 }} />
          ))}
        </motion.g>
      </motion.g>

      <path d={BODY} fill="#FBEAB8" />
      {/* jambul rapi di atas kepala sesudah disisir */}
      <motion.path d="M42 34Q48 22 70 25Q61 27 56 34Z" fill="#FFD45C" {...fade(hair === 'neat', d * 0.4)} />
      {/* kotor: tanah, debu, bau */}
      <motion.g {...fade(dirtyBody)}>
        <path d={BODY} fill="#B58B52" opacity=".38" />
        {MUD.map(([x, y, rx, ry]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill="#8A6234" opacity=".6" />)}
        {DUST.map(([x, y], i) => (
          <motion.circle key={x} cx={x} cy={y} r="2.4" fill="#A99B7C" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 1.6 + i * 0.2 }} />
        ))}
        <Squiggle x={10} y={50} />
        <Squiggle x={112} y={54} d={0.5} />
      </motion.g>
      {/* cemong di muka (coklat), hilang dicuci muka */}
      <motion.g {...fade(smudge)}>
        {SMUDGE.map(([x, y, rx, ry, r]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${r} ${x} ${y})`} fill="#6B4A2B" opacity=".55" />)}
      </motion.g>
      {/* basah */}
      <motion.path d={BODY} fill="#E4F5FF" initial={false} animate={{ opacity: wet ? 0.5 : 0 }} transition={{ duration: tool === 'bilas' || tool === 'gayung' ? 1.4 : D }} />
      {/* bedak: putih lembut di pipi dan dada */}
      <motion.g {...fade(powder, d * 0.25)}>
        {[[36, 88, 9, 0.6], [84, 88, 9, 0.6], [60, 104, 12, 0.45]].map(([x, y, r, o]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" opacity={o} />)}
        {[[30, 98], [92, 96], [48, 112], [74, 110]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.6" fill="#fff" />)}
      </motion.g>

      {/* kaos (kotor sebelum dibuka, bersih sesudah dipakai) atau handuk melilit */}
      {wrap && <motion.g initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}><Wrap clip={clip} /></motion.g>}
      {shirt && <Shirt clip={clip} clean={shirt === 'clean'} />}

      {/* handuk di leher */}
      {neckTowel && (
        <>
          <path d="M13 100Q60 120 107 100L103 114Q60 132 17 114Z" fill="#8FE3C8" />
          <path d="M20 106Q60 124 100 106" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".5" />
        </>
      )}

      {/* wajah (sama seperti Bito) */}
      <g transform="translate(60 78)">
        {shut ? (
          <g fill="none" stroke="#3A3350" strokeWidth="3.2" strokeLinecap="round">
            <path d="M-20 -2q6 -8 12 0" />
            <path d="M8 -2q6 -8 12 0" />
          </g>
        ) : (
          <g className="mf-blink">
            <ellipse cx="-14" cy="-4" rx="6" ry="8" fill="#3A3350" />
            <circle cx="-12" cy="-7.5" r="2.2" fill={CREAM} />
            <ellipse cx="14" cy="-4" rx="6" ry="8" fill="#3A3350" />
            <circle cx="16" cy="-7.5" r="2.2" fill={CREAM} />
          </g>
        )}

        {tool === 'kumur'
          ? <path d="M-7 9q3.5 -4 7 0t7 0" fill="none" stroke="#3A3350" strokeWidth="3" strokeLinecap="round" />
          : mouthOpen || tool === 'sikat'
            ? (
              <motion.path
                key={`m${tool === 'sikat' ? key : 0}`}
                d={tool === 'sikat' ? 'M-14 3q14 22 28 0z' : 'M-12 4q12 16 24 0z'}
                fill="#3A3350"
                style={{ transformBox: 'fill-box', transformOrigin: '50% 0%' }}
                animate={tool === 'sikat' ? { scaleY: [0.85, 1.12, 0.95, 1.12, 0.95, 1.12, 0.95, 1.12, 0.9] } : undefined}
                transition={{ duration: TOOLS.sikat.d, times: TM(7) }}
              />
            )
            : <path d="M-5 9q5 5 10 0" fill="none" stroke="#3A3350" strokeWidth="3" strokeLinecap="round" />}

        {/* gigi: kuning bernoda → putih berkilau */}
        {teethShown && (
          <g>
            <motion.rect x="-10" y="4" width="20" height="5.4" rx="2" initial={false} animate={{ fill: dirtyTeeth ? '#E3C04A' : '#FFFFFF' }} transition={{ duration: D }} />
            <path d="M-3.4 4.6v4.4M3.4 4.6v4.4" stroke="#3A3350" strokeWidth=".8" opacity=".25" />
            <motion.g {...fade(dirtyTeeth)}>
              {[[-7, 6.6], [0.5, 7.4], [6.6, 6]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.5" fill="#8A5A2B" />)}
            </motion.g>
          </g>
        )}

        {/* bau mulut */}
        <motion.g {...fade(stinkMouth)}>
          <Squiggle x={-26} y={4} d={0.2} />
          <Squiggle x={27} y={2} d={0.7} />
        </motion.g>

        {/* pipi: menggelembung bergoyang saat berkumur */}
        {[-1, 1].map((side) => (
          <g key={side}>
            <motion.circle
              key={`c${side}${tool === 'kumur' ? key : 0}`}
              cx={22 * side} cy="9" r="5" fill="#FF8C7A" opacity=".6" style={FB}
              animate={tool === 'kumur' ? { scale: K(1, [1.9, 1.5, 1.9, 1.5, 1.9, 1.5, 1.9], 1), x: K(0, [0, 3, -3, 3, -3, 3, 0].map((v) => v * side), 0) } : undefined}
              transition={{ duration: TOOLS.kumur.d, times: TM(7, 0.2, 0.18) }}
            />
            {tool === 'kumur' && (
              <motion.circle
                key={`w${side}${key}`}
                cx={22 * side} cy="9" r="6.5" fill={WATER} opacity=".5" style={FB}
                initial={{ scale: 0 }}
                animate={{ scale: K(0, [1.4, 1.1, 1.4, 1.1, 1.4, 1.1, 1.4], 0), x: K(0, [0, -3, 3, -3, 3, -3, 0].map((v) => v * side), 0) }}
                transition={{ duration: TOOLS.kumur.d, times: TM(7, 0.2, 0.18) }}
              />
            )}
          </g>
        ))}
        {/* gelegak air di mulut */}
        {tool === 'kumur' && [-7, -2, 3, 8].map((x, i) => (
          <motion.circle key={x + key} cx={x} cy="11" r="3" fill="#fff" stroke={FOAMLINE} strokeWidth="1.5"
            initial={{ opacity: 0 }} animate={{ y: [0, -16], scale: [0.5, 1, 0.3], opacity: [0, 1, 0] }}
            transition={{ repeat: Infinity, duration: 0.7, delay: 0.5 + i * 0.17 }} />
        ))}
      </g>

      {/* gigi berkilau setelah disikat */}
      {done('sikat') && [[28, 84, 0], [94, 80, 0.6]].map(([x, y, dl]) => (
        <motion.path key={x} d={SPARK} transform={`translate(${x} ${y}) scale(.9)`} fill="#fff" stroke="#FFD45C" strokeWidth="1.2" style={FB} animate={{ scale: [0.5, 1.2, 0.5], opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.4, delay: dl }} />
      ))}

      {/* busa badan: bertambah saat disabun, pecah satu-satu saat dibilas */}
      {FOAM.map(([x, y, r], i) => (
        <motion.circle key={i} cx={x} cy={y} r={r} fill="#fff" stroke={FOAMLINE} strokeWidth="2.5" style={FB}
          initial={false} animate={{ scale: foam ? 1 : 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 13, delay: tool === 'sabun' ? 0.4 + i * 0.17 : tool === 'bilas' ? 0.5 + i * 0.15 : 0 }} />
      ))}
      {/* busa sampo di rambut: muncul sesudah sampo dituang, digosok, lalu luruh saat dibilas */}
      <motion.g animate={tool === 'sampo' ? { x: [0, 0, -3, 3, -3, 3, -2, 0] } : { x: 0 }} transition={{ duration: d, times: [0, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] }}>
        {HAIRFOAM.map(([x, y, r], i) => (
          <motion.circle key={i} cx={x} cy={y} r={r} fill="#fff" stroke={FOAMLINE} strokeWidth="2.2" style={FB}
            initial={false} animate={{ scale: hairFoam ? 1 : 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 13, delay: tool === 'sampo' ? 1.1 + i * 0.1 : tool === 'gayung' || tool === 'bilas' ? 0.7 + i * 0.12 : 0 }} />
        ))}
      </motion.g>

      {/* tetes air saat basah */}
      {wet && [[30, 70, 0], [92, 66, 0.5], [60, 100, 0.9]].map(([x, y, dl]) => <Drip key={x} x={x} y={y} d={dl} />)}

      {acc.d && (
        <g>
          <circle cx="113" cy="119" r="10" fill="#FFD45C" />
          <path d="M104 116l-6-4 2 8z" fill="#FFD45C" />
          <circle cx="121" cy="107" r="7" fill="#FFD45C" />
          <path d="M126 107l7 2-7 3z" fill="#FF6B57" />
          <circle cx="122" cy="105" r="1.6" fill="#3A3350" />
        </g>
      )}

      {/* alat yang sedang dipakai: terbang ke bagian tubuhnya, bekerja, lalu pergi */}
      {tool === 'lepas' && (
        <g key={key}>
          {/* keranjang baju kotor muncul di pojok, kaos kotor ditarik lewat kepala lalu masuk keranjang */}
          <motion.g style={FB} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1, 1, 0.8] }} transition={{ duration: d, times: [0, 0.15, 0.88, 1] }}>
            <svg x="90" y="90" width="40" height="40" viewBox="0 0 100 100"><Basket /></svg>
          </motion.g>
          <motion.g style={FB} animate={{ x: [0, 0, 26, 50], y: [0, -62, -70, 14], rotate: [0, -6, 25, 60], scale: [1, 1, 0.6, 0.32], opacity: [1, 1, 1, 0] }} transition={{ duration: d * 0.9, times: [0, 0.4, 0.7, 1], ease: 'easeInOut' }}>
            <Shirt clip={clip} clean={false} />
          </motion.g>
        </g>
      )}

      {tool === 'sikat' && (
        <g transform="translate(60 91)">
          <motion.g key={key} initial={{ opacity: 0 }}
            animate={{ x: K(70, [0, ...zig(8, 7), 0], 70), y: K(50, [0, ...zig(8, 1.2), 0], 50), rotate: K(30, [0, ...zig(8, 3), 0], 30), opacity: ON(10) }}
            transition={{ duration: TOOLS.sikat.d, times: TM(10, 0.16, 0.12), ease: 'easeInOut' }}>
            <Brush />
          </motion.g>
        </g>
      )}

      {tool === 'kumur' && (
        <motion.g key={key} initial={{ opacity: 0 }}
          animate={{ x: K(56, [0, 0, ...zig(5, 1.5, 1), 0], 56), y: K(46, [0, 0, ...zig(5, 2, -1), 0], 46), rotate: K(8, [-40, -40, ...zig(5, 3, -1).map((v) => v - 40), -40], 8), opacity: ON(8) }}
          transition={{ duration: TOOLS.kumur.d, times: TM(8, 0.2, 0.16), ease: 'easeInOut' }}>
          <svg x="58" y="76" width="42" height="42" viewBox="0 0 100 100"><ToolArt tool="kumur" /></svg>
        </motion.g>
      )}

      {tool === 'muka' && (
        <g key={key}>
          {/* waslap basah mengusap muka melingkar */}
          <motion.g initial={{ opacity: 0 }}
            animate={{ x: K(64, [-14, 0, 14, 0, -14, 0, 14, 0], 64), y: K(-30, [0, -9, 0, 9, 0, -9, 0, 9], -30), rotate: K(30, zig(8, 10), 30), opacity: ON(8) }}
            transition={{ duration: d, times: TM(8, 0.14, 0.12), ease: 'easeInOut' }}>
            <svg x="44" y="56" width="34" height="34" viewBox="0 0 100 100"><ToolArt tool="muka" /></svg>
          </motion.g>
          {[[40, 92, 0.6], [80, 92, 1], [52, 96, 1.4], [70, 96, 0.8]].map(([x, y, dl]) => <Drip key={x} x={x} y={y} d={dl} h={20} />)}
        </g>
      )}

      {tool === 'sampo' && (
        <g key={key}>
          {/* botol masuk dari kanan atas, miring menuang sampo ke kepala, lalu pergi */}
          <motion.g style={FB} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 1, 0], x: [30, 0, 0, 0, 30], rotate: [0, 0, -125, -125, 0] }} transition={{ duration: d * 0.55, times: [0, 0.25, 0.5, 0.8, 1], ease: 'easeInOut' }}>
            <svg x="78" y="-34" width="36" height="36" viewBox="0 0 100 100"><ToolArt tool="sampo" /></svg>
          </motion.g>
          <motion.circle cx="76" cy="-8" r="4.5" fill="#C69CFF" initial={{ opacity: 0 }} animate={{ x: [0, 0, -14], y: [0, 0, 26], opacity: [0, 1, 0] }} transition={{ duration: d * 0.5, times: [0, 0.6, 1], delay: d * 0.1 }} />
        </g>
      )}

      {tool === 'gayung' && (
        <g key={key}>
          {/* gayung (dicerminkan: gagang di kiri) di kiri atas kepala, miring dari titik tengahnya sendiri sampai mulutnya menghadap kepala */}
          <g transform="translate(20 -34)">
            <motion.g style={FB} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 1, 0], x: [-30, 0, 0, 0, -30], rotate: [0, 0, 110, 110, 0] }} transition={{ duration: d, times: [0, 0.15, 0.3, 0.82, 1], ease: 'easeInOut' }}>
              <g transform="translate(40 0) scale(-1 1)">
                <svg width="40" height="40" viewBox="0 0 100 100"><ToolArt tool="gayung" /></svg>
              </g>
            </motion.g>
          </g>
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1, 1, 0] }} transition={{ duration: d, times: [0, 0.28, 0.34, 0.8, 0.88] }}>
            <g fill="none" stroke={WATER} strokeLinecap="round" opacity=".85">
              <path d="M44 -7Q57 0 60 26" strokeWidth="7" />
              {[0, 1, 2, 3, 4].map((i) => (
                <motion.path key={i} d={`M60 26Q${40 + i * 10} 50 ${18 + i * 21} 124`} strokeWidth="3" strokeDasharray="7 10"
                  animate={{ strokeDashoffset: [0, -34] }} transition={{ repeat: Infinity, duration: 0.5, ease: 'linear', delay: i * 0.05 }} />
              ))}
            </g>
            {[20, 46, 74, 100].map((x, i) => (
              <motion.circle key={x} cx={x} cy="122" r="2.8" fill={WATER} animate={{ y: [0, -12, 0], x: [0, x < 60 ? -5 : 5, x < 60 ? -9 : 9], opacity: [1, 1, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.13 }} />
            ))}
          </motion.g>
        </g>
      )}

      {tool === 'sabun' && (
        <motion.g key={key} initial={{ opacity: 0 }}
          animate={{ x: K(78, [-30, 30, 30, -30, -34, 34, 34, -30], 78), y: K(50, [8, 8, -6, -6, -24, -24, 10, 10], 50), rotate: K(20, [-8, 8, -8, 8, -8, 8, -8, 8], 20), opacity: ON(8) }}
          transition={{ duration: TOOLS.sabun.d, times: TM(8, 0.14, 0.12), ease: 'easeInOut' }}>
          <svg x="37" y="69" width="46" height="46" viewBox="0 0 100 100"><ToolArt tool="sabun" /></svg>
        </motion.g>
      )}

      {tool === 'bilas' && (
        <motion.g key={key} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0], y: [-50, 0, 0, -50] }} transition={{ duration: TOOLS.bilas.d, times: [0, 0.12, 0.88, 1], ease: 'easeInOut' }}>
          <svg x="6" y="-43" width="84" height="84" viewBox="0 0 100 100"><ToolArt tool="bilas" /></svg>
          {/* air mengalir deras dari kepala shower */}
          <g fill="none" stroke={WATER} strokeWidth="3.2" strokeLinecap="round" opacity=".85">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <motion.path key={i} d={`M${60 + (i - 3) * 5} 4L${60 + (i - 3) * 17} 126`} strokeDasharray="7 10"
                animate={{ strokeDashoffset: [0, -34] }} transition={{ repeat: Infinity, duration: 0.5, ease: 'linear', delay: i * 0.04 }} />
            ))}
          </g>
          {[18, 40, 80, 102].map((x, i) => (
            <motion.circle key={x} cx={x} cy="122" r="2.8" fill={WATER} animate={{ y: [0, -12, 0], x: [0, x < 60 ? -5 : 5, x < 60 ? -9 : 9], opacity: [1, 1, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.13 }} />
          ))}
        </motion.g>
      )}

      {tool === 'handuk' && (
        <motion.g key={key} initial={{ opacity: 0 }}
          animate={{ x: K(80, [0, 0, -28, 28, -28, 28, -20, 20], 80), y: K(30, [-60, -60, -16, -16, 6, 6, 22, 22], 30), rotate: K(20, zig(8, 8), 20), opacity: ON(8) }}
          transition={{ duration: d, times: TM(8, 0.12, 0.1), ease: 'easeInOut' }}>
          {/* handuk menggosok kepala lalu badan dari atas ke bawah */}
          <g transform="translate(60 76)">
            <rect x="-22" y="-14" width="44" height="28" rx="7" fill="#8FE3C8" />
            <path d="M-22 -4H22M-22 4H22" stroke="#fff" strokeWidth="3" opacity=".6" />
            <path d="M22 -12Q30 0 22 12" fill="#6CCFB0" />
          </g>
        </motion.g>
      )}

      {tool === 'kering' && (
        <motion.g key={key} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0], x: [64, 0, 0, 64] }} transition={{ duration: TOOLS.kering.d, times: [0, 0.14, 0.86, 1], ease: 'easeInOut' }}>
          <motion.g animate={{ x: [0, -1.3, 1.3, 0], y: [0, 0.8, -0.8, 0] }} transition={{ repeat: Infinity, duration: 0.14 }}>
            <g transform="translate(180 0) scale(-1 1)">
              <svg x="66" y="0" width="48" height="48" viewBox="0 0 100 100"><ToolArt tool="kering" /></svg>
            </g>
            {/* hembusan angin hangat ke arah rambut */}
            {[0, 1, 2].map((i) => (
              <motion.path key={i} d={`M78 ${12 + i * 8}q-7 -4 -14 0`} fill="none" stroke="#FFB4A6" strokeWidth="3" strokeLinecap="round"
                animate={{ x: [0, -20], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 0.5, delay: i * 0.12 }} />
            ))}
          </motion.g>
          {[0, 1, 2, 3].map((i) => (
            <motion.path key={i} d="M0 -4Q3 0 0 3Q-3 0 0 -4Z" transform={`translate(${48 + i * 4} ${12 + (i % 2) * 5})`} fill={WATER}
              animate={{ x: [0, -34], y: [0, 14], opacity: [1, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.2 }} />
          ))}
        </motion.g>
      )}

      {tool === 'bedak' && (
        <g key={key}>
          {/* spons bedak menepuk pipi kiri, pipi kanan, lalu dada; tiap tepukan mengepulkan bedak */}
          <motion.g initial={{ opacity: 0 }}
            animate={{ x: K(70, [-24, -24, 24, 24, 0, 0], 70), y: K(-50, [0, 0, 0, 0, 16, 16], -50), scale: K(1, [1, 0.75, 1, 0.75, 1, 0.75], 1), opacity: ON(6) }}
            transition={{ duration: d, times: TM(6, 0.16, 0.12), ease: 'easeInOut' }}>
            <g transform="translate(60 86)">
              <circle r="10" fill="#FFC9D6" />
              <path d="M-6 -5Q0 -10 6 -5" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
            </g>
          </motion.g>
          {[[36, 88, 0.3], [84, 88, 0.53], [60, 104, 0.76]].map(([x, y, t]) => (
            <g key={x}>
              {[[-6, -4], [6, -6], [0, 6], [-8, 4], [8, 3]].map(([dx, dy], i) => (
                <motion.circle key={i} cx={x} cy={y} r="3.5" fill="#fff" initial={{ opacity: 0 }}
                  animate={{ x: [0, dx * 2], y: [0, dy * 2], scale: [0.4, 1.4], opacity: [0, 0.95, 0] }} transition={{ duration: 0.7, delay: t * d }} />
              ))}
            </g>
          ))}
        </g>
      )}

      {tool === 'baju' && (
        <motion.g key={key} initial={{ opacity: 0, y: -130 }} animate={{ opacity: [0, 1, 1, 1, 1], y: [-130, -130, 0, -5, 0] }} transition={{ duration: d, times: [0, 0.12, 0.62, 0.74, 0.86], ease: 'easeInOut' }}>
          <Shirt clip={clip} clean />
        </motion.g>
      )}

      {tool === 'sisir' && (
        <motion.g key={key} initial={{ opacity: 0 }}
          animate={{ x: K(50, [-14, 14, -14, 14, -14, 14], 50), y: K(-20, [0, -2, 0, -2, 0, -2], -20), rotate: K(20, zig(6, 6), 20), opacity: ON(6) }}
          transition={{ duration: d, times: TM(6, 0.14, 0.12), ease: 'easeInOut' }}>
          <svg x="44" y="6" width="32" height="32" viewBox="0 0 100 100"><ToolArt tool="sisir" /></svg>
        </motion.g>
      )}

      {/* semua selesai: bersih, wangi, berkilau */}
      {cleanAll && [[4, 38, 0], [118, 30, 0.3], [10, 104, 0.6], [112, 96, 0.9]].map(([x, y, dl]) => (
        <motion.path key={x} d={SPARK} transform={`translate(${x} ${y}) scale(1.1)`} fill="#FFD45C" style={FB} animate={{ scale: [0, 1.3, 0.8, 1.2], rotate: [0, 90, 180] }} transition={{ duration: 1.6, delay: 0.5 + dl, repeat: Infinity, repeatDelay: 0.4 }} />
      ))}
    </svg>
  )
}

const SCENE = { backgroundColor: '#D8F1FF', backgroundImage: 'linear-gradient(rgba(27,35,70,.07) 2px, transparent 2px), linear-gradient(90deg, rgba(27,35,70,.07) 2px, transparent 2px)', backgroundSize: '36px 36px' }

/* daftar langkah di sisi: ikon + stiker centang untuk yang sudah, bergaris putus untuk yang belum.
   list = urutan yang ditampilkan (mode Susun: langkah yang sudah dipilih anak, sisanya nomor) */
function Steps({ list, step, doing, susun }) {
  const small = list.length > 5 // 6-7 langkah: lingkaran sedikit lebih kecil supaya tetap muat di HP
  // HP + 5 langkah atau lebih: daftar mendatar di atas Bito, supaya kamar mandi + rak alat muat satu layar
  return (
    <ol className={`flex flex-col items-center justify-between py-1 ${small ? 'gap-1 max-[359px]:gap-0.5' : 'gap-1.5'} ${list.length > 4 ? 'max-sm:flex-row max-sm:justify-center max-sm:py-0 max-sm:pt-1.5' : ''}`} aria-label={`${list.length} langkah`}>
      {list.map((tool, i) => {
        const ok = i < step, now = i === step && !ok
        return (
          <li key={i} aria-label={`${i + 1}. ${ok || !susun ? TOOLS[tool].name : 'langkah'}: ${ok ? 'sudah' : 'belum'}`}>
            <motion.span
              className={`relative grid place-items-center rounded-full border-2 ${small ? 'size-[34px] min-[360px]:size-10 sm:size-11' : 'size-10 min-[360px]:size-11 sm:size-12'} ${ok ? 'border-transparent bg-[var(--mf-mint)]' : now ? 'border-dashed border-[var(--mf-ink)] bg-[var(--mf-sun)]/60' : 'border-dashed border-[var(--mf-ink)]/30'}`}
              animate={ok ? { scale: [0.6, 1.2, 1] } : now && doing ? { scale: [1, 1.12, 1] } : { scale: 1 }}
              transition={now && doing ? { repeat: Infinity, duration: 0.8 } : { duration: 0.4 }}
            >
              {ok || !susun
                ? <Tool tool={tool} className={`${small ? 'size-6 min-[360px]:size-7 sm:size-8' : 'size-7 min-[360px]:size-8 sm:size-9'} ${ok || now ? '' : 'opacity-40'}`} />
                : <b className="font-display text-lg text-[var(--mf-ink)]/70">{i + 1}</b>}
              {ok && (
                <motion.span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-[#2FBF71] text-[12px] font-bold leading-none text-white ring-2 ring-white" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 12 }}>✓</motion.span>
              )}
            </motion.span>
          </li>
        )
      })}
    </ol>
  )
}

/* satu ronde = level round + 1. Urutannya diambil dari 20 urutan level itu seperti setumpuk kartu yang dikocok
   (riwayat di localStorage): semua 20 keluar dulu sebelum ada yang terulang. */
function ambil(round) {
  const deck = tumpukan(`mandi-${round + 1}`, URUTAN[round].length)
  const seq = URUTAN[round][deck.now]
  // level 4-5: satu alat pengecoh yang tidak dipakai ronde ini
  const decoy = round >= 3 ? shuffle(LANGKAH.filter((t) => !seq.includes(t)))[0] : null
  // aksesori acak; handuk leher tidak dipakai kalau ada kaos atau handuk mandi
  const acc = { t: Math.random() < 0.4, d: Math.random() < 0.5 }
  return { seq, decoy, acc, deck }
}

function Mandi({ round, onWin, susun }) {
  const [{ seq, decoy, acc, deck }] = useState(() => ambil(round))
  const [root, kamar, rak] = usePasLayar(190, 440) // kamar mandi setinggi sisa layar, supaya rak alat tetap terlihat
  const [tray] = useState(() => {
    const all = decoy ? [...seq] : seq
    if (decoy) all.splice(Math.floor(Math.random() * (seq.length + 1)), 0, decoy)
    return susun ? scramble(all, seq) : all
  })
  const [used, setUsed] = useState([]) // langkah yang sudah selesai, sesuai urutan dikerjakan
  const [act, setAct] = useState(null) // alat yang sedang dipakai Bito (selama beberapa detik)
  const [wrong, setWrong] = useState(null)
  const [gone, setGone] = useState(false) // pengecoh sudah ketahuan (mode Susun)
  const [miss, setMiss] = useState(0) // salah berturut-turut
  const [hint, setHint] = useState(false)
  const timer = useRef(0)
  const hold = useRef(null) // efek suara loop yang sedang bunyi
  const moved = useRef(false)
  const dealt = useRef(false)
  const step = used.length
  const done = step >= seq.length
  // giliran yang disarankan: mode Ikuti = urutan kartu; mode Susun = langkah pertama di urutan yang boleh dikerjakan sekarang
  const next = susun ? seq.find((t) => boleh(t, used, seq)) : seq[step]
  const present = useIsPresent() // false selama animasi keluar (ganti mode / ronde): alat langsung dihentikan, tidak menunggu dilepas

  useEffect(() => {
    if (!present) { clearTimeout(timer.current); hold.current?.stop(0.05) }
  }, [present])

  useEffect(() => {
    if (!dealt.current) { dealt.current = true; deck.next() } // kartu ini sudah dimainkan: main berikutnya mengambil urutan lain
    preload(FX)
    say(susun ? 'mandi-susun' : 'mandi-ikuti', ...(susun ? [] : [TOOLS[seq[0]].clip]))
    return () => { clearTimeout(timer.current); hold.current?.stop(0.05) } // pindah ronde atau halaman: efek air dan pengering ikut berhenti
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // anak diam lama: alat yang benar menyala
  useEffect(() => {
    setHint(false)
    if (done || act) return
    const t = setTimeout(() => setHint(true), 9000)
    return () => clearTimeout(t)
  }, [step, act, done])

  const use = (tool) => {
    if (act || done || used.includes(tool) || (tool === decoy && gone)) return
    // Ikuti: harus alat yang menyala. Susun: urutan lain yang juga benar ikut diterima (lihat aturan di mandiData.js)
    const ok = susun ? boleh(tool, used, seq) : tool === next
    if (!ok) {
      setWrong({ tool, t: Math.random() })
      setMiss((m) => m + 1)
      sfx('salah')
      if (tool === decoy) {
        if (susun) { setGone(true); say(`salah-${pick(2)}`, 'mandi-bukan') } else say('mandi-bukan', TOOLS[next].clip)
      } else if (susun) say(`salah-${pick(2)}`, 'mandi-petunjuk')
      else say(TOOLS[next].clip)
      return
    }
    setWrong(null)
    setMiss(0)
    const t = TOOLS[tool]
    const nu = [...used, tool]
    setAct({ tool, t: Math.random() })
    hold.current = sfx(t.fx, undefined, { loop: true })
    if (susun) say(t.clip)
    // alat dipakai dulu sampai selesai, baru langkahnya dihitung: bagian tubuhnya berubah pelan-pelan selama itu
    timer.current = setTimeout(() => {
      hold.current?.stop()
      hold.current = null
      sfx('benar', step)
      setAct(null)
      setUsed(nu)
      if (nu.length === seq.length) {
        // selesai cukup sampai "Bito sudah bersih dan wangi!", lalu GameShell langsung lanjut ke level berikutnya
        sfx('mandi-berkilau')
        say('mandi-bersih')
        onWin()
      } else say(...(susun ? [`benar-${pick(3)}`] : [TOOLS[seq[nu.length]].clip]))
    }, t.d * 1000)
  }

  // dilepas di atas Bito? (yang di bawah jari/kursor)
  const drop = (tool) => (event) => {
    const p = event.changedTouches?.[0] ?? event
    if (document.elementsFromPoint(p.clientX, p.clientY).some((e) => e.dataset?.bito)) use(tool)
  }

  const glowTool = !done && !act && (!susun || hint || miss >= 2) ? next : null
  const line = done ? 'Bito sudah bersih dan wangi!' : act ? TOOLS[act.tool].ono : wrong ? (wrong.tool === decoy ? 'yang itu tidak dipakai' : susun ? 'hmm, lihat Bito dulu ya' : 'ketuk yang menyala ya') : susun ? 'mana yang duluan?' : 'ketuk yang menyala'
  // daftar langkah: mode Susun menampilkan urutan pilihan si kecil (yang belum = nomor)
  const list = susun ? [...used, ...seq.filter((t) => !used.includes(t))] : seq

  return (
    <div ref={root} className="grid gap-2.5 lega:gap-5">
      <div className="mf-paper mf-paper--tilt relative grid justify-items-center gap-1.5 px-3 pb-3 pt-3 text-center sm:px-6 lega:gap-2 lega:pb-4 lega:pt-5">
        <span className="mf-kicker pendek:hidden">{susun ? 'pilih alat yang dipakai duluan' : 'ketuk alatnya, atau geser ke Bito'}</span>
        <h1 className="font-display text-[clamp(20px,4.6vw,30px)] font-bold leading-tight lega:text-[clamp(22px,4.6vw,34px)]">
          {susun ? <>Apa yang dipakai <span className="mf-hl">duluan</span>?</> : <>Ayo <span className="mf-hl">mandikan</span> Bito!</>}
        </h1>

        {/* kamar mandi: langkah di sisi kiri (ikon + centang), Bito di kanan; selesai = Bito bersih berkilau, melompat senang */}
        {/* tinggi baris ini diatur usePasLayar; min-h-min menjaga daftar langkah tidak terpotong. Bito mengecil mengikuti tinggi (cqh). */}
        <div ref={kamar} className={`grid min-h-min w-full max-w-[560px] grid-cols-[auto_1fr] items-stretch gap-2 sm:gap-3 ${list.length > 4 ? 'max-sm:grid-cols-1 max-sm:grid-rows-[auto_minmax(0,1fr)]' : ''}`}>
          <Steps list={list} step={step} doing={!!act} susun={susun} />
          <div data-bito className="relative grid place-items-center overflow-hidden rounded-3xl py-3 [container-type:size]" style={SCENE}>
            <motion.div
              key={done ? 'bersih' : wrong ? `w${wrong.t}` : 'ok'}
              data-bito
              style={{ width: 'min(100cqw, 320px, 100cqh * 148 / 176)', aspectRatio: '148 / 176' }}
              initial={false}
              animate={done ? { y: [0, -18, 0, -10, 0], scale: [1, 1.05, 0.98, 1.02, 1] } : wrong && susun ? { rotate: [0, -7, 7, -5, 5, 0] } : { y: 0 }}
              transition={{ duration: done ? 1.1 : 0.6, delay: done ? 0.2 : 0 }}
              role="img"
              aria-label={done ? 'Bito sudah bersih dan wangi' : 'Bito di kamar mandi'}
            >
              <MandiBito seq={seq} used={used} act={act} acc={acc} />
            </motion.div>
            <AnimatePresence>
              {done && (
                <motion.span
                  className="mf-bubble absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap font-display text-[clamp(15px,3.6vw,20px)] font-bold"
                  initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.3 }}
                  aria-hidden="true"
                >
                  bersih dan wangi! ✨
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
        <Burst fire={done ? 1 : 0} count={14} radius={170} />
      </div>

      {/* alat-alat: hanya yang dipakai ronde ini (+ satu pengecoh di level 4-5) */}
      <div ref={rak} className="relative z-10 mx-auto flex max-w-[760px] flex-wrap justify-center gap-1.5 sm:gap-3">
        {tray.map((tool) => {
          const isUsed = used.includes(tool) || (tool === decoy && gone)
          const busy = act?.tool === tool
          const glow = glowTool === tool
          const shaken = wrong?.tool === tool
          return (
            <motion.button
              key={`${tool}${shaken ? wrong.t : ''}`}
              type="button"
              disabled={isUsed || busy}
              aria-label={TOOLS[tool].name}
              onPointerDown={() => { moved.current = false }}
              onClick={() => !moved.current && use(tool)}
              drag={!isUsed && !done && !act}
              dragSnapToOrigin
              dragElastic={0.9}
              onDragStart={() => { moved.current = true }}
              onDragEnd={drop(tool)}
              whileDrag={{ scale: 1.2, rotate: -6, zIndex: 20 }}
              whileTap={{ scale: 0.94 }}
              initial={shaken ? { opacity: 1, scale: 1 } : false}
              animate={shaken ? SHAKE : glow ? { opacity: 1, scale: [1, 1.1, 1] } : { opacity: isUsed ? 0.3 : busy ? 0.35 : !susun && tool !== next ? 0.6 : 1, scale: 1 }}
              transition={glow && !shaken ? { repeat: Infinity, duration: 1 } : { duration: 0.45 }}
              className={`grid w-[clamp(64px,17vw,80px)] touch-none lega:w-[clamp(64px,17vw,92px)] select-none justify-items-center gap-0.5 rounded-2xl p-1 pb-1.5 ${glow ? 'bg-[var(--mf-sun)] ring-4 ring-[var(--mf-sun)]/60' : 'bg-[var(--mf-cream)]'} ${isUsed || busy ? '' : 'cursor-grab active:cursor-grabbing'}`}
              style={{ boxShadow: '0 4px 0 rgba(3,5,18,.35)' }}
            >
              <Tool tool={tool} className="pointer-events-none aspect-square w-full pendek:aspect-auto pendek:h-[clamp(38px,11vw,64px)]" />
              <span className="pointer-events-none whitespace-nowrap font-display text-[11.5px] font-bold leading-none text-[var(--mf-ink)] sm:text-[14px]">{used.includes(tool) ? '✓' : tool === decoy && gone ? '✗' : TOOLS[tool].name}</span>
            </motion.button>
          )
        })}
      </div>
      <p className="text-center">
        <span className="mf-note text-[20px]">{line}</span>
      </p>
    </div>
  )
}

const Ikuti = (p) => <Mandi {...p} />
const Susun = (p) => <Mandi {...p} susun />

export default function MandiGame() {
  return (
    <GameShell
      eyebrow="Mandi Bito · 3–5 tahun"
      modes={[['ikuti', 'Ikuti urutan', Ikuti], ['susun', 'Susun sendiri', Susun]]}
      note={<>
        <b>Urutan langkah (algoritma).</b> Mandi itu punya urutan: buka baju, sabunan, baru dibilas; handuk dulu, baru
        pakai baju bersih. Kalau terbalik, hasilnya aneh (pakai baju lalu diguyur air?). Program komputer juga resep
        berurutan, dan urutannya menentukan hasil. Ada 13 langkah (buka baju, sikat gigi, kumur, cuci muka, keramas, bilas
        rambut pakai gayung, sabun, shower, handuk, pengering, bedak, baju, sisir) dan 100 urutan acak: level 1 tiga langkah
        sampai level 5 tujuh langkah, jadi tiap main berbeda. Di "Susun sendiri", si kecil memilih langkah satu per satu;
        urutan lain yang juga masuk akal (cuci muka sebelum sikat gigi, misalnya) ikut dihitung benar, dan di level 4–5
        ada satu alat yang tidak dipakai. Tiap alat benar-benar dipakai Bito; setelah langkah terakhir Bito sudah bersih dan wangi,
        lalu langsung lanjut ke level berikutnya. Ajak ia menyebutkan urutan rutinitas lain: "bangun, cuci muka, sarapan, pakai sepatu."
      </>}
    />
  )
}
