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

/* ---------- latar umum per jenis `latar` (gambar di tangramHewan.js dan tangramBenda.js) ----------
   g = gerak gambarnya: untuk jalan, lari, merayap, melaju tanah dan hiasannya bergeser (Jalan) supaya gambarnya tampak maju;
   untuk terbang awannya yang bergeser, untuk meluncur bintangnya mengalir ke bawah. */
const LAJU = { jalan: 7, lari: 3, merayap: 16, melaju: 2.4, melata: 12, renang: 10, berlayar: 8 }
// Jalan yang hanya bergeser kalau gambarnya bergerak maju; diam = satu salinan saja
const Geser = ({ g, k = 1, children }) => (LAJU[g] ? <Jalan d={LAJU[g] * k}>{children}</Jalan> : children(0))
const Semak = ({ x, y, k = 1, c = '#4FAE5F' }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} fill={c}><circle cx="-2.5" cy="-1.6" r="2.4" /><circle cx="0" cy="-2.6" r="3" /><circle cx="2.6" cy="-1.5" r="2.3" /></g>
)
const Salju = ({ x, d }) => (
  <motion.circle cx={x} r=".6" fill="#fff" initial={{ cy: -4 }} animate={{ cy: [-4, H + 4], cx: [x, x + 3, x - 2, x + 1] }} transition={lin(7, { delay: d })} />
)
const Kunang = ({ x, y, d }) => (
  <motion.circle cx={x} cy={y} r=".7" fill="#FFF07A" animate={{ opacity: [0, 1, 0], x: [0, 3, 1], y: [0, -3, -1] }} transition={ayun(2.6, { delay: d })} />
)
const Jendela = ({ x, y, w, h, langit = '#9AD8FF' }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx="1" fill={langit} stroke="#C9935C" strokeWidth="1.2" />
    <motion.g animate={{ x: [0, w * 0.4, 0] }} transition={ayun(10)}><Awan x={x + w * 0.35} y={y + h * 0.4} k={0.35} /></motion.g>
    <path d={`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`} stroke="#C9935C" strokeWidth=".8" />
  </g>
)
// langit + tanah berumput yang dipakai banyak latar luar ruang
const Luar = ({ id, gy, atas = '#8DD2FF', bawah = '#E9F7FF', tanah = '#76C565' }) => (
  <>
    <Langit id={id} atas={atas} bawah={bawah} />
    <rect y={gy} width={W} height={H - gy} fill={tanah} />
  </>
)

