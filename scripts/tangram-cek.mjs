/* Pemeriksa bentuk Tangram: node scripts/tangram-cek.mjs
   Memeriksa semua gambar (10 gambar pertama di tangramData.js, hewan di tangramHewan.js, benda di tangramBenda.js bila ada):
   - jumlah potongan = lv + 2, lv 1–5, titik sudut kelipatan 0,5, lebar dan tinggi ≤ 12 petak
   - potongan tidak saling menimpa (sampel titik di tiap petak, tiap titik dimuat paling banyak satu potongan)
   - semua potongan bersambung lewat sisi (bukan hanya bersentuhan di ujung)
   - id unik lintas hewan + benda, latar/gerak dikenal, kaki dan mata masuk akal, file suara ada
   - potongan muat di papan (layout())
   Keluar dengan kode 1 kalau ada kesalahan. */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const { FIGS, layout, sisiBersama } = await import(path.join(root, 'src/pages/tangramData.js'))
const muat = async (f) => (fs.existsSync(path.join(root, f)) ? (await import(path.join(root, f))).default ?? [] : [])
const HEWAN = await muat('src/pages/tangramHewan.js')
const BENDA = await muat('src/pages/tangramBenda.js')

const LATAR = ['padang', 'hutan', 'gurun', 'kutub', 'laut', 'bawahLaut', 'kolam', 'langit', 'malam', 'luarAngkasa', 'kota', 'jalan', 'rel', 'rumah', 'dapur', 'kamar', 'taman', 'pantai', 'sawah', 'sekolah']
const GERAK = ['jalan', 'lari', 'lompat', 'renang', 'terbang', 'merayap', 'melata', 'goyang', 'melaju', 'berlayar', 'meluncur', 'berputar', 'menyala', 'berbunyi', 'diam', 'mengembung']
const WARNA = ['coral', 'sun', 'mint', 'ungu', 'blush']

const dalam = (pt, poly) => {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}
const luas = (p) => Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1] }, 0)) / 2

function cek(fig, mode, lama) {
  const err = []
  const ps = fig.pieces.map((q) => q.p)
  if (!fig.id || !fig.nama) err.push('id/nama kosong')
  if (!(fig.lv >= 1 && fig.lv <= 5)) err.push(`lv ${fig.lv}`)
  else if (ps.length !== fig.lv + 2) err.push(`${ps.length} potongan, harus ${fig.lv + 2} (lv ${fig.lv})`)
  fig.pieces.forEach((q, i) => {
    if (!WARNA.includes(q.c)) err.push(`potongan ${i}: warna ${q.c}`)
    if (q.p.some(([x, y]) => (x * 2) % 1 || (y * 2) % 1)) err.push(`potongan ${i}: titik bukan kelipatan 0,5`)
    if (luas(q.p) < 0.5) err.push(`potongan ${i}: terlalu kecil (${luas(q.p)})`)
  })
  const all = ps.flat(), X = all.map((q) => q[0]), Y = all.map((q) => q[1])
  const x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(...X) - x0, h = Math.max(...Y) - y0
  if (w > 12 || h > 12) err.push(`ukuran ${w}×${h} lebih dari 12`)
  // tumpang tindih: sampel 8×8 per petak, digeser sedikit supaya tidak jatuh tepat di sisi miring
  let tindih = 0
  for (let y = y0 + 0.061; y < y0 + h; y += 0.125) for (let x = x0 + 0.047; x < x0 + w; x += 0.125) {
    if (ps.filter((p) => dalam([x, y], p)).length > 1) tindih++
  }
  if (tindih) err.push(`${tindih} sampel tertimpa dua potongan (±${(tindih / 64).toFixed(2)} petak²)`)
  // bersambung lewat sisi
  const seen = new Set([0]), st = [0]
  while (st.length) {
    const i = st.pop()
    ps.forEach((p, j) => { if (!seen.has(j) && sisiBersama(ps[i], p).len > 0.2) { seen.add(j); st.push(j) } })
  }
  if (seen.size !== ps.length) err.push(`tidak bersambung: potongan ${ps.map((_, i) => i).filter((i) => !seen.has(i)).join(',')} terpisah`)
  if (!lama) {
    if (!LATAR.includes(fig.latar)) err.push(`latar ${fig.latar}`)
    if (!GERAK.includes(fig.gerak)) err.push(`gerak ${fig.gerak}`)
    if (!fig.kalimat) err.push('kalimat kosong')
  }
  for (const k of fig.kaki ?? []) if (!(k >= 0 && k < ps.length)) err.push(`kaki ${k}`)
  for (const [x, y] of fig.mata ?? []) if (!ps.some((p) => dalam([x, y], p))) err.push(`mata ${x},${y} di luar gambar`)
  const s = fig.suara
  const file = s?.startsWith('kata:') ? `public/kata/suara/${s.slice(5)}.mp3` : `public/suara/${s ?? 'tangram-' + fig.id}.mp3`
  if (!fs.existsSync(path.join(root, file))) err.push(`suara ${file} belum ada`)
  try { layout(fig) } catch (e) { err.push(e.message) }
  return err
}

const semua = [
  ...FIGS.hewan.map((f) => [f, 'hewan', true]), ...FIGS.benda.map((f) => [f, 'benda', true]),
  ...HEWAN.map((f) => [f, 'hewan', false]), ...BENDA.map((f) => [f, 'benda', false]),
]
let salah = 0
const ids = new Map()
for (const [f, mode, lama] of semua) {
  const e = cek(f, mode, lama)
  if (ids.has(f.id)) e.push(`id kembar dengan ${ids.get(f.id)}`)
  ids.set(f.id, mode)
  if (e.length) { salah++; console.log(`✗ ${mode}/${f.id}: ${e.join('; ')}`) }
}
for (const mode of ['hewan', 'benda']) {
  const n = [1, 2, 3, 4, 5].map((lv) => semua.filter(([f, m]) => m === mode && f.lv === lv).length)
  console.log(`${mode}: ${n.reduce((a, b) => a + b)} gambar, per level ${n.join(' / ')}`)
}
console.log(salah ? `${salah} gambar bermasalah` : 'semua gambar lolos')
process.exit(salah ? 1 : 0)
