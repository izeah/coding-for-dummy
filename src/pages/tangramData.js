// Bentuk-bentuk Tangram. Koordinat dalam petak (y ke bawah); potongan tidak boleh saling menimpa
// dan semuanya harus bersambung lewat sisi membentuk satu siluet (dicek dengan scripts/tangram-cek.mjs, lihat README bagian Tangram).
// c = warna potongan (kunci palet --mf-*), p = titik sudut. Di sini 10 gambar pertama (punya hiasan, gerak, dan latar khusus
// di Tangram.jsx dan tangramScene.jsx); 95 hewan lain di tangramHewan.js dan 95 benda di tangramBenda.js (skema sama).
// lv = level 1–5 (jumlah potongan = lv + 2); ronde ke-n memilih acak satu gambar level n.
const P = (c, ...p) => ({ c, p })

export const FIGS = {
  hewan: [
    { id: 'kucing', nama: 'Kucing', lv: 1, kalimat: 'kucing bermain di taman', suara: 'tangram-kucing', pieces: [
      P('sun', [2, 3], [6, 3], [6, 7], [2, 7]),
      P('coral', [2, 1], [4, 3], [2, 3]),
      P('coral', [6, 1], [6, 3], [4, 3]),
    ] },
    { id: 'ikan', nama: 'Ikan', lv: 2, kalimat: 'ikan berenang di laut', suara: 'tangram-ikan', pieces: [
      P('coral', [0, 4], [5, 1], [5, 7]),
      P('sun', [5, 3], [7, 3], [7, 5], [5, 5]),
      P('ungu', [5, 1], [7, 3], [5, 3]),
      P('mint', [7, 3], [9, 1], [9, 3], [7, 5]),
    ] },
    { id: 'bebek', nama: 'Bebek', lv: 3, kalimat: 'bebek berjalan di tepi kolam', suara: 'tangram-bebek', pieces: [
      P('sun', [1, 3], [4, 3], [4, 6], [1, 6]),
      P('sun', [4, 3], [7, 3], [7, 6], [4, 6]),
      P('blush', [1, 1], [3, 3], [1, 3]),
      P('mint', [5, 1], [7, 1], [7, 3], [5, 3]),
      P('coral', [7, 1], [9, 3], [7, 3]),
    ] },
    { id: 'kelinci', nama: 'Kelinci', lv: 4, kalimat: 'kelinci melompat di padang rumput', suara: 'tangram-kelinci', pieces: [
      P('blush', [4, 0], [5, 3], [4, 3]),
      P('blush', [7, 0], [7, 3], [6, 3]),
      P('ungu', [4, 3], [7, 3], [7, 6], [4, 6]),
      P('mint', [2, 6], [6, 6], [6, 10], [2, 10]),
      P('sun', [0, 8], [2, 8], [2, 10], [0, 10]),
      P('coral', [6, 8], [6, 10], [8, 10]),
    ] },
    { id: 'unta', nama: 'Unta', lv: 5, kalimat: 'unta berjalan di gurun pasir', suara: 'tangram-unta', pieces: [
      P('sun', [1, 4], [7, 4], [7, 7], [1, 7]),
      P('blush', [1, 4], [4, 4], [2.5, 2]),
      P('blush', [4, 4], [7, 4], [5.5, 2]),
      P('mint', [7, 4], [9, 2], [9, 5], [7, 7]),
      P('ungu', [9, 2], [11, 2], [11, 4], [9, 4]),
      P('coral', [1, 7], [3, 7], [3, 9], [1, 9]),
      P('coral', [5, 7], [7, 7], [7, 9], [5, 9]),
    ] },
  ],
  benda: [
    { id: 'rumah', nama: 'Rumah', lv: 1, kalimat: 'pintu dan jendela rumah terbuka', suara: 'tangram-rumah', pieces: [
      P('coral', [1, 4], [4, 1], [7, 4]),
      P('sun', [2, 4], [6, 4], [6, 8], [2, 8]),
      P('mint', [6, 6], [8, 6], [8, 8], [6, 8]),
    ] },
    { id: 'perahu', nama: 'Perahu', lv: 2, kalimat: 'perahu berlayar di laut', suara: 'tangram-perahu', pieces: [
      P('coral', [4, 0], [4, 5], [1, 5]),
      P('ungu', [0, 5], [2, 5], [2, 7]),
      P('sun', [2, 5], [6, 5], [6, 7], [2, 7]),
      P('ungu', [6, 5], [8, 5], [6, 7]),
    ] },
    { id: 'pesawat', nama: 'Pesawat', lv: 3, kalimat: 'pesawat terbang di langit', suara: 'tangram-pesawat', pieces: [
      P('sun', [1, 3], [7, 3], [7, 5], [1, 5]),
      P('coral', [7, 3], [9, 4], [7, 5]),
      P('ungu', [1, 1], [3, 3], [1, 3]),
      P('mint', [3, 5], [6, 5], [4, 8], [1, 8]),
      P('blush', [3, 3], [6, 3], [5, 1], [2, 1]),
    ] },
    { id: 'roket', nama: 'Roket', lv: 4, kalimat: 'roket meluncur ke luar angkasa', suara: 'tangram-roket', pieces: [
      P('coral', [2, 2], [4, 0], [6, 2]),
      P('ungu', [2, 2], [6, 2], [6, 6], [2, 6]),
      P('blush', [2, 3], [2, 6], [0, 6]),
      P('blush', [6, 3], [8, 6], [6, 6]),
      P('mint', [3, 6], [5, 6], [5, 8], [3, 8]),
      P('sun', [3, 8], [5, 8], [4, 10]),
    ] },
    { id: 'istana', nama: 'Istana', lv: 5, kalimat: 'gerbang istana terbuka, ada kembang api', suara: 'tangram-istana', pieces: [
      P('ungu', [0, 4], [3, 4], [3, 7], [0, 7]),
      P('coral', [0, 4], [1.5, 1], [3, 4]),
      P('ungu', [7, 4], [10, 4], [10, 7], [7, 7]),
      P('coral', [7, 4], [8.5, 1], [10, 4]),
      P('sun', [3, 5], [5, 5], [5, 7], [3, 7]),
      P('sun', [5, 5], [7, 5], [7, 7], [5, 7]),
      P('mint', [4, 5], [5, 3], [6, 5]),
    ] },
  ],
}

