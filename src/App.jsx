import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Suspense, lazy, useEffect, useState } from 'react'
import { Bito, MusicButton, POP, Sky, music, sound } from './ui.jsx'
import Home from './pages/Home.jsx'
import Bayi from './pages/Bayi.jsx'
import Belajar, { Detail } from './pages/Belajar.jsx'
import Main from './pages/Main.jsx'
import UrutanPola from './pages/Pola.jsx'
import Robot from './pages/Robot.jsx'
import Kelompok from './pages/Kelompok.jsx'
import Hub from './pages/Hub.jsx'
import Kalau from './pages/Kalau.jsx'
import Ulang from './pages/Ulang.jsx'
import Perbaiki from './pages/Perbaiki.jsx'
import Fungsi from './pages/Fungsi.jsx'
import Kotak from './pages/Kotak.jsx'
import Urutkan from './pages/Urutkan.jsx'
import Sortir from './pages/Sortir.jsx'
// tiga permainan terbesar (kode + data ~320 KB) dimuat saat dibuka, bukan saat beranda dibuka (docs/performa.md)
const Mandi = lazy(() => import('./pages/Mandi.jsx'))
const Kue = lazy(() => import('./pages/Kue.jsx'))
const Tangram = lazy(() => import('./pages/Tangram.jsx'))
// Kenal kata memuat 700 kata + gambarnya, jadi dimuat terpisah saat dibuka
import { KataKerangka } from './Kerangka.jsx'
const Kata = lazy(() => import('./pages/Kata.jsx'))

// ponytail: hash router 5 baris, ganti ke react-router kalau butuh nested route / loader
function useRoute() {
  const get = () => location.hash.slice(1) || '/'
  const [route, setRoute] = useState(get)
  useEffect(() => {
    const on = () => { sound.stop(); setRoute(get()); window.scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return route
}

const LINKS = [['/belajar', 'Belajar'], ['/main', 'Main'], ['/bayi', 'Bayi']]
// semua permainan ada di bawah menu Main, jadi menu atas tetap 3 tautan berapa pun jumlah materinya
const GAME_ROUTES = ['/main', '/tebak', '/kelompok', '/pola', '/robot', '/kalau', '/ulang', '/perbaiki', '/fungsi', '/kotak', '/urutkan', '/sortir', '/mandi', '/kue', '/tangram']

function Nav({ route }) {
  const [muted, setMuted] = useState(sound.muted)
  return (
    <div className="mf-nav">
      {/* layar 320px (iPhone SE, Galaxy S9+): jarak dirapatkan supaya tombol suara tidak terpotong */}
      <nav className="mf-wrap mf-nav-in gap-1.5 max-[379px]:px-3 min-[380px]:gap-2 sm:gap-4" aria-label="Utama">
        <a className="mf-brand" href="#/">
          <Bito size={30} />
          <span className="max-[479px]:hidden">coding for dummy</span>
        </a>
        <ul className="mf-nav-links flex max-[379px]:gap-0">
          {LINKS.map(([to, label]) => (
            <li key={to}>
              <a className="min-w-11 justify-center px-1.5 py-2.5 min-[380px]:px-2.5 sm:px-3" href={`#${to}`} aria-current={(to === '/main' ? GAME_ROUTES.includes(route) || route.startsWith('/kata') : route.startsWith(to)) ? 'page' : undefined}>{label}</a>
            </li>
          ))}
        </ul>
        <MusicButton />
        <button
          className="mf-iconbtn"
          type="button"
          onClick={() => setMuted(sound.toggle())}
          aria-pressed={muted}
          aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
            {muted ? <path d="m16 9.5 5 5m0-5-5 5" /> : <path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />}
          </svg>
        </button>
      </nav>
    </div>
  )
}

// Trek musik latar per halaman (file: public/musik/<nama>.mp3). Hub dan halaman tak dikenal memakai trek beranda; Kenal kata memakai trek bayi yang lembut.
const trackOf = (r) => (r === '/bayi' || r.startsWith('/kata') ? 'musik-bayi' : r.startsWith('/belajar') ? 'musik-belajar' : GAME_ROUTES.includes(r) && r !== '/main' ? `musik-${r.slice(1)}` : 'musik-beranda')

export default function App() {
  const route = useRoute()
  useEffect(() => { music.go(trackOf(route)) }, [route])
  const n = Number(route.match(/^\/belajar\/(\d+)$/)?.[1])

  let page = <Home />
  if (route === '/bayi') page = <Bayi />
  else if (n >= 1 && n <= 10) page = <Detail n={n} />
  else if (route.startsWith('/belajar')) page = <Belajar />
  else if (route === '/main') page = <Hub />
  else if (route === '/tebak') page = <Main />
  else if (route === '/kelompok') page = <Kelompok />
  else if (route === '/kalau') page = <Kalau />
  else if (route === '/ulang') page = <Ulang />
  else if (route === '/perbaiki') page = <Perbaiki />
  else if (route === '/fungsi') page = <Fungsi />
  else if (route === '/kotak') page = <Kotak />
  else if (route === '/urutkan') page = <Urutkan />
  else if (route === '/sortir') page = <Sortir />
  else if (route === '/mandi') page = <Suspense fallback={null}><Mandi /></Suspense>
  else if (route === '/kue') page = <Suspense fallback={null}><Kue /></Suspense>
  else if (route === '/tangram') page = <Suspense fallback={null}><Tangram /></Suspense>
  else if (route === '/kata' || route.startsWith('/kata/')) page = <Suspense fallback={<KataKerangka route={route} />}><Kata route={route} /></Suspense>
  else if (route === '/pola') page = <UrutanPola />
  else if (route === '/robot') page = <Robot />

  return (
    <MotionConfig reducedMotion="user" transition={{ ease: POP, duration: 0.45 }}>
      <div className="mf relative overflow-x-clip">
        <Sky fixed />
        <div className="mf-grain" aria-hidden="true" />
        {route !== '/bayi' && <Nav route={route} />}
        <AnimatePresence mode="wait">
          <motion.main
            key={route}
            className="relative z-[1]"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12, transition: { duration: 0.15 } }}
          >
            {page}
          </motion.main>
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
