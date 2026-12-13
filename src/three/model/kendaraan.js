import { THREE, bahan, unik, kotak, tabung, bola, kerucut, donat, kapsul, putar, tebal, pipa, grup, di, poros, roda, TAU } from './alat.js'

/* Resep 3D kendaraan Kenal kata. Semua kendaraan menghadap +X dan "melaju" di panggungnya (jalan, rel, air, langit):
   roda berputar, baling-baling dan rotor berputar, kereta melesat dengan garis angin, perahu naik-turun di ombak.
   Model paket: Kenney Car Kit, Train Kit, Watercraft Kit, Holiday Kit (CC0, public/model/kenney). Yang tidak ada di paket
   (kendaraan khas Indonesia, pesawat, helikopter, bus, sepeda, alat berat) dibangun dengan kode di bawah. */

const K = (kit, nama) => `kenney/${kit}/${nama}`
const KAYU = '#9A6B43', HITAM = '#24262C', KACA = '#9FD3F0', LAMPU = '#FFF4C2', KROM = '#C9CED6'
const kaca = () => bahan(KACA, { kaca: 0.75 })
const krom = () => bahan(KROM, { kasar: 0.25, logam: 0.8 })

/* ---------- gerak bersama ---------- */
// roda paket Kenney (node bernama wheel...) berputar; badan sedikit memantul
function rodaKenney(laju = 1) {
  return (t, { nodes, model }) => {
    for (const [n, o] of Object.entries(nodes)) if (/wheel/i.test(n)) o.rotation.x = t * 9 * laju
    model.parent.position.y = Math.abs(Math.sin(t * 9)) * 0.006
    model.userData.tick2?.(t)
  }
}
// roda buatan kode (roda()) berputar di sumbu Z
const putarRoda = (g, laju = 1) => (t) => g.traverse((o) => { if (o.userData.roda) o.rotation.z = -t * 9 * laju })
function jalan(obj, ...ekstra) {
  const ticks = [putarRoda(obj), ...ekstra]
  obj.userData.tick = (t, dt) => ticks.forEach((f) => f(t, dt))
  return obj
}
const lampuDepan = (x, y, z, r = 0.07) => [bola(r, bahan(LAMPU, { sinar: '#FFE9A0', kuat: 0.6 }), [x, y, z], [0.5, 1, 1]), bola(r, bahan(LAMPU, { sinar: '#FFE9A0', kuat: 0.6 }), [x, y, -z], [0.5, 1, 1])]
const lampuBelakang = (x, y, z) => [kotak(0.04, 0.08, 0.14, bahan('#E8403A', { sinar: '#B01010', kuat: 0.4 }), [x, y, z]), kotak(0.04, 0.08, 0.14, bahan('#E8403A', { sinar: '#B01010', kuat: 0.4 }), [x, y, -z])]
const sepasang = (x, y, z, r, w) => [di(roda(r, w), [x, y, z]), di(roda(r, w), [x, y, -z])]
// sirene berkedip merah-biru
function sirene(x, y, z = 0.12) {
  const m1 = unik('#E8403A', { sinar: '#FF2020', kuat: 0 }), m2 = unik('#3A7BE8', { sinar: '#2060FF', kuat: 0 })
  const g = grup(kotak(0.12, 0.08, 0.5, bahan('#dddddd'), [x, y, 0]), kotak(0.1, 0.09, 0.18, m1, [x, y + 0.02, z]), kotak(0.1, 0.09, 0.18, m2, [x, y + 0.02, -z]))
  g.userData.kedip = (t) => { const a = Math.sin(t * 12) > 0; m1.emissiveIntensity = a ? 2.5 : 0; m2.emissiveIntensity = a ? 0 : 2.5 }
  return g
}
// kepulan asap / uap kecil yang naik dan memudar
function asap(p, warna = '#F2F2F2', n = 5, laju = 1) {
  const g = grup()
  const bs = Array.from({ length: n }, (_, i) => { const m = unik(warna, { kasar: 1, buram: 0.8 }); const b = bola(0.09, m, p); b.castShadow = false; b.userData.f = i / n; g.add(b); return b })
  g.userData.tick = (t) => bs.forEach((b) => {
    const f = (t * 0.7 * laju + b.userData.f) % 1
    b.position.set(p[0] - f * 0.9, p[1] + f * 0.7, p[2] + Math.sin(f * 6 + b.userData.f * 9) * 0.05)
    b.scale.setScalar(0.6 + f * 2.2); b.material.opacity = 0.85 * (1 - f)
  })
  return g
}
// semua anak yang punya userData.tick/kedip ikut dijalankan oleh induknya
function hidupkan(obj, ...ekstra) {
  const fs = []
  obj.traverse((o) => { if (o !== obj && o.userData.tick) fs.push(o.userData.tick); if (o.userData.kedip) fs.push(o.userData.kedip) })
  const own = obj.userData.tick
  obj.userData.tick = (t, dt) => { own?.(t, dt); fs.forEach((f) => f(t, dt)); ekstra.forEach((f) => f(t, dt)) }
  return obj
}
// orang sederhana (badan + kepala) untuk sepeda, motor, becak, parasut
function orang(baju = '#3A7BE8', helm = null) {
  return grup(
    kapsul(0.13, 0.28, bahan(baju), [0, 0.34, 0]),
    bola(0.12, bahan('#F2C29B'), [0.02, 0.68, 0]),
    helm ? bola(0.135, bahan(helm, { kasar: 0.3 }), [0.01, 0.71, 0], [1, 0.85, 1]) : bola(0.125, bahan('#3A2A20'), [-0.01, 0.72, 0], [1, 0.6, 1]),
  )
}

