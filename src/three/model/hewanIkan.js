import { THREE, bahan, grup, pipa } from './alat.js'
import { loft, profil, halus, fr, hidup, mesh, mataNyata, pasangMata, pembatas } from './loftLain.js'
import { panggungLain } from './panggungLain.js'

/* Resep 3D ikan dan hewan laut revisi 22 Des (menimpa model Quaternius): ikan mas, ikan badut, hiu, paus bungkuk,
   paus biru, lumba-lumba. Bentuk mengikuti hewan aslinya (riset di laporan): badan satu permukaan mulus (loft) di sepanjang
   tulang yang dibengkokkan tiap bingkai, jadi badan ikut meliuk, bukan hanya ekor. Ikan dan hiu meliuk ke samping
   (gelombang dari kepala ke ekor), paus dan lumba-lumba naik-turun. Sirip berupa jaring alas-ke-tepi: sirip ikan bertulang
   tipis tembus cahaya dengan garis jari-jari, sirip hiu/paus berdaging (dua lapis yang bertemu di tepi). Warna dan pola
   (sisik, pita, celah insang, alur tenggorokan) digambar di tekstur kanvas dalam ruang (u, e). Semua menghadap +X.
   Ikan buntal tetap memakai resep hewanLain.js (sudah realistis: kecil lalu mengembung). */

const sin = Math.sin, cos = Math.cos, PI = Math.PI
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const R = (buat, tempat, p = {}) => ({ buat, panggung: 'lain', tempat, tempatLain: panggungLain, ...p })

/* ---------- warna ---------- */
const rgb = (h) => { const c = new THREE.Color(h); return [c.r * 255, c.g * 255, c.b * 255] }
const mx = (a, b, k) => { k = klem(k); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] }
const hx = (a, b, k) => { const c = mx(rgb(a), rgb(b), k); return (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2]) }
// derau nilai sederhana (bintik kulit paus)
const hash = (x, y) => fr(sin(x * 127.1 + y * 311.7) * 43758.5453)
function derau(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1)
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
}

/* tekstur kulit di ruang (u, e, sisi): u 0 pangkal ekor .. 1 moncong, e -1 tengah perut .. 0 garis sisi .. 1 punggung,
   sisi +1 (+z) / -1. warna(u, e, s) -> [r, g, b] 0..255 per piksel; coret(ctx, X, Y) untuk garis tambahan. */
function teksKulit(W, H, warna) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const x = cv.getContext('2d')
  const img = x.createImageData(W, H), d = img.data
  for (let py = 0; py < H; py++) {
    const v = 1 - (py + 0.5) / H, s = v < 0.5 ? 1 : -1
    const e = s > 0 ? (v - 0.25) / 0.25 : (0.75 - v) / 0.25
    for (let px = 0; px < W; px++) {
      const c = warna((px + 0.5) / W, e, s), k = (py * W + px) * 4
      d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255
    }
  }
  x.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}
// tepi sisik (0..1): sisik berjajar menghadap ekor, baris berselang setengah
function sisik(u, e, nu, ne) {
  const b = (e + 1) * ne, row = Math.floor(b), a = u * nu + (row % 2) * 0.5
  const dd = Math.hypot((fr(a) - 1) * 1.15, fr(b) - 0.5)
  return { tepi: 1 - klem(Math.abs(dd - 0.62) / 0.09), dalam: klem(dd / 0.62) }
}

/* ---------- tekstur kecil bersama ---------- */
let _jari, _titik
function teksJari() { // garis jari-jari sirip (dikalikan warna titik)
  if (_jari) return _jari
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 8
  const x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 32, 8); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(14, 0, 4, 8)
  _jari = new THREE.CanvasTexture(cv); _jari.wrapS = _jari.wrapT = THREE.RepeatWrapping; _jari.colorSpace = THREE.SRGBColorSpace
  return _jari
}
function teksTitik() { // titik lembut untuk semburan air dan cipratan
  if (_titik) return _titik
  const cv = document.createElement('canvas'); cv.width = cv.height = 64
  const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = g; x.fillRect(0, 0, 64, 64)
  _titik = new THREE.CanvasTexture(cv)
  return _titik
}

/* ---------- rangka badan ---------- */
/* loft di sepanjang tulang x0 (pangkal ekor) .. x1 (moncong). atur(fn) membengkokkan tulang: fn(u) = simpangan
   (z untuk ikan, y untuk mamalia laut). tempel(u, ...anak) menempelkan bagian yang ikut bergeser dan berputar di titik u.
   kulit(u, a) = [0, y, z] titik permukaan pada sudut a (0 sisi +z, π/2 punggung, -π/2 perut). */
function rangka(x0, x1, kunci, mat, o = {}) {
  const N = o.n ?? 12, f = profil(kunci), vertikal = !!o.vertikal
  const titik = Array.from({ length: N }, (_, i) => [x0 + (i / (N - 1)) * (x1 - x0), 0, 0])
  const badan = loft(titik, f, mat, { ring: o.ring ?? 56, seg: o.seg ?? 28, geser: o.geser })
  badan.frustumCulled = false
  const g = grup(badan), tempel = []
  const X = (u) => x0 + u * (x1 - x0)
  return {
    badan, g, f, X,
    atur(fn) {
      for (let i = 0; i < N; i++) { const s = fn(i / (N - 1)); titik[i][1] = vertikal ? s : 0; titik[i][2] = vertikal ? 0 : s }
      badan.userData.bentuk(titik)
      for (const t of tempel) {
        const s = fn(t.u), a = Math.max(0, t.u - 0.02), b = Math.min(1, t.u + 0.02)
        const sl = (fn(b) - fn(a)) / ((b - a) * (x1 - x0))
        t.g.position.set(X(t.u), vertikal ? s : 0, vertikal ? 0 : s)
        if (vertikal) t.g.rotation.z = Math.atan(sl); else t.g.rotation.y = -Math.atan(sl)
      }
    },
    tempel(u, ...anak) { const t = { u, g: grup(...anak) }; t.g.position.x = X(u); tempel.push(t); g.add(t.g); return t.g },
    kulit(u, a, masuk = 0) {
      const [w, h, dy, ex, bw] = f(u), c = cos(a), s = sin(a)
      let Y = Math.sign(s) * Math.abs(s) ** (2 / ex) * h
      if (Y < 0) Y *= bw
      return [0, Y * (1 - masuk) + dy, Math.sign(c) * Math.abs(c) ** (2 / ex) * w * (1 - masuk)]
    },
    // tinggi punggung relatif terhadap titik tempel uRef (untuk alas sirip punggung yang panjang)
    alas(u, uRef, a = PI / 2, masuk = 0.04) { const p = this.kulit(u, a, masuk); return [X(u) - X(uRef), p[1]] },
  }
}

