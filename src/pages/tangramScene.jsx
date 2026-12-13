import { motion } from 'framer-motion'

/* Latar habitat Tangram: muncul setelah semua potongan pas, menutupi seluruh papan (satuan SVG 0–100 × 0–142).
   gy = garis tanah (tepi bawah gambar tangram), s = ukuran satu petak. Tanah yang "berjalan" (unta, pesawat) digambar
   dua kali selebar 100 lalu digeser -100 terus-menerus, jadi hewannya tampak melangkah maju walau tetap di tengah. */
const W = 100, H = 142
const lin = (d, extra = {}) => ({ repeat: Infinity, ease: 'linear', duration: d, ...extra })
const ayun = (d, extra = {}) => ({ repeat: Infinity, ease: 'easeInOut', duration: d, ...extra })
const FB = { transformBox: 'fill-box', transformOrigin: '50% 100%' }

function Langit({ id, atas, bawah }) {
  return (
    <>
      <linearGradient id={`lg-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={atas} /><stop offset="1" stopColor={bawah} /></linearGradient>
      <rect width={W} height={H} fill={`url(#lg-${id})`} />
    </>
  )
}
const Awan = ({ x, y, k = 1, o = 0.9 }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} fill="#fff" opacity={o}>
    <ellipse cx="0" cy="0" rx="7" ry="3" /><ellipse cx="3.5" cy="-2" rx="4.5" ry="3.4" /><ellipse cx="-3" cy="-1.2" rx="3.5" ry="2.6" />
  </g>
)
// geser terus ke kiri (dua salinan, jadi sambungannya tidak terlihat)
const Jalan = ({ d, children }) => (
  <motion.g animate={{ x: [0, -W] }} transition={lin(d)}>
    {children(0)}{children(W)}
  </motion.g>
)
const Matahari = ({ x, y, r = 8, c = '#FFC94D' }) => (
  <g>
    <motion.circle cx={x} cy={y} r={r * 1.7} fill={c} opacity=".25" animate={{ r: [r * 1.5, r * 1.9, r * 1.5] }} transition={ayun(3)} />
    <circle cx={x} cy={y} r={r} fill={c} />
  </g>
)
const Rumput = ({ x, y, c = '#3F9E4D', d = 0 }) => (
  <motion.path d={`M${x} ${y}q.3-2.4-.9-3.6M${x} ${y}q0-2.8 .5-4M${x} ${y}q.5-2 1.6-3`} fill="none" stroke={c} strokeWidth=".7" strokeLinecap="round"
    style={FB} animate={{ rotate: [-6, 6, -6] }} transition={ayun(2.2, { delay: d })} />
)
const Bunga = ({ x, y, c, d = 0 }) => (
  <motion.g style={FB} animate={{ rotate: [-8, 8, -8] }} transition={ayun(2.6, { delay: d })}>
    <path d={`M${x} ${y}v-4`} stroke="#3F9E4D" strokeWidth=".6" />
    {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * 1.1} cy={y - 4.4 + Math.sin((a * Math.PI) / 180) * 1.1} r=".85" fill={c} />)}
    <circle cx={x} cy={y - 4.4} r=".7" fill="#FFD84D" />
  </motion.g>
)
const Kupu = ({ x, y, c, d = 0 }) => (
  <motion.g animate={{ x: [0, 8, 14, 6, 0], y: [0, -6, 0, 4, 0] }} transition={ayun(7, { delay: d })}>
    <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }} animate={{ scaleX: [1, 0.25, 1] }} transition={ayun(0.3)}>
      <ellipse cx={x - 1} cy={y} rx="1.1" ry="1.5" fill={c} /><ellipse cx={x + 1} cy={y} rx="1.1" ry="1.5" fill={c} />
      <rect x={x - 0.2} y={y - 1.3} width=".4" height="2.6" rx=".2" fill="#3A3350" />
    </motion.g>
  </motion.g>
)
const Burung = ({ y, d, k = 1 }) => (
  <motion.g initial={{ x: 112 }} animate={{ x: [112, -12] }} transition={lin(9, { delay: d })}>
    <motion.path d={`M0 ${y}q${1.4 * k} ${-1.2 * k} ${2.6 * k} 0q${1.2 * k} ${-1.2 * k} ${2.6 * k} 0`} fill="none" stroke="#3A3350" strokeWidth=".45" strokeLinecap="round"
      style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }} animate={{ scaleY: [1, -0.4, 1] }} transition={ayun(0.5)} />
  </motion.g>
)
const Kaktus = ({ x, y, k = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} fill="#4E9F5D" stroke="#2F7041" strokeWidth=".35">
    <rect x="-1.4" y="-11" width="2.8" height="11" rx="1.4" />
    <path d="M-1.4 -5h-2a1.2 1.2 0 0 1-1.2-1.2v-3a1 1 0 0 1 2 0v2.2h1.2z" />
    <path d="M1.4 -6.5h2a1.2 1.2 0 0 0 1.2-1.2v-2.5a1 1 0 0 0-2 0v1.7h-1.2z" />
  </g>
)
const Gelembung = ({ x, d, r = 0.8 }) => (
  <motion.circle cx={x} r={r} fill="none" stroke="#fff" strokeWidth=".35" opacity=".8" initial={{ cy: H + 4 }}
    animate={{ cy: [H + 4, -6], cx: [x, x + 2, x - 1, x + 1] }} transition={lin(6, { delay: d })} />
)
const Rumpai = ({ x, y, h, c, d = 0 }) => (
  <motion.path d={`M${x} ${y}c-2 ${-h / 3} 2 ${-h / 2} 0 ${-h}c2 ${h / 3}-1 ${h / 2} 1.4 ${h}z`} fill={c}
    style={FB} animate={{ rotate: [-7, 7, -7], skewX: [-4, 4, -4] }} transition={ayun(3, { delay: d })} />
)
const Bintang = ({ x, y, r = 0.5, d = 0 }) => (
  <motion.circle cx={x} cy={y} r={r} fill="#FFF6C9" animate={{ opacity: [0.25, 1, 0.25] }} transition={ayun(1.8, { delay: d })} />
)
const Pohon = ({ x, y, k = 1, d = 0 }) => (
  <motion.g style={FB} animate={{ rotate: [-1.5, 1.5, -1.5] }} transition={ayun(3.4, { delay: d })}>
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <rect x="-1" y="-8" width="2" height="8" rx=".6" fill="#8A5A3B" />
      <circle cx="0" cy="-11" r="5" fill="#4FAE5F" /><circle cx="-3" cy="-8.5" r="3.4" fill="#45A055" /><circle cx="3" cy="-8.8" r="3.6" fill="#5BBF6A" />
    </g>
  </motion.g>
)
// riak air: gelombang yang digeser terus
const Ombak = ({ y, c, d = 4, a = 1.2, op = 1 }) => {
  const seg = (o) => `M${o - 10} ${y}` + Array.from({ length: 12 }, () => `q2.5 ${-a} 5 0t5 0`).join('') + `V${H}H${o - 10}Z`
  return <Jalan d={d}>{(o) => <path key={o} d={seg(o)} fill={c} opacity={op} />}</Jalan>
}

