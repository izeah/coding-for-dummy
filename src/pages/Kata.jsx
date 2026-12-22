import { AnimatePresence, motion } from 'framer-motion'
import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Burst, Finish, MusicButton, Reveal, SHAKE, Stars, TILTS, idle, say, sfx, shuffle } from '../ui.jsx'
import { KATEGORI, cap, kode, slug, tumpukan } from '../kata/index.js'
import Angkasa from '../kata/Angkasa.jsx'
import Warna from '../kata/Warna.jsx'
import Buah from '../kata/Buah.jsx'
import Kendaraan from '../kata/Kendaraan.jsx'
import Tubuh from '../kata/Tubuh.jsx'
import Popup from '../kata/Popup.jsx'

const Planet3D = lazy(() => import('../three/Planet3D.jsx')) // Three.js dimuat hanya saat kartu planet besar tampil
const Model3D = lazy(() => import('../three/Model3D.jsx')) // hewan, kendaraan, benda: model 3D beranimasi di kartu besar
const ADA_3D = ['hewan', 'kendaraan', 'benda', 'buah']
// benda angkasa dengan adegan 3D sendiri (planet, bulan, bintang memakai Planet3D); nama harus sama dengan resep di three/model/angkasa.js
const ANGKASA_3D = new Set(['Aurora', 'Bintang jatuh', 'Meteorit', 'Nebula', 'Satelit', 'Bima Sakti', 'Astronot', 'Meteor', 'Komet', 'Parabola', 'Stasiun luar angkasa', 'Observatorium', 'Modul pendarat', 'Piring terbang', 'Roket', 'Teleskop', 'Wahana antariksa',
  'Planet bercincin', 'Saturnus', 'Uranus', 'Penjelajah Mars', 'Andromeda', 'Lubang hitam', 'Bulan purnama', 'Bulan sabit', 'Galaksi', 'Pesawat ulang-alik', 'Asteroid', 'Bendera di Bulan', 'Sabuk asteroid', 'Alfa Centauri'])

/* Kenal kata (#/kata): kosakata bergambar untuk si kecil 1–3 tahun.
   Kenalan = satu gambar besar, diucapkan namanya (+ suara asli hewan); ketuk gambarnya = popup gambar jauh lebih besar
   (model 3D bisa diputar, dimiringkan, di-zoom; panah pindah kata tanpa menutup popup), geser kartu/ketuk panah
   untuk kata berikutnya. Cari = dengar nama, lalu ketuk gambar yang benar dari 2–4 pilihan; 5 bintang = selesai.
   Randomizer: tumpukan kata dikocok (tidak terulang sebelum 100 kata keluar), gaya muncul, gerak saat diketuk,
   dan warna latar gambar juga diacak, jadi tiap kartu terasa baru. */

const GOAL = 5
// kata dari kategori luar angkasa (juga di mode Campur semua, lewat it.kat)
const isAngkasa = (kat, it) => (it.kat ?? kat).id === 'angkasa'
const WARNA = ['var(--mf-sun)', 'var(--mf-mint)', 'var(--mf-coral)', 'var(--mf-ungu)', 'var(--mf-blush)']
const rnd = (a) => a[Math.floor(Math.random() * a.length)]

// gaya muncul (dipilih acak tiap kartu)
const MASUK = [
  { initial: { scale: 0, rotate: -40 }, animate: { scale: 1, rotate: 0 }, transition: { type: 'spring', stiffness: 260, damping: 12 } },
  { initial: { y: -320, rotate: 12 }, animate: { y: 0, rotate: 0 }, transition: { type: 'spring', stiffness: 200, damping: 11 } },
  { initial: { x: 320, rotate: 30 }, animate: { x: 0, rotate: 0 }, transition: { type: 'spring', stiffness: 220, damping: 14 } },
  { initial: { scale: 0.2, rotate: 540 }, animate: { scale: 1, rotate: 0 }, transition: { type: 'spring', stiffness: 120, damping: 14 } },
  { initial: { y: 240, scaleY: 0.4 }, animate: { y: 0, scaleY: 1 }, transition: { type: 'spring', stiffness: 260, damping: 10 } },
]
// gerak saat gambar diketuk (dipilih acak)
const GERAK = [
  { y: [0, -60, 0, -24, 0], scaleY: [1, 1.1, 0.85, 1.05, 1] }, // lompat
  { rotate: [0, -16, 16, -10, 10, 0] }, // goyang
  { rotate: [0, 360], scale: [1, 0.8, 1] }, // putar
  { scaleX: [1, 1.3, 0.85, 1.1, 1], scaleY: [1, 0.7, 1.2, 0.95, 1] }, // membal
  { x: [0, -30, 30, -20, 20, 0], y: [0, -10, 0, -10, 0] }, // joget
  { scale: [1, 1.35, 1], rotate: [0, -8, 0] }, // membesar
]

