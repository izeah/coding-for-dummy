import { motion } from 'framer-motion'
import { useId } from 'react'
import { SPARK } from '../ui.jsx'

/* Gambar benda luar angkasa (viewBox 100 × 100), digambar dari spesifikasi di angkasa.js.
   Planet dan bulan berputar pelan: kawah, bintik, dan benua digeser di dalam bola, jadi terlihat seperti bola yang berotasi.
   `hidup` = animasi aktif (kartu yang sedang dilihat); kartu kecil di pilihan jawaban boleh diam. */

// angka acak yang selalu sama untuk nama yang sama, supaya kawah Bulan tidak berpindah tiap kali digambar
function seeded(str) {
  let h = 2166136261
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296
}

const LOOP = (duration, extra = {}) => ({ repeat: Infinity, ease: 'linear', duration, ...extra })

/* bentuk dasar bola: bulat, lonjong (Haumea), atau kentang (bulan kecil yang tidak bulat) */
function outline(bentuk, r) {
  if (bentuk === 'lonjong') return { el: 'ellipse', p: { cx: 50, cy: 50, rx: r * 1.15, ry: r * 0.7 } }
  if (bentuk === 'kentang') {
    const d = `M${50 - r} 50C${50 - r} ${50 - r * 0.8} ${50 - r * 0.3} ${50 - r * 0.95} ${50 + r * 0.2} ${50 - r * 0.85}C${50 + r * 0.9} ${50 - r * 0.7} ${50 + r * 1.05} ${50 - r * 0.1} ${50 + r * 0.9} ${50 + r * 0.35}C${50 + r * 0.7} ${50 + r * 0.95} ${50 - r * 0.1} ${50 + r * 0.95} ${50 - r * 0.55} ${50 + r * 0.75}C${50 - r * 0.95} ${50 + r * 0.55} ${50 - r} ${50 + r * 0.3} ${50 - r} 50Z`
    return { el: 'path', p: { d } }
  }
  return { el: 'circle', p: { cx: 50, cy: 50, r } }
}
const Shape = ({ o, ...rest }) => (o.el === 'circle' ? <circle {...o.p} {...rest} /> : o.el === 'ellipse' ? <ellipse {...o.p} {...rest} /> : <path {...o.p} {...rest} />)

