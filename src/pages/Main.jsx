import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Burst, Finish, NUMS, Stars, idle, say, sfx } from '../ui.jsx'

const GOAL = 5
const rand = (max) => 1 + Math.floor(Math.random() * max)

function makeQ(max, prev) {
  let a
  do a = rand(max); while (a === prev)
  const opts = new Set([a])
  while (opts.size < 3) opts.add(rand(max))
  return {
    a,
    opts: [...opts].sort(() => Math.random() - 0.5),
    type: Math.random() < 0.5 ? 'cari' : 'hitung',
    obj: NUMS[rand(10) - 1],
    id: Math.random(),
  }
}

const ask = (q) => say(q.type === 'cari' ? `cari-${q.a}` : `berapa-${q.obj.n}`)

export default function Main() {
  const [max, setMax] = useState(5)
  const [q, setQ] = useState(() => makeQ(5))
  const [score, setScore] = useState(0)
  const [pick, setPick] = useState(null) // { n, ok }

  useEffect(() => { if (score < GOAL) ask(q) }, [q]) // eslint-disable-line react-hooks/exhaustive-deps

  const restart = (m = max) => { setMax(m); setScore(0); setPick(null); setQ(makeQ(m)) }

  const answer = (n) => {
    if (pick?.ok) return
    if (n !== q.a) {
      setPick({ n, ok: false, t: Math.random() })
      sfx('salah')
      say(`salah-${rand(2)}`)
      return
    }
    setPick({ n, ok: true })
    sfx('benar')
    const s = score + 1
    say(s === GOAL ? 'hore' : `benar-${rand(3)}`)
    // soal berikutnya menunggu pujian selesai diucapkan; di akhir, 'hore' justru diputar bersama layar selesai
    new Promise((r) => setTimeout(r, 1300))
      .then(() => (s < GOAL ? idle().then(() => new Promise((r) => setTimeout(r, 500))) : null))
      .then(() => {
        setScore(s)
        setPick(null)
        if (s < GOAL) setQ(makeQ(max, q.a))
      })
  }

  const finished = score >= GOAL

  return (
    <div className="mf-wrap max-w-[860px] py-8 md:py-12">
      <header className="relative grid justify-items-center gap-4 text-center">
        <a className="mf-btn mf-btn--sm mf-btn--dashed justify-self-start max-md:mb-1 md:absolute md:left-0 md:top-0" href="#/main">← keluar</a>
        <span className="mf-eyebrow mb-0">Main tebak angka</span>
        <div className="mf-tabs" role="tablist" aria-label="Pilih rentang angka">
          {[5, 10].map((m) => (
            <button key={m} role="tab" type="button" aria-selected={max === m} onClick={() => max !== m && restart(m)}>
              1 sampai {m}
            </button>
          ))}
        </div>
        <Stars score={score} goal={GOAL} />
      </header>

      <AnimatePresence mode="wait">
        {finished ? (
          <Finish key="selesai">
            <button className="mf-btn mf-btn--md px-6" type="button" onClick={() => restart()}>Main lagi</button>
            <a className="mf-btn mf-btn--md mf-btn--ink px-6" href="#/pola">Urutan & pola</a>
          </Finish>
        ) : (
          <motion.div
            key={q.id}
            className="mt-8 grid gap-8"
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          >
            <div className="mf-paper mf-paper--tilt grid justify-items-center gap-3 px-5 py-6 text-center">
              <span className="mf-kicker">{q.type === 'cari' ? 'dengar, lalu cari' : 'hitung, lalu pilih'}</span>
              {q.type === 'cari' ? (
                <h1 className="font-display text-[clamp(28px,5vw,40px)] font-bold leading-tight">
                  Mana angka <span className="mf-hl">{NUMS[q.a - 1].word}</span>?
                </h1>
              ) : (
                <>
                  <h1 className="font-display text-[clamp(28px,5vw,40px)] font-bold leading-tight">
                    Ada berapa <span className="mf-hl">{q.obj.thing}</span>?
                  </h1>
                  <div className="mf-viz flex w-full flex-wrap justify-center gap-2 p-4 text-[clamp(32px,7vw,44px)] leading-none" aria-label={`${q.a} ${q.obj.thing}`}>
                    {Array.from({ length: q.a }, (_, k) => (
                      <motion.span key={k} initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 14, delay: 0.15 + k * 0.07 }}>
                        {q.obj.emoji}
                      </motion.span>
                    ))}
                  </div>
                </>
              )}
              <button className="mf-btn mf-btn--sm mf-btn--ink" type="button" onClick={() => ask(q)}>🔊 dengar soal</button>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-6">
              {q.opts.map((n, k) => {
                const wrong = pick && !pick.ok && pick.n === n
                const right = pick?.ok && n === q.a
                return (
                  <motion.button
                    key={wrong ? `${n}-${pick.t}` : n}
                    type="button"
                    onClick={() => answer(n)}
                    aria-label={`Angka ${n}`}
                    className="relative grid aspect-square place-items-center rounded-[28px] font-display text-[clamp(56px,14vw,104px)] font-bold leading-none text-ink shadow-[7px_9px_0_rgba(3,5,18,.45)]"
                    style={{ background: right ? 'var(--mf-mint)' : wrong ? 'var(--mf-coral)' : 'var(--mf-cream)' }}
                    // salah = dipasang ulang (key baru) lalu digoyang dari posisi diam
                    initial={wrong ? { opacity: 1, y: 0 } : { opacity: 0, y: 30, rotate: 0 }}
                    animate={
                      // opacity & y wajib tetap ada: kunci yang hilang dari `animate` dikembalikan framer ke nilai `initial`
                      wrong ? { opacity: 1, y: 0, x: [0, -14, 14, -10, 10, 0], rotate: [0, -4, 4, 0] }
                        : right ? { opacity: 1, y: 0, scale: [1, 1.2, 1.05], rotate: [0, -6, 0] }
                          : { opacity: 1, y: 0, rotate: [-1.2, 1, -0.8][k] }
                    }
                    transition={wrong || right ? { duration: 0.5 } : { type: 'spring', stiffness: 300, damping: 18, delay: 0.2 + k * 0.08 }}
                    whileHover={{ y: -6, rotate: 0 }}
                    whileTap={{ scale: 0.9, y: 4 }}
                  >
                    {n}
                    {right && <Burst fire={1} count={10} radius={120} />}
                  </motion.button>
                )
              })}
            </div>
            <p className="text-center"><span className="mf-note text-[20px]">{pick && !pick.ok ? 'nggak apa-apa, coba lagi!' : 'ketuk jawabannya'}</span></p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
