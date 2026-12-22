import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export const POP = [0.34, 1.56, 0.64, 1]
const COLORS = ['var(--mf-sun)', 'var(--mf-mint)', 'var(--mf-coral)', 'var(--mf-ungu)']

export const NUMS = [
  ['satu', 'bulan', '🌙'],
  ['dua', 'anak ayam', '🐤'],
  ['tiga', 'apel', '🍎'],
  ['empat', 'mobil', '🚗'],
  ['lima', 'balon', '🎈'],
  ['enam', 'ikan', '🐟'],
  ['tujuh', 'bunga', '🌸'],
  ['delapan', 'kupu-kupu', '🦋'],
  ['sembilan', 'stroberi', '🍓'],
  ['sepuluh', 'bintang', '⭐'],
].map(([word, thing, emoji], i) => ({ n: i + 1, word, thing, emoji, color: COLORS[i % 4] }))

export const TILTS = [-1.6, 1.2, -0.8, 1.5, -1.2]
export const pick = (n) => 1 + Math.floor(Math.random() * n) // 1..n
export const shuffle = (a) => [...a].sort(() => Math.random() - 0.5)
// Goyang saat salah: tombol dipasang ulang (key baru) lalu digoyang dari posisi diam.
// opacity/scale ikut disebut: kunci yang hilang dari animate dikembalikan framer ke nilai initial.
export const SHAKE = { opacity: 1, scale: 1, x: [0, -12, 12, -8, 8, 0], rotate: [0, -5, 5, 0] }

/* ---------- suara: rekaman ElevenLabs di public/suara/*.mp3 (daftar lengkap: SUARA.md) + nada kecil ---------- */
// Web Audio, bukan <audio>: begitu AudioContext aktif dari satu ketukan, iOS mengizinkan
// suara berikutnya diputar tanpa ketukan baru (mis. soal berikutnya di kuis).
let ctx, src, token = 0, muted = false, last = Promise.resolve(), unlocked = false
const live = new Set() // efek (sfx) yang sedang bunyi: dihentikan saat pindah halaman atau suara dimatikan
const audio = () => (ctx ??= new (window.AudioContext || window.webkitAudioContext)())
const buffers = {}
// Decode satu per satu lewat AudioContext yang sama dengan pemutarnya. Dulu 10 angka didecode serentak di
// OfflineAudioContext: di Safari iOS hanya yang pertama (angka 1) berhasil, sisanya gagal diam-diam.
let decoding = Promise.resolve()
const decode = (data) => {
  const run = decoding.then(() => new Promise((ok, fail) => audio().decodeAudioData(data, ok, fail)?.catch(() => {}))) // .catch: Chrome juga menolak promise bawaannya
  decoding = run.catch(() => {})
  return run
}
const load = (name) => (buffers[name] ??= adaSuara(name)
  .then((ok) => (ok ? fetch(`/suara/${name}.mp3`) : Promise.reject(new Error('belum ada'))))
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() })
  .then(decode)
  .catch((e) => { delete buffers[name]; if (e?.message !== 'belum ada') console.warn(`[suara] ${name}.mp3 gagal dimuat (${e?.message ?? e}), lihat SUARA.md`); return null }))
  .then((b) => pakai(`suara/${name}`, b, () => { delete buffers[name] }))

/* Batas memori audio (docs/performa.md, "Audio menumpuk di RAM").
   MP3 kecil di jaringan jadi besar setelah didecode: tiap detik = 48.000 sampel x 4 byte x jumlah kanal, jadi klip
   bicara 2 detik ~0,4 MB dan musik 45 detik stereo ~17 MB. Dulu semua yang pernah diputar disimpan selamanya
   (setelah 5 menit main: 130 MB). Sekarang disimpan paling banyak BATAS_AUDIO; yang paling lama tidak dipakai
   dibuang lebih dulu (LRU: least recently used). Kalau diputar lagi, file diambil dari cache service worker
   (tanpa internet) lalu didecode ulang. Musik tidak ikut: syncMusic sudah hanya menyimpan trek yang sedang dipakai. */
