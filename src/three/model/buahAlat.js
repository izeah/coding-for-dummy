import * as THREE from 'three'
import { acak, bahan, TAU } from './alat.js'

/* Alat membangun buah 3D dari kode (dipakai buah.js, buahData.js, buahKhusus.js).
   Ide: badan buah = permukaan putar (lathe) dari profil [r, y] bawah -> atas, lalu jari-jarinya diubah menurut sudut
   (rusuk belimbing, alur tomat/melon, celah persik) dan derau (benjolan jeruk purut, mengkudu).
   - badan(b) -> B: { pos(th, s, v3), normal(th, s, v3), r(s), y(s), geser(s), R, H, titik(th, s) }
       th = sudut keliling 0..TAU, s = 0 (pangkal bawah) .. 1 (pucuk atas). Badan "berdiri" di sumbu y.
   - permukaan(B, {s0, s1, t0, t1}) -> geometri kulit (uv: u = keliling, v = s).
   - tutupLintang / tutupBujur -> bidang belahan melintang (penampang bundar) / membujur (sepanjang sumbu).
   - lukisKulit(B, k) -> bahan kulit bertekstur kanvas (warna + peta tonjolan): pori, bintik, belang, jaring, sel, sisik ...
   - lukisIsi(arah, garis, isi) -> bahan bidang belahan: kulit tipis di tepi, daging, biji/ruang/segmen.
   - potongan: utuh, belahBujur, belahLintang, iris, cangkir (kulit terbuka dengan daging di dalam).
   - hiasan: tangkai, daun, kelopak, taburan (InstancedMesh duri/rambut/biji di permukaan). */

export { THREE, TAU }
const v3 = () => new THREE.Vector3()
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

// ---------- derau nilai 3D (benjolan alami) ----------
const hs = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const hl = (t) => t * t * (3 - 2 * t)
export function derau(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z)
  const fx = hl(x - X), fy = hl(y - Y), fz = hl(z - Z)
  const l = (a, b, t) => a + (b - a) * t
  const c = (i, j, k) => hs(X + i, Y + j, Z + k)
  return l(l(l(c(0, 0, 0), c(1, 0, 0), fx), l(c(0, 1, 0), c(1, 1, 0), fx), fy), l(l(c(0, 0, 1), c(1, 0, 1), fx), l(c(0, 1, 1), c(1, 1, 1), fx), fy), fz) * 2 - 1
}

// ---------- badan ----------
// b: { profil: [[r, y]...] bawah->atas, pipih (skala z), lengkung (sumbu melengkung ke +x), gemuk (sisi +x lebih tebal),
//      rusuk {n, a, p} (tepi tajam), alur {n, a, p} (lekuk sempit), celah {a, w, th} (satu lekuk), benjol {a, f}, ujung (tarikan pucuk ke +x) }
export function badan(b) {
  const N = 240
  const pts = new THREE.SplineCurve(b.profil.map(([r, y]) => new THREE.Vector2(r, y))).getSpacedPoints(N)
  const RR = pts.map((p) => Math.max(0, p.x)), YY = pts.map((p) => p.y)
  const ambil = (arr, s) => { const f = klem(s) * N, i = Math.min(N - 1, Math.floor(f)); return arr[i] + (arr[i + 1] - arr[i]) * (f - i) }
  const { pipih = 1, lengkung = 0, gemuk = 0, rusuk, alur, celah, benjol, ujung = 0, puntir = 0 } = b
  const geser = (s) => lengkung * Math.sin(Math.PI * s) + ujung * s ** 3
  const faktor = (th, s, x, y, z) => {
    let f = 1
    const t = th + puntir * s
    if (rusuk) f *= 1 - rusuk.a * Math.abs(Math.sin((rusuk.n * t) / 2)) ** (rusuk.p ?? 0.8)
    if (alur) f *= 1 - alur.a * (1 - Math.abs(Math.sin((alur.n * t) / 2))) ** (alur.p ?? 6)
    if (celah) { const d = Math.atan2(Math.sin(t - (celah.th ?? 0)), Math.cos(t - (celah.th ?? 0))); f *= 1 - celah.a * Math.exp(-(d * d) / (celah.w ?? 0.04)) * Math.sin(Math.PI * s) ** 0.5 }
    if (gemuk) f *= 1 + gemuk * Math.cos(t) * Math.sin(Math.PI * s)
    if (benjol) f *= 1 + benjol.a * derau(x * benjol.f + 11.3, y * benjol.f + 3.1, z * benjol.f + 5.7)
    return f
  }
  const pos = (th, s, o = v3()) => {
    const r0 = ambil(RR, s), y = ambil(YY, s)
    const c = Math.cos(th), sn = Math.sin(th)
    const r = r0 * faktor(th, s, r0 * c, y, r0 * sn)
    return o.set(r * c + geser(s), y, r * sn * pipih)
  }
  const a1 = v3(), a2 = v3(), b1 = v3(), b2 = v3()
  const normal = (th, s, o = v3()) => {
    if (s <= 0.003) return o.set(0, -1, 0)
    if (s >= 0.997) return o.set(0, 1, 0)
    const e = 1e-3
    pos(th + e, s, a1).sub(pos(th - e, s, a2))
    pos(th, Math.min(1, s + e), b1).sub(pos(th, Math.max(0, s - e), b2))
    o.crossVectors(b1, a1)
    if (o.lengthSq() < 1e-14) return o.set(0, s < 0.5 ? -1 : 1, 0)
    return o.normalize()
  }
  let R = 0
  for (let i = 0; i <= N; i++) R = Math.max(R, RR[i])
  const H = Math.max(...YY) - Math.min(...YY)
  return { pos, normal, r: (s) => ambil(RR, s), y: (s) => ambil(YY, s), geser, R, H, b, titik: (th, s) => ({ p: pos(th, s), n: normal(th, s) }) }
}

// profil cepat: elips setinggi h dan selebar 2r, dengan kemiringan bentuk (k > 0 = lebih gemuk di bawah)
export function profilElips(r = 0.5, h = 1, k = 0, n = 14) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI, y = (1 - Math.cos(a)) / 2
    return [Math.sin(a) * r * (1 + k * (0.5 - y) * 1.2), y * h]
  })
}

// ---------- geometri ----------
export function permukaan(B, o = {}) {
  const { s0 = 0, s1 = 1, t0 = 0, t1 = TAU, nu = 64, nv = 48 } = o
  const n = (nu + 1) * (nv + 1)
  const P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), U = new Float32Array(n * 2)
  const p = v3(), q = v3()
  for (let j = 0, k = 0; j <= nv; j++) {
    const s = s0 + ((s1 - s0) * j) / nv
    for (let i = 0; i <= nu; i++, k++) {
      const th = t0 + ((t1 - t0) * i) / nu
      B.pos(th, s, p); B.normal(th, s, q)
      P.set([p.x, p.y, p.z], k * 3); Nn.set([q.x, q.y, q.z], k * 3); U.set([th / TAU, s], k * 2)
    }
  }
  const idx = []
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1
    idx.push(a, c, b, b, c, d)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(P, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2))
  g.setIndex(idx)
  return g
}

// geometri bidang datar dari poligon 3D (semua titik di satu bidang), uv dari koordinat 2D, normal tetap
function bidang(titik3, dua, normal, kotakUV) {
  const tris = THREE.ShapeUtils.triangulateShape(dua.map(([x, y]) => new THREE.Vector2(x, y)), [])
  const P = [], N = [], U = []
  const [x0, y0, x1, y1] = kotakUV
  titik3.forEach((t, i) => { P.push(t.x, t.y, t.z); N.push(normal.x, normal.y, normal.z); U.push((dua[i][0] - x0) / (x1 - x0), (dua[i][1] - y0) / (y1 - y0)) })
  const idx = []
  // urutan segitiga mengikuti arah normal
  const a = v3(), b = v3()
  for (const [i, j, k] of tris) {
    a.subVectors(titik3[j], titik3[i]); b.subVectors(titik3[k], titik3[i])
    if (a.cross(b).dot(normal) >= 0) idx.push(i, j, k)
    else idx.push(i, k, j)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2))
  g.setIndex(idx)
  return g
}