/* gambar kata: ilustrasi 3D (Fluent Emoji, MIT) untuk yang punya emoji; gambar SVG sendiri untuk benda angkasa, warna,
   buah dan kendaraan yang tidak punya emoji, dan anggota tubuh */
// Pengaman: kalau satu gambar gagal digambar, yang tampil huruf depannya saja, bukan seluruh halaman jadi kosong.
class Aman extends Component {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  componentDidCatch(e) { console.warn('Gambar kata gagal', e) }
  componentDidUpdate(prev) { if (prev.item !== this.props.item && this.state.error) this.setState({ error: false }) }
  render() {
    const { item, className } = this.props
    if (this.state.error) return <span className={`grid place-items-center font-display font-bold leading-none ${className}`} style={{ fontSize: 'min(24vw, 120px)' }} aria-hidden="true">{item.emoji ?? item.nama[0]}</span>
    return this.props.children
  }
}
export function Gambar(props) {
  return <Aman item={props.item} className={props.className ?? ''}><GambarInti {...props} /></Aman>
}

// kata ini tampil 3D di kartu besar dan popup? (model 3D atau planet/bulan/bintang yang berputar)
const pakai3D = (item, kat) => {
  const katId = item.kat?.id ?? kat
  return ADA_3D.includes(katId) || (katId === 'angkasa' && (ANGKASA_3D.has(item.nama) || (!item.emoji && item.jenis === 'bola')))
}

// besar: tampil di popup (model bisa dimiringkan dan di-zoom, bingkainya persegi membulat)
function GambarInti({ item, hidup = true, tigaD = false, besar = false, kat = null, className = '' }) {
  const [gagal, setGagal] = useState(false)
  // kartu besar hewan, kendaraan, dan benda: model 3D yang bergerak; gambar 2D tampil selama memuat dan kalau 3D gagal
  const katId = item.kat?.id ?? kat
  if (tigaD && (ADA_3D.includes(katId) || (katId === 'angkasa' && ANGKASA_3D.has(item.nama)))) {
    const datar = <Gambar item={item} hidup={hidup} className={className} />
    return <Suspense fallback={datar}><Model3D item={item} kat={katId} className={className} fallback={datar} besar={besar} bulat={!besar} /></Suspense>
  }
  if (item.warna) return <Warna item={item} hidup={hidup} className={className} />
  if (item.tubuh) return <Tubuh item={item} hidup={hidup} className={className} />
  if (typeof item.gambar === 'object') return <Buah item={item} hidup={hidup} className={className} /> // benda angkasa juga punya `gambar`, tapi berupa nama (string) untuk Angkasa.jsx
  if (item.kendaraan) return <Kendaraan item={item} hidup={hidup} className={className} />
  if (!item.emoji) {
    const svg = <Angkasa item={item} hidup={hidup} className={className} />
    // kartu besar: planet, bulan, dan bintang tampil 3D dan berputar; kartu kecil (pilihan Cari) tetap gambar datar
    if (tigaD && item.jenis === 'bola') return <Suspense fallback={svg}><Planet3D item={item} className={className} fallback={svg} besar={besar} /></Suspense>
    return svg
  }
  if (gagal) return <span className={`grid place-items-center leading-none ${className}`} style={{ fontSize: 'min(30vw, 150px)' }} aria-hidden="true">{item.emoji}</span>
  return <img src={`/kata/gambar/${kode(item.emoji)}.webp`} alt="" draggable="false" className={`select-none object-contain ${className}`} onError={() => setGagal(true)} />
}