/* ---------- mobil, bus, truk buatan kode ---------- */
function badanMobil({ L = 2.2, W = 1, H = 0.55, c = '#3AA0E8', y = 0.32, kabin = [-0.55, 0.6], kH = 0.42, atap = null, rodaR = 0.24, rodaX = [0.68, -0.68], kacaDepan = true, garis = null }) {
  const g = grup(
    kotak(L, H, W, bahan(c, { kasar: 0.35, logam: 0.2 }), [0, y + H / 2, 0], null, 0.1),
    kotak(kabin[1] - kabin[0], kH, W * 0.92, bahan(atap ?? c, { kasar: 0.35, logam: 0.2 }), [(kabin[0] + kabin[1]) / 2, y + H + kH / 2 - 0.02, 0], null, 0.1),
    kotak((kabin[1] - kabin[0]) * 0.86, kH * 0.62, W * 0.94, kaca(), [(kabin[0] + kabin[1]) / 2, y + H + kH * 0.5, 0], null, 0.05),
    ...lampuDepan(L / 2, y + H * 0.55, W * 0.32), ...lampuBelakang(-L / 2, y + H * 0.6, W * 0.34),
    kotak(0.06, 0.12, W * 0.9, bahan('#555A63'), [L / 2 + 0.01, y + 0.08, 0]), kotak(0.06, 0.12, W * 0.9, bahan('#555A63'), [-L / 2 - 0.01, y + 0.08, 0]),
    ...rodaX.flatMap((x) => sepasang(x, rodaR, W / 2, rodaR, 0.16)),
  )
  if (kacaDepan) g.add(kotak(0.04, kH * 0.6, W * 0.8, kaca(), [kabin[1] + 0.01, y + H + kH * 0.45, 0], [0, 0, -0.35], 0.02))
  if (garis) g.add(kotak(L * 0.98, 0.07, W + 0.01, bahan(garis), [0, y + H * 0.45, 0], null, 0))
  return g
}
function bus({ L = 3.2, W = 1, H = 1.05, c = '#E8503A', c2 = '#F4F1E6', tingkat = false, tiang = false, gandeng = false, sekolah = false }) {
  const y = 0.22, tinggi = tingkat ? H * 1.75 : H
  const jendela = (yy, L2 = L, x0 = 0) => [
    kotak(L2 * 0.86, 0.3, W + 0.01, kaca(), [x0 - 0.05, yy, 0], null, 0.02),
    ...Array.from({ length: 6 }, (_, i) => kotak(0.05, 0.31, W + 0.02, bahan(c2), [x0 - L2 * 0.43 + 0.02 + i * (L2 * 0.86) / 5, yy, 0], null, 0)),
  ]
  const g = grup(
    kotak(L, tinggi, W, bahan(c, { kasar: 0.35, logam: 0.15 }), [0, y + tinggi / 2, 0], null, 0.12),
    kotak(L * 1.002, 0.12, W + 0.01, bahan(c2), [0, y + 0.3, 0], null, 0.02),
    ...jendela(y + H * 0.68), ...(tingkat ? jendela(y + H * 1.42) : []),
    kotak(0.04, H * 0.5, W * 0.86, kaca(), [L / 2 + 0.005, y + H * 0.62, 0], null, 0.02),
    ...lampuDepan(L / 2, y + 0.22, W * 0.36), ...lampuBelakang(-L / 2, y + 0.3, W * 0.38),
    kotak(0.05, 0.2, 0.42, bahan('#333333'), [L / 2 + 0.01, y + tinggi - 0.16, 0], null, 0.02),
    ...sepasang(L * 0.32, 0.22, W / 2, 0.22, 0.16), ...sepasang(-L * 0.3, 0.22, W / 2, 0.22, 0.16),
  )
  if (sekolah) g.add(kotak(L * 1.002, 0.06, W + 0.012, bahan('#222222'), [0, y + 0.45, 0], null, 0))
  if (tiang) g.add(...[0.12, -0.12].map((z) => kotak(L * 0.55, 0.025, 0.025, bahan('#333333'), [-L * 0.05, y + tinggi + 0.32, z], [0, 0, -0.42], 0)), kotak(0.4, 0.1, 0.5, bahan('#888888'), [L * 0.15, y + tinggi + 0.05, 0]))
  if (gandeng) g.add(
    kotak(L * 0.7, tinggi, W, bahan(c, { kasar: 0.35 }), [-L * 0.88, y + tinggi / 2, 0], null, 0.12),
    ...jendela(y + H * 0.68, L * 0.7, -L * 0.88),
    kotak(L * 0.702, 0.12, W + 0.01, bahan(c2), [-L * 0.88, y + 0.3, 0], null, 0.02),
    tabung(W * 0.46, W * 0.46, 0.22, bahan('#333333', { kasar: 0.9 }), [-L * 0.51, y + tinggi / 2, 0], [0, 0, Math.PI / 2], 20),
    ...sepasang(-L * 1.05, 0.22, W / 2, 0.22, 0.16),
  )
  return jalan(g)
}
// truk dengan kabin di depan dan muatan apa saja di belakang
function truk({ c = '#E8A23A', muatan = null, L = 2.6, W = 1, roda3 = true }) {
  const y = 0.28
  const g = grup(
    kotak(0.8, 0.95, W, bahan(c, { kasar: 0.35, logam: 0.2 }), [L / 2 - 0.4, y + 0.5, 0], null, 0.1),
    kotak(0.05, 0.38, W * 0.84, kaca(), [L / 2 + 0.005, y + 0.72, 0], null, 0.02),
    kotak(0.4, 0.32, W + 0.01, kaca(), [L / 2 - 0.34, y + 0.74, 0], null, 0.02),
    kotak(L, 0.12, W * 0.9, bahan('#3A3D44'), [0, y + 0.05, 0], null, 0),
    ...lampuDepan(L / 2, y + 0.25, W * 0.36),
    ...sepasang(L / 2 - 0.4, 0.26, W / 2, 0.26, 0.18), ...sepasang(-L / 2 + 0.45, 0.26, W / 2, 0.26, 0.18),
    ...(roda3 ? sepasang(-L / 2 + 1.05, 0.26, W / 2, 0.26, 0.18) : []),
  )
  if (muatan) g.add(muatan(y + 0.11, L - 0.85, W))
  return g
}

/* ---------- roda dua dan roda tiga ---------- */
function rangkaSepeda(c = '#E8503A', r = 0.34) {
  const m = bahan(c, { kasar: 0.3, logam: 0.4 })
  const rd = (x) => { const w = grup(donat(r, 0.035, bahan(HITAM, { kasar: 0.8 }), [0, 0, 0]), ...Array.from({ length: 8 }, (_, k) => kotak(0.008, r * 2, 0.008, krom(), [0, 0, 0], [0, 0, (k / 8) * Math.PI], 0)), tabung(0.04, 0.04, 0.06, krom(), [0, 0, 0], [Math.PI / 2, 0, 0], 12)); w.position.set(x, r + 0.035, 0); w.userData.roda = r; return w }
  const y = r + 0.035
  const pedal = poros([0, y, 0], tabung(0.08, 0.08, 0.02, krom(), [0, 0, 0.06], [Math.PI / 2, 0, 0], 20), kotak(0.03, 0.3, 0.02, krom(), [0, 0.15, 0.09], null, 0), kotak(0.03, 0.3, 0.02, krom(), [0, -0.15, -0.09], null, 0))
  pedal.userData.roda = 1
  return grup(
    rd(0.55), rd(-0.55), pedal,
    pipa([[-0.55, y, 0], [0, y, 0], [0.36, y + 0.42, 0], [0.55, y, 0]], 0.03, m),
    pipa([[0, y, 0], [-0.12, y + 0.45, 0], [-0.55, y, 0]], 0.03, m),
    pipa([[-0.12, y + 0.45, 0], [0.36, y + 0.42, 0]], 0.03, m),
    kotak(0.26, 0.05, 0.12, bahan('#333333'), [-0.14, y + 0.5, 0], null, 0.02),
    pipa([[0.36, y + 0.42, 0], [0.4, y + 0.6, 0]], 0.025, m),
    kotak(0.04, 0.04, 0.5, bahan('#333333'), [0.4, y + 0.6, 0], null, 0.02),
  )
}
function motor({ c = '#E8403A', skuter = false, pengendara = false, balap = false }) {
  const r = 0.3
  const g = grup(
    ...[0.62, -0.6].map((x) => di(roda(r, 0.13), [x, r, 0])),
    kotak(1.0, 0.28, 0.32, bahan(c, { kasar: 0.3, logam: 0.25 }), [0, 0.6, 0], [0, 0, balap ? -0.12 : 0], 0.12),
    kotak(0.5, 0.1, 0.3, bahan('#222222', { kasar: 0.7 }), [-0.25, 0.8, 0], null, 0.04),
    pipa([[0.62, r, 0], [0.45, 0.85, 0], [0.4, 1.0, 0]], 0.035, krom()),
    kotak(0.05, 0.05, 0.6, bahan('#333333'), [0.4, 1.0, 0], null, 0.02),
    bola(0.08, bahan(LAMPU, { sinar: '#FFE9A0', kuat: 0.5 }), [0.52, 0.86, 0]),
    tabung(0.05, 0.05, 0.45, krom(), [-0.35, 0.36, 0.17], [0, 0, Math.PI / 2 + 0.2], 14),
  )
  if (skuter) g.add(kotak(0.55, 0.06, 0.34, bahan('#333333'), [0.05, 0.36, 0], null, 0.02), kotak(0.2, 0.55, 0.36, bahan(c), [0.42, 0.62, 0], [0, 0, -0.25], 0.08))
  if (balap) g.add(kotak(0.5, 0.35, 0.36, bahan(c), [0.35, 0.82, 0], [0, 0, -0.5], 0.1), kotak(0.2, 0.12, 0.3, kaca(), [0.5, 1.02, 0], [0, 0, -0.9], 0.03))
  if (pengendara) g.add(di(orang('#2E9E5B', '#2E9E5B'), [-0.15, 0.55, 0]), kapsul(0.05, 0.4, bahan('#2E9E5B'), [0.15, 0.95, 0.16], [0, 0, 1.1]), kapsul(0.05, 0.4, bahan('#2E9E5B'), [0.15, 0.95, -0.16], [0, 0, 1.1]))
  return jalan(g)
}