// garis tepi penampang melintang di s (koordinat [x, z]) dan kotak uv-nya (seluruh lingkar)
export function garisLintang(B, s, n = 96) {
  const g = []
  const p = v3()
  for (let i = 0; i < n; i++) { B.pos((i / n) * TAU, s, p); g.push([p.x, p.z]) }
  return g
}
const kotakDari = (g) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of g) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } return [x0, y0, x1, y1] }

// tutup melintang di s; atas = normal +y. t0..t1 sebagian = juring (titik sumbu ikut)
export function tutupLintang(B, s, atas, t0 = 0, t1 = TAU) {
  const penuh = t1 - t0 >= TAU - 1e-6
  const n = penuh ? 96 : Math.max(8, Math.round((96 * (t1 - t0)) / TAU))
  const t3 = [], dua = []
  for (let i = 0; i < (penuh ? n : n + 1); i++) { const p = B.pos(t0 + ((t1 - t0) * i) / n, s); t3.push(p); dua.push([p.x, p.z]) }
  if (!penuh) { const p = new THREE.Vector3(B.geser(s), B.y(s), 0); t3.push(p); dua.push([p.x, 0]) }
  return bidang(t3, dua, new THREE.Vector3(0, atas ? 1 : -1, 0), kotakDari(garisLintang(B, s)))
}
// garis tepi penampang membujur (bidang z = 0): sisi th = 0 naik, sisi th = PI turun
export function garisBujur(B, s0 = 0, s1 = 1, n = 80) {
  const g = [], p = v3()
  for (let i = 0; i <= n; i++) { B.pos(0, s0 + ((s1 - s0) * i) / n, p); g.push([p.x, p.y]) }
  for (let i = n; i >= 0; i--) { B.pos(Math.PI, s0 + ((s1 - s0) * i) / n, p); g.push([p.x, p.y]) }
  return g
}
// tutup membujur untuk belahan th 0..PI (badan di z >= 0, tutup menghadap -z)
export function tutupBujur(B, s0 = 0, s1 = 1) {
  const dua = garisBujur(B, s0, s1)
  const t3 = dua.map(([x, y]) => new THREE.Vector3(x, y, 0))
  return bidang(t3, dua, new THREE.Vector3(0, 0, -1), kotakDari(garisBujur(B)))
}

// ---------- kanvas ----------
function kanvas2(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
function teks(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping; return t }
const warna = (c) => new THREE.Color(c)
export const campur = (a, b, k) => '#' + warna(a).lerp(warna(b), klem(k)).getHexString()
const rgba = (c, a) => { const w = warna(c); return `rgba(${Math.round(w.r * 255)},${Math.round(w.g * 255)},${Math.round(w.b * 255)},${a})` }
const terang = (c, k) => (k > 0 ? campur(c, '#FFFFFF', k) : campur(c, '#000000', -k))

/* ---------- kulit ----------
   k: { warna, ujung?: [warna, v0, v1] (gradasi ke arah pucuk/pangkal), merona?: [{ warna, th, v, lebar, kuat }],
        variasi (0..1 bercak halus), pola: [{ jenis, ... }], kasar, kilap (clearcoat), beludru (sheen), tonjol (bumpScale) } */
export function lukisKulit(B, k) {
  const W = 512, H = 256
  // willReadFrequently: kanvas di memori biasa, supaya getImageData (pola sel) tidak lambat menunggu GPU
  const cv = kanvas2(W, H), x = cv.getContext('2d', { willReadFrequently: true })
  const bc = kanvas2(W, H), bx = bc.getContext('2d', { willReadFrequently: true })
  const rnd = acak(k.benih ?? JSON.stringify(k.warna) + (k.pola ?? []).length)
  const lingkar = (v) => Math.max(0.12, B.r(v) / B.R) // keliling relatif di v (bintik tidak gepeng di dekat ujung)
  x.fillStyle = k.warna; x.fillRect(0, 0, W, H)
  bx.fillStyle = '#808080'; bx.fillRect(0, 0, W, H)
  // titik lembut dengan bungkus keliling
  const gumpal = (ctx, px, py, rx, ry, c0, c1 = null) => {
    for (const dx of [-W, 0, W]) {
      if (px + dx + rx < 0 || px + dx - rx > W) continue
      ctx.save(); ctx.translate(px + dx, py); ctx.scale(1, ry / rx)
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx)
      g.addColorStop(0, c0); g.addColorStop(1, c1 ?? c0.replace(/[\d.]+\)$/, '0)'))
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore()
    }
  }
  const elips = (ctx, px, py, rx, ry, c, rot = 0) => {
    for (const dx of [-W, 0, W]) {
      if (px + dx + rx * 2 < 0 || px + dx - rx * 2 > W) continue
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(px + dx, py, Math.max(0.3, rx), Math.max(0.3, ry), rot, 0, TAU); ctx.fill()
    }
  }
  // tempat acak merata di permukaan (peluang sebanding keliling)
  const tempat = (v0 = 0, v1 = 1) => { for (let i = 0; i < 30; i++) { const v = v0 + rnd() * (v1 - v0); if (rnd() < lingkar(v)) return [rnd() * W, (1 - v) * H, v] } return [rnd() * W, H / 2, 0.5] }
  if (k.ujung) {
    const [c, v0, v1] = k.ujung
    const g = x.createLinearGradient(0, (1 - v0) * H, 0, (1 - v1) * H)
    g.addColorStop(0, rgba(c, 0)); g.addColorStop(1, rgba(c, 1))
    x.fillStyle = g; x.fillRect(0, 0, W, H)
  }
  if (k.variasi) {
    for (let i = 0; i < 70; i++) {
      const [px, py, v] = tempat()
      const rr = 18 + rnd() * 40
      gumpal(x, px, py, rr / lingkar(v) ** 0.5, rr, rgba(terang(k.warna, (rnd() - 0.5) * 0.5), k.variasi * 0.5))
    }
  }
  for (const m of k.merona ?? []) {
    const px = ((m.th ?? 0) / TAU) * W, py = (1 - (m.v ?? 0.55)) * H, l = (m.lebar ?? 0.35) * W
    for (let i = 0; i < 14; i++) gumpal(x, px + (rnd() - 0.5) * l * 0.8, py + (rnd() - 0.5) * H * 0.35, l * (0.35 + rnd() * 0.3), H * (0.25 + rnd() * 0.25), rgba(m.warna, (m.kuat ?? 0.8) * 0.35))
  }
  for (const p of k.pola ?? []) POLA_KULIT[p.jenis]?.({ x, bx, W, H, p, rnd, tempat, gumpal, elips, lingkar, B, k })
  const map = teks(cv), bump = teks(bc, false)
  const o = { map, bumpMap: bump, bumpScale: k.tonjol ?? 1.2, roughness: k.kasar ?? 0.5, metalness: 0 }
  let mat
  if (k.kilap || k.beludru) {
    mat = new THREE.MeshPhysicalMaterial(o)
    if (k.kilap) { mat.clearcoat = k.kilap; mat.clearcoatRoughness = 0.18 }
    if (k.beludru) { mat.sheen = k.beludru; mat.sheenRoughness = 0.55; mat.sheenColor = warna(terang(k.warna, 0.45)) }
  } else mat = new THREE.MeshStandardMaterial(o)
  if (k.sisi) mat.side = THREE.DoubleSide
  return mat
}

