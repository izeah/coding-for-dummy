import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Bito, Burst, GameShell, SHAKE, buzz, cheer, ding, pick, say } from '../ui.jsx'

// Aturan = kondisi → aksi. Suara: kalau-<kunci> ("Kalau merah…") lalu maka-<aksi> ("Berhenti!").
const LAMPU = {
  merah: { cond: '🔴', act: '✋', actLabel: 'Berhenti', aksi: 'berhenti', tone: 'var(--mf-coral)', move: false },
  kuning: { cond: '🟡', act: '🐢', actLabel: 'Pelan-pelan', aksi: 'pelan', tone: 'var(--mf-sun)', move: true },
  hijau: { cond: '🟢', act: '👣', actLabel: 'Jalan', aksi: 'jalan', tone: 'var(--mf-mint)', move: true },
}
const CUACA = {
  panas: { cond: '☀️', act: '🧢', actLabel: 'Pakai topi', aksi: 'topi', tone: 'var(--mf-sun)' },
  hujan: { cond: '🌧️', act: '☂️', actLabel: 'Pakai payung', aksi: 'payung', tone: 'var(--mf-mint)' },
  malam: { cond: '🌙', act: '🛏️', actLabel: 'Tidur', aksi: 'tidur', tone: 'var(--mf-ungu)' },
}

/* Lampu: Bito perlu 3 langkah ke rumah. Lampu merah diselipkan di antaranya (tidak pernah di akhir,
   tidak pernah dua kali berturut, supaya lampunya selalu berganti tiap langkah).
   Ronde 1–2: 1 merah · ronde 3: 2 merah · ronde 4–5: 2 merah + 1 kuning. */
function lampuRound(round) {
  const seq = ['hijau', 'hijau', 'hijau']
  if (round >= 3) seq[pick(3) - 1] = 'kuning'
  for (let r = 0; r < (round < 2 ? 1 : 2); r++) {
    const spots = seq.flatMap((k, j) => (k !== 'merah' && seq[j - 1] !== 'merah' ? [j] : []))
    seq.splice(spots[pick(spots.length) - 1], 0, 'merah')
  }
  return { keys: round >= 3 ? ['merah', 'kuning', 'hijau'] : ['merah', 'hijau'], seq }
}

/* Cuaca: 3 kejadian berturut-turut, tidak sama dua kali berturut. Ronde 3–5 ditambah malam. */
function cuacaRound(round) {
  const keys = round < 2 ? ['panas', 'hujan'] : ['panas', 'hujan', 'malam']
  const seq = []
  while (seq.length < 3) {
    const k = keys[pick(keys.length) - 1]
    if (k !== seq.at(-1)) seq.push(k)
  }
  return { keys, seq }
}

/* ---------- Pemandangan ---------- */
function JalanScene({ q, i, got, done }) {
  const answered = q.seq.slice(0, got ? i + 1 : i)
  const pos = answered.filter((k) => LAMPU[k].move).length // 0..3 langkah
  const light = done ? 'hijau' : q.seq[i]
  return (
    <div className="mf-viz relative flex h-[clamp(124px,30vw,164px)] items-end gap-3 px-3 pb-4 pt-3 sm:gap-5 sm:px-5">
      <div className="grid gap-1 self-center rounded-2xl bg-deep p-1.5 shadow-mf" aria-label={`Lampu ${light}`}>
        {['merah', 'kuning', 'hijau'].map((c) => (
          <motion.span
            key={c}
            className="block text-[clamp(22px,6vw,30px)] leading-none"
            animate={{ opacity: c === light ? 1 : 0.15, scale: c === light ? [1, 1.15, 1] : 0.9 }}
            transition={c === light ? { scale: { repeat: Infinity, duration: 1 } } : { duration: 0.2 }}
          >
            {LAMPU[c].cond}
          </motion.span>
        ))}
      </div>
      <div className="relative h-[clamp(64px,16vw,84px)] flex-1">
        <div className="absolute inset-x-0 bottom-0 h-3 rounded-full bg-cream/15" />
        <span className="absolute bottom-1 right-0 text-[clamp(34px,9vw,48px)] leading-none" aria-hidden="true">🏠</span>
        <motion.div
          className="absolute bottom-2 w-[clamp(48px,13vw,64px)]"
          initial={false}
          animate={{ left: `${pos * 25}%` }}
          transition={{ type: 'spring', stiffness: q.seq[i] === 'kuning' ? 60 : 140, damping: 18 }}
          aria-label={`Bito sudah ${pos} langkah dari 3`}
        >
          <Bito size="100%" happy={done} />
        </motion.div>
      </div>
    </div>
  )
}