function Bola({ nama, b, hidup }) {
  const id = useId().replace(/:/g, '')
  const rnd = seeded(nama)
  const r = b.bintang ? (b.kecil ? 22 : 28) : b.kecil ? 30 : 38
  const o = outline(b.bentuk, r)
  const [base, dark, light] = b.c
  const spin = b.bintang ? 0 : 14 + rnd() * 10 // detik per putaran penuh
  // fitur di permukaan, digambar dua kali berdampingan (x dan x+2r) supaya bisa digeser terus tanpa putus
  const W = r * 2
  const feat = []
  for (let k = 0; k < (b.kawah || 0); k++) {
    const x = 50 - r + rnd() * W, y = 50 - r * 0.75 + rnd() * r * 1.5, s = 2 + rnd() * (r / 6)
    feat.push(<g key={`k${k}`}><circle cx={x} cy={y} r={s} fill={dark} opacity=".45" /><circle cx={x - s * 0.25} cy={y - s * 0.25} r={s * 0.7} fill={light} opacity=".18" /></g>)
  }
  if (b.bintik) feat.push(<ellipse key="spot" cx={50 + r * 0.25} cy={50 + r * 0.25} rx={r * 0.24} ry={r * 0.14} fill={b.bintik} opacity=".85" />)
  if (b.benua) {
    feat.push(
      <g key="benua" fill={b.benua}>
        <path d={`M${50 - r * 0.7} ${50 - r * 0.4}q${r * 0.3} ${-r * 0.35} ${r * 0.6} ${-r * 0.1}q${r * 0.2} ${r * 0.3} ${-r * 0.05} ${r * 0.55}q${-r * 0.3} ${r * 0.25} ${-r * 0.5} ${r * 0.05}z`} />
        <path d={`M${50 + r * 0.1} ${50 + r * 0.05}q${r * 0.45} ${-r * 0.2} ${r * 0.6} ${r * 0.15}q${-r * 0.05} ${r * 0.5} ${-r * 0.35} ${r * 0.55}q${-r * 0.3} ${-r * 0.3} ${-r * 0.25} ${-r * 0.7}z`} />
        <path d={`M${50 - r * 0.85} ${50 + r * 0.35}q${r * 0.2} ${-r * 0.1} ${r * 0.3} ${r * 0.15}q${-r * 0.1} ${r * 0.25} ${-r * 0.3} ${r * 0.05}z`} />
      </g>,
    )
  }
  if (b.retak) {
    for (let k = 0; k < 6; k++) {
      const x = 50 - r + rnd() * W, y = 50 - r * 0.7 + rnd() * r * 1.4
      feat.push(<path key={`r${k}`} d={`M${x} ${y}q${6 + rnd() * 6} ${-4 + rnd() * 8} ${14 + rnd() * 8} ${-2 + rnd() * 4}`} fill="none" stroke={b.retak} strokeWidth="1.2" strokeLinecap="round" opacity=".7" />)
    }
  }
  if (b.hati) feat.push(<path key="hati" d={`M${50 + r * 0.1} ${50 + r * 0.55}c${-r * 0.55} ${-r * 0.3} ${-r * 0.55} ${-r * 0.75} ${-r * 0.25} ${-r * 0.75}c${r * 0.15} 0 ${r * 0.25} ${r * 0.1} ${r * 0.25} ${r * 0.2}c0 ${-r * 0.1} ${r * 0.1} ${-r * 0.2} ${r * 0.25} ${-r * 0.2}c${r * 0.3} 0 ${r * 0.3} ${r * 0.45} ${-r * 0.25} ${r * 0.75}z`} fill={b.hati} opacity=".9" />)
  if (b.kawahBesar) feat.push(<g key="kb"><circle cx={50 + r * 0.35} cy={50 - r * 0.1} r={r * 0.32} fill={dark} opacity=".45" /><circle cx={50 + r * 0.35} cy={50 - r * 0.1} r={r * 0.07} fill={light} opacity=".6" /></g>)
  if (b.duaWarna) feat.push(<rect key="dw" x={50 - r} y={50 - r} width={r} height={W} fill={b.duaWarna} opacity=".9" />)
  if (b.awan) for (let k = 0; k < 4; k++) feat.push(<ellipse key={`a${k}`} cx={50 - r + rnd() * W} cy={50 - r * 0.7 + rnd() * r * 1.4} rx={r * (0.2 + rnd() * 0.2)} ry={r * 0.06} fill="#fff" opacity=".75" />)

  const band = b.band && (
    <g opacity=".6">
      {b.band.map((c, k) => {
        const h = (r * 2) / b.band.length
        return <rect key={k} x={50 - r} y={50 - r + k * h + h * 0.15} width={W} height={h * 0.7} fill={c} rx={h * 0.35} />
      })}
    </g>
  )
  const ring = (front) => b.cincin && (
    <g transform={`rotate(${b.miring ? 78 : -14} 50 50)`}>
      <path
        d={front ? `M${50 - r * 1.7} 50A${r * 1.7} ${r * 0.45} 0 0 0 ${50 + r * 1.7} 50` : `M${50 - r * 1.7} 50A${r * 1.7} ${r * 0.45} 0 0 1 ${50 + r * 1.7} 50`}
        fill="none" stroke={b.cincin} strokeWidth={r * 0.18} opacity={front ? 0.95 : 0.6}
      />
      <path
        d={front ? `M${50 - r * 1.45} 50A${r * 1.45} ${r * 0.36} 0 0 0 ${50 + r * 1.45} 50` : `M${50 - r * 1.45} 50A${r * 1.45} ${r * 0.36} 0 0 1 ${50 + r * 1.45} 50`}
        fill="none" stroke="#fff" strokeWidth={r * 0.05} opacity=".45"
      />
    </g>
  )

  const one = (dx) => <g transform={`translate(${dx} 0)`}>{feat}</g>
  const body = (cx = 0, scale = 1) => (
    <g transform={`translate(${cx} 0) translate(50 50) scale(${scale}) translate(-50 -50)`}>
      {b.glow && (
        <motion.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} animate={hidup ? { scale: [1, 1.12, 1], opacity: [0.8, 1, 0.8] } : {}} transition={LOOP(2.4, { ease: 'easeInOut' })}>
          <circle cx="50" cy="50" r={r * 1.75} fill={`url(#g-${id})`} />
          {b.bintang && [0, 45, 90, 135].map((a) => (
            <rect key={a} x={50 - r * 1.9} y="49" width={r * 3.8} height="2" rx="1" fill={b.glow} opacity=".55" transform={`rotate(${a} 50 50)`} />
          ))}
        </motion.g>
      )}
      {ring(false)}
      <Shape o={o} fill={`url(#s-${id})`} />
      <g clipPath={`url(#c-${id})`}>
        {band}
        {feat.length > 0 && (
          spin && hidup
            ? <motion.g animate={{ x: [0, -W] }} transition={LOOP(spin)}>{one(0)}{one(W)}</motion.g>
            : one(0)
        )}
        {b.kutub && <ellipse cx="50" cy={50 - r * 0.92} rx={r * 0.55} ry={r * 0.2} fill={b.kutub} opacity=".9" />}
        {/* bayangan malam di sisi kanan bawah + kilau di kiri atas */}
        {!b.bintang && <Shape o={o} fill={`url(#d-${id})`} />}
      </g>
      {ring(true)}
    </g>
  )

  return (
    <>
      <defs>
        <radialGradient id={`s-${id}`} cx="36%" cy="32%" r="75%">
          <stop offset="0" stopColor={light} />
          <stop offset=".45" stopColor={base} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
        <radialGradient id={`d-${id}`} cx="30%" cy="28%" r="85%">
          <stop offset=".55" stopColor="#0D1533" stopOpacity="0" />
          <stop offset="1" stopColor="#0D1533" stopOpacity=".55" />
        </radialGradient>
        {b.glow && (
          <radialGradient id={`g-${id}`}>
            <stop offset=".3" stopColor={b.glow} stopOpacity=".7" />
            <stop offset="1" stopColor={b.glow} stopOpacity="0" />
          </radialGradient>
        )}
        <clipPath id={`c-${id}`}><Shape o={o} /></clipPath>
      </defs>
      {b.kembar ? <>{body(-14, 0.75)}{body(16, 0.55)}</> : body()}
    </>
  )
}

