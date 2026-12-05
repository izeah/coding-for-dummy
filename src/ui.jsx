import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

export const POP = [0.34, 1.56, 0.64, 1]
const COLORS = ['var(--mf-sun)', 'var(--mf-mint)', 'var(--mf-coral)', 'var(--mf-ungu)']

export const NUMS = [
  ['satu', 'bulan', '🌙'],
  ['dua', 'anak ayam', '🐤'],
  ['tiga', 'apel', '🍎'],
  ['empat', 'mobil', '🚗'],
  ['lima', 'balon', '🎈'],
  ['enam', 'ikan', '🐟'],
  ['tujuh', 'bunga', '🌸'],
  ['delapan', 'kupu-kupu', '🦋'],
  ['sembilan', 'stroberi', '🍓'],
  ['sepuluh', 'bintang', '⭐'],
].map(([word, thing, emoji], i) => ({ n: i + 1, word, thing, emoji, color: COLORS[i % 4] }))

export const TILTS = [-1.6, 1.2, -0.8, 1.5, -1.2]
export const pick = (n) => 1 + Math.floor(Math.random() * n) // 1..n
export const shuffle = (a) => [...a].sort(() => Math.random() - 0.5)
// Goyang saat salah: tombol dipasang ulang (key baru) lalu digoyang dari posisi diam.
// opacity/scale ikut disebut: kunci yang hilang dari animate dikembalikan framer ke nilai initial.
export const SHAKE = { opacity: 1, scale: 1, x: [0, -12, 12, -8, 8, 0], rotate: [0, -5, 5, 0] }

/* ---------- suara: rekaman ElevenLabs di public/suara/*.mp3 (daftar lengkap: SUARA.md) + nada kecil ---------- */
// Web Audio, bukan <audio>: begitu AudioContext aktif dari satu ketukan, iOS mengizinkan
// suara berikutnya diputar tanpa ketukan baru (mis. soal berikutnya di kuis).
let ctx, src, token = 0, muted = false, last = Promise.resolve()
const audio = () => (ctx ??= new (window.AudioContext || window.webkitAudioContext)())
const buffers = {}
// Decode satu per satu lewat AudioContext yang sama dengan pemutarnya. Dulu 10 angka didecode serentak di
// OfflineAudioContext: di Safari iOS hanya yang pertama (angka 1) berhasil, sisanya gagal diam-diam.
let decoding = Promise.resolve()
const decode = (data) => {
  const run = decoding.then(() => new Promise((ok, fail) => audio().decodeAudioData(data, ok, fail)))
  decoding = run.catch(() => {})
  return run
}
const load = (name) => (buffers[name] ??= fetch(`/suara/${name}.mp3`)
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() })
  .then(decode)
  .catch((e) => { delete buffers[name]; console.warn(`[suara] ${name}.mp3 gagal dimuat (${e?.message ?? e}), lihat SUARA.md`); return null }))

// iOS baru mengizinkan suara setelah ada sentuhan: buka kuncinya pada sentuhan pertama di mana pun
const unlock = () => {
  const c = audio()
  c.resume()
  const s = c.createBufferSource()
  s.buffer = c.createBuffer(1, 1, 22050)
  s.connect(c.destination)
  s.start()
  for (const ev of ['touchend', 'pointerdown', 'click', 'keydown']) removeEventListener(ev, unlock, true)
}
for (const ev of ['touchend', 'pointerdown', 'click', 'keydown']) addEventListener(ev, unlock, true)

export const sound = {
  get muted() { return muted },
  toggle() { muted = !muted; if (muted) sound.stop(); return muted },
  stop() { token++; try { src?.stop() } catch { /* sudah berhenti */ } },
}

/* Tunggu sampai suara terakhir (dan semua sambungannya) selesai. Dibatasi 6 detik: AudioContext yang
   tertahan (tab di latar iOS, belum ada ketukan) tidak pernah selesai, dan permainan jangan sampai macet. */
export const idle = () => Promise.race([
  (async () => { let p; do { p = last; await p } while (p !== last) })(),
  new Promise((r) => setTimeout(r, 6000)),
])
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/* Putar satu atau beberapa file berurutan, mis. say('angka-3', 'selesai-3'). Panggilan baru memotong yang lama. */
export const say = (...names) => (last = play(names))
async function play(names) {
  if (muted) return
  const my = ++token
  try { src?.stop() } catch { /* sudah berhenti */ }
  for (const name of names) {
    const buf = (await load(name)) ?? (await load(name)) // gagal sekali: coba muat ulang satu kali
    if (my !== token) return
    if (!buf) continue
    const c = audio()
    await Promise.race([c.resume().catch(() => {}), sleep(400)]) // belum ada sentuhan: jangan menunggu selamanya
    if (my !== token) return
    const s = (src = c.createBufferSource())
    s.buffer = buf
    s.connect(c.destination)
    s.start()
    await new Promise((r) => (s.onended = r))
    if (my !== token) return
  }
}

