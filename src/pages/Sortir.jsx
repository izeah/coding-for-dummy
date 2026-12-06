import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Bito, Burst, GameShell, SHAKE, idle, pick, say, sfx, shuffle } from '../ui.jsx'

// Warna memakai suara kelompok-<kunci> yang sudah ada; jenis memakai sortir-<kunci>.
const WARNA = { merah: 'var(--mf-coral)', kuning: 'var(--mf-sun)', hijau: 'var(--mf-mint)' }
const JENIS = ['bola', 'balok', 'beruang']
const INK = '#1B2346'
const CREAM = '#FFF3D6'

// Ronde 1–2: 2 kotak · 3–5: 3 kotak · 4–5: ban lebih cepat · mode Aturan berubah: `sw` = urutan benda tempat aturan berganti.
// dur = detik benda menempuh ban sampai titik sortir (benda menunggu di sana, tidak ada hukuman telat).
const CFG = {
  warna: [{ k: 2, n: 4, dur: 2.6 }, { k: 2, n: 5, dur: 2.2 }, { k: 3, n: 5, dur: 2.2 }, { k: 3, n: 6, dur: 1.5 }, { k: 3, n: 6, dur: 1 }],
  aturan: [{ k: 2, n: 6, dur: 2.6, sw: [3] }, { k: 2, n: 6, dur: 2.2, sw: [3] }, { k: 3, n: 6, dur: 2.2, sw: [3] }, { k: 3, n: 6, dur: 1.5, sw: [3] }, { k: 3, n: 8, dur: 1.2, sw: [3, 6] }],
}

function makeRound(cfg, aturan) {
  const colors = shuffle(Object.keys(WARNA)).slice(0, cfg.k)
  const types = shuffle(JENIS).slice(0, cfg.k)
  const sw = cfg.sw ?? []
  const seg = (i) => sw.filter((s) => s <= i).length
  const rule = (i) => (seg(i) % 2 ? 'jenis' : 'warna')
  const segStart = (i) => sw.filter((s) => s <= i).at(-1) ?? 0
  const slotOf = (it, r) => (r === 'warna' ? colors.indexOf(it.w) : types.indexOf(it.t))
  const items = []
  while (items.length < cfg.n) {
    const w = colors[pick(cfg.k) - 1], t = types[pick(cfg.k) - 1], prev = items.at(-1)
    if (prev && prev.w === w && prev.t === t) continue
    // mode aturan: kotak berdasarkan warna dan berdasarkan jenis selalu beda, jadi anak harus membaca aturannya
    if (aturan && colors.indexOf(w) === types.indexOf(t)) continue
    items.push({ id: items.length, w, t })
  }
  return { colors, types, items, rule, segStart, slotOf, dur: cfg.dur, k: cfg.k, seg }
}

