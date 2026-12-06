import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Burst, GameShell, NUMS, SHAKE, TILTS, pick, say, sfx, shuffle } from '../ui.jsx'

/* ---------- 1. Urutkan angka: ketuk 1, 2, 3, … sampai habis ---------- */
function Urutan({ round, onWin }) {
  const size = Math.min(5, 3 + round) // 3, 4, 5, 5, 5 angka
  const [cards] = useState(() => shuffle(NUMS.slice(0, size)))
  const [next, setNext] = useState(1)
  const [wrong, setWrong] = useState(null)
  const done = next > size
  const id = (n) => `urut-${round}-${n}` // layoutId per ronde, supaya ronde baru tidak terbang dari posisi ronde lama

  useEffect(() => { say('urutan-mulai') }, [])

  const tap = (n) => {
    if (done || n < next) return
    if (n !== next) {
      setWrong({ n, t: Math.random() })
      sfx('salah')
      say(`angka-${next}`) // petunjuk: sebutkan angka yang harus dicari
      return
    }
    sfx('benar', n - 1)
    setNext(n + 1)
    if (n === size) { say(`angka-${n}`, `benar-${pick(3)}`); onWin() } else say(`angka-${n}`)
  }

  return (
    <div className="grid gap-8">
      <div className="mf-paper mf-paper--tilt relative grid justify-items-center gap-4 px-4 py-6 text-center sm:px-6">
        <span className="mf-kicker">mulai dari satu</span>
        <h1 className="font-display text-[clamp(26px,4.6vw,38px)] font-bold leading-tight">
          Ketuk angkanya <span className="mf-hl">berurutan</span>
        </h1>
        <ol className="mf-viz flex w-full justify-center gap-2 p-3 sm:gap-3 sm:p-4" aria-label={`${next - 1} dari ${size} angka sudah urut`}>
          {NUMS.slice(0, size).map((it) => (
            <li key={it.n} className="grid size-[clamp(46px,12vw,68px)] place-items-center rounded-full border-2 border-dashed border-cream/20">
              {it.n < next && (
                <motion.span
                  layoutId={id(it.n)}
                  className="grid size-full place-items-center rounded-full font-display text-[clamp(24px,6.5vw,36px)] font-bold text-ink"
                  style={{ background: it.color }}
                  transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                >
                  {it.n}
                </motion.span>
              )}
            </li>
          ))}
        </ol>
        <Burst fire={done ? 1 : 0} count={14} radius={170} />
      </div>

      <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
        {cards.map((it, k) =>
          it.n < next ? (
            <span key={it.n} className="size-[clamp(84px,22vw,112px)]" aria-hidden="true" />
          ) : (
            <motion.button
              key={wrong?.n === it.n ? `${it.n}-${wrong.t}` : it.n}
              layoutId={id(it.n)}
              type="button"
              onClick={() => tap(it.n)}
              aria-label={`Angka ${it.n}, ${it.word}`}
              className="grid size-[clamp(84px,22vw,112px)] place-items-center rounded-full font-display text-[clamp(44px,12vw,60px)] font-bold leading-none text-ink shadow-[5px_7px_0_rgba(3,5,18,.45)]"
              style={{ background: it.color }}
              initial={wrong?.n === it.n ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.4 }}
              animate={wrong?.n === it.n ? SHAKE : { opacity: 1, scale: 1, rotate: TILTS[k % 5] }}
              transition={wrong?.n === it.n ? { duration: 0.45 } : { type: 'spring', stiffness: 320, damping: 18, delay: 0.15 + k * 0.07 }}
              whileHover={{ scale: 1.08, rotate: 0 }}
              whileTap={{ scale: 0.88 }}
            >
              <span className="mf-bob block" style={{ animationDelay: `${-k * 0.6}s` }}>{it.n}</span>
            </motion.button>
          ),
        )}
      </div>
      <p className="text-center">
        <span className="mf-note text-[20px]">{done ? 'yey, urut semua!' : wrong ? `cari angka ${NUMS[next - 1].word} dulu ya` : 'satu, dua, tiga…'}</span>
      </p>
    </div>
  )
}

/* ---------- 2. Tebak pola: 🍎🐟🍎🐟🍎 ❓ ---------- */
const PATTERNS = [[0, 1], [0, 1], [0, 0, 1], [0, 1, 1], [0, 1, 2]] // AB, AB, AAB, ABB, ABC

function makePola(round) {
  const pat = PATTERNS[round]
  const items = shuffle(NUMS).slice(0, 4).map((it) => it.emoji) // 4 benda beda: untuk pola + 1 pengecoh
  // pola 2 benda: tampil 4–5, pola 3 benda: 5–6 (biar pengulangannya kelihatan, tapi muat di layar HP)
  const shown = (pat.length === 2 ? 4 : 5) + Math.floor(Math.random() * 2)
  const seq = Array.from({ length: shown + 1 }, (_, i) => items[pat[i % pat.length]])
  const used = [...new Set(pat)].map((i) => items[i])
  return { seq: seq.slice(0, shown), answer: seq[shown], opts: shuffle(used.length === 3 ? used : [...used, items[3]]) }
}

