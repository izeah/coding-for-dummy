import { readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Daftar file yang di-cache service worker supaya aplikasi jalan offline: hasil build + isi public/suara dan public/preview.
const swAssets = () => ({
  name: 'sw-assets',
  generateBundle(_, bundle) {
    const list = [
      ...Object.keys(bundle).filter((f) => !f.endsWith('.map')).map((f) => `/${f}`),
      ...['suara', 'preview'].flatMap((d) => readdirSync(`public/${d}`).filter((f) => !f.startsWith('.')).map((f) => `/${d}/${f}`)),
      '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png',
    ]
    this.emitFile({ type: 'asset', fileName: 'sw-assets.json', source: JSON.stringify(list) })
  },
})

export default defineConfig({ plugins: [react(), tailwindcss(), swAssets()] })
