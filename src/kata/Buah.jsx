import { motion } from 'framer-motion'
import { useId } from 'react'

/* Gambar buah yang tidak punya emoji (80 buah, banyak buah khas Indonesia), digambar dari spesifikasi di buah.js:
   bentuk, warna kulit, pola kulit (duri, rambut, sisik, bintik, jaring…), tangkai/daun/kelopak, dan belahan
   (daging + biji) di pojok supaya isinya juga dikenali. Gaya datar dengan kilau, sama dengan gambar planet. */

const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 13), 1597334677)) >>> 0) / 4294967296 }

// bentuk tunggal di sekitar (cx, cy) dengan ukuran s; mengembalikan elemen SVG (untuk isi maupun clipPath)
function Bentuk({ b, cx, cy, s, ...rest }) {
  if (b === 'lonjong') return <ellipse cx={cx} cy={cy} rx={s * 0.72} ry={s * 1.05} transform={`rotate(-28 ${cx} ${cy})`} {...rest} />
  if (b === 'lonjong-besar') return <ellipse cx={cx} cy={cy} rx={s * 1.15} ry={s * 0.78} transform={`rotate(-12 ${cx} ${cy})`} {...rest} />
  if (b === 'tetes') return <path d={`M${cx} ${cy - s * 1.05}C${cx + s * 0.35} ${cy - s * 0.7} ${cx + s} ${cy - s * 0.1} ${cx + s * 0.92} ${cy + s * 0.4}C${cx + s * 0.8} ${cy + s} ${cx - s * 0.8} ${cy + s} ${cx - s * 0.92} ${cy + s * 0.4}C${cx - s} ${cy - s * 0.1} ${cx - s * 0.35} ${cy - s * 0.7} ${cx} ${cy - s * 1.05}Z`} {...rest} />
  if (b === 'pir') return <path d={`M${cx} ${cy - s}C${cx + s * 0.45} ${cy - s} ${cx + s * 0.45} ${cy - s * 0.35} ${cx + s * 0.7} ${cy}C${cx + s * 1.05} ${cy + s * 0.55} ${cx + s * 0.6} ${cy + s} ${cx} ${cy + s}C${cx - s * 0.6} ${cy + s} ${cx - s * 1.05} ${cy + s * 0.55} ${cx - s * 0.7} ${cy}C${cx - s * 0.45} ${cy - s * 0.35} ${cx - s * 0.45} ${cy - s} ${cx} ${cy - s}Z`} {...rest} />
  if (b === 'lonceng') return <path d={`M${cx - s * 0.35} ${cy - s * 0.9}Q${cx} ${cy - s * 1.05} ${cx + s * 0.35} ${cy - s * 0.9}Q${cx + s * 0.6} ${cy} ${cx + s * 0.95} ${cy + s * 0.75}Q${cx + s * 0.5} ${cy + s * 0.6} ${cx + s * 0.3} ${cy + s * 0.9}Q${cx} ${cy + s * 0.7} ${cx - s * 0.3} ${cy + s * 0.9}Q${cx - s * 0.5} ${cy + s * 0.6} ${cx - s * 0.95} ${cy + s * 0.75}Q${cx - s * 0.6} ${cy} ${cx - s * 0.35} ${cy - s * 0.9}Z`} {...rest} />
  if (b === 'bintang') return <path d={`M${cx - s * 1.1} ${cy}C${cx - s * 0.9} ${cy - s * 0.75} ${cx + s * 0.9} ${cy - s * 0.75} ${cx + s * 1.1} ${cy}C${cx + s * 0.9} ${cy + s * 0.75} ${cx - s * 0.9} ${cy + s * 0.75} ${cx - s * 1.1} ${cy}Z`} {...rest} />
  if (b === 'benjol-bulat' || b === 'benjol-lonjong') {
    const ry = b === 'benjol-lonjong' ? 1.3 : 1
    const d = Array.from({ length: 49 }, (_, i) => { const t = (i / 48) * Math.PI * 2, r = s * (0.92 + 0.08 * Math.sin(t * 9)); return `${i ? 'L' : 'M'}${(cx + r * Math.cos(t) * (ry > 1 ? 0.8 : 1)).toFixed(1)} ${(cy + r * Math.sin(t) * ry * (ry > 1 ? 0.8 : 1)).toFixed(1)}` }).join('') + 'Z'
    return <path d={d} {...rest} />
  }
  if (b === 'pisang' || b === 'pisang-besar') {
    const k = b === 'pisang-besar' ? 1.2 : 1
    return <path d={`M${cx - s * 1.1 * k} ${cy - s * 0.5}Q${cx - s * 0.6} ${cy + s * 0.9 * k} ${cx + s * 0.6 * k} ${cy + s * 0.55}Q${cx + s * 1.1 * k} ${cy + s * 0.3} ${cx + s * 1.2 * k} ${cy - s * 0.05}Q${cx + s * 0.3} ${cy + s * 0.35 * k} ${cx - s * 0.6} ${cy - s * 0.25}Q${cx - s * 0.9} ${cy - s * 0.55} ${cx - s * 1.1 * k} ${cy - s * 0.5}Z`} {...rest} />
  }
  if (b === 'polong' || b === 'polong-besar') {
    if (b === 'polong-besar') return <path d={`M${cx} ${cy - s * 1.1}C${cx + s * 0.85} ${cy - s * 0.6} ${cx + s * 0.85} ${cy + s * 0.6} ${cx} ${cy + s * 1.1}C${cx - s * 0.85} ${cy + s * 0.6} ${cx - s * 0.85} ${cy - s * 0.6} ${cx} ${cy - s * 1.1}Z`} {...rest} />
    return <path d={`M${cx - s * 1.15} ${cy + s * 0.2}${[0, 1, 2, 3].map((i) => `Q${cx - s * 0.86 + i * s * 0.58} ${cy - s * 0.55 - (i % 2) * 4} ${cx - s * 0.57 + i * s * 0.58} ${cy - s * 0.15 + i * 2}`).join('')}Q${cx + s * 1.3} ${cy + s * 0.1} ${cx + s * 1.15} ${cy + s * 0.35}${[3, 2, 1, 0].map((i) => `Q${cx - s * 0.86 + i * s * 0.58} ${cy + s * 0.55 + i * 2} ${cx - s * 1.15 + i * s * 0.58} ${cy + s * 0.35 + i * 2}`).join('')}Z`} {...rest} />
  }
  const r = { 'bulat-kecil': 0.72, 'bulat-besar': 1.15 }[b] ?? 1
  return <circle cx={cx} cy={cy} r={s * r} {...rest} />
}

