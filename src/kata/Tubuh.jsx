import { motion } from 'framer-motion'
import { useEffect, useId, useState } from 'react'

/* Gambar anggota tubuh: satu anak yang sama (tampak depan, tampak belakang, atau "tembus pandang" untuk organ dalam),
   digambar di koordinat 200 × 360. Saat kata muncul, gambar mulai dari seluruh badan lalu memperbesar bagian yang
   disebut, dan bagian itu ditandai lingkaran kuning yang berdenyut. Kanan/kiri = kanan/kiri si anak
   (kanan si anak ada di sisi kiri layar, seperti melihat teman di depan kita). */

const KULIT = '#F4C7A1', KULIT_GELAP = '#DFA27C', GARIS = '#5B3A29', RAMBUT = '#3B2A22', BAJU = '#FF8A65', BAJU_GELAP = '#E5694A', CELANA = '#6C7BFF', CELANA_GELAP = '#4F5BD6'
const TULANG = '#FBF5E6', TULANG_GARIS = '#B7AA8C'

// satu ruas tubuh (lengan, kaki) sebagai garis tebal dengan tepi
const Ruas = ({ d, w, warna = KULIT }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={GARIS} strokeWidth={w + 3} />
    <path d={d} stroke={warna} strokeWidth={w} />
  </g>
)

// lengan + tangan sisi kanan si anak (kiri layar); sisi lainnya dicerminkan
function Lengan({ belakang }) {
  const jari = [[37, 252, 37, 265], [31, 253, 31, 268], [25, 252, 25, 265], [20, 249, 19, 261]]
  return (
    <g>
      <Ruas d="M62 140 L52 166 L44 190 L39 211 L36 229" w={14} />
      {/* lengan baju */}
      <path d="M58 134 Q50 146 50 156 L66 160 Q70 148 72 138Z" fill={BAJU} stroke={GARIS} strokeWidth="1.5" strokeLinejoin="round" />
      {belakang && <path d="M40 186 q4 4 8 0" stroke={KULIT_GELAP} strokeWidth="1.4" fill="none" strokeLinecap="round" />}
      {/* tangan: telapak, empat jari, ibu jari */}
      {jari.map(([x1, y1, x2, y2], i) => <Ruas key={i} d={`M${x1} ${y1} L${x2} ${y2}`} w={5.2} />)}
      <Ruas d="M38 241 L45 244" w={5.4} />
      <circle cx="32" cy="245" r="10" fill={KULIT} stroke={GARIS} strokeWidth="1.5" />
      <path d="M26 245 q6 5 12 0" stroke={KULIT_GELAP} strokeWidth="1.2" fill="none" strokeLinecap="round" />
      {!belakang && jari.map(([, , x, y], i) => <ellipse key={i} cx={x} cy={y + 0.5} rx="1.7" ry="1.4" fill="#FBE3D2" stroke={KULIT_GELAP} strokeWidth=".6" />)}
      {!belakang && [[37, 257], [31, 257], [25, 256], [20, 253]].map(([x, y], i) => <path key={i} d={`M${x - 1.6} ${y} h3.2`} stroke={KULIT_GELAP} strokeWidth=".8" strokeLinecap="round" />)}
      {!belakang && <ellipse cx="45.6" cy="244.3" rx="1.4" ry="1.2" fill="#FBE3D2" stroke={KULIT_GELAP} strokeWidth=".6" />}
    </g>
  )
}

function Kaki({ belakang }) {
  const jari = [[87, 349, 3.6], [81.5, 350.5, 2.8], [77, 351, 2.6], [72.5, 350.5, 2.4], [68.5, 349, 2.2]]
  return (
    <g>
      <Ruas d="M83 236 L81 258 L80 282 L80 304 L80 328" w={20} />
      <path d="M71 332 Q66 344 70 350 L90 350 Q92 340 89 332Z" fill={KULIT} stroke={GARIS} strokeWidth="1.5" strokeLinejoin="round" />
      {!belakang && <circle cx="87.5" cy="330" r="2.2" fill={KULIT_GELAP} opacity=".7" />}
      {!belakang && <path d="M75 281 q5 3 10 0" stroke={KULIT_GELAP} strokeWidth="1.4" fill="none" strokeLinecap="round" />}
      {belakang && <path d="M74 281 q6 -3 12 0" stroke={KULIT_GELAP} strokeWidth="1.4" fill="none" strokeLinecap="round" />}
      {belakang
        ? <ellipse cx="80" cy="346" rx="8" ry="5.5" fill={KULIT_GELAP} opacity=".55" />
        : jari.map(([x, y, r], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={r} fill={KULIT} stroke={GARIS} strokeWidth="1.1" />
            <circle cx={x} cy={y + r * 0.35} r={r * 0.5} fill="#FBE3D2" stroke={KULIT_GELAP} strokeWidth=".5" />
          </g>
        ))}
    </g>
  )
}

