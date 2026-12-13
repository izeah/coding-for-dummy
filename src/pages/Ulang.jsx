import { AnimatePresence, motion } from 'framer-motion'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Bito, Burst, GameShell, SHAKE, pick, say, sfx, shuffle, teks } from '../ui.jsx'
import { BENDA, kode } from '../kata/index.js'

const Bito3D = lazy(() => import('../three/Bito3D.jsx')) // Three.js hanya dimuat di halaman yang memakai panggung

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Gerakan joget. Suara: gerak-<kunci> ("Tepuk!"). Bito 3D memeragakan tiap gerakan sungguhan (lihat three/Bito3D.jsx).
// Dipakai juga di Gerakan andalan. Gerakan baru (putar, lambai, goyang, jongkok) belum punya rekaman: diucapkan suara perangkat.
export const GERAK = {
  tepuk: { emoji: '👏', label: 'Tepuk', tone: 'var(--mf-sun)' },
  hentak: { emoji: '🦶', label: 'Hentak', tone: 'var(--mf-coral)' },
  lompat: { emoji: '🦘', label: 'Lompat', tone: 'var(--mf-mint)' },
  putar: { emoji: '🌀', label: 'Putar', tone: 'var(--mf-ungu)' },
  lambai: { emoji: '👋', label: 'Lambai', tone: 'var(--mf-blush)' },
  goyang: { emoji: '💃', label: 'Goyang', tone: 'var(--mf-sun)' },
  jongkok: { emoji: '🧎', label: 'Jongkok', tone: 'var(--mf-mint)' },
}
teks({ 'gerak-putar': 'Putar!', 'gerak-lambai': 'Lambai!', 'gerak-goyang': 'Goyang!', 'gerak-jongkok': 'Jongkok!' })
const DASAR = ['tepuk', 'hentak', 'lompat'] // gerakan inti yang sudah punya rekaman suara
// pilih n gerakan acak; ronde awal hanya dari gerakan inti, ronde belakang boleh gerakan baru
export const acakGerak = (n, round = 4) => shuffle(round < 2 ? DASAR : Object.keys(GERAK)).slice(0, n)
// tombol: gerakan yang dipakai + pengecoh acak sampai `n` tombol, urutannya mengikuti GERAK supaya tidak melompat-lompat
export const tombolGerak = (pakai, n) => {
  const set = new Set(pakai)
  for (const k of shuffle(Object.keys(GERAK))) { if (set.size >= n) break; set.add(k) }
  return Object.keys(GERAK).filter((k) => set.has(k))
}

const PANGGUNG = [0x26356e, 0x6b4ee6, 0x1b2346, 0xc94a36] // warna lantai panggung, diacak tiap ronde

/* Kotak angka di kartu "ulangi … kali": kosong (?) sampai angkanya dipilih */
function Slot({ n }) {
  return n ? (
    <motion.span
      key={n}
      className="grid h-10 min-w-10 place-items-center rounded-xl bg-sun px-2 text-ink shadow-[2px_3px_0_rgba(3,5,18,.35)]"
      initial={{ scale: 0, rotate: -20 }}
      animate={{ scale: 1, rotate: 0 }}
    >
      {n}
    </motion.span>
  ) : (
    <span className="grid h-10 min-w-10 place-items-center rounded-xl border-2 border-dashed border-ink/25 px-2 text-ink/40">?</span>
  )
}