function Rasi({ titik, garis, hidup }) {
  return (
    <>
      <g stroke="#FBEAB8" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="2.5 2.5" opacity=".7">
        {garis.map(([a, b], k) => (
          <motion.line key={k} x1={titik[a][0]} y1={titik[a][1]} x2={titik[b][0]} y2={titik[b][1]}
            initial={hidup ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ delay: 0.3 + k * 0.15, duration: 0.4 }} />
        ))}
      </g>
      {titik.map(([x, y], k) => (
        <g key={k} transform={`translate(${x - 5} ${y - 5}) scale(.5)`}>
          <motion.path d={SPARK} fill={k % 3 ? '#FFF3D6' : '#FFD45C'} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            animate={hidup ? { scale: [0.7, 1.15, 0.7], opacity: [0.7, 1, 0.7] } : {}} transition={LOOP(1.6 + (k % 3) * 0.4, { ease: 'easeInOut', delay: k * 0.2 })} />
        </g>
      ))}
    </>
  )
}

/* benda langit dan buatan manusia yang tidak punya emoji */
function Objek({ g, hidup }) {
  const a = (anim, t) => (hidup ? { animate: anim, transition: t } : {})
  const fb = { transformBox: 'fill-box', transformOrigin: 'center' }
  switch (g) {
    case 'asteroid': return (
      <motion.g style={fb} {...a({ rotate: 360 }, LOOP(18))}>
        <path d="M22 46C20 30 36 18 52 20C70 18 82 32 80 48C84 66 68 82 50 80C32 84 20 66 22 46Z" fill="#8C8178" />
        <path d="M30 40C32 30 44 26 54 28" fill="none" stroke="#B8ADA2" strokeWidth="4" strokeLinecap="round" />
        {[[40, 50, 7], [60, 40, 5], [58, 64, 8], [36, 68, 4]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#5E554D" />)}
      </motion.g>
    )
    case 'meteor':
    case 'meteorit': {
      const hot = g === 'meteor'
      return (
        <motion.g {...a({ x: [-6, 6, -6], y: [6, -6, 6] }, LOOP(1.6, { ease: 'easeInOut' }))}>
          {hot && <path d="M58 42L14 86L26 74L8 92L36 66L30 78L62 50Z" fill="#FFB347" opacity=".85" />}
          {hot && <path d="M60 44L30 74L44 62L34 76L62 50Z" fill="#FFE07A" />}
          <circle cx="62" cy="40" r="15" fill={hot ? '#D2552A' : '#6B6158'} />
          <circle cx="57" cy="35" r="4" fill={hot ? '#F3956A' : '#8F857A'} />
          <circle cx="68" cy="45" r="3.5" fill={hot ? '#8E2E14' : '#4A423B'} />
          {!hot && <path d="M28 82H92" stroke="#5FC46B" strokeWidth="6" strokeLinecap="round" />}
        </motion.g>
      )
    }
    case 'galaksi':
    case 'andromeda': {
      const tilt = g === 'andromeda' ? 'rotate(-30 50 50) scale(1 .55)' : ''
      return (
        <g transform={tilt}>
          <motion.g style={fb} {...a({ rotate: 360 }, LOOP(30))}>
            {[0, 120, 240].map((r) => (
              <path key={r} d="M50 50C62 40 76 44 82 56C86 66 80 78 70 82" fill="none" stroke={g === 'andromeda' ? '#BFD8FF' : '#C9B8FF'} strokeWidth="7" strokeLinecap="round" opacity=".75" transform={`rotate(${r} 50 50)`} />
            ))}
            <circle cx="50" cy="50" r="12" fill="#FFF3D6" />
            <circle cx="50" cy="50" r="22" fill="#FFE8A0" opacity=".35" />
          </motion.g>
        </g>
      )
    }
    case 'nebula': return (
      <motion.g style={fb} {...a({ scale: [1, 1.06, 1] }, LOOP(4, { ease: 'easeInOut' }))}>
        <ellipse cx="42" cy="46" rx="30" ry="22" fill="#FF8CC6" opacity=".55" />
        <ellipse cx="60" cy="56" rx="28" ry="20" fill="#8C6BFF" opacity=".55" />
        <ellipse cx="50" cy="40" rx="18" ry="14" fill="#8FE3C8" opacity=".5" />
        {[[30, 40], [58, 34], [66, 62], [44, 60], [52, 48]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k === 4 ? 3 : 1.6} fill="#fff" />)}
      </motion.g>
    )
    case 'lubang-hitam': return (
      <>
        <motion.g style={fb} {...a({ rotate: -360 }, LOOP(6))}>
          <ellipse cx="50" cy="50" rx="44" ry="14" fill="none" stroke="#FFB347" strokeWidth="6" opacity=".9" />
          <ellipse cx="50" cy="50" rx="36" ry="10" fill="none" stroke="#FFE07A" strokeWidth="3" />
        </motion.g>
        <circle cx="50" cy="50" r="20" fill="#05060F" stroke="#FFB347" strokeWidth="2.5" />
      </>
    )
    case 'supernova': return (
      <motion.g style={fb} {...a({ scale: [0.85, 1.1, 0.85] }, LOOP(1.8, { ease: 'easeInOut' }))}>
        {Array.from({ length: 12 }, (_, k) => <path key={k} d="M50 50L47 10L53 10Z" fill={k % 2 ? '#FF6B57' : '#FFD45C'} transform={`rotate(${k * 30} 50 50)`} />)}
        <circle cx="50" cy="50" r="18" fill="#FFF3D6" />
        <circle cx="50" cy="50" r="10" fill="#fff" />
      </motion.g>
    )
    case 'gerhana-matahari': return (
      <>
        <motion.circle cx="50" cy="50" r="34" fill="#FFD45C" opacity=".5" style={fb} {...a({ scale: [1, 1.15, 1] }, LOOP(2, { ease: 'easeInOut' }))} />
        <circle cx="50" cy="50" r="26" fill="#FFB020" />
        <motion.circle cy="50" r="25" fill="#141E42" initial={{ cx: hidup ? 90 : 50 }} animate={{ cx: 50 }} transition={{ duration: 1.6, ease: 'easeOut' }} />
      </>
    )
    case 'gerhana-bulan': return (
      <>
        <circle cx="50" cy="50" r="30" fill="#C9C6C0" />
        <motion.circle cx="50" cy="50" r="30" fill="#B8402A" {...(hidup ? { initial: { opacity: 0 }, animate: { opacity: [0, 0.85, 0.85] }, transition: { duration: 2 } } : { opacity: 0.85 })} />
        {[[40, 42, 5], [60, 58, 6], [58, 38, 3]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#000" opacity=".15" />)}
      </>
    )
    case 'aurora': return (
      <>
        {[['#8FE3C8', 0], ['#8C6BFF', 0.4], ['#5FC4FF', 0.8]].map(([c, d], k) => (
          <motion.path key={k} d={`M0 ${40 + k * 10}Q25 ${20 + k * 10} 50 ${40 + k * 10}T100 ${40 + k * 10}`} fill="none" stroke={c} strokeWidth="12" strokeLinecap="round" opacity=".7"
            {...a({ d: [`M0 ${40 + k * 10}Q25 ${20 + k * 10} 50 ${40 + k * 10}T100 ${40 + k * 10}`, `M0 ${40 + k * 10}Q25 ${60 + k * 10} 50 ${40 + k * 10}T100 ${40 + k * 10}`, `M0 ${40 + k * 10}Q25 ${20 + k * 10} 50 ${40 + k * 10}T100 ${40 + k * 10}`] }, LOOP(3, { ease: 'easeInOut', delay: d }))} />
        ))}
        <path d="M0 90L18 72L34 86L52 66L70 84L86 70L100 82V100H0Z" fill="#1E2C5E" />
      </>
    )
    case 'sabuk': return (
      <>
        <circle cx="50" cy="50" r="8" fill="#FFB020" />
        <motion.g style={fb} {...a({ rotate: 360 }, LOOP(20))}>
          {Array.from({ length: 22 }, (_, k) => { const t = (k / 22) * Math.PI * 2, rr = 34 + (k % 3) * 4; return <circle key={k} cx={50 + Math.cos(t) * rr} cy={50 + Math.sin(t) * rr * 0.55} r={1.5 + (k % 3)} fill="#9C8D7C" /> })}
        </motion.g>
      </>
    )
    case 'pulsar': return (
      <>
        <motion.g style={fb} {...a({ rotate: 360 }, LOOP(1.2))}>
          <path d="M50 50L40 0H60Z" fill="#9FC2FF" opacity=".7" />
          <path d="M50 50L40 100H60Z" fill="#9FC2FF" opacity=".7" />
        </motion.g>
        <circle cx="50" cy="50" r="10" fill="#E6F0FF" />
      </>
    )
    case 'stasiun': return (
      <motion.g style={fb} {...a({ rotate: [-4, 4, -4], y: [0, -3, 0] }, LOOP(4, { ease: 'easeInOut' }))}>
        <rect x="8" y="30" width="26" height="40" rx="2" fill="#3F72E0" stroke="#1E3C9C" strokeWidth="2" />
        <rect x="66" y="30" width="26" height="40" rx="2" fill="#3F72E0" stroke="#1E3C9C" strokeWidth="2" />
        <path d="M8 43H34M8 57H34M66 43H92M66 57H92M21 30V70M79 30V70" stroke="#94B8FF" strokeWidth="1.5" />
        <rect x="34" y="47" width="32" height="6" fill="#B9C0D9" />
        <rect x="40" y="38" width="20" height="24" rx="6" fill="#E7ECFA" stroke="#9AA5D6" strokeWidth="2" />
        <circle cx="50" cy="50" r="4" fill="#5FC4FF" />
      </motion.g>
    )
    case 'ulang-alik': return (
      <motion.g {...a({ y: [0, -5, 0] }, LOOP(2, { ease: 'easeInOut' }))}>
        <path d="M50 8C58 18 60 30 60 44V76H40V44C40 30 42 18 50 8Z" fill="#FFFFFF" stroke="#9AA5D6" strokeWidth="2" />
        <path d="M40 54L18 80H40ZM60 54L82 80H60Z" fill="#E7ECFA" stroke="#9AA5D6" strokeWidth="2" />
        <path d="M45 12Q50 8 55 12L57 22H43Z" fill="#1B2346" />
        <motion.path d="M42 76L50 96L58 76Z" fill="#FFB347" style={{ transformBox: 'fill-box', transformOrigin: '50% 0%' }} {...a({ scaleY: [0.7, 1.2, 0.7] }, LOOP(0.3))} />
      </motion.g>
    )
    case 'rover': return (
      <motion.g {...a({ x: [-4, 4, -4] }, LOOP(3, { ease: 'easeInOut' }))}>
        <path d="M0 86Q30 80 60 86T100 84V100H0Z" fill="#C1440E" />
        <rect x="24" y="48" width="52" height="18" rx="4" fill="#E9D29A" stroke="#8C7B6B" strokeWidth="2" />
        <rect x="22" y="42" width="56" height="6" rx="2" fill="#3F72E0" />
        <path d="M60 48V26M54 26H68" stroke="#6F6862" strokeWidth="3" strokeLinecap="round" />
        <rect x="56" y="18" width="12" height="9" rx="2" fill="#E7ECFA" stroke="#6F6862" strokeWidth="2" />
        {[30, 50, 70].map((x) => <motion.circle key={x} cx={x} cy="74" r="8" fill="#3A3350" stroke="#8C8178" strokeWidth="3" strokeDasharray="4 3" style={fb} {...a({ rotate: 360 }, LOOP(1.5))} />)}
      </motion.g>
    )
    case 'observatorium': return (
      <>
        <rect x="24" y="52" width="52" height="36" rx="3" fill="#E7ECFA" />
        <path d="M22 54A28 28 0 0 1 78 54Z" fill="#B9C0D9" />
        <motion.rect x="46" y="28" width="9" height="22" fill="#1B2346" transform="rotate(30 50 52)" {...a({ opacity: [1, 0.7, 1] }, LOOP(2))} />
        <rect x="42" y="68" width="16" height="20" rx="8" fill="#6B4EE6" />
      </>
    )
    case 'helm': return (
      <motion.g style={fb} {...a({ rotate: [-6, 6, -6] }, LOOP(3, { ease: 'easeInOut' }))}>
        <circle cx="50" cy="48" r="34" fill="#FFFFFF" stroke="#B9C0D9" strokeWidth="3" />
        <path d="M24 46A26 22 0 0 1 76 46Q76 66 50 66Q24 66 24 46Z" fill="#1B2346" />
        <path d="M32 42Q38 32 50 32" fill="none" stroke="#5FC4FF" strokeWidth="4" strokeLinecap="round" opacity=".8" />
        <rect x="28" y="80" width="44" height="10" rx="5" fill="#B9C0D9" />
      </motion.g>
    )
    case 'wahana': return (
      <motion.g style={fb} {...a({ rotate: [0, 360] }, LOOP(24))}>
        <path d="M50 18A26 10 0 0 1 50 38A26 10 0 0 1 50 18Z" fill="#E7ECFA" />
        <ellipse cx="50" cy="28" rx="26" ry="10" fill="#FFFFFF" stroke="#9AA5D6" strokeWidth="2" />
        <rect x="38" y="38" width="24" height="22" rx="3" fill="#FFD45C" stroke="#C9A22E" strokeWidth="2" />
        <path d="M50 60V82M38 50L14 70M62 50L86 70" stroke="#9AA5D6" strokeWidth="3" strokeLinecap="round" />
        <circle cx="50" cy="84" r="4" fill="#FF6B57" />
      </motion.g>
    )
    case 'pendarat': return (
      <motion.g {...a({ y: [-8, 0, 0, -8] }, LOOP(3.2, { ease: 'easeInOut', times: [0, 0.4, 0.7, 1] }))}>
        <path d="M30 26H70L76 46H24Z" fill="#E7ECFA" stroke="#9AA5D6" strokeWidth="2" />
        <rect x="26" y="46" width="48" height="20" rx="2" fill="#FFD45C" stroke="#C9A22E" strokeWidth="2" />
        <path d="M30 66L18 86M70 66L82 86M14 86H24M76 86H86" stroke="#9AA5D6" strokeWidth="3" strokeLinecap="round" />
        <rect x="44" y="32" width="12" height="8" rx="2" fill="#1B2346" />
        <path d="M0 92Q50 84 100 92V100H0Z" fill="#C9C6C0" />
      </motion.g>
    )
    case 'bendera': return (
      <>
        <path d="M0 78Q50 70 100 78V100H0Z" fill="#C9C6C0" />
        {[[20, 90], [70, 88]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="5" ry="2.5" fill="#8C8984" />)}
        <path d="M34 80V16" stroke="#B9C0D9" strokeWidth="3" strokeLinecap="round" />
        <motion.path d="M35 18H74V32H35Z" fill="#FF4F5E" {...a({ d: ['M35 18H74V32H35Z', 'M35 18Q55 14 74 20V34Q55 28 35 32Z', 'M35 18H74V32H35Z'] }, LOOP(2, { ease: 'easeInOut' }))} />
        <motion.path d="M35 32H74V46H35Z" fill="#FFFFFF" {...a({ d: ['M35 32H74V46H35Z', 'M35 32Q55 28 74 34V48Q55 42 35 46Z', 'M35 32H74V46H35Z'] }, LOOP(2, { ease: 'easeInOut' }))} />
      </>
    )
    default: return null
  }
}

export default function Angkasa({ item, hidup = true, className = '' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} overflow="visible" aria-hidden="true">
      {item.jenis === 'bola' && <Bola nama={item.nama} b={item.bola} hidup={hidup} />}
      {item.jenis === 'rasi' && <Rasi titik={item.titik} garis={item.garis} hidup={hidup} />}
      {item.jenis === 'objek' && <Objek g={item.gambar} hidup={hidup} />}
    </svg>
  )
}
