import { readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Isi folder public/<d> (folder yang belum dibuat = kosong), tanpa file tersembunyi.
const files = (d) => { try { return readdirSync(`public/${d}`).filter((f) => !f.startsWith('.')).map((f) => `${d}/${f}`) } catch { return [] } }

// Daftar file yang di-cache service worker supaya aplikasi jalan offline: hasil build + isi public/suara, musik, sfx, dan preview.
// audio-ada.json = musik dan sfx yang sudah ada, supaya aplikasi tidak meminta file yang belum dibuat (tanpa 404 di console).
const swAssets = () => ({
  name: 'sw-assets',
  generateBundle(_, bundle) {
    const list = [
      ...Object.keys(bundle).filter((f) => !f.endsWith('.map')).map((f) => `/${f}`),
      ...['suara', 'musik', 'sfx', 'preview'].flatMap((d) => files(d).map((f) => `/${f}`)),
      '/audio-ada.json', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png',
    ]
    this.emitFile({ type: 'asset', fileName: 'sw-assets.json', source: JSON.stringify(list) })
    this.emitFile({ type: 'asset', fileName: 'audio-ada.json', source: JSON.stringify([...files('musik'), ...files('sfx')]) })
  },
  configureServer(server) { // mode dev: daftar dibaca ulang tiap diminta, jadi file baru langsung terbaca
    server.middlewares.use('/audio-ada.json', (_, res) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify([...files('musik'), ...files('sfx')])) })
  },
})

export default defineConfig({ plugins: [react(), tailwindcss(), swAssets()] })