const UMUM = {
  padang: ({ gy, g }) => (
    <>
      <Luar id="u-padang" gy={gy} atas="#8FD3FF" bawah="#E4F6FF" tanah="#6CBF5A" />
      <Matahari x={82} y={18} r={7} />
      <motion.g animate={{ x: [0, 10, 0] }} transition={ayun(14)}><Awan x={22} y={16} /><Awan x={70} y={28} k={0.6} /></motion.g>
      <Geser g={g} k={2.5}>{(o) => <g key={o}><ellipse cx={o + 20} cy={gy + 4} rx="34" ry="14" fill="#9BD98B" /><ellipse cx={o + 78} cy={gy + 5} rx="32" ry="12" fill="#86CC76" /></g>}</Geser>
      <rect y={gy} width={W} height={H - gy} fill="#6CBF5A" />
      <Geser g={g}>{(o) => <g key={o}>
        {[6, 30, 52, 74, 94].map((x, i) => <Rumput key={x} x={o + x} y={gy + 3 + (i % 3) * 6} d={i * 0.3} />)}
        <Bunga x={o + 14} y={gy + 14} c="#FF8FB1" /><Bunga x={o + 62} y={gy + 20} c="#FFD84D" d={0.5} /><Bunga x={o + 88} y={gy + 11} c="#B78CFF" d={0.9} />
      </g>}</Geser>
      <Kupu x={80} y={gy - 26} c="#FF9AC4" />
    </>
  ),
  hutan: ({ gy, g }) => (
    <>
      <Luar id="u-hutan" gy={gy} atas="#A6E3B8" bawah="#E8F8E4" tanah="#5E9E4A" />
      <Geser g={g} k={2}>{(o) => <g key={o}>{[[8, 1.8], [34, 1.4], [60, 2], [86, 1.5]].map(([x, k], i) => <Pohon key={x} x={o + x} y={gy} k={k} d={i * 0.5} />)}</g>}</Geser>
      <rect y={gy} width={W} height={H - gy} fill="#5E9E4A" />
      <Geser g={g}>{(o) => <g key={o}>
        <Semak x={o + 18} y={gy + 10} /><Semak x={o + 76} y={gy + 16} k={0.8} c="#45A055" />
        {[40, 58, 92].map((x, i) => <Rumput key={x} x={o + x} y={gy + 6 + i * 5} c="#3F8A3F" d={i * 0.4} />)}
        <circle cx={o + 50} cy={gy + 26} r="1.8" fill="#E25B4B" /><rect x={o + 49.5} y={gy + 26} width="1" height="2.4" fill="#F4E7D0" />
      </g>}</Geser>
      <Kupu x={70} y={gy - 34} c="#FFD84D" d={1} />
    </>
  ),
  gurun: ({ gy, g }) => (
    <>
      <Langit id="u-gurun" atas="#FFB86B" bawah="#FFE9C2" />
      <Matahari x={80} y={20} r={9} c="#FFF1B8" />
      <Geser g={g} k={3}>{(o) => <path key={o} d={`M${o} ${gy - 4}q25-12 50-2t50 0V${gy + 4}H${o}z`} fill="#F3C98B" />}</Geser>
      <Geser g={g}>{(o) => (
        <g key={o}>
          <path d={`M${o} ${gy + 1}q25-4 50 0t50 0V${H}H${o}z`} fill="#E8B060" />
          <Kaktus x={o + 16} y={gy + 3} k={0.8} /><Kaktus x={o + 80} y={gy + 4} k={0.55} />
          {[8, 40, 62, 90].map((x) => <ellipse key={x} cx={o + x} cy={gy + 12 + (x % 7)} rx="1.6" ry=".7" fill="#C98E45" />)}
        </g>
      )}</Geser>
    </>
  ),
  kutub: ({ gy, g }) => (
    <>
      <Langit id="u-kutub" atas="#9FD6F5" bawah="#EAF7FF" />
      <motion.path d="M0 20q25-10 50 0t50 0" fill="none" stroke="#8FF0C8" strokeWidth="5" opacity=".35" animate={{ opacity: [0.2, 0.5, 0.2] }} transition={ayun(4)} />
      <Geser g={g} k={2.5}>{(o) => <g key={o}><polygon points={`${o + 10},${gy} ${o + 20},${gy - 18} ${o + 30},${gy}`} fill="#DDF1FB" /><polygon points={`${o + 62},${gy} ${o + 74},${gy - 24} ${o + 88},${gy}`} fill="#CFEAF8" /></g>}</Geser>
      <rect y={gy} width={W} height={H - gy} fill="#F4FBFF" />
      <path d={`M0 ${gy}h${W}`} stroke="#BFE3F5" strokeWidth="1.2" />
      <g transform={`translate(84 ${gy + 2})`}><path d="M-8 0a8 8 0 0 1 16 0z" fill="#fff" stroke="#BFE3F5" strokeWidth=".6" /><path d="M-2.5 0v-3a2.5 2.5 0 0 1 5 0v3z" fill="#8FB7D6" /></g>
      {[8, 24, 40, 56, 72, 92].map((x, i) => <Salju key={x} x={x} d={i * 1.1} />)}
    </>
  ),
  laut: ({ gy, s, g }) => (
    <>
      <Langit id="u-laut" atas="#7FCBFF" bawah="#DFF4FF" />
      <Matahari x={80} y={16} r={6} />
      <Burung y={20} d={0} /><Burung y={28} d={4} k={0.8} />
      <rect y={gy - s * 2.5} width={W} height={H} fill="#3D9BE0" />
      <Ombak y={gy - s * 2.5} c="#5FB3EC" d={LAJU[g] ? 4 : 7} a={1} />
      <Ombak y={gy + 4} c="#2F86CC" d={4} a={1.4} op={0.75} />
      <Ombak y={gy + 22} c="#2775B8" d={3} a={1.6} />
    </>
  ),
  bawahLaut: () => (
    <>
      <Langit id="u-bawahLaut" atas="#5FD0F2" bawah="#1F6FB2" />
      {[18, 46, 74].map((x, i) => (
        <motion.polygon key={x} points={`${x},0 ${x + 10},0 ${x + 24},${H} ${x + 6},${H}`} fill="#fff" animate={{ opacity: [0.05, 0.16, 0.05] }} transition={ayun(4, { delay: i })} />
      ))}
      <path d={`M0 ${H - 10}q25-5 50 0t50 0V${H}H0z`} fill="#F2D59B" />
      <Rumpai x={8} y={H - 8} h={28} c="#3FA66B" /><Rumpai x={14} y={H - 8} h={18} c="#2E8B57" d={0.6} />
      <Rumpai x={86} y={H - 8} h={32} c="#3FA66B" d={0.3} /><Rumpai x={92} y={H - 8} h={20} c="#2E8B57" d={1} />
      <g transform={`translate(54 ${H - 9})`}><circle r="2.2" fill="#FF8A80" /><circle cx="2.6" cy=".4" r="1.6" fill="#FFB74D" /></g>
      <path d={`M30 ${H - 9}l2-3 2 3 3-1-2 2.4z`} fill="#FFB0C8" />
      {[12, 30, 58, 80, 92].map((x, i) => <Gelembung key={x} x={x} d={i * 1.2} r={0.5 + (i % 3) * 0.3} />)}
    </>
  ),
  kolam: ({ gy }) => (
    <>
      <Langit id="u-kolam" atas="#9AD8FF" bawah="#EAF8FF" />
      <motion.g animate={{ x: [0, -8, 0] }} transition={ayun(12)}><Awan x={76} y={14} k={0.9} /></motion.g>
      <Pohon x={88} y={gy - 14} k={1.2} d={0.6} />
      <rect y={gy - 16} width={W} height="12" fill="#7CCB6B" />
      <rect y={gy - 5} width={W} height={H} fill="#5DB8E8" />
      <Ombak y={gy - 4} c="#7FCBF0" d={6} a={0.8} />
      <Ombak y={gy + 12} c="#4AA6DA" d={4} a={1} />
      {[[6, 0], [12, 0.4], [94, 0.8]].map(([x, d]) => (
        <motion.g key={x} style={FB} animate={{ rotate: [-5, 5, -5] }} transition={ayun(2.4, { delay: d })}>
          <path d={`M${x} ${gy - 4}v-14M${x + 1.5} ${gy - 4}v-11`} stroke="#4C8F3E" strokeWidth=".8" strokeLinecap="round" />
          <rect x={x - 0.6} y={gy - 21} width="1.2" height="4" rx=".6" fill="#8A5A3B" />
        </motion.g>
      ))}
      <g transform={`translate(74 ${gy + 22})`}>
        <motion.g animate={{ y: [0, -1, 0] }} transition={ayun(1.6)}>
          <ellipse cx="0" cy="0" rx="5" ry="1.6" fill="#4FAE5F" /><path d="M-1.6 -.4l1.6-2.2 1.6 2.2z" fill="#FF8FB1" />
        </motion.g>
      </g>
    </>
  ),
  langit: ({ g }) => (
    <>
      <Langit id="u-langit" atas="#5BB8F5" bawah="#D6F0FF" />
      <Matahari x={84} y={16} r={6} />
      <Jalan d={g === 'terbang' ? 5 : 20}>{(o) => <g key={o}><Awan x={o + 20} y={22} k={1.1} /><Awan x={o + 72} y={58} k={0.8} o={0.8} /><Awan x={o + 40} y={100} k={0.9} o={0.7} /></g>}</Jalan>
      <Jalan d={g === 'terbang' ? 10 : 40}>{(o) => (
        <g key={o}>
          <path d={`M${o} ${H - 20}q12-10 25-2t25 0t25-3t25 3V${H}H${o}z`} fill="#8FCF7E" />
          <path d={`M${o} ${H - 10}q20-6 50 0t50 0V${H}H${o}z`} fill="#6CBF5A" />
        </g>
      )}</Jalan>
      <Burung y={40} d={1} k={0.8} />
    </>
  ),
  malam: ({ gy, g }) => (
    <>
      <Luar id="u-malam" gy={gy} atas="#1E2258" bawah="#5A4E9C" tanah="#3E6A4A" />
      <circle cx="80" cy="18" r="7" fill="#FFF3C4" /><circle cx="83" cy="16" r="6.4" fill="#22275F" />
      {[[10, 10], [24, 22], [44, 8], [60, 26], [94, 34], [6, 40], [70, 6], [34, 36]].map(([x, y], i) => <Bintang key={i} x={x} y={y} d={i * 0.3} />)}
      <Geser g={g} k={2.5}>{(o) => <g key={o}><ellipse cx={o + 20} cy={gy + 4} rx="34" ry="12" fill="#353270" /><ellipse cx={o + 80} cy={gy + 6} rx="30" ry="10" fill="#2E2B66" /></g>}</Geser>
      <rect y={gy} width={W} height={H - gy} fill="#3E6A4A" />
      <Geser g={g}>{(o) => <g key={o}>{[12, 40, 72, 92].map((x, i) => <Rumput key={x} x={o + x} y={gy + 4 + (i % 2) * 8} c="#2F5A3A" d={i * 0.3} />)}</g>}</Geser>
      {[[14, gy - 10], [86, gy - 20], [30, gy + 14], [70, gy + 20]].map(([x, y], i) => <Kunang key={i} x={x} y={y} d={i * 0.6} />)}
    </>
  ),
  luarAngkasa: ({ g }) => (
    <>
      <Langit id="u-angkasa" atas="#141A45" bawah="#3B2C74" />
      <g transform="translate(82 24)"><circle r="7" fill="#FFB86B" /><ellipse rx="11" ry="2.4" fill="none" stroke="#FFE1A8" strokeWidth=".9" transform="rotate(-18)" /></g>
      <circle cx="14" cy="40" r="3.4" fill="#C9C2D6" /><circle cx="13" cy="39" r=".9" fill="#A79FBE" />
      <motion.g animate={{ y: [0, H] }} transition={lin(g === 'meluncur' ? 2.6 : 12)}>
        {[0, -H].map((o) => (
          <g key={o}>{[[8, 10], [30, 26], [52, 6], [70, 50], [92, 70], [20, 84], [44, 110], [86, 120], [10, 132], [62, 92]].map(([x, y], i) => (
            <rect key={i} x={x} y={o + y} width=".5" height={i % 2 ? 3 : 2} rx=".25" fill="#FFF6C9" opacity=".8" />
          ))}</g>
        ))}
      </motion.g>
      {[[40, 18], [60, 34], [24, 64], [76, 84], [50, 128]].map(([x, y], i) => <Bintang key={i} x={x} y={y} r={0.6} d={i * 0.4} />)}
    </>
  ),
  kota: ({ gy, g }) => (
    <>
      <Langit id="u-kota" atas="#9AD3FF" bawah="#EAF6FF" />
      <motion.g animate={{ x: [0, 10, 0] }} transition={ayun(16)}><Awan x={20} y={14} k={0.8} /></motion.g>
      <Geser g={g} k={3}>{(o) => (
        <g key={o}>{[[2, 22, '#B9A6E8'], [18, 34, '#8FB7D6'], [34, 18, '#F2B880'], [50, 40, '#A5C9A0'], [66, 26, '#D6A6C9'], [82, 36, '#9FB3E0']].map(([x, h, c]) => (
          <g key={x}>
            <rect x={o + x} y={gy - h} width="15" height={h} fill={c} />
            {Array.from({ length: Math.floor(h / 7) }, (_, r) => [0, 1].map((k) => <rect key={`${r}${k}`} x={o + x + 3 + k * 6} y={gy - h + 3 + r * 7} width="3" height="3.4" fill="#FFF3C4" opacity=".85" />))}
          </g>
        ))}</g>
      )}</Geser>
      <rect y={gy} width={W} height="4" fill="#CFC8BE" />
      <rect y={gy + 4} width={W} height={H - gy} fill="#6E7389" />
      <Geser g={g} k={0.6}>{(o) => <g key={o}>{[4, 24, 44, 64, 84].map((x) => <rect key={x} x={o + x} y={gy + 15} width="9" height="1.4" fill="#fff" />)}</g>}</Geser>
    </>
  ),
  jalan: ({ gy, g }) => (
    <>
      <Luar id="u-jalan" gy={gy} atas="#8DD2FF" bawah="#E9F7FF" tanah="#7CCB6B" />
      <Matahari x={16} y={16} r={6} />
      <Geser g={g} k={2.5}>{(o) => <g key={o}><Pohon x={o + 12} y={gy - 6} k={1.2} /><Pohon x={o + 64} y={gy - 6} k={1.5} d={0.6} /><Semak x={o + 40} y={gy - 6} k={0.9} /><Semak x={o + 88} y={gy - 6} /></g>}</Geser>
      <rect y={gy - 6} width={W} height="6" fill="#7CCB6B" />
      <rect y={gy} width={W} height="2" fill="#CFC8BE" />
      <rect y={gy + 2} width={W} height={H - gy} fill="#5D6275" />
      <Geser g={g} k={0.5}>{(o) => <g key={o}>{[4, 24, 44, 64, 84].map((x) => <rect key={x} x={o + x} y={gy + 12} width="10" height="1.6" rx=".8" fill="#FFD84D" />)}</g>}</Geser>
      <rect y={gy + 26} width={W} height={H} fill="#7CCB6B" />
    </>
  ),
  rel: ({ gy, g }) => (
    <>
      <Luar id="u-rel" gy={gy} atas="#8DD2FF" bawah="#E9F7FF" tanah="#7CCB6B" />
      <Geser g={g} k={3}>{(o) => <g key={o}><path d={`M${o} ${gy - 2}q14-16 30-6q12-10 26-2q12-8 22 0q12-6 22 4V${gy}H${o}z`} fill="#9BD98B" /><Pohon x={o + 40} y={gy - 4} k={1} /></g>}</Geser>
      <rect y={gy} width={W} height={H - gy} fill="#B59A7A" />
      <Geser g={g} k={0.5}>{(o) => <g key={o}>{Array.from({ length: 10 }, (_, i) => <rect key={i} x={o + i * 10 + 2} y={gy + 0.5} width="5" height="5" fill="#7A5A3B" />)}</g>}</Geser>
      <rect y={gy + 1} width={W} height="1" fill="#8A8FA3" /><rect y={gy + 4} width={W} height="1" fill="#8A8FA3" />
      <rect y={gy + 8} width={W} height={H} fill="#7CCB6B" />
    </>
  ),
  rumah: ({ gy }) => (
    <>
      <rect width={W} height={gy} fill="#FCE9C8" />
      {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 10} y="0" width="5" height={gy} fill="#F8DDB0" opacity=".5" />)}
      <Jendela x={8} y={14} w={22} h={18} />
      <rect x="68" y="14" width="20" height="14" rx="1" fill="#fff" stroke="#C9935C" strokeWidth="1" /><circle cx="78" cy="21" r="4" fill="#FFB86B" /><path d="M70 27l6-5 4 3 4-3 4 5z" fill="#7CCB6B" />
      <rect y={gy} width={W} height={H - gy} fill="#C99A6B" />
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${i * 20} ${gy}V${H}`} stroke="#B5865A" strokeWidth=".6" />)}
      <ellipse cx="50" cy={gy + 14} rx="34" ry="6" fill="#E57B6E" opacity=".7" />
    </>
  ),
  dapur: ({ gy }) => (
    <>
      <rect width={W} height={gy} fill="#EAF6F1" />
      {Array.from({ length: 10 }, (_, i) => Array.from({ length: 4 }, (_, j) => <rect key={`${i}${j}`} x={i * 10} y={gy - 30 + j * 7} width="10" height="7" fill="none" stroke="#CFE6DD" strokeWidth=".4" />))}
      <rect x="6" y="8" width="38" height="14" rx="1" fill="#F2B880" /><rect x="8" y="10" width="16" height="10" fill="#F7CDA0" /><rect x="26" y="10" width="16" height="10" fill="#F7CDA0" />
      <Jendela x={60} y={8} w={26} h={16} />
      <motion.path d="M80 40q2-3 0-6q-2-3 0-6" fill="none" stroke="#fff" strokeWidth="1" opacity=".7" animate={{ y: [0, -4], opacity: [0, 0.8, 0] }} transition={ayun(2.2)} />
      <rect y={gy} width={W} height="4" fill="#B98A5E" />
      <rect y={gy + 4} width={W} height={H - gy} fill="#F4E3C8" />
      {Array.from({ length: 6 }, (_, i) => <rect key={i} x={i * 17 + 2} y={gy + 8} width="14" height="14" rx="1" fill="none" stroke="#E2C9A2" strokeWidth=".6" />)}
    </>
  ),
  kamar: ({ gy }) => (
    <>
      <rect width={W} height={gy} fill="#E9E1FF" />
      <Jendela x={60} y={12} w={24} h={20} langit="#B7E3FF" />
      <path d="M58 10h28" stroke="#B78CFF" strokeWidth="1.4" /><path d="M58 10q2 14-1 24M86 10q-2 14 1 24" fill="#C9B5FF" opacity=".7" />
      <g transform="translate(16 30)"><rect x="-1" y="-14" width="2" height="14" fill="#8A7AB0" /><path d="M-6 -14h12l-3-6h-6z" fill="#FFD84D" /><motion.circle cx="0" cy="-16" r="6" fill="#FFF3B0" animate={{ opacity: [0.15, 0.35, 0.15] }} transition={ayun(3)} /></g>
      {[[30, 10], [40, 18], [24, 22]].map(([x, y], i) => <Bintang key={i} x={x} y={y} r={0.7} d={i * 0.5} />)}
      <rect y={gy} width={W} height={H - gy} fill="#B9A6E8" />
      <ellipse cx="50" cy={gy + 14} rx="36" ry="6" fill="#FFB7C9" opacity=".7" />
    </>
  ),
  taman: ({ gy, g }) => (
    <>
      <Luar id="u-taman" gy={gy} atas="#A9DDFF" bawah="#F0FAFF" tanah="#74C463" />
      <Matahari x={84} y={16} r={6} />
      <Awan x={22} y={18} k={0.8} />
      <Geser g={g} k={2}>{(o) => (
        <g key={o}>
          <Pohon x={o + 12} y={gy - 4} k={1.4} />
          {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${o + 2 + i * 9.6} ${gy - 1}v-12l2.2-2.4 2.2 2.4v12z`} fill="#E2B27A" stroke="#B8844E" strokeWidth=".35" />)}
          <rect x={o} y={gy - 10} width={W} height="1.6" fill="#C9935C" /><rect x={o} y={gy - 5} width={W} height="1.6" fill="#C9935C" />
        </g>
      )}</Geser>
      <rect y={gy} width={W} height={H - gy} fill="#74C463" />
      <Geser g={g}>{(o) => <g key={o}>
        {[8, 26, 50, 76, 92].map((x, i) => <Rumput key={x} x={o + x} y={gy + 4 + (i % 2) * 9} d={i * 0.4} />)}
        <Bunga x={o + 18} y={gy + 16} c="#FF8FB1" d={0.3} /><Bunga x={o + 64} y={gy + 22} c="#FFD84D" /><Bunga x={o + 86} y={gy + 14} c="#B78CFF" d={0.7} />
      </g>}</Geser>
      <Kupu x={70} y={gy - 34} c="#B78CFF" /><Kupu x={16} y={gy - 26} c="#FFD84D" d={2} />
    </>
  ),
  pantai: ({ gy, g }) => (
    <>
      <Langit id="u-pantai" atas="#7FD0FF" bawah="#E6F7FF" />
      <Matahari x={18} y={16} r={7} />
      <Burung y={24} d={2} k={0.8} />
      <rect y={gy - 18} width={W} height="16" fill="#3D9BE0" />
      <Ombak y={gy - 18} c="#5FB3EC" d={6} a={0.8} />
      <Geser g={g}>{(o) => (
        <g key={o}>
          <path d={`M${o} ${gy - 3}q25-3 50 0t50 0V${H}H${o}z`} fill="#F5DDA0" />
          <g transform={`translate(${o + 84} ${gy - 2})`}>
            <path d="M0 0q-1-14 3-24" fill="none" stroke="#B07A45" strokeWidth="2" />
            {[-60, -20, 20, 60, 100].map((a) => <ellipse key={a} cx="3" cy="-24" rx="7" ry="1.8" fill="#4FAE5F" transform={`rotate(${a} 3 -24) translate(5 0)`} />)}
          </g>
          <path d={`M${o + 20} ${gy + 16}l2-2.4 2 2.4z`} fill="#FF9AB5" /><circle cx={o + 50} cy={gy + 24} r="1.4" fill="#FFF3D6" stroke="#E2B27A" strokeWidth=".4" />
        </g>
      )}</Geser>
    </>
  ),
  sawah: ({ gy, g }) => (
    <>
      <Langit id="u-sawah" atas="#8FD3FF" bawah="#FFF4D6" />
      <Matahari x={50} y={gy - 26} r={7} c="#FFD36B" />
      <polygon points={`-10,${gy - 4} 22,${gy - 34} 54,${gy - 4}`} fill="#7BA7C9" /><polygon points={`40,${gy - 4} 74,${gy - 30} 110,${gy - 4}`} fill="#6A98BD" />
      <rect y={gy - 4} width={W} height={H} fill="#8ED07A" />
      <Geser g={g}>{(o) => (
        <g key={o}>
          {Array.from({ length: 5 }, (_, r) => <rect key={r} x={o} y={gy + 2 + r * 9} width={W} height="6" fill={r % 2 ? '#6FB862' : '#9AD884'} />)}
          {Array.from({ length: 12 }, (_, i) => <Rumput key={i} x={o + 4 + i * 8.4} y={gy + 6 + (i % 3) * 9} c="#3F8A3F" d={(i % 4) * 0.3} />)}
        </g>
      )}</Geser>
      <Burung y={30} d={1} k={0.8} />
    </>
  ),
  sekolah: ({ gy }) => (
    <>
      <rect width={W} height={gy} fill="#FFF1D6" />
      <rect x="14" y="8" width="72" height={Math.max(14, gy - 30)} rx="1.5" fill="#2F6B4F" stroke="#B07A45" strokeWidth="1.6" />
      <text x="22" y="22" fontSize="7" fontWeight="800" fill="#fff" opacity=".9">A B C</text>
      <text x="58" y="22" fontSize="7" fontWeight="800" fill="#FFD84D" opacity=".9">1 2 3</text>
      <motion.circle cx="92" cy="14" r="4" fill="#fff" stroke="#3A3350" strokeWidth=".6" animate={{ rotate: 360 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} transition={lin(8)} />
      <path d="M92 14V11.5M92 14h2" stroke="#3A3350" strokeWidth=".5" />
      <rect y={gy} width={W} height={H - gy} fill="#D9B48A" />
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${i * 20} ${gy}V${H}`} stroke="#C49C70" strokeWidth=".6" />)}
    </>
  ),
}

export default function Latar({ id, latar, gerak, gy, s }) {
  const S = SCENE[id] ?? UMUM[latar]
  if (!S) return null
  const key = SCENE[id] ? id : `u-${latar}`
  return (
    <motion.g pointerEvents="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.35 }}>
      <clipPath id={`latar-${key}`}><rect width={W} height={H} rx="6" /></clipPath>
      <g clipPath={`url(#latar-${key})`}><S gy={gy} s={s} g={gerak} /></g>
    </motion.g>
  )
}