/* ---------- gambar datar bergaya Bito ---------- */
function ToyShape({ type, c, fx = '#3A3350', st = CREAM }) {
  return (
    <>
      <ellipse cx="50" cy="94" rx="30" ry="5" fill={INK} opacity=".15" />
      {type === 'bola' && (
        <>
          <circle cx="50" cy="52" r="38" fill={c} />
          <path d="M16 42Q50 60 84 42" stroke={st} strokeWidth="7" fill="none" opacity=".6" strokeLinecap="round" />
          <path d="M18 66Q50 82 82 66" stroke={st} strokeWidth="7" fill="none" opacity=".6" strokeLinecap="round" />
          <circle cx="35" cy="33" r="7" fill="#fff" opacity=".45" />
        </>
      )}
      {type === 'balok' && (
        <>
          <path d="M50 12 88 30 50 48 12 30Z" fill={c} />
          <path d="M50 12 88 30 50 48 12 30Z" fill="#fff" opacity=".4" />
          <path d="M12 30 50 48V90L12 72Z" fill={c} />
          <path d="M50 48 88 30V72L50 90Z" fill={c} />
          <path d="M50 48 88 30V72L50 90Z" fill={INK} opacity=".22" />
          <circle cx="31" cy="62" r="8" fill={st} opacity=".7" />
        </>
      )}
      {type === 'beruang' && (
        <>
          <circle cx="24" cy="30" r="14" fill={c} />
          <circle cx="76" cy="30" r="14" fill={c} />
          <circle cx="24" cy="30" r="7" fill={CREAM} opacity=".7" />
          <circle cx="76" cy="30" r="7" fill={CREAM} opacity=".7" />
          <circle cx="50" cy="56" r="34" fill={c} />
          <ellipse cx="50" cy="68" rx="15" ry="11" fill={CREAM} opacity=".85" />
          <ellipse cx="50" cy="63" rx="5" ry="3.5" fill={fx} />
          <circle cx="37" cy="50" r="4" fill={fx} />
          <circle cx="63" cy="50" r="4" fill={fx} />
          <path d="M45 72q5 4 10 0" fill="none" stroke={fx} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
    </>
  )
}
const Toy = ({ type, c, fx, st, className }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true"><ToyShape type={type} c={c} fx={fx} st={st} /></svg>
)

/* Kotak: bagian belakang (bibir), isi yang menyembul, lalu badan depan menutupi separuh bawah isinya.
   Penanda aturan ada di lencana depan: titik warna (aturan warna) atau siluet mainan (aturan jenis). */
function Box({ slot, rule, color, type, tally, hint, wrong, flash, onPick, label }) {
  const body = rule === 'warna' ? color : 'var(--mf-moon-2)'
  const vk = flash?.slot === slot ? `f${flash.t}` : wrong?.slot === slot ? `w${wrong.t}` : 'n'
  return (
    <motion.button
      type="button"
      data-kotak={slot}
      onClick={() => onPick(slot)}
      aria-label={label}
      className="relative block w-full"
      animate={hint ? { scale: [1, 1.07, 1] } : { scale: 1 }}
      transition={hint ? { repeat: Infinity, duration: 1 } : { duration: 0.2 }}
      whileTap={{ scale: 0.94, y: 3 }}
    >
      <motion.div
        key={vk}
        className="pointer-events-none relative aspect-[140/120] w-full"
        initial={false}
        animate={vk[0] === 'f' ? { scale: [1, 1.1, 0.97, 1] } : vk[0] === 'w' ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
        transition={{ duration: 0.4 }}
      >
        <svg viewBox="0 0 140 120" className="absolute inset-0 size-full" aria-hidden="true">
          <rect x="14" y="14" width="112" height="44" rx="14" fill={body} />
          <rect x="14" y="14" width="112" height="44" rx="14" fill={INK} opacity=".45" />
        </svg>
        <div className="absolute inset-x-[10%] top-[-40%] flex h-[80%] flex-wrap content-end items-end justify-center">
          {tally.slice(-4).map((it, i, a) => (
            <motion.span
              key={it.id}
              className="-mx-0.5 block aspect-square w-[38%]"
              initial={i === a.length - 1 && vk[0] === 'f' ? { scale: 0, y: -20 } : false}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 16 }}
            >
              <Toy type={it.t} c={WARNA[it.w]} className="size-full" />
            </motion.span>
          ))}
        </div>
        <svg viewBox="0 0 140 120" className="absolute inset-0 size-full" aria-hidden="true">
          <path d="M14 50H126L118 110Q117 116 111 116H29Q23 116 22 110Z" fill={body} />
          <path d="M14 50H126L124 62H16Z" fill={INK} opacity=".12" />
          <rect x="8" y="42" width="124" height="16" rx="8" fill={body} />
          <rect x="8" y="42" width="124" height="16" rx="8" fill="#fff" opacity=".28" />
          <circle cx="70" cy="86" r="21" fill={CREAM} />
          {rule === 'warna'
            ? <circle cx="70" cy="86" r="14" fill={color} />
            : <svg x="52" y="68" width="36" height="36" viewBox="0 0 100 100"><ToyShape type={type} c={INK} fx={CREAM} /></svg>}
        </svg>
      </motion.div>
    </motion.button>
  )
}

function Sortir({ round, onWin, aturan }) {
  const [q] = useState(() => makeRound(CFG[aturan ? 'aturan' : 'warna'][round], aturan))
  const n = q.items.length
  const [idx, setIdx] = useState(0) // benda yang sedang di ban
  const [bidx, setBidx] = useState(0) // yang ditampilkan kotak (menyusul sebentar saat aturan berganti, supaya isinya sempat masuk)
  const [lock, setLock] = useState(false) // jeda antar benda
  const [wrong, setWrong] = useState(null)
  const [flash, setFlash] = useState(null)
  const [lift, setLift] = useState(false) // panel dinaikkan selama benda diseret, supaya tidak tertutup kotak
  const [hint, setHint] = useState(false)
  const alive = useRef(true)
  const done = idx >= n
  const cur = q.items[idx]
  const view = Math.min(bidx, n - 1)
  const rule = q.rule(view)
  const start = q.segStart(view)

  useEffect(() => {
    alive.current = true
    // ronde pertama: penjelasan aturan dulu; tiap ronde: tanya "Mainan ini masuk ke mana?" lalu sebut benda pertama
    say(...(round === 0 ? [aturan ? 'sortir-aturan' : 'sortir-warna'] : []), 'mainan-masuk-mana', `sortir-${q.items[0].t}`)
    return () => { alive.current = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // anak diam lama: pertanyaan diulang (5 dtk setelah suara terakhir selesai), lalu kotak yang benar bergoyang
  useEffect(() => {
    setHint(false)
    if (done || lock) return
    let off = false, ask
    idle().then(() => { if (!off) ask = setTimeout(() => say('mainan-masuk-mana', `sortir-${cur.t}`), 5000) })
    const t = setTimeout(() => setHint(true), 9000)
    return () => { off = true; clearTimeout(ask); clearTimeout(t) }
  }, [idx, lock, done])

  const put = (slot) => {
    if (lock || done) return
    const r = q.rule(idx)
    if (q.slotOf(cur, r) !== slot) {
      setWrong({ slot, t: Math.random() })
      sfx('salah')
      say(`salah-${pick(2)}`)
      return
    }
    setWrong(null)
    setFlash({ slot, t: Math.random() })
    sfx('benar', idx)
    const clip = r === 'warna' ? `kelompok-${q.colors[slot]}` : `sortir-${q.types[slot]}`
    const next = idx + 1
    setIdx(next)
    if (next === n) {
      setBidx(next)
      say(clip, `benar-${pick(3)}`)
      onWin()
      return
    }
    const nr = q.rule(next)
    const ganti = nr !== r
    say(clip, ...(ganti ? [`sortir-ganti-${nr}`] : []), `sortir-${q.items[next].t}`)
    setLock(true)
    if (ganti) setTimeout(() => alive.current && setBidx(next), 450)
    else setBidx(next)
    setTimeout(() => alive.current && setLock(false), ganti ? 900 : 550)
  }

  // dilepas di atas kotak mana? (yang di bawah jari/kursor)
  const drop = (event) => {
    const p = event.changedTouches?.[0] ?? event
    const el = document.elementsFromPoint(p.clientX, p.clientY).find((e) => e.dataset?.kotak)
    const slot = el ? Number(el.dataset.kotak) : null
    setTimeout(() => setLift(false), slot !== null && q.slotOf(cur, q.rule(idx)) === slot ? 0 : 450)
    if (slot !== null) put(slot)
  }

  const period = 0.25 + q.dur * 0.35 // ban lebih cepat = garis ban berputar lebih cepat
  return (
    <div className="grid gap-4 md:gap-6">
      <div className="mf-paper mf-paper--tilt relative grid justify-items-center gap-2 px-3 pb-3 pt-5 text-center sm:px-6" style={lift ? { zIndex: 30 } : undefined}>
        <span className="mf-kicker">ketuk kotaknya, atau geser mainannya</span>
        <h1 className="font-display text-[clamp(22px,4.6vw,34px)] font-bold leading-tight">Mainan ini masuk <span className="mf-hl">ke mana</span>?</h1>

        {/* penanda aturan yang berlaku */}
        <div className="flex items-center justify-center gap-3">
          <motion.span key={`${rule}-${start}`} animate={{ rotate: [0, -12, 12, -6, 0], y: [0, -8, 0] }} transition={{ duration: 0.6 }} className="block w-[56px] rounded-full bg-ungu-2 p-1">
            <Bito size="100%" happy={done} />
          </motion.span>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${rule}-${start}`}
              role="status"
              aria-label={`Aturan sekarang: lihat ${rule}`}
              className="flex items-center gap-2 rounded-2xl bg-ink px-3 py-1.5 text-cream"
              initial={{ scale: 0.6, opacity: 0, rotate: -6 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <span className="font-display text-[clamp(15px,3.8vw,19px)] font-bold">Lihat {rule}</span>
              <span className="flex items-center gap-1">
                {rule === 'warna'
                  ? q.colors.map((c) => <span key={c} className="block size-5 rounded-full border-2 border-cream" style={{ background: WARNA[c] }} />)
                  : q.types.map((t) => <Toy key={t} type={t} c={CREAM} fx={INK} st={INK} className="size-7" />)}
              </span>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ban berjalan */}
        <div className="relative h-[clamp(124px,31vw,156px)] w-full">
          <div className="absolute inset-x-0 bottom-0 h-[26px] overflow-hidden rounded-full bg-deep shadow-[0_5px_0_rgba(3,5,18,.35)]" aria-hidden="true">
            <motion.div
              className="absolute inset-0"
              style={{ backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,243,214,.2) 0 12px, transparent 12px 24px)', backgroundSize: '24px 100%' }}
              animate={{ backgroundPositionX: ['0px', '-24px'] }}
              transition={{ repeat: Infinity, duration: period / 2, ease: 'linear' }}
            />
            <span className="absolute left-1.5 top-1.5 size-3.5 rounded-full bg-cream/70" />
            <span className="absolute right-1.5 top-1.5 size-3.5 rounded-full bg-cream/70" />
          </div>
          <div className="absolute bottom-[20px] left-1/2 h-[10px] w-[clamp(96px,26vw,130px)] -translate-x-1/2 rounded-full border-2 border-dashed border-ink/25" aria-hidden="true" />
          <div className="absolute bottom-[14px] left-0 z-[2] h-[clamp(70px,18vw,96px)] w-[clamp(24px,7vw,38px)] rounded-r-[18px] bg-ink" aria-hidden="true" />
          <AnimatePresence>
            {!done && !lock && (
              <motion.div
                key={cur.id}
                className="absolute bottom-[22px] z-[1]"
                style={{ x: '-50%' }}
                initial={{ left: '14%', opacity: 0 }}
                animate={{ left: '50%', opacity: 1 }}
                exit={{ scale: 0.3, opacity: 0, transition: { duration: 0.2 } }}
                transition={{ left: { duration: q.dur, ease: 'linear' }, opacity: { duration: Math.min(0.5, q.dur * 0.3) } }}
              >
                <motion.div
                  key={wrong ? `w${wrong.t}` : 'ok'}
                  drag
                  dragSnapToOrigin
                  dragElastic={0.9}
                  onDragStart={() => setLift(true)}
                  onDragEnd={drop}
                  whileDrag={{ scale: 1.2, rotate: -8, zIndex: 20 }}
                  className="size-[clamp(84px,22vw,116px)] cursor-grab touch-none select-none active:cursor-grabbing"
                  initial={wrong ? { opacity: 1, scale: 1 } : false}
                  animate={wrong ? SHAKE : { opacity: 1, scale: 1 }}
                  transition={{ duration: 0.45 }}
                  role="img"
                  aria-label={`Mainan: ${cur.t} ${cur.w}`}
                >
                  <Toy type={cur.t} c={WARNA[cur.w]} className="pointer-events-none size-full" />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
          <Burst fire={done ? 1 : 0} count={14} radius={170} />
        </div>
      </div>

      <motion.div
        key={`${rule}-${start}`}
        className={`grid w-full gap-3 sm:gap-5 ${q.k === 3 ? 'grid-cols-3' : 'mx-auto max-w-[460px] grid-cols-2'}`}
        initial={start ? { rotateY: 90, opacity: 0 } : false}
        animate={{ rotateY: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
        style={{ perspective: 800 }}
      >
        {Array.from({ length: q.k }, (_, slot) => (
          <Box
            key={slot}
            slot={slot}
            rule={rule}
            color={WARNA[q.colors[slot]]}
            type={q.types[slot]}
            tally={q.items.slice(start, bidx).filter((it) => q.slotOf(it, rule) === slot)}
            hint={hint && !lock && !done && q.slotOf(cur, q.rule(idx)) === slot}
            wrong={wrong}
            flash={flash}
            onPick={put}
            label={`Kotak ${rule === 'warna' ? q.colors[slot] : q.types[slot]}`}
          />
        ))}
      </motion.div>
      <p className="text-center">
        <span className="mf-note text-[20px]">{done ? 'rapi, semua sudah masuk!' : wrong ? 'hmm, lihat tandanya lagi ya' : 'lihat tanda di kotak'}</span>
      </p>
    </div>
  )
}

const Warna = (p) => <Sortir {...p} />
const Aturan = (p) => <Sortir {...p} aturan />

export default function SortirGame() {
  return (
    <GameShell
      eyebrow="Sortir mainan · 3–5 tahun"
      modes={[['warna', 'Sortir warna', Warna], ['aturan', 'Aturan berubah', Aturan]]}
      note={<>
        <b>Aturan dan kondisi.</b> Setiap mainan diperiksa dulu cirinya (warna atau jenis), lalu dikirim ke kotak yang cocok.
        Program juga bekerja begitu: <i>kalau</i> cirinya begini, <i>maka</i> kirim ke sana. Di mode "Aturan berubah", aturannya
        ganti di tengah jalan, seperti program yang diperbarui. Ajak si kecil membereskan mainan: "sekarang yang merah dulu,
        habis itu yang bola."
      </>}
    />
  )
}