// mata yang bisa berkedip
function Mata({ cx, kedip }) {
  return (
    <g>
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }} animate={kedip ? { scaleY: [1, 1, 0.1, 1] } : undefined} transition={kedip ? { repeat: Infinity, duration: 3.6, times: [0, 0.92, 0.96, 1] } : undefined}>
        <ellipse cx={cx} cy="74" rx="8" ry="7.2" fill="#fff" stroke={GARIS} strokeWidth="1.3" />
        <circle cx={cx + 0.5} cy="75" r="4.6" fill="#6B4630" />
        <circle cx={cx + 0.5} cy="75" r="2.4" fill="#1B1210" />
        <circle cx={cx + 2} cy="73" r="1.3" fill="#fff" />
      </motion.g>
      <path d={`M${cx - 8} 71 Q${cx} 64.5 ${cx + 8} 71`} stroke={GARIS} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      {[-5, -1.5, 2, 5.5].map((d, i) => <path key={i} d={`M${cx + d} ${67.6 + Math.abs(d) * 0.18} l${d * 0.15} -3`} stroke={GARIS} strokeWidth="1.1" strokeLinecap="round" />)}
      <path d={`M${cx - 9} 61.5 Q${cx} 56.5 ${cx + 9} 61.5`} stroke={RAMBUT} strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Kepala({ belakang, kedip }) {
  return (
    <g>
      {/* telinga */}
      {[55, 145].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="76" rx="8" ry="12.5" fill={KULIT} stroke={GARIS} strokeWidth="1.5" />
          <path d={x < 100 ? 'M57 70 q-5 5 0 12' : 'M143 70 q5 5 0 12'} stroke={KULIT_GELAP} strokeWidth="1.5" fill="none" strokeLinecap="round" />
          <circle cx={x < 100 ? 56 : 144} cy="86" r="3" fill={KULIT_GELAP} opacity=".45" />
        </g>
      ))}
      <rect x="90" y="108" width="20" height="24" fill={KULIT} stroke={GARIS} strokeWidth="1.5" />
      <ellipse cx="100" cy="74" rx="44" ry="45" fill={KULIT} stroke={GARIS} strokeWidth="1.6" />
      {belakang ? (
        <>
          <path d="M56 78 Q52 30 100 27 Q148 30 144 78 Q142 104 128 112 Q100 120 72 112 Q58 104 56 78Z" fill={RAMBUT} />
          <path d="M100 30 q-6 4 -2 9 q4 4 -1 9" stroke="#5A4135" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          {[70, 85, 115, 130].map((x) => <path key={x} d={`M${x} ${50 + Math.abs(100 - x) * 0.3} q2 26 -1 46`} stroke="#5A4135" strokeWidth="1.3" fill="none" strokeLinecap="round" />)}
        </>
      ) : (
        <>
          {/* rambut + poni */}
          <path d="M56 70 Q54 30 100 27 Q146 30 144 70 Q138 52 124 46 Q118 52 104 44 Q96 52 84 45 Q74 52 64 50 Q58 58 56 70Z" fill={RAMBUT} />
          <path d="M98 28 q-3 -7 4 -10" stroke={RAMBUT} strokeWidth="3" fill="none" strokeLinecap="round" />
          <Mata cx={83} kedip={kedip} />
          <Mata cx={117} kedip={kedip} />
          {/* hidung, pipi, mulut */}
          <path d="M100 80 Q104 88 101 91" stroke={KULIT_GELAP} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <ellipse cx="96.6" cy="91" rx="1.6" ry="1.1" fill={GARIS} opacity=".6" />
          <ellipse cx="103.4" cy="91" rx="1.6" ry="1.1" fill={GARIS} opacity=".6" />
          <ellipse cx="74" cy="93" rx="8" ry="5" fill="#FF8C8C" opacity=".45" />
          <ellipse cx="126" cy="93" rx="8" ry="5" fill="#FF8C8C" opacity=".45" />
          <circle cx="76" cy="102" r="1.4" fill={KULIT_GELAP} />
          <path d="M86 97 Q100 98 114 97 Q112 111 100 111 Q88 111 86 97Z" fill="#7A2E2A" stroke={GARIS} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M89 98 Q100 99.5 111 98 L110 101.5 Q100 102.5 90 101.5Z" fill="#fff" />
          <path d="M93 108 Q100 102 107 108 Q100 111 93 108Z" fill="#FF7F8E" />
          <path d="M94 114.5 q6 2.5 12 0" stroke={KULIT_GELAP} strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </>
      )}
    </g>
  )
}

