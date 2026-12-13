// Salin gambar 3D Fluent Emoji (Microsoft, lisensi MIT, paket npm @lobehub/fluent-emoji-3d) yang dipakai game Kenal kata
// ke public/kata/gambar/<kode>.webp. Jalankan ulang setiap menambah kata baru: node scripts/kata-gambar.mjs
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { BENDA, KATEGORI, kode } from '../src/kata/index.js'

const SRC = 'node_modules/@lobehub/fluent-emoji-3d/assets'
const OUT = 'public/kata/gambar'
const have = new Set(readdirSync(SRC).map((f) => f.replace(/\.webp$/, '')))
const butuh = new Set([...KATEGORI.flatMap((k) => k.items.filter((x) => x.emoji).map((x) => x.emoji)), ...BENDA])
rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
const hilang = []
for (const e of butuh) {
  const k = kode(e)
  // nama file paket kadang menyimpan FE0F; cocokkan dengan dan tanpa FE0F
  const src = [...have].find((h) => h === k || h.replace(/-fe0f/g, '') === k)
  if (!src) { hilang.push(e); continue }
  copyFileSync(`${SRC}/${src}.webp`, `${OUT}/${k}.webp`)
}
console.log(`${butuh.size - hilang.length} gambar disalin ke ${OUT}${hilang.length ? `, tidak ada: ${hilang.join(' ')}` : ''}`)
if (!existsSync(OUT)) process.exit(1)