// buah kecil yang biasanya bergerombol: beberapa butir berdampingan
const GEROMBOL = { tandan: 7, 'bulat-kecil': 3, 'lonjong-kecil': 3, 'keriput-kecil': 6, butiran: 1, 'butiran-panjang': 1, 'butir-bening': 5 }

function Pola({ p, k, cx, cy, s, rnd }) {
  const [kulit, gelap] = k
  const n = (a) => Array.from({ length: a }, (_, i) => i)
  switch (p) {
    case 'duri': return <g fill={gelap}>{n(26).map((i) => { const x = cx - s + rnd() * 2 * s, y = cy - s + rnd() * 2 * s; return <path key={i} d={`M${x - 3} ${y + 3}L${x} ${y - 4}L${x + 3} ${y + 3}Z`} /> })}</g>
    case 'duri-lunak': return <g fill="none" stroke={gelap} strokeWidth="1.4" strokeLinecap="round">{n(30).map((i) => { const x = cx - s + rnd() * 2 * s, y = cy - s * 1.1 + rnd() * 2.2 * s; return <path key={i} d={`M${x} ${y}q2 -3 4 -1`} /> })}</g>
    case 'sisik': return <g fill="none" stroke={gelap} strokeWidth="1.3" opacity=".8">{n(7).flatMap((r) => n(7).map((c) => <path key={`${r}-${c}`} d={`M${cx - s + c * s * 0.32 + (r % 2) * s * 0.16} ${cy - s + r * s * 0.32}q${s * 0.08} ${s * 0.14} ${s * 0.16} 0`} />))}</g>
    case 'sisik-naga': return <g>{n(9).map((i) => { const a = (i / 9) * Math.PI * 2, x = cx + Math.cos(a) * s * 0.75, y = cy + Math.sin(a) * s * 0.75; return <path key={i} d={`M${x - 5} ${y + 2}Q${x} ${y - 9} ${x + 6} ${y - 4}Q${x + 2} ${y} ${x - 5} ${y + 2}Z`} fill="#7FCB3A" /> })}</g>
    case 'bintik': return <g fill={gelap} opacity=".55">{n(22).map((i) => <circle key={i} cx={cx - s + rnd() * 2 * s} cy={cy - s + rnd() * 2 * s} r={0.7 + rnd()} />)}</g>
    case 'garis': return <g stroke={gelap} strokeWidth="1.6" opacity=".55" fill="none">{n(5).map((i) => <path key={i} d={`M${cx - s * 0.6 + i * s * 0.3} ${cy - s}Q${cx - s * 0.75 + i * s * 0.37} ${cy} ${cx - s * 0.6 + i * s * 0.3} ${cy + s}`} />)}</g>
    case 'garis-semangka': return <g stroke={gelap} strokeWidth="4" fill="none" strokeLinejoin="round">{n(5).map((i) => <path key={i} d={`M${cx - s * 0.9 + i * s * 0.45} ${cy - s * 1.2}l3 6-3 6 3 6-3 6 3 6-3 6 3 6-3 6 3 6-3 6`} />)}</g>
    case 'jaring': return <g stroke="#F4ECD0" strokeWidth="1.1" fill="none" opacity=".9">{n(14).map((i) => <path key={i} d={`M${cx - s + rnd() * 2 * s} ${cy - s + rnd() * 2 * s}l${6 + rnd() * 6} ${-4 + rnd() * 8}l${4 + rnd() * 5} ${-4 + rnd() * 8}`} />)}</g>
    case 'benjol': return <g>{n(16).map((i) => { const x = cx - s + rnd() * 2 * s, y = cy - s + rnd() * 2 * s; return <g key={i}><circle cx={x} cy={y} r={3 + rnd() * 2} fill={gelap} opacity=".35" /><circle cx={x - 1} cy={y - 1} r="1.4" fill="#fff" opacity=".25" /></g> })}</g>
    case 'tepung': return <ellipse cx={cx - s * 0.2} cy={cy - s * 0.2} rx={s * 0.7} ry={s * 0.5} fill="#fff" opacity=".22" />
    case 'keriput': return <g stroke={gelap} strokeWidth="1.2" fill="none" opacity=".7">{n(6).map((i) => <path key={i} d={`M${cx - s * 0.6} ${cy - s * 0.6 + i * s * 0.25}q${s * 0.6} ${-3} ${s * 1.2} 0`} />)}</g>
    case 'bulu': return <g stroke={gelap} strokeWidth=".8" opacity=".6">{n(40).map((i) => { const x = cx - s + rnd() * 2 * s, y = cy - s + rnd() * 2 * s; return <path key={i} d={`M${x} ${y}l1.5 -1.5`} /> })}</g>
    default: return kulit ? null : null
  }
}

