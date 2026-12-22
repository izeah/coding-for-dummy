import { AnimatePresence, motion, useAnimate, useMotionValueEvent, useScroll, useTransform } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Bito, NUMS, Reveal, Sky, Spark, TILTS, say, sfx } from '../ui.jsx'

const WAVES = [
  'M0 100V58C240 8 480 8 720 48S1200 92 1440 38V100Z',
  'M0 100V70C360 18 720 92 1080 40C1250 16 1360 28 1440 48V100Z',
  'M0 100V34C300 96 620 96 900 50S1300 16 1440 56V100Z',
]
const Wave = ({ top, d = 0, color }) => (
  <svg className={`mf-wave ${top ? 'mf-wave--t' : 'mf-wave--b'}`} style={{ color }} viewBox="0 0 1440 100" preserveAspectRatio="none" aria-hidden="true">
    <path d={WAVES[d]} />
  </svg>
)

const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

function Hero() {
  const [bito, animate] = useAnimate()
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 600], [0, 90])
  const rotate = useTransform(scrollY, [0, 600], [0, -8])

  const hop = () => {
    animate(bito.current, { y: [0, -40, 0], rotate: [0, -10, 6, 0] }, { duration: 0.6, ease: 'easeOut' })
    say('halo')
    sfx('pilih', 4)
  }

  return (
    <section className="mf-section mf-navy pb-[clamp(96px,12vw,150px)]">
      <Sky />
      <div className="mf-wrap grid items-center gap-12 md:grid-cols-[1.05fr_.95fr]">
        <div className="grid justify-items-center text-center md:justify-items-start md:text-left">
          <motion.span className="mf-status mf-status--mint" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <i />langkah 1 <b>· kenalan sama angka</b>
          </motion.span>
          <motion.h1 className="mf-h1 mt-6" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18, duration: 0.7 }}>
            Kenalan sama angka, <span className="mf-hl">sambil main</span>
          </motion.h1>
          <motion.p className="mf-lead" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26, duration: 0.7 }}>
            Ketuk, dengar, lalu hitung bareng. Dibuat buat si kecil usia 0 sampai 5 tahun, nggak perlu bisa baca dulu.
          </motion.p>
          <motion.div className="mf-row mt-8 justify-center md:justify-start" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.34, duration: 0.7 }}>
            <button className="mf-btn" type="button" onClick={() => scrollTo('pilih')}>Mulai main</button>
            <button className="mf-btn mf-btn--ghost" type="button" onClick={() => scrollTo('ortu')}>Buat orang tua</button>
          </motion.div>
        </div>

        <motion.div style={{ y, rotate }} className="relative mx-auto aspect-square w-full max-w-[440px]">
          <div className="absolute inset-[19%] rounded-full border-[6px] border-moon/80 bg-[radial-gradient(circle_at_40%_30%,#33437E,#1E2C5E_60%,#141E42)] shadow-[0_0_90px_24px_rgba(251,234,184,.18)]" />
          <motion.button
            ref={bito}
            type="button"
            onClick={hop}
            className="absolute inset-0 m-auto size-[44%] rounded-full"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.9 }}
            aria-label="Sapa Bito"
          >
            <span className="mf-float block"><Bito size="100%" /></span>
          </motion.button>
          <span className="mf-note absolute -left-1 top-0 -rotate-6 text-[22px]">ketuk aku! ↘</span>
          {NUMS.map((it, i) => {
            const a = (i / 10) * Math.PI * 2 - Math.PI / 2
            return (
              <motion.button
                key={it.n}
                type="button"
                onClick={() => { say(`angka-${it.n}`); sfx('pilih', i) }}
                aria-label={`Angka ${it.n}, ${it.word}`}
                style={{ left: `${50 + 43 * Math.cos(a)}%`, top: `${50 + 43 * Math.sin(a)}%`, background: it.color }}
                className="absolute grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl font-display text-2xl font-bold text-ink shadow-[4px_5px_0_rgba(3,5,18,.4)] sm:size-14 sm:text-3xl"
                initial={{ scale: 0, rotate: -40 }}
                animate={{ scale: 1, rotate: TILTS[i % 5] * 3 }}
                whileHover={{ scale: 1.18, rotate: 0 }}
                whileTap={{ scale: 0.82 }}
                transition={{ type: 'spring', stiffness: 380, damping: 14, delay: 0.45 + i * 0.06 }}
              >
                <span className="mf-bob block" style={{ animationDelay: `${-i * 0.4}s` }}>{it.n}</span>
              </motion.button>
            )
          })}
        </motion.div>
      </div>
      <Wave />
    </section>
  )
}

