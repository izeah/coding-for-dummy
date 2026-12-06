import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Bito, Burst, GameShell, pick, say, sfx } from '../ui.jsx'

export const N = 4 // papan 4×4
const MAX = 6 // perintah paling banyak di mode susun
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
export const same = (a, b) => a[0] === b[0] && a[1] === b[1]

export const DIRS = {
  atas: { dr: -1, dc: 0, rot: 0, label: 'Atas' },
  kiri: { dr: 0, dc: -1, rot: -90, label: 'Kiri' },
  bawah: { dr: 1, dc: 0, rot: 180, label: 'Bawah' },
  kanan: { dr: 0, dc: 1, rot: 90, label: 'Kanan' },
}
const KEYS = { ArrowUp: 'atas', ArrowLeft: 'kiri', ArrowDown: 'bawah', ArrowRight: 'kanan' }

// posisi = [baris, kolom], baris 0 paling atas. Langkah terpendek: 2, 2, 3, 4, 5.
export const LEVELS = [
  { start: [3, 0], goal: [3, 2], rocks: [], item: '🍎' },
  { start: [3, 0], goal: [1, 0], rocks: [], item: '🎈' },
  { start: [3, 0], goal: [2, 2], rocks: [[3, 2]], item: '🍓' },
  { start: [3, 0], goal: [3, 2], rocks: [[3, 1]], item: '🦋' },
  { start: [3, 0], goal: [0, 2], rocks: [[2, 0], [1, 2]], item: '⭐' },
]

/* langkah berikutnya, atau null kalau keluar papan / kena batu */
export function step(level, [r, c], dir) {
  const next = [r + DIRS[dir].dr, c + DIRS[dir].dc]
  const out = next.some((v) => v < 0 || v >= N)
  return out || level.rocks.some((k) => same(k, next)) ? null : next
}

export function Arrow({ dir, className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={{ rotate: `${DIRS[dir].rot}deg` }} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 19V5M5 12l7-7 7 7" />
    </svg>
  )
}

/* Tombol panah bentuk T terbalik: atas di tengah, kiri-bawah-kanan di bawahnya */
const PAD_CELL = { atas: 'col-start-2 row-start-1', kiri: 'col-start-1 row-start-2', bawah: 'col-start-2 row-start-2', kanan: 'col-start-3 row-start-2' }
export function Pad({ onDir, disabled }) {
  return (
    <div className="mx-auto grid w-max grid-cols-3 grid-rows-2 gap-2.5">
      {Object.keys(PAD_CELL).map((dir) => (
        <motion.button
          key={dir}
          type="button"
          disabled={disabled}
          onClick={() => onDir(dir)}
          aria-label={DIRS[dir].label}
          className={`grid size-[clamp(64px,17vw,80px)] place-items-center rounded-[22px] bg-sun text-ink shadow-[4px_6px_0_rgba(3,5,18,.45)] disabled:opacity-40 ${PAD_CELL[dir]}`}
          whileHover={disabled ? undefined : { y: -3 }}
          whileTap={disabled ? undefined : { scale: 0.86, y: 3 }}
        >
          <Arrow dir={dir} className="size-1/2" />
        </motion.button>
      ))}
    </div>
  )
}