/* ---------- sirip ---------- */
/* jaring antara garis alas (titik pertama -> terakhir) dan tepi (titik 2D dari alas depan memutar ke alas belakang) di
   bidang XY. o.tebal: setengah tebal di alas (sirip berdaging, dua lapis bertemu di tepi); tanpa itu selembar tipis bergaris
   jari-jari, boleh tembus cahaya (o.buram). o.warna(f, s, lapis) -> warna, f 0 alas .. 1 tepi, s 0..1 sepanjang tepi.
   mesh.userData.lentur(fn(f, s)) menekuk sirip ke arah Z (sirip ekor dan punggung yang berkibar). */
function sirip(tepi, o = {}) {
  const n = o.n ?? 30, K = o.k ?? 7
  const b0 = tepi[0], b1 = tepi[tepi.length - 1]
  const T = new THREE.CatmullRomCurve3(tepi.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getSpacedPoints(n)
  const tb = o.tebal ?? 0, lapis = tb > 0 ? [1, -1] : [0]
  const pos = [], col = [], uv = [], idx = [], fs = [], ss = [], c = new THREE.Color()
  lapis.forEach((L, li) => {
    const awal = li * (n + 1) * (K + 1)
    for (let i = 0; i <= n; i++) for (let k = 0; k <= K; k++) {
      const f = k / K, s = i / n
      const bx = b0[0] + (b1[0] - b0[0]) * s, by = b0[1] + (b1[1] - b0[1]) * s
      pos.push(bx + (T[i].x - bx) * f, by + (T[i].y - by) * f, L * tb * (1 - f ** 1.4))
      c.set(o.warna ? o.warna(f, s, L) : (o.c ?? '#ffffff')); col.push(c.r, c.g, c.b)
      uv.push(s * (o.jari ?? 14), f); fs.push(f); ss.push(s)
    }
    for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) {
      const a = awal + i * (K + 1) + k, b = a + K + 1
      if (L >= 0) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b)
    }
  })
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx); geo.computeVertexNormals()
  const buram = o.buram ?? 1
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: o.kasar ?? 0.45, metalness: o.logam ?? 0, transparent: buram < 1, opacity: buram })
  if (tb === 0 && o.jari !== 0) mat.map = teksJari()
  const m = mesh(geo, mat)
  const z0 = pos.filter((_, k) => k % 3 === 2)
  m.userData.lentur = (fn) => { const p = geo.attributes.position; for (let v = 0; v < p.count; v++) p.setZ(v, z0[v] + fn(fs[v], ss[v])); p.needsUpdate = true; geo.computeVertexNormals() }
  return m
}
// sirip ekor mamalia laut (fluke) mendatar: bentang setengah S, panjang P; tepi belakang bergerigi bila gerigi > 0
function fluke(S, P, warna, { gerigi = 0, tebal = 0.025 } = {}) {
  const atas = [[0.03, 0.05], [-0.06, S * 0.35], [-P * 0.55, S * 0.82], [-P * 0.95, S], [-P, S * 0.93]]
  const belakang = []
  for (let i = 0; i <= 6; i++) { const k = i / 6; belakang.push([-P * (0.92 - 0.3 * k) - (i % 2 ? gerigi : 0) - 0.04 * sin(k * PI), S * (0.85 - 0.85 * k)]) }
  const tepi = [...atas, ...belakang, ...belakang.slice(0, -1).reverse().map(([x, y]) => [x, -y]), ...atas.slice().reverse().map(([x, y]) => [x, -y])]
  const m = sirip(tepi, { tebal, warna, n: 44, k: 6, kasar: 0.5 })
  m.rotation.x = -PI / 2 // bidang XY -> mendatar (lapis +1 menghadap atas)
  return m
}
/* ---------- semburan & cipratan: titik lembut aditif, warna = terang ---------- */
function partikel(n, ukuran) {
  const geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3)
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3))
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ size: ukuran, map: teksTitik(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  m.frustumCulled = false; m.castShadow = false
  return { m, n, set(i, x, y, z, k) { p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = klem(k) * 0.85 }, selesai() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true } }
}
// kunci waktu halus (Hermite): [[t, nilai, kemiringan], ...]
function kunci(keys, t) {
  let i = 0
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++
  const [t0, v0, m0] = keys[i], [t1, v1, m1] = keys[i + 1], d = t1 - t0, s = klem((t - t0) / d), s2 = s * s, s3 = s2 * s
  return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * m0 * d + (-2 * s3 + 3 * s2) * v1 + (s3 - s2) * m1 * d
}
const jendela = (t, a, b, c, d) => halus((t - a) / (b - a)) * (1 - halus((t - c) / (d - c)))
// mata ikan menghadap samping
const mataIkan = (r, p, iris, o) => pasangMata(r, iris, [0, p[1], p[2]], o?.maju ?? 0.12, o)
// alas sirip dari titik [x, y] alas depan & belakang (relatif tempel), lalu tepinya
const jaring = (depan, tengah, belakang) => [depan, ...tengah, belakang]

/* ======================= IKAN MAS (🐟) =======================
   Ikan mas (Cyprinus carpio) keemasan: badan memanjang agak pipih dengan punggung melengkung, sisik besar teratur, tutup
   insang jelas, sirip punggung panjang (depan tinggi), ekor bercagak, dua pasang sungut di bibir. Gerak: badan meliuk ke
   samping dari kepala ke ekor, sirip dada mengayuh, sirip ekor berkibar mengikuti liukan. */
