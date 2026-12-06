import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { GameShell, SHAKE, pick, say, sfx } from '../ui.jsx'
import { Arrow, Board, DIRS, LEVELS, N, Pad, same, sleep, step } from './Robot.jsx'

/* Jalan terpendek dari start ke tujuan (BFS). Karena terpendek, mengganti satu panah saja pasti membuat Bito gagal,
   dan hanya ada satu panah pengganti yang benar. */
function solve(level) {
  const key = ([r, c]) => r * N + c
  const prev = new Map([[key(level.start), null]])
  const queue = [level.start]
  while (queue.length) {
    const p = queue.shift()
    if (same(p, level.goal)) break
    for (const d of Object.keys(DIRS)) {
      const n = step(level, p, d)
      if (n && !prev.has(key(n))) { prev.set(key(n), [p, d]); queue.push(n) }
    }
  }
  const path = []
  for (let k = level.goal; prev.get(key(k)); k = prev.get(key(k))[0]) path.unshift(prev.get(key(k))[1])
  return path
}

/* Satu panah dirusak: diganti arah lain (mode salah) atau dikosongkan (mode hilang). Panjang program: 2, 2, 3, 4, 5. */
function makeRound(round, mode) {
  const level = LEVELS[round]
  const prog = solve(level)
  const w = pick(prog.length) - 1
  const lain = Object.keys(DIRS).filter((d) => d !== prog[w])
  prog[w] = mode === 'salah' ? lain[pick(3) - 1] : null
  return { level, w, prog }
}