function Badan({ belakang }) {
  return (
    <g>
      {/* perut (kulit) */}
      <path d="M68 170 L66 204 L134 204 L132 170Z" fill={KULIT} stroke={GARIS} strokeWidth="1.5" />
      {!belakang && <path d="M100 188 q-2.4 2.6 0 5 q2.4 -2.4 0 -5Z" fill={KULIT_GELAP} stroke={GARIS} strokeWidth=".8" />}
      {belakang && <path d="M100 176 v24" stroke={KULIT_GELAP} strokeWidth="1.6" strokeDasharray="2 3" strokeLinecap="round" />}
      {/* baju */}
      <path d={belakang
        ? 'M68 130 Q84 126 100 126 Q116 126 132 130 Q140 134 136 150 L134 176 L66 176 L64 150 Q60 134 68 130Z'
        : 'M68 130 Q80 130 86 132 Q100 148 114 132 Q120 130 132 130 Q140 134 136 150 L134 176 L66 176 L64 150 Q60 134 68 130Z'} fill={BAJU} stroke={GARIS} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M66 166 H134" stroke={BAJU_GELAP} strokeWidth="3" />
      {!belakang && <path d="M86 137 Q92 139 97 138 M103 138 Q108 139 114 137" stroke={KULIT_GELAP} strokeWidth="1.3" fill="none" strokeLinecap="round" />}
      {belakang && (
        <>
          <path d="M100 132 v42" stroke={BAJU_GELAP} strokeWidth="1.6" strokeDasharray="2.5 3" strokeLinecap="round" />
          <path d="M76 146 Q84 160 94 150 M124 146 Q116 160 106 150" stroke={BAJU_GELAP} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </>
      )}
      {/* celana */}
      <path d="M66 200 L134 200 L142 222 L141 242 L104 242 L100 228 L96 242 L59 242 L58 222Z" fill={CELANA} stroke={GARIS} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M66 207 H134" stroke={CELANA_GELAP} strokeWidth="2.4" />
      {belakang
        ? <path d="M70 230 Q84 238 98 228 M130 230 Q116 238 102 228 M100 210 v18" stroke={CELANA_GELAP} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        : <path d="M100 207 v20" stroke={CELANA_GELAP} strokeWidth="1.4" />}
    </g>
  )
}

function Anak({ belakang, kedip }) {
  const cermin = 'translate(200 0) scale(-1 1)'
  return (
    <g>
      <Kaki belakang={belakang} />
      <g transform={cermin}><Kaki belakang={belakang} /></g>
      <Lengan belakang={belakang} />
      <g transform={cermin}><Lengan belakang={belakang} /></g>
      <Badan belakang={belakang} />
      <Kepala belakang={belakang} kedip={kedip} />
    </g>
  )
}

/* ---------- organ dalam ---------- */
const Tulang = ({ d, w = 5 }) => <Ruas d={d} w={w} warna={TULANG} />

