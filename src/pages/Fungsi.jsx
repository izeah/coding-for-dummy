import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { GameShell, pick, say, sfx, shuffle } from '../ui.jsx'
import { sleep } from './Robot.jsx'
import { GERAK, Panggung, TombolGerak, acakGerak, tombolGerak } from './Ulang.jsx'

const F = 'andalan' // baris program yang memanggil gerakan andalan
const NAMA = 'joget bito'

/* Randomizer: isi andalan (2 gerakan, ronde 3 & 5: 3), gerakan sisipan, bentuk program, tombol pengecoh, dan warna panggung
   diacak tiap ronde. Bentuk program diambil acak dari kumpulan pola sesuai tingkat ronde:
   ronde awal cukup [andalan, andalan], ronde belakang ada gerakan biasa di antara panggilan atau tiga kali panggilan. */
const POLA = [
  [[F, F], [F, F]],
  [[F, 'x', F], [F, F, 'x'], ['x', F, F]],
  [[F, F], [F, 'x', F]],
  [['x', F, F], [F, 'x', F], [F, F, F]],
  [[F, 'x', F], ['x', F, 'x', F], [F, F, 'x']],
]
function makeRound(round) {
  const def = acakGerak(round === 2 || round === 4 ? 3 : 2, round)
  const x = acakGerak(1, round)[0]
  const pola = POLA[round][pick(POLA[round].length) - 1]
  const prog = pola.map((k) => (k === 'x' ? x : k))
  const keys = tombolGerak([...def, x], Math.max(3, Math.min(4, new Set([...def, x]).size + 1)))
  return { def, prog, keys }
}

/* Program diratakan jadi daftar gerakan. Tiap langkah tahu baris program (line) dan baris isi andalan (inner, -1 = bukan panggilan). */
const flatten = (prog, def) => prog.flatMap((k, line) => (k === F ? def.map((m, inner) => ({ line, inner, m })) : [{ line, inner: -1, m: k }]))

function Baris({ on, children, className = '' }) {
  return (
    <motion.div
      className={`flex items-center gap-1.5 rounded-xl px-1.5 py-0.5 font-display text-[clamp(14px,3.8vw,19px)] font-bold ${className}`}
      animate={{ backgroundColor: on ? 'rgba(255,212,92,.6)' : 'rgba(255,212,92,0)' }}
    >
      {children}
    </motion.div>
  )
}

/* Dua kartu berdampingan: isi gerakan andalan (kiri) dan program yang memanggilnya (kanan) */
function Kartu({ def, slots = def.length, prog, cur }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="mf-paper grid content-start gap-1 px-2.5 py-2 sm:px-3.5" aria-label={`Isi ${NAMA}: ${def.map((m) => GERAK[m].label).join(', ') || 'kosong'}`}>
        <span className="mf-kicker px-1.5">⭐ {NAMA}</span>
        <div className="grid gap-1 border-l-4 border-ungu-2/50 pl-1.5">
          {Array.from({ length: slots }, (_, j) => (def[j] ? (
            <Baris key={j} on={cur?.inner === j}>
              <span className="text-xl leading-none" aria-hidden="true">{GERAK[def[j]].emoji}</span>
              {GERAK[def[j]].label.toLowerCase()}
            </Baris>
          ) : (
            <Baris key={j} className="border-2 border-dashed border-ink/20 text-ink/35">?</Baris>
          )))}
        </div>
      </div>
      <div className="mf-paper grid content-start gap-1 px-2.5 py-2 sm:px-3.5" aria-label="Program">
        <span className="mf-kicker px-1.5">program</span>
        {prog.map((k, line) => (
          <Baris key={line} on={cur?.line === line}>
            {k === F ? (
              <><span className="text-xl leading-none" aria-hidden="true">⭐</span><span className="text-ungu-2">{NAMA}</span></>
            ) : (
              <><span className="text-xl leading-none" aria-hidden="true">{GERAK[k].emoji}</span>{GERAK[k].label.toLowerCase()}</>
            )}
          </Baris>
        ))}
      </div>
    </div>
  )
}

const Judul = () => (
  <h1 className="text-center font-display text-[clamp(22px,4.6vw,34px)] font-bold leading-tight">
    Gerakan <span className="mf-hl">andalan</span> Bito
  </h1>
)