/* Kartu loop, ditulis mirip blok kode. `at` = baris isi yang sedang jalan, `done` = putaran yang sudah selesai. */
function LoopCard({ count, body, at = -1, done = 0 }) {
  return (
    <div className="mf-paper grid gap-1.5 px-3 py-2.5 sm:px-4" aria-label={`Program: ulangi ${count ?? 'berapa'} kali ${body.map((g) => g.label).join(', ')}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-[clamp(17px,4.4vw,22px)] font-bold">
        <span className="text-2xl leading-none" aria-hidden="true">🔁</span>
        <span className="text-ungu-2">ulangi</span>
        <Slot n={count} />
        <span className="text-ungu-2">kali</span>
        {count > 0 && (
          <span className="ml-auto flex gap-1.5" aria-label={`${done} dari ${count} putaran`}>
            {Array.from({ length: count }, (_, k) => (
              <motion.span
                key={k}
                className="block size-3.5 rounded-full border-2 border-ungu-2"
                animate={{ backgroundColor: k < done ? 'rgba(107,78,230,1)' : 'rgba(107,78,230,0)', scale: k < done ? 1.15 : 1 }}
              />
            ))}
          </span>
        )}
      </div>
      <div className="ml-3 grid gap-1 border-l-4 border-ungu-2/50 pl-2.5">
        {body.map((g, j) => (
          <motion.div
            key={j}
            className="flex items-center gap-2 rounded-xl px-2 py-0.5 font-display text-[clamp(16px,4vw,20px)] font-bold"
            animate={{ backgroundColor: j === at ? 'rgba(255,212,92,.6)' : 'rgba(255,212,92,0)' }}
          >
            <span className="text-2xl leading-none" aria-hidden="true">{g.emoji}</span>
            {g.label.toLowerCase()}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

/* Panggung joget: Bito 3D memeragakan gerakan `last` tiap `t` berganti. Nama gerakannya muncul sebagai label.
   Tanpa WebGL (atau selagi Three.js dimuat) yang tampil Bito 2D. */
export function Panggung({ t, last, done, h = 'h-[clamp(210px,54vw,300px)]' }) {
  const [warna] = useState(() => PANGGUNG[pick(PANGGUNG.length) - 1])
  const datar = (
    <div className="absolute inset-0 grid place-items-center">
      <motion.div key={t} className="w-[clamp(64px,17vw,96px)]" animate={last ? { y: [0, -24, 0] } : undefined} transition={{ duration: 0.45 }}>
        <Bito size="100%" happy={t > 0} />
      </motion.div>
    </div>
  )
  return (
    <div className={`mf-viz relative overflow-hidden ${h}`} aria-label={last ? `Bito ${GERAK[last].label.toLowerCase()}` : 'Bito siap joget'}>
      <Suspense fallback={datar}>
        <Bito3D cue={{ k: last, t }} senang={done} warna={warna} className="absolute inset-0" fallback={datar} />
      </Suspense>
      <AnimatePresence>
        {last && (
          <motion.span
            key={t}
            className="mf-bubble pointer-events-none absolute left-3 top-3 font-display text-[clamp(16px,4.4vw,22px)] font-bold"
            initial={{ scale: 0, opacity: 0, rotate: -20 }}
            animate={{ scale: 1, opacity: 1, rotate: -4 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 16 }}
            aria-hidden="true"
          >
            {GERAK[last].label}!
          </motion.span>
        )}
      </AnimatePresence>
      <Burst fire={done ? 1 : 0} count={14} radius={160} />
    </div>
  )
}

/* Tombol tepuk / hentak / lompat. `wrong` = { k, n } membuat tombol itu bergoyang. */
export function TombolGerak({ keys, onTap, wrong, disabled }) {
  return (
    <div className={`grid gap-3 ${keys.length === 3 ? 'grid-cols-3' : keys.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2'}`}>
      {keys.map((k) => (
        <motion.button
          key={wrong?.k === k ? `${k}-${wrong.n}` : k}
          type="button"
          onClick={() => onTap(k)}
          disabled={disabled}
          aria-label={GERAK[k].label}
          className="grid min-h-[clamp(84px,22vw,108px)] place-items-center gap-1 rounded-[24px] border-4 bg-cream px-2 py-2 text-ink shadow-[5px_7px_0_rgba(3,5,18,.45)] disabled:opacity-50"
          style={{ borderColor: GERAK[k].tone }}
          initial={wrong?.k === k ? { opacity: 1, scale: 1 } : false}
          animate={wrong?.k === k ? SHAKE : { opacity: 1, scale: 1 }}
          transition={{ duration: 0.45 }}
          whileHover={disabled ? undefined : { y: -4 }}
          whileTap={disabled ? undefined : { scale: 0.9, y: 3 }}
        >
          <span className="text-[clamp(34px,9vw,46px)] leading-none" aria-hidden="true">{GERAK[k].emoji}</span>
          <span className="font-display text-[clamp(14px,3.6vw,17px)] font-bold leading-tight">{GERAK[k].label}</span>
        </motion.button>
      ))}
    </div>
  )
}

/* Tombol angka besar dengan titik di bawahnya, supaya bisa dicocokkan dengan menghitung */
export function NumBtn({ k, onClick, disabled, dim, chosen, label = `Angka ${k}`, wrong }) {
  return (
    <motion.button
      key={wrong ? `${k}-${wrong}` : k}
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`grid min-h-[clamp(84px,22vw,104px)] place-items-center gap-1.5 rounded-[24px] bg-cream px-2 py-2 text-ink shadow-[5px_7px_0_rgba(3,5,18,.45)] transition-opacity ${dim ? 'opacity-40' : ''}`}
      initial={wrong ? { opacity: 1, scale: 1 } : false}
      animate={wrong ? SHAKE : { opacity: 1, scale: chosen ? 1.06 : 1 }}
      transition={{ duration: 0.45 }}
      whileHover={disabled ? undefined : { y: -4 }}
      whileTap={disabled ? undefined : { scale: 0.9, y: 3 }}
    >
      <span className="font-display text-[clamp(36px,10vw,50px)] font-bold leading-none">{k}</span>
      <span className="flex gap-1" aria-hidden="true">
        {Array.from({ length: k }, (_, j) => <span key={j} className="size-2 rounded-full bg-ungu-2" />)}
      </span>
    </motion.button>
  )
}

/* ---------- 1. Joget: anak jadi "komputer" yang menjalankan loop ----------
   Ronde 1–2: 1 gerakan × 2–4 · ronde 3: 2 gerakan × 2 · ronde 4–5: 2 gerakan × 2–3, tombolnya jadi 3–4.
   Gerakan, jumlah putaran, pengecoh, dan warna panggung diacak tiap ronde; ronde 3 ke atas memakai gerakan baru juga. */
function jogetRound(round) {
  const body = acakGerak(round < 2 ? 1 : 2, round)
  const count = round < 2 ? round + 1 + pick(2) : round === 2 ? 2 : 1 + pick(2)
  const btns = tombolGerak(body, round < 3 ? 2 + (round > 0) : 3 + (round > 3))
  return { body, count, btns }
}

function Joget({ round, onWin }) {
  const [q] = useState(() => jogetRound(round))
  const [t, setT] = useState(0) // gerakan ke-berapa, dihitung terus lintas putaran
  const [wrong, setWrong] = useState(null)
  const total = q.body.length * q.count
  const done = t >= total
  const cur = q.body[t % q.body.length]
  const last = t > 0 ? q.body[(t - 1) % q.body.length] : null
  const putaran = Math.floor(t / q.body.length) // putaran yang sudah selesai

  useEffect(() => { say('ulang-joget') }, [])

  const tap = (k) => {
    if (done) return
    if (k !== cur) {
      setWrong({ k, n: Math.random() })
      sfx('salah')
      say(`gerak-${cur}`) // sebut gerakan yang benar sebagai petunjuk
      return
    }
    setWrong(null)
    const next = t + 1
    setT(next)
    sfx('benar', t)
    if (next === total) { say(`angka-${q.count}`, `benar-${pick(3)}`); onWin(); return }
    if (next % q.body.length === 0) say(`gerak-${k}`, `angka-${next / q.body.length}`) // akhir putaran: sebut nomor putarannya
    else say(`gerak-${k}`)
  }

  return (
    <div className="mx-auto grid max-w-[640px] gap-3 md:gap-5">
      <h1 className="text-center font-display text-[clamp(22px,4.6vw,34px)] font-bold leading-tight">
        Joget bareng <span className="mf-hl">Bito</span>
      </h1>

      <Panggung t={t} last={last} done={done} />
      <LoopCard count={q.count} body={q.body.map((k) => GERAK[k])} at={done ? -1 : t % q.body.length} done={putaran} />
      <TombolGerak keys={q.btns} onTap={tap} wrong={wrong} disabled={done} />
      <p className="text-center">
        <span className="mf-note text-[20px]">
          {done ? 'jogetnya selesai!' : wrong ? 'lihat kartunya lagi, ya' : t === 0 ? 'ikuti kartunya' : `putaran ${putaran + 1} dari ${q.count}`}
        </span>
      </p>
    </div>
  )
}

/* ---------- 2. Ulangi langkah: anak menulis loop, pilih berapa kali Bito maju ----------
   Jarak ke benda: ronde 1–2: 2–3 petak · ronde 3–4: 3–4 · ronde 5: 4–5. */
const PETAK = 7 // petak 0–6, Bito mulai di petak 0
const MAJU = { emoji: '👣', label: 'Maju' }

function langkahRound(round) {
  const d = [2, 2, 3, 3, 4][round] + pick(2) - 1
  const lain = shuffle([d - 2, d - 1, d + 1, d + 2].filter((n) => n >= 1 && n < PETAK)).slice(0, 2)
  return { d, item: BENDA[pick(BENDA.length) - 1], opts: [d, ...lain].sort((a, b) => a - b) }
}

/* Jalur 3D: Bito berjalan sungguhan di deretan petak; tanpa WebGL kembali ke petak 2D di bawah */
function Jalur({ q, pos, won }) {
  const [warna] = useState(() => PANGGUNG[pick(PANGGUNG.length) - 1])
  const datar = <JalurDatar q={q} pos={pos} won={won} />
  return (
    <div className="mf-viz relative h-[clamp(150px,36vw,220px)] overflow-hidden" aria-label={`Bito di petak ${pos}, ${q.item} di petak ${q.d}`}>
      <Suspense fallback={datar}>
        <Bito3D
          cue={{ k: won ? 'lompat' : null, t: won ? 1 : 0 }} senang={won} warna={warna} className="absolute inset-0" fallback={datar}
          jalur={{ n: PETAK, pos, target: q.d, gambar: `/kata/gambar/${kode(q.item)}.webp` }}
        />
      </Suspense>
      <Burst fire={won ? 1 : 0} count={14} radius={160} />
    </div>
  )
}

function JalurDatar({ q, pos, won }) {
  return (
    <div className="relative p-1.5 sm:p-2">
      <div className="relative grid grid-cols-7">
        {Array.from({ length: PETAK }, (_, c) => (
          <div key={c} className="aspect-square p-0.5 sm:p-1">
            <div className="grid size-full place-items-center rounded-lg bg-cream/[.07] text-[clamp(20px,6vw,34px)] leading-none">
              {c === q.d && !won ? (
                <motion.span animate={{ y: [0, -5, 0], rotate: [-6, 6, -6] }} transition={{ repeat: Infinity, duration: 1.6 }}>{q.item}</motion.span>
              ) : c > 0 && c <= pos ? (
                <motion.span className="text-[.75em] opacity-75" initial={{ scale: 0 }} animate={{ scale: 1 }} aria-hidden="true">👣</motion.span>
              ) : null}
            </div>
          </div>
        ))}
        <motion.div
          className="absolute left-0 top-0 aspect-square w-[calc(100%/7)] p-0.5 sm:p-1"
          initial={false}
          animate={{ x: `${pos * 100}%` }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        >
          <motion.div key={pos} className="grid size-full place-items-center" animate={pos ? { y: [0, -14, 0] } : undefined} transition={{ duration: 0.35 }}>
            <Bito size="92%" happy={won} />
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}

function Langkah({ round, onWin }) {
  const [q] = useState(() => langkahRound(round))
  const [n, setN] = useState(null) // angka yang dipilih, null = belum
  const [iter, setIter] = useState(0) // putaran yang sudah jalan
  const [tried, setTried] = useState([]) // angka yang sudah dicoba dan salah
  const [won, setWon] = useState(false)
  const [msg, setMsg] = useState('pilih angkanya')
  const alive = useRef(true)
  const busy = n !== null || won

  useEffect(() => {
    alive.current = true // StrictMode memasang efek dua kali, jadi set ulang di sini
    say('ulang-langkah')
    return () => { alive.current = false }
  }, [])

  const jalan = async (k) => {
    if (busy) return
    setN(k)
    say(`angka-${k}`)
    setMsg(`ulangi ${k} kali…`)
    await sleep(900)
    for (let i = 1; i <= k; i++) {
      if (!alive.current) return
      setIter(i)
      sfx('benar', i - 1)
      say(`angka-${i}`)
      await sleep(750)
    }
    if (!alive.current) return
    if (k === q.d) {
      setWon(true); setMsg('sampai! hebat!')
      say(`benar-${pick(3)}`); onWin()
      return
    }
    sfx('salah')
    say(k < q.d ? 'ulang-kurang' : 'ulang-lebih')
    setMsg(k < q.d ? 'belum sampai, coba angka lebih besar' : 'kelewatan! coba angka lebih kecil')
    setTried((t) => [...t, k])
    await sleep(2200)
    if (!alive.current) return
    setIter(0); setN(null)
  }

  return (
    <div className="mx-auto grid max-w-[640px] gap-3 md:gap-5">
      <h1 className="text-center font-display text-[clamp(22px,4.6vw,34px)] font-bold leading-tight">
        Bito mau ambil <span className="mf-hl">{q.item}</span>
      </h1>
      <Jalur q={q} pos={iter} won={won} />
      <LoopCard count={n} body={[MAJU]} at={iter > 0 && !won ? 0 : -1} done={iter} />

      <div className="grid grid-cols-3 gap-3">
        {q.opts.map((k) => {
          const off = tried.includes(k)
          return <NumBtn key={k} k={k} label={`Ulangi ${k} kali`} onClick={() => jalan(k)} disabled={busy || off} dim={off || (busy && n !== k)} chosen={n === k} />
        })}
      </div>
      <p className="text-center">
        <span className="mf-note text-[20px]">{msg}</span>
      </p>
    </div>
  )
}

export default function Ulang() {
  return (
    <GameShell
      eyebrow="Pengulangan · 2–5 tahun"
      modes={[['joget', 'Joget Bito', Joget], ['langkah', 'Ulangi langkah', Langkah]]}
      note={<>
        <b>Pengulangan</b> (di kode namanya <i>loop</i>) menjalankan perintah yang sama berkali-kali tanpa menulisnya berkali-kali.
        "Ulangi 3 kali: tepuk" sama dengan "tepuk, tepuk, tepuk", tapi lebih singkat. Ajak si kecil membuat loop sendiri:
        "ulangi 5 kali: lompat!" lalu hitung bareng.
      </>}
    />
  )
}
