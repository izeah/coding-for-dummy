import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { GameShell, buzz, cheer, ding, pick, say, shuffle } from '../ui.jsx'
import { sleep } from './Robot.jsx'
import { NumBtn } from './Ulang.jsx'

const BENDA = [
  { emoji: '🍎', label: 'apel' },
  { emoji: '⭐', label: 'bintang' },
  { emoji: '🐟', label: 'ikan' },
  { emoji: '🎈', label: 'balon' },
  { emoji: '🍓', label: 'stroberi' },
]
const OP = {
  '+': { icon: '➕', label: 'tambah 1', suara: 'kotak-tambah', d: 1 },
  '-': { icon: '➖', label: 'ambil 1', suara: 'kotak-ambil', d: -1 },
}
const MAKS = 9

/* Kotak berlabel = variabel. Labelnya "apel = 3"; isinya benda yang bisa dihitung. */
function Kotak({ benda, isi, nilai }) {
  return (
    <div className="mf-viz relative px-3 pb-4 pt-7" aria-label={`Kotak ${benda.label}, isinya ${isi}`}>
      <div className="absolute inset-x-0 top-2 z-10 flex justify-center">
        <motion.span
          key={nilai}
          className="whitespace-nowrap rounded-full bg-sun px-4 py-1 font-display text-[clamp(17px,4.4vw,22px)] font-bold text-ink shadow-[3px_4px_0_rgba(3,5,18,.4)]"
          initial={{ scale: 0.6, rotate: -6 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 16 }}
        >
          {benda.emoji} {benda.label} = {nilai}
        </motion.span>
      </div>
      <div className="mx-auto mt-3 flex min-h-[clamp(72px,19vw,104px)] max-w-[360px] flex-wrap content-center items-center justify-center gap-1.5 rounded-[22px] border-4 border-sun/70 bg-cream/[.06] px-3 py-3 text-[clamp(30px,8vw,44px)] leading-none">
        <AnimatePresence>
          {Array.from({ length: isi }, (_, i) => (
            <motion.span
              key={i}
              initial={{ y: -70, opacity: 0, scale: 0.4 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -70, opacity: 0, scale: 0.4 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18 }}
            >
              {benda.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
        {isi === 0 && <span className="font-display text-base font-bold opacity-50">kosong</span>}
      </div>
    </div>
  )
}

/* ---------- 1. Berapa isinya? Program mengubah isi kotak, anak menebak nilainya ---------- */
const OPS = [['+'], ['+'], ['-'], ['+', '+'], ['+', '-', '+']]

function tebakRound(round) {
  const ops = OPS[round]
  const awal = [1, 2, 3, 1, 2][round] + pick(2) - 1
  const akhir = ops.reduce((v, o) => v + OP[o].d, awal)
  const lain = shuffle([akhir - 2, akhir - 1, akhir + 1, akhir + 2].filter((n) => n >= 1 && n <= MAKS)).slice(0, 2)
  return { benda: BENDA[round], ops, awal, akhir, opts: [akhir, ...lain].sort((a, b) => a - b) }
}

function Tebak({ round, onWin }) {
  const [q] = useState(() => tebakRound(round))
  const [isi, setIsi] = useState(q.awal)
  const [at, setAt] = useState(-1) // baris program yang sedang jalan
  const [fase, setFase] = useState('siap') // siap → jalan → tanya → menang
  const [tried, setTried] = useState([])
  const [wrong, setWrong] = useState(null)
  const alive = useRef(true)

  // program langsung jalan: tiap baris mengubah isi kotak
  useEffect(() => {
    alive.current = true // StrictMode memasang efek dua kali, jadi set ulang di sini
    ;(async () => {
      await sleep(1200)
      if (!alive.current) return
      setFase('jalan')
      let v = q.awal
      for (let i = 0; i < q.ops.length; i++) {
        setAt(i)
        v += OP[q.ops[i]].d
        setIsi(v); ding(i); say(OP[q.ops[i]].suara)
        await sleep(1300)
        if (!alive.current) return
      }
      setAt(-1); setFase('tanya'); say('kotak-berapa')
    })()
    return () => { alive.current = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const jawab = (k) => {
    if (fase !== 'tanya' || tried.includes(k)) return
    if (k !== q.akhir) {
      setTried((t) => [...t, k]); setWrong({ k, n: Math.random() }); buzz(); say(`salah-${pick(2)}`)
      return
    }
    setFase('menang'); say(`angka-${k}`, `benar-${pick(3)}`); cheer(); onWin()
  }

  return (
    <div className="mx-auto grid max-w-[640px] gap-3 md:gap-5">
      <h1 className="text-center font-display text-[clamp(22px,4.6vw,34px)] font-bold leading-tight">
        Isi kotak <span className="mf-hl">{q.benda.label}</span> ada berapa?
      </h1>
      <Kotak benda={q.benda} isi={isi} nilai={fase === 'siap' ? q.awal : fase === 'menang' ? q.akhir : '?'} />

      <div className="mf-paper grid gap-1 px-3 py-2.5 sm:px-4" aria-label={`Program: ${q.ops.map((o) => OP[o].label).join(', ')}`}>
        <span className="mf-kicker px-2">program</span>
        {q.ops.map((o, i) => (
          <motion.div
            key={i}
            className="flex items-center gap-2 rounded-xl px-2 py-0.5 font-display text-[clamp(16px,4vw,20px)] font-bold"
            animate={{ backgroundColor: at === i ? 'rgba(255,212,92,.6)' : 'rgba(255,212,92,0)' }}
          >
            <span className="text-xl leading-none" aria-hidden="true">{OP[o].icon}</span>
            {OP[o].label}
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        {q.opts.map((k) => (
          <NumBtn
            key={k}
            k={k}
            onClick={() => jawab(k)}
            disabled={fase !== 'tanya' || tried.includes(k)}
            dim={fase === 'siap' || fase === 'jalan' || tried.includes(k) || (fase === 'menang' && k !== q.akhir)}
            chosen={fase === 'menang' && k === q.akhir}
            wrong={wrong?.k === k ? wrong.n : null}
          />
        ))}
      </div>
      <p className="text-center">
        <span className="mf-note text-[20px]">
          {fase === 'menang' ? `betul, isinya ${q.akhir}!` : fase === 'tanya' ? (wrong ? 'hitung lagi, ya' : 'isinya sekarang berapa?') : 'lihat kotaknya…'}
        </span>
      </p>
    </div>
  )
}

/* ---------- 2. Ubah isinya: anak menyusun tambah/ambil sampai nilainya pas ---------- */
const JADI = [[1, 3], [2, 4], [4, 2], [1, 5], [6, 3]] // [awal, tujuan]

function Jadi({ round, onWin }) {
  const [q] = useState(() => {
    const geser = round < 3 ? pick(2) - 1 : 0
    return { benda: BENDA[round], awal: JADI[round][0] + geser, target: JADI[round][1] + geser }
  })
  const [isi, setIsi] = useState(q.awal)
  const [prog, setProg] = useState([])
  const won = isi === q.target && prog.length > 0

  useEffect(() => { say('kotak-jadikan', `angka-${q.target}`) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const ubah = (o) => {
    if (won) return
    const v = isi + OP[o].d
    if (v < 0 || v > MAKS) return
    setIsi(v)
    setProg((p) => [...p, o])
    ding(Math.max(v - 1, 0))
    if (v === q.target) { say(`angka-${v}`, `benar-${pick(3)}`); cheer(); onWin() } else say(`angka-${v}`)
  }

  return (
    <div className="mx-auto grid max-w-[640px] gap-3 md:gap-5">
      <h1 className="text-center font-display text-[clamp(22px,4.6vw,34px)] font-bold leading-tight">
        Buat isinya jadi <span className="mf-hl">{q.target}</span>
      </h1>
      <div className="flex justify-center">
        <span className="flex items-center gap-2 rounded-full bg-cream/10 px-4 py-1.5 font-display font-bold" aria-label={`Tujuan: ${q.target}`}>
          🎯 tujuan
          <span className="flex gap-1" aria-hidden="true">
            {Array.from({ length: q.target }, (_, j) => <span key={j} className="size-2.5 rounded-full bg-sun" />)}
          </span>
        </span>
      </div>
      <Kotak benda={q.benda} isi={isi} nilai={isi} />

      <div className="mf-paper flex min-h-14 flex-wrap items-center gap-1.5 px-3 py-2.5 sm:px-4" aria-label={`Program: ${prog.map((o) => OP[o].label).join(', ') || 'kosong'}`}>
        <span className="mf-kicker mr-1 px-1">program</span>
        {prog.length === 0 && <span className="text-sm font-bold opacity-50">belum ada perintah</span>}
        {prog.map((o, i) => (
          <motion.span key={i} className="text-xl leading-none" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} aria-hidden="true">
            {OP[o].icon}
          </motion.span>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {['+', '-'].map((o) => {
          const off = won || isi + OP[o].d < 0 || isi + OP[o].d > MAKS
          return (
            <motion.button
              key={o}
              type="button"
              onClick={() => ubah(o)}
              disabled={off}
              aria-label={OP[o].label}
              className="grid min-h-[clamp(76px,20vw,96px)] place-items-center gap-1 rounded-[24px] border-4 bg-cream px-2 py-2 text-ink shadow-[5px_7px_0_rgba(3,5,18,.45)] disabled:opacity-40"
              style={{ borderColor: o === '+' ? 'var(--mf-mint)' : 'var(--mf-coral)' }}
              whileHover={off ? undefined : { y: -4 }}
              whileTap={off ? undefined : { scale: 0.9, y: 3 }}
            >
              <span className="text-[clamp(28px,8vw,40px)] leading-none" aria-hidden="true">{OP[o].icon}</span>
              <span className="font-display text-[clamp(15px,3.8vw,18px)] font-bold">{OP[o].label}</span>
            </motion.button>
          )
        })}
      </div>
      <p className="text-center">
        <span className="mf-note text-[20px]">{won ? 'pas sekali!' : isi > q.target && prog.length ? 'kebanyakan, ambil lagi' : 'tambah atau ambil?'}</span>
      </p>
    </div>
  )
}

export default function KotakAjaib() {
  return (
    <GameShell
      eyebrow="Kotak ajaib · 3–5 tahun"
      modes={[['tebak', 'Berapa isinya?', Tebak], ['jadi', 'Ubah isinya', Jadi]]}
      note={<>
        Kotak berlabel ini adalah <b>variabel</b>: tempat menyimpan satu nilai yang bisa berubah. Labelnya tetap ("apel"),
        isinya bisa ditambah atau diambil. Main di rumah: siapkan wadah bertuliskan "kue", isi dua, lalu tanya,
        "kalau tambah satu, jadi berapa?"
      </>}
    />
  )
}