function Kerangka() {
  return (
    <g>
      <ellipse cx="100" cy="66" rx="36" ry="38" fill={TULANG} stroke={TULANG_GARIS} strokeWidth="1.5" />
      <path d="M78 92 Q78 112 90 114 L110 114 Q122 112 122 92Z" fill={TULANG} stroke={TULANG_GARIS} strokeWidth="1.5" />
      <ellipse cx="86" cy="74" rx="8" ry="9" fill="#3A3040" /><ellipse cx="114" cy="74" rx="8" ry="9" fill="#3A3040" />
      <path d="M100 84 l-4 8 h8Z" fill="#3A3040" />
      {[90, 95, 100, 105, 110].map((x) => <rect key={x} x={x - 2} y="106" width="4" height="6" rx="1" fill="#fff" stroke={TULANG_GARIS} strokeWidth=".6" />)}
      {Array.from({ length: 14 }, (_, i) => <rect key={i} x="96" y={118 + i * 6.6} width="8" height="5" rx="2" fill={TULANG} stroke={TULANG_GARIS} strokeWidth="1" />)}
      <Rusuk />
      <path d="M72 212 Q74 200 88 204 L100 214 L112 204 Q126 200 128 212 Q126 226 112 228 L100 222 L88 228 Q74 226 72 212Z" fill={TULANG} stroke={TULANG_GARIS} strokeWidth="1.5" />
      {[1, -1].map((s) => (
        <g key={s} transform={s < 0 ? 'translate(200 0) scale(-1 1)' : undefined}>
          <Tulang d="M86 134 L66 136" w={4} />
          <Tulang d="M62 140 L44 190" w={6} />
          <Tulang d="M44 190 L36 228" w={5} />
          {[[37, 252, 37, 265], [31, 253, 31, 268], [25, 252, 25, 265], [20, 249, 19, 261], [38, 241, 45, 244]].map(([a, b, c, d], i) => <Tulang key={i} d={`M${(a + 32) / 2} ${(b + 236) / 2} L${a} ${b} L${c} ${d}`} w={2.2} />)}
          <Tulang d="M84 226 L80 282" w={8} />
          <Tulang d="M80 286 L80 328" w={6} />
          <Tulang d="M74 334 L88 336 L86 346 L72 346Z" w={3} />
          <circle cx="80" cy="283" r="4.5" fill={TULANG} stroke={TULANG_GARIS} strokeWidth="1.2" />
        </g>
      ))}
    </g>
  )
}

function Rusuk() {
  return (
    <g fill="none" strokeLinecap="round">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i}>
          <path d={`M98 ${138 + i * 8} Q${76 - i} ${134 + i * 8} ${74 + i * 1.5} ${150 + i * 8}`} stroke={TULANG_GARIS} strokeWidth="5.4" />
          <path d={`M98 ${138 + i * 8} Q${76 - i} ${134 + i * 8} ${74 + i * 1.5} ${150 + i * 8}`} stroke={TULANG} strokeWidth="3.6" />
          <path d={`M102 ${138 + i * 8} Q${124 + i} ${134 + i * 8} ${126 - i * 1.5} ${150 + i * 8}`} stroke={TULANG_GARIS} strokeWidth="5.4" />
          <path d={`M102 ${138 + i * 8} Q${124 + i} ${134 + i * 8} ${126 - i * 1.5} ${150 + i * 8}`} stroke={TULANG} strokeWidth="3.6" />
        </g>
      ))}
      <rect x="96" y="134" width="8" height="44" rx="3" fill={TULANG} stroke={TULANG_GARIS} strokeWidth="1.2" />
    </g>
  )
}