/* ---------- tata letak papan (dipakai Tangram.jsx dan scripts/tangram-cek.mjs) ---------- */
const W = 100, H = 142
const GAP = 6
const NAMA_WARNA = { coral: 'merah', sun: 'kuning', mint: 'hijau', ungu: 'ungu', blush: 'merah muda' }
const acak = (a) => [...a].sort(() => Math.random() - 0.5)

// nama bentuk untuk label aksesibilitas
function bentuk(p) {
  if (p.length === 3) return 'segitiga'
  if (p.length > 4) return 'segi banyak'
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const dot = (a, b, c) => (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])
  if (Math.abs(dot(p[0], p[1], p[2])) < 1e-6) return Math.abs(d(p[0], p[1]) - d(p[1], p[2])) < 1e-6 ? 'kotak' : 'persegi panjang'
  return 'jajar genjang'
}

/* Susun: papan siluet setinggi gambarnya, sisa tinggi SVG jadi kotak potongan. Skala dicari yang terbesar
   (maks 11 satuan per petak) sampai potongan acak muat di kotak; kalau tidak muat, skala dikecilkan sedikit demi sedikit. */
function pack(order, ps, PACK) {
  const box = (i) => ({ w: Math.max(ps[i].w, 14), h: Math.max(ps[i].h, 14) }) // potongan kecil diberi ruang selebar area ketuk
  const rows = []
  let cur = { items: [], w: 0, h: 0 }
  for (const i of order) {
    const b = box(i)
    if (b.w > PACK.w) return null
    if (cur.items.length && cur.w + GAP + b.w > PACK.w) { rows.push(cur); cur = { items: [], w: 0, h: 0 } }
    cur.w += (cur.items.length ? GAP : 0) + b.w
    cur.h = Math.max(cur.h, b.h)
    cur.items.push(i)
  }
  rows.push(cur)
  const total = rows.reduce((s, r) => s + r.h, 0) + GAP * (rows.length - 1)
  if (total > PACK.h) return null
  const pos = []
  let y = PACK.y + (PACK.h - total) / 2
  for (const r of rows) {
    let x = PACK.x + (PACK.w - r.w) / 2
    for (const i of r.items) {
      const b = box(i)
      pos[i] = [x + (b.w - ps[i].w) / 2, y + (r.h - ps[i].h) / 2]
      x += b.w + GAP
    }
    y += r.h + GAP
  }
  return pos
}

export function kotak(fig) {
  const all = fig.pieces.flatMap((p) => p.p)
  const X = all.map((q) => q[0]), Y = all.map((q) => q[1])
  return { minx: Math.min(...X), maxx: Math.max(...X), miny: Math.min(...Y), maxy: Math.max(...Y) }
}