function ikanMas() {
  const kulitW = teksKulit(512, 256, (u, e) => {
    let c = mx(rgb('#FCE9B4'), rgb('#F2B340'), (e + 0.75) / 0.6)
    c = mx(c, rgb('#C9661E'), (e - 0.15) / 0.7)
    c = mx(c, rgb('#9E4A16'), (e - 0.75) / 0.25)
    if (u < 0.78) { const q = sisik(u, e, 30, 6.5); c = mx(c, rgb('#8E4A12'), q.tepi * 0.5); c = mx(c, rgb('#FFE7A0'), (1 - q.dalam) * 0.18) }
    else c = mx(c, rgb('#F0A070'), 0.18 * (1 - Math.abs(e)))
    const op = 0.775 - 0.035 * e * e // tepi tutup insang
    if (Math.abs(e) < 0.8 && Math.abs(u - op) < 0.006) c = mx(c, rgb('#7A3A10'), 0.7)
    if (Math.abs(e - 0.12 - 0.05 * sin(u * 9)) < 0.025 && u < 0.76 && fr(u * 60) < 0.5) c = mx(c, rgb('#8E4A12'), 0.35) // gurat sisi
    return c
  })
  const mBadan = new THREE.MeshStandardMaterial({ map: kulitW, roughness: 0.32, metalness: 0.28 })
  const B = rangka(-0.62, 0.92, [[0, 0.035, 0.07], [0.1, 0.05, 0.1], [0.3, 0.1, 0.19, 0.012], [0.52, 0.125, 0.235, 0.022, 2, 1], [0.72, 0.12, 0.205, 0.015], [0.86, 0.095, 0.15, 0], [0.95, 0.062, 0.092, -0.008], [1, 0.022, 0.035, -0.018]], mBadan)
  const siripW = (a, b) => (f) => hx(a, b, f)
  // sirip punggung panjang: jari depan tinggi lalu menurun
  const uP = 0.47
  const d0 = B.alas(0.64, uP), d1 = B.alas(0.28, uP)
  const punggung = sirip(jaring(d0, [[d0[0] - 0.015, d0[1] + 0.21], [d0[0] - 0.1, d0[1] + 0.15], [d0[0] - 0.3, d1[1] + 0.1], [d1[0] + 0.03, d1[1] + 0.06]], d1), { warna: siripW('#D8732A', '#C8502A'), buram: 0.88, jari: 18 })
  B.tempel(uP, punggung)
  // ekor bercagak dua lobus
  const ekor = sirip([[0.02, 0.06], [-0.08, 0.13], [-0.2, 0.23], [-0.34, 0.31], [-0.37, 0.28], [-0.28, 0.13], [-0.2, 0.01], [-0.28, -0.12], [-0.37, -0.27], [-0.34, -0.3], [-0.2, -0.22], [-0.08, -0.12], [0.02, -0.06]], { warna: siripW('#E08A38', '#C8502A'), buram: 0.86, jari: 22, n: 40 })
  B.tempel(0, ekor)
  // sirip perut sepasang, dubur, dada
  const kecil = (t, w) => sirip(t, { warna: siripW('#E89A48', w ?? '#D8682E'), buram: 0.82, jari: 8 })
  const perut = [1, -1].map((s) => { const p = B.kulit(0.5, -PI / 2 + 0.45, 0.05); const m = kecil([[0.05, 0], [0, -0.1], [-0.1, -0.09], [-0.07, 0]]); const g = grup(m); g.position.set(0, p[1], s * p[2]); g.rotation.x = -s * 0.45; return B.tempel(0.5, g) })
  const pd = B.kulit(0.22, -PI / 2, 0.04)
  const dubur = kecil([[0.05, 0], [0.01, -0.11], [-0.08, -0.09], [-0.07, 0]]); dubur.position.y = pd[1]; B.tempel(0.22, dubur)
  const dada = [1, -1].map((s) => {
    const p = B.kulit(0.77, -0.75, 0.06)
    const m = kecil([[0.02, 0.015], [-0.06, 0.03], [-0.17, -0.02], [-0.13, -0.065], [0, -0.015]], '#E8904A')
    const g = grup(m); g.position.set(0, p[1], s * p[2]); g.userData.s = s
    B.tempel(0.77, g); return g
  })
  // kepala: mata, bibir, dua pasang sungut
  const pm = B.kulit(0.86, 0.42, 0.06)
  B.tempel(0.86, ...mataIkan(0.042, pm, '#B88A2A', { kelopak: bahan('#D9A04A') }))
  const mBibir = bahan('#E7A070', { kasar: 0.5 }), mSungut = bahan('#D89060', { kasar: 0.6 })
  const bibir = mesh(new THREE.TorusGeometry(0.026, 0.011, 8, 18), mBibir, [0.012, -0.018, 0]); bibir.rotation.y = PI / 2; bibir.scale.set(1, 0.75, 1)
  const mulut = mesh(new THREE.CircleGeometry(0.024, 16), bahan('#4A2010'), [0.014, -0.018, 0]); mulut.rotation.y = PI / 2; mulut.scale.set(1, 0.7, 1)
  const sungut = [1, -1].flatMap((s) => [pipa([[0, -0.02, s * 0.02], [-0.03, -0.045, s * 0.035], [-0.07, -0.06, s * 0.04]], 0.005, mSungut), pipa([[0.005, -0.006, s * 0.024], [-0.02, -0.015, s * 0.04], [-0.04, -0.022, s * 0.045]], 0.004, mSungut)])
  B.tempel(1, bibir, mulut, ...sungut)
  const g = grup(B.g, pembatas([-1.0, -0.32, -0.3], [0.96, 0.46, 0.3]))
  return hidup(g, (t) => {
    const w = t * 2 * PI * 1.0
    B.atur((u) => 0.075 * (0.12 + (1 - u) ** 2) * sin(w - 4.4 * (1 - u)))
    ekor.userData.lentur((f, s) => 0.06 * f ** 1.6 * sin(w - 4.4 - 1.2 * f) * (1 - Math.abs(s - 0.5) * 0.4))
    punggung.userData.lentur((f, s) => 0.02 * f * sin(w * 1.3 - s * 5))
    dada.forEach((p, i) => { p.rotation.x = -p.userData.s * (0.9 + sin(t * 4.5 + i * PI) * 0.35); p.rotation.y = p.userData.s * (0.35 + sin(t * 4.5 + i * PI + 1) * 0.25) })
    perut.forEach((p, i) => { p.rotation.z = sin(t * 3 + i) * 0.12 })
    B.g.position.y = sin(t * 0.9) * 0.025
  })
}

/* ======================= IKAN BADUT (🐠 ikan hias) =======================
   Ikan badut (Amphiprion ocellaris): badan lonjong tinggi pipih, kepala tumpul, jingga terang dengan 3 pita putih bertepi
   hitam (belakang mata, tengah badan menonjol ke depan, pangkal ekor), semua sirip bertepi hitam, sirip punggung berlekuk,
   ekor membulat. Gerak: berenang di tempat dekat anemon dengan sirip dada mengepak cepat, badan bergoyang pendek. */
