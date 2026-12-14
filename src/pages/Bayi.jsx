import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Burst, MusicButton, NUMS, say, sfx } from '../ui.jsx'

const Arrow = ({ dir, onClick }) => (
  <motion.button
    type="button"
    onClick={onClick}
    aria-label={dir > 0 ? 'Angka berikutnya' : 'Angka sebelumnya'}
    className="grid size-20 place-items-center rounded-full bg-sun font-display text-4xl font-bold text-ink shadow-[5px_6px_0_rgba(3,5,18,.4)] sm:size-24"
    whileHover={{ scale: 1.08, rotate: dir * 6 }}
    whileTap={{ scale: 0.88, y: 4 }}
  >
    {dir > 0 ? '→' : '←'}
  </motion.button>
)

/* ---------- Angka: kartu 1–10, geser atau ketuk ---------- */
function Angka() {
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const [fire, setFire] = useState(0)
  const it = NUMS[i]

  const go = (d) => { setDir(d); setFire(0); setI((v) => (v + d + 10) % 10) }
  const tap = () => { say(`angka-${it.n}`); sfx('pilih', i); setFire((f) => f + 1) }

  useEffect(() => { say(`angka-${it.n}`); sfx('pilih', i) }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const key = (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])

  return (
    <div className="grid min-h-0 grid-rows-[auto_1fr_auto]">
      <div className="flex justify-center gap-1.5 pt-3" aria-label={`Angka ${it.n} dari 10`}>
        {NUMS.map((s, k) => (
          <motion.span
            key={s.n}
            className="h-2.5 rounded-full"
            animate={{ width: k === i ? 28 : 10, backgroundColor: k === i ? '#FFD45C' : 'rgba(255,243,214,.25)' }}
          />
        ))}
      </div>

      <div className="relative grid place-items-center py-4">
        <AnimatePresence mode="popLayout" custom={dir} initial={false}>
          <motion.button
            key={i}
            type="button"
            custom={dir}
            aria-label={`Angka ${it.n}, ${it.word}. Ketuk untuk mendengar`}
            className="relative grid w-[min(86vw,56dvh,520px)] cursor-pointer place-items-center gap-2 rounded-[36px] bg-cream px-6 pb-8 pt-6 text-ink shadow-[12px_16px_0_rgba(3,5,18,.5)]"
            variants={{
              in: (d) => ({ x: d * 320, rotate: d * 10, opacity: 0, scale: 0.8 }),
              show: { x: 0, rotate: -1.2, opacity: 1, scale: 1 },
              out: (d) => ({ x: d * -320, rotate: d * -10, opacity: 0, scale: 0.8 }),
            }}
            initial="in"
            animate="show"
            exit="out"
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={(_, { offset }) => { if (offset.x < -80) go(1); else if (offset.x > 80) go(-1) }}
            onTap={tap}
          >
            {/* key={fire}: tiap ketukan memasang ulang lingkaran supaya animasi pantulnya jalan lagi */}
            <motion.span
              key={fire}
              className="grid aspect-square w-[78%] place-items-center rounded-full"
              style={{ background: it.color }}
              animate={fire ? { scale: [1, 1.25, 0.92, 1], rotate: [0, -8, 5, 0] } : undefined}
              transition={{ duration: 0.55 }}
            >
              <span className="font-display text-[min(48vw,32dvh,300px)] font-bold leading-none">{it.n}</span>
            </motion.span>
            <span className="font-display text-[clamp(34px,7vw,56px)] font-bold leading-none">{it.word}</span>
            <span className="text-[clamp(24px,5vw,36px)] leading-tight [overflow-wrap:anywhere]" aria-hidden="true">{it.emoji.repeat(it.n)}</span>
          </motion.button>
        </AnimatePresence>
        <Burst fire={fire} items={[it.emoji, '✨', it.emoji, '⭐']} count={10} radius={190} />
      </div>

      <footer className="flex items-center justify-between gap-3">
        <Arrow dir={-1} onClick={() => go(-1)} />
        <span className="mf-note text-center text-[22px] sm:text-[26px]">ketuk angkanya!</span>
        <Arrow dir={1} onClick={() => go(1)} />
      </footer>
    </div>
  )
}

/* ---------- Ketuk: tiap ketukan langsung memicu sesuatu (event → aksi) ---------- */
const BENDA = [
  { k: 'lampu', emoji: '💡', label: 'Lampu' }, // lampu: cukup suara "Nyala!" / "Mati.", tanpa bunyi sakelar
  { k: 'guk', emoji: '🐶', label: 'Anjing', asli: 'kata/suara-hewan/anjing', bunyi: 'guk guk!', move: { rotate: [0, -14, 14, -8, 0], scale: [1, 1.15, 1] } },
  { k: 'meong', emoji: '🐱', label: 'Kucing', asli: 'kata/suara-hewan/kucing', bunyi: 'meong!', move: { scale: [1, 1.25, 0.9, 1], rotate: [0, 6, -6, 0] } },
  { k: 'cicit', emoji: '🐦', label: 'Burung', asli: 'kata/suara-hewan/burung', bunyi: 'cit cit cit!', move: { y: [0, -40, 0, -18, 0], rotate: [0, -10, 0] } },
  { k: 'tutut', emoji: '🚗', label: 'Mobil', asli: 'kata/suara-kendaraan/mobil', bunyi: 'tut tut!', move: { x: [0, 36, -30, 0], rotate: [0, -4, 4, 0] } },
  { k: 'kwek', emoji: '🦆', label: 'Bebek', asli: 'kata/suara-hewan/bebek', bunyi: 'kwek kwek!', move: { rotate: [0, -12, 12, -12, 12, 0], y: [0, -6, 0, -6, 0] } },
]