function Perbaiki({ round, onWin, mode, intro, title }) {
  const [q] = useState(() => makeRound(round, mode))
  const [prog, setProg] = useState(q.prog)
  const [stage, setStage] = useState(mode === 'salah' ? 'cari' : 'isi') // cari → isi → menang
  const [pos, setPos] = useState(q.level.start)
  const [run, setRun] = useState(-1) // indeks panah yang sedang jalan; -2 = bersiap; -1 = diam
  const [hop, setHop] = useState(0)
  const [bump, setBump] = useState(0)
  const [wrong, setWrong] = useState(null) // { i, n } kartu panah yang salah diketuk
  const [msg, setMsg] = useState(mode === 'salah' ? 'tekan ▶ lalu lihat Bito' : 'panah apa yang hilang?')
  const alive = useRef(true)
  const won = stage === 'menang'
  const busy = run !== -1 || won

  useEffect(() => {
    alive.current = true // StrictMode memasang efek dua kali, jadi set ulang di sini
    say(intro)
    return () => { alive.current = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* jalankan program: 'sampai' | 'nabrak' | 'salah', atau null kalau halaman sudah ditutup */
  const jalankan = async (p) => {
    let at = q.level.start
    setPos(at)
    for (let i = 0; i < p.length; i++) {
      setRun(i)
      await sleep(250)
      if (!alive.current) return null
      const next = step(q.level, at, p[i])
      if (!next) { setBump((b) => b + 1); sfx('salah'); say('robot-nabrak'); return 'nabrak' }
      at = next
      setPos(at); setHop((h) => h + 1); sfx('benar', i); say(`arah-${p[i]}`)
      await sleep(700)
      if (!alive.current) return null
    }
    return same(at, q.level.goal) ? 'sampai' : 'salah'
  }

  // Bito kembali ke awal setelah gagal; true kalau halaman masih terbuka
  const balik = async () => {
    await sleep(1500)
    if (!alive.current) return false
    setPos(q.level.start); setRun(-1)
    return true
  }

  // mode salah: lihat dulu program yang rusak berjalan
  const lihat = async () => {
    if (busy || stage !== 'cari') return
    setRun(-2)
    const hasil = await jalankan(prog)
    if (!hasil) return
    if (hasil === 'salah') sfx('salah')
    setMsg('panah mana yang salah? ketuk panahnya')
    await balik()
  }

  const cari = (i) => {
    if (busy || stage !== 'cari') return
    if (i !== q.w) {
      setWrong({ i, n: Math.random() }); sfx('salah'); say('perbaiki-bukan'); setMsg('bukan yang itu, lihat lagi')
      return
    }
    setWrong(null); sfx('benar', 4); say('perbaiki-ketemu')
    setProg((p) => p.map((d, j) => (j === i ? null : d)))
    setStage('isi'); setMsg('pilih panah yang benar')
  }

  const isi = async (dir) => {
    if (busy || stage !== 'isi') return
    const p = prog.map((d, j) => (j === q.w ? dir : d))
    setProg(p); setRun(-2); say(`arah-${dir}`)
    await sleep(700)
    if (!alive.current) return
    const hasil = await jalankan(p)
    if (!hasil) return
    if (hasil === 'sampai') {
      setStage('menang'); setRun(-1); setMsg('programnya sudah benar!')
      await sleep(500)
      if (!alive.current) return
      say(`benar-${pick(3)}`); onWin()
      return
    }
    if (hasil === 'salah') { sfx('salah'); say('perbaiki-lagi') }
    setMsg('belum benar, coba panah lain')
    if (await balik()) setProg((cur) => cur.map((d, j) => (j === q.w ? null : d)))
  }

  return (
    <div className="grid items-center gap-4 md:grid-cols-[1.1fr_.9fr] md:gap-8">
      <Board level={q.level} pos={pos} hop={hop} bump={bump} won={won} />
      <div className="grid justify-items-center gap-3 text-center md:gap-5">
        <h1 className="font-display text-[clamp(22px,4.6vw,36px)] font-bold leading-tight">
          {title} <span className="mf-hl">{q.level.item}</span>
        </h1>

        <ol className="mf-paper flex w-full max-w-[380px] flex-wrap items-center justify-center gap-2 px-3 py-2.5" aria-label="Program">
          {prog.map((d, i) => (
            <li key={i}>
              <motion.button
                key={wrong?.i === i ? `${i}-${wrong.n}` : i}
                type="button"
                onClick={() => cari(i)}
                disabled={busy || stage !== 'cari'}
                aria-label={`Panah ${i + 1}: ${d ? DIRS[d].label : 'kosong'}`}
                className={`grid size-11 place-items-center rounded-xl sm:size-12 ${d ? 'bg-sun text-ink' : 'border-[3px] border-dashed border-ungu-2 text-ungu-2'} ${stage === 'cari' && !busy ? 'cursor-pointer' : 'cursor-default'}`}
                initial={wrong?.i === i ? { opacity: 1, scale: 1 } : false}
                animate={wrong?.i === i ? SHAKE : { opacity: 1, scale: run === i ? 1.18 : 1, boxShadow: run === i ? '0 0 0 4px #6B4EE6' : '0 0 0 0 rgba(0,0,0,0)' }}
                transition={wrong?.i === i ? { duration: 0.45 } : { type: 'spring', stiffness: 420, damping: 18 }}
                whileHover={stage === 'cari' && !busy ? { y: -3 } : undefined}
              >
                {d ? (
                  <Arrow dir={d} className="size-3/5" />
                ) : (
                  <motion.span className="font-display text-2xl font-bold" animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 1 }}>?</motion.span>
                )}
              </motion.button>
            </li>
          ))}
        </ol>

        {stage === 'cari' ? (
          <button className="mf-btn mf-btn--md px-6" type="button" onClick={lihat} disabled={busy}>▶ Jalankan</button>
        ) : (
          <Pad onDir={isi} disabled={busy} />
        )}
        <span className="mf-note text-[20px]">{msg}</span>
      </div>
    </div>
  )
}

const Hilang = (p) => <Perbaiki {...p} mode="hilang" intro="perbaiki-hilang" title="Lengkapi jalan ke" />
const Salah = (p) => <Perbaiki {...p} mode="salah" intro="perbaiki-cari" title="Betulkan jalan ke" />

export default function PerbaikiProgram() {
  return (
    <GameShell
      eyebrow="Perbaiki program · 4–5 tahun"
      modes={[['hilang', 'Panah hilang', Hilang], ['salah', 'Panah salah', Salah]]}
      note={<>
        <b>Debugging</b> artinya mencari dan membetulkan kesalahan di program. Programmer melakukannya setiap hari:
        jalankan, lihat di mana salahnya, betulkan, lalu jalankan lagi. Kalau si kecil salah pilih, biarkan dia melihat
        Bito gagal dulu, lalu tanya: "Bito belok di mana, ya?"
      </>}
    />
  )
}