function ikanBadut() {
  const J = rgb('#F2661A'), J2 = rgb('#F79A3C'), P = rgb('#FFFFFF'), H = rgb('#141414')
  const pita = (u, uc, w) => { const d = Math.abs(u - uc); return d < w ? 2 : d < w + 0.014 ? 1 : 0 }
  const kulitW = teksKulit(512, 256, (u, e) => {
    let c = mx(J2, J, (e + 0.8) / 0.6)
    c = mx(c, rgb('#E2520E'), (e - 0.5) / 0.5)
    const pp = Math.max(pita(u, 0.79 - 0.04 * (1 - e * e), 0.042), pita(u, 0.46 + 0.07 * (1 - Math.abs(e)) ** 1.5, 0.05), pita(u, 0.085, 0.03))
    if (pp === 2) c = mx(P, rgb('#E8EEF2'), (-e - 0.3))
    else if (pp === 1) c = H
    return c
  })
  const mBadan = new THREE.MeshStandardMaterial({ map: kulitW, roughness: 0.38, metalness: 0.05 })
  const B = rangka(-0.45, 0.56, [[0, 0.03, 0.07], [0.12, 0.05, 0.115], [0.35, 0.09, 0.205], [0.58, 0.1, 0.235, 0.01, 2.2, 1], [0.8, 0.092, 0.2, 0.005], [0.93, 0.07, 0.135, -0.005], [0.98, 0.045, 0.08, -0.012], [1, 0.02, 0.035, -0.015]], mBadan)
  const tepiHitam = (a, b, batas = 0.84) => (f) => (f > batas ? 0x141414 : hx(a, b, f / batas))
  const opsi = (w, x = {}) => ({ warna: w, buram: 0.95, jari: 12, kasar: 0.45, ...x })
  // sirip punggung: bagian berduri rendah berlekuk, lalu bagian lunak tinggi membulat
  const uP = 0.45
  const a0 = B.alas(0.74, uP), a1 = B.alas(0.16, uP)
  const punggung = sirip(jaring(a0, [[a0[0] - 0.02, a0[1] + 0.08], [a0[0] - 0.08, a0[1] + 0.1], [a0[0] - 0.14, a0[1] + 0.065], [a0[0] - 0.2, a0[1] + 0.09], [a0[0] - 0.27, a0[1] + 0.07], [a0[0] - 0.33, a0[1] + 0.16], [a1[0] + 0.12, a1[1] + 0.2], [a1[0] + 0.02, a1[1] + 0.12]], a1), opsi(tepiHitam('#F27A22', '#F58A30', 0.82), { n: 44 }))
  B.tempel(uP, punggung)
  const ekor = sirip([[0.01, 0.045], [-0.08, 0.13], [-0.2, 0.165], [-0.27, 0.09], [-0.285, 0], [-0.27, -0.09], [-0.2, -0.165], [-0.08, -0.13], [0.01, -0.045]], opsi(tepiHitam('#F27A22', '#F59040', 0.86), { n: 40, jari: 18 }))
  B.tempel(0, ekor)
  const d0 = B.alas(0.34, 0.25, -PI / 2), d1 = B.alas(0.13, 0.25, -PI / 2)
  const dubur = sirip(jaring(d0, [[d0[0] - 0.03, d0[1] - 0.09], [d0[0] - 0.12, d0[1] - 0.14], [d1[0] + 0.03, d1[1] - 0.08]], d1), opsi(tepiHitam('#F27A22', '#F59040', 0.8)))
  B.tempel(0.25, dubur)
  const perut = [1, -1].map((s) => { const p = B.kulit(0.62, -PI / 2 + 0.4, 0.05); const m = sirip([[0.04, 0], [0, -0.1], [-0.08, -0.1], [-0.05, 0]], opsi(tepiHitam('#F27A22', '#F59040', 0.75), { jari: 6 })); const g = grup(m); g.position.set(0, p[1], s * p[2]); g.rotation.x = -s * 0.4; return B.tempel(0.62, g) })
  const dada = [1, -1].map((s) => {
    const p = B.kulit(0.74, -0.3, 0.05)
    const m = sirip([[0.02, 0.03], [-0.05, 0.07], [-0.13, 0.04], [-0.15, -0.02], [-0.1, -0.06], [0, -0.025]], { warna: (f) => hx('#F7A040', '#F9B860', f), buram: 0.75, jari: 10 })
    const g = grup(m); g.position.set(0, p[1], s * p[2]); g.userData.s = s
    B.tempel(0.74, g); return g
  })
  const pm = B.kulit(0.86, 0.35, 0.05)
  B.tempel(0.86, ...mataIkan(0.046, pm, '#C8501A', { kelopak: bahan('#141414') }))
  const bibir = mesh(new THREE.SphereGeometry(0.03, 14, 10), bahan('#E8601A', { kasar: 0.5 }), [0.004, -0.012, 0], [0.6, 0.55, 1])
  const mulut = mesh(new THREE.BoxGeometry(0.003, 0.006, 0.04), bahan('#3A1206'), [0.022, -0.012, 0])
  B.tempel(1, bibir, mulut)
  const g = grup(B.g, pembatas([-0.78, -0.33, -0.22], [0.6, 0.38, 0.22]))
  return hidup(g, (t) => {
    const w = t * 2 * PI * 1.7
    B.atur((u) => 0.035 * (0.15 + (1 - u) ** 2) * sin(w - 3.6 * (1 - u)) + 0.02 * sin(t * 0.7))
    ekor.userData.lentur((f) => 0.03 * f ** 1.5 * sin(w - 3.6 - f))
    punggung.userData.lentur((f, s) => 0.012 * f * sin(w * 1.2 - s * 6))
    dada.forEach((p, i) => { p.rotation.x = -p.userData.s * 0.5; p.rotation.y = p.userData.s * (0.6 + sin(t * 13 + i * PI) * 0.55) })
    perut.forEach((p, i) => { p.rotation.z = sin(t * 5 + i) * 0.15 })
    B.g.position.y = sin(t * 1.3) * 0.03
    B.g.rotation.y = sin(t * 0.45) * 0.28
  })
}

/* ======================= HIU (🦈) =======================
   Hiu putih: badan torpedo, moncong kerucut di atas mulut yang melengkung di bawah, 5 celah insang, sirip punggung tinggi
   segitiga, sirip dada panjang kaku, ekor bulan sabit dengan lobus atas lebih panjang, lunas di pangkal ekor. Abu kebiruan
   di atas, putih di bawah dengan batas bergerigi tegas. Gerak: ekor mengayun ke samping pelan, badan depan lebih kaku. */
