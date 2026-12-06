import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Bito, Burst, NUMS, Reveal, TILTS, say, sfx } from '../ui.jsx'

export default function Belajar() {
  return (
    <div className="mf-wrap py-10 md:py-16">
      <header className="mb-10 grid justify-items-center text-center md:mb-14">
        <motion.span className="mf-eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>Mode balita · 2 sampai 5 tahun</motion.span>
        <motion.h1 className="mf-h1 text-[clamp(36px,5vw,60px)]" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
          Kenalan sama <span className="mf-hl">angka</span>
        </motion.h1>
        <motion.span className="mf-note mt-5 text-[22px]" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}>
          pilih satu, terus ketuk ya
        </motion.span>
      </header>

      <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-6 lg:grid-cols-5">
        {NUMS.map((it, i) => (
          <motion.li
            key={it.n}
            initial={{ opacity: 0, y: 40, scale: 0.85, rotate: TILTS[i % 5] * 3 }}
            whileInView={{ opacity: 1, y: 0, scale: 1, rotate: TILTS[i % 5] }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18, delay: (i % 5) * 0.06 }}
            whileHover={{ y: -8, rotate: 0, scale: 1.03 }}
            whileTap={{ scale: 0.94, y: 3 }}
          >
            <a
              href={`#/belajar/${it.n}`}
              className="grid justify-items-center gap-2 rounded-[22px] bg-cream px-3 pb-4 pt-5 text-center text-ink shadow-mf-lg"
              aria-label={`Angka ${it.n}, ${it.word}`}
            >
              <span className="grid size-[clamp(84px,22vw,112px)] place-items-center rounded-full font-display text-[clamp(56px,15vw,76px)] font-bold leading-none" style={{ background: it.color }}>
                {it.n}
              </span>
              <span className="font-display text-2xl font-bold">{it.word}</span>
              <span className="text-sm font-bold opacity-70">{it.emoji} {it.n} {it.thing}</span>
            </a>
          </motion.li>
        ))}
      </ul>

      <Reveal className="mf-paper mf-paper--tilt-r mx-auto mt-16 flex max-w-xl flex-wrap items-center justify-center gap-4 text-center sm:flex-nowrap sm:text-left">
        <span className="mf-float block shrink-0"><Bito size={84} happy /></span>
        <div className="grid gap-1">
          <h2 className="font-display text-2xl font-bold">Udah kenal semua?</h2>
          <p className="text-[15px] opacity-75">Coba main tebak angka. Tiap jawaban benar dapat satu bintang.</p>
        </div>
        <a className="mf-btn mf-btn--md shrink-0 px-6" href="#/tebak">Main tebak</a>
      </Reveal>
    </div>
  )
}

