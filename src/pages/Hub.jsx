import { motion } from 'framer-motion'
import { Bito, Reveal, TILTS } from '../ui.jsx'

// [tautan, ikon, warna kotak ikon, judul, penjelasan, konsep coding]
const GAMES = [
  ['#/kata', '🔤', 'mf-ic--coral', 'Kenal kata', 'Hewan, planet, dan banyak lagi. Lihat gambarnya, dengar namanya dan suaranya.', 'kosakata'],
  ['#/tebak', '🔢', 'mf-ic--sun', 'Tebak angka', 'Dengar angkanya lalu cari, atau hitung bendanya.', 'angka'],
  ['#/kelompok', '🧺', 'mf-ic--mint', 'Kelompokkan', 'Pilah benda sesuai warna atau jenisnya.', 'data'],
  ['#/pola', '🧩', 'mf-ic--coral', 'Urutan & pola', 'Urutkan angka, lalu tebak apa yang berulang.', 'urutan & pola'],
  ['#/robot', <Bito key="bito" size={46} />, 'mf-ic--ungu', 'Robot Bito', 'Kasih perintah panah supaya Bito sampai tujuan.', 'perintah'],
  ['#/kalau', '🚦', 'mf-ic--sun', 'Kalau… maka…', 'Ikuti aturan: lampu merah berhenti, hujan pakai payung.', 'kondisi'],
  ['#/ulang', '🔁', 'mf-ic--mint', 'Pengulangan', 'Joget ulang-ulang, lalu pilih berapa kali Bito maju.', 'pengulangan'],
  ['#/perbaiki', '🔧', 'mf-ic--coral', 'Perbaiki program', 'Ada panah yang hilang atau salah. Cari, lalu betulkan!', 'debugging'],
  ['#/fungsi', '⭐', 'mf-ic--ungu', 'Gerakan andalan', 'Kumpulkan gerakan jadi satu nama, lalu panggil berkali-kali.', 'fungsi'],
  ['#/kotak', '📦', 'mf-ic--sun', 'Kotak ajaib', 'Kotak berlabel yang isinya bisa ditambah dan diambil.', 'variabel'],
  ['#/urutkan', '📊', 'mf-ic--mint', 'Urutkan', 'Susun menara dari kecil ke besar, seperti cara komputer.', 'sorting'],
  ['#/sortir', '🧸', 'mf-ic--coral', 'Sortir mainan', 'Mainan lewat di ban berjalan. Masukkan ke kotak yang cocok, tapi aturannya bisa berganti!', 'kondisi & aturan'],
  ['#/mandi', '🛁', 'mf-ic--ungu', 'Mandi Bito', 'Sikat gigi, sabun, bilas, keringkan. Pakai alatnya berurutan sampai Bito bersih!', 'urutan langkah'],
  ['#/kue', '🧁', 'mf-ic--sun', 'Bikin kue', 'Ikuti kartu resep: masukkan bahan, aduk, panggang, lalu hias kuenya!', 'resep & masukan'],
  ['#/tangram', '🧩', 'mf-ic--mint', 'Tangram', 'Geser potongan bentuk ke bayangannya sampai jadi hewan atau benda yang utuh!', 'dekomposisi & pola'],
]

export default function Hub() {
  return (
    <div className="mf-wrap max-w-[960px] py-8 md:py-14">
      <header className="mb-8 grid justify-items-center text-center md:mb-12">
        <motion.span className="mf-eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>Pilih permainan · 1–5 tahun</motion.span>
        <motion.h1 className="mf-h1 text-[clamp(34px,5vw,56px)]" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
          Mau main <span className="mf-hl">apa</span> hari ini?
        </motion.h1>
        <motion.span className="mf-note mt-4 text-[22px]" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}>
          semuanya bersuara, ketuk aja
        </motion.span>
      </header>

      <ul className="grid gap-5 sm:grid-cols-2 sm:gap-6">
        {GAMES.map(([href, ic, tone, title, text, konsep], i) => (
          <Reveal as="li" key={href} delay={(i % 2) * 0.06} rotate={TILTS[i % 5] / 2}>
            <a className="mf-card grid h-full grid-cols-[auto_1fr] items-center gap-4" href={href}>
              <span className={`mf-ic ${tone} size-16 text-4xl`} aria-hidden="true">{ic}</span>
              <span className="grid gap-1">
                <b className="font-display text-xl leading-tight">{title}</b>
                <span className="text-[15px] leading-snug opacity-75">{text}</span>
                <span className="mf-tag mf-tag--flat mt-1 justify-self-start">KONSEP: {konsep.toUpperCase()}</span>
              </span>
            </a>
          </Reveal>
        ))}
      </ul>

      <Reveal className="mt-10 flex flex-wrap items-center justify-center gap-3 text-center">
        <span className="mf-text">Baru kenalan sama angka?</span>
        <a className="mf-btn mf-btn--md mf-btn--dashed px-5" href="#/belajar">Mulai dari belajar angka</a>
      </Reveal>
    </div>
  )
}