function Mahkota({ m, cx, top, s }) {
  if (!m) return null
  const tangkai = <path d={`M${cx} ${top + 2}q1 -8 5 -12`} stroke="#6B4426" strokeWidth="3" fill="none" strokeLinecap="round" />
  if (m === 'tangkai') return tangkai
  if (m === 'daun') return <>{tangkai}<path d={`M${cx + 4} ${top - 8}q12 -8 20 2q-12 6 -20 -2Z`} fill="#3FA34D" /></>
  if (m === 'kelopak') return <g fill="#3F8A3A">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={cx} cy={top + 1} rx="4" ry="9" transform={`rotate(${a} ${cx} ${top + 4})`} />)}<circle cx={cx} cy={top + 4} r="3" fill="#2E6A2A" /></g>
  if (m === 'mahkota') return <path d={`M${cx - 7} ${top + 4}l2 -10 3 6 2 -8 2 8 3 -6 2 10Z`} fill="#9A1426" />
  if (m === 'kelopak-kertas') return <path d={`M${cx} ${top - 4}C${cx - s} ${top + s * 0.3} ${cx - s * 0.9} ${top + s * 1.4} ${cx - s * 0.3} ${top + s * 1.6}L${cx - s * 0.1} ${top + s * 0.6}L${cx + s * 0.2} ${top + s * 1.6}C${cx + s * 0.9} ${top + s * 1.4} ${cx + s} ${top + s * 0.3} ${cx} ${top - 4}Z`} fill="#E8D9A0" opacity=".85" stroke="#C2A866" strokeWidth="1" />
  if (m === 'mete') return null
  return null
}