/* ---------- 1. Ikuti program: anak menjalankan program yang memanggil andalan ---------- */
function Ikut({ round, onWin }) {
  const [q] = useState(() => makeRound(round))
  const [steps] = useState(() => flatten(q.prog, q.def))
  const [t, setT] = useState(0)
  const [wrong, setWrong] = useState(null)
  const done = t >= steps.length
  const cur = steps[t]

  useEffect(() => { say('fungsi-ikut') }, [])

  const tap = (k) => {
    if (done) return
    if (k !== cur.m) { setWrong({ k, n: Math.random() }); sfx('salah'); say(`gerak-${cur.m}`); return }
    setWrong(null)
    sfx('benar', t)
    setT(t + 1)
    if (t + 1 === steps.length) { say(`gerak-${k}`, `benar-${pick(3)}`); onWin() } else say(`gerak-${k}`)
  }

  return (
    <div className="mx-auto grid max-w-[640px] gap-3 md:gap-5">
      <Judul />
      <Panggung t={t} last={t > 0 ? steps[t - 1].m : null} done={done} />
      <Kartu def={q.def} prog={q.prog} cur={done ? null : cur} />
      <TombolGerak keys={q.keys} onTap={tap} wrong={wrong} disabled={done} />
      <p className="text-center">
        <span className="mf-note text-[20px]">{done ? 'jogetnya selesai!' : wrong ? 'lihat kartunya lagi, ya' : cur.inner >= 0 ? `sekarang isi ${NAMA}` : 'ikuti programnya'}</span>
      </p>
    </div>
  )
}

/* ---------- 2. Buat andalanmu: anak mengisi andalan sendiri, lalu programnya dijalankan ---------- */
function Buat({ round, onWin }) {
  const [q] = useState(() => makeRound(round))
  const slots = q.def.length
  const [def, setDef] = useState([])
  const [anim, setAnim] = useState({ t: 0, last: null })
  const [cur, setCur] = useState(null) // langkah yang sedang dijalankan
  const [done, setDone] = useState(false)
  const alive = useRef(true)
  const running = cur !== null || done
  const full = def.length === slots

  useEffect(() => {
    alive.current = true // StrictMode memasang efek dua kali, jadi set ulang di sini
    say('fungsi-buat')
    return () => { alive.current = false }
  }, [])

  const tambah = (k) => {
    if (running || full) return
    setDef((d) => (d.length >= slots ? d : [...d, k]))
    setAnim((a) => ({ t: a.t + 1, last: k })) // Bito mencoba gerakannya
    sfx('benar', def.length)
    say(`gerak-${k}`)
  }

  const joget = async () => {
    if (running || !full) return
    const steps = flatten(q.prog, def)
    for (let i = 0; i < steps.length; i++) {
      setCur(steps[i])
      setAnim((a) => ({ t: a.t + 1, last: steps[i].m }))
      sfx('benar', i)
      say(`gerak-${steps[i].m}`)
      await sleep(1100) // cukup waktu untuk Bito 3D menyelesaikan gerakannya
      if (!alive.current) return
    }
    setCur(null); setDone(true)
    say(`benar-${pick(3)}`); onWin()
  }

  return (
    <div className="mx-auto grid max-w-[640px] gap-3 md:gap-5">
      <Judul />
      <Panggung t={anim.t} last={anim.last} done={done} />
      <Kartu def={def} slots={slots} prog={q.prog} cur={cur} />
      <TombolGerak keys={q.keys} onTap={tambah} disabled={running || full} />
      <div className="flex items-center justify-center gap-3">
        <button className="mf-btn mf-btn--md mf-btn--dashed px-4" type="button" onClick={() => setDef((d) => d.slice(0, -1))} disabled={running || !def.length}>⌫ Hapus</button>
        <motion.button
          className="mf-btn mf-btn--md px-6"
          type="button"
          onClick={joget}
          disabled={running || !full}
          animate={full && !running ? { scale: [1, 1.08, 1] } : { scale: 1 }}
          transition={full && !running ? { repeat: Infinity, duration: 1.2 } : undefined}
        >
          ▶ Joget!
        </motion.button>
      </div>
    </div>
  )
}

export default function Fungsi() {
  return (
    <GameShell
      eyebrow="Gerakan andalan · 4–5 tahun"
      modes={[['ikut', 'Ikuti program', Ikut], ['buat', 'Buat andalanmu', Buat]]}
      note={<>
        <b>Gerakan andalan</b> adalah versi mainan dari <i>fungsi</i>: beberapa perintah dikumpulkan lalu diberi satu nama.
        Setelah itu cukup panggil namanya, berapa kali pun. Di rumah, coba buat "gerakan pagi" bareng si kecil: cuci muka,
        gosok gigi, pakai baju. Lalu cukup bilang, "ayo, gerakan pagi!"
      </>}
    />
  )
}