/* Papan: petak, batu, benda tujuan, dan Bito yang melompat dari petak ke petak */
export function Board({ level, pos, hop, bump, won }) {
  return (
    <div className="mf-viz relative mx-auto aspect-square w-full max-w-[min(360px,36dvh)] p-1.5 sm:p-2">
      <Burst fire={won ? 1 : 0} count={14} radius={170} />
      <div className="relative grid size-full grid-cols-4 grid-rows-4">
        {Array.from({ length: N * N }, (_, i) => {
          const cell = [Math.floor(i / N), i % N]
          const rock = level.rocks.some((k) => same(k, cell))
          const goal = same(level.goal, cell)
          return (
            <div key={i} className="p-1">
              <div className="grid size-full place-items-center rounded-xl bg-cream/[.07] text-[clamp(28px,8vw,42px)] leading-none">
                {rock && <span aria-label="batu">🪨</span>}
                {goal && !won && (
                  <motion.span aria-label="tujuan" animate={{ y: [0, -6, 0], rotate: [-6, 6, -6] }} transition={{ repeat: Infinity, duration: 1.6 }}>
                    {level.item}
                  </motion.span>
                )}
              </div>
            </div>
          )
        })}
        <motion.div
          className="absolute left-0 top-0 size-1/4 p-1"
          initial={false}
          animate={{ x: `${pos[1] * 100}%`, y: `${pos[0] * 100}%` }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          aria-label={`Bito di baris ${pos[0] + 1}, kolom ${pos[1] + 1}`}
        >
          <motion.div key={`h${hop}`} className="size-full" animate={hop ? { y: [0, -16, 0], scaleY: [1, 0.9, 1] } : undefined} transition={{ duration: 0.35 }}>
            <motion.div key={`b${bump}`} className="grid size-full place-items-center" animate={bump ? { x: [0, -8, 8, -5, 5, 0], rotate: [0, -8, 8, 0] } : undefined} transition={{ duration: 0.45 }}>
              <Bito size="88%" happy={won} />
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}

/* ---------- 1. Gerakkan Bito: tiap panah = satu langkah langsung ---------- */
function Gerak({ round, onWin }) {
  const level = LEVELS[round]
  const [pos, setPos] = useState(level.start)
  const [hop, setHop] = useState(0)
  const [bump, setBump] = useState(0)
  const won = same(pos, level.goal)

  useEffect(() => { say('robot-gerak') }, [])

  const go = (dir) => {
    if (won) return
    const next = step(level, pos, dir)
    if (!next) { setBump((b) => b + 1); sfx('salah'); say('robot-nabrak'); return }
    setPos(next)
    setHop((h) => h + 1)
    sfx('benar', hop)
    if (same(next, level.goal)) { say(`arah-${dir}`, `benar-${pick(3)}`); onWin() } else say(`arah-${dir}`)
  }

  // panah keyboard untuk yang main di laptop
  const goRef = useRef(go)
  goRef.current = go
  useEffect(() => {
    const onKey = (e) => { if (KEYS[e.key]) { e.preventDefault(); goRef.current(KEYS[e.key]) } }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="grid items-center gap-4 md:grid-cols-[1.1fr_.9fr] md:gap-8">
      <Board level={level} pos={pos} hop={hop} bump={bump} won={won} />
      <div className="grid justify-items-center gap-3 text-center md:gap-5">
        <h1 className="font-display text-[clamp(22px,4.6vw,36px)] font-bold leading-tight">
          Bawa Bito ke <span className="mf-hl">{level.item}</span>
        </h1>
        <Pad onDir={go} disabled={won} />
        <span className="mf-note text-[20px]">{won ? 'sampai! hebat!' : 'ketuk panahnya'}</span>
      </div>
    </div>
  )
}

/* ---------- 2. Susun perintah: rangkai panah dulu, lalu ▶ Jalan ---------- */
function Susun({ round, onWin }) {
  const level = LEVELS[round]
  const [prog, setProg] = useState([])
  const [pos, setPos] = useState(level.start)
  const [run, setRun] = useState(-1) // indeks perintah yang sedang jalan, -1 = diam
  const [hop, setHop] = useState(0)
  const [bump, setBump] = useState(0)
  const [won, setWon] = useState(false)
  const [msg, setMsg] = useState('susun panahnya')
  const alive = useRef(true)
  const busy = run >= 0 || won

  useEffect(() => {
    alive.current = true // StrictMode memasang efek dua kali, jadi set ulang di sini
    say('robot-susun')
    return () => { alive.current = false }
  }, [])

  // pembaruan berbentuk fungsi: ketukan beruntun cepat tetap tercatat semua
  const add = (dir) => {
    if (busy || prog.length >= MAX) return
    setProg((p) => (p.length >= MAX ? p : [...p, dir]))
    say(`arah-${dir}`)
    sfx('benar', prog.length)
  }
  const hapus = () => setProg((p) => p.slice(0, -1))

  const jalan = async () => {
    if (busy || !prog.length) return
    let p = level.start
    setPos(p)
    for (let i = 0; i < prog.length; i++) {
      setRun(i)
      await sleep(250)
      if (!alive.current) return
      const next = step(level, p, prog[i])
      if (!next) {
        setBump((b) => b + 1); sfx('salah'); say('robot-nabrak'); setMsg('ups, nabrak! perbaiki perintahnya')
        await sleep(1600)
        if (!alive.current) return
        setPos(level.start); setRun(-1)
        return
      }
      p = next
      setPos(p); setHop((h) => h + 1); say(`arah-${prog[i]}`); sfx('benar', i)
      if (same(p, level.goal)) {
        setWon(true); setRun(-1); setMsg('programnya berhasil!')
        await sleep(700)
        if (!alive.current) return
        say(`benar-${pick(3)}`); onWin()
        return
      }
      await sleep(800)
      if (!alive.current) return
    }
    say('robot-belum'); setMsg('belum sampai, tambah panah lagi')
    await sleep(1600)
    if (!alive.current) return
    setPos(level.start); setRun(-1)
  }

  return (
    <div className="grid items-center gap-4 md:grid-cols-[1.1fr_.9fr] md:gap-8">
      <Board level={level} pos={pos} hop={hop} bump={bump} won={won} />
      <div className="grid justify-items-center gap-3 text-center md:gap-5">
        <h1 className="font-display text-[clamp(22px,4.6vw,36px)] font-bold leading-tight">
          Susun jalan ke <span className="mf-hl">{level.item}</span>
        </h1>

        <ol className="mf-paper flex w-full max-w-[380px] flex-wrap items-center justify-center gap-2 px-3 py-2.5" aria-label={`Program: ${prog.map((d) => DIRS[d].label).join(', ') || 'kosong'}`}>
          {Array.from({ length: MAX }, (_, i) => (
            <li key={i} className="grid size-11 place-items-center rounded-xl border-2 border-dashed border-ink/15 sm:size-12">
              {prog[i] && (
                <motion.span
                  className="grid size-full place-items-center rounded-xl bg-sun text-ink"
                  initial={{ scale: 0, rotate: -30 }}
                  animate={{ scale: run === i ? 1.18 : 1, rotate: 0, boxShadow: run === i ? '0 0 0 4px #6B4EE6' : '0 0 0 0 rgba(0,0,0,0)' }}
                  transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                >
                  <Arrow dir={prog[i]} className="size-3/5" />
                </motion.span>
              )}
            </li>
          ))}
        </ol>

        {/* tombol jalan/hapus di samping panah supaya papan + kontrol muat satu layar HP */}
        <div className="flex items-center justify-center gap-3">
          <Pad onDir={add} disabled={busy || prog.length >= MAX} />
          <div className="grid gap-2.5">
            <button className="mf-btn mf-btn--md px-4" type="button" onClick={jalan} disabled={busy || !prog.length}>▶ Jalan</button>
            <button className="mf-btn mf-btn--md mf-btn--dashed px-4" type="button" onClick={hapus} disabled={busy || !prog.length}>⌫ Hapus</button>
          </div>
        </div>
        <span className="mf-note text-[20px]">{msg}</span>
      </div>
    </div>
  )
}

/* ---------- Halaman ---------- */
export default function Robot() {
  return (
    <GameShell
      eyebrow="Perintah sederhana · 2–5 tahun"
      modes={[['gerak', 'Gerakkan Bito', Gerak], ['susun', 'Susun perintah', Susun]]}
      note={<>
        <b>Susun perintah</b> adalah cara kerja program: perintah dirangkai dulu, lalu dijalankan satu per satu.
        Kalau Bito nabrak, perintahnya tetap ada untuk diperbaiki. Itu namanya <i>debugging</i>.
        Ajak si kecil menyebut arahnya bareng: "atas, kanan, kanan!"
      </>}
    />
  )
}