function hiu() {
  const AB = rgb('#61727F'), PT = rgb('#F2F3F1')
  const kulitW = teksKulit(512, 256, (u, e) => {
    const eb = -0.18 + 0.07 * sin(u * 47) + 0.04 * sin(u * 113 + 1) + (u > 0.8 ? (u - 0.8) * 0.8 : 0)
    let c = mx(PT, AB, (e - eb) / 0.05)
    c = mx(c, rgb('#4E5D69'), (e - 0.6) / 0.4)
    c = mx(c, rgb('#9AA6AE'), 0.25 * derau(u * 90, e * 12) * (e > eb ? 1 : 0))
    for (let i = 0; i < 5; i++) { const ui = 0.68 + i * 0.018 + 0.012 * e; if (Math.abs(u - ui) < 0.0032 && e > -0.55 && e < 0.28 - i * 0.03) c = rgb('#2C3640') }
    if (e < -0.5) { const um = 0.875 - 0.06 * ((e + 1) / 0.45) ** 2; if (Math.abs(u - um) < 0.0045) c = rgb('#3A2A2E'); else if (Math.abs(u - um - 0.008) < 0.003) c = rgb('#C9B9B4') }
    if (Math.abs(u - 0.955) < 0.006 && Math.abs(e + 0.35) < 0.06) c = rgb('#2C3640') // lubang hidung
    return c
  })
  const mBadan = new THREE.MeshStandardMaterial({ map: kulitW, roughness: 0.55 })
  const B = rangka(-0.95, 1.02, [[0, 0.045, 0.055], [0.08, 0.06, 0.075], [0.3, 0.13, 0.16, 0.005], [0.55, 0.19, 0.215, 0, 2, 1], [0.72, 0.18, 0.2, 0, 2, 0.95], [0.85, 0.135, 0.15, 0.02, 2, 0.8], [0.94, 0.08, 0.088, 0.035, 2, 0.7], [1, 0.012, 0.015, 0.045]], mBadan,
    { geser: (u, a) => (u < 0.13 ? 0.45 * (1 - u / 0.13) * cos(a) ** 8 : 0) }) // lunas pangkal ekor
  const abu = (f) => hx('#61727F', '#4A5964', f)
  const daging = (t, x = {}) => sirip(t, { tebal: 0.022, warna: abu, kasar: 0.55, ...x })
  const uP = 0.56, a0 = B.alas(0.63, uP, PI / 2, 0.06), a1 = B.alas(0.47, uP, PI / 2, 0.06)
  B.tempel(uP, daging(jaring(a0, [[a0[0] - 0.05, a0[1] + 0.2], [a0[0] - 0.13, a0[1] + 0.37], [a0[0] - 0.18, a0[1] + 0.38], [a0[0] - 0.18, a0[1] + 0.2], [a1[0] + 0.03, a1[1] + 0.06]], a1)))
  const p2 = B.alas(0.2, 0.17, PI / 2, 0.06), p3 = B.alas(0.13, 0.17, PI / 2, 0.06)
  B.tempel(0.17, daging([p2, [p2[0] - 0.03, p2[1] + 0.07], [p3[0] - 0.01, p3[1] + 0.06], p3], { tebal: 0.012 }))
  const q2 = B.alas(0.19, 0.16, -PI / 2, 0.06), q3 = B.alas(0.12, 0.16, -PI / 2, 0.06)
  B.tempel(0.16, daging([q2, [q2[0] - 0.03, q2[1] - 0.06], [q3[0] - 0.01, q3[1] - 0.05], q3], { tebal: 0.012, warna: () => 0xB8C0C4 }))
  const ekor = daging([[0.03, 0.05], [-0.1, 0.22], [-0.3, 0.48], [-0.44, 0.61], [-0.37, 0.5], [-0.21, 0.19], [-0.16, 0.02], [-0.24, -0.15], [-0.37, -0.38], [-0.31, -0.36], [-0.12, -0.18], [0.03, -0.05]], { tebal: 0.016, n: 44 })
  B.tempel(0, ekor)
  // sirip dada panjang: atas abu, bawah putih bertepi gelap
  const dada = [1, -1].map((s) => {
    const p = B.kulit(0.67, -0.55, 0.08)
    const m = daging([[0.07, 0.01], [-0.04, -0.08], [-0.21, -0.3], [-0.31, -0.43], [-0.26, -0.39], [-0.12, -0.16], [-0.06, 0]], { warna: (f, _, L) => (L === s ? hx('#61727F', '#4A5964', f) : (f > 0.85 ? 0x55606A : 0xEDEFEF)) })
    const g = grup(m); g.position.set(0, p[1], s * p[2]); g.rotation.x = -s * 1.05; g.userData.s = s
    B.tempel(0.67, g); return g
  })
  const perut = [1, -1].map((s) => { const p = B.kulit(0.36, -PI / 2 + 0.5, 0.06); const m = daging([[0.05, 0], [-0.03, -0.07], [-0.1, -0.09], [-0.07, 0]], { tebal: 0.012, warna: (f, _, L) => (L === s ? 0x61727F : 0xE6E9EA) }); const g = grup(m); g.position.set(0, p[1], s * p[2]); g.rotation.x = -s * 0.8; return B.tempel(0.36, g) })
  const pm = B.kulit(0.865, 0.18, 0.05)
  B.tempel(0.865, ...mataIkan(0.026, pm, '#0B0B0D', { maju: 0.2 }))
  void perut
  const g = grup(B.g, pembatas([-1.45, -0.5, -0.48], [1.06, 0.72, 0.48]))
  return hidup(g, (t) => {
    const w = t * 2 * PI * 0.55
    B.atur((u) => 0.12 * (0.05 + (1 - u) ** 2.2) * sin(w - 3.4 * (1 - u)))
    ekor.userData.lentur((f) => 0.03 * f ** 1.5 * sin(w - 3.4 - 0.8 * f))
    dada.forEach((p) => { p.rotation.z = -0.15 + sin(t * 0.8) * 0.06 })
    B.g.position.y = sin(t * 0.6) * 0.03
    B.g.rotation.z = sin(t * 0.6 + 1) * 0.025
  })
}

// kotak ukuran mamalia laut (juga untuk menghitung tinggi permukaan air di panggung)
const BATAS = { paus: [[-1.42, -1.05, -0.78], [1.12, 1.15, 0.78]], biru: [[-1.32, -0.6, -0.5], [1.1, 1.3, 0.5]], lumba: [[-1.3, -1.0, -0.55], [1.25, 1.08, 0.55]] }
/* ---------- mamalia laut: penampang, warna, dan siklus muncul di permukaan ---------- */
// alur tenggorokan (paus balin): garis-garis memanjang di perut dari dagu ke pusar
const alur = (u, e, u0, n = 26) => (e < -0.5 && u > u0 && u < 0.985 && fr((e + 1) * n) < 0.22 ? 1 - klem((u0 + 0.04 - u) / 0.04) : 0)

/* ======================= PAUS BUNGKUK (🐳 paus) =======================
   Paus bungkuk: badan gempal hitam dengan perut putih beralur, benjolan (tuberkel) di kepala, sirip dada sangat panjang putih
   bergerigi di tepi depan, sirip punggung kecil di atas punuk, ekor lebar bergerigi dengan sisi bawah putih berpola.
   Gerak: ekor naik-turun; muncul ke permukaan dan menyembur rendah melebar, lalu melengkungkan punggung dan menyelam
   dengan ekor terangkat keluar air. */