const ORGAN = {
  otak: ({ h }) => (
    <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }} animate={h ? { scale: [1, 1.04, 1] } : undefined} transition={{ repeat: Infinity, duration: 1.6 }}>
      <path d="M70 62 Q66 40 86 36 Q96 26 112 34 Q132 34 132 54 Q138 70 124 76 Q114 84 100 78 Q84 84 74 76 Q64 72 70 62Z" fill="#F7A6B8" stroke="#C8657F" strokeWidth="1.6" />
      <path d="M100 34 Q96 50 102 62 Q98 70 100 78 M78 52 q8 -6 14 2 q6 6 12 -2 M110 46 q8 4 6 12 q8 2 10 -4 M76 66 q8 2 10 -6 M108 70 q6 -8 14 -2" stroke="#C8657F" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </motion.g>
  ),
  tengkorak: () => (
    <g>
      <ellipse cx="100" cy="66" rx="38" ry="40" fill={TULANG} stroke={TULANG_GARIS} strokeWidth="1.8" />
      <path d="M76 92 Q76 114 90 116 L110 116 Q124 114 124 92Z" fill={TULANG} stroke={TULANG_GARIS} strokeWidth="1.8" />
      <ellipse cx="86" cy="74" rx="9" ry="10" fill="#3A3040" /><ellipse cx="114" cy="74" rx="9" ry="10" fill="#3A3040" />
      <path d="M100 84 l-5 9 h10Z" fill="#3A3040" />
      {[88, 94, 100, 106, 112].map((x) => <rect key={x} x={x - 2.4} y="106" width="4.8" height="7" rx="1.2" fill="#fff" stroke={TULANG_GARIS} strokeWidth=".7" />)}
    </g>
  ),
  jantung: ({ h }) => (
    <motion.path d="M108 166 C96 158 96 146 103 146 C106 146 108 149 108 151 C108 149 110 146 113 146 C120 146 120 158 108 166Z" fill="#E8394D" stroke="#A3192C" strokeWidth="1.4"
      style={{ transformBox: 'fill-box', transformOrigin: '50% 60%' }} animate={h ? { scale: [1, 1.18, 1, 1.12, 1] } : undefined} transition={{ repeat: Infinity, duration: 1.1 }} />
  ),
  paru: ({ h }) => (
    <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 30%' }} animate={h ? { scale: [1, 1.07, 1] } : undefined} transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}>
      <path d="M100 128 v14 M100 142 l-8 6 M100 142 l8 6" stroke="#E08A9C" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M94 146 Q90 136 82 140 Q70 150 72 168 Q74 176 86 174 Q96 172 96 160Z" fill="#F6A3B4" stroke="#C8657F" strokeWidth="1.5" />
      <path d="M106 146 Q110 136 118 140 Q130 150 128 168 Q126 176 114 174 Q104 172 104 160Z" fill="#F6A3B4" stroke="#C8657F" strokeWidth="1.5" />
    </motion.g>
  ),
  rusuk: () => <Rusuk />,
  lambung: () => <path d="M104 174 Q110 170 118 174 Q124 182 118 190 Q110 196 100 190 Q102 186 108 186 Q112 182 106 180Z" fill="#F3A07A" stroke="#C46A45" strokeWidth="1.5" />,
  hati: () => <path d="M74 176 Q86 170 102 174 Q100 182 92 186 Q80 188 74 182Z" fill="#B5473F" stroke="#7E2A24" strokeWidth="1.5" />,
  usus: () => (
    <g>
      <path d="M80 192 Q80 188 100 188 Q120 188 120 192 L122 212 Q122 218 100 218 Q78 218 78 212Z" fill="#F7B8A0" stroke="#C97C61" strokeWidth="1.6" />
      <path d="M86 196 q6 -4 10 2 q4 6 10 0 q6 -6 10 2 M86 204 q6 4 10 -2 q4 -6 10 0 q6 6 10 -2 M88 212 q6 -3 12 0 q6 3 12 0" stroke="#C97C61" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </g>
  ),
  ginjal: () => (
    <g>
      <path d="M82 184 Q74 186 75 194 Q76 202 84 200 Q88 198 86 193 Q88 188 82 184Z" fill="#B24E5C" stroke="#7A2B37" strokeWidth="1.4" />
      <path d="M118 184 Q126 186 125 194 Q124 202 116 200 Q112 198 114 193 Q112 188 118 184Z" fill="#B24E5C" stroke="#7A2B37" strokeWidth="1.4" />
    </g>
  ),
  kerangka: () => <Kerangka />,
  otot: ({ h }) => (
    <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }} animate={h ? { scale: [1, 1.12, 1] } : undefined} transition={{ repeat: Infinity, duration: 1.4 }}>
      <path d="M58 146 Q66 160 56 182 Q50 186 46 180 Q46 160 58 146Z" fill="#E2665F" stroke="#A33A35" strokeWidth="1.4" />
      <path d="M54 154 q2 10 -4 22 M58 156 q0 10 -4 20" stroke="#A33A35" strokeWidth="1" fill="none" />
    </motion.g>
  ),
  darah: ({ h }) => {
    const jalur = 'M66 140 L52 166 L44 190 L39 211 L34 236'
    return (
      <g>
        <path d={jalur} stroke="#C62839" strokeWidth="3.4" fill="none" strokeLinecap="round" />
        <path d="M58 140 L46 166 L40 188 L36 210" stroke="#5B6BD6" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        {h && [0, 0.33, 0.66].map((d) => (
          <motion.circle key={d} r="2.6" fill="#FF5A6B" initial={{ offsetDistance: '0%' }} animate={{ offsetDistance: '100%' }} transition={{ repeat: Infinity, duration: 1.8, delay: d * 1.8, ease: 'linear' }} style={{ offsetPath: `path('${jalur}')` }} />
        ))}
      </g>
    )
  },
}
const URUTAN = ['kerangka', 'otak', 'paru', 'jantung', 'hati', 'lambung', 'ginjal', 'usus', 'otot', 'darah']