// voronoi berbungkus di kanvas kulit: memberi tiap piksel jarak ke titik terdekat (d1), kedua (d2), dan nomor sel
function voronoi(W, H, n, rnd, lingkar) {
  const pts = []
  while (pts.length < n) { const v = rnd(); if (rnd() < lingkar(v)) pts.push([rnd() * W, (1 - v) * H]) }
  // kisi bantu supaya cepat
  const sel = 32, gw = Math.ceil(W / sel), gh = Math.ceil(H / sel), kisi = Array.from({ length: gw * gh }, () => [])
  pts.forEach((p, i) => kisi[Math.min(gh - 1, Math.floor(p[1] / sel)) * gw + Math.min(gw - 1, Math.floor(p[0] / sel))].push(i))
  const D1 = new Float32Array(W * H), D2 = new Float32Array(W * H), ID = new Int32Array(W * H)
  const jangkau = Math.ceil(Math.sqrt((W * H) / n) * 2.2 / sel) + 1
  for (let y = 0; y < H; y++) {
    const l = lingkar(1 - y / H), gy = Math.floor(y / sel)
    for (let xx = 0; xx < W; xx++) {
      let d1 = 1e9, d2 = 1e9, id = 0
      const gx = Math.floor(xx / sel)
      const jx = Math.min(Math.ceil(gw / 2), Math.ceil(jangkau / Math.max(0.2, l)))
      for (let cy = Math.max(0, gy - jangkau); cy <= Math.min(gh - 1, gy + jangkau); cy++) {
        for (let cxx = gx - jx; cxx <= gx + jx; cxx++) {
          const cw = ((cxx % gw) + gw) % gw, geserX = cxx < 0 ? -W : cxx >= gw ? W : 0
          for (const i of kisi[cy * gw + cw]) {
            const dx = (pts[i][0] + geserX - xx) * l, dy = pts[i][1] - y
            const d = dx * dx + dy * dy
            if (d < d1) { d2 = d1; d1 = d; id = i } else if (d < d2) d2 = d
          }
        }
      }
      const k = y * W + xx
      D1[k] = Math.sqrt(d1); D2[k] = Math.sqrt(d2); ID[k] = id
    }
  }
  return { D1, D2, ID, pts }
}
// voronoi dihitung di setengah resolusi lalu diperbesar (4x lebih cepat, penting untuk HP)
function voronoiSetengah(W, H, n, rnd, lingkar) {
  const w = W >> 1, h = H >> 1
  const v = voronoi(w, h, n, rnd, lingkar)
  const D1 = new Float32Array(W * H), D2 = new Float32Array(W * H), ID = new Int32Array(W * H)
  for (let y = 0; y < H; y++) {
    const fy = Math.min(h - 1.001, Math.max(0, y / 2 - 0.25)), y0 = Math.floor(fy), ty = fy - y0, y1 = Math.min(h - 1, y0 + 1)
    for (let x = 0; x < W; x++) {
      const fx = x / 2 - 0.25, x0 = Math.floor(fx), tx = fx - x0
      const a0 = ((x0 % w) + w) % w, a1 = (a0 + 1) % w
      const k00 = y0 * w + a0, k01 = y0 * w + a1, k10 = y1 * w + a0, k11 = y1 * w + a1
      const bl = (A) => ((A[k00] * (1 - tx) + A[k01] * tx) * (1 - ty) + (A[k10] * (1 - tx) + A[k11] * tx) * ty) * 2
      const k = y * W + x
      D1[k] = bl(v.D1); D2[k] = bl(v.D2); ID[k] = v.ID[ty < 0.5 ? (tx < 0.5 ? k00 : k01) : (tx < 0.5 ? k10 : k11)]
    }
  }
  return { D1, D2, ID }
}
// lukis sel voronoi: tepi berwarna, tengah sel menggembung (peta tonjolan)
function lukisSel(c, o) {
  const { x, bx, W, H, rnd, lingkar } = c
  const { n = 200, tepi = '#000', lebar = 2, tengah = null, titik = null, kubah = 1, isi = null } = o
  const { D1, D2, ID } = voronoiSetengah(W, H, n, rnd, lingkar)
  const im = x.getImageData(0, 0, W, H), ib = bx.getImageData(0, 0, W, H)
  const ct = warna(tepi), cc = tengah ? warna(tengah) : null, cs = titik ? warna(titik) : null
  const ukur = Math.sqrt((W * H) / n) / 2
  const variasi = new Float32Array(n).map(() => (rnd() - 0.5) * 0.12)
  for (let k = 0; k < W * H; k++) {
    const e = D2[k] - D1[k], i = k * 4
    const di = klem(1 - D1[k] / ukur)
    let r = im.data[i], g = im.data[i + 1], b = im.data[i + 2]
    const vv = 1 + variasi[ID[k]]
    r *= vv; g *= vv; b *= vv
    if (cc) { const t = di * di * 0.8; r += (cc.r * 255 - r) * t; g += (cc.g * 255 - g) * t; b += (cc.b * 255 - b) * t }
    if (cs && D1[k] < ukur * 0.16) { r = cs.r * 255; g = cs.g * 255; b = cs.b * 255 }
    const te = klem(1 - e / lebar)
    r += (ct.r * 255 - r) * te; g += (ct.g * 255 - g) * te; b += (ct.b * 255 - b) * te
    im.data[i] = r; im.data[i + 1] = g; im.data[i + 2] = b
    const h = 128 + kubah * (di ** 0.6) * 90 - te * 60 - (cs && D1[k] < ukur * 0.16 ? 40 : 0)
    ib.data[i] = ib.data[i + 1] = ib.data[i + 2] = klem(h, 0, 255)
  }
  x.putImageData(im, 0, 0); bx.putImageData(ib, 0, 0)
  isi?.()
}

