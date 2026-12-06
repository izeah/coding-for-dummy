import { motion, useIsPresent } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Burst, GameShell, SHAKE, SPARK, pick, preload, say, sfx, shuffle } from '../ui.jsx'

const INK = '#1B2346'
const CREAM = '#FFF3D6'
const WATER = '#6EC6FF'
const FB = { transformBox: 'fill-box', transformOrigin: 'center' } // skala/putar SVG dari titik tengahnya sendiri

// Urutan alat per ronde, selalu dalam urutan masuk akal: sikat → kumur → sabun → bilas → keringkan.
// Panjang urutan bertambah 3 → 5 langkah. acc = aksesori Bito ronde itu (t = handuk di leher, d = bebek karet).
// clip = suara bicara (public/suara), fx = efek loop selama alat dipakai (public/sfx), d = lama alat dipakai (detik), ono = bunyi di bawah Bito
const TOOLS = {
  sikat: { name: 'Sikat gigi', clip: 'mandi-sikat', fx: 'mandi-sikat', d: 2.8, ono: 'srek srek srek!' },
  kumur: { name: 'Kumur', clip: 'mandi-kumur', fx: 'mandi-kumur', d: 2.6, ono: 'gluk gluk gluk!' },
  sabun: { name: 'Sabun', clip: 'mandi-sabun', fx: 'mandi-sabun', d: 2.8, ono: 'busa, busa!' },
  bilas: { name: 'Shower', clip: 'mandi-bilas', fx: 'mandi-shower', d: 2.8, ono: 'byurrr!' },
  kering: { name: 'Pengering', clip: 'mandi-kering', fx: 'mandi-pengering', d: 3, ono: 'wuuusss!' },
}
const FX = [...Object.values(TOOLS).map((t) => t.fx), 'mandi-berkilau']
const ROUNDS = [
  { seq: ['sabun', 'bilas', 'kering'], acc: { t: 1 } },
  { seq: ['sikat', 'kumur', 'kering'], acc: { d: 1 } },
  { seq: ['sikat', 'kumur', 'sabun', 'bilas'], acc: { d: 1 } },
  { seq: ['sikat', 'sabun', 'bilas', 'kering'], acc: { t: 1 } },
  { seq: ['sikat', 'kumur', 'sabun', 'bilas', 'kering'], acc: { t: 1, d: 1 } },
]
// susun sendiri: alat diacak, tapi tidak pernah kebetulan sudah berurutan
const scramble = (s) => { let a; do a = shuffle(s); while (a.every((x, i) => x === s[i])); return a }