function Belahan({ bl, k, cx, cy, s }) {
  const [daging, biji, pola] = bl
  const rnd = hash(`${daging}${biji}${pola}`)
  const n = (a) => Array.from({ length: a }, (_, i) => i)
  let isi = null
  if (pola === 'tengah') isi = <g fill={biji ?? '#F4E6C0'}>{n(8).map((i) => { const a = (i / 8) * Math.PI * 2; return <ellipse key={i} cx={cx + Math.cos(a) * s * 0.28} cy={cy + Math.sin(a) * s * 0.28} rx="1.8" ry="2.6" transform={`rotate(${(a * 180) / Math.PI} ${cx + Math.cos(a) * s * 0.28} ${cy + Math.sin(a) * s * 0.28})`} /> })}</g>
  else if (pola === 'satu') isi = <ellipse cx={cx} cy={cy} rx={s * 0.38} ry={s * 0.48} fill={biji} />
  else if (pola === 'segmen') isi = <g stroke={k[1]} strokeOpacity=".35" strokeWidth="1.2">{n(6).map((i) => { const a = (i / 6) * Math.PI * 2; return <line key={i} x1={cx} y1={cy} x2={cx + Math.cos(a) * s * 0.85} y2={cy + Math.sin(a) * s * 0.85} /> })}{biji && <circle cx={cx} cy={cy} r={s * 0.16} fill={biji} />}</g>
  else if (pola === 'tersebar') isi = <g fill={biji}>{n(14).map((i) => <circle key={i} cx={cx - s * 0.6 + rnd() * s * 1.2} cy={cy - s * 0.6 + rnd() * s * 1.2} r="1.3" />)}</g>
  else if (pola === 'bintang') isi = <path d={Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? s * 0.3 : s * 0.75, a = -Math.PI / 2 + (i * Math.PI) / 5; return `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}` }).join('') + 'Z'} fill="none" stroke={biji ?? k[1]} strokeWidth="1.4" opacity=".6" />
  else if (pola === 'butir') isi = <g fill={biji}>{n(16).map((i) => <circle key={i} cx={cx - s * 0.6 + rnd() * s * 1.2} cy={cy - s * 0.6 + rnd() * s * 1.2} r="2.4" stroke="#fff" strokeOpacity=".4" strokeWidth=".6" />)}</g>
  else if (pola === 'polong') isi = <g fill={biji}>{n(4).map((i) => <circle key={i} cx={cx - s * 0.6 + i * s * 0.4} cy={cy} r={s * 0.16} />)}</g>
  return (
    <g>
      <circle cx={cx} cy={cy} r={s} fill={k[0]} stroke={k[1]} strokeWidth="2" />
      <circle cx={cx} cy={cy} r={s * 0.86} fill={daging} />
      {isi}
    </g>
  )
}

