// Service worker: aplikasi bisa dibuka tanpa internet setelah kunjungan pertama.
// Strategi (docs/performa.md, "Service worker"):
// - pasang (install): hanya kerangka aplikasi dari sw-assets.json (hasil build + ikon, ~2 MB), bukan semua media.
// - file media (suara, musik, gambar, model 3D): CACHE DULU. Kalau sudah tersimpan, langsung dipakai tanpa bertanya ke
//   server dan tanpa menulis ulang ke disk. Kalau belum, diunduh sekali lalu disimpan. Dulu tiap file yang diputar
//   ulang ikut diunduh ulang di belakang lalu ditulis ulang ke disk (stale-while-revalidate), jadi disk dan jaringan
//   terus bekerja selama anak bermain.
// - halaman dan audio-ada.json: jaringan dulu supaya versi baru cepat muncul.
// Naikkan versinya kalau ada file lama yang harus dibuang dari perangkat (mis. rekaman yang diganti dengan nama sama):
// cache lama dihapus saat versi baru aktif.
const CACHE = 'cfd-v7'

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await cache.addAll(['/', '/manifest.webmanifest'])
    try {
      const list = await (await fetch('/sw-assets.json', { cache: 'no-store' })).json()
      // satu per satu: file yang gagal tidak membatalkan pemasangan
      await Promise.all(list.map((u) => cache.add(u).catch(() => {})))
    } catch { /* tanpa daftar: tetap jalan lewat cache saat dipakai */ }
    self.skipWaiting()
  })())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k) // cfd-v6 (~40 MB) ikut terhapus
    await self.clients.claim()
  })())
})

const simpan = (req, r) => { if ((r.ok && !r.redirected && r.status === 200) || r.type === 'opaque') { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)) } return r }

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || req.headers.has('range')) return // permintaan sebagian (range) dilayani browser biasa
  const url = new URL(req.url)
  const own = url.origin === location.origin
  if (!own && !/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return

  // halaman: jaringan dulu supaya versi baru cepat muncul, cache kalau offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { if (r.ok && !r.redirected) { const c = r.clone(); caches.open(CACHE).then((x) => x.put('/', c)) } return r }).catch(() => caches.match('/')))
    return
  }
  // daftar musik/sfx yang ada: jaringan dulu, supaya file audio baru langsung terbaca tanpa menunggu kunjungan kedua
  if (own && url.pathname === '/audio-ada.json') {
    e.respondWith(fetch(req).then((r) => simpan(req, r)).catch(() => caches.match(req)))
    return
  }
  // CSS Google Fonts bisa berubah: tampilkan cache, perbarui di belakang (satu file kecil per kunjungan)
  if (url.hostname === 'fonts.googleapis.com') {
    e.respondWith(caches.match(req).then((hit) => { const net = fetch(req).then((r) => simpan(req, r)); return hit || net }))
    return
  }
  // selebihnya (kode ber-hash di /assets, suara, musik, gambar, model 3D, file font): cache dulu, unduh sekali kalau belum ada
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => simpan(req, r))))
})