// angka paling sering diputar, jadi dimuat duluan supaya ketukan pertama langsung bersuara
for (let n = 1; n <= 10; n++) load(`angka-${n}`)

function tone(freq, dur = 0.35, type = 'triangle') {
  if (muted) return
  try {
    const ctx = audio()
    ctx.resume()
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + dur + 0.05)
  } catch { /* audio tidak tersedia, cukup diam */ }
}
/* nada naik berurutan (pentatonik) supaya menghitung terdengar seperti lagu */
export const ding = (step = 0) => tone(523.25 * 2 ** (([0, 2, 4, 7, 9][step % 5] + 12 * Math.floor(step / 5)) / 12))
export const buzz = () => tone(196, 0.25, 'sine')
// tiga nada naik untuk jawaban benar
export const cheer = () => [0, 2, 4].forEach((s, i) => setTimeout(() => ding(s), i * 110))

/* ---------- visual bersama ---------- */
export function Sky({ fixed, ...opts }) {
  const ref = useRef(null)
  useEffect(() => { window.MF?.sky(ref.current, opts) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ref} className={fixed ? 'mf-sky mf-sky--fixed' : 'mf-sky'} aria-hidden="true" />
}

export const SPARK = 'M10 0C11 7 13 9 20 10 13 11 11 13 10 20 9 13 7 11 0 10 7 9 9 7 10 0Z'
export function Spark({ color = 'var(--mf-sun)', size = 24, className = '' }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} className={className} aria-hidden="true">
      <path d={SPARK} fill={color} />
    </svg>
  )
}

/* Bito: maskot bulat berantena (karakter orisinal) */
export function Bito({ size = 120, happy = false, className = '' }) {
  return (
    <svg className={`mf-buddy ${className}`} width={size} viewBox="0 0 120 130" aria-hidden="true">
      <path d="M60 32V14" stroke="#EAD08C" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="11" r="7" fill="#FFD45C" />
      <path d="M60 28c30 0 52 19 52 46s-22 48-52 48S8 101 8 74 30 28 60 28z" fill="#FBEAB8" />
      <g transform="translate(60 78)">
        <g className="mf-blink">
          <ellipse cx="-14" cy="-4" rx="6" ry="8" fill="#3A3350" />
          <circle cx="-12" cy="-7.5" r="2.2" fill="#FFF3D6" />
          <ellipse cx="14" cy="-4" rx="6" ry="8" fill="#3A3350" />
          <circle cx="16" cy="-7.5" r="2.2" fill="#FFF3D6" />
        </g>
        {happy
          ? <path d="M-9 7q9 12 18 0z" fill="#3A3350" />
          : <path d="M-5 9q5 5 10 0" fill="none" stroke="#3A3350" strokeWidth="3" strokeLinecap="round" />}
        <circle cx="-22" cy="9" r="5" fill="#FF8C7A" opacity=".6" />
        <circle cx="22" cy="9" r="5" fill="#FF8C7A" opacity=".6" />
      </g>
    </svg>
  )
}

/* Ledakan kecil dari tengah. Ganti `fire` (angka) untuk memicu ulang. */
export function Burst({ fire, items, count = 12, radius = 150 }) {
  if (!fire) return null
  const list = items ?? COLORS.map((c) => <Spark key={c} color={c} size={26} />)
  return (
    <div key={fire} className="pointer-events-none absolute inset-0 z-10 grid place-items-center" aria-hidden="true">
      {Array.from({ length: count }, (_, k) => {
        const a = (k / count) * Math.PI * 2 + fire
        const r = radius * (0.65 + ((k * 37) % 10) / 28)
        return (
          <motion.span
            key={k}
            className="absolute text-4xl leading-none"
            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
            animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r, scale: [0, 1.3, 1], opacity: [1, 1, 0], rotate: k % 2 ? 90 : -90 }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
          >
            {list[k % list.length]}
          </motion.span>
        )
      })}
    </div>
  )
}

/* Bintang progres kuis */
export function Stars({ score, goal = 5 }) {
  return (
    <div className="flex gap-2" aria-label={`${score} dari ${goal} bintang`}>
      {Array.from({ length: goal }, (_, k) => (
        <motion.span
          key={k}
          animate={k < score ? { scale: [0.4, 1.4, 1], rotate: [0, 180, 360], opacity: 1 } : { scale: 1, opacity: 0.25 }}
          transition={{ duration: 0.6 }}
        >
          <Spark size={36} color={k < score ? 'var(--mf-sun)' : 'var(--mf-cream)'} />
        </motion.span>
      ))}
    </div>
  )
}