const POLA_KULIT = {
  // pori halus (jeruk, lemon)
  pori: (c) => {
    const { p, tempat, elips, x, bx, rnd, lingkar } = c
    for (let i = 0; i < (p.n ?? 2600); i++) {
      const [px, py, v] = tempat(); const r = (p.ukuran ?? 1.3) * (0.6 + rnd() * 0.7)
      elips(x, px, py, r / lingkar(v), r, rgba(p.warna ?? '#000', 0.12 + rnd() * 0.12))
      elips(bx, px, py, r / lingkar(v), r, 'rgba(40,40,40,0.55)')
    }
  },
  // bintik lentisel (pir, mangga, apel, jambu, sawo)
  bintik: (c) => {
    const { p, tempat, elips, x, bx, rnd, lingkar } = c
    for (let i = 0; i < (p.n ?? 400); i++) {
      const [px, py, v] = tempat(p.v0, p.v1); const r = (p.ukuran ?? 1.6) * (0.5 + rnd())
      elips(x, px, py, r / lingkar(v), r, rgba(p.warna ?? '#F4E3A0', p.kuat ?? 0.7))
      elips(bx, px, py, r / lingkar(v), r, p.cekung ? 'rgba(60,60,60,0.6)' : 'rgba(200,200,200,0.5)')
    }
  },
  // noda besar tak beraturan (pisang raja, mengkudu, kecapi)
  noda: (c) => {
    const { p, tempat, gumpal, x, rnd, lingkar } = c
    for (let i = 0; i < (p.n ?? 40); i++) {
      const [px, py, v] = tempat(p.v0, p.v1); const r = (p.ukuran ?? 5) * (0.5 + rnd())
      gumpal(x, px, py, r / lingkar(v), r * (0.7 + rnd() * 0.6), rgba(p.warna ?? '#5A3A1A', p.kuat ?? 0.85), rgba(p.warna ?? '#5A3A1A', 0))
    }
  },
  // gores memanjang (apel, kurma, belimbing wuluh, kelapa)
  gores: (c) => {
    const { p, x, bx, W, H, rnd } = c
    for (let i = 0; i < (p.n ?? 120); i++) {
      const px = rnd() * W, v0 = (p.v0 ?? 0.1) + rnd() * 0.3, v1 = Math.min(p.v1 ?? 0.95, v0 + 0.2 + rnd() * 0.5)
      for (const [ctx, c2, a] of [[x, p.warna ?? '#F2C14E', (p.kuat ?? 0.25) * (0.4 + rnd())], [bx, '#606060', 0.4]]) {
        ctx.strokeStyle = rgba(c2, Math.min(1, a)); ctx.lineWidth = (p.lebar ?? 2) * (0.5 + rnd())
        ctx.beginPath(); let xx = px; ctx.moveTo(xx, (1 - v0) * H)
        for (let v = v0; v <= v1; v += 0.04) { xx += (rnd() - 0.5) * (p.liuk ?? 3); ctx.lineTo(xx, (1 - v) * H) }
        ctx.stroke()
      }
    }
  },
  // belang semangka: pita bergerigi dari pangkal ke pucuk
  belang: (c) => {
    const { p, x, bx, W, H, rnd } = c
    const n = p.n ?? 14
    for (let k = 0; k < n; k++) {
      const x0 = ((k + 0.5) / n) * W, lb = (W / n) * (p.lebar ?? 0.45)
      for (const [ctx, cc] of [[x, p.warna ?? '#1E4A1A'], [bx, '#707070']]) {
        ctx.fillStyle = cc; ctx.beginPath()
        const kiri = [], kanan = []
        for (let v = 0; v <= 1.0001; v += 0.025) {
          const tb = lb * (0.55 + 0.45 * Math.sin(Math.PI * v)) * (0.7 + rnd() * 0.6)
          const ox = Math.sin(v * 9 + k) * lb * 0.35
          kiri.push([x0 + ox - tb / 2, (1 - v) * H]); kanan.push([x0 + ox + tb / 2, (1 - v) * H])
        }
        ;[...kiri, ...kanan.reverse()].forEach(([a, b2], i) => (i ? ctx.lineTo(a, b2) : ctx.moveTo(a, b2)))
        ctx.closePath(); ctx.fill()
      }
    }
  },
  // garis tipis memanjang (timun suri, carica, belimbing wuluh)
  garis: (c) => {
    const { p, x, W, H } = c
    const n = p.n ?? 10
    for (let k = 0; k < n; k++) {
      const x0 = ((k + (p.fase ?? 0)) / n) * W
      const g = x.createLinearGradient(x0 - W / n / 2, 0, x0 + W / n / 2, 0)
      g.addColorStop(0, rgba(p.warna, 0)); g.addColorStop(0.5, rgba(p.warna, p.kuat ?? 0.5)); g.addColorStop(1, rgba(p.warna, 0))
      x.fillStyle = g; x.fillRect(x0 - W / n / 2, 0, W / n, H)
    }
  },
  // jaring timbul (melon, blewah)
  jaring: (c) => lukisSel(c, { n: c.p.n ?? 260, tepi: c.p.warna ?? '#E8DDB0', lebar: c.p.lebar ?? 3, kubah: -0.6 }),
  // sel bersegi (sukun, srikaya, leci, nanas, buah nona, mengkudu)
  sel: (c) => lukisSel(c, { n: c.p.n ?? 180, tepi: c.p.warna ?? '#3A4A1A', lebar: c.p.lebar ?? 2.2, tengah: c.p.tengah, titik: c.p.titik, kubah: c.p.kubah ?? 1 }),
  // sisik salak: baris sisik segitiga yang menghadap ke pangkal
  sisik: (c) => {
    const { p, x, bx, W, H, rnd, lingkar } = c
    const baris = p.baris ?? 22
    for (let j = baris; j >= 0; j--) {
      const v = j / baris, l = lingkar(v), py = (1 - v) * H
      const nb = Math.max(4, Math.round((p.kolom ?? 34) * l)), lb = W / nb
      for (let i = 0; i < nb; i++) {
        const px = (i + (j % 2) * 0.5) * lb + (rnd() - 0.5) * 3, tg = (H / baris) * 1.6
        for (const [ctx, isi, tepi] of [[x, terang(p.warna ?? c.k.warna, (rnd() - 0.5) * 0.25), p.tepi ?? '#1E0E06'], [bx, '#9A9A9A', '#303030']]) {
          ctx.fillStyle = isi; ctx.strokeStyle = tepi; ctx.lineWidth = 1.4
          ctx.beginPath(); ctx.moveTo(px - lb * 0.55, py - tg * 0.25); ctx.quadraticCurveTo(px, py - tg * 0.45, px + lb * 0.55, py - tg * 0.25); ctx.lineTo(px, py + tg * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke()
        }
        x.fillStyle = rgba(p.ujung ?? '#C9A07A', 0.8); x.beginPath(); x.arc(px, py + tg * 0.45, 1.2, 0, TAU); x.fill()
      }
    }
  },
  // lapisan tepung/lilin keputihan (plum, bluberi, anggur)
  tepung: (c) => {
    const { p, gumpal, tempat, x, rnd, lingkar } = c
    x.fillStyle = rgba(p.warna ?? '#C8C8E8', (p.kuat ?? 0.35) * 0.45); x.fillRect(0, 0, c.W, c.H) // selapis tipis merata
    for (let i = 0; i < (p.n ?? 400); i++) { const [px, py, v] = tempat(); const r = 3 + rnd() * 9; gumpal(x, px, py, r / lingkar(v), r, rgba(p.warna ?? '#C8C8E8', (p.kuat ?? 0.35) * 0.6 * rnd())) }
  },
  // keriput (kurma, markisa tua): garis berliku gelap di peta warna dan tonjolan
  keriput: (c) => {
    const { p, x, bx, W, H, rnd } = c
    for (let i = 0; i < (p.n ?? 70); i++) {
      let px = rnd() * W, py = rnd() * H, a = (p.arah ?? Math.PI / 2) + (rnd() - 0.5) * 1.2
      const len = 20 + rnd() * 60
      for (const [ctx, cc, lw] of [[x, rgba(p.warna ?? '#2A1408', 0.5), 1.6], [bx, 'rgba(30,30,30,0.8)', 3]]) {
        ctx.strokeStyle = cc; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(px, py)
        let qx = px, qy = py, aa = a
        for (let s = 0; s < len; s += 4) { aa += (rnd() - 0.5) * 0.6; qx += Math.cos(aa) * 4; qy += Math.sin(aa) * 4; ctx.lineTo(qx, qy) }
        ctx.stroke()
      }
      px += 1; py += 1
    }
  },
  // bulu halus (persik, kiwi, bisbul, kecapi): serat sangat kecil
  bulu: (c) => {
    const { p, x, bx, W, H, rnd } = c
    for (let i = 0; i < (p.n ?? 5000); i++) {
      const px = rnd() * W, py = rnd() * H, a = rnd() * TAU, l = (p.panjang ?? 3) * (0.5 + rnd())
      x.strokeStyle = rgba(rnd() < 0.5 ? (p.warna ?? '#FFFFFF') : '#000000', 0.12); x.lineWidth = 1
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke()
      bx.strokeStyle = 'rgba(170,170,170,0.3)'; bx.beginPath(); bx.moveTo(px, py); bx.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); bx.stroke()
    }
  },
  // pita melingkar (mis. ujung pisang hitam, cincin warna)
  pita: (c) => {
    const { p, x, W, H } = c
    const g = x.createLinearGradient(0, (1 - p.v0) * H, 0, (1 - p.v1) * H)
    g.addColorStop(0, rgba(p.warna, 0)); g.addColorStop(0.5, rgba(p.warna, p.kuat ?? 1)); g.addColorStop(1, rgba(p.warna, 0))
    x.fillStyle = g; x.fillRect(0, Math.min(1 - p.v0, 1 - p.v1) * H, W, Math.abs(p.v1 - p.v0) * H)
  },
}

/* ---------- isi (bidang belahan) ----------
   arah: 'bujur' (sepanjang sumbu, garis = [x, y]) atau 'lintang' (penampang, garis = [x, z]).
   isi: { kulit: tebal kulit (satuan model), warnaKulit, daging: [tepi, tengah], pola: [{ jenis, ... }] } */
export function lukisIsi(arah, garis, isi, benih = 'isi') {
  const [x0, y0, x1, y1] = kotakDari(garis)
  const dx = x1 - x0, dy = y1 - y0
  const S = 512 / Math.max(dx, dy)
  const W = Math.max(64, Math.round(dx * S)), H = Math.max(64, Math.round(dy * S))
  const cv = kanvas2(W, H), x = cv.getContext('2d')
  x.setTransform(S, 0, 0, -S, -x0 * S, H + y0 * S)
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = dx / 2, ry = dy / 2
  const rnd = acak(benih)
  const jalur = (g, k = 1, kx = k, ky = k, ox = cx, oy = cy) => { x.beginPath(); g.forEach(([a, b], i) => { const px = ox + (a - ox) * kx, py = oy + (b - oy) * ky; if (i) x.lineTo(px, py); else x.moveTo(px, py) }); x.closePath() }
  const t = isi.kulit ?? 0.02
  x.fillStyle = isi.warnaKulit ?? '#3A6A1A'; jalur(garis); x.fill()
  const kx = 1 - t / rx, ky = 1 - t / ry
  const [d0, d1] = isi.daging ?? ['#FFF6DA', '#FFFBEA']
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry))
  g.addColorStop(0, d1); g.addColorStop(0.75, d0); g.addColorStop(1, campur(d0, isi.warnaKulit ?? d0, 0.25))
  x.fillStyle = g; jalur(garis, 1, kx, ky); x.fill()
  if (isi.lapis) { x.fillStyle = isi.lapis[0]; jalur(garis, 1, kx - isi.lapis[1] / rx, ky - isi.lapis[1] / ry); x.fill() } // lapisan kedua (mis. daging putih jeruk bali, albedo)
  const c = { x, arah, garis, cx, cy, rx: rx * kx, ry: ry * ky, rnd, jalur, S, isi }
  for (const p of isi.pola ?? []) POLA_ISI[p.jenis]?.(c, p)
  const map = teks(cv)
  // pantulan ruangan dikurangi supaya warna daging tidak pucat tersapu cahaya
  return new THREE.MeshStandardMaterial({ map, roughness: isi.kasar ?? 0.55, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.45, color: '#D6D6D6' })
}

