import { motion } from 'framer-motion'
import { useId } from 'react'

/* Gambar untuk kategori warna: bentuknya bergantian (cipratan cat, balon, hati, bintang, krayon) supaya tiap warna
   terasa beda, dengan kilau putih supaya terlihat timbul. "pelangi" digambar sebagai busur warna-warni. */
const BENTUK = ['ciprat', 'balon', 'hati', 'bintang', 'krayon']
const PELANGI = ['#E53935', '#FF8A1F', '#FFD12E', '#2EAA4F', '#1E63E9', '#8C4FD8']
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

export default function Warna({ item, hidup = true, className = '' }) {
  const id = useId().replace(/:/g, '')
  const bentuk = BENTUK[hash(item.nama) % BENTUK.length]
  const c = item.warna
  const garis = c === '#FFFFFF' || c === '#FBFCFF' || c === '#FFF3D6' ? '#C9CED6' : 'rgba(0,0,0,.18)'
  const goyang = hidup ? { animate: { rotate: [-3, 3, -3], scale: [1, 1.03, 1] }, transition: { repeat: Infinity, duration: 2.4, ease: 'easeInOut' } } : {}
  if (c === 'pelangi') {
    return (
      <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
        <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }} {...goyang}>
          {PELANGI.map((w, i) => <path key={w} d={`M${12 + i * 5} 74A${38 - i * 5} ${38 - i * 5} 0 0 1 ${88 - i * 5} 74`} fill="none" stroke={w} strokeWidth="5.4" />)}
          <ellipse cx="16" cy="76" rx="12" ry="7" fill="#fff" /><ellipse cx="84" cy="76" rx="12" ry="7" fill="#fff" />
        </motion.g>
      </svg>
    )
  }
  let body
  if (bentuk === 'ciprat') {
    body = (
      <>
        <path d="M50 14C60 14 62 26 70 24C80 22 84 32 80 40C76 48 88 52 86 62C84 72 72 70 68 78C64 86 54 88 48 82C42 76 34 86 26 80C18 74 24 64 18 58C12 52 14 40 22 38C30 36 26 24 34 20C40 16 44 14 50 14Z" fill={c} stroke={garis} strokeWidth="1.5" />
        {[[86, 22, 5], [14, 28, 4], [90, 82, 4], [12, 84, 3]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={c} stroke={garis} strokeWidth="1" />)}
      </>
    )
  } else if (bentuk === 'balon') {
    body = (
      <>
        <path d="M50 70Q48 82 54 96" fill="none" stroke="#9AA0AA" strokeWidth="1.6" />
        <ellipse cx="50" cy="40" rx="28" ry="32" fill={c} stroke={garis} strokeWidth="1.5" />
        <path d="M46 71L54 71L50 66Z" fill={c} stroke={garis} strokeWidth="1" />
      </>
    )
  } else if (bentuk === 'hati') {
    body = <path d="M50 86C16 62 10 40 18 28C26 16 44 18 50 34C56 18 74 16 82 28C90 40 84 62 50 86Z" fill={c} stroke={garis} strokeWidth="1.5" />
  } else if (bentuk === 'bintang') {
    const p = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 18 : 40, a = -Math.PI / 2 + (i * Math.PI) / 5; return `${(50 + r * Math.cos(a)).toFixed(1)},${(54 + r * Math.sin(a)).toFixed(1)}` }).join(' ')
    body = <polygon points={p} fill={c} stroke={garis} strokeWidth="1.5" strokeLinejoin="round" />
  } else {
    body = (
      <g transform="rotate(-35 50 50)">
        <rect x="38" y="20" width="24" height="64" rx="5" fill={c} stroke={garis} strokeWidth="1.5" />
        <path d="M38 20L50 2L62 20Z" fill={c} stroke={garis} strokeWidth="1.5" strokeLinejoin="round" />
        <rect x="38" y="40" width="24" height="22" fill="#fff" opacity=".85" />
        <path d="M43 51H57" stroke={c} strokeWidth="4" strokeLinecap="round" />
      </g>
    )
  }
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`k-${id}`} cx="35%" cy="28%" r="60%">
          <stop offset="0" stopColor="#fff" stopOpacity=".6" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} {...goyang}>
        {body}
        <ellipse cx="38" cy="34" rx="16" ry="12" fill={`url(#k-${id})`} />
      </motion.g>
    </svg>
  )
}