function Dalam({ organ, hidup }) {
  return (
    <g>
      <g opacity=".33"><Anak /></g>
      {URUTAN.filter((o) => o !== organ && o !== 'kerangka').map((o) => { const O = ORGAN[o]; return <g key={o} opacity=".22"><O /></g> })}
      {ORGAN[organ] && (() => { const O = ORGAN[organ]; return <O h={hidup} /> })()}
    </g>
  )
}

export default function Tubuh({ item, hidup = true, className = '' }) {
  const t = item.tubuh
  const id = useId().replace(/:/g, '')
  const [dekat, setDekat] = useState(!hidup)
  useEffect(() => {
    if (!hidup) return undefined
    setDekat(false)
    const id = setTimeout(() => setDekat(true), 500)
    return () => clearTimeout(id)
  }, [item.nama, hidup])
  const cx = t.dua ? 100 : t.x
  const skala = dekat ? 0.4 * t.z : 0.26
  const [px, py] = dekat ? [cx, t.y] : [100, 182]
  const titik = t.dua ? [t.x, 200 - t.x] : [t.x]
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {/* dibingkai lingkaran seperti kaca pembesar */}
      <defs>
        <clipPath id={`lensa-${id}`}><circle cx="50" cy="50" r="49" /></clipPath>
        {/* sorotan: di luar bagian yang disebut dibuat gelap, bagian itu sendiri tetap terang (tepinya lembut) */}
        <filter id={`lembut-${id}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={3 / skala} /></filter>
        <mask id={`sorot-${id}`} maskUnits="userSpaceOnUse" x="-600" y="-600" width="1400" height="1600">
          <rect x="-600" y="-600" width="1400" height="1600" fill="#fff" />
          <g filter={`url(#lembut-${id})`}>{titik.map((x, i) => <ellipse key={i} cx={x} cy={t.y} rx={t.rx + 6} ry={t.ry + 6} fill="#000" />)}</g>
        </mask>
      </defs>
      <g clipPath={`url(#lensa-${id})`}>
      <circle cx="50" cy="50" r="49" fill="rgba(255,255,255,.28)" />
      <g style={{ transform: `translate(50px, 50px) scale(${skala}) translate(${-px}px, ${-py}px)`, transition: 'transform .9s cubic-bezier(.3,1.25,.5,1)' }}>
        {t.v === 'dalam' ? <Dalam organ={t.organ} hidup={hidup} /> : <Anak belakang={t.v === 'belakang'} kedip={hidup} />}
        {hidup && (
          <rect x="-600" y="-600" width="1400" height="1600" fill="#0B1030" mask={`url(#sorot-${id})`} pointerEvents="none"
            style={{ opacity: dekat ? 0.62 : 0, transition: 'opacity .7s ease .35s' }} />
        )}
        {titik.map((x, i) => (
          <motion.ellipse key={i} cx={x} cy={t.y} rx={t.rx + 3} ry={t.ry + 3} fill="none" stroke="#FFC93C" strokeWidth="3.5" vectorEffect="non-scaling-stroke"
            style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
            initial={{ opacity: 0 }} animate={hidup ? { opacity: dekat ? [0.95, 0.4, 0.95] : 0, scale: [1, 1.12, 1] } : { opacity: 0.9 }}
            transition={hidup ? { repeat: Infinity, duration: 1.3 } : undefined} />
        ))}
      </g>
      </g>
      <circle cx="50" cy="50" r="48.5" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5" />
    </svg>
  )
}