function Ubin({ b, n, nyala, onTap }) {
  const lampu = b.k === 'lampu'
  return (
    <motion.button
      type="button"
      onClick={onTap}
      aria-label={lampu ? `Lampu, sekarang ${nyala ? 'nyala' : 'mati'}` : `${b.label}, ketuk untuk mendengar`}
      aria-pressed={lampu ? nyala : undefined}
      className={`relative grid min-h-0 place-items-center rounded-[32px] text-ink shadow-[8px_10px_0_rgba(3,5,18,.45)] transition-colors duration-300 ${lampu && nyala ? 'bg-sun' : 'bg-cream'}`}
      whileTap={{ scale: 0.92, y: 4 }}
    >
      <motion.span
        key={n}
        className="block text-[clamp(56px,min(18vw,14dvh),120px)] leading-none"
        animate={lampu ? { scale: n ? [1, 1.3, 1] : 1 } : n ? b.move : undefined}
        transition={{ duration: 0.6 }}
        style={lampu ? { filter: nyala ? 'drop-shadow(0 0 24px #FFD45C)' : 'grayscale(1) opacity(.5)' } : undefined}
        aria-hidden="true"
      >
        {b.emoji}
      </motion.span>
      <AnimatePresence>
        {n > 0 && (
          <motion.span
            key={n}
            className="pointer-events-none absolute left-1/2 top-[10%] -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-3 py-1 font-display text-[clamp(15px,4vw,20px)] font-bold text-cream"
            initial={{ opacity: 0, y: 10, scale: 0.6 }}
            animate={{ opacity: [0, 1, 1, 0], y: [10, 0, 0, -12], scale: 1 }}
            transition={{ duration: 1.4, times: [0, 0.15, 0.75, 1] }}
            aria-hidden="true"
          >
            {lampu ? (nyala ? 'nyala!' : 'mati') : b.bunyi}
          </motion.span>
        )}
      </AnimatePresence>
      <Burst fire={n} items={[b.emoji, '✨', '⭐']} count={8} radius={120} />
    </motion.button>
  )
}

function Ketuk() {
  const [hit, setHit] = useState({}) // k → berapa kali diketuk
  const nyala = (hit.lampu || 0) % 2 === 1

  const tap = (k) => {
    const n = (hit[k] || 0) + 1
    setHit((h) => ({ ...h, [k]: n }))
    // suara ElevenLabs dulu ("Guk guk!", "Tut tut!"), lalu suara aslinya (gonggongan, klakson); lampu hanya "Nyala!" / "Mati."
    const asli = BENDA.find((b) => b.k === k)?.asli
    say(k === 'lampu' ? (n % 2 ? 'bayi-nyala' : 'bayi-mati') : `bayi-${k}`, ...(asli ? [{ file: asli }] : []))
  }

  return (
    <div className="relative grid min-h-0 grid-rows-[1fr_auto] gap-4 pt-4">
      <AnimatePresence>
        {nyala && (
          <motion.div
            className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,212,92,.28),transparent_70%)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>
      <div className="mx-auto grid w-full max-w-[960px] grid-cols-2 grid-rows-3 gap-3 sm:grid-cols-3 sm:grid-rows-2 sm:gap-5">
        {BENDA.map((b) => <Ubin key={b.k} b={b} n={hit[b.k] || 0} nyala={nyala} onTap={() => tap(b.k)} />)}
      </div>
      <p className="text-center">
        <span className="mf-note text-[22px] sm:text-[26px]">ketuk gambarnya!</span>
      </p>
    </div>
  )
}

const MODES = [['angka', '🔢 Angka'], ['ketuk', '👆 Ketuk']]

export default function Bayi() {
  const [mode, setMode] = useState('angka')
  return (
    <div className="relative grid min-h-dvh grid-rows-[auto_1fr] select-none overflow-hidden px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(16px,env(safe-area-inset-top))] touch-manipulation">
      <header className="relative z-10 flex items-center justify-between gap-3">
        <a className="mf-btn mf-btn--sm mf-btn--dashed" href="#/">← keluar</a>
        <div className="flex gap-1 rounded-full bg-cream/10 p-1" role="group" aria-label="Pilih mainan">
          {MODES.map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setMode(k)}
              aria-pressed={mode === k}
              className={`rounded-full px-3 py-2.5 font-display text-[15px] font-bold transition-colors sm:px-4 sm:text-base ${mode === k ? 'bg-sun text-ink' : 'text-cream'}`}
            >
              {l}
            </button>
          ))}
        </div>
        <MusicButton />
      </header>
      {mode === 'angka' ? <Angka /> : <Ketuk />}
    </div>
  )
}