function CuacaScene({ q, i, got, done }) {
  const k = done ? q.seq.at(-1) : q.seq[i]
  const r = CUACA[k]
  return (
    <div className="mf-viz relative flex h-[clamp(124px,30vw,164px)] items-center justify-around px-4" aria-label={`Cuaca: ${k}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={`${k}-${i}`}
          className="block text-[clamp(60px,16vw,88px)] leading-none"
          initial={{ scale: 0, rotate: -40 }}
          animate={{ scale: 1, rotate: k === 'panas' ? [0, 12, 0] : 0, y: k === 'malam' ? [0, -6, 0] : 0 }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{ scale: { type: 'spring', stiffness: 300, damping: 16 }, rotate: { repeat: Infinity, duration: 3 }, y: { repeat: Infinity, duration: 2.4 } }}
        >
          {r.cond}
        </motion.span>
      </AnimatePresence>
      <div className="relative w-[clamp(72px,19vw,100px)]">
        <Bito size="100%" happy={got || done} />
        <AnimatePresence>
          {(got || done) && (
            <motion.span
              key={`${k}-${i}-act`}
              className="absolute -right-3 -top-4 text-[clamp(34px,9vw,46px)] leading-none"
              initial={{ scale: 0, y: -24, rotate: -30 }}
              animate={{ scale: 1, y: 0, rotate: 0 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 14 }}
            >
              {r.act}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

/* ---------- Mesin aturan (dipakai dua mode) ---------- */
function Aturan({ round, onWin, rules, make, intro, title, Scene }) {
  const [q] = useState(() => make(round))
  const [i, setI] = useState(0)
  const [got, setGot] = useState(false) // langkah ini sudah benar, menunggu langkah berikut
  const [wrong, setWrong] = useState(null)
  const cur = q.seq[i]
  const done = i >= q.seq.length

  useEffect(() => { say(...intro(q), `kalau-${q.seq[0]}`) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (k) => {
    if (got || done) return
    if (k !== cur) {
      setWrong({ k, t: Math.random() })
      buzz()
      say(`kalau-${cur}`) // ulangi kondisinya sebagai petunjuk
      return
    }
    setWrong(null)
    setGot(true)
    ding(i)
    const last = i + 1 === q.seq.length
    if (last) { say(`maka-${rules[k].aksi}`, `benar-${pick(3)}`); cheer() } else say(`maka-${rules[k].aksi}`, `kalau-${q.seq[i + 1]}`)
    setTimeout(() => {
      setI((v) => v + 1)
      setGot(false)
      if (last) onWin()
    }, 1100)
  }

  return (
    <div className="mx-auto grid max-w-[640px] gap-3 md:gap-5">
      <h1 className="text-center font-display text-[clamp(22px,4.6vw,34px)] font-bold leading-tight">{title}</h1>
      <div className="relative">
        <Scene q={q} i={i} got={got} done={done} />
        <Burst fire={done ? 1 : 0} count={14} radius={160} />
      </div>

      {/* kartu aturan, ditulis mirip baris kode */}
      <div className="mf-paper grid gap-1 px-3 py-2.5 sm:px-4" aria-label="Aturan">
        <span className="mf-kicker px-2">aturannya</span>
        {q.keys.map((k) => (
          <motion.div
            key={k}
            className="flex flex-wrap items-center gap-x-2 rounded-xl px-2 py-1 font-display text-[clamp(15px,3.8vw,19px)] font-bold"
            animate={{ backgroundColor: wrong && k === cur ? 'rgba(255,212,92,.55)' : 'rgba(255,212,92,0)' }}
          >
            <span className="text-ungu-2">kalau</span>
            <span className="text-2xl leading-none">{rules[k].cond}</span>
            <span className="text-ungu-2">maka</span>
            <span className="text-2xl leading-none">{rules[k].act}</span>
            <span>{rules[k].actLabel.toLowerCase()}</span>
          </motion.div>
        ))}
      </div>

      <div className={`grid gap-3 ${q.keys.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {q.keys.map((k) => (
          <motion.button
            key={wrong?.k === k ? `${k}-${wrong.t}` : k}
            type="button"
            onClick={() => choose(k)}
            disabled={done}
            aria-label={rules[k].actLabel}
            className="grid min-h-[clamp(88px,23vw,112px)] place-items-center gap-1 rounded-[24px] border-4 bg-cream px-2 py-2 text-ink shadow-[5px_7px_0_rgba(3,5,18,.45)] disabled:opacity-50"
            style={{ borderColor: rules[k].tone }}
            initial={wrong?.k === k ? { opacity: 1, scale: 1 } : false}
            animate={wrong?.k === k ? SHAKE : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            whileHover={done ? undefined : { y: -4 }}
            whileTap={done ? undefined : { scale: 0.92, y: 3 }}
          >
            <span className="text-[clamp(34px,9vw,46px)] leading-none" aria-hidden="true">{rules[k].act}</span>
            <span className="font-display text-[clamp(14px,3.6vw,17px)] font-bold leading-tight">{rules[k].actLabel}</span>
          </motion.button>
        ))}
      </div>
      <p className="text-center">
        <span className="mf-note text-[20px]">{done ? 'semua aturan diikuti!' : got ? 'betul!' : wrong ? 'lihat aturannya lagi, ya' : 'lihat, lalu pilih'}</span>
      </p>
    </div>
  )
}

const Lampu = (p) => <Aturan {...p} rules={LAMPU} make={lampuRound} intro={(q) => (q.keys.includes('kuning') ? ['kalau-lampu', 'kalau-kuning', 'maka-pelan'] : ['kalau-lampu'])} title={<>Bito mau pulang ke <span className="mf-hl">🏠</span></>} Scene={JalanScene} />
const Cuaca = (p) => <Aturan {...p} rules={CUACA} make={cuacaRound} intro={() => ['kalau-cuaca']} title={<>Bito harus <span className="mf-hl">pakai apa</span>?</>} Scene={CuacaScene} />

export default function Kalau() {
  return (
    <GameShell
      eyebrow="Kalau… maka… · 3–5 tahun"
      modes={[['lampu', 'Lampu jalan', Lampu], ['cuaca', 'Cuaca', Cuaca]]}
      note={<>
        <b>Kalau… maka…</b> adalah cara program mengambil keputusan: <i>kalau</i> sesuatu terjadi, <i>maka</i> lakukan ini.
        Di kode namanya <i>if</i>. Ajak si kecil membuat aturan sendiri di rumah: "kalau mainannya sudah selesai, maka masuk kotak."
      </>}
    />
  )
}