// biji kecil berbentuk tetes
function biji(x, px, py, r, rot, warnaB, kilau = true, ry = 1.6) {
  x.save(); x.translate(px, py); x.rotate(rot)
  x.fillStyle = warnaB; x.beginPath(); x.ellipse(0, 0, r, r * ry, 0, 0, TAU); x.fill()
  if (kilau) { x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.ellipse(-r * 0.3, r * 0.4, r * 0.3, r * 0.5, 0, 0, TAU); x.fill() }
  x.restore()
}

const POLA_ISI = {
  // tengah lebih terang/berbeda warna (elips)
  inti: (c, p) => {
    const { x, cx, cy, rx, ry } = c
    const g = x.createRadialGradient(cx, cy + (p.dy ?? 0) * ry, 0, cx, cy + (p.dy ?? 0) * ry, Math.max(rx * p.r, ry * p.r * (p.ry ?? 1)))
    g.addColorStop(0, rgba(p.warna, p.kuat ?? 0.8)); g.addColorStop(0.7, rgba(p.warna, (p.kuat ?? 0.8) * 0.6)); g.addColorStop(1, rgba(p.warna, 0))
    x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy + (p.dy ?? 0) * ry, rx * p.r, ry * p.r * (p.ry ?? 1), 0, 0, TAU); x.fill()
  },
  // inti apel/pir: bujur = garis pembuluh + 2 biji, lintang = bintang 5 ruang biji
  apel: (c, p) => {
    const { x, cx, cy, rx, ry, arah, rnd } = c
    const lw = Math.min(rx, ry) * 0.02
    if (arah === 'bujur') {
      x.strokeStyle = rgba(p.garis ?? '#E8D9A0', 0.9); x.lineWidth = lw
      for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(cx, cy + ry * 0.95); x.bezierCurveTo(cx + sg * rx * 0.55, cy + ry * 0.3, cx + sg * rx * 0.5, cy - ry * 0.4, cx, cy - ry * 0.95); x.stroke() }
      x.fillStyle = rgba(p.garis ?? '#E8D9A0', 0.6); x.beginPath(); x.ellipse(cx, cy + ry * 0.05, rx * 0.2, ry * 0.3, 0, 0, TAU); x.fill()
      for (const sg of [-1, 1]) biji(x, cx + sg * rx * 0.09, cy + ry * 0.05, rx * 0.06, sg * 0.25, p.biji ?? '#4A2A12')
    } else {
      x.strokeStyle = rgba(p.garis ?? '#E8D9A0', 0.9); x.lineWidth = lw
      x.beginPath(); for (let i = 0; i <= 10; i++) { const a = (i / 10) * TAU + Math.PI / 2, r = (i % 2 ? 0.12 : 0.32) * rx; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) } x.stroke()
      x.beginPath(); x.arc(cx, cy, rx * 0.55, 0, TAU); x.stroke()
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + Math.PI / 2; if (rnd() < 0.8) biji(x, cx + Math.cos(a) * rx * 0.2, cy + Math.sin(a) * rx * 0.2, rx * 0.045, a + Math.PI / 2, p.biji ?? '#4A2A12') }
    }
  },
  // rongga berisi biji (pepaya, melon, blewah, carica, timun suri)
  rongga: (c, p) => {
    const { x, cx, cy, rx, ry, arah, rnd, jalur, garis } = c
    const bx = rx * (p.r ?? 0.45), by = arah === 'bujur' ? ry * (p.ry ?? 0.7) : ry * (p.r ?? 0.45)
    x.fillStyle = p.warna ?? '#E8A050'
    if (arah === 'lintang' && p.n) { // rongga bersudut (pepaya 5)
      x.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU, r = 1 - 0.25 * Math.abs(Math.cos((p.n * a) / 2)); x.lineTo(cx + Math.cos(a) * bx * r, cy + Math.sin(a) * by * r) } x.fill()
    } else if (p.ikut) { jalur(garis, 1, bx / rx * 0.95, by / ry * 0.95); x.fill() }
    else { x.beginPath(); x.ellipse(cx, cy + (p.dy ?? 0) * ry, bx, by, 0, 0, TAU); x.fill() }
    const n = p.biji ?? 60
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, d = p.tepi ? 0.7 + rnd() * 0.28 : Math.sqrt(rnd()) * 0.85
      biji(x, cx + Math.cos(a) * bx * d, cy + (p.dy ?? 0) * ry + Math.sin(a) * by * d, Math.min(bx, by) * (p.ukuran ?? 0.09), a + Math.PI / 2, rnd() < 0.5 ? p.warnaBiji ?? '#1A1A1A' : terang(p.warnaBiji ?? '#1A1A1A', 0.15), true, p.lonjong ?? 1.2)
    }
  },
  // satu biji besar (alpukat, mangga, persik, rambutan, salak ...)
  biji: (c, p) => {
    const { x, cx, cy, rx, ry, arah, rnd } = c
    const sx = rx * (p.r ?? 0.4), sy = (arah === 'bujur' ? ry * (p.ry ?? p.r ?? 0.4) : rx * (p.rz ?? p.r ?? 0.4))
    const oy = (p.dy ?? 0) * ry
    if (p.lingkar) { // rona daging di sekitar biji (persik merah)
      const g = x.createRadialGradient(cx, cy + oy, Math.min(sx, sy) * 0.8, cx, cy + oy, Math.max(sx, sy) * 1.8)
      g.addColorStop(0, rgba(p.lingkar, 0.9)); g.addColorStop(1, rgba(p.lingkar, 0))
      x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy + oy, sx * 1.8, sy * 1.8, 0, 0, TAU); x.fill()
    }
    if (p.selaput) { x.fillStyle = p.selaput; x.beginPath(); x.ellipse(cx, cy + oy, sx * 1.12, sy * 1.08, 0, 0, TAU); x.fill() }
    const g = x.createRadialGradient(cx - sx * 0.3, cy + oy + sy * 0.3, 0, cx, cy + oy, Math.max(sx, sy))
    g.addColorStop(0, terang(p.warna, 0.25)); g.addColorStop(1, terang(p.warna, -0.15))
    x.fillStyle = g; x.beginPath()
    if (p.runcing) { x.moveTo(cx, cy + oy + sy); x.bezierCurveTo(cx + sx * 1.3, cy + oy + sy * 0.4, cx + sx * 0.9, cy + oy - sy, cx, cy + oy - sy); x.bezierCurveTo(cx - sx * 0.9, cy + oy - sy, cx - sx * 1.3, cy + oy + sy * 0.4, cx, cy + oy + sy) } else x.ellipse(cx, cy + oy, sx, sy, 0, 0, TAU)
    x.fill()
    if (p.tekstur === 'keriput' || p.tekstur === 'serat' || p.tekstur === 'marmer') {
      x.save(); x.clip()
      x.strokeStyle = rgba(p.tekstur === 'marmer' ? (p.warna2 ?? '#F0E0C0') : '#000000', p.tekstur === 'marmer' ? 0.7 : 0.35); x.lineWidth = Math.min(sx, sy) * 0.06
      for (let i = 0; i < 40; i++) { x.beginPath(); let qx = cx + (rnd() - 0.5) * sx * 2, qy = cy + oy + (rnd() - 0.5) * sy * 2; x.moveTo(qx, qy); for (let k = 0; k < 6; k++) { qx += (rnd() - 0.5) * sx * 0.4; qy += (rnd() - 0.5) * sy * 0.4; x.lineTo(qx, qy) } x.stroke() }
      x.restore()
    }
    if (p.kilau !== false) { x.fillStyle = 'rgba(255,255,255,0.25)'; x.beginPath(); x.ellipse(cx - sx * 0.35, cy + oy + sy * 0.35, sx * 0.25, sy * 0.25, 0, 0, TAU); x.fill() }
  },
  // beberapa biji di tengah/tersusun (sawo, kepel, bisbul, rukem)
  bijiBanyak: (c, p) => {
    const { x, cx, cy, rx, ry, arah } = c
    const n = p.n ?? 4
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.4
      const d = (p.d ?? 0.35)
      const px = cx + Math.cos(a) * rx * d, py = cy + Math.sin(a) * (arah === 'bujur' ? ry : rx) * d * (arah === 'bujur' ? 0.6 : 1)
      biji(x, px, py, Math.min(rx, ry) * (p.r ?? 0.12), a + (arah === 'bujur' ? 0 : Math.PI / 2), p.warna ?? '#2A1A10', true, p.lonjong ?? 1.7)
    }
  },
  // biji kecil tersebar (buah naga, sirsak, jambu biji, ara)
  tersebar: (c, p) => {
    const { x, cx, cy, rx, ry, rnd } = c
    for (let i = 0; i < (p.n ?? 300); i++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * (p.r ?? 0.85)
      const r = Math.min(rx, ry) * (p.ukuran ?? 0.012) * (0.7 + rnd() * 0.6)
      biji(x, cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, r, rnd() * TAU, p.warna ?? '#111111', p.kilau ?? (p.ukuran ?? 0.012) > 0.025, p.lonjong ?? 1.4)
    }
  },
  // kiwi: inti putih, garis memancar, cincin biji hitam
  kiwi: (c, p) => {
    const { x, cx, cy, rx, ry, rnd } = c
    const ir = p.inti ?? 0.22
    x.lineWidth = Math.min(rx, ry) * 0.008
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * TAU + rnd() * 0.03
      x.strokeStyle = rgba('#E8F4B0', 0.35); x.beginPath(); x.moveTo(cx + Math.cos(a) * rx * ir, cy + Math.sin(a) * ry * ir); x.lineTo(cx + Math.cos(a) * rx * 0.85, cy + Math.sin(a) * ry * 0.85); x.stroke()
    }
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry) * ir * 1.3)
    g.addColorStop(0, '#FBFBE8'); g.addColorStop(0.75, '#F2F0C8'); g.addColorStop(1, rgba('#F2F0C8', 0))
    x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rx * ir * 1.3, ry * ir * 1.3, 0, 0, TAU); x.fill()
    for (let i = 0; i < 110; i++) {
      const a = rnd() * TAU, d = ir * 1.15 + rnd() * 0.12
      biji(x, cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, Math.min(rx, ry) * 0.018, a + Math.PI / 2, '#1A1008', false, 1.8)
    }
  },
  // segmen jeruk/manggis/duku: juring dengan selaput, kantong sari
  segmen: (c, p) => {
    const { x, cx, cy, rx, ry, arah, rnd } = c
    const n = p.n ?? 10, sel = p.selaput ?? '#FFF4D8', w = p.warna
    if (arah === 'lintang') {
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU + 0.03, a1 = ((i + 1) / n) * TAU - 0.03
        x.fillStyle = w ?? 'rgba(0,0,0,0)'; x.strokeStyle = sel; x.lineWidth = Math.min(rx, ry) * 0.025
        x.beginPath(); x.moveTo(cx + Math.cos((a0 + a1) / 2) * rx * 0.08, cy + Math.sin((a0 + a1) / 2) * ry * 0.08)
        for (let k = 0; k <= 12; k++) { const a = a0 + ((a1 - a0) * k) / 12; x.lineTo(cx + Math.cos(a) * rx * 0.96, cy + Math.sin(a) * ry * 0.96) }
        x.closePath(); if (w) x.fill(); x.stroke()
        if (p.kantong !== false) for (let k = 0; k < 26; k++) {
          const a = a0 + rnd() * (a1 - a0), d = 0.18 + rnd() * 0.72
          x.save(); x.translate(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d); x.rotate(a)
          x.fillStyle = rgba('#FFFFFF', 0.22); x.beginPath(); x.ellipse(0, 0, Math.min(rx, ry) * 0.06, Math.min(rx, ry) * 0.012, 0, 0, TAU); x.fill(); x.restore()
        }
        if (p.biji && rnd() < p.biji) biji(x, cx + Math.cos((a0 + a1) / 2) * rx * 0.3, cy + Math.sin((a0 + a1) / 2) * ry * 0.3, Math.min(rx, ry) * 0.04, (a0 + a1) / 2 + Math.PI / 2, p.warnaBiji ?? '#F2E8C0', true)
      }
      x.fillStyle = sel; x.beginPath(); x.ellipse(cx, cy, rx * 0.09, ry * 0.09, 0, 0, TAU); x.fill()
    } else {
      x.strokeStyle = sel; x.lineWidth = Math.min(rx, ry) * 0.025
      for (let i = 1; i < (p.nb ?? 4); i++) {
        const k = -1 + (2 * i) / (p.nb ?? 4)
        x.beginPath(); x.moveTo(cx, cy + ry * 0.96); x.quadraticCurveTo(cx + k * rx * 1.9, cy, cx, cy - ry * 0.96); x.stroke()
      }
      if (p.kantong !== false) for (let k = 0; k < 160; k++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 0.9; x.fillStyle = rgba('#FFFFFF', 0.18); x.beginPath(); x.ellipse(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, Math.min(rx, ry) * 0.012, Math.min(rx, ry) * 0.05, 0, 0, TAU); x.fill() }
    }
  },
  // ruang biji (tomat, terong belanda): ruang berisi jeli dan biji
  ruang: (c, p) => {
    const { x, cx, cy, rx, ry, arah, rnd } = c
    const n = arah === 'lintang' ? p.n ?? 3 : 2
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (arah === 'lintang' ? 0.5 : 0)
      const px = cx + Math.cos(a) * rx * 0.42, py = cy + Math.sin(a) * (arah === 'lintang' ? rx : ry * 0.3) * 0.42
      const ex = rx * (arah === 'lintang' ? 0.3 : 0.3), ey = arah === 'lintang' ? rx * 0.26 : ry * 0.45
      x.save(); x.translate(px, py); x.rotate(arah === 'lintang' ? a : 0)
      x.fillStyle = p.jeli ?? 'rgba(240,120,90,0.9)'; x.beginPath(); x.ellipse(0, 0, ex, ey, 0, 0, TAU); x.fill()
      for (let k = 0; k < (p.biji ?? 14); k++) biji(x, (rnd() - 0.5) * ex * 1.2, (rnd() - 0.5) * ey * 1.4, Math.min(rx, ry) * 0.03, rnd() * TAU, p.warnaBiji ?? '#F4E2A0', true, 1.4)
      x.restore()
    }
    if (p.tengah) { x.fillStyle = p.tengah; x.beginPath(); x.ellipse(cx, cy, rx * 0.14, (arah === 'lintang' ? rx : ry) * 0.14, 0, 0, TAU); x.fill() }
  },
  // bintang di tengah (belimbing, kenitu, kesemek)
  bintang: (c, p) => {
    const { x, cx, cy, rx, ry, jalur, garis, rnd } = c
    if (p.ikut) { x.fillStyle = p.warna; jalur(garis, 1, p.r ?? 0.3, p.r ?? 0.3); x.fill() } else {
      const n = p.n ?? 5
      x.fillStyle = p.warna; x.beginPath()
      for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * TAU, r = (i % 2 ? 0.1 : p.r ?? 0.5); x.lineTo(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r) }
      x.fill()
    }
    if (p.biji) for (let i = 0; i < (p.n ?? 5); i++) { const a = (i / (p.n ?? 5)) * TAU + (p.fase ?? 0); if (rnd() < 0.8) biji(x, cx + Math.cos(a) * rx * 0.2, cy + Math.sin(a) * ry * 0.2, Math.min(rx, ry) * 0.04, a + Math.PI / 2, p.biji, true, 1.5) }
  },
  // delima: biji merah berkilau dalam ruang berselaput
  butir: (c, p) => {
    const { x, cx, cy, rx, ry, rnd } = c
    x.strokeStyle = p.selaput ?? '#FFF0C8'; x.lineWidth = Math.min(rx, ry) * 0.04
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + rnd() * 0.3; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a + 0.3) * rx * 0.5, cy + Math.sin(a + 0.3) * ry * 0.5, cx + Math.cos(a) * rx * 0.95, cy + Math.sin(a) * ry * 0.95); x.stroke() }
    for (let i = 0; i < (p.n ?? 150); i++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * 0.88, r = Math.min(rx, ry) * 0.08
      const px = cx + Math.cos(a) * rx * d, py = cy + Math.sin(a) * ry * d
      const g = x.createRadialGradient(px - r * 0.3, py + r * 0.3, 0, px, py, r)
      g.addColorStop(0, terang(p.warna ?? '#D41A3A', 0.45)); g.addColorStop(0.6, p.warna ?? '#D41A3A'); g.addColorStop(1, terang(p.warna ?? '#D41A3A', -0.35))
      x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill()
    }
  },
  // pongge/ulas: daging berbentuk umbi tersusun (nangka, cempedak, durian, lai)
  ulas: (c, p) => {
    const { x, cx, cy, rx, ry, arah } = c
    const n = p.n ?? 10
    for (let i = 0; i < n; i++) {
      let px, py, ex, ey, rot
      if (arah === 'lintang') { const a = (i / n) * TAU; px = cx + Math.cos(a) * rx * 0.6; py = cy + Math.sin(a) * ry * 0.6; ex = rx * 0.26; ey = rx * 0.14; rot = a }
      else { const k = (i % (n / 2)) / (n / 2 - 1 || 1), sg = i < n / 2 ? -1 : 1; px = cx + sg * rx * 0.55; py = cy - ry * 0.75 + k * ry * 1.5; ex = rx * 0.3; ey = ry * (1.5 / n) * 0.9; rot = sg * 0.2 }
      x.save(); x.translate(px, py); x.rotate(rot)
      const g = x.createRadialGradient(-ex * 0.2, ey * 0.2, 0, 0, 0, Math.max(ex, ey))
      g.addColorStop(0, terang(p.warna, 0.3)); g.addColorStop(1, p.warna)
      x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, ex, ey, 0, 0, TAU); x.fill()
      if (p.biji) { x.fillStyle = p.biji; x.beginPath(); x.ellipse(0, 0, ex * 0.4, ey * 0.45, 0, 0, TAU); x.fill() }
      x.restore()
    }
    if (p.poros) { x.fillStyle = p.poros; x.beginPath(); x.ellipse(cx, cy, arah === 'lintang' ? rx * 0.18 : rx * 0.12, arah === 'lintang' ? ry * 0.18 : ry * 0.85, 0, 0, TAU); x.fill() }
  },
  // serat memancar dari tengah (pinang, kelapa muda, sukun)
  serat: (c, p) => {
    const { x, cx, cy, rx, ry, rnd } = c
    x.lineWidth = Math.min(rx, ry) * 0.006
    for (let i = 0; i < (p.n ?? 160); i++) { const a = rnd() * TAU, d0 = p.d0 ?? 0.3; x.strokeStyle = rgba(p.warna ?? '#A07040', 0.35); x.beginPath(); x.moveTo(cx + Math.cos(a) * rx * d0, cy + Math.sin(a) * ry * d0); x.lineTo(cx + Math.cos(a) * rx * 0.95, cy + Math.sin(a) * ry * 0.95); x.stroke() }
  },
  // biji berderet di sepanjang sumbu (asam jawa, polong)
  deretBiji: (c, p) => {
    const { x, cx, cy, rx, ry } = c
    const n = p.n ?? 5
    for (let i = 0; i < n; i++) {
      const py = cy - ry * (p.r ?? 0.75) + (i / Math.max(1, n - 1)) * ry * (p.r ?? 0.75) * 2
      biji(x, cx, py, rx * 0.5, Math.PI / 2, p.warna ?? '#3A1E0E', true, 0.32)
    }
  },
  // cincin sebidang (mis. daging kelapa putih, lapisan kulit dalam)
  cincin: (c, p) => {
    const { x, jalur, garis } = c
    x.fillStyle = p.warna; jalur(garis, 1, p.k, p.k); x.fill()
  },
}