export default function Buah({ item, hidup = true, className = '' }) {
  const id = useId().replace(/:/g, '')
  const { b, k, p, m, bl } = item.gambar
  const rnd = hash(item.nama)
  const ada = !!bl
  const cx = ada ? 44 : 50, cy = ada ? 48 : 52
  const s = ada ? 28 : 32
  const g = GEROMBOL[b]
  // butiran beri (rasberi, murbei): kumpulan bulatan kecil berbentuk kerucut
  const satuan = []
  if (b === 'butiran' || b === 'butiran-panjang') {
    const tinggi = b === 'butiran-panjang' ? 1.5 : 1
    for (let r = 0; r < 6; r++) for (let c = 0; c < 5 - Math.abs(2 - r) * 0.5; c++) satuan.push([cx - s * 0.5 + c * s * 0.26 + (r % 2) * s * 0.13, cy - s * 0.6 * tinggi + r * s * 0.24 * tinggi])
  } else if (g) {
    const pos = { 7: [[-0.55, -0.35], [0, -0.45], [0.55, -0.35], [-0.3, 0.15], [0.3, 0.15], [-0.05, 0.65], [0.62, 0.55]], 3: [[-0.45, 0.05], [0.4, -0.05], [0, 0.55]], 6: [[-0.5, -0.2], [0, -0.3], [0.5, -0.2], [-0.3, 0.3], [0.25, 0.3], [0, 0.75]], 5: [[-0.5, -0.2], [0.1, -0.35], [0.55, 0.1], [-0.25, 0.4], [0.3, 0.6]] }[g] ?? [[0, 0]]
    pos.forEach(([x, y]) => satuan.push([cx + x * s, cy + y * s]))
  }
  const kecil = { tandan: 0.38, 'bulat-kecil': 0.48, 'lonjong-kecil': 0.5, 'keriput-kecil': 0.3, butiran: 0.17, 'butiran-panjang': 0.17, 'butir-bening': 0.34 }[b]
  const bentukSatuan = b === 'lonjong-kecil' || b === 'butir-bening' ? 'lonjong' : 'bulat'
  const buah = satuan.length
    ? satuan.map(([x, y], i) => (
      <g key={i}>
        <Bentuk b={bentukSatuan} cx={x} cy={y} s={s * kecil} fill={`url(#g-${id})`} stroke={k[1]} strokeWidth="1.2" opacity={b === 'butir-bening' ? 0.8 : 1} />
        {p !== 'polos' && <g clipPath={`url(#c-${id}-${i})`}><Pola p={p} k={k} cx={x} cy={y} s={s * kecil} rnd={rnd} /></g>}
      </g>
    ))
    : (
      <>
        <Bentuk b={b} cx={cx} cy={cy} s={s} fill={`url(#g-${id})`} stroke={k[1]} strokeWidth="1.5" />
        <g clipPath={`url(#c-${id})`}><Pola p={p} k={k} cx={cx} cy={cy} s={s * 1.1} rnd={rnd} /></g>
        {p === 'rambut' && Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; const x = cx + Math.cos(a) * s * 0.96, y = cy + Math.sin(a) * s * 0.96; return <path key={i} d={`M${x} ${y}q${Math.cos(a + 1) * 6} ${Math.sin(a + 1) * 6} ${Math.cos(a) * 9} ${Math.sin(a) * 9}`} stroke={i % 3 ? '#3FA34D' : k[0]} strokeWidth="2" fill="none" strokeLinecap="round" /> })}
        {p === 'sisik-naga' && <Pola p={p} k={k} cx={cx} cy={cy} s={s} rnd={rnd} />}
      </>
    )
  const top = satuan.length ? Math.min(...satuan.map((q) => q[1])) - s * kecil : cy - s * ({ lonjong: 1, tetes: 1.05, pir: 1, lonceng: 0.9, 'bulat-besar': 1.15, 'bulat-kecil': 0.72 }[b] ?? 1)
  const goyang = hidup ? { animate: { rotate: [-4, 4, -4], y: [0, -3, 0] }, transition: { repeat: Infinity, duration: 2.6, ease: 'easeInOut' } } : {}
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`g-${id}`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".25" stopColor={k[0]} />
          <stop offset="1" stopColor={k[1]} />
        </radialGradient>
        {satuan.length ? satuan.map(([x, y], i) => <clipPath key={i} id={`c-${id}-${i}`}><Bentuk b={bentukSatuan} cx={x} cy={y} s={s * kecil} /></clipPath>) : <clipPath id={`c-${id}`}><Bentuk b={b} cx={cx} cy={cy} s={s} /></clipPath>}
      </defs>
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 90%' }} {...goyang}>
        {m === 'kelopak-kertas' ? null : <Mahkota m={m} cx={cx} top={top} s={s} />}
        {buah}
        {m === 'kelopak-kertas' && <Mahkota m={m} cx={cx} top={top - s * 0.4} s={s * 0.75} />}
        {m === 'mete' && <path d={`M${cx - 10} ${cy + s * 0.85}q-2 12 10 12q10 0 6 -8q-6 4 -8 -4Z`} fill="#9A9A7A" stroke="#6E6E52" strokeWidth="1" />}
      </motion.g>
      {ada && <Belahan bl={bl} k={k} cx={76} cy={76} s={17} />}
    </svg>
  )
}
