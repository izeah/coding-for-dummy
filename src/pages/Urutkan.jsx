import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Burst, GameShell, NUMS, SHAKE, buzz, cheer, ding, pick, say, shuffle } from '../ui.jsx'

const SIZE = [3, 3, 4, 4, 5] // jumlah menara per ronde
const urut = (a) => a.every((v, i) => !i || a[i - 1] < v)
const tukar = (a, i, j) => { const b = [...a]; [b[i], b[j]] = [b[j], b[i]]; return b }

// acak N tinggi berbeda (1..6) sampai syarat ronde terpenuhi
function acak(n, ok) {
  for (;;) {
    const a = shuffle(shuffle([1, 2, 3, 4, 5, 6]).slice(0, n))
    if (!urut(a) && ok(a)) return a
  }
}

// tukar minimal = jumlah menara − jumlah siklus
function minTukar(a) {
  const goal = [...a].sort((x, y) => x - y)
  const seen = new Set()
  let siklus = 0
  a.forEach((_, i) => {
    if (seen.has(i)) return
    siklus++
    for (let j = i; !seen.has(j); j = goal.indexOf(a[j])) seen.add(j)
  })
  return a.length - siklus
}

const inversi = (a) => a.reduce((s, v, i) => s + a.slice(i + 1).filter((w) => w < v).length, 0)

// berapa kali anak menjawab di mode banding (bubble sort, berhenti begitu urut)
function langkahBanding(a) {
  let n = 0
  for (let end = a.length; !urut(a); end--) {
    for (let i = 0; i + 1 < end && !urut(a); i++) {
      n++
      if (a[i] > a[i + 1]) a = tukar(a, i, i + 1)
    }
  }
  return n
}

/* Satu menara: tumpukan balok setinggi nilainya. Bagian luar ikut `layout` supaya pindahnya beranimasi. */
function Menara({ v, sel, onClick, disabled }) {
  const Tag = onClick ? motion.button : motion.div
  return (
    <Tag
      layout
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      {...(onClick && { type: 'button', onClick, disabled, 'aria-pressed': sel })}
      aria-label={`Menara ${v}`}
      className="relative z-10 flex justify-center px-1"
    >
      <motion.div className="grid justify-items-center gap-1.5" animate={{ y: sel ? -14 : 0 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }}>
        <div className={`flex flex-col gap-1 rounded-xl p-1 ${sel ? 'ring-4 ring-sun' : ''}`}>
          {Array.from({ length: v }, (_, j) => (
            <span
              key={j}
              className="block h-[clamp(13px,3.6vw,20px)] w-[clamp(34px,10vw,52px)] rounded-md shadow-[2px_3px_0_rgba(3,5,18,.35)]"
              style={{ background: NUMS[v - 1].color }}
            />
          ))}
        </div>
        <span className="font-display text-[clamp(18px,4.6vw,24px)] font-bold leading-none">{v}</span>
      </motion.div>
    </Tag>
  )
}