/* ---------- pesawat dan helikopter ---------- */
function baling(n = 3, len = 0.35, c = '#333333') {
  return grup(...Array.from({ length: n }, (_, k) => { const p = grup(kotak(0.012, len, 0.06, bahan(c), [0, len / 2, 0], null, 0.005)); p.rotation.x = (k / n) * TAU; return p }), bola(0.05, bahan('#dddddd', { logam: 0.5, kasar: 0.3 }), [0, 0, 0], [1.4, 1, 1]))
}
function pesawat({ c = '#F4F6FA', aksen = '#3A7BE8', L = 3, mesin = 'jet', sayap = 1.5, kecil = false, kargo = false, rodaTurun = false }) {
  const r = kecil ? 0.17 : 0.26
  const badan = putar([[0, 0], [r * 0.6, 0.12], [r, 0.45], [r, L - 0.9], [r * 0.6, L - 0.2], [0.03, L]], bahan(c, { kasar: 0.3, logam: 0.2 }), [0, 0, 0], 32)
  badan.rotation.z = Math.PI / 2; badan.position.x = L / 2 // hidung di +X
  const yS = kargo ? r * 0.9 : -r * 0.3
  const g = grup(
    badan,
    tebal([[0.25, 0], [-0.25, sayap], [-0.55, sayap], [-0.35, 0]], 0.06, bahan(c, { kasar: 0.35 }), [0.05, yS, 0.1], [-Math.PI / 2, 0, 0], 0.02),
    tebal([[0.25, 0], [-0.25, sayap], [-0.55, sayap], [-0.35, 0]], 0.06, bahan(c, { kasar: 0.35 }), [0.05, yS, -0.1], [Math.PI / 2, 0, 0], 0.02),
    tebal([[0, 0], [-0.35, 0.75], [-0.6, 0.75], [-0.5, 0]], 0.05, bahan(aksen), [-L / 2 + 0.55, r * 0.7, 0], null, 0.02),
    tebal([[0, 0], [-0.25, 0.55], [-0.45, 0.55], [-0.4, 0]], 0.04, bahan(c), [-L / 2 + 0.45, 0.05, 0.05], [-Math.PI / 2, 0, 0], 0.015),
    tebal([[0, 0], [-0.25, 0.55], [-0.45, 0.55], [-0.4, 0]], 0.04, bahan(c), [-L / 2 + 0.45, 0.05, -0.05], [Math.PI / 2, 0, 0], 0.015),
    kotak(L * 0.7, 0.05, r * 2 + 0.01, bahan(aksen), [-0.1, -r * 0.1, 0], null, 0),
    kotak(0.22, 0.09, r * 1.4, kaca(), [L / 2 - 0.42, r * 0.55, 0], [0, 0, -0.3], 0.03),
  )
  if (!kecil) for (let i = 0; i < 9; i++) for (const z of [r, -r]) g.add(bola(0.03, bahan('#2B3A55'), [L / 2 - 0.8 - i * 0.2, r * 0.35, z * 0.98], [1, 1.3, 0.4]))
  const bal = []
  if (mesin === 'jet') for (const z of [0.6, -0.6]) {
    g.add(di(grup(tabung(0.12, 0.1, 0.45, bahan('#D8DCE3', { logam: 0.6, kasar: 0.3 }), [0, 0, 0], [0, 0, Math.PI / 2], 24), tabung(0.09, 0.09, 0.02, bahan('#333333'), [0.23, 0, 0], [0, 0, Math.PI / 2])), [0.15, yS - 0.16, z]))
  } else {
    const titik = mesin === 'depan' ? [[L / 2 + 0.03, 0, 0]] : [[0.45, yS, 0.65], [0.45, yS, -0.65], ...(kargo ? [[0.45, yS, 1.15], [0.45, yS, -1.15]] : [])]
    for (const p of titik) {
      if (mesin !== 'depan') g.add(tabung(0.08, 0.08, 0.4, bahan(c), [p[0] - 0.15, p[1], p[2]], [0, 0, Math.PI / 2], 16))
      const b = baling(3, kecil ? 0.28 : 0.3); b.position.set(p[0] + (mesin === 'depan' ? 0 : 0.06), p[1], p[2]); g.add(b); bal.push(b)
    }
  }
  if (rodaTurun || kecil) for (const [x, z] of [[L / 2 - 0.5, 0], [0, 0.3], [0, -0.3]]) g.add(kotak(0.03, 0.25, 0.03, bahan('#666666'), [x, -r - 0.08, z], null, 0), di(roda(0.07, 0.05), [x, -r - 0.2, z]))
  g.userData.tick = (t) => bal.forEach((b) => { b.rotation.x = t * 30 })
  return g
}
function helikopter(c = '#E8403A') {
  const rotor = grup(...[0, 1].map((k) => kotak(2.4, 0.02, 0.1, bahan('#2A2C33'), [0, 0, 0], [0, (k * Math.PI) / 2, 0], 0.01)), tabung(0.06, 0.06, 0.1, bahan('#444444'), [0, 0, 0]))
  rotor.position.set(0.05, 0.98, 0)
  const ekor = grup(...[0, 1].map((k) => kotak(0.05, 0.5, 0.015, bahan('#2A2C33'), [0, 0, 0], [0, 0, k * Math.PI / 2], 0.005)))
  ekor.position.set(-1.38, 0.72, 0.08)
  const g = grup(
    bola(0.5, bahan(c, { kasar: 0.3, logam: 0.25 }), [0.2, 0.55, 0], [1.35, 0.85, 0.85]),
    bola(0.42, kaca(), [0.45, 0.62, 0], [1.05, 0.75, 0.78]),
    pipa([[-0.3, 0.62, 0], [-0.9, 0.68, 0], [-1.35, 0.72, 0]], 0.08, bahan(c, { kasar: 0.3 })),
    tebal([[0, 0], [-0.15, 0.35], [-0.32, 0.35], [-0.25, 0]], 0.04, bahan(c), [-1.25, 0.74, 0], null, 0.01),
    tabung(0.05, 0.08, 0.2, bahan('#555555'), [0.05, 0.9, 0]),
    ...[0.32, -0.32].flatMap((z) => [kotak(1.3, 0.04, 0.04, bahan('#555555'), [0.2, 0.06, z], null, 0.015), kotak(0.04, 0.25, 0.04, bahan('#555555'), [0.5, 0.18, z * 0.85], [0.3 * Math.sign(z), 0, 0], 0), kotak(0.04, 0.25, 0.04, bahan('#555555'), [-0.1, 0.18, z * 0.85], [0.3 * Math.sign(z), 0, 0], 0)]),
    rotor, ekor,
  )
  g.userData.tick = (t) => { rotor.rotation.y = t * 22; ekor.rotation.z = t * 30 }
  return g
}
function balonUdara() {
  const warna = ['#E8403A', '#FFD84D', '#3AA0E8', '#2E9E5B']
  const pts = [[0.001, 1.05], [0.42, 1.25], [0.62, 1.7], [0.58, 2.15], [0.3, 2.45], [0.001, 2.5]].map(([x, y]) => new THREE.Vector2(x, y))
  const g = grup()
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 3, (i / 12) * TAU, TAU / 12), bahan(warna[i % 4], { kasar: 0.6, sisi: true }))
    m.castShadow = true; g.add(m)
  }
  const api = bola(0.07, unik('#FFB13B', { sinar: '#FF8A00', kuat: 2 }), [0, 0.92, 0], [1, 1.8, 1])
  g.add(kotak(0.42, 0.32, 0.42, bahan('#B07A45', { kasar: 0.9 }), [0, 0.16, 0], null, 0.04), ...[[0.18, 0.18], [-0.18, 0.18], [0.18, -0.18], [-0.18, -0.18]].map(([x, z]) => pipa([[x, 0.32, z], [x * 1.6, 1.08, z * 1.6]], 0.008, bahan('#6B4A33'))), tabung(0.06, 0.06, 0.12, bahan('#888888', { logam: 0.6 }), [0, 0.8, 0]), api)
  g.userData.tick = (t) => { const k = 0.7 + Math.abs(Math.sin(t * 7)) * 0.6; api.scale.set(k, 1.8 * k, k) }
  return g
}
function zeppelin() {
  const bal = baling(3, 0.25)
  bal.position.set(-1.45, 1, 0)
  const g = grup(bola(0.6, bahan('#D8DCE3', { kasar: 0.4, logam: 0.3 }), [0, 1, 0], [2.4, 1, 1]), kotak(0.7, 0.2, 0.3, bahan('#E8503A'), [0.1, 0.32, 0], null, 0.08), kotak(0.5, 0.08, 0.31, kaca(), [0.15, 0.34, 0], null, 0.02), kotak(0.04, 0.12, 0.04, bahan('#888888'), [0.1, 0.45, 0], null, 0), bal,
    ...[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => { const f = tebal([[0, 0], [-0.4, 0.38], [-0.55, 0.38], [-0.5, 0]], 0.04, bahan('#E8503A'), [0, 0, 0], null, 0.015); f.position.set(0, 0.5, 0); const p = grup(f); p.position.set(-1.0, 1, 0); p.rotation.x = a; return p }),
    kotak(1.6, 0.05, 1.21, bahan('#E8503A'), [0, 1, 0], null, 0))
  g.userData.tick = (t) => { bal.rotation.x = t * 25 }
  return g
}
function parasut() {
  const warna = ['#E8403A', '#FFFFFF']
  const kanopi = grup()
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 8, (i / 8) * TAU, TAU / 8, 0, Math.PI / 2.4), bahan(warna[i % 2], { kasar: 0.6, sisi: true }))
    m.scale.set(1, 0.55, 1); m.castShadow = true; kanopi.add(m)
  }
  kanopi.position.y = 1.4
  const tali = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU; return pipa([[Math.cos(a) * 0.8, 1.62, Math.sin(a) * 0.8], [0, 0.55, 0]], 0.006, bahan('#dddddd')) })
  const g = grup(kanopi, ...tali, di(orang('#FFB13B', '#FFB13B'), [0, -0.05, 0]), kapsul(0.04, 0.25, bahan('#FFB13B'), [0.04, 0.1, 0.08]), kapsul(0.04, 0.25, bahan('#FFB13B'), [0.04, 0.1, -0.08]))
  g.userData.tick = (t) => { g.rotation.z = Math.sin(t * 1.1) * 0.12; g.rotation.x = Math.sin(t * 0.8) * 0.08 }
  return g
}
function drone() {
  const rotor = []
  const g = grup(kotak(0.5, 0.12, 0.5, bahan('#2A2C33', { kasar: 0.4 }), [0, 0.3, 0], null, 0.05), bola(0.08, bahan('#111111', { kasar: 0.1 }), [0.26, 0.24, 0]), bola(0.04, bahan('#3A7BE8', { sinar: '#3A7BE8', kuat: 1.5 }), [-0.26, 0.32, 0]))
  for (const [x, z] of [[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) {
    g.add(kotak(Math.hypot(x, z), 0.05, 0.06, bahan('#2A2C33'), [x / 2, 0.32, z / 2], [0, -Math.atan2(z, x), 0], 0.02), tabung(0.06, 0.06, 0.1, bahan('#444444'), [x, 0.36, z]))
    const b = grup(kotak(0.5, 0.01, 0.06, bahan('#E8E8E8', { buram: 0.85 }), [0, 0, 0], null, 0.005)); b.position.set(x, 0.42, z); g.add(b); rotor.push(b)
    g.add(kotak(0.03, 0.25, 0.03, bahan('#333333'), [x * 0.5, 0.15, z * 0.5], null, 0))
  }
  g.userData.tick = (t) => rotor.forEach((b, i) => { b.rotation.y = t * 40 * (i % 2 ? 1 : -1) })
  return g
}
function glider() {
  return grup(
    bola(0.22, bahan('#F4F6FA', { kasar: 0.3 }), [0.5, 0.4, 0], [3.2, 0.9, 0.9]),
    bola(0.18, kaca(), [0.85, 0.5, 0], [1.6, 0.8, 0.85]),
    kotak(1.6, 0.06, 0.08, bahan('#F4F6FA'), [-0.6, 0.42, 0], null, 0.03),
    kotak(0.45, 0.03, 4.2, bahan('#F4F6FA', { kasar: 0.35 }), [0.45, 0.52, 0], null, 0.015),
    ...[2.08, -2.08].map((z) => kotak(0.46, 0.035, 0.05, bahan('#E8403A'), [0.45, 0.52, z], null, 0.01)),
    tebal([[0, 0], [-0.25, 0.5], [-0.45, 0.5], [-0.4, 0]], 0.04, bahan('#E8403A'), [-1.25, 0.44, 0], null, 0.01),
    kotak(0.25, 0.03, 0.9, bahan('#F4F6FA'), [-1.45, 0.88, 0], null, 0.01),
  )
}

/* ---------- alat berat ---------- */
function rantai(L = 1.4, x = 0, z = 0.45) {
  const g = grup(kotak(L, 0.36, 0.24, bahan('#2A2C33', { kasar: 0.85 }), [x, 0.2, z], null, 0.16))
  for (let i = 0; i < 4; i++) g.add(di(roda(0.13, 0.25, '#777777'), [x - L / 2 + 0.2 + (i * (L - 0.4)) / 3, 0.2, z]))
  return g
}
function ekskavator() {
  const ember = poros([0.65, -0.68, 0], tebal([[0, 0], [0.3, -0.05], [0.25, -0.3], [0.02, -0.25]], 0.32, bahan('#555555', { logam: 0.5, kasar: 0.5 }), [0, 0, 0], null, 0.02))
  const lengan2 = poros([1.0, 0.45, 0], kotak(0.9, 0.12, 0.12, bahan('#F2B530'), [0.35, -0.3, 0], [0, 0, -0.9], 0.03), ember)
  const lengan = poros([0.35, 0.85, 0.1], kotak(1.1, 0.16, 0.16, bahan('#F2B530'), [0.5, 0.2, 0], [0, 0, 0.4], 0.04), lengan2)
  const atas = grup(kotak(1.1, 0.5, 0.9, bahan('#F2B530', { kasar: 0.4 }), [-0.15, 0.72, 0], null, 0.06), kotak(0.45, 0.5, 0.45, bahan('#F2B530'), [0.1, 1.2, 0.18], null, 0.05), kotak(0.4, 0.35, 0.46, kaca(), [0.12, 1.22, 0.18], null, 0.02), kotak(0.4, 0.3, 0.9, bahan('#444444'), [-0.7, 0.75, 0], null, 0.04), lengan)
  const g = grup(rantai(1.4, 0, 0.42), rantai(1.4, 0, -0.42), kotak(0.6, 0.15, 0.6, bahan('#444444'), [0, 0.45, 0]), atas)
  g.userData.tick = (t) => {
    const f = (Math.sin(t * 1.3) + 1) / 2
    lengan.rotation.z = -0.2 + f * 0.45; lengan2.rotation.z = 0.3 - f * 0.6; ember.rotation.z = -0.6 + f * 1.1
    atas.rotation.y = Math.sin(t * 0.65) * 0.35
  }
  return g
}
function forklift() {
  const garpu = grup(kotak(0.5, 0.04, 0.08, bahan('#555555', { logam: 0.5 }), [0.25, -0.02, 0.18], null, 0), kotak(0.5, 0.04, 0.08, bahan('#555555', { logam: 0.5 }), [0.25, -0.02, -0.18], null, 0), kotak(0.04, 0.4, 0.55, bahan('#444444'), [0, 0.2, 0], null, 0), kotak(0.45, 0.35, 0.45, bahan('#C48A4E', { kasar: 0.9 }), [0.27, 0.2, 0], null, 0.03))
  garpu.position.set(0.5, 0.2, 0)
  const g = grup(
    kotak(1.0, 0.45, 0.8, bahan('#F2B530', { kasar: 0.4 }), [-0.1, 0.48, 0], null, 0.08),
    kotak(0.4, 0.5, 0.8, bahan('#333333'), [-0.45, 0.6, 0], null, 0.06),
    ...[[0.25, 0.38], [0.25, -0.38], [-0.3, 0.38], [-0.3, -0.38]].map(([x, z]) => kotak(0.04, 0.75, 0.04, bahan('#333333'), [x, 1.08, z], null, 0)),
    kotak(0.65, 0.04, 0.84, bahan('#333333'), [0, 1.46, 0], null, 0.01),
    kotak(0.08, 1.4, 0.08, bahan('#444444'), [0.46, 0.75, 0.25], null, 0), kotak(0.08, 1.4, 0.08, bahan('#444444'), [0.46, 0.75, -0.25], null, 0),
    garpu,
    ...sepasang(0.25, 0.24, 0.4, 0.24, 0.16), ...sepasang(-0.4, 0.2, 0.4, 0.2, 0.16),
  )
  g.userData.tick = (t) => { garpu.position.y = 0.2 + ((Math.sin(t * 1.2) + 1) / 2) * 0.8 }
  return g
}
function mesinGiling() {
  const d = grup(tabung(0.42, 0.42, 1.0, bahan('#9AA0A8', { logam: 0.6, kasar: 0.35 }), [0, 0, 0], [Math.PI / 2, 0, 0], 32)); d.position.set(0.75, 0.42, 0); d.userData.roda = 0.42
  return jalan(grup(d, kotak(0.25, 0.5, 1.06, bahan('#F2B530'), [0.75, 0.6, 0], null, 0.04), kotak(1.1, 0.5, 0.9, bahan('#F2B530', { kasar: 0.4 }), [-0.2, 0.55, 0], null, 0.08),
    kotak(0.55, 0.06, 0.9, bahan('#333333'), [-0.3, 1.35, 0]), ...[[-0.05, 0.4], [-0.05, -0.4], [-0.55, 0.4], [-0.55, -0.4]].map(([x, z]) => kotak(0.04, 0.55, 0.04, bahan('#333333'), [x, 1.08, z], null, 0)),
    ...sepasang(-0.55, 0.32, 0.48, 0.32, 0.2)))
}

/* ---------- kendaraan khas dan lainnya ---------- */
function becak() {
  const g = rangkaSepeda('#2E9E5B', 0.3)
  g.children[0].visible = false // roda depan sepeda diganti dua roda di bawah kursi penumpang
  const atap = putar([[0.001, 0], [0.5, 0.05], [0.52, 0.07]], bahan('#2E6BD8', { sisi: true }), [0.95, 1.3, 0], 20)
  atap.scale.set(0.9, 1, 1.05)
  g.add(kotak(0.6, 0.3, 0.9, bahan('#E8403A', { kasar: 0.5 }), [0.95, 0.55, 0], null, 0.08), kotak(0.1, 0.55, 0.9, bahan('#E8403A'), [0.68, 0.85, 0], null, 0.05), atap,
    ...[0.62, 1.28].flatMap((x) => [0.42, -0.42].map((z) => kotak(0.025, 0.6, 0.025, bahan('#333333'), [x, 1.0, z], null, 0))),
    ...sepasang(1.0, 0.3, 0.5, 0.3, 0.08), di(orang('#F2B530'), [-0.15, 0.55, 0]))
  return jalan(g)
}
function delman(kereta = false) {
  const kaki = []
  const coklat = bahan('#7A4A2A', { kasar: 0.7 })
  const kuda = grup(
    kapsul(0.22, 0.6, coklat, [0, 0.9, 0], [0, 0, Math.PI / 2]),
    pipa([[0.32, 1.0, 0], [0.48, 1.3, 0]], 0.1, coklat),
    kapsul(0.09, 0.25, coklat, [0.6, 1.35, 0], [0, 0, 1.2]),
    kotak(0.25, 0.25, 0.04, bahan('#2A1A10'), [0.4, 1.32, 0], [0, 0, 0.9], 0.02),
    ...[0.08, -0.08].map((z) => kerucut(0.04, 0.12, coklat, [0.52, 1.52, z])),
    ...[0.09, -0.09].map((z) => bola(0.025, bahan('#111111'), [0.6, 1.44, z])),
    pipa([[-0.4, 0.95, 0], [-0.55, 0.7, 0]], 0.04, bahan('#2A1A10')),
  )
  for (const [x, z] of [[0.28, 0.12], [0.28, -0.12], [-0.28, 0.12], [-0.28, -0.12]]) {
    const k = poros([x, 0.78, z], kapsul(0.05, 0.6, coklat, [0, -0.36, 0]), kotak(0.08, 0.06, 0.08, bahan('#222222'), [0, -0.72, 0], null, 0.02))
    kuda.add(k); kaki.push(k)
  }
  kuda.position.x = 0.75
  const atap = putar([[0.001, 0], [0.48, 0.02], [0.5, 0.05]], bahan('#2A2C55'), [-0.55, 1.15, 0], 24)
  const kotakK = kereta
    ? grup(kotak(0.9, 0.6, 0.8, bahan('#2A2C55', { kasar: 0.4 }), [-0.55, 0.85, 0], null, 0.1), kotak(0.5, 0.28, 0.81, kaca(), [-0.55, 0.95, 0], null, 0.03), atap, ...sepasang(-0.85, 0.32, 0.45, 0.32, 0.06), ...sepasang(-0.2, 0.25, 0.45, 0.25, 0.06))
    : grup(kotak(0.8, 0.12, 0.8, bahan(KAYU), [-0.55, 0.55, 0], null, 0.03), kotak(0.7, 0.3, 0.75, bahan('#E8403A', { kasar: 0.5 }), [-0.55, 0.75, 0], null, 0.08), ...[[-0.15, 0.38], [-0.15, -0.38], [-0.9, 0.38], [-0.9, -0.38]].map(([x, z]) => kotak(0.03, 0.55, 0.03, bahan(KAYU), [x, 0.95, z], null, 0)), kotak(0.9, 0.04, 0.9, bahan('#FFD84D'), [-0.55, 1.24, 0], null, 0.02), ...sepasang(-0.55, 0.38, 0.45, 0.38, 0.06))
  const g = grup(kuda, kotakK, kotak(0.9, 0.04, 0.04, bahan(KAYU), [0.15, 0.75, 0.22], null, 0), kotak(0.9, 0.04, 0.04, bahan(KAYU), [0.15, 0.75, -0.22], null, 0))
  return jalan(g, (t) => {
    kaki.forEach((k, i) => { k.rotation.z = Math.sin(t * 7 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45 })
    kuda.position.y = Math.abs(Math.sin(t * 7)) * 0.03
  })
}
function odong() {
  const warna = ['#E8403A', '#FFD84D', '#3AA0E8', '#2E9E5B']
  const g = grup()
  warna.forEach((c, i) => {
    const x = 0.9 - i * 0.62
    g.add(kotak(0.55, 0.35, 0.7, bahan(c, { kasar: 0.4 }), [x, 0.4, 0], null, 0.1), kotak(0.5, 0.04, 0.72, bahan('#ffffff'), [x, 0.95, 0], null, 0.02), ...[[0.22, 0.32], [-0.22, 0.32], [0.22, -0.32], [-0.22, -0.32]].map(([dx, z]) => kotak(0.025, 0.4, 0.025, bahan('#dddddd'), [x + dx, 0.75, z], null, 0)), ...sepasang(x, 0.13, 0.36, 0.13, 0.08))
  })
  g.add(bola(0.2, bahan('#E8403A'), [1.25, 0.6, 0]), bola(0.04, bahan('#111111'), [1.4, 0.68, 0.1]), bola(0.04, bahan('#111111'), [1.4, 0.68, -0.1]))
  const lampu = Array.from({ length: 8 }, (_, i) => bola(0.035, unik(warna[i % 4], { sinar: warna[i % 4], kuat: 1 }), [1.1 - i * 0.3, 1.0, 0.37]))
  g.add(...lampu)
  return jalan(g, (t) => lampu.forEach((l, i) => { l.material.emissiveIntensity = Math.sin(t * 6 + i) > 0 ? 2 : 0.2 }))
}
function gerobak() {
  return jalan(grup(kotak(1.0, 0.4, 0.75, bahan(KAYU, { kasar: 0.8 }), [0.15, 0.6, 0], null, 0.03), kotak(0.95, 0.05, 0.7, bahan('#7A522F'), [0.15, 0.8, 0], null, 0),
    ...[0, 1, 2].map((i) => bola(0.12, bahan(['#E8403A', '#FFB13B', '#7CC46A'][i]), [-0.1 + i * 0.25, 0.88, 0.05])),
    ...sepasang(0.15, 0.32, 0.42, 0.32, 0.07), kotak(0.8, 0.04, 0.04, bahan(KAYU), [-0.65, 0.75, 0.3], [0, 0, 0.2], 0), kotak(0.8, 0.04, 0.04, bahan(KAYU), [-0.65, 0.75, -0.3], [0, 0, 0.2], 0),
    kotak(0.04, 0.4, 0.04, bahan(KAYU), [0.5, 0.25, 0], null, 0)))
}
function stroller() {
  const kap = putar([[0.001, 0], [0.4, 0], [0.42, 0.02]], bahan('#2E6BD8', { sisi: true }), [-0.15, 0.8, 0], 24)
  return jalan(grup(
    putar([[0.001, 0], [0.32, 0.02], [0.4, 0.2], [0.38, 0.32]], bahan('#3AA0E8', { kasar: 0.5 }), [0.05, 0.42, 0], 32), kap,
    ...sepasang(0.3, 0.1, 0.25, 0.1, 0.05), ...sepasang(-0.3, 0.12, 0.25, 0.12, 0.05),
    pipa([[0.3, 0.1, 0.22], [0, 0.42, 0.22], [-0.3, 0.1, 0.22]], 0.015, krom()), pipa([[0.3, 0.1, -0.22], [0, 0.42, -0.22], [-0.3, 0.1, -0.22]], 0.015, krom()),
    pipa([[-0.2, 0.45, 0.22], [-0.5, 0.95, 0.22], [-0.5, 0.95, -0.22], [-0.2, 0.45, -0.22]], 0.018, krom()),
  ))
}
function kursiRoda(listrik = false) {
  const g = grup(
    kotak(0.45, 0.06, 0.45, bahan('#2E6BD8'), [0, 0.5, 0], null, 0.03), kotak(0.06, 0.45, 0.45, bahan('#2E6BD8'), [-0.22, 0.75, 0], null, 0.03),
    ...[0.27, -0.27].map((z) => { const w = grup(donat(0.32, 0.03, bahan(HITAM), [0, 0, 0]), donat(0.27, 0.012, krom(), [0, 0, 0.03]), ...Array.from({ length: 6 }, (_, k) => kotak(0.006, 0.6, 0.006, krom(), [0, 0, 0], [0, 0, (k / 6) * Math.PI], 0))); w.position.set(-0.05, 0.34, z); w.userData.roda = 0.32; return w }),
    ...sepasang(0.25, 0.07, 0.2, 0.07, 0.04),
    pipa([[-0.25, 0.95, 0.22], [-0.4, 0.95, 0.22]], 0.015, krom()), pipa([[-0.25, 0.95, -0.22], [-0.4, 0.95, -0.22]], 0.015, krom()),
    kotak(0.04, 0.04, 0.42, krom(), [0.25, 0.2, 0], null, 0),
  )
  if (listrik) g.add(kotak(0.3, 0.2, 0.36, bahan('#333333'), [-0.05, 0.3, 0], null, 0.04), kotak(0.08, 0.1, 0.06, bahan('#444444'), [0.12, 0.65, 0.26], null, 0.02), bola(0.025, bahan('#E8403A', { sinar: '#E8403A' }), [0.12, 0.71, 0.26]))
  return jalan(g)
}
function papanLuncur() {
  return jalan(grup(kotak(1.3, 0.04, 0.36, bahan('#E8403A', { kasar: 0.5 }), [0, 0.18, 0], null, 0.02), kotak(1.25, 0.005, 0.34, bahan('#222222', { kasar: 1 }), [0, 0.203, 0], null, 0),
    ...[0.42, -0.42].map((x) => kotak(0.08, 0.06, 0.3, krom(), [x, 0.13, 0], null, 0.01)), ...[0.42, -0.42].flatMap((x) => sepasang(x, 0.06, 0.15, 0.06, 0.05))))
}
function sepatuRoda() {
  const sepatu = (z) => grup(kotak(0.55, 0.22, 0.22, bahan('#FF8FB1', { kasar: 0.5 }), [0, 0.28, z], null, 0.08), kotak(0.22, 0.32, 0.22, bahan('#FF8FB1'), [-0.15, 0.5, z], null, 0.08), kotak(0.58, 0.05, 0.2, bahan('#ffffff'), [0, 0.15, z], null, 0.02),
    ...[0.18, -0.18].flatMap((x) => [di(roda(0.07, 0.06, '#FFD84D'), [x, 0.07, z + 0.06]), di(roda(0.07, 0.06, '#FFD84D'), [x, 0.07, z - 0.06])]))
  return jalan(grup(sepatu(0.2), di(sepatu(-0.2), [0.2, 0, 0])))
}
function otopet() {
  return jalan(grup(kotak(0.9, 0.05, 0.2, bahan('#3AA0E8'), [0, 0.12, 0], null, 0.02), pipa([[0.45, 0.1, 0], [0.42, 1.0, 0]], 0.025, krom()), kotak(0.04, 0.04, 0.5, bahan('#333333'), [0.42, 1.0, 0], null, 0.02), di(roda(0.09, 0.06, '#3AA0E8'), [0.48, 0.09, 0]), di(roda(0.09, 0.06, '#3AA0E8'), [-0.42, 0.09, 0])))
}
function kapalSelam() {
  const bal = baling(4, 0.2, '#C9A23A')
  bal.position.set(-1.12, 0, 0)
  const g = grup(bola(0.38, bahan('#F2B530', { kasar: 0.35, logam: 0.3 }), [0, 0, 0], [3, 1, 1]), kotak(0.45, 0.35, 0.18, bahan('#F2B530'), [0.1, 0.42, 0], null, 0.08), tabung(0.025, 0.025, 0.35, bahan('#666666'), [0.22, 0.72, 0]), kotak(0.12, 0.04, 0.04, bahan('#666666'), [0.27, 0.88, 0], null, 0.01),
    ...[0.5, 0, -0.5].flatMap((x) => [bola(0.09, kaca(), [x, 0.05, 0.36], [1, 1, 0.4]), bola(0.09, kaca(), [x, 0.05, -0.36], [1, 1, 0.4])]),
    tebal([[0, 0], [-0.2, 0.25], [-0.32, 0.25], [-0.3, 0]], 0.04, bahan('#C9A23A'), [-0.88, 0.1, 0], null, 0.01), bal)
  g.userData.tick = (t) => { bal.rotation.x = t * 14 }
  return g
}
function jetski() {
  return grup(tebal([[0.75, 0.15], [0.5, 0.32], [-0.55, 0.32], [-0.6, 0], [0.3, 0]], 0.5, bahan('#E8403A', { kasar: 0.3, logam: 0.2 }), [0, 0, 0], null, 0.06), kotak(0.5, 0.12, 0.25, bahan('#222222'), [-0.2, 0.42, 0], null, 0.05), pipa([[0.25, 0.35, 0], [0.18, 0.62, 0]], 0.03, bahan('#333333')), kotak(0.05, 0.05, 0.45, bahan('#333333'), [0.18, 0.62, 0], null, 0.02), di(orang('#2E6BD8', '#FFD84D'), [-0.15, 0.3, 0]))
}
function rakit() {
  return grup(...Array.from({ length: 6 }, (_, i) => tabung(0.1, 0.1, 1.4, bahan(i % 2 ? '#A0703F' : '#8A5A33', { kasar: 0.9 }), [0, 0.1, -0.5 + i * 0.2], [0, 0, Math.PI / 2], 14)),
    kotak(0.06, 0.04, 1.1, bahan('#6B4A33'), [0.5, 0.22, 0], null, 0), kotak(0.06, 0.04, 1.1, bahan('#6B4A33'), [-0.5, 0.22, 0], null, 0),
    tabung(0.025, 0.025, 1.2, bahan(KAYU), [0, 0.8, 0], null, 10), tebal([[0, 0], [0, 0.7], [0.55, 0.1]], 0.01, bahan('#F4F1E6', { sisi: true }), [0.02, 0.6, 0], null, 0))
}
function perahuKaret() {
  return grup(donat(0.55, 0.17, bahan('#F28C28', { kasar: 0.5 }), [0, 0.17, 0], [Math.PI / 2, 0, 0]), tabung(0.5, 0.5, 0.04, bahan('#333333'), [0, 0.04, 0], null, 32), kotak(0.12, 0.08, 0.9, bahan('#333333'), [0, 0.22, 0], null, 0.02), di(orang('#E8403A'), [0.1, 0.05, 0], null, 0.8))
}
// kereta gantung: kabin menggantung di kabel, bergerak dari kanan ke kiri
function keretaGantung(kecil = false) {
  const s = kecil ? 0.7 : 1
  const kabin = grup(
    kotak(0.8 * s, 0.7 * s, 0.7 * s, bahan(kecil ? '#E8403A' : '#3AA0E8', { kasar: 0.35 }), [0, 0.35 * s, 0], null, 0.1),
    kotak(0.82 * s, 0.32 * s, 0.6 * s, kaca(), [0, 0.45 * s, 0], null, 0.03), kotak(0.6 * s, 0.32 * s, 0.72 * s, kaca(), [0, 0.45 * s, 0], null, 0.03),
    kotak(0.04, 0.6 * s, 0.04, bahan('#555555'), [0, 0.95 * s, 0], null, 0), kotak(0.3, 0.08, 0.1, bahan('#555555'), [0, 1.26 * s, 0], null, 0.02),
  )
  const g = grup(tabung(0.015, 0.015, 3, bahan('#333333'), [0, 1.32 * s, 0], [0, 0, Math.PI / 2], 8), kabin)
  g.userData.tick = (t) => { kabin.position.x = 0.6 - ((t * 0.25) % 1.2); kabin.rotation.x = Math.sin(t * 2) * 0.04 }
  return g
}
function bajaj() {
  return jalan(grup(
    kotak(1.1, 0.7, 0.85, bahan('#2E6BD8', { kasar: 0.35, logam: 0.2 }), [0, 0.65, 0], null, 0.18),
    kotak(0.55, 0.3, 0.87, kaca(), [0.2, 0.85, 0], null, 0.05),
    kotak(1.0, 0.1, 0.9, bahan('#1F4FA8'), [-0.05, 1.03, 0], null, 0.05),
    bola(0.06, bahan(LAMPU, { sinar: '#FFE9A0' }), [0.56, 0.6, 0]),
    di(roda(0.2, 0.12), [0.45, 0.2, 0]), ...sepasang(-0.35, 0.2, 0.42, 0.2, 0.12),
  ))
}
function bemo() { return jalan(grup(badanMobil({ L: 1.7, W: 0.85, H: 0.6, kH: 0.32, kabin: [-0.8, 0.7], c: '#5A8FD0', atap: '#E8E2D2', rodaR: 0.2, rodaX: [-0.5], garis: '#E8E2D2' }), di(roda(0.2, 0.12), [0.6, 0.2, 0]))) }
function molen() {
  const drum = putar([[0.05, -0.7], [0.42, -0.35], [0.45, 0.25], [0.2, 0.7], [0.12, 0.75]], bahan('#F2F2F2', { kasar: 0.4 }), [0, 0, 0], 32)
  const spiral = pipa(Array.from({ length: 30 }, (_, i) => { const a = i * 0.5, y = -0.5 + i * 0.035; return [Math.cos(a) * 0.45, y, Math.sin(a) * 0.45] }), 0.02, bahan('#E8403A'))
  const d = grup(drum, spiral); d.rotation.z = Math.PI / 2 - 0.25
  const dd = grup(d); dd.position.set(-0.45, 0.95, 0)
  return jalan(truk({ c: '#E8403A', muatan: () => dd }), (t) => { d.rotation.y = t * 2.5 })
}
function mobilKemah() {
  return jalan(grup(badanMobil({ L: 2.4, W: 1, H: 0.85, kH: 0.3, kabin: [0.5, 1.0], c: '#F4F1E6', rodaR: 0.24, garis: '#E87A3A' }), kotak(1.2, 0.3, 0.95, bahan('#F4F1E6'), [0.2, 1.45, 0], null, 0.1), kotak(0.5, 0.25, 1.01, kaca(), [-0.5, 0.95, 0], null, 0.03)))
}
function rodaTiga() {
  const r = 0.28
  return jalan(grup(di(roda(r, 0.08, '#FFD84D'), [0.5, r, 0]), ...sepasang(-0.35, 0.18, 0.3, 0.18, 0.06), pipa([[0.5, r, 0], [0.4, 0.8, 0]], 0.03, bahan('#E8403A')), pipa([[0.42, 0.55, 0], [-0.35, 0.3, 0]], 0.035, bahan('#E8403A')),
    kotak(0.3, 0.06, 0.25, bahan('#333333'), [-0.1, 0.62, 0], null, 0.03), kotak(0.04, 0.04, 0.45, bahan('#333333'), [0.4, 0.82, 0], null, 0.02), kotak(0.05, 0.04, 0.62, bahan('#E8403A'), [-0.35, 0.18, 0], null, 0)))
}
function tandem() {
  const s = rangkaSepeda('#3AA0E8', 0.32)
  s.scale.x = 1.45
  return jalan(grup(s, di(orang('#E8403A', '#E8403A'), [0.1, 0.5, 0]), di(orang('#FFD84D', '#FFD84D'), [-0.45, 0.5, 0])))
}
function penyapu() {
  const sikat = [0.25, -0.25].map((z) => { const s = grup(tabung(0.2, 0.2, 0.05, bahan('#F2B530', { kasar: 1 }), [0, 0, 0], null, 20), ...Array.from({ length: 10 }, (_, k) => kotak(0.18, 0.02, 0.02, bahan('#8A5A3B'), [Math.cos(k * 0.63) * 0.12, -0.02, Math.sin(k * 0.63) * 0.12], [0, -k * 0.63, 0], 0))); s.position.set(0.85, 0.05, z); return s })
  return jalan(grup(badanMobil({ L: 1.8, W: 0.95, H: 0.7, kH: 0.45, kabin: [0.2, 0.85], c: '#F28C28', rodaR: 0.2, rodaX: [0.5, -0.55] }), ...sikat, tabung(0.03, 0.03, 0.4, bahan('#FFD84D', { sinar: '#FF9F00', kuat: 1 }), [0.5, 1.6, 0])), (t) => sikat.forEach((s, i) => { s.rotation.y = t * 8 * (i ? 1 : -1) }))
}
function muatanDerek(y) {
  return grup(kotak(1.2, 0.2, 0.8, bahan('#444444'), [-0.45, y + 0.1, 0], null, 0.03), pipa([[-0.2, y + 0.2, 0], [-0.7, y + 0.9, 0], [-1.25, y + 0.95, 0]], 0.05, bahan('#E8403A')), pipa([[-1.25, y + 0.95, 0], [-1.25, y + 0.45, 0]], 0.01, bahan('#333333')), donat(0.08, 0.02, krom(), [-1.25, y + 0.38, 0], null, Math.PI * 1.4))
}
function mobilKecil(c, x, y) { return di(badanMobil({ L: 1, W: 0.6, H: 0.25, kH: 0.2, kabin: [-0.25, 0.25], rodaR: 0.12, rodaX: [0.3, -0.3], c, y: 0.13 }), [x, y, 0]) }
// tambahan untuk model Kenney (koordinat model asli: menghadap +Z)
function esKrim(o) {
  const b = new THREE.Box3().setFromObject(o)
  const cone = grup(kerucut(0.18, 0.4, bahan('#D9A066', { kasar: 0.8 }), [0, 0.2, 0], [Math.PI, 0, 0]), bola(0.2, bahan('#FF8FB1', { kasar: 0.5 }), [0, 0.45, 0]), bola(0.14, bahan('#FFF4E6'), [0, 0.62, 0]))
  cone.scale.setScalar((b.max.y - b.min.y) * 0.9); cone.position.set(0, b.max.y - 0.02, 0); o.add(cone)
}
function petir(o) {
  const b = new THREE.Box3().setFromObject(o)
  const p = tebal([[0, 0.5], [0.25, 0.5], [0.1, 0.22], [0.3, 0.22], [-0.05, -0.25], [0.05, 0.08], [-0.12, 0.08]], 0.06, bahan('#FFD84D', { sinar: '#FFB800', kuat: 0.6 }), [0, 0, 0], null, 0.01)
  const k = (b.max.y - b.min.y) * 0.8
  p.scale.setScalar(k); p.position.set(0, b.max.y + k * 0.25, 0); p.rotation.y = Math.PI / 2; o.add(p)
}
function uapNode(o) {
  const b = new THREE.Box3().setFromObject(o)
  const h = b.max.y - b.min.y
  const a = asap([0, 0, 0], '#EEEEEE', 6, 1.4)
  a.scale.setScalar(h * 0.8); a.rotation.y = -Math.PI / 2
  a.position.set(0, b.max.y - h * 0.05, b.max.z - (b.max.z - b.min.z) * 0.18) // cerobong di depan lokomotif
  o.add(a); o.userData.tick2 = (t) => a.userData.tick(t)
}
// lampu sirene berkedip di atap model Kenney
function kedipNode({ model }) {
  const b = new THREE.Box3().setFromObject(model)
  const s = sirene(0, 0, 0.12)
  const tinggi = b.max.y - b.min.y
  s.scale.setScalar(tinggi * 0.45); s.position.set(0, b.max.y, 0)
  model.parent.add(s)
  model.userData.tick2 = (t) => s.userData.kedip(t)
}
const miringkan = (a) => ({ model }) => { model.parent.rotation.z = a }

/* ---------- resep: nama kata -> model ---------- */
const kenney = (kit, nama, o = {}) => ({ glb: K(kit, nama), putar: Math.PI / 2, ...o })
const mobilK = (nama, o = {}) => kenney('car-kit', nama, { panggung: 'jalan', gerak: rodaKenney(o.rodaLaju ?? 1), ...o })
const keretaK = (nama, o = {}) => kenney('train-kit', nama, { panggung: 'rel', laju: 4, ukuran: 2.4, jarak: 0.9, gerak: rodaKenney(1.5), ...o })
const kapalK = (nama, o = {}) => kenney('watercraft-kit', nama, { panggung: 'air', laju: 1.4, gerak: (t, { model }) => model.userData.tick2?.(t), ...o })
const kode = (buat, o = {}) => ({ buat: () => hidupkan(buat()), panggung: 'jalan', ...o })
const terbang = (buat, o = {}) => ({ buat: () => hidupkan(buat()), panggung: 'udara', laju: 3, ...o })

const RESEP = {
  mobil: mobilK('sedan'), 'mobil dari depan': mobilK('hatchback-sports', { kamera: 'depan' }),
  taksi: mobilK('taxi'), 'taksi dari depan': mobilK('taxi', { kamera: 'depan' }),
  'mobil polisi': mobilK('police', { siap: kedipNode }), 'mobil polisi dari depan': mobilK('police', { kamera: 'depan', siap: kedipNode }),
  ambulans: mobilK('ambulance', { siap: kedipNode }), 'mobil pemadam': mobilK('firetruck', { siap: kedipNode }),
  bus: kode(() => bus({})), 'bus dari depan': kode(() => bus({ c: '#2E9E5B' }), { kamera: 'depan' }),
  'bus listrik': kode(() => bus({ c: '#3AA0E8', tiang: true })), minibus: mobilK('van'), 'mobil keluarga': mobilK('suv'),
  'mobil bak': mobilK('truck-flat'), truk: mobilK('truck'),
  'truk gandeng': kode(() => jalan(truk({ c: '#3A7BE8', L: 3.2, muatan: (y, L, W) => kotak(L, 0.9, W, bahan('#E8E2D2', { kasar: 0.5 }), [-0.42, y + 0.45, 0], null, 0.04) }))),
  traktor: mobilK('tractor', { laju: 0.8, rodaLaju: 0.5 }), 'mobil balap': mobilK('race', { laju: 6, rodaLaju: 2 }),
  'motor balap': kode(() => motor({ c: '#E8403A', balap: true }), { laju: 5 }), skuter: kode(() => motor({ c: '#3AC0B0', skuter: true })),
  bajaj: kode(bajaj), sepeda: kode(() => jalan(rangkaSepeda('#E8403A')), { laju: 1.6 }), otopet: kode(otopet, { laju: 1.4 }),
  'papan luncur': kode(papanLuncur, { laju: 2 }), 'sepatu roda': kode(sepatuRoda, { laju: 1.6 }),
  'kereta salju': kenney('holiday-kit', 'sled', { panggung: 'salju', laju: 2.5 }),
  'kursi roda': kode(() => kursiRoda(false), { laju: 0.8 }), 'kursi roda listrik': kode(() => kursiRoda(true), { laju: 1 }),
  becak: kode(becak, { laju: 1.2 }), delman: kode(() => delman(false), { laju: 1.6 }), 'kereta kuda': kode(() => delman(true), { laju: 1.6 }),
  angkot: mobilK('van', { warna: '#3FB7A8' }), bemo: kode(bemo),
  ojek: kode(() => motor({ c: '#2E9E5B', pengendara: true })), 'odong-odong': kode(odong, { laju: 0.9 }), gerobak: kode(gerobak, { laju: 0.8 }),
  'mobil derek': kode(() => jalan(truk({ c: '#F2B530', L: 2.4, roda3: false, muatan: muatanDerek }))),
  'truk sampah': mobilK('garbage-truck', { laju: 1.2 }), 'truk molen': kode(molen),
  'truk tangki': kode(() => jalan(truk({ c: '#E8E2D2', muatan: (y, L, W) => grup(kapsul(0.42, L - 0.9, bahan('#D8DCE3', { logam: 0.7, kasar: 0.25 }), [-0.42, y + 0.45, 0], [0, 0, Math.PI / 2]), kotak(L - 0.4, 0.08, W * 0.85, bahan('#E8403A'), [-0.42, y + 0.45, 0], null, 0)) }))),
  ekskavator: { buat: () => hidupkan(ekskavator()), panggung: 'rumput', warnaTanah: '#B98A56' },
  buldoser: mobilK('tractor-shovel', { laju: 0.6, rodaLaju: 0.5 }), forklift: { buat: () => hidupkan(forklift()), panggung: 'lantai' },
  'mobil boks': mobilK('delivery'), 'mobil es krim': mobilK('van', { warna: '#FFC4DA', tambah: esKrim }),
  'bus tingkat': kode(() => bus({ c: '#D8302A', tingkat: true })), 'bus sekolah': kode(() => bus({ c: '#F2B530', c2: '#222222', sekolah: true })),
  'bus gandeng': kode(() => bus({ c: '#3A7BE8', gandeng: true, L: 2.6 })), 'mobil kemah': kode(mobilKemah),
  'mobil listrik': mobilK('hatchback-sports', { warna: '#8FE6D6', tambah: petir }), gokart: mobilK('kart-oobi', { laju: 3, rodaLaju: 2 }),
  'sepeda roda tiga': kode(rodaTiga, { laju: 0.8 }), 'sepeda tandem': kode(tandem, { laju: 1.4 }), 'kereta bayi': kode(stroller, { laju: 0.7 }),
  'jip safari': mobilK('suv-luxury', { warna: '#D8C49A' }), 'mobil pos': mobilK('delivery', { warna: '#F5A04A' }),
  'mesin giling jalan': kode(mesinGiling, { laju: 0.5 }),
  'truk pengangkut mobil': kode(() => jalan(truk({ c: '#E8403A', L: 3.4, muatan: (y, L) => grup(kotak(L, 0.06, 1, bahan('#888888', { logam: 0.5 }), [-0.42, y + 0.15, 0], null, 0), kotak(L, 0.06, 1, bahan('#888888', { logam: 0.5 }), [-0.42, y + 0.85, 0], null, 0), mobilKecil('#3AA0E8', 0.3, y + 0.2), mobilKecil('#F2B530', -1.1, y + 0.2), mobilKecil('#2E9E5B', 0.3, y + 0.9), mobilKecil('#FFFFFF', -1.1, y + 0.9)) }))),
  'mobil penyapu jalan': kode(penyapu, { laju: 0.6 }),
  // kereta
  'kereta uap': keretaK('train-locomotive-a', { laju: 2.5, tambah: uapNode }), 'gerbong kereta': keretaK('train-carriage-wood', { laju: 2.5 }),
  'kereta cepat': keretaK('train-electric-bullet-a', { laju: 9, angin: true }), 'kereta peluru': keretaK('train-electric-bullet-b', { laju: 11, angin: true }),
  'kereta api': keretaK('train-diesel-a'), 'kereta bawah tanah': keretaK('train-electric-subway-a', { laju: 5 }), 'kereta ringan': keretaK('train-electric-city-a'),
  trem: keretaK('train-tram-classic', { laju: 1.8 }), monorel: keretaK('train-electric-square-a', { laju: 5, lebarRel: 0.35 }),
  'kereta gunung': keretaK('train-locomotive-b', { laju: 2, tambah: uapNode }),
  'kereta gantung': { buat: () => keretaGantung(false), panggung: 'udara', laju: 0.6 }, 'kereta gantung kecil': { buat: () => keretaGantung(true), panggung: 'udara', laju: 0.6 },
  'kereta layang': keretaK('train-electric-double-a', { laju: 6, angin: true }),
  // air
  kapal: kapalK('ship-large', { laju: 0.8 }), 'kapal pesiar': kapalK('ship-ocean-liner', { laju: 0.8 }), 'kapal feri': kapalK('ship-small', { laju: 0.9 }),
  'perahu layar': kapalK('boat-sail-a', { laju: 1.2 }), 'perahu motor': kapalK('boat-speed-a', { laju: 3 }), speedboat: kapalK('boat-speed-e', { laju: 4 }),
  kano: kapalK('boat-row-small', { laju: 0.8, celup: 0.12 }), 'perahu dayung': kapalK('boat-row-large', { laju: 0.8, celup: 0.12 }),
  'kapal selam': { buat: () => hidupkan(kapalSelam()), panggung: 'laut' }, 'kapal pinisi': kapalK('boat-sail-b', { laju: 1 }),
  'perahu nelayan': kapalK('boat-fishing-small', { laju: 1 }), 'kapal tanker': kapalK('ship-cargo-b', { laju: 0.7 }), 'kapal tunda': kapalK('boat-tug-a', { laju: 1 }),
  jetski: { buat: jetski, panggung: 'air', laju: 4, celup: 0.08 }, rakit: { buat: rakit, panggung: 'air', laju: 0.5, celup: 0.1 },
  'perahu karet': { buat: perahuKaret, panggung: 'air', laju: 0.8, celup: 0.1 },
  // udara
  pesawat: terbang(() => pesawat({})), 'pesawat kecil': terbang(() => pesawat({ L: 1.9, kecil: true, mesin: 'depan', sayap: 1.1, aksen: '#E8403A' })),
  'pesawat lepas landas': terbang(() => pesawat({ rodaTurun: true }), { siap: miringkan(0.3) }), 'pesawat mendarat': terbang(() => pesawat({ rodaTurun: true, aksen: '#2E9E5B' }), { siap: miringkan(-0.12), laju: 2 }),
  helikopter: terbang(() => helikopter(), { laju: 1.5, jarak: 0.8 }), parasut: terbang(parasut, { laju: 0.8 }),
  'pesawat jet': terbang(() => pesawat({ c: '#8A96A8', aksen: '#4A5568', L: 2.6, sayap: 1.0 }), { laju: 6 }),
  'balon udara': terbang(balonUdara, { laju: 0.7 }), 'kapal udara': terbang(zeppelin, { laju: 1 }), 'pesawat layang': terbang(glider, { laju: 1.8 }),
  drone: terbang(drone, { laju: 1 }), 'pesawat kargo': terbang(() => pesawat({ c: '#B8C2CF', aksen: '#3A4A66', L: 3.2, mesin: 'baling', kargo: true, sayap: 1.8 }), { laju: 1.8 }),
}

export function resep(item) { return RESEP[item.nama] ?? null }
// berkas .glb Kenney yang dipakai (untuk skrip salin model)
export const GLB = [...new Set(Object.values(RESEP).map((r) => r.glb).filter(Boolean))]