const SCENE = {
  // gurun pasir: matahari, piramida jauh, bukit pasir dan kaktus yang bergeser = unta berjalan
  unta: ({ gy }) => (
    <>
      <Langit id="unta" atas="#FFB86B" bawah="#FFE9C2" />
      <Matahari x={80} y={20} r={9} c="#FFF1B8" />
      <polygon points={`10,${gy - 10} 22,${gy - 26} 34,${gy - 10}`} fill="#E9B46A" /><polygon points={`22,${gy - 26} 34,${gy - 10} 28,${gy - 10}`} fill="#D59C52" />
      <Jalan d={16}>{(o) => <path key={o} d={`M${o} ${gy - 4}q25-12 50-2t50 0V${gy + 4}H${o}z`} fill="#F3C98B" />}</Jalan>
      <Jalan d={5}>{(o) => (
        <g key={o}>
          <path d={`M${o} ${gy + 1}q25-4 50 0t50 0V${H}H${o}z`} fill="#E8B060" />
          <Kaktus x={o + 18} y={gy + 2} k={0.9} /><Kaktus x={o + 78} y={gy + 3} k={0.6} />
          {[8, 40, 62, 90].map((x) => <ellipse key={x} cx={o + x} cy={gy + 10 + (x % 7)} rx="1.6" ry=".7" fill="#C98E45" />)}
          <path d={`M${o + 30} ${gy + 18}q4-2 8 0M${o + 70} ${gy + 24}q4-2 8 0`} fill="none" stroke="#D49A4E" strokeWidth=".6" strokeLinecap="round" />
        </g>
      )}</Jalan>
    </>
  ),
  // padang rumput: bukit, awan, bunga, kupu-kupu
  kelinci: ({ gy }) => (
    <>
      <Langit id="kelinci" atas="#8FD3FF" bawah="#E4F6FF" />
      <motion.g animate={{ x: [0, 10, 0] }} transition={ayun(14)}><Awan x={20} y={14} /><Awan x={74} y={24} k={0.7} /></motion.g>
      <ellipse cx="18" cy={gy + 4} rx="40" ry="18" fill="#9BD98B" /><ellipse cx="86" cy={gy + 6} rx="38" ry="16" fill="#86CC76" />
      <rect y={gy} width={W} height={H - gy} fill="#6CBF5A" />
      {[6, 14, 88, 95, 30, 70].map((x, i) => <Rumput key={x} x={x} y={gy + 2 + (i % 3) * 7} d={i * 0.3} />)}
      <Bunga x={10} y={gy + 12} c="#FF8FB1" /><Bunga x={90} y={gy + 9} c="#FFD84D" d={0.5} /><Bunga x={70} y={gy + 20} c="#B78CFF" d={0.9} />
      <path d={`M40 ${gy + 18}h6l-3 7z`} fill="#FF9A3C" /><path d={`M43 ${gy + 18}l-1.5-3m1.5 3l1.5-3`} stroke="#3F9E4D" strokeWidth=".7" />
      <Kupu x={78} y={gy - 30} c="#FF9AC4" /><Kupu x={14} y={gy - 22} c="#FFD84D" d={2} />
    </>
  ),
  // taman rumah: pagar kayu, rumput, kupu-kupu
  kucing: ({ gy }) => (
    <>
      <Langit id="kucing" atas="#A9DDFF" bawah="#F0FAFF" />
      <Matahari x={84} y={16} r={6} />
      <Awan x={22} y={18} k={0.8} />
      <Pohon x={12} y={gy - 4} k={1.6} />
      {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${2 + i * 9.6} ${gy - 1}v-13l2.2-2.4 2.2 2.4v13z`} fill="#E2B27A" stroke="#B8844E" strokeWidth=".35" />)}
      <rect x="0" y={gy - 11} width={W} height="1.6" fill="#C9935C" /><rect x="0" y={gy - 5} width={W} height="1.6" fill="#C9935C" />
      <rect y={gy} width={W} height={H - gy} fill="#74C463" />
      {[8, 24, 50, 76, 92].map((x, i) => <Rumput key={x} x={x} y={gy + 4 + (i % 2) * 9} d={i * 0.4} />)}
      <Bunga x={18} y={gy + 16} c="#FF8FB1" d={0.3} /><Bunga x={84} y={gy + 14} c="#FFD84D" />
      <Kupu x={70} y={gy - 34} c="#B78CFF" />
      <motion.circle cx="60" cy={gy + 22} r="2.6" fill="#FF7A6B" animate={{ x: [0, 6, 0] }} transition={ayun(2.4)} />
      <path d={`M57.6 ${gy + 21}q2.4 1.6 4.8 0`} fill="none" stroke="#fff" strokeWidth=".4" />
    </>
  ),
  // tepi kolam: air beriak, alang-alang
  bebek: ({ gy }) => (
    <>
      <Langit id="bebek" atas="#9AD8FF" bawah="#EAF8FF" />
      <motion.g animate={{ x: [0, -8, 0] }} transition={ayun(12)}><Awan x={78} y={14} k={0.9} /></motion.g>
      <Pohon x={88} y={gy - 8} k={1.3} d={0.6} />
      <rect y={gy - 10} width={W} height="12" fill="#7CCB6B" />
      <rect y={gy + 2} width={W} height={H - gy} fill="#5DB8E8" />
      <Ombak y={gy + 4} c="#7FCBF0" d={6} a={0.8} />
      <Ombak y={gy + 14} c="#4AA6DA" d={4} a={1} />
      {[[8, 0], [14, 0.4], [92, 0.8]].map(([x, d]) => (
        <motion.g key={x} style={FB} animate={{ rotate: [-5, 5, -5] }} transition={ayun(2.4, { delay: d })}>
          <path d={`M${x} ${gy + 2}v-14M${x + 1.5} ${gy + 2}v-11`} stroke="#4C8F3E" strokeWidth=".8" strokeLinecap="round" />
          <rect x={x - 0.6} y={gy - 15} width="1.2" height="4" rx=".6" fill="#8A5A3B" />
        </motion.g>
      ))}
      <g transform={`translate(70 ${gy + 22})`}>
        <motion.g animate={{ y: [0, -1, 0] }} transition={ayun(1.6)}>
          <ellipse cx="0" cy="0" rx="5" ry="1.6" fill="#4FAE5F" /><path d="M-1.6 -.4l1.6-2.2 1.6 2.2z" fill="#FF8FB1" />
        </motion.g>
      </g>
    </>
  ),
  // bawah laut: sinar matahari, rumput laut bergoyang, gelembung naik
  ikan: ({ gy }) => (
    <>
      <Langit id="ikan" atas="#5FD0F2" bawah="#1F6FB2" />
      {[18, 46, 74].map((x, i) => (
        <motion.polygon key={x} points={`${x},0 ${x + 10},0 ${x + 24},${H} ${x + 6},${H}`} fill="#fff" animate={{ opacity: [0.05, 0.16, 0.05] }} transition={ayun(4, { delay: i })} />
      ))}
      <path d={`M0 ${H - 10}q25-5 50 0t50 0V${H}H0z`} fill="#F2D59B" />
      <Rumpai x={10} y={H - 8} h={30} c="#3FA66B" /><Rumpai x={16} y={H - 8} h={20} c="#2E8B57" d={0.6} />
      <Rumpai x={84} y={H - 8} h={34} c="#3FA66B" d={0.3} /><Rumpai x={91} y={H - 8} h={22} c="#2E8B57" d={1} />
      <g transform={`translate(50 ${H - 9})`}><circle r="2.4" fill="#FF8A80" /><circle cx="2.8" cy=".4" r="1.8" fill="#FFB74D" /></g>
      <path d={`M30 ${H - 9}l2-3 2 3 3-1-2 2.4z`} fill="#FFB0C8" />
      {[12, 30, 58, 80, 92].map((x, i) => <Gelembung key={x} x={x} d={i * 1.2} r={0.5 + (i % 3) * 0.3} />)}
    </>
  ),
  // rumah di desa: matahari, pohon, pagar, jalan setapak, bunga
  rumah: ({ gy }) => (
    <>
      <Langit id="rumah" atas="#8DD2FF" bawah="#E9F7FF" />
      <Matahari x={16} y={16} r={7} />
      <motion.g animate={{ x: [0, 12, 0] }} transition={ayun(16)}><Awan x={66} y={14} k={0.9} /></motion.g>
      <ellipse cx="30" cy={gy + 2} rx="44" ry="14" fill="#A5DC93" />
      <Pohon x={88} y={gy - 1} k={1.5} />
      <Pohon x={8} y={gy} k={1.2} d={1} />
      <rect y={gy} width={W} height={H - gy} fill="#76C565" />
      <path d={`M42 ${gy}h10l12 ${H - gy}H34z`} fill="#E8C58F" />
      {Array.from({ length: 4 }, (_, i) => <rect key={i} x={70 + i * 7} y={gy + 1} width="1.6" height="8" fill="#fff" stroke="#C9C2D6" strokeWidth=".3" />)}
      <rect x="68" y={gy + 3} width="30" height="1.3" fill="#fff" />
      <Bunga x={20} y={gy + 14} c="#FF8FB1" /><Bunga x={26} y={gy + 18} c="#FFD84D" d={0.4} /><Bunga x={78} y={gy + 22} c="#B78CFF" d={0.8} />
      <Kupu x={30} y={gy - 30} c="#FF9AC4" d={1} />
    </>
  ),
  // laut lepas: matahari, camar, ombak bergeser = perahu berlayar
  perahu: ({ gy, s }) => (
    <>
      <Langit id="perahu" atas="#7FCBFF" bawah="#DFF4FF" />
      <Matahari x={80} y={18} r={7} />
      <Burung y={22} d={0} /><Burung y={30} d={3} k={0.8} />
      <path d={`M0 ${gy - s * 1.2}q15-6 30 0q12-4 24 0V${gy}H0z`} fill="#8FB7D6" />
      <rect y={gy - s * 1.3} width={W} height={H} fill="#3D9BE0" />
      <Ombak y={gy - s * 1.3} c="#5FB3EC" d={7} a={1} />
      <Ombak y={gy + 8} c="#2F86CC" d={4} a={1.4} />
      <Ombak y={gy + 26} c="#2775B8" d={3} a={1.6} />
    </>
  ),
  // langit: awan bergeser cepat dan bukit jauh di bawah = pesawat terbang
  pesawat: ({ gy }) => (
    <>
      <Langit id="pesawat" atas="#5BB8F5" bawah="#D6F0FF" />
      <Jalan d={4}>{(o) => <g key={o}><Awan x={o + 20} y={14} k={1.1} /><Awan x={o + 70} y={gy + 8} k={0.8} o={0.8} /></g>}</Jalan>
      <Jalan d={9}>{(o) => (
        <g key={o}>
          <path d={`M${o} ${H - 24}q12-10 25-2t25 0t25-3t25 3V${H}H${o}z`} fill="#8FCF7E" />
          <path d={`M${o} ${H - 14}q20-6 50 0t50 0V${H}H${o}z`} fill="#6CBF5A" />
          <Pohon x={o + 30} y={H - 14} k={0.6} /><Pohon x={o + 80} y={H - 13} k={0.5} />
        </g>
      )}</Jalan>
    </>
  ),
  // luar angkasa: bintang mengalir ke bawah = roket meluncur naik
  roket: () => (
    <>
      <Langit id="roket" atas="#141A45" bawah="#3B2C74" />
      <g transform="translate(82 24)"><circle r="7" fill="#FFB86B" /><ellipse rx="11" ry="2.4" fill="none" stroke="#FFE1A8" strokeWidth=".9" transform="rotate(-18)" /></g>
      <circle cx="14" cy="40" r="3.4" fill="#C9C2D6" /><circle cx="13" cy="39" r=".9" fill="#A79FBE" />
      <motion.g animate={{ y: [0, H] }} transition={lin(2.6)}>
        {[0, -H].map((o) => (
          <g key={o}>{[[8, 10], [30, 26], [52, 6], [70, 50], [92, 70], [20, 84], [44, 110], [86, 120], [10, 132], [62, 92]].map(([x, y], i) => (
            <rect key={i} x={x} y={o + y} width=".5" height={i % 2 ? 3 : 2} rx=".25" fill="#FFF6C9" opacity=".8" />
          ))}</g>
        ))}
      </motion.g>
      {[[40, 18], [60, 34], [24, 64], [76, 84]].map(([x, y], i) => <Bintang key={i} x={x} y={y} r={0.6} d={i * 0.4} />)}
      <path d={`M-10 ${H}q60-20 120 0z`} fill="#3E8DE0" /><path d={`M10 ${H - 3}q10-4 18 1M60 ${H - 5}q12-3 20 2`} fill="none" stroke="#5FBF6A" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  // istana di malam hari: bulan, bintang berkelip, bukit
  istana: ({ gy }) => (
    <>
      <Langit id="istana" atas="#1E2258" bawah="#6B58A8" />
      <circle cx="82" cy="18" r="7" fill="#FFF3C4" /><circle cx="85" cy="16" r="6" fill="#272B66" opacity=".0" />
      {[[10, 10], [24, 22], [44, 8], [60, 26], [94, 34], [6, 40], [70, 6], [34, 36]].map(([x, y], i) => <Bintang key={i} x={x} y={y} d={i * 0.3} />)}
      <ellipse cx="20" cy={gy + 6} rx="42" ry="14" fill="#3D3A7A" /><ellipse cx="88" cy={gy + 8} rx="36" ry="12" fill="#353270" />
      <rect y={gy} width={W} height={H - gy} fill="#4E7F55" />
      <path d={`M44 ${gy}h12l10 ${H - gy}H34z`} fill="#C9B48A" />
      {[16, 84].map((x) => (
        <g key={x}>
          <rect x={x - 0.6} y={gy - 8} width="1.2" height="8" fill="#5A4A3A" />
          <motion.circle cx={x} cy={gy - 9} r="1.6" fill="#FFD36B" animate={{ opacity: [0.7, 1, 0.7], r: [1.5, 1.9, 1.5] }} transition={ayun(1.2)} />
        </g>
      ))}
    </>
  ),
}

export default function Latar({ id, gy, s }) {
  const S = SCENE[id]
  if (!S) return null
  return (
    <motion.g pointerEvents="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.35 }}>
      <clipPath id={`latar-${id}`}><rect width={W} height={H} rx="6" /></clipPath>
      <g clipPath={`url(#latar-${id})`}><S gy={gy} s={s} /></g>
    </motion.g>
  )
}