// ---------- potongan ----------
export const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o }
export function utuh(B, kulit, nu = 72, nv = 56) { return mesh(permukaan(B, { nu, nv }), kulit) }
// belahan membujur: badan th 0..PI + tutup menghadap -z
export function belahBujur(B, kulit, isiMat) {
  const g = new THREE.Group()
  g.add(mesh(permukaan(B, { t0: 0, t1: Math.PI, nu: 40, nv: 56 }), kulit), mesh(tutupBujur(B), isiMat))
  return g
}
// belahan melintang: bagian bawah s 0..sc dengan tutup menghadap +y (atau bagian atas bila atas = true)
export function belahLintang(B, kulit, isiMat, sc = 0.5, atas = false) {
  const g = new THREE.Group()
  g.add(mesh(permukaan(B, { s0: atas ? sc : 0, s1: atas ? 1 : sc, nu: 72, nv: 30 }), kulit), mesh(tutupLintang(B, sc, !atas), isiMat))
  return g
}
// irisan: lempeng s0..s1, utuh (bundar) atau setengah (t 0..PI) dengan bidang potong membujur
export function iris(B, kulit, isiL, s0, s1, setengah = false, isiB = isiL) {
  const g = new THREE.Group(), t1 = setengah ? Math.PI : TAU
  g.add(mesh(permukaan(B, { s0, s1, t1, nu: setengah ? 40 : 72, nv: 6 }), kulit), mesh(tutupLintang(B, s0, false, 0, t1), isiL), mesh(tutupLintang(B, s1, true, 0, t1), isiL))
  if (setengah) g.add(mesh(tutupBujur(B, s0, s1), isiB))
  return g
}
// cangkir kulit terbuka (manggis, rambutan, salak dikupas): kulit luar s 0..sc, dinding dalam, bibir
export function cangkir(B, kulit, dalam, sc = 0.6, tebal = 0.12) {
  const g = new THREE.Group()
  const luar = permukaan(B, { s1: sc, nu: 64, nv: 30 })
  const dlm = luar.clone(), p = dlm.attributes.position, yc = B.y(sc)
  for (let i = 0; i < p.count; i++) { const gx = B.geser(0.5); p.setXYZ(i, gx + (p.getX(i) - gx) * (1 - tebal), yc - (yc - p.getY(i)) * (1 - tebal), p.getZ(i) * (1 - tebal)) }
  const md = new THREE.MeshStandardMaterial({ color: dalam, roughness: 0.6, side: THREE.BackSide })
  g.add(mesh(luar, kulit), mesh(dlm, md))
  // bibir: cincin antara tepi luar dan dalam
  const n = 64, P = [], idx = [], q = v3()
  for (let i = 0; i <= n; i++) { B.pos((i / n) * TAU, sc, q); const gx = B.geser(0.5); P.push(q.x, q.y, q.z, gx + (q.x - gx) * (1 - tebal), q.y, q.z * (1 - tebal)) }
  for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
  const gb = new THREE.BufferGeometry(); gb.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gb.setIndex(idx); gb.computeVertexNormals()
  g.add(mesh(gb, new THREE.MeshStandardMaterial({ color: terang(dalam, 0.15), roughness: 0.6, side: THREE.DoubleSide })))
  return g
}

