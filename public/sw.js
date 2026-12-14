// Service worker: aplikasi bisa dibuka tanpa internet setelah kunjungan pertama.
// Daftar file dibuat saat build (sw-assets.json): kode, rekaman suara, musik, sfx, cuplikan, ikon.
// naikkan versinya kalau ada file lama yang harus dibuang dari perangkat (mis. rekaman yang diganti dengan nama sama)
const CACHE = 'cfd-v4'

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
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k)
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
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
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); return r }).catch(() => caches.match(req)))
    return
  }
  // file ber-hash (/assets/…) tidak pernah berubah: cache dulu. Sisanya (suara, gambar, font): tampilkan cache, perbarui di belakang.
  const immutable = own && url.pathname.startsWith('/assets/')
  e.respondWith(caches.match(req).then((hit) => {
    if (hit && immutable) return hit
    const net = fetch(req).then((r) => { if ((r.ok && !r.redirected) || r.type === 'opaque') { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)) } return r })
    return hit || net
  }))
})