/* ucapan: rekaman ElevenLabs (public/kata/suara/<kategori>-<nama>.mp3, dan <...>-mana.mp3 untuk soal Cari) bila ada,
   kalau belum ada diucapkan suara bawaan perangkat; untuk hewan disusul rekaman aslinya (kata/suara-hewan), atau efek suara
   buatan AI (kata/suara-hewan-ai) sebagai cadangan kalau rekaman asli hewan itu belum ada */
const kalimat = (kat, it) => [kat.kalimat(it), kat.bunyi(it)].filter(Boolean).join(' ')
// it.rekaman: nama file pengganti, dipakai kalau rekaman diganti (file baru = cache lama di perangkat tidak terpakai)
const rekaman = (kat, it, soal) => ({ file: `kata/suara/${(it.kat ?? kat).id}-${it.rekaman ?? slug(it.nama)}${soal ? '-mana' : ''}`, teks: soal ? kat.tanya(it) : kalimat(kat, it) })
function ucapkan(kat, it, { soal = false } = {}) {
  const parts = [rekaman(kat, it, soal)]
  if (!soal && it.suara) parts.push({ file: `kata/suara-hewan/${it.suara}`, cadangan: `kata/suara-hewan-ai/${it.suara}` })
  return say(...parts)
}

/* ---------- pilih kategori ---------- */
function Pilih() {
  return (
    <div className="mf-wrap max-w-[960px] py-6 md:py-12">
      <header className="relative mb-8 grid justify-items-center gap-3 text-center">
        <div className="flex w-full items-center justify-between md:absolute md:top-0">
          <a className="mf-btn mf-btn--sm mf-btn--dashed" href="#/main">← keluar</a>
          <MusicButton />
        </div>
        <span className="mf-eyebrow mb-0 md:mt-14">Kenal kata · 1–3 tahun</span>
        <h1 className="mf-h1 text-[clamp(32px,5vw,54px)]">Ayo kenalan sama <span className="mf-hl">kata</span>!</h1>
        <span className="mf-note text-[22px]">pilih gambarnya, ketuk aja</span>
      </header>
      <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
        {KATEGORI.map((k, i) => (
          <Reveal as="li" key={k.id} delay={(i % 3) * 0.06} rotate={TILTS[i % 5] / 2}>
            <a className="mf-card grid h-full justify-items-center gap-2 p-4 text-center" href={`#/kata/${k.id}`}>
              <motion.span className={`mf-ic ${k.tone} size-[clamp(84px,22vw,120px)] p-2`} whileHover={{ rotate: [0, -8, 8, 0] }} aria-hidden="true">
                <Gambar item={k.items.find((x) => (k.ikon ? x.emoji === k.ikon : x.nama === k.contoh)) ?? { emoji: k.ikon }} hidup={false} className="size-full" />
              </motion.span>
              <b className="font-display text-[clamp(18px,4.4vw,24px)] leading-tight">{k.nama}</b>
              <span className="mf-tag mf-tag--flat">{k.items.length} KATA</span>
            </a>
          </Reveal>
        ))}
        <Reveal as="li" delay={0.1}>
          <a className="mf-card grid h-full justify-items-center gap-2 p-4 text-center" href="#/kata/acak">
            <span className="mf-ic mf-ic--coral size-[clamp(84px,22vw,120px)] text-[clamp(44px,12vw,64px)]" aria-hidden="true">🎲</span>
            <b className="font-display text-[clamp(18px,4.4vw,24px)] leading-tight">Campur semua</b>
            <span className="mf-tag mf-tag--flat">ACAK</span>
          </a>
        </Reveal>
      </ul>
    </div>
  )
}

/* kategori "acak" = semua kategori digabung; tiap item tahu kategorinya untuk kalimatnya */
function useKategori(id) {
  return useMemo(() => {
    if (id !== 'acak') return KATEGORI.find((k) => k.id === id)
    const items = KATEGORI.flatMap((k) => k.items.map((it) => ({ ...it, kat: k })))
    return { id: 'acak', nama: 'Campur semua', items, kalimat: (it) => it.kat.kalimat(it), tanya: (it) => it.kat.tanya(it), bunyi: (it) => it.kat.bunyi(it) }
  }, [id])
}