/* ---------- gambar alat (viewBox 100), bergaya Bito: warna datar, bulat ---------- */
function ToolArt({ tool }) {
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
  if (tool === 'sabun') return (
    <>
      <rect x="12" y="38" width="76" height="46" rx="16" fill="#FFD45C" />
      <rect x="12" y="38" width="76" height="14" rx="7" fill="#fff" opacity=".35" />
      <circle cx="32" cy="64" r="4" fill="#C9A22E" opacity=".7" />
      <circle cx="52" cy="70" r="5" fill="#C9A22E" opacity=".7" />
      <circle cx="70" cy="60" r="4" fill="#C9A22E" opacity=".7" />
      <circle cx="30" cy="24" r="9" fill="#fff" stroke="#BFE8FF" strokeWidth="3" />
      <circle cx="52" cy="16" r="6" fill="#fff" stroke="#BFE8FF" strokeWidth="3" />
      <circle cx="72" cy="26" r="8" fill="#fff" stroke="#BFE8FF" strokeWidth="3" />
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
  return (
    <>
      <rect x="10" y="26" width="56" height="32" rx="15" fill="#FF6B57" />
      <rect x="62" y="30" width="20" height="24" rx="5" fill={INK} opacity=".8" />
      <rect x="28" y="52" width="16" height="36" rx="8" fill="#C94A36" />
      <rect x="18" y="31" width="30" height="6" rx="3" fill="#fff" opacity=".4" />
      {[34, 42, 50].map((y) => <path key={y} d={`M86 ${y}H${y === 42 ? 98 : 94}`} stroke={CREAM} strokeWidth="3.5" strokeLinecap="round" />)}
    </>
  )
}
const Tool = ({ tool, className }) => <svg viewBox="0 0 100 100" className={className} aria-hidden="true"><ToolArt tool={tool} /></svg>

const Drop = ({ x, y, d = 0, h = 80 }) => (
  <motion.path
    d={`M${x} ${y - 5}Q${x + 4} ${y + 2} ${x} ${y + 4}Q${x - 4} ${y + 2} ${x} ${y - 5}Z`}
    fill={WATER}
    initial={{ opacity: 0 }}
    animate={{ y: [0, h], opacity: [0, 1, 1, 0] }}
    transition={{ duration: 0.7, delay: d, repeat: 1, ease: 'easeIn' }}
  />
)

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
    {[[-13, -11, 3], [0, -12.5, 3.4], [12, -11, 3]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" stroke="#BFE8FF" strokeWidth="1" />)}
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

const FOAM = [[36, 44, 10], [58, 36, 12], [81, 42, 11], [97, 58, 8], [22, 62, 8], [32, 98, 9], [88, 102, 9], [60, 54, 7], [48, 112, 8], [72, 113, 8], [14, 82, 6], [106, 84, 6]]
const MUD = [[30, 60, 8, 6], [92, 58, 7, 9], [36, 106, 10, 6], [86, 100, 8, 6], [60, 116, 9, 4], [62, 44, 6, 4]]
const DUST = [[14, 74], [108, 80], [24, 40], [98, 38], [66, 128], [6, 100]]

/* ---------- Bito di kamar mandi ----------
   seq = langkah ronde ini (bagian tubuh yang dihitung kotor hanya yang punya langkahnya), used = langkah yang sudah selesai,
   act = alat yang sedang dipakai (gerakan + perubahan pelan-pelan), acc = aksesori. Semua keadaan berasal dari used + act,
   jadi Bito "sebelum" = used [] dan "sesudah" = used seq (dipakai layar perbandingan). */
function MandiBito({ seq, used, act, acc }) {
  const tool = act?.tool
  const key = act?.t ?? 0
  const has = (k) => seq.includes(k)
  const done = (k) => used.includes(k)
  const on = (k) => done(k) || tool === k // sudah atau sedang dikerjakan: tujuan perubahan warna
  const dur = (k) => (tool === k ? TOOLS[k].d * 0.8 : 0.35)

  const dirtyTeeth = has('sikat') && !on('sikat')
  const stinkMouth = has('kumur') ? !on('kumur') : has('sikat') && !on('sikat')
  const dirtyBody = has('sabun') && !on('sabun')
  const foam = on('sabun') && !on('bilas')
  const wet = tool === 'bilas' || (has('kering') && !on('kering') && (!has('bilas') || on('bilas')))
  const hair = done('kering') ? 'fluff'
    : has('kering') ? (!has('bilas') || on('bilas') ? 'wet' : 'messy')
      : (has('bilas') || has('sabun')) && !on('bilas') ? 'messy' : 'normal'
  const cleanAll = used.length === seq.length
  const shut = tool === 'kumur' || tool === 'bilas' || tool === 'kering'
  const mouthOpen = has('sikat') || cleanAll
  const teethShown = (mouthOpen || tool === 'sikat') && tool !== 'kumur'
  const fade = (v, k) => ({ initial: false, animate: { opacity: v ? 1 : 0 }, transition: { duration: dur(k) } })

  return (
    <svg viewBox="-8 -36 148 176" className="size-full" aria-hidden="true">
      <ellipse cx="60" cy="129" rx="56" ry="8" fill="#8FE3C8" />
      <ellipse cx="60" cy="127" rx="44" ry="4" fill="#fff" opacity=".35" />

      {/* rambut (antena): kusut berdebu, basah layu, biasa, atau mengembang */}
      <motion.g animate={tool === 'kering' ? { rotate: [0, -9, 9, -9, 9, -7, 7, -9, 0] } : { rotate: 0 }} transition={tool === 'kering' ? { duration: 3, times: [0, 0.16, 0.28, 0.4, 0.52, 0.64, 0.76, 0.86, 1] } : { duration: 0.2 }}>
        <motion.g {...fade(hair === 'messy', 'bilas')}>
          <path d="M60 32L51 25L65 17L55 8" fill="none" stroke="#B9A66E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M68 30q9 -4 6 -15M52 22q-8 -3 -9 -11" fill="none" stroke="#B9A66E" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="54" cy="5" r="7" fill="#D9C57E" />
          {[[49, 2], [58, 9], [63, 14]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2" fill="#8F7F58" />)}
        </motion.g>
        <motion.g {...fade(hair === 'wet', 'bilas')}>
          <path d="M60 32Q60 18 46 17" fill="none" stroke="#EAD08C" strokeWidth="4" strokeLinecap="round" />
          <circle cx="43" cy="19" r="7" fill="#FFD45C" />
          <path d="M43 27q3 4 0 6q-3 -2 0 -6z" fill={WATER} />
        </motion.g>
        <motion.g {...fade(hair === 'normal', 'bilas')}>
          <path d="M60 32V14" stroke="#EAD08C" strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="11" r="7" fill="#FFD45C" />
        </motion.g>
        <motion.g {...fade(hair === 'fluff', 'kering')}>
          <path d="M60 32V14" stroke="#EAD08C" strokeWidth="4" strokeLinecap="round" />
          {[[60, 6, 9], [47, 11, 8], [73, 11, 8], [53, -3, 7], [67, -3, 7]].map(([x, y, r], i) => (
            <motion.circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? '#FFE79A' : '#FFD45C'} style={FB} initial={false} animate={{ scale: hair === 'fluff' ? 1 : 0 }} transition={{ type: 'spring', stiffness: 300, damping: 12, delay: i * 0.06 }} />
          ))}
        </motion.g>
      </motion.g>

      <path d="M60 28c30 0 52 19 52 46s-22 48-52 48S8 101 8 74 30 28 60 28z" fill="#FBEAB8" />
      {/* kotor: tanah, debu, bau */}
      <motion.g {...fade(dirtyBody, 'sabun')}>
        <path d="M60 28c30 0 52 19 52 46s-22 48-52 48S8 101 8 74 30 28 60 28z" fill="#B58B52" opacity=".38" />
        {MUD.map(([x, y, rx, ry]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill="#8A6234" opacity=".6" />)}
        {DUST.map(([x, y], i) => (
          <motion.circle key={x} cx={x} cy={y} r="2.4" fill="#A99B7C" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 1.6 + i * 0.2 }} />
        ))}
        <Squiggle x={10} y={50} />
        <Squiggle x={112} y={54} d={0.5} />
      </motion.g>
      {/* basah */}
      <motion.path d="M60 28c30 0 52 19 52 46s-22 48-52 48S8 101 8 74 30 28 60 28z" fill="#E4F5FF" {...{ initial: false, animate: { opacity: wet ? 0.5 : 0 }, transition: { duration: tool === 'bilas' ? 1.4 : 0.8 } }} />

      {/* handuk di leher */}
      {acc.t && (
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
            <motion.rect x="-10" y="4" width="20" height="5.4" rx="2" initial={false} animate={{ fill: dirtyTeeth ? '#E3C04A' : '#FFFFFF' }} transition={{ duration: dur('sikat') }} />
            <path d="M-3.4 4.6v4.4M3.4 4.6v4.4" stroke="#3A3350" strokeWidth=".8" opacity=".25" />
            <motion.g {...fade(dirtyTeeth, 'sikat')}>
              {[[-7, 6.6], [0.5, 7.4], [6.6, 6]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.5" fill="#8A5A2B" />)}
            </motion.g>
          </g>
        )}

        {/* bau mulut */}
        <motion.g {...fade(stinkMouth, has('kumur') ? 'kumur' : 'sikat')}>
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
          <motion.circle key={x + key} cx={x} cy="11" r="3" fill="#fff" stroke="#BFE8FF" strokeWidth="1.5"
            initial={{ opacity: 0 }} animate={{ y: [0, -16], scale: [0.5, 1, 0.3], opacity: [0, 1, 0] }}
            transition={{ repeat: Infinity, duration: 0.7, delay: 0.5 + i * 0.17 }} />
        ))}
      </g>

      {/* gigi berkilau setelah disikat */}
      {done('sikat') && [[28, 84, 0], [94, 80, 0.6]].map(([x, y, d]) => (
        <motion.path key={x} d={SPARK} transform={`translate(${x} ${y}) scale(.9)`} fill="#fff" stroke="#FFD45C" strokeWidth="1.2" style={FB} animate={{ scale: [0.5, 1.2, 0.5], opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.4, delay: d }} />
      ))}

      {/* busa: bertambah saat disabun, pecah satu-satu saat dibilas */}
      {FOAM.map(([x, y, r], i) => (
        <motion.circle key={i} cx={x} cy={y} r={r} fill="#fff" stroke="#BFE8FF" strokeWidth="2.5" style={FB}
          initial={false} animate={{ scale: foam ? 1 : 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 13, delay: tool === 'sabun' ? 0.4 + i * 0.17 : tool === 'bilas' ? 0.5 + i * 0.15 : 0 }} />
      ))}

      {/* tetes air saat basah */}
      {wet && [[30, 70, 0], [92, 66, 0.5], [60, 100, 0.9]].map(([x, y, d]) => (
        <motion.path key={x} d={`M${x} ${y - 5}Q${x + 4} ${y + 2} ${x} ${y + 4}Q${x - 4} ${y + 2} ${x} ${y - 5}Z`} fill={WATER} animate={{ y: [0, 12], opacity: [1, 0] }} transition={{ repeat: Infinity, duration: 1.2, delay: d }} />
      ))}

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

      {/* semua selesai: bersih, wangi, berkilau */}
      {cleanAll && [[4, 38, 0], [118, 30, 0.3], [10, 104, 0.6], [112, 96, 0.9]].map(([x, y, d]) => (
        <motion.path key={x} d={SPARK} transform={`translate(${x} ${y}) scale(1.1)`} fill="#FFD45C" style={FB} animate={{ scale: [0, 1.3, 0.8, 1.2], rotate: [0, 90, 180] }} transition={{ duration: 1.6, delay: 0.5 + d, repeat: Infinity, repeatDelay: 0.4 }} />
      ))}
    </svg>
  )
}

const SCENE = { backgroundColor: '#D8F1FF', backgroundImage: 'linear-gradient(rgba(27,35,70,.07) 2px, transparent 2px), linear-gradient(90deg, rgba(27,35,70,.07) 2px, transparent 2px)', backgroundSize: '36px 36px' }

/* layar akhir: Bito sebelum dan sesudah berdampingan */
function Compare({ seq, acc }) {
  const side = [['sebelum', [], 'bg-[var(--mf-ink)]/15'], ['sesudah', seq, 'bg-[var(--mf-mint)]']]
  return (
    <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-1 px-2" role="img" aria-label="Bito sebelum kotor, sesudah bersih">
      {side.map(([label, used, chip], i) => (
        <motion.figure key={label} className="grid justify-items-center gap-1" initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 240, damping: 16, delay: i * 0.35 }} style={{ gridColumn: i ? 3 : 1, gridRow: 1 }}>
          <div className="w-full max-w-[210px]" style={{ aspectRatio: '148 / 176' }}>
            <MandiBito seq={seq} used={used} act={null} acc={acc} />
          </div>
          <figcaption className={`rounded-full px-3 py-0.5 font-display text-[13px] font-bold text-[var(--mf-ink)] sm:text-[15px] ${chip}`}>{label}{i ? ' ✓' : ''}</figcaption>
        </motion.figure>
      ))}
      <motion.span className="font-display text-3xl font-bold text-[var(--mf-ink)]/60" style={{ gridColumn: 2, gridRow: 1 }} aria-hidden="true" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }}>➜</motion.span>
    </div>
  )
}