const BATAS_AUDIO = 40e6
const lru = new Map() // kunci -> { byte, buang }; urutan Map = urutan pemakaian (paling belakang = baru dipakai)
let totalAudio = 0
function pakai(kunci, buf, buang) {
  if (!buf) return buf
  const e = lru.get(kunci) ?? { byte: buf.length * buf.numberOfChannels * 4, buang }
  if (lru.has(kunci)) lru.delete(kunci); else totalAudio += e.byte
  lru.set(kunci, e)
  for (const [k, x] of lru) {
    if (totalAudio <= BATAS_AUDIO || k === kunci) break
    lru.delete(k); totalAudio -= x.byte; x.buang() // klip yang sedang berbunyi tetap selesai: pemutarnya masih memegang datanya
  }
  return buf
}

// suara bicara yang belum direkam (mis. kata baru) dilewati tanpa permintaan ke server; ucap() jadi gantinya
const adaSuara = (name) => ada.then((l) => !l || !l.some((f) => f.startsWith('suara/')) || l.includes(`suara/${name}.mp3`))

// Musik dan sfx baru dibuat Faiz belakangan: daftar file yang ada (audio-ada.json, dibuat plugin di vite.config.js)
// dicek dulu supaya file yang belum ada tidak diminta ke server (tanpa 404 di console). Gagal sekali = diam, tidak diulang.
const ada = fetch('/audio-ada.json').then((r) => r.json()).catch(() => null) // null = daftar tidak ada: coba saja
const quiet = {}
const loadQuiet = (dir, name) => {
  const k = `${dir}/${name}`
  const p = (quiet[k] ??= ada
    .then((l) => { if (l && !l.includes(`${dir}/${name}.mp3`)) return null; return fetch(`/${dir}/${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer().then(decode) : null)) })
    .catch(() => null))
  return dir === 'musik' ? p : p.then((b) => pakai(k, b, () => { delete quiet[k] })) // musik diatur syncMusic
}

// iOS baru mengizinkan suara setelah ada sentuhan: buka kuncinya pada sentuhan pertama di mana pun
const unlock = () => {
  const c = audio()
  c.resume()
  const s = c.createBufferSource()
  s.buffer = c.createBuffer(1, 1, 22050)
  s.connect(c.destination)
  s.start()
  for (const ev of ['touchend', 'pointerdown', 'click', 'keydown']) removeEventListener(ev, unlock, true)
  unlocked = true
  syncMusic()
}
for (const ev of ['touchend', 'pointerdown', 'click', 'keydown']) addEventListener(ev, unlock, true)

export const sound = {
  get muted() { return muted },
  toggle() { muted = !muted; if (muted) sound.stop(); return muted },
  stop() { token++; try { src?.stop() } catch { /* sudah berhenti */ } window.speechSynthesis?.cancel(); duck('say', false); for (const h of [...live]) h.stop(0.1) },
}

/* Tunggu sampai suara terakhir (dan semua sambungannya) selesai. Dibatasi 6 detik: AudioContext yang
   tertahan (tab di latar iOS, belum ada ketukan) tidak pernah selesai, dan permainan jangan sampai macet.
   Rangkaian yang memang panjang (mis. nama + suara asli hewan di Tangram) boleh minta batas lebih lama: idle(16000). */
export const idle = (batas = 6000) => Promise.race([
  (async () => { let p; do { p = last; await p } while (p !== last) })(),
  new Promise((r) => setTimeout(r, batas)),
])
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/* ---------- suara bawaan perangkat (Web Speech API) untuk kata yang belum punya rekaman ----------
   Dipakai game Kenal kata (600 kata) dan bahan/gerakan baru. Bahasa Indonesia (id-ID), sedikit lambat dan tinggi supaya
   ramah anak. Rekaman MP3 dengan nama yang sama di public/suara/ selalu didahulukan (lihat SUARA.md). */
const TEKS = {} // nama klip -> kalimat cadangan
export const teks = (map) => Object.assign(TEKS, map)
let voice
const pickVoice = () => {
  const vs = window.speechSynthesis?.getVoices() ?? []
  voice = vs.find((v) => v.lang === 'id-ID' && /google|female|wanita|damayanti/i.test(v.name)) ?? vs.find((v) => v.lang?.replace('_', '-').startsWith('id')) ?? null
}
if (typeof window !== 'undefined' && window.speechSynthesis) { pickVoice(); window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice) }
function speak(text, cancelled) {
  const ss = window.speechSynthesis
  if (!ss || muted) return Promise.resolve()
  return new Promise((done) => {
    ss.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'id-ID'
    if (voice) u.voice = voice
    u.rate = 0.85
    u.pitch = 1.25
    const end = () => { clearInterval(iv); clearTimeout(cap); done() }
    u.onend = end
    u.onerror = end
    const iv = setInterval(() => { if (cancelled()) { ss.cancel(); end() } }, 100)
    const cap = setTimeout(end, 1500 + text.length * 160) // beberapa browser tidak pernah memanggil onend
    ss.speak(u)
  })
}
/* Ucapkan teks bebas (tanpa rekaman), ikut antrean say(): memotong suara lain dan bisa ditunggu dengan idle(). */
export const ucap = (...texts) => say(...texts.map((t) => ({ teks: t })))

/* Putar satu atau beberapa file berurutan, mis. say('angka-3', 'selesai-3'). Panggilan baru memotong yang lama.
   Selain nama file, boleh { teks: '...' } untuk kalimat tanpa rekaman. */
export const say = (...names) => (last = play(names))
async function play(names) {
  if (muted) return
  const my = ++token
  try { src?.stop() } catch { /* sudah berhenti */ }
  duck('say', true)
  for (const name of names) {
    // { teks } = kalimat tanpa rekaman: langsung diucapkan suara bawaan perangkat
    const text = typeof name === 'object' ? name.teks : null
    const file = typeof name === 'object' ? name.file : null // { file: 'kata/suara-hewan/kucing' } = file di luar public/suara (boleh belum ada)
    const quietFile = (f) => loadQuiet(f.slice(0, f.lastIndexOf('/')), f.slice(f.lastIndexOf('/') + 1))
    // { file, cadangan } = putar file utama; kalau belum ada, putar file cadangan (mis. suara hewan buatan AI)
    const buf = file ? (await quietFile(file)) ?? (name.cadangan ? await quietFile(name.cadangan) : null)
      : text ? null : (await load(name)) ?? ((await adaSuara(name)) ? await load(name) : null) // gagal sekali: coba muat ulang satu kali (kecuali memang belum direkam)
    if (my !== token) return
    if (!buf) {
      const t = text ?? TEKS[name]
      if (t) { await speak(t, () => my !== token); if (my !== token) return }
      continue
    }
    const c = audio()
    await Promise.race([c.resume().catch(() => {}), sleep(400)]) // belum ada sentuhan: jangan menunggu selamanya
    if (my !== token) return
    const s = (src = c.createBufferSource())
    s.buffer = buf
    s.connect(c.destination)
    s.start()
    await new Promise((r) => (s.onended = r))
    if (my !== token) return
  }
  setTimeout(() => my === token && duck('say', false), 250) // jeda sebentar: antar klip tidak naik-turun
}

// angka paling sering diputar, jadi dimuat duluan supaya ketukan pertama langsung bersuara
for (let n = 1; n <= 10; n++) load(`angka-${n}`)

function tone(freq, dur = 0.35, type = 'triangle') {
  if (muted) return
  try {
    const ctx = audio()
    ctx.resume()
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + dur + 0.05)
  } catch { /* audio tidak tersedia, cukup diam */ }
}
/* nada naik berurutan (pentatonik) supaya menghitung terdengar seperti lagu */
export const ding = (step = 0) => tone(523.25 * 2 ** (([0, 2, 4, 7, 9][step % 5] + 12 * Math.floor(step / 5)) / 12))
export const buzz = () => tone(196, 0.25, 'sine')
// tiga nada naik untuk jawaban benar
export const cheer = () => [0, 2, 4].forEach((s, i) => setTimeout(() => ding(s), i * 110))

/* Efek sintetis pendek untuk gerakan Bito 3D (tidak butuh file): tepuk = semburan derau, hentak = dentum rendah,
   lompat = "boing" naik, mendarat = tap pelan, putar = desir. Ikut tombol mute suara. */
let noiseBuf
export function efek(kind) {
  if (muted) return
  try {
    const c = audio(), t = c.currentTime
    c.resume()
    const g = c.createGain()
    g.connect(c.destination)
    if (kind === 'tepuk' || kind === 'putar') {
      noiseBuf ??= (() => { const b = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b })()
      const n = c.createBufferSource(), f = c.createBiquadFilter()
      n.buffer = noiseBuf
      f.type = 'bandpass'
      f.frequency.value = kind === 'tepuk' ? 1400 : 900
      f.Q.value = kind === 'tepuk' ? 0.9 : 0.6
      const dur = kind === 'tepuk' ? 0.12 : 0.45
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(kind === 'tepuk' ? 0.7 : 0.18, t + (kind === 'tepuk' ? 0.004 : 0.15))
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      n.connect(f).connect(g)
      n.start(t)
      n.stop(t + dur + 0.02)
      return
    }
    const o = c.createOscillator()
    o.type = 'sine'
    const [f0, f1, dur, vol] = { hentak: [120, 42, 0.32, 0.9], lompat: [220, 660, 0.28, 0.25], mendarat: [160, 70, 0.14, 0.45] }[kind] ?? [440, 440, 0.1, 0.2]
    o.frequency.setValueAtTime(f0, t)
    o.frequency.exponentialRampToValueAtTime(f1, t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g)
    o.start(t)
    o.stop(t + dur + 0.02)
  } catch { /* audio tidak tersedia, cukup diam */ }
}

/* ---------- efek suara: public/sfx/<nama>.mp3, cadangannya nada synth di atas (daftar: SUARA.md) ---------- */
// Pemanggil cukup tulis sfx('benar', langkah). File ada = diputar (boleh tumpang tindih, langkah menaikkan nada
// pentatonik lewat playbackRate); file belum ada = nada synth lama. Ikut tombol mute suara.
const FALLBACK = {
  pilih: (n) => ding(n), benar: (n) => ding(n), salah: () => buzz(), 'selesai-level': () => cheer(), bintang: () => ding(9), 'klik-tombol': () => {},
  // Bikin kue: nada pendek sebagai cadangan bila file efek belum ada (efek loop tidak punya cadangan)
  'kue-telur-pecah': () => ding(2), 'kue-tepung': () => ding(0), 'kue-tuang': () => ding(1), 'kue-mentega': () => ding(2), 'kue-gula': () => ding(4),
  'kue-oven-ting': () => ding(9), 'kue-krim': () => ding(1), 'kue-topping': (n) => ding(n), 'kue-tarik-loyang': () => ding(0),
}
const SFX_DUCK = { 'selesai-level': 2200 } // musik diredam selama perayaan
// Mengembalikan { stop(detik) }. { loop: true } mengulang efek panjang (air, pengering) sampai stop() dipanggil;
// stop() juga aman dipanggil sebelum file selesai dimuat atau bila file belum ada. Efek loop tidak punya nada cadangan.
export function sfx(name, step, { loop = false } = {}) {
  const h = {
    dead: false,
    stop(fade = 0.15) {
      h.dead = true
      live.delete(h)
      if (!h.s) return
      try {
        const c = audio(), t = c.currentTime
        h.g.gain.cancelScheduledValues(t)
        h.g.gain.setValueAtTime(h.g.gain.value, t)
        h.g.gain.linearRampToValueAtTime(0, t + fade)
        h.s.stop(t + fade + 0.02)
      } catch { /* sudah berhenti */ }
    },
  }
  if (muted) return h
  live.add(h)
  loadQuiet('sfx', name).then((buf) => {
    if (muted || h.dead) return
    if (!buf) { live.delete(h); return FALLBACK[name]?.(step ?? 0) }
    try {
      const c = audio()
      c.resume()
      const s = c.createBufferSource(), g = c.createGain()
      if (step != null) s.playbackRate.value = 2 ** (Math.min(12, [0, 2, 4, 7, 9][step % 5] + 12 * Math.floor(step / 5)) / 12)
      s.buffer = buf
      s.loop = loop
      s.connect(g).connect(c.destination)
      s.onended = () => live.delete(h)
      h.s = s
      h.g = g
      s.start()
      if (SFX_DUCK[name]) { duck(name, true); setTimeout(() => duck(name, false), SFX_DUCK[name]) }
    } catch { /* audio tidak tersedia, cukup diam */ }
  })
  return h
}
// siapkan efek lebih dulu (didecode) supaya efek loop langsung bunyi saat alatnya diketuk
export const preload = (names) => names.forEach((n) => loadQuiet('sfx', n))
for (const n of ['pilih', 'benar', 'salah', 'selesai-level', 'bintang', 'klik-tombol']) loadQuiet('sfx', n) // siap sebelum ketukan pertama
// suara klik untuk tombol navigasi dan tombol aksi (bukan untuk jawaban, yang punya suara sendiri)
addEventListener('click', (e) => { if (e.target.closest?.('.mf-btn, .mf-tabs button, .mf-nav a, .mf-iconbtn')) sfx('klik-tombol') }, true)

/* ---------- musik latar: public/musik/<nama>.mp3, satu trek per halaman, diulang tanpa putus ---------- */
// Satu trek hidup pada satu waktu (plus trek lama saat crossfade 0,6 dtk). Hanya trek yang sedang dipakai disimpan di memori
// (mp3 yang sudah didecode besar). Berhenti saat tab disembunyikan atau musik dimatikan. Diredam saat ada suara bicara.
const MUSIK_VOL = 0.25, MUSIK_DUCK = 0.1, FADE = 0.6
let mix, now = null, want = null, wantTimer, musicMuted = localStorage.getItem('cfd-musik') === 'off'
const ducks = new Set()
const musicOn = () => unlocked && !musicMuted && !document.hidden
function duck(key, on) {
  ducks[on ? 'add' : 'delete'](key)
  if (mix) mix.gain.setTargetAtTime(ducks.size ? MUSIK_DUCK : MUSIK_VOL, audio().currentTime, 0.12)
}
const fade = (g, to, sec) => { const t = audio().currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(to, t + sec) }
const endTrack = (t) => { if (!t) return; fade(t.g, 0, FADE); setTimeout(() => { try { t.s.stop() } catch { /* sudah berhenti */ } t.g.disconnect() }, FADE * 1000 + 80) }

async function syncMusic() {
  clearTimeout(wantTimer)
  if (!musicOn() || !want) { if (now) { endTrack(now); now = null } return }
  const name = want
  if (name === now?.name) return
  const buf = await loadQuiet('musik', name)
  if (name !== want || !musicOn() || name === now?.name) return // pindah halaman / dimatikan selagi memuat
  const prev = now
  if (!buf) { endTrack(prev); now = null; return } // trek belum ada: diam
  const c = audio()
  if (!mix) { mix = c.createGain(); mix.gain.value = ducks.size ? MUSIK_DUCK : MUSIK_VOL; mix.connect(c.destination) }
  const g = c.createGain(), s = c.createBufferSource()
  g.gain.value = 0
  s.buffer = buf
  s.loop = true
  s.connect(g).connect(mix)
  c.resume().catch(() => {})
  s.start()
  fade(g, 1, FADE)
  now = { name, s, g }
  endTrack(prev)
  for (const k of Object.keys(quiet)) if (k.startsWith('musik/') && k !== `musik/${name}` && k !== `musik/${prev?.name}`) delete quiet[k]
}
document.addEventListener('visibilitychange', () => syncMusic())

export const music = {
  // pindah halaman: trek baru mulai sekitar 0,7 dtk kemudian, supaya suara pembuka halaman tidak berebut decode
  go(name) { want = name; clearTimeout(wantTimer); wantTimer = setTimeout(syncMusic, 700) },
  get muted() { return musicMuted },
  toggle() { musicMuted = !musicMuted; localStorage.setItem('cfd-musik', musicMuted ? 'off' : 'on'); syncMusic(); return musicMuted },
}

/* Tombol 🎵/🔇 (≥ 44 px) untuk menyalakan atau mematikan musik latar, terpisah dari suara bicara */
export function MusicButton({ className = '' }) {
  const [off, setOff] = useState(music.muted)
  return (
    <button
      className={`mf-iconbtn size-11! text-[22px] leading-none ${className}`}
      type="button"
      onClick={() => setOff(music.toggle())}
      aria-pressed={off}
      aria-label={off ? 'Nyalakan musik' : 'Matikan musik'}
    >
      <span aria-hidden="true">{off ? '🔇' : '🎵'}</span>
    </button>
  )
}

/* ---------- visual bersama ---------- */
export function Sky({ fixed, ...opts }) {
  const ref = useRef(null)
  useEffect(() => { window.MF?.sky(ref.current, opts) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ref} className={fixed ? 'mf-sky mf-sky--fixed' : 'mf-sky'} aria-hidden="true" />
}

export const SPARK = 'M10 0C11 7 13 9 20 10 13 11 11 13 10 20 9 13 7 11 0 10 7 9 9 7 10 0Z'
export function Spark({ color = 'var(--mf-sun)', size = 24, className = '' }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} className={className} aria-hidden="true">
      <path d={SPARK} fill={color} />
    </svg>
  )
}

/* Bito: maskot bulat berantena (karakter orisinal) */
export function Bito({ size = 120, happy = false, className = '' }) {
  return (
    <svg className={`mf-buddy ${className}`} width={size} viewBox="0 0 120 130" aria-hidden="true">
      <path d="M60 32V14" stroke="#EAD08C" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="11" r="7" fill="#FFD45C" />
      <path d="M60 28c30 0 52 19 52 46s-22 48-52 48S8 101 8 74 30 28 60 28z" fill="#FBEAB8" />
      <g transform="translate(60 78)">
        <g className="mf-blink">
          <ellipse cx="-14" cy="-4" rx="6" ry="8" fill="#3A3350" />
          <circle cx="-12" cy="-7.5" r="2.2" fill="#FFF3D6" />
          <ellipse cx="14" cy="-4" rx="6" ry="8" fill="#3A3350" />
          <circle cx="16" cy="-7.5" r="2.2" fill="#FFF3D6" />
        </g>
        {happy
          ? <path d="M-9 7q9 12 18 0z" fill="#3A3350" />
          : <path d="M-5 9q5 5 10 0" fill="none" stroke="#3A3350" strokeWidth="3" strokeLinecap="round" />}
        <circle cx="-22" cy="9" r="5" fill="#FF8C7A" opacity=".6" />
        <circle cx="22" cy="9" r="5" fill="#FF8C7A" opacity=".6" />
      </g>
    </svg>
  )
}

/* Ledakan kecil dari tengah. Ganti `fire` (angka) untuk memicu ulang. */
export function Burst({ fire, items, count = 12, radius = 150 }) {
  if (!fire) return null
  const list = items ?? COLORS.map((c) => <Spark key={c} color={c} size={26} />)
  return (
    <div key={fire} className="pointer-events-none absolute inset-0 z-10 grid place-items-center" aria-hidden="true">
      {Array.from({ length: count }, (_, k) => {
        const a = (k / count) * Math.PI * 2 + fire
        const r = radius * (0.65 + ((k * 37) % 10) / 28)
        return (
          <motion.span
            key={k}
            className="absolute text-4xl leading-none"
            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
            animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r, scale: [0, 1.3, 1], opacity: [1, 1, 0], rotate: k % 2 ? 90 : -90 }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
          >
            {list[k % list.length]}
          </motion.span>
        )
      })}
    </div>
  )
}

/* Bintang progres kuis */
export function Stars({ score, goal = 5, className = '' }) {
  return (
    <div className={`flex gap-2 ${className}`} aria-label={`${score} dari ${goal} bintang`}>
      {Array.from({ length: goal }, (_, k) => (
        <motion.span
          key={k}
          animate={k < score ? { scale: [0.4, 1.4, 1], rotate: [0, 180, 360], opacity: 1 } : { scale: 1, opacity: 0.25 }}
          transition={{ duration: 0.6 }}
        >
          <Spark size={36} color={k < score ? 'var(--mf-sun)' : 'var(--mf-cream)'} />
        </motion.span>
      ))}
    </div>
  )
}

/* Layar "Kamu hebat!" setelah semua bintang terkumpul; children = tombol lanjutan */
export function Finish({ children }) {
  return (
    <motion.div
      className="mf-paper relative mx-auto mt-10 grid max-w-md justify-items-center gap-3 px-6 py-8 text-center"
      initial={{ opacity: 0, scale: 0.7, rotate: -8 }}
      animate={{ opacity: 1, scale: 1, rotate: -1.2 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ type: 'spring', stiffness: 220, damping: 14 }}
    >
      <span className="mf-tape" aria-hidden="true" />
      <motion.span animate={{ y: [0, -24, 0], rotate: [0, -8, 8, 0] }} transition={{ repeat: Infinity, duration: 1.4 }} className="block">
        <Bito size={120} happy />
      </motion.span>
      <h1 className="font-display text-4xl font-bold">Kamu hebat!</h1>
      <p className="opacity-75">Lima bintang terkumpul. Tos dulu! ✋</p>
      <div className="mf-row mt-2 justify-center">{children}</div>
      <Burst fire={1} count={16} radius={200} />
    </motion.div>
  )
}

/* Halaman permainan 2 mode: tab, bintang, ronde, layar selesai, catatan orang tua.
   modes = [[kunci, label, Komponen]]; Komponen menerima { round, onWin }. */
export function GameShell({ eyebrow, modes, note, goal = 5 }) {
  const epoch = useRef(0) // restart menaikkan ini, supaya kemenangan yang masih menunggu tidak menambah bintang di mode baru
  const [mode, setMode] = useState(modes[0][0])
  const [score, setScore] = useState(0)
  const finished = score >= goal
  const Game = modes.find(([m]) => m === mode)[2]
  const other = modes.find(([m]) => m !== mode)

  const restart = (m = mode) => { epoch.current++; setMode(m); setScore(0) }
  // ronde berikutnya baru mulai setelah suara pujian selesai, supaya tidak terpotong
  // Urutan: pujian diucapkan sampai habis, baru perayaan 2 dtk (selesai-level), baru ronde berikutnya.
  // onWin(ms) = tunggu suara sampai paling lama ms (bawaan 6 dtk); argumen selain angka diabaikan
  const win = (batas) => {
    const my = epoch.current
    Promise.all([sleep(1000), idle(typeof batas === 'number' ? batas : undefined)])
      .then(() => { if (my !== epoch.current) return; sfx('selesai-level'); return sleep(2000) })
      .then(() => { if (my === epoch.current) setScore((s) => s + 1) })
  }

  useEffect(() => { if (finished) say('hore') }, [finished])
  useEffect(() => { if (score) sfx('bintang') }, [score]) // bintang baru muncul

  return (
    <div className="mf-wrap max-w-[860px] pb-5 pt-2 sm:pt-3 lega:py-12">
      {/* Layar pendek/sempit (HP, tablet rebah, laptop): kepala dirapatkan jadi 1-2 baris (keluar, bintang, tab) supaya area main
          langsung terlihat tanpa gulir. Judul usia pindah ke kartu "Buat ayah & bunda"; tombol musik sudah ada di navigasi atas. */}
      <header className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-x-3 gap-y-2 text-center lega:grid-cols-1 lega:justify-items-center lega:gap-4">
        <a className="mf-btn mf-btn--sm mf-btn--dashed col-start-1 row-start-1 justify-self-start whitespace-nowrap lega:absolute lega:left-0 lega:top-0" href="#/main">← keluar</a>
        <MusicButton className="hidden lega:absolute lega:right-0 lega:top-0 lega:inline-grid" />
        <span className="mf-eyebrow mb-0 sr-only lega:not-sr-only">{eyebrow}</span>
        <div className="mf-tabs col-span-3 row-start-2 justify-self-center gap-2 flex-nowrap whitespace-nowrap md:col-span-1 md:col-start-3 md:row-start-1 md:justify-self-end lega:col-span-1 lega:col-start-auto lega:row-start-auto lega:justify-self-center ringkas:[&>[role=tab]]:px-4 ringkas:[&>[role=tab]]:py-2 ringkas:[&>[role=tab]]:text-[15px]" role="tablist" aria-label="Pilih permainan">
          {modes.map(([m, label]) => (
            <button key={m} role="tab" type="button" aria-selected={mode === m} onClick={() => mode !== m && restart(m)}>
              {label}
            </button>
          ))}
        </div>
        <Stars score={score} goal={goal} className="col-start-2 row-start-1 justify-self-center gap-1 lega:col-start-auto lega:row-start-auto lega:gap-2 ringkas:[&_svg]:size-[22px] sm:ringkas:[&_svg]:size-7" />
      </header>

      <AnimatePresence mode="wait">
        {finished ? (
          <Finish key="selesai">
            <button className="mf-btn mf-btn--md px-6" type="button" onClick={() => restart()}>Main lagi</button>
            <button className="mf-btn mf-btn--md mf-btn--ink px-6" type="button" onClick={() => restart(other[0])}>{other[1]}</button>
          </Finish>
        ) : (
          <motion.div
            key={`${mode}-${score}`}
            className="mt-3 lega:mt-8"
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          >
            <Game round={score} onWin={win} />
          </motion.div>
        )}
      </AnimatePresence>

      <Reveal className="mf-card mx-auto mt-14 grid max-w-xl gap-2">
        <span className="mf-eyebrow mb-0">Buat ayah & bunda<span className="lega:hidden"> · {eyebrow}</span></span>
        <p className="mf-text">{note}</p>
      </Reveal>
    </div>
  )
}

/* Area main pas satu layar: tinggi elemen `isi` (kanvas/papan/kamar mandi) diatur = tinggi layar dikurangi semua yang ada
   di atasnya dan bagian lain di dalam `root` sampai bawah elemen `batas` (rak alat/bahan; tanpa batas = seluruh root),
   dibatasi [min, max]. Jadi rak/baki langsung terlihat tanpa gulir di HP dan tablet rebah; catatan di bawah rak boleh
   turun ke bawah lipatan. Dihitung ulang saat ukuran layar atau isi halaman berubah. */
export function usePasLayar(min = 160, max = 480) {
  const root = useRef(null), isi = useRef(null), batas = useRef(null)
  useLayoutEffect(() => {
    const ukur = () => {
      const r = root.current, s = isi.current
      if (!r || !s) return
      let atas = 0 // jarak dari atas dokumen; offsetTop mengabaikan transform animasi masuk halaman
      for (let e = r; e; e = e.offsetParent) atas += e.offsetTop
      const lain = (batas.current ?? r).getBoundingClientRect().bottom - r.getBoundingClientRect().top - s.offsetHeight
      const h = Math.round(Math.min(max, Math.max(min, innerHeight - atas - lain - 10)))
      if (Math.abs(s.offsetHeight - h) > 1) s.style.height = `${h}px`
    }
    ukur()
    const ro = new ResizeObserver(ukur)
    ro.observe(document.body)
    addEventListener('resize', ukur)
    document.fonts?.ready.then(ukur)
    return () => { ro.disconnect(); removeEventListener('resize', ukur) }
  }, [min, max])
  return [root, isi, batas]
}

/* Muncul saat discroll ke layar */
export function Reveal({ as = 'div', delay = 0, y = 32, rotate = 0, className, children, ...rest }) {
  const M = motion[as]
  return (
    <M
      className={className}
      initial={{ opacity: 0, y, scale: 0.96, rotate: rotate - 2 }}
      whileInView={{ opacity: 1, y: 0, scale: 1, rotate }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ ease: POP, duration: 0.7, delay }}
      {...rest}
    >
      {children}
    </M>
  )
}