export function Detail({ n }) {
  const it = NUMS[n - 1]
  const [tapped, setTapped] = useState([]) // urutan benda yang sudah diketuk
  const [bounce, setBounce] = useState(0)
  const done = tapped.length === n

  useEffect(() => { say(`angka-${n}`) }, [n])

  const hear = () => { say(`angka-${n}`); sfx('pilih', n - 1); setBounce((b) => b + 1) }
  const count = (k) => {
    if (tapped.includes(k) || done) return
    const c = tapped.length
    setTapped([...tapped, k])
    sfx('pilih', c)
    if (c + 1 === n) {
      say(`angka-${n}`, `selesai-${n}`)
      window.MF?.toast(`Hebat! Ada ${n} ${it.thing}`, '🎉')
    } else say(`angka-${c + 1}`)
  }

  const prev = NUMS[n - 2]
  const next = NUMS[n]

  return (
    <div className="mf-wrap py-8 md:py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <a className="mf-btn mf-btn--sm mf-btn--dashed" href="#/belajar">← semua angka</a>
        <span className="mf-note text-[20px]">angka {n} dari 10</span>
      </div>

      <div className="grid items-start gap-10 lg:grid-cols-[.85fr_1.15fr] lg:gap-12">
        <motion.div
          className="mf-paper mx-auto grid w-full max-w-[420px] justify-items-center gap-3 px-6 pb-7 pt-8 text-center"
          initial={{ opacity: 0, scale: 0.8, rotate: -6 }}
          animate={{ opacity: 1, scale: 1, rotate: -1.2 }}
          transition={{ type: 'spring', stiffness: 220, damping: 16 }}
        >
          <span className="mf-tape" aria-hidden="true" />
          <motion.button
            key={bounce}
            type="button"
            onClick={hear}
            aria-label={`Dengar angka ${it.word}`}
            className="grid size-[clamp(180px,48vw,250px)] place-items-center rounded-full font-display text-[clamp(120px,32vw,180px)] font-bold leading-none"
            style={{ background: it.color }}
            animate={bounce ? { scale: [1, 1.18, 0.94, 1], rotate: [0, -6, 4, 0] } : undefined}
            transition={{ duration: 0.55 }}
            whileHover={{ scale: 1.04 }}
          >
            {n}
          </motion.button>
          <div className="font-display text-[44px] font-bold leading-none">{it.word}</div>
          <button className="mf-btn mf-btn--md mt-2 px-6" type="button" onClick={hear}>🔊 Dengar lagi</button>
        </motion.div>

        <motion.section
          className="mf-panel"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6 }}
          aria-labelledby="hitung-judul"
        >
          <div className="mf-sec mb-0">
            <h2 id="hitung-judul">Ayo hitung {it.thing}nya!</h2>
            <span className="mf-note">ketuk satu-satu</span>
          </div>

          <div className="relative">
            <ul className="flex flex-wrap justify-center gap-3 sm:gap-4">
              {Array.from({ length: n }, (_, k) => {
                const pos = tapped.indexOf(k)
                const on = pos >= 0
                return (
                  <motion.li
                    key={k}
                    initial={{ opacity: 0, scale: 0, rotate: -20 }}
                    animate={{ opacity: 1, scale: 1, rotate: on ? 0 : TILTS[k % 5] * 2 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 16, delay: 0.25 + k * 0.05 }}
                  >
                    <motion.button
                      type="button"
                      onClick={() => count(k)}
                      aria-label={on ? `${it.thing} ke-${pos + 1}, sudah dihitung` : `Hitung ${it.thing}`}
                      aria-pressed={on}
                      className={`relative grid size-[76px] place-items-center rounded-[20px] text-[42px] leading-none transition-colors sm:size-[88px] sm:text-[48px] ${on ? 'bg-mint' : 'border-[1.5px] border-cream/10 bg-navy-2 shadow-mf'}`}
                      whileHover={on ? undefined : { y: -4, rotate: -4 }}
                      whileTap={{ scale: 0.85 }}
                      animate={on ? { scale: [1, 1.25, 1] } : { scale: 1 }}
                    >
                      {it.emoji}
                      <AnimatePresence>
                        {on && (
                          <motion.b
                            className="absolute -right-2 -top-2 grid size-8 place-items-center rounded-full bg-sun font-display text-base text-ink shadow-[2px_3px_0_rgba(3,5,18,.4)]"
                            initial={{ scale: 0, rotate: -90 }}
                            animate={{ scale: 1, rotate: 0 }}
                            exit={{ scale: 0 }}
                          >
                            {pos + 1}
                          </motion.b>
                        )}
                      </AnimatePresence>
                    </motion.button>
                  </motion.li>
                )
              })}
            </ul>
            <Burst fire={done ? n : 0} count={14} radius={170} />
          </div>

          <div className="grid gap-2">
            <div className="flex items-baseline justify-between font-display font-bold">
              <span className="opacity-70">sudah dihitung</span>
              <span className="mf-num text-2xl text-sun">{tapped.length} / {n}</span>
            </div>
            <div className="mf-progress mf-progress--mint"><span style={{ width: `${(tapped.length / n) * 100}%` }} /></div>
          </div>

          <AnimatePresence>
            {done && (
              <motion.div
                className="mf-paper mf-paper--tilt flex flex-wrap items-center gap-4"
                initial={{ opacity: 0, y: 24, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <motion.span animate={{ y: [0, -14, 0] }} transition={{ repeat: Infinity, duration: 1.2 }} className="block">
                  <Bito size={64} happy />
                </motion.span>
                <div className="min-w-0 flex-1">
                  <b className="block font-display text-2xl leading-tight">Hebat! Ada {n} {it.thing}</b>
                  <span className="text-sm opacity-70">Mau hitung lagi atau lanjut?</span>
                </div>
                <div className="mf-row">
                  <button className="mf-btn mf-btn--md mf-btn--ink" type="button" onClick={() => setTapped([])}>Ulangi</button>
                  {next && <a className="mf-btn mf-btn--md px-5" href={`#/belajar/${next.n}`}>Angka {next.n} →</a>}
                  {!next && <a className="mf-btn mf-btn--md px-5" href="#/tebak">Main tebak →</a>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>
      </div>

      <nav className="mt-12 flex items-center justify-between gap-3" aria-label="Angka lain">
        {prev ? <a className="mf-btn mf-btn--md mf-btn--dashed px-5" href={`#/belajar/${prev.n}`}>← {prev.n} {prev.word}</a> : <span />}
        {next ? <a className="mf-btn mf-btn--md px-5" href={`#/belajar/${next.n}`}>{next.n} {next.word} →</a> : <a className="mf-btn mf-btn--md px-5" href="#/tebak">Main tebak →</a>}
      </nav>
    </div>
  )
}
