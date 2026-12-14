import { readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Isi folder public/<d> (folder yang belum dibuat = kosong), tanpa file tersembunyi.
const files = (d) => { try { return readdirSync(`public/${d}`).filter((f) => !f.startsWith('.')).map((f) => `${d}/${f}`) } catch { return [] } }

// Daftar file yang di-cache service worker supaya aplikasi jalan offline: hasil build + isi public/suara, musik, sfx, dan preview.
// audio-ada.json = musik dan sfx yang sudah ada, supaya aplikasi tidak meminta file yang belum dibuat (tanpa 404 di console).
// rekaman Kenal kata (kata/suara, 1.400 file) tidak di-precache: service worker menyimpannya saat pertama diputar.
// suara bicara ikut didaftar supaya kata yang belum direkam langsung memakai suara bawaan perangkat, tanpa 404
const audioAda = () => [...files('musik'), ...files('sfx'), ...files('suara'), ...files('kata/suara-hewan'), ...files('kata/suara-hewan-ai'), ...files('kata/suara-kendaraan'), ...files('kata/suara-benda'), ...files('kata/suara')]

const swAssets = () => ({
  name: 'sw-assets',
  generateBundle(_, bundle) {
    const list = [
      ...Object.keys(bundle).filter((f) => !f.endsWith('.map')).map((f) => `/${f}`),
      ...['suara', 'musik', 'sfx', 'preview', 'kata/gambar', 'kata/suara-hewan', 'kata/suara-hewan-ai', 'kata/suara-kendaraan', 'kata/suara-benda'].flatMap((d) => files(d).map((f) => `/${f}`)),
      '/audio-ada.json', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/favicon.svg', '/favicon.ico',
    ]
    this.emitFile({ type: 'asset', fileName: 'sw-assets.json', source: JSON.stringify(list) })
    this.emitFile({ type: 'asset', fileName: 'audio-ada.json', source: JSON.stringify(audioAda()) })
  },
  configureServer(server) { // mode dev: daftar dibaca ulang tiap diminta, jadi file baru langsung terbaca
    server.middlewares.use('/audio-ada.json', (_, res) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(audioAda())) })
  },
})

export default defineConfig({ plugins: [react(), tailwindcss(), swAssets()] })