function Deret({ arr, pair, done, children }) {
  return (
    <div className="mf-viz relative px-2 pb-3 pt-7 sm:px-4">
      <div className="relative grid items-end" style={{ gridTemplateColumns: `repeat(${arr.length}, minmax(0, 1fr))` }}>
        {pair != null && !done && (
          <motion.div
            className="absolute -inset-y-2 rounded-2xl border-[3px] border-sun bg-cream/[.05]"
            initial={false}
            animate={{ left: `${(pair / arr.length) * 100}%`, width: `${(2 / arr.length) * 100}%` }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            aria-hidden="true"
          />
        )}
        {children}
      </div>
      <div className="mt-3 flex items-center justify-between px-1 text-sm font-bold opacity-60" aria-hidden="true">
        <span>kecil</span>
        <span className="mx-2 h-0.5 flex-1 rounded-full bg-cream/40" />
        <span>➜ besar</span>
      </div>
      <Burst fire={done ? 1 : 0} count={14} radius={160} />
    </div>
  )
}

const Judul = () => (
  <h1 className="text-center font-display text-[clamp(22px,4.6vw,34px)] font-bold leading-tight">
    Urutkan dari <span className="mf-hl">kecil</span> ke besar
  </h1>
)

/* ---------- 1. Tukar sendiri: ketuk dua menara untuk menukar tempatnya ----------
   Butuh 1 · 1 · 2 · 2 · 3 kali tukar. */
function Tukar({ round, onWin }) {
  const [arr, setArr] = useState(() => acak(SIZE[round], (a) => minTukar(a) === [1, 1, 2, 2, 3][round]))
  const [sel, setSel] = useState(null)
  const [n, setN] = useState(0)
  const done = urut(arr)

  useEffect(() => { say('urut-tukar') }, [])

  const ketuk = (i) => {
    if (done) return
    if (sel === null) { setSel(i); ding(0); say(`angka-${arr[i]}`); return }
    if (sel === i) { setSel(null); return }
    const next = tukar(arr, sel, i)
    setArr(next); setSel(null); setN(n + 1); ding(n + 1)
    if (urut(next)) { say(`benar-${pick(3)}`); cheer(); onWin() }
  }

  return (
    <div className="mx-auto grid max-w-[640px] gap-3 md:gap-5">
      <Judul />
      <Deret arr={arr} done={done}>
        {arr.map((v, i) => <Menara key={v} v={v} sel={sel === i} onClick={() => ketuk(i)} disabled={done} />)}
      </Deret>
      <p className="text-center">
        <span className="mf-note text-[20px]">
          {done ? 'sudah urut!' : sel !== null ? 'ketuk satu lagi untuk menukar' : 'ketuk dua menara untuk menukar'}
        </span>
      </p>
    </div>
  )
}

/* ---------- 2. Bandingkan: cara komputer mengurutkan (bubble sort) ----------
   Bandingkan sepasang dari kiri. Kiri lebih besar → tukar, kalau tidak → biarkan. Ujung kanan: mulai lagi dari kiri. */
const PILIH = {
  tukar: { icon: '🔄', label: 'Tukar', tone: 'var(--mf-coral)', aturan: 'kiri lebih besar' },
  biarkan: { icon: '👍', label: 'Biarkan', tone: 'var(--mf-mint)', aturan: 'kiri lebih kecil' },
}

function Banding({ round, onWin }) {
  const [arr, setArr] = useState(() => acak(SIZE[round], (a) => inversi(a) === [1, 2, 2, 3, 3][round] && langkahBanding(a) <= [3, 4, 5, 6, 7][round]))
  const [pos, setPos] = useState({ i: 0, end: SIZE[round] }) // pasangan i & i+1; menara mulai `end` sudah di tempatnya
  const [busy, setBusy] = useState(false)
  const [wrong, setWrong] = useState(null)
  const [n, setN] = useState(0)
  const done = urut(arr)
  const perlu = arr[pos.i] > arr[pos.i + 1] ? 'tukar' : 'biarkan'

  useEffect(() => { say('urut-banding') }, [])

  const jawab = (k) => {
    if (done || busy) return
    if (k !== perlu) { setWrong({ k, n: Math.random() }); buzz(); say('urut-besar-kanan'); return }
    setWrong(null); ding(n); setN(n + 1)
    const next = k === 'tukar' ? tukar(arr, pos.i, pos.i + 1) : arr
    setArr(next)
    if (urut(next)) { say(`urut-${k === 'tukar' ? 'tukar-ya' : 'biarkan'}`, `benar-${pick(3)}`); cheer(); onWin(); return }
    say(`urut-${k === 'tukar' ? 'tukar-ya' : 'biarkan'}`)
    setBusy(true)
    setTimeout(() => {
      setPos(({ i, end }) => (i + 2 < end ? { i: i + 1, end } : { i: 0, end: end - 1 }))
      setBusy(false)
    }, 650)
  }

  return (
    <div className="mx-auto grid max-w-[640px] gap-3 md:gap-5">
      <Judul />
      <Deret arr={arr} pair={pos.i} done={done}>
        {arr.map((v) => <Menara key={v} v={v} />)}
      </Deret>

      <div className="mf-paper grid gap-1 px-3 py-2.5 sm:px-4" aria-label="Aturan">
        <span className="mf-kicker px-2">aturannya</span>
        {Object.entries(PILIH).map(([k, p]) => (
          <motion.div
            key={k}
            className="flex flex-wrap items-center gap-x-2 rounded-xl px-2 py-1 font-display text-[clamp(15px,3.8vw,19px)] font-bold"
            animate={{ backgroundColor: wrong && k === perlu ? 'rgba(255,212,92,.55)' : 'rgba(255,212,92,0)' }}
          >
            <span className="text-ungu-2">kalau</span>
            <span>{p.aturan}</span>
            <span className="text-ungu-2">maka</span>
            <span className="text-2xl leading-none">{p.icon}</span>
            <span>{p.label.toLowerCase()}</span>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {Object.entries(PILIH).map(([k, p]) => (
          <motion.button
            key={wrong?.k === k ? `${k}-${wrong.n}` : k}
            type="button"
            onClick={() => jawab(k)}
            disabled={done || busy}
            aria-label={p.label}
            className="grid min-h-[clamp(84px,22vw,104px)] place-items-center gap-1 rounded-[24px] border-4 bg-cream px-2 py-2 text-ink shadow-[5px_7px_0_rgba(3,5,18,.45)] disabled:opacity-50"
            style={{ borderColor: p.tone }}
            initial={wrong?.k === k ? { opacity: 1, scale: 1 } : false}
            animate={wrong?.k === k ? SHAKE : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            whileHover={done || busy ? undefined : { y: -4 }}
            whileTap={done || busy ? undefined : { scale: 0.9, y: 3 }}
          >
            <span className="text-[clamp(32px,9vw,44px)] leading-none" aria-hidden="true">{p.icon}</span>
            <span className="font-display text-[clamp(15px,3.8vw,18px)] font-bold">{p.label}</span>
          </motion.button>
        ))}
      </div>
      <p className="text-center">
        <span className="mf-note text-[20px]">{done ? 'sudah urut!' : wrong ? 'yang besar pindah ke kanan' : 'bandingkan yang dikotak kuning'}</span>
      </p>
    </div>
  )
}

export default function Urutkan() {
  return (
    <GameShell
      eyebrow="Urutkan · 3–5 tahun"
      modes={[['tukar', 'Tukar sendiri', Tukar], ['banding', 'Bandingkan', Banding]]}
      note={<>
        Mengurutkan (<i>sorting</i>) adalah pekerjaan yang dilakukan komputer setiap saat: daftar lagu, harga termurah, nama A–Z.
        Mode <b>Bandingkan</b> memakai cara komputer yang paling sederhana: lihat dua yang bersebelahan, tukar kalau salah urut,
        geser, ulangi. Di rumah, ajak si kecil menjajarkan sepatu keluarga dari yang paling kecil.
      </>}
    />
  )
}