function BabyScene() {
  return (
    <div className="relative">
      <motion.div
        className="grid size-28 place-items-center rounded-[24px] bg-cream font-display text-7xl font-bold text-ink shadow-mf-lg sm:size-32"
        animate={{ scale: [1, 1.08, 1], rotate: [-3, 2, -3] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        1
      </motion.div>
      <span className="absolute -bottom-3 -right-3 size-12 animate-ping rounded-full border-4 border-mint" />
      <span className="absolute -bottom-3 -right-3 grid size-12 place-items-center rounded-full bg-mint text-2xl shadow-[3px_4px_0_rgba(3,5,18,.4)]">👆</span>
    </div>
  )
}

function KidScene() {
  return (
    <div className="flex items-center gap-3 sm:gap-5">
      <div className="flex gap-2">
        {[1, 2, 3].map((k) => (
          <motion.span
            key={k}
            className="relative grid size-11 place-items-center rounded-2xl bg-navy-2 text-2xl sm:size-14 sm:text-3xl"
            initial={{ scale: 0, rotate: -30 }}
            whileInView={{ scale: 1, rotate: 0 }}
            viewport={{ once: true }}
            transition={{ type: 'spring', stiffness: 400, damping: 14, delay: 0.3 + k * 0.25 }}
          >
            🍎
            <b className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-sun font-display text-xs text-ink">{k}</b>
          </motion.span>
        ))}
      </div>
      <span className="font-display text-3xl font-bold opacity-60" aria-hidden="true">=</span>
      <div className="grid size-16 rotate-2 place-items-center rounded-[20px] bg-cream font-display text-5xl font-bold text-ink shadow-mf sm:size-20">3</div>
    </div>
  )
}

function AgeCard({ delay, rotate, tag, title, text, points, actions, scene }) {
  return (
    <Reveal delay={delay} rotate={rotate} className="mf-card grid content-start gap-4" whileHover={{ y: -6, rotate: 0 }}>
      <div className="mf-viz grid aspect-[8/5] place-items-center">
        <Sky stars={24} sparks={3} shoots={0} />
        {scene}
      </div>
      <span className="mf-tag justify-self-start">{tag}</span>
      <h3 className="mf-h3">{title}</h3>
      <p className="mf-text">{text}</p>
      <ul className="mf-checks">{points.map((p) => <li key={p}>{p}</li>)}</ul>
      <div className="mf-row mt-2">
        {actions.map(([href, label, dark]) => (
          <a key={href} className={`mf-btn mf-btn--md px-6 ${dark ? 'mf-btn--dark' : ''}`} href={href}>{label}</a>
        ))}
      </div>
    </Reveal>
  )
}

function Pilih() {
  return (
    <section id="pilih" className="mf-section mf-cream scroll-mt-16">
      <div className="mf-wrap">
        <Reveal className="mf-head mf-head--center">
          <span className="mf-eyebrow">Pilih usia</span>
          <h2 className="mf-h2">Mau main <span className="mf-hl">yang mana</span>?</h2>
          <p className="mf-lead">Dua mode, satu tujuan: si kecil akrab sama angka 1 sampai 10.</p>
        </Reveal>
        <div className="grid gap-6 md:grid-cols-2 md:gap-8">
          <AgeCard
            rotate={-0.8}
            tag="DI BAWAH 2 TAHUN"
            title="Mode bayi: sentuh angka"
            text="Satu angka besar per layar. Ketuk di mana aja, angkanya memantul dan bersuara."
            points={['Nggak ada salah atau benar', 'Geser kiri-kanan buat ganti angka', 'Warna cerah, tombol besar', 'Kenal kata: hewan, buah, kendaraan, bersuara']}
            actions={[['#/bayi', 'Main mode bayi'], ['#/kata', 'Kenal kata', true]]}
            scene={<BabyScene />}
          />
          <AgeCard
            delay={0.12}
            rotate={0.8}
            tag="2 SAMPAI 5 TAHUN"
            title="Mode balita: belajar & hitung"
            text="Kenali angka 1 sampai 10, lalu main: tebak angka, kelompokkan benda, urutan & pola, dan kasih perintah ke robot."
            points={['Ketuk benda, dengar hitungannya', 'Pilah benda sesuai warna & jenis', 'Susun perintah untuk robot Bito']}
            actions={[['#/belajar', 'Belajar angka'], ['#/main', 'Semua permainan', true]]}
            scene={<KidScene />}
          />
        </div>
      </div>
    </section>
  )
}

function ScrollCount() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [n, setN] = useState(1)
  useMotionValueEvent(scrollYProgress, 'change', (v) => setN(Math.min(10, Math.max(1, Math.ceil(v * 10)))))
  const width = useTransform(scrollYProgress, [0, 1], ['10%', '100%'])
  const it = NUMS[n - 1]

  return (
    <section ref={ref} className="mf-navy relative h-[300vh]">
      <Wave top d={2} />
      <div className="sticky top-[62px] isolate grid h-[calc(100dvh-62px)] content-center overflow-hidden py-6 md:py-10">
        <Sky stars={60} />
        <div className="mf-wrap grid w-full items-center gap-7 md:grid-cols-2 md:gap-14">
          <div className="text-center md:text-left">
            <span className="mf-eyebrow">Coba scroll pelan-pelan</span>
            <h2 className="mf-h2">Tiap scroll, <span className="mf-hl">tambah satu</span></h2>
            <p className="mf-lead max-md:hidden">
              Begini cara si kecil belajar: satu benda, satu hitungan. Di mode balita, dia sendiri yang ketuk bendanya.
            </p>
            <div className="mf-progress mt-5 max-w-sm max-md:mx-auto" aria-hidden="true"><motion.span style={{ width }} /></div>
            <span className="mf-note mt-4">terus ke bawah ↓</span>
          </div>
          <div className="mf-paper mf-paper--tilt mx-auto w-full max-w-[400px] text-center" aria-live="polite">
            <span className="mf-tape" aria-hidden="true" />
            <div className="relative h-[clamp(88px,20vw,140px)]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={n}
                  className="absolute inset-0 font-display text-[clamp(88px,20vw,140px)] font-bold leading-none"
                  initial={{ scale: 0.3, rotate: -20, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.3, rotate: 20, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                >
                  {n}
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="font-display text-3xl font-bold">{it.word}</div>
            <div className="mf-viz mt-4 grid grid-cols-5 justify-items-center gap-2 p-3 sm:p-4">
              {NUMS.map((s, i) => (
                <div key={s.n} className="grid size-10 place-items-center rounded-full border-2 border-dashed border-cream/15 sm:size-12">
                  <AnimatePresence>
                    {i < n && (
                      <motion.span
                        initial={{ scale: 0, rotate: -90 }}
                        animate={{ scale: 1, rotate: 0 }}
                        exit={{ scale: 0, rotate: 90 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 15 }}
                      >
                        <Spark color={s.color} size={34} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Wave d={1} />
    </section>
  )
}

const TIPS = [
  ['⏱️', 'mf-ic--sun', 'Cukup 5 sampai 10 menit', 'Si kecil belajar lewat pengulangan pendek. Lebih baik sering daripada lama.'],
  ['🗣️', 'mf-ic--mint', 'Main bareng, ngobrol bareng', 'Ikut ucapkan angkanya, lalu tunjuk benda di sekitar: "ada dua sendok!"'],
  ['🔁', 'mf-ic--coral', 'Ulangi tanpa bosan', 'Anak suka hal yang sama berulang-ulang. Justru itu cara dia hafal.'],
]

// [judul, penjelasan, tautan, cuplikan layar permainannya]
const PETA = [
  ['Angka 1 sampai 10', 'Ketuk benda satu per satu sambil dengar hitungannya, lalu tebak angka: "mana angka tiga?" atau "ada berapa apel?"', '#/belajar'],
  ['Kelompokkan', 'Pilah benda sesuai warna dan jenisnya.', '#/kelompok'],
  ['Urutan & pola', 'Mana yang duluan? Apa yang berikutnya?', '#/pola'],
  ['Perintah sederhana', 'Atas, bawah, kiri, kanan: kasih instruksi ke robot Bito.', '#/robot'],
  ['Kalau… maka…', 'Ikuti aturan: lampu merah berhenti, hujan pakai payung.', '#/kalau'],
  ['Pengulangan', 'Ulangi 3 kali: tepuk! Satu perintah, dijalankan berkali-kali.', '#/ulang'],
  ['Perbaiki program', 'Cari panah yang salah, lalu betulkan. Namanya debugging.', '#/perbaiki'],
  ['Gerakan andalan', 'Beberapa gerakan diberi satu nama, lalu dipanggil berkali-kali.', '#/fungsi'],
  ['Kotak ajaib', 'Kotak berlabel yang isinya bisa berubah: itulah variabel.', '#/kotak'],
  ['Urutkan', 'Bandingkan dua, tukar kalau salah urut, ulangi.', '#/urutkan'],
  ['Sortir mainan', 'Mainan lewat di ban berjalan, masuk ke kotak yang cocok. Awas, aturannya bisa berganti di tengah jalan!', '#/sortir'],
  ['Mandi Bito', 'Sikat gigi, sabun, bilas, keringkan. Urutannya penting, supaya Bito bersih dan wangi!', '#/mandi'],
  ['Bikin kue', 'Ikuti kartu resep: dua telur, satu gula. Takarannya berubah, langkahnya sama. Itulah resep dan masukan!', '#/kue'],
  ['Tangram', 'Geser potongan segitiga dan kotak ke bayangannya sampai jadi kucing, rumah, atau unta. Gambar besar dipecah jadi bagian kecil: itu dekomposisi!', '#/tangram'],
  ['Kenal kata', '700 kata bergambar dan bersuara: hewan, luar angkasa, buah, kendaraan, benda di rumah, anggota tubuh, dan warna. Hewan dan kendaraannya 3D dan bergerak. Setelah kenal, main "Mana kucing?"', '#/kata'],
].map((p, i) => [...p, `/preview/${String(i + 1).padStart(2, '0')}.jpg`])

/* Peta belajar: judul di atas, lalu daftar permainan di kanan dan cuplikan layarnya di kiri.
   Cuplikan mengikuti item yang sedang ada di tengah layar (scroll-spy). */
function Peta() {
  const [on, setOn] = useState(0)
  const items = useRef([])
  const sticky = useRef(null)
  const list = useRef(null)
  useEffect(() => {
    const N = PETA.length
    let io = 0
    const sync = () => {
      const el = sticky.current
      if (el.offsetParent === null) return setOn(io) // layar sempit: tidak ada panel menempel, ikut item di tengah layar
      // layar lebar: aktif ditentukan dari seberapa jauh daftar sudah digulir selama cuplikan menempel.
      // Item 1 aktif di awal, item 10 aktif tepat saat cuplikan mulai terangkat (daftar habis).
      const d = 88 - list.current.getBoundingClientRect().top
      const t = d / (list.current.offsetHeight - el.offsetHeight)
      setOn(t <= 0 ? 0 : t >= 1 ? N - 1 : Math.floor(t * (N - 1)))
    }
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { io = Number(e.target.dataset.i); sync() } }),
      { rootMargin: '-45% 0px -45% 0px' },
    )
    items.current.forEach((el) => obs.observe(el))
    addEventListener('scroll', sync, { passive: true })
    addEventListener('resize', sync)
    sync()
    return () => { obs.disconnect(); removeEventListener('scroll', sync); removeEventListener('resize', sync) }
  }, [])

  return (
    <div className="mf-split mt-14 !block">
      <Reveal className="mb-6 grid gap-3 md:mb-8">
        <span className="mf-eyebrow mb-0">Peta belajar</span>
        <h3 className="mf-h2 text-[clamp(26px,3vw,38px)]">Kenapa namanya <span className="mf-hl">coding</span>?</h3>
        <p className="mf-text max-w-[60ch]">
          Ngoding itu soal urutan, hitungan, dan perintah. Semuanya berawal dari kenal angka. Jadi kita mulai dari sini, pelan-pelan.
        </p>
      </Reveal>

      <div className="grid items-start gap-8 min-[901px]:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] min-[901px]:gap-12">
        {/* sticky: tetap di layar selama daftar di kanan digulir; hanya di layar lebar */}
        <div ref={sticky} className="sticky top-[88px] grid justify-items-center gap-3 max-[900px]:hidden">
          <div style={{ height: 'min(760px, calc(100dvh - 190px))' }} className="relative aspect-[400/660] overflow-hidden rounded-[30px] border-[6px] border-ink bg-deep shadow-mf-lg">
            {PETA.map(([title, , , img], i) => (
              <motion.img
                key={img}
                src={img}
                alt={on === i ? `Cuplikan permainan ${title}` : ''}
                className="absolute inset-0 size-full object-cover"
                animate={{ opacity: on === i ? 1 : 0, scale: on === i ? 1 : 1.05 }}
                transition={{ duration: 0.4 }}
              />
            ))}
          </div>
        </div>

        <ol ref={list} className="mf-steps">
          {PETA.map(([title, text, href, img], i) => (
            <li key={title} ref={(el) => (items.current[i] = el)} data-i={i} className={`${on === i ? 'is-active' : ''} min-[901px]:mb-[7vh] min-[901px]:last:mb-0`}>
              <b>{i + 1}</b>
              <div>
                <strong>{title}</strong>
                <span>{text} <a className="-my-3 inline-flex min-h-11 items-center align-middle font-bold underline underline-offset-2" href={href}>Main sekarang →</a>{/* area ketuk 44px tanpa menambah tinggi baris */}</span>
                <img className="mt-3 aspect-[400/660] w-[min(240px,70%)] rounded-[20px] border-4 border-ink object-cover min-[901px]:hidden" src={img} alt={`Cuplikan permainan ${title}`} loading="lazy" />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

function Ortu() {
  return (
    <section id="ortu" className="mf-section mf-cream scroll-mt-16 !overflow-clip">
      <div className="mf-wrap">
        <Reveal className="mf-head mf-head--center">
          <span className="mf-eyebrow">Buat ayah & bunda</span>
          <h2 className="mf-h2">Main sebentar, <span className="mf-hl">tapi sering</span></h2>
          <p className="mf-lead">Aplikasinya cuma alat bantu. Yang bikin si kecil semangat tetap kamu yang menemani.</p>
        </Reveal>
        <div className="mf-grid-3">
          {TIPS.map(([ic, tone, title, text], i) => (
            <Reveal key={title} delay={i * 0.1} rotate={TILTS[i % 5] / 2} className="mf-card grid content-start gap-3" whileHover={{ y: -6, rotate: 0 }}>
              <span className={`mf-ic ${tone}`} aria-hidden="true">{ic}</span>
              <h3 className="mf-h3">{title}</h3>
              <p className="mf-text">{text}</p>
            </Reveal>
          ))}
        </div>
        <Peta />
      </div>
    </section>
  )
}

function Penutup() {
  return (
    <section className="mf-section mf-navy text-center">
      <Sky />
      <Wave top d={1} />
      <div className="mf-wrap grid justify-items-center gap-2 pb-10 pt-8">
        <Reveal><span className="mf-float block"><Bito size={110} happy /></span></Reveal>
        <Reveal as="h2" delay={0.08} className="mf-h2 mt-4">Siap <span className="mf-hl">main</span>?</Reveal>
        <Reveal as="p" delay={0.16} className="mf-lead">Pilih mode, kasih HP-nya ke si kecil, terus temani ya.</Reveal>
        <Reveal delay={0.24} className="mf-row mt-6 justify-center">
          <a className="mf-btn" href="#/bayi">Mode bayi</a>
          <a className="mf-btn mf-btn--ghost" href="#/belajar">Belajar angka</a>
          <a className="mf-btn mf-btn--ghost" href="#/main">Semua permainan</a>
        </Reveal>
      </div>
      <Wave d={0} color="#0D1533" />
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Hero />
      <Pilih />
      <ScrollCount />
      <Ortu />
      <Penutup />
      <footer className="mf-footer pb-6">
        <div className="mf-wrap">
          <a className="mf-brand" href="#/"><Bito size={22} />coding for dummy</a>
          <span className="mf-hand text-lg text-moon">sampai ketemu besok ✨</span>
          <p>© 2026 coding for dummy</p>
        </div>
      </footer>
    </>
  )
}