const BENJOL = Array.from({ length: 22 }, (_, i) => [0.86 + (i % 6) * 0.024 + (i > 11 ? 0.01 : 0), PI / 2 + ((i * 0.37) % 1 - 0.5) * 1.1])
function pausBungkuk() {
  const HT = rgb('#24282D'), PT = rgb('#E9EBEA')
  const kulitW = teksKulit(512, 256, (u, e) => {
    const ej = u > 0.78 ? 0.05 - 0.2 * sin((PI * (u - 0.78)) / 0.22) : -1
    const eb = Math.max(ej, -0.42 + 0.12 * sin(u * 23) + 0.08 * derau(u * 40, e * 5) - (u < 0.45 ? (0.45 - u) * 1.2 : 0))
    let c = mx(PT, HT, (e - eb) / 0.06)
    if (e < eb) { c = mx(c, rgb('#5A6068'), alur(u, e, 0.55) * 0.55); c = mx(c, rgb('#30353A'), (derau(u * 60, e * 9) - 0.72) * 2.5) }
    else c = mx(c, rgb('#3A4048'), derau(u * 70, e * 8) * 0.35)
    if (e > 0.9 && Math.abs(u - 0.845) < 0.01) c = rgb('#0E1012')
    return c
  })
  const mBadan = new THREE.MeshStandardMaterial({ map: kulitW, roughness: 0.45, metalness: 0.05 })
  const B = rangka(-1.0, 1.0, [[0, 0.06, 0.06], [0.08, 0.075, 0.08], [0.28, 0.18, 0.18, 0.01], [0.52, 0.27, 0.25, 0, 2, 1.15], [0.7, 0.26, 0.23, -0.01, 2, 1.2], [0.85, 0.2, 0.16, -0.01, 2, 1.25], [0.95, 0.12, 0.085, -0.015, 2, 1.2], [1, 0.04, 0.03, -0.02]], mBadan, {
    vertikal: true, ring: 60, seg: 30,
    geser: (u, a) => {
      let g = 0.16 * Math.exp(-(((u - 0.33) / 0.05) ** 2) - (((a - PI / 2) / 0.45) ** 2)) // punuk sirip punggung
      if (u > 0.82) for (const [ub, ab] of BENJOL) g += 0.09 * Math.exp(-(((u - ub) / 0.011) ** 2) - (((a - ab) / 0.1) ** 2))
      return g
    },
  })
  const hitam = () => 0x262A2F
  const sp = B.alas(0.36, 0.32, PI / 2, 0.08), sp1 = B.alas(0.27, 0.32, PI / 2, 0.08)
  B.tempel(0.32, sirip([[sp[0], sp[1] + 0.03], [sp[0] - 0.03, sp[1] + 0.08], [sp[0] - 0.08, sp[1] + 0.11], [sp[0] - 0.1, sp[1] + 0.09], sp1], { tebal: 0.03, warna: hitam, kasar: 0.5 }))
  const ekor = fluke(0.4, 0.3, (f, s, L) => (L > 0 ? 0x23272B : (f > 0.88 ? 0x1E2226 : hx('#EEF0EF', '#2A2E33', klem((derau(s * 14, f * 4) - 0.55) * 3)))), { gerigi: 0.022 })
  B.tempel(0, ekor)
  // sirip dada sangat panjang dengan benjolan di tepi depan
  const tepiDada = [[0.09, 0.02]]
  for (let i = 1; i <= 9; i++) { const k = i / 10; tepiDada.push([0.08 - 0.2 * k + (i % 2 ? 0.018 : 0), -0.66 * k]) }
  tepiDada.push([-0.15, -0.68], [-0.13, -0.5], [-0.09, -0.28], [-0.07, -0.08], [-0.07, 0])
  const dada = [1, -1].map((s) => {
    const p = B.kulit(0.68, -0.6, 0.1)
    const m = sirip(tepiDada, { tebal: 0.025, n: 44, kasar: 0.5, warna: (f, ss, L) => (L === s ? hx('#2E3338', '#E6E9E8', klem(f * 1.3 - 0.2 + (derau(ss * 9, f * 3) - 0.5))) : 0xEAEDEC) })
    const g = grup(m); g.position.set(0, p[1], s * p[2]); g.userData.s = s
    B.tempel(0.68, g); return g
  })
  const pm = B.kulit(0.8, -0.12, 0.06)
  B.tempel(0.8, ...mataIkan(0.022, pm, '#2A1A10', { maju: 0.3 }))
  const tubuh = grup(B.g)
  const sembur = partikel(70, 0.2)
  const g = grup(tubuh, sembur.m, pembatas(...BATAS.paus))
  const Sy = 0.3, lubang = [B.X(0.845), B.kulit(0.845, PI / 2)[1]]
  const pose = (c) => ({
    y: kunci([[0, -0.3, 0], [3.4, -0.28, 0], [4.6, 0.1, 0.1], [5.8, 0.1, 0], [7.4, -0.12, -0.35], [8.8, -0.75, -0.2], [10.2, -0.6, 0.35], [12, -0.3, 0]], c),
    p: kunci([[0, 0, 0], [3.4, 0.04, 0], [4.6, 0, 0], [5.8, 0, -0.1], [7.4, -0.55, 0], [8.8, -0.45, 0.2], [10.2, 0.15, 0.1], [12, 0, 0]], c),
  })
  return hidup(g, (t) => {
    const c = t % 12, { y, p } = pose(c), lengkung = jendela(c, 5.8, 7.0, 7.6, 8.8)
    tubuh.position.y = y; tubuh.rotation.z = p
    const amp = 0.1 * (1 - lengkung * 0.7)
    B.atur((u) => amp * ((1 - u) ** 2 + 0.03) * sin(t * 2 * PI * 0.42 - 2.4 * (1 - u)) + lengkung * 0.3 * (1 - u) ** 2.5)
    dada.forEach((d, i) => { d.rotation.x = -d.userData.s * (0.55 + sin(t * 0.9 + i) * 0.12); d.rotation.z = -0.25 + sin(t * 0.9) * 0.1 })
    // semburan rendah melebar (V) dari lubang napas
    const lx = lubang[0] * cos(p) - lubang[1] * sin(p), ly = lubang[0] * sin(p) + lubang[1] * cos(p) + y
    for (let i = 0; i < sembur.n; i++) {
      const lahir = 4.5 + (i / sembur.n) * 0.7, a = c - lahir, h1 = hash(i, 1), h2 = hash(i, 2)
      if (a < 0 || a > 1.5) { sembur.set(i, lx, ly, 0, 0); continue }
      const vy = 0.95 + h1 * 0.55, vz = (h2 - 0.5) * 1.6, vx = (hash(i, 3) - 0.5) * 0.5 - 0.35
      sembur.set(i, lx + vx * a, Math.max(Sy, ly) + vy * a - 0.8 * a * a, vz * a, (1 - a / 1.5) * Math.min(1, a * 6))
    }
    sembur.selesai()
  })
}

/* ======================= PAUS BIRU (🐋) =======================
   Paus biru: sangat panjang dan ramping, kepala lebar datar berbentuk U, biru keabuan berbintik pucat, perut beralur,
   sirip punggung sangat kecil jauh di belakang, sirip dada kecil ramping, pelindung lubang napas menonjol.
   Gerak: ekor naik-turun pelan, muncul ke permukaan, menyembur tinggi lurus, lalu punggung panjangnya bergulir masuk lagi. */
