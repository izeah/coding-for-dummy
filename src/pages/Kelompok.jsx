import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Burst, GameShell, SHAKE, buzz, cheer, ding, pick, say, shuffle } from '../ui.jsx'

// Tiap keranjang: kata (diucapkan lewat suara kelompok-<kunci>), ikon penanda, warna bingkai, dan isi bendanya.
// Ikon 🔴🟡🟢 dipakai sebagai penanda warna yang akurat, karena palet aplikasi tidak punya merah/hijau murni.
const WARNA = {
  merah: { label: 'Merah', icon: '🔴', tone: 'var(--mf-coral)', items: ['🍎', '🍓', '🍒', '🌹', '🚒', '🍅', '❤️'] },
  kuning: { label: 'Kuning', icon: '🟡', tone: 'var(--mf-sun)', items: ['🍌', '🌻', '⭐', '🐤', '🍋', '🧀'] },
  hijau: { label: 'Hijau', icon: '🟢', tone: 'var(--mf-mint)', items: ['🥦', '🐸', '🍏', '🌵', '🥒', '🍀'] },
}
const JENIS = {
  buah: { label: 'Buah', icon: '🍉', tone: 'var(--mf-coral)', items: ['🍎', '🍌', '🍇', '🍓', '🍊', '🍐'] },
  hewan: { label: 'Hewan', icon: '🐶', tone: 'var(--mf-sun)', items: ['🐱', '🐰', '🐟', '🐤', '🐸', '🐘'] },
  kendaraan: { label: 'Kendaraan', icon: '🚗', tone: 'var(--mf-ungu)', items: ['🚌', '🚲', '✈️', '🚂', '⛵', '🚀'] },
}

/* Ronde 1–2: 2 keranjang × 2 benda. Ronde 3–5: 3 keranjang × 2 benda. */
function makeRound(sets, round) {
  const keys = shuffle(Object.keys(sets)).slice(0, round < 2 ? 2 : 3)
  const items = shuffle(keys.flatMap((key) => shuffle(sets[key].items).slice(0, 2).map((e) => ({ e, key }))))
  return { keys, items: items.map((it, id) => ({ ...it, id })) }
}