// ---------- hiasan ----------
// tangkai melengkung dari titik p ke arah atas
export function tangkai(p, o = {}) {
  const { panjang = 0.2, r = 0.018, warnaT = '#6B4A2A', miring = 0.4, arah = 0 } = o
  const pts = [new THREE.Vector3(0, -panjang * 0.15, 0), new THREE.Vector3(0, panjang * 0.4, 0), new THREE.Vector3(Math.cos(arah) * panjang * miring * 0.5, panjang * 0.8, Math.sin(arah) * panjang * miring * 0.5), new THREE.Vector3(Math.cos(arah) * panjang * miring, panjang, Math.sin(arah) * panjang * miring)]
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, r, 8, false)
  const m = mesh(g, bahan(warnaT, { kasar: 0.8 }))
  m.position.copy(p)
  const ujung = mesh(new THREE.SphereGeometry(r * 1.05, 8, 6), bahan(warnaT, { kasar: 0.8 })); ujung.position.copy(pts[3]); m.add(ujung)
  m.userData.ujung = pts[3].clone().add(p)
  return m
}

// tekstur daun: hijau bergradasi dengan tulang daun
const teksDaun = new Map()
function daunTeks(c) {
  if (!teksDaun.has(c)) {
    const cv = kanvas2(128, 256), x = cv.getContext('2d')
    const g = x.createLinearGradient(0, 0, 128, 0)
    g.addColorStop(0, terang(c, -0.15)); g.addColorStop(0.5, terang(c, 0.12)); g.addColorStop(1, terang(c, -0.15))
    x.fillStyle = g; x.fillRect(0, 0, 128, 256)
    x.strokeStyle = rgba(terang(c, 0.45), 0.9); x.lineWidth = 3; x.beginPath(); x.moveTo(64, 256); x.lineTo(64, 0); x.stroke()
    x.lineWidth = 1.5; x.strokeStyle = rgba(terang(c, 0.35), 0.6)
    for (let i = 1; i < 9; i++) { const y = 256 - i * 27; for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(64, y); x.quadraticCurveTo(64 + sg * 30, y - 14, 64 + sg * 60, y - 34); x.stroke() } }
    teksDaun.set(c, teks(cv))
  }
  return teksDaun.get(c)
}
// daun: pangkal di (0,0,0) memanjang ke +y, lipat = lekuk V di tulang daun, lengkung = melengkung ke -z (belakang)
export function daun(o = {}) {
  const { panjang = 0.5, lebar = 0.2, lipat = 0.25, lengkung = 0.25, warnaD = '#3E8A2E', runcing = 0.85, nu = 12, nv = 6, kilap = 0.45 } = o
  const P = [], U = [], idx = []
  for (let i = 0; i <= nu; i++) {
    const t = i / nu, w = lebar * Math.sin(Math.PI * Math.min(1, t ** runcing)) ** 0.8
    for (let j = 0; j <= nv; j++) {
      const k = -1 + (2 * j) / nv
      P.push(k * w, t * panjang, Math.abs(k) * w * lipat - lengkung * t * t * panjang); U.push(j / nv, t)
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1; idx.push(a, b, c, b, d, c) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx); g.computeVertexNormals()
  const kunci = `daun${warnaD}${kilap}`
  if (!teksDaun.has(kunci)) teksDaun.set(kunci, new THREE.MeshStandardMaterial({ map: daunTeks(warnaD), roughness: kilap, side: THREE.DoubleSide }))
  return mesh(g, teksDaun.get(kunci))
}
// kelopak: n daun kecil memancar dari titik p, menunduk menempel buah (turun = sudut dari atas)
export function kelopak(p, o = {}) {
  const { n = 5, panjang = 0.15, lebar = 0.06, turun = 1.9, warnaD = '#4E8A2A', lipat = 0.1, lengkung = -0.3, fase = 0, runcing = 0.85 } = o
  const g = new THREE.Group(); g.position.copy(p)
  for (let i = 0; i < n; i++) {
    const d = daun({ panjang, lebar, lipat, lengkung, warnaD, runcing, nu: 6, nv: 4 })
    const piv = new THREE.Group(); piv.rotation.y = (i / n) * TAU + fase
    d.rotation.x = turun
    piv.add(d); g.add(piv)
  }
  return g
}

// taburan bentuk kecil di permukaan (duri, rambut, butir, biji) dalam satu InstancedMesh
export function taburan(B, o) {
  const { n = 200, geo, mat, ukuran = [1, 1], s0 = 0.02, s1 = 0.98, benih = 'tabur', warna = null, rebah = 0, putar = true, rapat = 1 } = o
  const rnd = acak(benih)
  const daftar = []
  const p = v3(), q = v3(), up = new THREE.Vector3(0, 1, 0)
  for (let i = 0; i < n * 3 && daftar.length < n; i++) {
    const z = 1 - (2 * (i + 0.5)) / (n * rapat), s = Math.acos(klem(z, -1, 1)) / Math.PI
    const sb = 1 - s
    if (sb < s0 || sb > s1) continue
    const th = i * 2.39996323 + (rnd() - 0.5) * 0.15
    B.pos(th, sb, p); B.normal(th, sb, q)
    daftar.push([p.clone(), q.clone(), th, sb])
  }
  const im = new THREE.InstancedMesh(geo, mat, daftar.length)
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), q2 = new THREE.Quaternion(), sc = v3()
  daftar.forEach(([pp, nn, th, sb], i) => {
    // rebah: condong ke arah pucuk (rambut rambutan, sisik naga)
    const arah = nn.clone()
    if (rebah) { const t = new THREE.Vector3(0, 1, 0).sub(nn.clone().multiplyScalar(nn.y)).normalize(); arah.lerp(t, rebah).normalize() }
    qt.setFromUnitVectors(up, arah)
    if (putar) qt.multiply(q2.setFromAxisAngle(up, rnd() * TAU))
    const k = ukuran[0] + (ukuran[1] - ukuran[0]) * rnd(), kk = o.skala ? o.skala(sb, th) : 1
    sc.setScalar(k * kk)
    m4.compose(pp, qt, sc); im.setMatrixAt(i, m4)
    if (warna) im.setColorAt(i, new THREE.Color(warna[0]).lerp(new THREE.Color(warna[1]), rnd()))
  })
  im.castShadow = true; im.receiveShadow = true
  return im
}
// bentuk dasar untuk taburan (pangkal di y = 0)
export const bentukDuri = (r = 1, h = 2, seg = 5) => new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0)
export function bentukRambut(panjang = 1, r = 0.06, lentik = 0.45) {
  const kurva = new THREE.CatmullRomCurve3([v3().set(0, 0, 0), v3().set(0.05, panjang * 0.4, 0), v3().set(lentik * 0.5, panjang * 0.8, 0), v3().set(lentik, panjang, 0)])
  const g = new THREE.TubeGeometry(kurva, 8, r, 5, false)
  const pa = g.attributes.position
  for (let i = 0; i < pa.count; i++) { const k = 1 - 0.75 * klem(pa.getY(i) / panjang); const c = kurva.getPoint(klem(pa.getY(i) / panjang)); pa.setX(i, c.x + (pa.getX(i) - c.x) * k); pa.setZ(i, pa.getZ(i) * k) }
  g.computeVertexNormals()
  return g
}

// ---------- tata letak ----------
// berdirikan benda di alas (y min = 0)
export function alaskan(o) {
  o.updateMatrixWorld(true)
  const b = new THREE.Box3().setFromObject(o)
  o.position.y -= b.min.y
  return o
}
// susun benda berderet di sumbu x (kiri ke kanan), z = maju ke kamera. Tiap benda dibungkus supaya bisa digerakkan.
export function deret(benda, jarak = 0.12) {
  const g = new THREE.Group()
  const ukur = benda.map(({ o }) => { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); return b })
  const lebar = ukur.map((b, i) => (benda[i].putar ? Math.max(b.max.x - b.min.x, b.max.z - b.min.z) : b.max.x - b.min.x))
  const total = lebar.reduce((a, b) => a + b, 0) + jarak * (benda.length - 1)
  let x = -total / 2
  benda.forEach(({ o, z = 0, y = 0 }, i) => {
    const b = ukur[i]
    const w = new THREE.Group(); w.add(o)
    o.position.x -= (b.min.x + b.max.x) / 2; o.position.z -= (b.min.z + b.max.z) / 2; o.position.y -= b.min.y
    w.position.set(x + lebar[i] / 2, y, z)
    x += lebar[i] + jarak
    g.add(w)
  })
  return g
}