function pausBiru() {
  const kulitW = teksKulit(512, 256, (u, e) => {
    let c = mx(rgb('#B9C7D0'), rgb('#6A8CAC'), (e + 0.55) / 0.35)
    c = mx(c, rgb('#4E7094'), (e - 0.3) / 0.7)
    const n = derau(u * 55, e * 6 + (e < 0 ? 40 : 0)), n2 = derau(u * 140, e * 16)
    if (e > -0.4) { c = mx(c, rgb('#9DB2C3'), klem((n - 0.6) * 2.5) * 0.8); c = mx(c, rgb('#56728C'), klem((n2 - 0.65) * 2.5) * 0.4) }
    else c = mx(c, rgb('#8A9AA6'), alur(u, e, 0.62, 34) * 0.45)
    if (e > 0.88 && Math.abs(u - 0.86) < 0.009) c = rgb('#22303C')
    if (u > 0.9 && Math.abs(e - (-0.15 + (u - 0.9) * 0.6)) < 0.025) c = mx(c, rgb('#33465A'), 0.7) // garis mulut
    return c
  })
  const mBadan = new THREE.MeshStandardMaterial({ map: kulitW, roughness: 0.42, metalness: 0.05 })
  const B = rangka(-1.05, 1.05, [[0, 0.05, 0.05], [0.1, 0.065, 0.07], [0.35, 0.13, 0.13], [0.6, 0.155, 0.15, 0, 2, 1.1], [0.8, 0.15, 0.13, -0.005, 2, 1.15], [0.9, 0.135, 0.085, -0.02, 2.4, 1.2], [0.97, 0.1, 0.05, -0.025, 2.4, 1.1], [1, 0.03, 0.02, -0.025]], mBadan, {
    vertikal: true, ring: 64, seg: 28,
    geser: (u, a) => 0.35 * Math.exp(-(((u - 0.855) / 0.018) ** 2) - (((a - PI / 2) / 0.35) ** 2)), // pelindung lubang napas
  })
  const biru = (f) => hx('#5E7C96', '#4A6680', f)
  const sp = B.alas(0.25, 0.22, PI / 2, 0.08), sp1 = B.alas(0.19, 0.22, PI / 2, 0.08)
  B.tempel(0.22, sirip([sp, [sp[0] - 0.03, sp[1] + 0.035], [sp[0] - 0.06, sp[1] + 0.05], [sp[0] - 0.06, sp[1] + 0.03], sp1], { tebal: 0.018, warna: biru }))
  const ekor = fluke(0.27, 0.22, (f, s, L) => (L > 0 ? 0x56728C : hx('#9DB0BE', '#56728C', f)))
  B.tempel(0, ekor)
  const dada = [1, -1].map((s) => {
    const p = B.kulit(0.73, -0.55, 0.1)
    const m = sirip([[0.04, 0.01], [-0.02, -0.08], [-0.12, -0.22], [-0.15, -0.24], [-0.1, -0.12], [-0.04, 0]], { tebal: 0.014, warna: (f, ss, L) => (L === s ? hx('#5E7C96', '#A9BCCB', f * 0.6) : 0xC4D0D8) })
    const g = grup(m); g.position.set(0, p[1], s * p[2]); g.rotation.x = -s * 0.7; g.userData.s = s
    B.tempel(0.73, g); return g
  })
  const pm = B.kulit(0.88, -0.25, 0.05)
  B.tempel(0.88, ...mataIkan(0.016, pm, '#1E1810', { maju: 0.3 }))
  const tubuh = grup(B.g)
  const sembur = partikel(80, 0.16)
  const g = grup(tubuh, sembur.m, pembatas(...BATAS.biru))
  const Sy = 0.15, lubang = [B.X(0.855), B.kulit(0.855, PI / 2)[1] + 0.03]
  return hidup(g, (t) => {
    const c = t % 11
    const y = kunci([[0, -0.2, 0], [3, -0.18, 0.05], [4.2, 0.06, 0.05], [5.6, 0.07, 0], [7.4, -0.1, -0.12], [9, -0.21, 0], [11, -0.2, 0]], c)
    const p = kunci([[0, 0, 0], [3, 0.05, 0.02], [4.2, 0.02, -0.03], [5.6, -0.04, -0.05], [7.4, -0.12, 0], [9, 0, 0.05], [11, 0, 0]], c)
    tubuh.position.y = y; tubuh.rotation.z = p
    B.atur((u) => 0.07 * ((1 - u) ** 2.2 + 0.02) * sin(t * 2 * PI * 0.35 - 2.2 * (1 - u)))
    dada.forEach((d, i) => { d.rotation.z = -0.3 + sin(t * 0.7 + i) * 0.08 })
    // semburan tinggi lurus
    const lx = lubang[0] * cos(p) - lubang[1] * sin(p), ly = lubang[0] * sin(p) + lubang[1] * cos(p) + y
    for (let i = 0; i < sembur.n; i++) {
      const lahir = 4.3 + (i / sembur.n) * 0.8, a = c - lahir, h1 = hash(i, 5), h2 = hash(i, 6)
      if (a < 0 || a > 1.6) { sembur.set(i, lx, ly, 0, 0); continue }
      const vy = 1.9 + h1 * 0.4, vz = (h2 - 0.5) * 0.35, vx = (hash(i, 7) - 0.5) * 0.25 - 0.3
      sembur.set(i, lx + vx * a, Math.max(Sy, ly) + vy * a - 1.3 * a * a, vz * a * (1 + a), (1 - a / 1.6) * Math.min(1, a * 6))
    }
    sembur.selesai()
  })
}

/* ======================= LUMBA-LUMBA (🐬) =======================
   Lumba-lumba hidung botol: badan ramping kuat, dahi membulat (melon), paruh pendek tebal dengan garis mulut "tersenyum",
   punggung abu gelap, sisi abu terang, perut putih, sirip punggung tinggi melengkung ke belakang, sirip dada pendek runcing.
   Gerak: ekor naik-turun cepat di bawah air, lalu melompat melengkung keluar air dan masuk lagi dengan cipratan. */