/* Layar "Kamu hebat!" setelah semua bintang terkumpul; children = tombol lanjutan */
export function Finish({ children }) {
  return (
    <motion.div
      className="mf-paper relative mx-auto mt-10 grid max-w-md justify-items-center gap-3 px-6 py-8 text-center"
      initial={{ opacity: 0, scale: 0.7, rotate: -8 }}
      animate={{ opacity: 1, scale: 1, rotate: -1.2 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ type: 'spring', stiffness: 220, damping: 14 }}
    >
      <span className="mf-tape" aria-hidden="true" />
      <motion.span animate={{ y: [0, -24, 0], rotate: [0, -8, 8, 0] }} transition={{ repeat: Infinity, duration: 1.4 }} className="block">
        <Bito size={120} happy />
      </motion.span>
      <h1 className="font-display text-4xl font-bold">Kamu hebat!</h1>
      <p className="opacity-75">Lima bintang terkumpul. Tos dulu! ✋</p>
      <div className="mf-row mt-2 justify-center">{children}</div>
      <Burst fire={1} count={16} radius={200} />
    </motion.div>
  )
}

/* Halaman permainan 2 mode: tab, bintang, ronde, layar selesai, catatan orang tua.
   modes = [[kunci, label, Komponen]]; Komponen menerima { round, onWin }. */
export function GameShell({ eyebrow, modes, note, goal = 5 }) {
  const epoch = useRef(0) // restart menaikkan ini, supaya kemenangan yang masih menunggu tidak menambah bintang di mode baru
  const [mode, setMode] = useState(modes[0][0])
  const [score, setScore] = useState(0)
  const finished = score >= goal
  const Game = modes.find(([m]) => m === mode)[2]
  const other = modes.find(([m]) => m !== mode)

  const restart = (m = mode) => { epoch.current++; setMode(m); setScore(0) }
  // ronde berikutnya baru mulai setelah suara pujian selesai, supaya tidak terpotong
  const win = () => {
    const my = epoch.current
    Promise.all([sleep(1700), idle()]).then(() => sleep(500)).then(() => { if (my === epoch.current) setScore((s) => s + 1) })
  }

  useEffect(() => { if (finished) say('hore') }, [finished])

  return (
    <div className="mf-wrap max-w-[860px] py-5 md:py-12">
      <header className="relative grid justify-items-center gap-3 text-center md:gap-4">
        <a className="mf-btn mf-btn--sm mf-btn--dashed justify-self-start max-md:mb-1 md:absolute md:left-0 md:top-0" href="#/main">← keluar</a>
        <span className="mf-eyebrow mb-0">{eyebrow}</span>
        <div className="mf-tabs" role="tablist" aria-label="Pilih permainan">
          {modes.map(([m, label]) => (
            <button key={m} role="tab" type="button" aria-selected={mode === m} onClick={() => mode !== m && restart(m)}>
              {label}
            </button>
          ))}
        </div>
        <Stars score={score} goal={goal} />
      </header>

      <AnimatePresence mode="wait">
        {finished ? (
          <Finish key="selesai">
            <button className="mf-btn mf-btn--md px-6" type="button" onClick={() => restart()}>Main lagi</button>
            <button className="mf-btn mf-btn--md mf-btn--ink px-6" type="button" onClick={() => restart(other[0])}>{other[1]}</button>
          </Finish>
        ) : (
          <motion.div
            key={`${mode}-${score}`}
            className="mt-5 md:mt-8"
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          >
            <Game round={score} onWin={win} />
          </motion.div>
        )}
      </AnimatePresence>

      <Reveal className="mf-card mx-auto mt-14 grid max-w-xl gap-2">
        <span className="mf-eyebrow mb-0">Buat ayah & bunda</span>
        <p className="mf-text">{note}</p>
      </Reveal>
    </div>
  )
}

/* Muncul saat discroll ke layar */
export function Reveal({ as = 'div', delay = 0, y = 32, rotate = 0, className, children, ...rest }) {
  const M = motion[as]
  return (
    <M
      className={className}
      initial={{ opacity: 0, y, scale: 0.96, rotate: rotate - 2 }}
      whileInView={{ opacity: 1, y: 0, scale: 1, rotate }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ ease: POP, duration: 0.7, delay }}
      {...rest}
    >
      {children}
    </M>
  )
}