export function layout(fig) {
  const { minx, maxx, miny, maxy } = kotak(fig)
  const w = maxx - minx, h = maxy - miny
  for (let s = Math.min(88 / w, 11); s > 3; s -= 0.25) {
    const boardH = h * s + 12 // papan: y 0–boardH, gambar di tengahnya
    const tray = { y: boardH + 2, h: H - 2 - (boardH + 2) } // kotak potongan di bawahnya
    const area = { x: 6, y: tray.y + 4, w: 88, h: tray.h - 8 }
    const ox = 50 - (minx + w / 2) * s, oy = boardH / 2 - (miny + h / 2) * s
    const ps = fig.pieces.map(({ c, p }) => {
      const pts = p.map(([x, y]) => [x * s + ox, y * s + oy])
      const X = pts.map((q) => q[0]), Y = pts.map((q) => q[1])
      const min = [Math.min(...X), Math.min(...Y)]
      const gx = Math.min(...p.map((q) => q[0])), gy = Math.min(...p.map((q) => q[1]))
      return {
        c, pts, min, w: Math.max(...X) - min[0], h: Math.max(...Y) - min[1],
        // potongan sebentuk (mis. dua atap menara) boleh saling bertukar tempat
        sig: p.map((q) => `${q[0] - gx},${q[1] - gy}`).sort().join('|'),
        label: `${bentuk(p)} ${NAMA_WARNA[c]}`,
      }
    })
    for (let t = 0; t < 12; t++) {
      const pos = pack(acak(ps.map((_, i) => i)), ps, area)
      if (pos) { ps.forEach((p, i) => { p.tray = [pos[i][0] - p.min[0], pos[i][1] - p.min[1]] }); return { s, ox, oy, ps, tray, gy: maxy * s + oy } }
    }
  }
  throw new Error(`Tangram ${fig.id}: potongan tidak muat`)
}

/* Panjang sisi yang dipakai bersama dua potongan (sisi segaris dan bertumpuk), beserta titik tengahnya.
   Dipakai pemeriksa (semua potongan harus bersambung lewat sisi, bukan hanya ujung) dan untuk mencari
   engsel potongan `kaki`: titik tengah sisi yang menempel ke badan. */
export function sisiBersama(a, b) {
  let len = 0, mx = 0, my = 0
  for (let i = 0; i < a.length; i++) {
    const p = a[i], q = a[(i + 1) % a.length]
    const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy)
    for (let j = 0; j < b.length; j++) {
      const r = b[j], t = b[(j + 1) % b.length]
      const c1 = dx * (r[1] - p[1]) - dy * (r[0] - p[0]), c2 = dx * (t[1] - p[1]) - dy * (t[0] - p[0])
      if (Math.abs(c1) > 1e-6 || Math.abs(c2) > 1e-6) continue // tidak segaris
      const u1 = (dx * (r[0] - p[0]) + dy * (r[1] - p[1])) / L, u2 = (dx * (t[0] - p[0]) + dy * (t[1] - p[1])) / L
      const lo = Math.max(0, Math.min(u1, u2)), hi = Math.min(L, Math.max(u1, u2))
      if (hi - lo > 1e-6) {
        const m = (lo + hi) / 2 / L
        mx += (p[0] + dx * m) * (hi - lo); my += (p[1] + dy * m) * (hi - lo); len += hi - lo
      }
    }
  }
  return { len, x: len ? mx / len : 0, y: len ? my / len : 0 }
}

// engsel potongan i: titik tengah sisi yang menempel ke potongan lain (utamakan yang bukan `kaki`): o dalam persen kotak potongan itu
// (untuk transform-origin), x/y dalam petak; plus ukuran potongan (w, h, n = jumlah sudut, cx/cy = tengah)
export function engselKaki(fig, i) {
  const kaki = fig.kaki ?? []
  const p = fig.pieces[i].p
  let best = { len: 0 }
  for (const pass of [true, false]) {
    let len = 0, x = 0, y = 0
    fig.pieces.forEach((q, j) => {
      if (j === i || (pass && kaki.includes(j))) return
      const s = sisiBersama(p, q.p)
      len += s.len; x += s.x * s.len; y += s.y * s.len
    })
    if (len) { best = { len, x: x / len, y: y / len }; break }
  }
  const X = p.map((q) => q[0]), Y = p.map((q) => q[1])
  const x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(...X) - x0, h = Math.max(...Y) - y0
  const ukuran = { w, h, n: p.length, cx: x0 + w / 2, cy: y0 + h / 2 }
  if (!best.len) return { o: '50% 50%', datar: true, x: ukuran.cx, y: ukuran.cy, ...ukuran }
  const fx = (best.x - x0) / w, fy = (best.y - y0) / h
  // sisi engsel mendatar (di atas/bawah potongan) atau tegak (di kiri/kanan): menentukan arah kepak
  return { o: `${(fx * 100).toFixed(1)}% ${(fy * 100).toFixed(1)}%`, datar: Math.abs(fy - 0.5) > Math.abs(fx - 0.5), x: best.x, y: best.y, ...ukuran }
}