function Pola({ round, onWin }) {
  const [q] = useState(() => makePola(round))
  const [got, setGot] = useState(null) // indeks opsi benar setelah ditebak
  const [wrong, setWrong] = useState(null)
  const id = (k) => `pola-${round}-${k}`

  useEffect(() => { say('pola-tanya') }, [])

  const choose = (k) => {
    if (got !== null) return
    if (q.opts[k] !== q.answer) {
      setWrong({ k, t: Math.random() })
      sfx('salah')
      say(`salah-${pick(2)}`)
      return
    }
    setGot(k)
    sfx('benar')
    say(`benar-${pick(3)}`)
    onWin()
  }

  return (
    <div className="grid gap-8">
      <div className="mf-paper mf-paper--tilt relative grid justify-items-center gap-4 px-4 py-6 text-center sm:px-6">
        <span className="mf-kicker">lihat yang berulang</span>
        <h1 className="font-display text-[clamp(26px,4.6vw,38px)] font-bold leading-tight">
          Apa yang <span className="mf-hl">selanjutnya</span>?
        </h1>
        <ol className="mf-viz flex w-full items-center justify-center gap-1 p-3 sm:gap-2 sm:p-4" aria-label={`Pola: ${q.seq.join(' ')}, lalu?`}>
          {q.seq.map((e, i) => (
            <motion.li
              key={i}
              className="grid size-[clamp(38px,10vw,64px)] place-items-center"
              initial={{ opacity: 0, y: 16, scale: 0.4 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 16, delay: 0.1 + i * 0.12 }}
            >
              {/* gelombang kecil berjalan dari kiri ke kanan supaya iramanya terasa */}
              <motion.span
                className="block text-[clamp(26px,7vw,46px)] leading-none"
                animate={{ scale: [1, 1.22, 1] }}
                transition={{ duration: 0.45, delay: 1 + i * 0.35, repeat: Infinity, repeatDelay: (q.seq.length - 1) * 0.35 + 0.8 }}
              >
                {e}
              </motion.span>
            </motion.li>
          ))}
          <li className="grid size-[clamp(38px,10vw,64px)] place-items-center rounded-full border-2 border-dashed border-sun/70">
            {got === null ? (
              <motion.span
                className="font-display text-[clamp(22px,6vw,36px)] font-bold text-sun"
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              >
                ?
              </motion.span>
            ) : (
              <motion.span layoutId={id(got)} className="block text-[clamp(26px,7vw,46px)] leading-none" transition={{ type: 'spring', stiffness: 380, damping: 26 }}>
                {q.answer}
              </motion.span>
            )}
          </li>
        </ol>
        <Burst fire={got === null ? 0 : 1} count={12} radius={160} />
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-6">
        {q.opts.map((e, k) =>
          got === k ? (
            <span key={k} className="aspect-square" aria-hidden="true" />
          ) : (
            <motion.button
              key={wrong?.k === k ? `${k}-${wrong.t}` : k}
              layoutId={id(k)}
              type="button"
              onClick={() => choose(k)}
              aria-label={`Pilih ${NUMS.find((it) => it.emoji === e).thing}`}
              className="grid aspect-square place-items-center rounded-[28px] text-[clamp(52px,13vw,88px)] leading-none shadow-[7px_9px_0_rgba(3,5,18,.45)]"
              // tanda merah hanya selama belum ketemu jawabannya; setelah itu semua opsi meredup bareng
              style={{ background: got === null && wrong?.k === k ? 'var(--mf-coral)' : 'var(--mf-cream)' }}
              initial={wrong?.k === k ? { opacity: 1, scale: 1 } : { opacity: 0, y: 30 }}
              animate={got === null && wrong?.k === k ? SHAKE : { opacity: got === null ? 1 : 0.35, y: 0, scale: 1, rotate: [-1.2, 1, -0.8][k] }}
              transition={got === null && wrong?.k === k ? { duration: 0.45 } : { type: 'spring', stiffness: 300, damping: 18, delay: got === null && !wrong ? 0.5 + k * 0.08 : 0 }}
              whileHover={{ y: -6, rotate: 0 }}
              whileTap={{ scale: 0.9, y: 4 }}
            >
              {e}
            </motion.button>
          ),
        )}
      </div>
      <p className="text-center">
        <span className="mf-note text-[20px]">{got !== null ? 'betul, polanya berulang!' : wrong ? 'nggak apa-apa, lihat lagi polanya' : 'ketuk yang cocok'}</span>
      </p>
    </div>
  )
}

/* ---------- Halaman ---------- */
export default function UrutanPola() {
  return (
    <GameShell
      eyebrow="Urutan & pola · 2 sampai 5 tahun"
      modes={[['urutan', 'Urutkan angka', Urutan], ['pola', 'Tebak pola', Pola]]}
      note={<>
        <b>Urutan</b> itu dasar ngoding: komputer menjalankan perintah satu per satu, dari awal sampai akhir.{' '}
        <b>Pola</b> adalah sesuatu yang berulang, sama seperti <i>loop</i> di program. Ajak si kecil menyebut polanya keras-keras:
        "apel, ikan, apel, ikan…"
      </>}
    />
  )
}