/* ---------- mode Kenalan ---------- */
function Kenalan({ kat }) {
  const deck = useMemo(() => tumpukan(kat.id, kat.items.length), [kat])
  const [i, setI] = useState(() => {
    if (import.meta.env.DEV) { // mode dev saja: ?kata=helikopter membuka kata itu dulu (untuk cek tampilan)
      const j = kat.items.findIndex((x) => x.nama === new URLSearchParams(location.search).get('kata'))
      if (j >= 0) return j
    }
    return deck.now
  })
  const [n, setN] = useState(0) // naik tiap kartu berganti: memicu gaya muncul baru
  const [aksi, setAksi] = useState({ k: 0, g: GERAK[0] })
  const [bicara, setBicara] = useState(false)
  const [besar, setBesar] = useState(false) // popup gambar besar terbuka
  const tekan = useRef(null) // posisi awal tekan di gambar: geser untuk memutar model bukan ketukan
  const gaya = useMemo(() => ({ masuk: rnd(MASUK), warna: rnd(WARNA), tilt: rnd(TILTS) }), [n]) // eslint-disable-line react-hooks/exhaustive-deps
  const it = kat.items[i]
  const angkasa = isAngkasa(kat, it) // benda angkasa: latar langit gelap berbintang, bukan warna acak
  const dir = useRef(1)

  const putar = () => {
    setBicara(true)
    setAksi((a) => ({ k: a.k + 1, g: rnd(GERAK) }))
    ucapkan(kat, it)
    idle().then(() => setBicara(false))
  }
  useEffect(() => { const t = setTimeout(putar, 450); return () => clearTimeout(t) }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  const ganti = (d) => { dir.current = d; sfx('pilih', d > 0 ? 2 : 0); setI(d > 0 ? deck.next() : deck.prev()); setN((x) => x + 1) }
  const kocok = () => { sfx('benar', 4); setI(deck.acak()); setN((x) => x + 1) }
  // ketuk gambar = buka popup besar (dan ucapkan lagi); kalau jarinya bergeser, itu memutar model, bukan ketukan
  const ketuk = (e) => {
    const p = tekan.current
    if (p && e.detail > 0 && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) return
    setBesar(true)
    putar()
  }
  const tigaD = pakai3D(it, kat.id)

  return (
    <div className="mx-auto grid max-w-[560px] gap-4">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={n}
          className="mf-paper relative grid justify-items-center gap-2 overflow-visible px-4 pb-5 pt-4 text-center"
          style={{ rotate: gaya.tilt }}
          initial={{ opacity: 0, x: 120 * dir.current }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -140 * dir.current, rotate: -8 * dir.current, transition: { duration: 0.25 } }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.6}
          onDragEnd={(_, d) => { if (d.offset.x < -70) ganti(1); else if (d.offset.x > 70) ganti(-1) }}
        >
          <span className="mf-tape" aria-hidden="true" />
          <button
            type="button"
            className="relative grid aspect-square w-[min(72vw,340px)] cursor-pointer place-items-center rounded-full"
            onPointerDownCapture={(e) => { tekan.current = { x: e.clientX, y: e.clientY } }}
            onClick={ketuk}
            aria-label={`${cap(it.nama)}. Ketuk untuk lihat lebih besar`}
            aria-haspopup="dialog"
          >
            {/* lingkaran warna di belakang gambar, berdenyut saat bersuara */}
            <motion.span className={`absolute inset-[6%] rounded-full ${angkasa ? 'mf-angkasa' : ''}`} style={angkasa ? undefined : { background: gaya.warna, opacity: 0.85 }} animate={bicara ? { scale: [1, 1.06, 1] } : { scale: 1 }} transition={{ repeat: bicara ? Infinity : 0, duration: 0.6 }} aria-hidden="true" />
            {bicara && [0, 0.5].map((d) => (
              <motion.span key={d} className="absolute inset-[6%] rounded-full border-4" style={{ borderColor: angkasa ? 'rgba(150,180,255,.8)' : gaya.warna }} initial={{ scale: 1, opacity: 0.8 }} animate={{ scale: 1.35, opacity: 0 }} transition={{ repeat: Infinity, duration: 1.2, delay: d }} aria-hidden="true" />
            ))}
            <motion.span className="relative block size-[78%]" {...gaya.masuk}>
              <motion.span className="block size-full" animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 2.6, ease: 'easeInOut' }}>
                <motion.span key={aksi.k} className="block size-full" animate={aksi.k ? aksi.g : {}} transition={{ duration: 0.8 }}>
                  {/* selama popup terbuka kartu memakai gambar 2D: hanya satu adegan 3D yang hidup */}
                  <Gambar item={it} tigaD={!besar} kat={kat.id} className="size-full drop-shadow-[0_8px_0_rgba(3,5,18,.18)]" />
                </motion.span>
              </motion.span>
            </motion.span>
            {!angkasa && <Burst fire={aksi.k} count={10} radius={150} />} {/* angkasa: tanpa semburan bintang, latarnya sudah berbintang */}
          </button>
          <AnimatePresence>
            {bicara && kat.bunyi(it) && (
              <motion.span
                className="mf-bubble absolute right-[4%] top-[10%] font-display text-[clamp(18px,5vw,26px)] font-bold"
                initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 6 }} exit={{ scale: 0 }}
                aria-hidden="true"
              >
                {it.bunyi}!
              </motion.span>
            )}
          </AnimatePresence>
          <motion.h1 key={`h${n}`} className="font-display text-[clamp(34px,9vw,56px)] font-bold leading-none" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 }}>
            <span className="mf-hl">{cap(it.nama)}</span>
          </motion.h1>
          {it.info && <span className="text-[17px] text-ink/70">{it.info}</span>}
        </motion.div>
      </AnimatePresence>

      <div className="flex items-center justify-center gap-3">
        <motion.button whileTap={{ scale: 0.9 }} className="mf-btn mf-btn--md mf-btn--dashed min-h-14 min-w-14 px-4 text-2xl" type="button" onClick={() => ganti(-1)} aria-label="Kata sebelumnya" disabled={deck.pos === 0}>←</motion.button>
        <motion.button whileTap={{ scale: 0.9 }} className="mf-btn mf-btn--md min-h-14 min-w-14 px-4 text-2xl" type="button" onClick={kocok} aria-label="Kocok kata">🎲</motion.button>
        <motion.button
          whileTap={{ scale: 0.9 }} className="mf-btn mf-btn--md min-h-14 px-7 text-2xl" type="button" onClick={() => ganti(1)} aria-label="Kata berikutnya"
          animate={bicara ? { scale: 1 } : { scale: [1, 1.08, 1] }} transition={bicara ? {} : { repeat: Infinity, duration: 1.4 }}
        >
          →
        </motion.button>
      </div>
      {/* boleh turun baris: di HP teks satu baris ini lebih lebar dari layar dan ikut melebarkan kartu di atasnya */}
      <p className="text-center"><span className="mf-note max-w-[92%] text-[20px] leading-tight" style={{ whiteSpace: 'normal' }}>kata ke-{deck.pos + 1} dari {kat.items.length} · ketuk gambar biar besar</span></p>

      <Popup
        buka={besar}
        onTutup={() => setBesar(false)}
        label={`${cap(it.nama)}, gambar besar`}
        judul={(
          <div className="grid gap-1">
            <h2 className="truncate font-display text-[clamp(28px,6vw,46px)] font-bold leading-none"><span className="mf-hl">{cap(it.nama)}</span></h2>
            <span className="text-[15px] text-ink/65">{it.info ?? `kata ke-${deck.pos + 1} dari ${kat.items.length}`}</span>
          </div>
        )}
        bawah={(
          <div className="grid gap-2">
            <div className="flex items-center justify-center gap-3">
              <motion.button whileTap={{ scale: 0.9 }} className="mf-btn mf-btn--ink min-h-14 min-w-16 text-2xl" type="button" onClick={() => ganti(-1)} aria-label="Kata sebelumnya" disabled={deck.pos === 0}>←</motion.button>
              <motion.button whileTap={{ scale: 0.9 }} className="mf-btn mf-btn--ink min-h-14 min-w-16 text-2xl" type="button" onClick={putar} aria-label={`Dengar ${it.nama} lagi`}>🔊</motion.button>
              <motion.button whileTap={{ scale: 0.9 }} className="mf-btn mf-btn--md min-h-14 min-w-20 text-2xl" type="button" onClick={() => ganti(1)} aria-label="Kata berikutnya">→</motion.button>
            </div>
            <p className="text-center text-[14px] text-ink/60">{tigaD ? 'geser untuk memutar · cubit untuk zoom' : 'geser gambarnya untuk kata lain'}</p>
          </div>
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={n}
            className={`absolute inset-0 grid place-items-center overflow-hidden rounded-[20px] ${isAngkasa(kat, it) ? 'mf-angkasa' : ''}`}
            style={isAngkasa(kat, it) ? undefined : { background: gaya.warna }}
            initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
            // gambar 2D: geser kiri/kanan untuk kata lain; model 3D: geser memutar modelnya (ditangani kanvasnya)
            drag={tigaD ? false : 'x'} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.5}
            onDragEnd={(_, d) => { if (d.offset.x < -70) ganti(1); else if (d.offset.x > 70) ganti(-1) }}
          >
            {tigaD
              ? <Gambar item={it} tigaD besar kat={kat.id} className="size-full" />
              : <Gambar item={it} kat={kat.id} className="relative size-[min(82%,560px)] max-h-[82%] drop-shadow-[0_10px_0_rgba(3,5,18,.18)]" />}
          </motion.div>
        </AnimatePresence>
      </Popup>
    </div>
  )
}