function Pilah({ round, onWin, sets, intro, title }) {
  const [q] = useState(() => makeRound(sets, round))
  const [idx, setIdx] = useState(0) // benda ke-berapa yang sedang ditanya
  const [wrong, setWrong] = useState(null) // { key, t } keranjang yang salah dipilih
  const [lift, setLift] = useState(false) // kertas dinaikkan selama benda diseret, supaya tidak tertutup keranjang
  const cur = q.items[idx]
  const done = idx >= q.items.length
  const id = (it) => `pilah-${round}-${it.id}` // layoutId per ronde

  useEffect(() => { say(intro) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const put = (key) => {
    if (done) return
    if (key !== cur.key) {
      setWrong({ key, t: Math.random() })
      buzz()
      say(`salah-${pick(2)}`)
      return
    }
    setWrong(null)
    ding(idx)
    setIdx(idx + 1)
    if (idx + 1 === q.items.length) { say(`kelompok-${key}`, `benar-${pick(3)}`); cheer(); onWin() } else say(`kelompok-${key}`)
  }

  // dilepas di atas keranjang mana? (yang di bawah jari/kursor)
  const drop = (event) => {
    const p = event.changedTouches?.[0] ?? event
    const el = document.elementsFromPoint(p.clientX, p.clientY).find((e) => e.dataset?.keranjang)
    // salah/meleset: tetap di atas sampai benda selesai meluncur kembali; benar: langsung turun
    setTimeout(() => setLift(false), el?.dataset.keranjang === cur.key ? 0 : 450)
    if (el) put(el.dataset.keranjang)
  }

  return (
    <div className="grid gap-4 md:gap-6">
      <div className="mf-paper mf-paper--tilt relative grid justify-items-center gap-2 px-4 pb-4 pt-5 text-center sm:px-6" style={lift ? { zIndex: 30 } : undefined}>
        <span className="mf-kicker">ketuk keranjangnya, atau geser bendanya</span>
        <h1 className="font-display text-[clamp(22px,4.6vw,34px)] font-bold leading-tight">{title}</h1>
        <div className="relative grid h-[clamp(96px,26vw,132px)] w-full place-items-center">
          {!done && (
            <motion.div
              key={wrong ? `${cur.id}-${wrong.t}` : cur.id}
              layoutId={id(cur)}
              drag
              dragSnapToOrigin
              dragElastic={0.9}
              onDragStart={() => setLift(true)}
              onDragEnd={drop}
              whileDrag={{ scale: 1.2, rotate: -8, zIndex: 20 }}
              className="cursor-grab touch-none select-none text-[clamp(72px,20vw,104px)] leading-none active:cursor-grabbing"
              initial={wrong ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.3, rotate: -30 }}
              animate={wrong ? SHAKE : { opacity: 1, scale: 1, rotate: 0 }}
              transition={wrong ? { duration: 0.45 } : { type: 'spring', stiffness: 380, damping: 16 }}
              aria-label={`Benda yang harus dikelompokkan: ${cur.e}`}
            >
              {cur.e}
            </motion.div>
          )}
          <Burst fire={done ? 1 : 0} count={14} radius={170} />
        </div>
        {/* antrean benda berikutnya: kecil dan pudar, supaya anak tahu masih ada berapa */}
        <div className="flex min-h-7 flex-wrap justify-center gap-1.5 text-2xl leading-none opacity-40" aria-label={`${q.items.length - idx - 1} benda lagi`}>
          {q.items.slice(idx + 1).map((it) => <span key={it.id}>{it.e}</span>)}
        </div>
      </div>

      <div className={`grid gap-3 sm:gap-5 ${q.keys.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {q.keys.map((key) => {
          const set = sets[key]
          const isi = q.items.slice(0, idx).filter((it) => it.key === key)
          return (
            <motion.button
              key={key}
              type="button"
              data-keranjang={key}
              onClick={() => put(key)}
              aria-label={`Keranjang ${set.label}, isi ${isi.length}`}
              className="relative grid min-h-[clamp(132px,34vw,170px)] content-start justify-items-center gap-1 rounded-[24px] border-4 bg-cream px-2 pb-3 pt-2.5 text-ink shadow-[5px_7px_0_rgba(3,5,18,.45)]"
              style={{ borderColor: set.tone }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.95, y: 3 }}
            >
              <motion.span
                key={wrong?.key === key ? wrong.t : 'diam'}
                className="pointer-events-none grid justify-items-center gap-1"
                animate={wrong?.key === key ? { x: [0, -6, 6, -4, 4, 0] } : undefined}
                transition={{ duration: 0.4 }}
              >
                <span className="text-[clamp(30px,8vw,40px)] leading-none" aria-hidden="true">{set.icon}</span>
                <span className="font-display text-[clamp(14px,3.6vw,18px)] font-bold leading-tight">{set.label}</span>
              </motion.span>
              <span className="pointer-events-none flex flex-wrap justify-center gap-0.5 text-[clamp(22px,6vw,30px)] leading-none">
                {isi.map((it) => (
                  <motion.span key={it.id} layoutId={id(it)} transition={{ type: 'spring', stiffness: 380, damping: 26 }}>
                    {it.e}
                  </motion.span>
                ))}
              </span>
            </motion.button>
          )
        })}
      </div>
      <p className="text-center">
        <span className="mf-note text-[20px]">{done ? 'rapi, semua sudah di tempatnya!' : wrong ? 'hmm, lihat lagi ya' : 'ini masuk ke mana?'}</span>
      </p>
    </div>
  )
}

const Warna = (p) => <Pilah {...p} sets={WARNA} intro="kelompok-warna" title={<>Masukkan ke warna yang <span className="mf-hl">sama</span></>} />
const Jenis = (p) => <Pilah {...p} sets={JENIS} intro="kelompok-jenis" title={<>Ini termasuk <span className="mf-hl">apa</span>?</>} />

export default function Kelompok() {
  return (
    <GameShell
      eyebrow="Kelompokkan · 2–5 tahun"
      modes={[['warna', 'Pilah warna', Warna], ['jenis', 'Pilah jenis', Jenis]]}
      note={<>
        <b>Mengelompokkan</b> artinya memilah benda berdasarkan cirinya, seperti warna atau jenis. Komputer juga menyimpan
        <i> data</i> dalam kelompok, dan program sering memutuskan "benda ini masuk kelompok mana". Ajak si kecil memilah
        mainan di rumah: "yang merah di sini, yang kuning di sana."
      </>}
    />
  )
}
