import { motion } from 'framer-motion'

/* Gambar kendaraan yang tidak punya emoji (45, termasuk becak, delman, angkot, bemo, odong-odong, pinisi), tampak samping,
   gaya datar dengan sudut membulat. viewBox 100 × 100, tanah di y = 80. Roda berputar dan badan sedikit bergoyang. */

const INK = '#1B2346'
const KACA = '#BFE8FF'
const spin = { animate: { rotate: 360 }, transition: { repeat: Infinity, duration: 1.2, ease: 'linear' } }
function Roda({ x, y = 80, r = 8, hidup }) {
  return (
    <g transform={`translate(${x} ${y - r})`}>
      <circle r={r} fill={INK} />
      <circle r={r * 0.5} fill="#C9D0E0" />
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} {...(hidup ? spin : {})}>
        <path d={`M${-r * 0.45} 0H${r * 0.45}M0 ${-r * 0.45}V${r * 0.45}`} stroke={INK} strokeWidth="1.4" />
      </motion.g>
    </g>
  )
}
const Kaca = ({ x, y, w, h, r = 2 }) => <rect x={x} y={y} width={w} height={h} rx={r} fill={KACA} stroke={INK} strokeWidth="1" />
const Orang = ({ x, y, c = '#FF6B57' }) => (
  <g>
    <circle cx={x} cy={y} r="4" fill="#F2C9A0" />
    <path d={`M${x - 4} ${y - 1}a4 4 0 0 1 8 0Z`} fill={INK} />
    <rect x={x - 3.5} y={y + 4} width="7" height="9" rx="2" fill={c} />
  </g>
)
const Air = () => <path d="M0 82Q12 78 25 82T50 82T75 82T100 82V100H0Z" fill="#5EB7F2" opacity=".8" />