/* ---------- mode Cari ---------- */
function soalBaru(kat, deck, round) {
  const a = deck.next()
  const nOpsi = [2, 2, 3, 3, 4][round] ?? 4
  const lain = shuffle(kat.items.map((_, j) => j).filter((j) => j !== a)).slice(0, nOpsi - 1)
  return { a, opsi: shuffle([a, ...lain]), id: Math.random(), warna: shuffle(WARNA) }
}

function Cari({ kat }) {
  const deck = useMemo(() => tumpukan(`${kat.id}-cari`, kat.items.length), [kat])
  const [score, setScore] = useState(0)
  const [q, setQ] = useState(() => soalBaru(kat, deck, 0))
  const [pick, setPick] = useState(null)
  const finished = score >= GOAL
  const it = kat.items[q.a]

  useEffect(() => { if (!finished) { const t = setTimeout(() => ucapkan(kat, it, { soal: true }), 500); return () => clearTimeout(t) } }, [q]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (finished) say('hore') }, [finished])

  const jawab = (j) => {
    if (pick?.ok) return
    if (j !== q.a) {
      setPick({ j, ok: false, t: Math.random() })
      sfx('salah')
      const salah = kat.items[j]
      say(rekaman(kat, salah, false), rekaman(kat, it, true)) // tetap mengenalkan kata yang salah dipilih, lalu ulangi soalnya
      return
    }
    setPick({ j, ok: true })
    sfx('benar', score)
    ucapkan(kat, it)
    Promise.all([new Promise((r) => setTimeout(r, 1400)), idle()]).then(() => {
      const s = score + 1
      setScore(s)
      setPick(null)
      if (s < GOAL) setQ(soalBaru(kat, deck, s))
    })
  }
  const lagi = () => { setScore(0); setPick(null); setQ(soalBaru(kat, deck, 0)) }

  return (
    <div className="mx-auto grid max-w-[640px] justify-items-center gap-4">
      <Stars score={score} goal={GOAL} />
      <AnimatePresence mode="wait">
        {finished ? (
          <Finish key="selesai">
            <button className="mf-btn mf-btn--md px-6" type="button" onClick={lagi}>Main lagi</button>
            <a className="mf-btn mf-btn--md mf-btn--ink px-6" href="#/kata">Ganti gambar</a>
          </Finish>
        ) : (
          <motion.div key={q.id} className="grid w-full gap-4" initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }}>
            <div className="mf-paper mf-paper--tilt grid justify-items-center gap-2 px-4 py-4 text-center">
              <span className="mf-kicker">dengar, lalu cari</span>
              <h1 className="font-display text-[clamp(28px,7vw,42px)] font-bold leading-tight">Mana <span className="mf-hl">{it.nama}</span>?</h1>
              <button className="mf-btn mf-btn--sm mf-btn--ink" type="button" onClick={() => ucapkan(kat, it, { soal: true })}>🔊 dengar lagi</button>
            </div>
            <div className={`grid gap-3 sm:gap-5 ${q.opsi.length === 2 ? 'grid-cols-2' : q.opsi.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {q.opsi.map((j, k) => {
                const wrong = pick && !pick.ok && pick.j === j
                const right = pick?.ok && j === q.a
                return (
                  <motion.button
                    key={wrong ? `${j}-${pick.t}` : j}
                    type="button"
                    onClick={() => jawab(j)}
                    aria-label={cap(kat.items[j].nama)}
                    className="relative grid aspect-square place-items-center rounded-[28px] p-[10%] shadow-[7px_9px_0_rgba(3,5,18,.45)]"
                    style={{ background: right ? 'var(--mf-mint)' : wrong ? 'var(--mf-coral)' : 'var(--mf-cream)' }}
                    initial={wrong ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.5, rotate: -10 }}
                    animate={wrong ? SHAKE : right ? { opacity: 1, scale: [1, 1.15, 1.05], rotate: [0, -6, 0] } : { opacity: 1, scale: 1, rotate: TILTS[k] }}
                    transition={wrong || right ? { duration: 0.5 } : { type: 'spring', stiffness: 300, damping: 16, delay: 0.15 + k * 0.08 }}
                    whileHover={{ y: -6, rotate: 0 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    {isAngkasa(kat, kat.items[j])
                      ? <span className="mf-angkasa absolute inset-[8%] rounded-full" aria-hidden="true" />
                      : <span className="absolute inset-[12%] rounded-full opacity-60" style={{ background: q.warna[k] }} aria-hidden="true" />}
                    <Gambar item={kat.items[j]} hidup={right} className="relative size-full" />
                    {right && !isAngkasa(kat, kat.items[j]) && <Burst fire={1} count={10} radius={130} />}
                  </motion.button>
                )
              })}
            </div>
            <p className="text-center"><span className="mf-note text-[20px]">{pick && !pick.ok ? 'hampir! coba yang lain' : 'ketuk gambarnya'}</span></p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Main({ id }) {
  const kat = useKategori(id)
  const [mode, setMode] = useState('kenal')
  if (!kat) return <Pilih />
  return (
    <div className="mf-wrap max-w-[860px] py-5 md:py-10">
      <header className="relative mb-5 grid justify-items-center gap-3 text-center">
        <div className="flex w-full items-center justify-between md:absolute md:top-0">
          <a className="mf-btn mf-btn--sm mf-btn--dashed" href="#/kata">← kategori</a>
          <MusicButton />
        </div>
        <span className="mf-eyebrow mb-0 md:mt-2">Kenal kata · {kat.nama}</span>
        <div className="mf-tabs" role="tablist" aria-label="Pilih permainan">
          {[['kenal', 'Kenalan'], ['cari', 'Cari gambar']].map(([m, label]) => (
            <button key={m} role="tab" type="button" aria-selected={mode === m} onClick={() => setMode(m)}>{label}</button>
          ))}
        </div>
      </header>
      {mode === 'kenal' ? <Kenalan kat={kat} /> : <Cari kat={kat} />}
      <Reveal className="mf-card mx-auto mt-12 grid max-w-xl gap-2">
        <span className="mf-eyebrow mb-0">Buat ayah & bunda</span>
        <p className="mf-text">
          <b>Kosakata</b> tumbuh paling cepat saat si kecil mendengar kata sambil melihat gambarnya, berulang-ulang. Ajak ia menirukan:
          "kucing… meong!". Di <i>Cari gambar</i>, kata yang salah dipilih tetap disebut namanya, jadi tidak ada yang sia-sia.
          Urutan kata selalu diacak dan semua kata keluar dulu sebelum ada yang terulang.
        </p>
      </Reveal>
    </div>
  )
}

export default function Kata({ route }) {
  const id = route.split('/')[2]
  return id ? <Main key={id} id={id} /> : <Pilih />
}