/* daftar langkah di sisi: ikon + stiker centang untuk yang sudah, bergaris putus untuk yang belum */
function Steps({ seq, step, doing, susun }) {
  return (
    <ol className="flex flex-col items-center justify-between gap-1.5 py-1" aria-label={`${seq.length} langkah`}>
      {seq.map((tool, i) => {
        const ok = i < step, now = i === step && !ok
        return (
          <li key={i} aria-label={`${i + 1}. ${ok || !susun ? TOOLS[tool].name : 'langkah'}: ${ok ? 'sudah' : 'belum'}`}>
            <motion.span
              className={`relative grid size-11 place-items-center rounded-full border-2 sm:size-12 ${ok ? 'border-transparent bg-[var(--mf-mint)]' : now ? 'border-dashed border-[var(--mf-ink)] bg-[var(--mf-sun)]/60' : 'border-dashed border-[var(--mf-ink)]/30'}`}
              animate={ok ? { scale: [0.6, 1.2, 1] } : now && doing ? { scale: [1, 1.12, 1] } : { scale: 1 }}
              transition={now && doing ? { repeat: Infinity, duration: 0.8 } : { duration: 0.4 }}
            >
              {ok || !susun
                ? <Tool tool={tool} className={`size-8 sm:size-9 ${ok ? '' : now ? '' : 'opacity-40'}`} />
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

function Mandi({ round, onWin, susun }) {
  const [{ seq, acc }] = useState(() => ROUNDS[round])
  const [tray] = useState(() => (susun ? scramble(seq) : seq))
  const [step, setStep] = useState(0) // langkah yang sudah selesai
  const [act, setAct] = useState(null) // alat yang sedang dipakai Bito (selama beberapa detik)
  const [wrong, setWrong] = useState(null)
  const [miss, setMiss] = useState(0) // salah berturut-turut
  const [hint, setHint] = useState(false)
  const timer = useRef(0)
  const hold = useRef(null) // efek suara loop yang sedang bunyi
  const moved = useRef(false)
  const done = step >= seq.length
  const next = seq[step]
  const used = seq.slice(0, step)
  const present = useIsPresent() // false selama animasi keluar (ganti mode / ronde): alat langsung dihentikan, tidak menunggu dilepas

  useEffect(() => {
    if (!present) { clearTimeout(timer.current); hold.current?.stop(0.05) }
  }, [present])

  useEffect(() => {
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
    if (act || done || used.includes(tool)) return
    if (tool !== next) {
      setWrong({ tool, t: Math.random() })
      setMiss((m) => m + 1)
      sfx('salah')
      if (susun) say(`salah-${pick(2)}`, 'mandi-petunjuk')
      else say(TOOLS[next].clip)
      return
    }
    setWrong(null)
    setMiss(0)
    const t = TOOLS[tool]
    const ns = step + 1
    setAct({ tool, t: Math.random() })
    hold.current = sfx(t.fx, undefined, { loop: true })
    if (susun) say(t.clip)
    // alat dipakai dulu sampai selesai, baru langkahnya dihitung: bagian tubuhnya berubah pelan-pelan selama itu
    timer.current = setTimeout(() => {
      hold.current?.stop()
      hold.current = null
      sfx('benar', step)
      setAct(null)
      setStep(ns)
      if (ns === seq.length) {
        sfx('mandi-berkilau')
        say('mandi-bersih', `benar-${pick(3)}`)
        onWin()
      } else say(...(susun ? [`benar-${pick(3)}`] : [TOOLS[seq[ns]].clip]))
    }, t.d * 1000)
  }

  // dilepas di atas Bito? (yang di bawah jari/kursor)
  const drop = (tool) => (event) => {
    const p = event.changedTouches?.[0] ?? event
    if (document.elementsFromPoint(p.clientX, p.clientY).some((e) => e.dataset?.bito)) use(tool)
  }

  const glowTool = !done && !act && (!susun || hint || miss >= 2) ? next : null
  const line = done ? 'Bito bersih dan wangi!' : act ? TOOLS[act.tool].ono : wrong ? (susun ? 'hmm, lihat Bito dulu ya' : 'ketuk yang menyala ya') : susun ? 'mana yang duluan?' : 'ketuk yang menyala'

  return (
    <div className="grid gap-4 md:gap-5">
      <div className="mf-paper mf-paper--tilt relative grid justify-items-center gap-2 px-3 pb-4 pt-5 text-center sm:px-6">
        <span className="mf-kicker">{susun ? 'pilih alat yang dipakai duluan' : 'ketuk alatnya, atau geser ke Bito'}</span>
        <h1 className="font-display text-[clamp(22px,4.6vw,34px)] font-bold leading-tight">
          {susun ? <>Apa yang dipakai <span className="mf-hl">duluan</span>?</> : <>Ayo <span className="mf-hl">mandikan</span> Bito!</>}
        </h1>

        {/* kamar mandi: langkah di sisi kiri (ikon + centang), Bito di kanan; selesai = sebelum dan sesudah berdampingan */}
        <div className="grid w-full max-w-[560px] grid-cols-[auto_1fr] items-stretch gap-2 sm:gap-3">
          <Steps seq={seq} step={step} doing={!!act} susun={susun} />
          <div data-bito className="relative grid place-items-center overflow-hidden rounded-3xl py-3" style={SCENE}>
            {done ? <Compare seq={seq} acc={acc} /> : (
              <motion.div
                key={wrong ? `w${wrong.t}` : 'ok'}
                data-bito
                className="w-full max-w-[320px]"
                style={{ aspectRatio: '148 / 176' }}
                initial={false}
                animate={wrong && susun ? { rotate: [0, -7, 7, -5, 5, 0] } : { y: 0 }}
                transition={{ duration: 0.6 }}
                role="img"
                aria-label="Bito di kamar mandi"
              >
                <MandiBito seq={seq} used={used} act={act} acc={acc} />
              </motion.div>
            )}
          </div>
        </div>
        <Burst fire={done ? 1 : 0} count={14} radius={170} />
      </div>

      {/* alat-alat */}
      <div className="relative z-10 flex flex-wrap justify-center gap-1.5 sm:gap-4">
        {tray.map((tool) => {
          const isUsed = used.includes(tool)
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
              className={`grid w-[clamp(58px,16.4vw,96px)] touch-none select-none justify-items-center gap-0.5 rounded-2xl p-1 pb-1.5 ${glow ? 'bg-[var(--mf-sun)] ring-4 ring-[var(--mf-sun)]/60' : 'bg-[var(--mf-cream)]'} ${isUsed || busy ? '' : 'cursor-grab active:cursor-grabbing'}`}
              style={{ boxShadow: '0 4px 0 rgba(3,5,18,.35)' }}
            >
              <Tool tool={tool} className="pointer-events-none aspect-square w-full" />
              <span className="pointer-events-none font-display text-[12px] font-bold leading-none text-[var(--mf-ink)] sm:text-[14px]">{isUsed ? '✓' : TOOLS[tool].name}</span>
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
        <b>Urutan langkah (algoritma).</b> Mandi itu punya urutan: sikat gigi dulu, sabun, baru bilas. Kalau terbalik, hasilnya
        aneh (bilas dulu, baru sabunan?). Program komputer juga resep berurutan, dan urutannya menentukan hasil. Di "Susun
        sendiri", si kecil menebak langkah mana yang pertama, lalu kedua, dan seterusnya. Tiap alat benar-benar dipakai Bito
        (gigi jadi putih, busa lalu bilas, rambut kering mengembang), dan di akhir ada perbandingan Bito sebelum dan sesudah
        mandi. Ajak ia menyebutkan urutan rutinitas lain: "bangun, cuci muka, sarapan, pakai sepatu."
      </>}
    />
  )
}