function lumbaLumba() {
  const PG = rgb('#4A5868'), SS = rgb('#8C9BAA'), PT = rgb('#EEF0F1')
  const kulitW = teksKulit(512, 256, (u, e) => {
    const eb = -0.32 + 0.12 * sin(u * 6 + 1) - (u > 0.85 ? (u - 0.85) * 1.5 : 0)
    let c = mx(PT, SS, (e - eb) / 0.12)
    const ec = 0.42 - 0.25 * Math.exp(-(((u - 0.55) / 0.15) ** 2)) // jubah gelap punggung, turun di bawah sirip punggung
    c = mx(c, PG, (e - ec) / 0.15)
    if (u > 0.79 && u < 0.86 && Math.abs(e - 0.05) < 0.18) c = mx(c, rgb('#5A6878'), 0.5 * (1 - Math.abs(e - 0.05) / 0.18)) // bayang mata
    if (u > 0.9) { const em = -0.18 + (0.98 - u) * 0.4 + (u < 0.915 ? (0.915 - u) * 12 : 0); if (Math.abs(e - em) < 0.03) c = rgb('#2E3640') } // garis mulut tersenyum
    if (e > 0.9 && Math.abs(u - 0.835) < 0.007) c = rgb('#1E242C')
    return c
  })
  const mBadan = new THREE.MeshPhysicalMaterial({ map: kulitW, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.3 })
  const B = rangka(-0.95, 1.0, [[0, 0.03, 0.045], [0.1, 0.045, 0.075], [0.35, 0.12, 0.15, 0.01], [0.55, 0.16, 0.185, 0.01, 2, 1.05], [0.72, 0.15, 0.17, 0], [0.82, 0.12, 0.135, 0], [0.87, 0.095, 0.1, 0.002], [0.905, 0.052, 0.052, -0.034], [0.95, 0.04, 0.036, -0.04], [1, 0.018, 0.018, -0.04]], mBadan, { vertikal: true, ring: 64, seg: 28 })
  const gelap = (f) => hx('#4A5868', '#3C4856', f)
  const uP = 0.5, a0 = B.alas(0.58, uP, PI / 2, 0.06), a1 = B.alas(0.4, uP, PI / 2, 0.06)
  B.tempel(uP, sirip(jaring(a0, [[a0[0] - 0.04, a0[1] + 0.12], [a0[0] - 0.12, a0[1] + 0.22], [a0[0] - 0.21, a0[1] + 0.26], [a0[0] - 0.2, a0[1] + 0.21], [a0[0] - 0.18, a0[1] + 0.1]], a1), { tebal: 0.022, warna: gelap }))
  const ekor = fluke(0.26, 0.2, (f, s, L) => (L > 0 ? 0x46546A : hx('#8C9BAA', '#46546A', f)))
  B.tempel(0, ekor)
  const dada = [1, -1].map((s) => {
    const p = B.kulit(0.73, -0.55, 0.08)
    const m = sirip([[0.04, 0.01], [0, -0.07], [-0.1, -0.17], [-0.15, -0.2], [-0.1, -0.11], [-0.04, 0]], { tebal: 0.015, warna: (f, ss, L) => (L === s ? gelap(f) : hx('#8C9BAA', '#4A5868', f)) })
    const g = grup(m); g.position.set(0, p[1], s * p[2]); g.rotation.x = -s * 0.9; g.userData.s = s
    B.tempel(0.73, g); return g
  })
  const pm = B.kulit(0.855, 0.02, 0.05)
  B.tempel(0.855, ...mataIkan(0.019, pm, '#2A2018', { maju: 0.3 }))
  const tubuh = grup(B.g)
  const ciprat = partikel(80, 0.13)
  const g = grup(tubuh, ciprat.m, pembatas(...BATAS.lumba))
  const Sy = 0, T = 4.5, vx = 1.8
  const kY = [[0, -0.62, 0], [1.3, -0.45, 0.5], [2.2, -0.05, 2.6], [2.85, 0.62, 0], [3.5, -0.05, -2.6], [4.5, -0.62, 0]]
  const poseL = (c) => { const y = kunci(kY, c), dy = (kunci(kY, Math.min(T, c + 0.01)) - kunci(kY, Math.max(0, c - 0.01))) / 0.02; return { y, p: Math.atan2(dy, vx) } }
  // titik masuk & keluar air: moncong menembus permukaan
  const tembus = [2.12, 3.6].map((c) => ({ c, x: cos(poseL(c).p) * 0.9 }))
  return hidup(g, (t) => {
    const c = t % T, { y, p } = poseL(c)
    tubuh.position.y = y; tubuh.rotation.z = p
    const diAir = 1 - jendela(c, 2.3, 2.5, 3.3, 3.5)
    B.atur((u) => (0.04 + 0.06 * diAir) * ((1 - u) ** 2 + 0.03) * sin(t * 2 * PI * 1.4 - 2.6 * (1 - u)))
    dada.forEach((d) => { d.rotation.z = -0.3 + 0.15 * (1 - diAir) })
    // cipratan saat keluar dan masuk air
    for (let i = 0; i < ciprat.n; i++) {
      const k = tembus[i % 2], a = c - k.c, h1 = hash(i, 11), h2 = hash(i, 12)
      if (a < 0 || a > 0.8) { ciprat.set(i, 0, Sy, 0, 0); continue }
      const vy = 1.2 + h1 * 1.6, vz = (h2 - 0.5) * 1.6, vxx = (hash(i, 13) - 0.5) * 1.2 - 0.6
      const yy = Sy + vy * a - 4.5 * a * a
      ciprat.set(i, k.x + vxx * a, yy, vz * a, yy < Sy ? 0 : 1 - a / 0.8)
    }
    ciprat.selesai()
  })
}

// tinggi permukaan air di dunia panggung untuk model yang dirapikan (sisi terpanjang 2, alas y = 0)
const airDunia = (Sy, min, max) => ((Sy - min[1]) * 2) / Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2])
const kabut = (warna, dekat, jauh) => ({ scene }) => { scene.fog = new THREE.Fog(warna, dekat, jauh) }

export const RESEP_IKAN = {
  ikan: R(ikanMas, 'tawar', { kamera: 'samping', jarak: 0.95, laju: 0.5, siap: kabut('#4E8E86', 4, 16) }),
  'ikan hias': R(ikanBadut, 'karang', { kamera: 'samping', jarak: 1.0, laju: 0, siap: kabut('#2C9CC0', 4, 15) }),
  hiu: R(hiu, 'lautDalam', { kamera: 'samping', jarak: 0.95, laju: 1.1, siap: kabut('#1E5C8E', 3.5, 15) }),
  paus: R(pausBungkuk, 'samudra', { kamera: 'samping', jarak: 0.8, laju: 0.9, airY: airDunia(0.3, ...BATAS.paus), siap: kabut('#CDE7F3', 12, 42) }),
  'paus biru': R(pausBiru, 'samudra', { kamera: 'samping', jarak: 0.8, laju: 1.0, airY: airDunia(0.15, ...BATAS.biru), siap: kabut('#CDE7F3', 12, 42) }),
  'lumba-lumba': R(lumbaLumba, 'samudra', { kamera: 'samping', jarak: 0.85, laju: 1.8, airY: airDunia(0, ...BATAS.lumba), siap: kabut('#CDE7F3', 12, 42) }),
}