function Gambar({ g, hidup }) {
  const R = (p) => <Roda hidup={hidup} {...p} />
  switch (g) {
    case 'becak': return (<>
      <path d="M8 50Q8 36 22 36H40V64H8Z" fill="#E53935" /><path d="M6 36Q24 22 42 36Z" fill="#1E63E9" />
      <rect x="12" y="52" width="26" height="6" rx="2" fill="#FFD12E" /><path d="M40 60H66L74 44" stroke={INK} strokeWidth="3" fill="none" />
      <Orang x={72} y={34} c="#2EAA4F" />{R({ x: 14 })}{R({ x: 34 })}{R({ x: 76, r: 9 })}</>)
    case 'delman':
    case 'kereta': {
      const kuda = (
        <g fill="#8A5A3C">
          <ellipse cx="78" cy="56" rx="14" ry="8" /><path d="M88 52L96 36L100 40L94 56Z" /><circle cx="97" cy="38" r="4" />
          {[68, 74, 82, 88].map((x) => <rect key={x} x={x} y="60" width="3" height="20" rx="1.5" />)}
          <path d="M64 54Q58 58 60 66" stroke="#5A3218" strokeWidth="3" fill="none" />
        </g>
      )
      return g === 'delman' ? (<>
        {kuda}<path d="M10 46H58V64H10Z" fill="#FFD12E" /><path d="M8 46Q34 26 60 46Z" fill="#E53935" />
        <path d="M58 58H66" stroke={INK} strokeWidth="2" /><Orang x={50} y={44} />{R({ x: 34, r: 14 })}</>) : (<>
        {kuda}<path d="M12 40Q12 30 24 30H50Q60 30 60 40V66H12Z" fill="#8C4FD8" /><Kaca x={20} y={36} w={14} h={12} /><Kaca x={38} y={36} w={14} h={12} />
        <path d="M14 30Q36 18 58 30" stroke="#D4AF37" strokeWidth="3" fill="none" /><path d="M58 60H66" stroke={INK} strokeWidth="2" />{R({ x: 22, r: 11 })}{R({ x: 50, r: 11 })}</>)
    }
    case 'angkot': return (<>
      <path d="M8 44Q8 34 18 34H70Q80 34 86 48L92 50V70H8Z" fill="#2EAA4F" /><rect x="8" y="58" width="84" height="5" fill="#FFD12E" />
      <Kaca x={14} y={39} w={16} h={12} /><Kaca x={34} y={39} w={16} h={12} /><Kaca x={54} y={39} w={14} h={12} /><path d="M72 39H78L84 50H72Z" fill={KACA} stroke={INK} />
      <rect x="10" y="30" width="20" height="4" rx="1" fill={INK} />{R({ x: 24 })}{R({ x: 76 })}</>)
    case 'bemo': return (<>
      <path d="M12 46Q12 36 22 36H58Q66 36 70 44L84 48Q90 50 90 58V70H12Z" fill="#1E63E9" />
      <Kaca x={18} y={41} w={14} h={11} /><Kaca x={36} y={41} w={14} h={11} /><path d="M58 41H64L68 50H58Z" fill={KACA} stroke={INK} />
      <circle cx="86" cy="60" r="2.5" fill="#FFD12E" />{R({ x: 26 })}{R({ x: 74 })}</>)
    case 'ojek': return (<>
      <path d="M20 64Q32 50 54 52L66 48L78 64Z" fill="#2EAA4F" /><path d="M66 48L72 36" stroke={INK} strokeWidth="3" />
      <Orang x={48} y={36} c="#2EAA4F" /><Orang x={36} y={40} c="#FF8FC0" /><circle cx="48" cy="34" r="5" fill="#2EAA4F" />
      {R({ x: 24, r: 10 })}{R({ x: 76, r: 10 })}</>)
    case 'odong': return (<>
      {[8, 38, 68].map((x, i) => (
        <g key={x}><rect x={x} y="48" width="26" height="20" rx="5" fill={['#FF6B57', '#FFD12E', '#8FE3C8'][i]} />
          <path d={`M${x - 2} 48Q${x + 13} 30 ${x + 28} 48Z`} fill={['#8C4FD8', '#1E63E9', '#FF8FC0'][i]} />
          <circle cx={x + 13} cy={56} r="5" fill="#fff" /><circle cx={x + 13} cy={56} r="2" fill={INK} /></g>
      ))}
      {R({ x: 14, r: 6 })}{R({ x: 30, r: 6 })}{R({ x: 44, r: 6 })}{R({ x: 60, r: 6 })}{R({ x: 74, r: 6 })}{R({ x: 90, r: 6 })}</>)
    case 'gerobak': return (<>
      <path d="M14 46H66L62 66H18Z" fill="#A0693C" /><path d="M14 46H66" stroke="#5A3218" strokeWidth="3" />
      <path d="M66 56L92 50" stroke="#5A3218" strokeWidth="3" strokeLinecap="round" />
      {[24, 36, 48].map((x) => <circle key={x} cx={x} cy="42" r="6" fill={['#E53935', '#FFD12E', '#2EAA4F'][(x / 12) % 3]} />)}{R({ x: 40, r: 12 })}</>)
    case 'derek': return (<>
      <path d="M8 50H56V70H8Z" fill="#FF8A1F" /><path d="M56 40Q56 36 60 36H74L84 50V70H56Z" fill="#FF8A1F" /><Kaca x={62} y={40} w={12} h={10} />
      <path d="M20 50L40 22" stroke={INK} strokeWidth="4" /><path d="M40 22V44" stroke={INK} strokeWidth="1.5" /><path d="M36 44h8l-4 6Z" fill={INK} />
      <rect x="60" y="32" width="10" height="4" fill="#FFD12E" />{R({ x: 20 })}{R({ x: 46 })}{R({ x: 72 })}</>)
    case 'sampah': return (<>
      <path d="M8 38H58V70H8Z" fill="#2EAA4F" /><path d="M58 44Q58 40 62 40H76L86 54V70H58Z" fill="#2EAA4F" /><Kaca x={64} y={44} w={12} h={10} />
      <path d="M12 44H54M12 52H54M12 60H54" stroke="#1E6B34" strokeWidth="2" /><path d="M28 30L33 24L38 30M38 30H32" stroke="#2EAA4F" strokeWidth="2" fill="none" strokeLinecap="round" />{R({ x: 20 })}{R({ x: 46 })}{R({ x: 74 })}</>)
    case 'molen': return (<>
      <path d="M60 44Q60 40 64 40H76L86 54V70H8V62H60Z" fill="#FF8A1F" /><Kaca x={64} y={44} w={12} h={10} />
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} {...(hidup ? { animate: { rotate: [0, 360] }, transition: { repeat: Infinity, duration: 3, ease: 'linear' } } : {})}>
        <ellipse cx="34" cy="46" rx="24" ry="15" fill="#C9D0E0" stroke={INK} strokeWidth="1.5" />
        <path d="M14 40Q34 52 54 40M14 50Q34 62 54 50" stroke="#FF6B57" strokeWidth="3" fill="none" />
      </motion.g>{R({ x: 20 })}{R({ x: 44 })}{R({ x: 74 })}</>)
    case 'tangki': return (<>
      <rect x="8" y="40" width="52" height="24" rx="12" fill="#C9D0E0" stroke={INK} strokeWidth="1.2" /><rect x="8" y="50" width="52" height="4" fill="#E53935" />
      <path d="M60 46Q60 42 64 42H76L86 56V70H6V64H60Z" fill="#E53935" /><Kaca x={64} y={46} w={12} h={10} />{R({ x: 20 })}{R({ x: 44 })}{R({ x: 74 })}</>)
    case 'ekskavator': return (<>
      <rect x="10" y="66" width="50" height="14" rx="7" fill={INK} />{[18, 28, 38, 48].map((x) => <circle key={x} cx={x} cy="73" r="4" fill="#9AA0AA" />)}
      <rect x="12" y="44" width="44" height="20" rx="4" fill="#FFD12E" /><rect x="38" y="30" width="18" height="16" rx="3" fill="#FFD12E" /><Kaca x={41} y={33} w={12} h={10} />
      <motion.g style={{ transformBox: 'view-box', transformOrigin: '56px 48px' }} {...(hidup ? { animate: { rotate: [0, -10, 0] }, transition: { repeat: Infinity, duration: 2 } } : {})}>
        <path d="M56 48L78 24L92 44" stroke="#FFC21A" strokeWidth="6" fill="none" strokeLinejoin="round" /><path d="M86 44H98L94 56H86Z" fill="#9AA0AA" />
      </motion.g></>)
    case 'buldoser': return (<>
      <rect x="18" y="64" width="54" height="16" rx="8" fill={INK} />{[26, 38, 50, 62].map((x) => <circle key={x} cx={x} cy="72" r="4" fill="#9AA0AA" />)}
      <rect x="20" y="42" width="48" height="22" rx="4" fill="#FFD12E" /><rect x="22" y="28" width="22" height="16" rx="3" fill="#FFD12E" /><Kaca x={25} y={31} w={16} h={10} />
      <path d="M68 54L80 50" stroke={INK} strokeWidth="3" /><path d="M80 36Q90 58 82 80H92V36Z" fill="#9AA0AA" /></>)
    case 'forklift': return (<>
      <rect x="20" y="44" width="40" height="26" rx="4" fill="#FF8A1F" /><path d="M24 44V26H50V44" stroke={INK} strokeWidth="3" fill="none" />
      <rect x="66" y="20" width="4" height="58" fill={INK} /><path d="M70 74H92" stroke={INK} strokeWidth="4" />
      <rect x="72" y="58" width="18" height="16" fill="#A0693C" /><Orang x={38} y={38} />{R({ x: 30 })}{R({ x: 56 })}</>)
    case 'boks': return (<>
      <rect x="6" y="28" width="56" height="42" rx="3" fill="#FFFFFF" stroke={INK} strokeWidth="1.5" /><path d="M24 42L34 38L44 42V54L34 58L24 54ZM24 42L34 46L44 42M34 46V58" fill="#C48B5C" stroke="#7B5232" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M62 42Q62 38 66 38H76L88 54V70H62Z" fill="#1E63E9" /><Kaca x={66} y={42} w={12} h={10} />{R({ x: 20 })}{R({ x: 44 })}{R({ x: 76 })}</>)
    case 'eskrim': return (<>
      <path d="M8 42Q8 32 18 32H66Q74 32 78 40L88 46V70H8Z" fill="#FF9EC4" /><rect x="14" y="38" width="30" height="18" rx="3" fill="#fff" />
      <path d="M22 50L29 64L36 50Z" fill="#E8B05B" /><circle cx="29" cy="47" r="6" fill="#8FE3C8" /><Kaca x={56} y={38} w={14} h={11} />
      <circle cx="36" cy="26" r="6" fill="#FFD12E" />{R({ x: 22 })}{R({ x: 74 })}</>)
    case 'tingkat': return (<>
      <rect x="10" y="16" width="80" height="56" rx="8" fill="#E53935" />{[16, 32, 48, 64].map((x) => <g key={x}><Kaca x={x} y={22} w={12} h={12} /><Kaca x={x} y={44} w={12} h={12} /></g>)}
      <Kaca x={80} y={44} w={8} h={18} />{R({ x: 24 })}{R({ x: 74 })}</>)
    case 'sekolah': return (<>
      <path d="M6 40Q6 32 14 32H78Q86 32 90 42L94 46V70H6Z" fill="#FFD12E" /><rect x="6" y="58" width="88" height="3" fill={INK} />
      {[12, 28, 44, 60].map((x) => <Kaca key={x} x={x} y={38} w={12} h={11} />)}<Kaca x={78} y={38} w={10} h={14} />{R({ x: 22 })}{R({ x: 76 })}</>)
    case 'gandeng': return (<>
      <rect x="2" y="38" width="46" height="32" rx="6" fill="#1E63E9" /><rect x="50" y="38" width="46" height="32" rx="6" fill="#1E63E9" />
      <rect x="46" y="40" width="6" height="28" fill={INK} />{[6, 18, 30, 56, 68, 80].map((x) => <Kaca key={x} x={x} y={44} w={9} h={11} />)}
      {R({ x: 14, r: 7 })}{R({ x: 38, r: 7 })}{R({ x: 64, r: 7 })}{R({ x: 86, r: 7 })}</>)
    case 'kemah': return (<>
      <path d="M8 34Q8 26 16 26H64L76 40L90 44V70H8Z" fill="#F4EEDD" stroke={INK} strokeWidth="1" /><rect x="8" y="52" width="82" height="5" fill="#2EAA4F" />
      <Kaca x={16} y={34} w={18} h={12} /><rect x="40" y="34" width="12" height="22" rx="2" fill="#A0693C" /><path d="M66 32L74 42H66Z" fill={KACA} />{R({ x: 24 })}{R({ x: 74 })}</>)
    case 'listrik': return (<>
      <path d="M12 58Q12 48 22 46L34 34Q38 30 46 30H62Q70 30 74 36L82 46Q90 48 90 58V68H12Z" fill="#8FE3C8" /><path d="M38 36H58V46H30Z" fill={KACA} />
      <path d="M62 36L72 46H62Z" fill={KACA} /><path d="M48 50L44 58H50L46 66" stroke="#FFD12E" strokeWidth="3" fill="none" strokeLinejoin="round" />{R({ x: 26 })}{R({ x: 76 })}</>)
    case 'gokart': return (<>
      <path d="M12 66H84L76 58H30Z" fill="#E53935" /><Orang x={46} y={44} c="#1E63E9" /><circle cx="46" cy="42" r="5" fill="#FFD12E" />
      <path d="M58 52L64 46" stroke={INK} strokeWidth="2.5" />{R({ x: 22, r: 7 })}{R({ x: 76, r: 7 })}</>)
    case 'roda3': return (<>
      <path d="M26 64L48 46L66 60" stroke="#E53935" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M48 46L56 32H64" stroke="#E53935" strokeWidth="4" fill="none" strokeLinecap="round" />
      <rect x="38" y="40" width="14" height="4" rx="2" fill={INK} />{R({ x: 66, r: 14 })}{R({ x: 22, r: 7 })}{R({ x: 32, r: 7 })}</>)
    case 'tandem': return (<>
      <path d="M18 66L32 46H66L80 66M32 46L44 66M66 46L58 66M44 66H58" stroke="#1E63E9" strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="28" y="40" width="10" height="3" rx="1.5" fill={INK} /><rect x="58" y="40" width="10" height="3" rx="1.5" fill={INK} /><path d="M80 66L76 38H84" stroke="#1E63E9" strokeWidth="3" fill="none" />
      {R({ x: 18, r: 13 })}{R({ x: 80, r: 13 })}</>)
    case 'stroller': return (<>
      <path d="M22 40A26 26 0 0 1 60 22V56H22Z" fill="#FF8FC0" /><path d="M22 40H72V56Q72 62 66 62H28Q22 62 22 56Z" fill="#8C4FD8" />
      <path d="M72 40L80 26H88" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />{R({ x: 30, r: 9 })}{R({ x: 64, r: 9 })}</>)
    case 'safari': return (<>
      <path d="M10 50Q10 42 18 42H30L36 32H62L70 42H84Q90 42 90 50V68H10Z" fill="#7A7F2E" /><path d="M36 32V42M62 32V42" stroke={INK} strokeWidth="2" />
      <Kaca x={40} y={34} w={18} h={8} /><path d="M18 52H82" stroke="#D9B98A" strokeWidth="4" strokeDasharray="6 4" /><circle cx="8" cy="56" r="7" fill={INK} />{R({ x: 26, r: 10 })}{R({ x: 74, r: 10 })}</>)
    case 'pos': return (<>
      <path d="M8 34Q8 28 14 28H60Q66 28 70 34L84 46V70H8Z" fill="#FF8A1F" /><rect x="16" y="40" width="22" height="14" rx="2" fill="#fff" />
      <path d="M16 40L27 48L38 40" stroke="#FF8A1F" strokeWidth="2" fill="none" /><Kaca x={58} y={34} w={12} h={12} />{R({ x: 22 })}{R({ x: 70 })}</>)
    case 'giling': return (<>
      <rect x="40" y="30" width="34" height="30" rx="4" fill="#FFD12E" /><Kaca x={46} y={34} w={14} h={10} /><path d="M40 30H76" stroke={INK} strokeWidth="3" />
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} {...(hidup ? spin : {})}><rect x="6" y="54" width="34" height="26" rx="13" fill="#9AA0AA" stroke={INK} strokeWidth="1.5" /></motion.g>
      {R({ x: 74, r: 13 })}</>)
    case 'carrier': return (<>
      <path d="M8 36H66V44H8ZM8 58H66V64H8Z" fill="#9AA0AA" /><path d="M10 36V64M64 36V64" stroke={INK} strokeWidth="2" />
      {[[12, 26, '#E53935'], [38, 26, '#1E63E9'], [12, 48, '#2EAA4F'], [38, 48, '#FFD12E']].map(([x, y, c]) => <path key={x + '' + y} d={`M${x} ${y + 10}V${y + 5}L${x + 4} ${y}H${x + 16}L${x + 20} ${y + 5}V${y + 10}Z`} fill={c} />)}
      <path d="M66 44Q66 40 70 40H80L90 54V70H66Z" fill="#8C4FD8" /><Kaca x={70} y={44} w={11} h={10} />{R({ x: 18 })}{R({ x: 52 })}{R({ x: 80 })}</>)
    case 'penyapu': return (<>
      <path d="M20 40Q20 32 28 32H58Q66 32 70 40L80 46V70H20Z" fill="#2EAA4F" /><Kaca x={52} y={37} w={14} h={12} />
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} {...(hidup ? spin : {})}>
        <circle cx="14" cy="72" r="8" fill="#FFD12E" />{[0, 45, 90, 135].map((a) => <path key={a} d="M6 72H22" stroke="#C9A040" strokeWidth="1.5" transform={`rotate(${a} 14 72)`} />)}
      </motion.g>{R({ x: 34 })}{R({ x: 70 })}</>)
    case 'selam': return (<>
      <Air /><g transform="translate(0 6)">
        <ellipse cx="48" cy="60" rx="38" ry="14" fill="#FFD12E" stroke={INK} strokeWidth="1.2" /><rect x="40" y="38" width="16" height="12" rx="3" fill="#FFD12E" stroke={INK} strokeWidth="1.2" />
        <path d="M48 38V28H56" stroke={INK} strokeWidth="2.5" fill="none" />{[30, 46, 62].map((x) => <circle key={x} cx={x} cy="60" r="5" fill={KACA} stroke={INK} />)}
        <path d="M86 60L96 52V68Z" fill="#FF6B57" />
        {hidup && [0, 1, 2].map((i) => <motion.circle key={i} cx={20} cy={56} r={2 + i} fill="none" stroke="#fff" initial={{ opacity: 0 }} animate={{ y: [0, -24], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1.6, delay: i * 0.5 }} />)}
      </g></>)
    case 'pinisi': return (<>
      <Air /><path d="M6 66H94L84 80H16Z" fill="#8A5A3C" /><path d="M6 66H94" stroke="#5A3218" strokeWidth="2" />
      <path d="M34 66V12M62 66V16" stroke="#5A3218" strokeWidth="2.5" />
      <path d="M34 14L12 58H34ZM34 16Q52 36 36 60M62 18L42 58H62ZM62 20Q80 38 64 60" fill="#FFF3D6" stroke="#C9BB95" strokeWidth="1" /></>)
    case 'jukung': return (<>
      <Air /><path d="M4 64Q50 82 96 64L90 74Q50 86 10 74Z" fill="#E53935" /><path d="M4 64Q50 76 96 64" stroke="#FFD12E" strokeWidth="2" fill="none" />
      <path d="M18 66Q16 58 10 54M82 66Q84 58 90 54" stroke="#5A3218" strokeWidth="2" fill="none" /><path d="M50 66V30L72 58Z" fill="#FFF3D6" stroke="#5A3218" strokeWidth="1.5" /><Orang x={34} y={56} /></>)
    case 'tanker': return (<>
      <Air /><path d="M2 60H98L92 80H8Z" fill="#E53935" /><rect x="2" y="54" width="70" height="6" fill="#1B2346" />
      {[10, 26, 42, 58].map((x) => <rect key={x} x={x} y="46" width="12" height="8" rx="4" fill="#C9D0E0" />)}
      <rect x="76" y="36" width="16" height="24" rx="2" fill="#FFFFFF" stroke={INK} /><Kaca x={79} y={40} w={10} h={5} /><rect x="82" y="28" width="4" height="8" fill={INK} /></>)
    case 'tunda': return (<>
      <Air /><path d="M10 62H90L82 80H18Z" fill="#E53935" /><rect x="30" y="40" width="34" height="22" rx="3" fill="#FFFFFF" stroke={INK} />
      <Kaca x={36} y={44} w={8} h={7} /><Kaca x={50} y={44} w={8} h={7} /><rect x="40" y="28" width="10" height="12" fill="#FFD12E" stroke={INK} />
      {[16, 84].map((x) => <circle key={x} cx={x} cy="66" r="4" fill="none" stroke={INK} strokeWidth="2.5" />)}</>)
    case 'jetski': return (<>
      <Air /><path d="M10 70Q14 60 30 58L70 56Q86 56 92 66L88 72H14Z" fill="#FFD12E" stroke={INK} strokeWidth="1" />
      <path d="M60 56L66 42" stroke={INK} strokeWidth="3" /><Orang x={52} y={38} c="#E53935" /><path d="M2 76Q8 70 14 74" stroke="#fff" strokeWidth="2" fill="none" /></>)
    case 'rakit': return (<>
      <Air />{[14, 26, 38, 50, 62, 74].map((x) => <rect key={x} x={x} y="62" width="11" height="14" rx="5" fill="#C48B5C" stroke="#7B5232" />)}
      <path d="M26 64L22 40M74 64L78 40" stroke="#7B5232" strokeWidth="2" /><path d="M40 62V26L66 56Z" fill="#FFF3D6" stroke="#7B5232" /></>)
    case 'karet': return (<>
      <Air /><rect x="8" y="58" width="84" height="18" rx="9" fill="#FF8A1F" stroke={INK} strokeWidth="1.2" /><rect x="16" y="62" width="68" height="8" rx="4" fill="#E66A1F" />
      <Orang x={34} y={46} c="#FFD12E" /><Orang x={62} y={46} c="#1E63E9" /><path d="M44 50L54 72" stroke="#5A3218" strokeWidth="2" /></>)
    case 'jet': return (
      <motion.g {...(hidup ? { animate: { x: [-3, 3, -3], y: [2, -2, 2] }, transition: { repeat: Infinity, duration: 2 } } : {})}>
        <path d="M6 52L18 46H80Q94 50 96 52Q94 54 80 58H18Z" fill="#C9D0E0" stroke={INK} strokeWidth="1.2" />
        <path d="M44 52L28 82H38L62 54ZM44 50L28 22H38L62 50Z" fill="#9AA0AA" stroke={INK} /><path d="M10 50L4 34H12L22 48Z" fill="#E53935" />
        <path d="M76 48Q86 48 90 52H76Z" fill={KACA} stroke={INK} /><path d="M6 52H-6" stroke="#FFB347" strokeWidth="4" />
      </motion.g>)
    case 'balon': return (
      <motion.g {...(hidup ? { animate: { y: [0, -6, 0] }, transition: { repeat: Infinity, duration: 3 } } : {})}>
        <path d="M50 6C74 6 86 24 82 42C78 56 62 62 58 70H42C38 62 22 56 18 42C14 24 26 6 50 6Z" fill="#E53935" />
        <path d="M50 6C58 6 64 24 62 42C60 56 56 64 54 70H46C44 64 40 56 38 42C36 24 42 6 50 6Z" fill="#FFD12E" />
        <path d="M42 70L44 80M58 70L56 80" stroke="#5A3218" strokeWidth="1.5" /><rect x="40" y="80" width="20" height="12" rx="2" fill="#A0693C" />
      </motion.g>)
    case 'zeppelin': return (
      <motion.g {...(hidup ? { animate: { x: [-4, 4, -4] }, transition: { repeat: Infinity, duration: 4 } } : {})}>
        <ellipse cx="50" cy="42" rx="42" ry="18" fill="#C9D0E0" stroke={INK} strokeWidth="1.2" /><path d="M10 42H90" stroke="#9AA0AA" strokeWidth="1.5" />
        <path d="M10 42L2 30V54Z" fill="#E53935" /><rect x="38" y="60" width="24" height="10" rx="4" fill="#FFD12E" stroke={INK} /><Kaca x={42} y={62} w={6} h={5} r={1} /><Kaca x={52} y={62} w={6} h={5} r={1} />
      </motion.g>)
    case 'glider': return (
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} {...(hidup ? { animate: { rotate: [-4, 4, -4], y: [0, -4, 0] }, transition: { repeat: Infinity, duration: 3 } } : {})}>
        <path d="M2 48H98L96 52H4Z" fill="#FFFFFF" stroke={INK} strokeWidth="1" /><path d="M30 52Q30 46 40 46H70L88 52L70 58H40Q30 58 30 52Z" fill="#FFFFFF" stroke={INK} strokeWidth="1.2" />
        <path d="M84 50L92 36H96L94 52Z" fill="#1E63E9" /><path d="M40 47Q46 42 54 47Z" fill={KACA} stroke={INK} />
      </motion.g>)
    case 'drone': return (
      <motion.g {...(hidup ? { animate: { y: [0, -5, 0] }, transition: { repeat: Infinity, duration: 1.6 } } : {})}>
        <rect x="36" y="44" width="28" height="12" rx="5" fill="#1B2346" /><circle cx="50" cy="60" r="5" fill="#555B66" /><circle cx="50" cy="60" r="2.5" fill={KACA} />
        <path d="M36 48L18 40M64 48L82 40" stroke="#1B2346" strokeWidth="3" />
        {[18, 82].map((x) => <motion.ellipse key={x} cx={x} cy="38" rx="14" ry="2.5" fill="#9AA0AA" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} {...(hidup ? { animate: { scaleX: [1, 0.2, 1] }, transition: { repeat: Infinity, duration: 0.15 } } : {})} />)}
      </motion.g>)
    case 'kargo': return (
      <motion.g {...(hidup ? { animate: { y: [2, -2, 2] }, transition: { repeat: Infinity, duration: 2.4 } } : {})}>
        <path d="M4 50Q4 40 18 40H80Q96 40 96 50Q96 60 80 60H18Q4 60 4 50Z" fill="#9AA0AA" stroke={INK} strokeWidth="1.2" />
        <path d="M46 50L30 84H42L66 52ZM46 46L36 20H46L60 46Z" fill="#555B66" /><path d="M8 44L2 24H12L20 42Z" fill="#FF8A1F" />
        {[50, 62, 74].map((x) => <circle key={x} cx={x} cy="48" r="2.5" fill={KACA} />)}<rect x="42" y="64" width="10" height="5" rx="2" fill={INK} /><rect x="58" y="64" width="10" height="5" rx="2" fill={INK} />
      </motion.g>)
    default: return null
  }
}

export default function Kendaraan({ item, hidup = true, className = '' }) {
  const goyang = hidup ? { animate: { y: [0, -1.5, 0] }, transition: { repeat: Infinity, duration: 0.5, ease: 'easeInOut' } } : {}
  return (
    <svg viewBox="0 0 100 100" className={className} overflow="visible" aria-hidden="true">
      <ellipse cx="50" cy="82" rx="42" ry="3" fill="rgba(3,5,18,.18)" />
      <motion.g {...goyang}><Gambar g={item.kendaraan} hidup={hidup} /></motion.g>
    </svg>
  )
}
