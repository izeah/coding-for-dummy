import { THREE, bahan, unik, bola, kerucut, grup, poros, TAU } from './alat.js'
import { loft, profil, aduk, bahanTitik, teksSisik, teksRambut, teksBulu, teksBintik, teksHalus, tungkai, rantai, mataNyata, pasangMata, gabung, pembatas, ik2, helai, halus, jendela, campur } from './loftLain.js'
import { panggungLain } from './panggungLain.js'

/* Resep 3D hewan revisi Desember 2026 (20 hewan): bentuk dan cara gerak dibuat mengikuti hewan aslinya.
   Badan, leher, kepala, dan ekor dibentuk sebagai satu permukaan mulus (loft) di sepanjang tulang punggung, diberi
   warna per titik (punggung gelap, perut terang) dan tekstur sisik/bulu. Kaki bersendi dan digerakkan dengan siklus
   langkah sungguhan (IK dua ruas), jadi telapak menapak dan tanah bergeser sejauh langkahnya (tidak tergelincir).
   Semua menghadap +X. Ukuran model diatur kotak pembatas tak terlihat (D = panjang), supaya kecepatan tanah
   (r.geser) bisa dihitung dalam satuan panggung: jarak model × 2 / D. */

const sin = Math.sin, cos = Math.cos, PI = Math.PI
const fr = (x) => x - Math.floor(x)
function hidup(g, tick) { g.userData.tick = tick; tick(0, 0); return g }
const mesh = (geo, mat, p = [0, 0, 0], s) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); if (s) m.scale.set(...s); m.castShadow = true; m.receiveShadow = true; return m }
const bulat = (r, mat, p, s) => mesh(new THREE.SphereGeometry(r, 24, 16), mat, p, s)
const cakar = (len, r, c = '#2A2622') => kerucut(r, len, bahan(c, { kasar: 0.35 }), [0, -len / 2, 0], [PI, 0, 0], 8)
// resep dengan panggung buatan panggungLain.js
const R = (buat, tempat, p = {}) => ({ buat, panggung: 'lain', tempat, tempatLain: panggungLain, ...p })
// jarak tempuh dari fungsi kecepatan periodik (dihitung sekali, lalu diinterpolasi)
function tempuh(v, periode, n = 400) {
  const tab = [0]
  for (let i = 1; i <= n; i++) tab.push(tab[i - 1] + v(((i - 0.5) / n) * periode) * (periode / n))
  return (t) => { const k = Math.floor(t / periode), f = ((t - k * periode) / periode) * n, i = Math.floor(f); return k * tab[n] + tab[i] + (tab[Math.min(n, i + 1)] - tab[i]) * (f - i) }
}
// lintasan telapak dalam satu siklus: menapak (bergeser ke belakang) lalu mengayun ke depan sambil terangkat
function langkah(fase, panjang, angkat, tapak = 0.6) {
  const p = fr(fase)
  if (p < tapak) return { x: panjang / 2 - (p / tapak) * panjang, y: 0, ayun: 0 }
  const q = (p - tapak) / (1 - tapak)
  return { x: -panjang / 2 + halus(q) * panjang, y: sin(q * PI) * angkat, ayun: q }
}

/* ---------- kaki burung / dinosaurus: paha, betis, tarsus, jari (IK) ---------- */
function kakiBurung({ paha, betis, tarsus, jari, mPaha, mBetis, mTarsus, mJari, cakarC = '#2A2622', jari4 = true, rJari = 0.035, lebarJari = 0.4 }) {
  const { akar, sendi } = rantai([{ len: paha[0], r0: paha[1], r1: paha[2], mat: mPaha }, { len: betis[0], r0: betis[1], r1: betis[2], mat: mBetis }, { len: tarsus[0], r0: tarsus[1], r1: tarsus[2], mat: mTarsus }])
  const pj = poros([0, -tarsus[0], 0])
  const satuJari = (rx, rz, l) => { const p = new THREE.Group(); p.rotation.set(rx, 0, rz); p.add(tungkai(l, rJari, rJari * 0.6, mJari, 8)); const c = cakar(l * 0.3, rJari * 0.7, cakarC); c.position.y = -l; p.add(c); return p }
  pj.add(satuJari(0, 0, jari), satuJari(lebarJari, 0, jari * 0.85), satuJari(-lebarJari, 0, jari * 0.85))
  if (jari4) pj.add(satuJari(0, PI, jari * 0.45))
  sendi[2].add(pj)
  // F: bola telapak relatif pangkal paha; bT: sudut tarsus (0 = tegak ke bawah, + = condong ke depan); bJ: tekuk jari
  const atur = (fx, fy, bT = 0.35, bJ = 0) => {
    const ax = fx - sin(bT) * tarsus[0], ay = fy + cos(bT) * tarsus[0]
    const [t1, t2] = ik2([0, 0], [ax, ay], paha[0], betis[0], 1)
    sendi[0].rotation.z = t1; sendi[1].rotation.z = t2; sendi[2].rotation.z = bT - t1 - t2
    pj.rotation.z = PI / 2 + bJ - bT
  }
  return { akar, atur }
}

/* ======================= DINOSAURUS (Tyrannosaurus rex) =======================
   Badan mendatar seperti jungkat-jungkit di atas pinggul, ekor kaku lurus ke belakang sebagai penyeimbang, kepala
   besar berahang kuat dengan gigi, lengan sangat kecil berjari dua, kaki belakang besar berjari tiga.
   Gerak: berjalan dua kaki (telapak menapak, badan naik-turun, ekor mengayun ke samping), sesekali mengaum. */
function trex() {
  const D = 5.3, k = 2 / D
  const mKulit = bahanTitik({ peta: teksSisik([10, 3]), timbul: teksSisik([10, 3]), kuatTimbul: 1.2, kasar: 0.75 })
  const warnaBadan = (u, d) => {
    let c = aduk('#E2D2A6', '#8C8250', (d.y + 0.35) / 0.6) // perut krem ke sisi
    c = aduk(c, '#5E5A34', (d.y - 0.25) / 0.5) // punggung gelap
    if (d.y > 0.2 && fr(u * 16) < 0.32 && u < 0.85) c = aduk(c, '#433F24', 0.65) // belang punggung
    return c
  }
  const dasar = [[-2.65, 1.1, 0], [-1.9, 1.32, 0], [-1.1, 1.6, 0], [-0.4, 1.82, 0], [0.3, 1.84, 0], [0.75, 1.92, 0], [1.05, 2.12, 0], [1.24, 2.36, 0]]
  const bentukBadan = profil([[0, 0.02, 0.03], [0.2, 0.1, 0.13], [0.38, 0.22, 0.28, 0.02], [0.56, 0.42, 0.5, -0.03], [0.7, 0.45, 0.56, -0.1, 2, 1.05], [0.82, 0.36, 0.46, -0.06], [0.91, 0.24, 0.3], [1, 0.21, 0.27]])
  const badanM = loft(dasar, bentukBadan, mKulit, { ring: 56, seg: 22, warna: warnaBadan, ulang: [1, 1] })
  badanM.frustumCulled = false
  const mWarna = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, map: teksSisik([2, 2]), bumpMap: teksSisik([2, 2]), bumpScale: 1 })
  const mKaki = mWarna('#7E7648'), mPahaW = mWarna('#77703F')
  // kepala: tengkorak besar agak kotak, rahang bawah berengsel
  const kepala = poros([1.2, 2.32, 0])
  const tengkorak = loft([[-0.2, 0.05, 0], [0.3, 0.02, 0], [0.75, -0.06, 0], [1.02, -0.12, 0]], [[0, 0.2, 0.22], [0.25, 0.25, 0.28, 0, 2.6, 0.7], [0.55, 0.21, 0.23, -0.01, 2.8, 0.6], [0.85, 0.15, 0.16, -0.02, 3, 0.55], [1, 0.1, 0.09, -0.02, 3]], mKulit, { ring: 28, seg: 20, warna: (u, d) => aduk(aduk('#C9B98A', '#8C8250', (d.y + 0.3) / 0.5), '#5E5A34', (d.y - 0.3) / 0.5) })
  const rahang = poros([-0.05, -0.12, 0])
  const rahangM = loft([[-0.12, 0.0, 0], [0.4, -0.05, 0], [0.92, -0.06, 0]], [[0, 0.17, 0.1], [0.3, 0.2, 0.1, -0.02, 2.4, 1.3], [0.75, 0.13, 0.07, -0.01, 2.6, 1.3], [1, 0.08, 0.05]], mKulit, { ring: 20, seg: 16, warna: (u, d) => aduk('#D8C8A0', '#8C8250', (d.y + 0.2) / 0.6) })
  const mulut = bulat(1, bahan('#9A3A3A', { kasar: 0.6 }), [0.4, 0.02, 0], [0.5, 0.03, 0.14])
  const gigi = bahan('#F4EEDC', { kasar: 0.3 })
  const gigiAtas = gabung([1, -1].flatMap((s) => Array.from({ length: 9 }, (_, i) => { const x = 0.12 + i * 0.095; const c = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08 - i * 0.003, 6), gigi); c.position.set(x, -0.15 - x * 0.08, s * (0.2 - i * 0.012)); c.rotation.x = PI; return c })), gigi)
  const gigiBawah = gabung([1, -1].flatMap((s) => Array.from({ length: 8 }, (_, i) => { const x = 0.15 + i * 0.09; const c = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 6), gigi); c.position.set(x, 0.07 - x * 0.06, s * (0.16 - i * 0.01)); return c })), gigi)
  rahang.add(rahangM, mulut, gigiBawah)
  const alis = [1, -1].map((s) => bulat(0.07, mKulit === null ? null : mWarna('#6E6A3E'), [0.3, 0.2, s * 0.17], [1.6, 0.6, 0.8]))
  const lubangHidung = [1, -1].map((s) => bulat(0.025, bahan('#2A2418'), [0.93, 0.0, s * 0.06], [1.4, 0.7, 0.8]))
  kepala.add(tengkorak, rahang, gigiAtas, ...alis, ...lubangHidung, ...pasangMata(0.045, '#D89A2A', [0.32, 0.12, 0.2], 0.55, { pupil: 'celah' }))
  // lengan kecil berjari dua
  const lengan = [1, -1].map((s) => {
    const l = rantai([{ len: 0.22, r0: 0.06, r1: 0.045, mat: mKaki }, { len: 0.2, r0: 0.04, r1: 0.03, mat: mKaki }])
    l.akar.position.set(0.62, 1.58, s * 0.3); l.akar.rotation.set(s * 0.25, 0, 0.6); l.sendi[1].rotation.z = 0.9
    const j = [0.25, -0.25].map((a) => { const c = cakar(0.07, 0.015); c.rotation.set(a, 0, 0); c.position.y = -0.2; return c })
    l.sendi[1].add(...j)
    return l
  })
  // kaki belakang
  const kaki = [1, -1].map((s) => {
    const k4 = kakiBurung({ paha: [0.78, 0.28, 0.16], betis: [0.72, 0.14, 0.08], tarsus: [0.42, 0.085, 0.06], jari: 0.26, mPaha: mPahaW, mBetis: mKaki, mTarsus: mKaki, mJari: mKaki, jari4: false, rJari: 0.05, lebarJari: 0.45 })
    k4.akar.position.set(-0.25, 1.62, s * 0.34)
    return k4
  })
  const badan = grup(badanM, kepala, ...lengan.map((l) => l.akar))
  const g = grup(badan, ...kaki.map((k4) => k4.akar), pembatas([-D / 2 - 0.05, 0, -0.6], [D / 2 - 0.05, 2.75, 0.6]))
  g.children.forEach((c) => { if (c !== badan && c.isGroup) c.position.x += 0.1 })
  badanM.position.x = 0.1; kepala.position.x += 0.1; lengan.forEach((l) => { l.akar.position.x += 0.1 })
  const P = 1.3, L = 0.95 // periode langkah, panjang langkah
  const pts = dasar.map((p) => [...p])
  return hidup(g, (t) => {
    const fase = t / P
    const naik = -Math.abs(cos(fase * TAU)) * 0.05
    badan.position.y = naik; badan.rotation.z = sin(fase * TAU * 2) * 0.012
    kaki.forEach((k4, i) => {
      const f = langkah(fase + i * 0.5, L, 0.22)
      k4.atur(f.x, -1.62 - naik + f.y + 0.06, 0.32 + f.ayun * 0.5 - (0.5 - f.x / L) * 0.15, -f.ayun * 0.6)
      k4.akar.position.y = 1.62
    })
    // ekor mengayun ke samping, sedikit naik-turun
    for (let i = 0; i < pts.length; i++) { const x = dasar[i][0], e = Math.max(0, (-0.3 - x) / 2.35); pts[i][2] = sin(fase * TAU - x * 0.8) * 0.22 * e ** 1.5; pts[i][1] = dasar[i][1] + sin(fase * TAU * 2 + 1) * 0.04 * e }
    badanM.userData.bentuk(pts)
    // mengaum tiap 7 detik
    const aum = jendela(t % 7, 4.2, 4.7, 5.6, 6.2)
    kepala.rotation.z = aum * 0.35 + sin(fase * TAU * 2) * 0.03
    rahang.rotation.z = -aum * 0.65 - Math.max(0, sin(t * 0.9)) * 0.04
    lengan.forEach((l, i) => { l.akar.rotation.z = 0.6 + sin(fase * TAU + i) * 0.12 })
  })
}

/* ======================= PENGUIN (penguin kaisar) =======================
   Tubuh tegak berbentuk torpedo, punggung abu kehitaman, perut putih, dada kuning pucat, bercak telinga jingga-kuning,
   kepala hitam, paruh panjang hitam dengan garis jingga, sirip kaku. Gerak: berjalan terhuyung (waddle) dengan
   langkah pendek, lalu meluncur di atas perut (tobogganing) didorong kaki dan sirip, kemudian berdiri lagi. */
function penguin(st) {
  const D = 1.45, k = 2 / D
  const warna = (u, d) => {
    const depan = (d.x - 0.05) / 0.3
    let c = aduk('#2E3440', '#F7F5EE', depan) // punggung - perut
    if (u > 0.55 && u < 0.8) c = aduk(c, aduk('#F7F5EE', '#F4DD8A', (u - 0.55) / 0.2), depan) // dada kuning pucat
    if (u > 0.78) c = aduk('#121418', c, (0.82 - u) / 0.04) // kepala hitam
    const telinga = jendela(u, 0.72, 0.78, 0.86, 0.9) * halus((Math.abs(d.z) - 0.45) / 0.3) * halus((d.x + 0.3) / 0.4)
    c = aduk(c, '#F2A93A', telinga)
    return c
  }
  const tubuh = loft([[0.02, 0.1, 0], [0, 0.38, 0], [0.01, 0.7, 0], [0.05, 0.96, 0], [0.09, 1.13, 0], [0.12, 1.27, 0]],
    [[0, 0.16, 0.14], [0.12, 0.31, 0.29, 0.01], [0.38, 0.35, 0.33, 0.035], [0.62, 0.26, 0.25, 0.02], [0.76, 0.17, 0.18], [0.88, 0.165, 0.175, 0.01], [1, 0.07, 0.07]],
    bahanTitik({ peta: teksBulu([6, 6]), kasar: 0.6 }), { ref: [1, 0, 0], ring: 44, seg: 22, warna })
  const paruh = grup(
    loft([[0, 0, 0], [0.15, -0.015, 0], [0.3, -0.05, 0]], [[0, 0.045, 0.05], [0.6, 0.03, 0.03], [1, 0.006, 0.006]], bahanTitik({ kasar: 0.35 }), { ring: 12, seg: 10, warna: (u, d) => (d.y < -0.2 && u < 0.75 ? '#F08A4A' : '#141414') }),
  )
  paruh.position.set(0.24, 1.16, 0); paruh.rotation.z = -0.15
  const mata = pasangMata(0.022, '#3A2414', [0.17, 1.19, 0.11], 0.6)
  const sirip = [1, -1].map((s) => {
    const p = poros([0.0, 0.88, s * 0.31])
    p.add(bulat(1, bahan('#2A303A', { kasar: 0.6 }), [0, -0.27, s * 0.01], [0.09, 0.3, 0.035]), bulat(1, bahan('#F2F0EA', { kasar: 0.6 }), [0.005, -0.25, -s * 0.012], [0.075, 0.27, 0.02]))
    p.rotation.x = s * 0.12
    return p
  })
  const mKaki = bahan('#3A3A40', { kasar: 0.7 })
  const kaki = [1, -1].map((s) => {
    const p = poros([0.05, 0.08, s * 0.12])
    p.add(...[-0.35, 0, 0.35].map((a) => { const j = tungkai(0.13, 0.03, 0.02, mKaki, 8); j.rotation.set(a, 0, PI / 2); j.position.y = -0.04; return j }), bulat(0.05, mKaki, [0, -0.02, 0], [1.2, 0.6, 1]))
    return p
  })
  const ekor = kerucut(0.08, 0.16, bahan('#22262E'), [-0.2, 0.12, 0], [0, 0, 2.2], 8)
  const isi = grup(tubuh, paruh, ...mata, ...sirip, ...kaki, ekor)
  const rangka = poros([0, 0, 0], isi)
  const g = grup(rangka, pembatas([-D / 2, 0, -0.42], [D / 2, 1.34, 0.42]))
  return hidup(g, (t) => {
    const c = t % st.periode
    const turun = halus((c - 6) / 0.6) * (1 - halus((c - 9.4) / 0.7))
    const luncur = turun > 0.98 ? 1 : 0
    const f = t * 2.6
    const goyang = (1 - turun) * sin(f * PI)
    rangka.rotation.z = -turun * 1.5
    rangka.position.set(-turun * 0.62, turun * 0.34, 0)
    isi.rotation.x = goyang * 0.14
    isi.position.y = Math.abs(sin(f * PI)) * 0.025 * (1 - turun)
    kaki.forEach((kk, i) => { const angkat = Math.max(0, (i ? -1 : 1) * sin(f * PI)); kk.position.y = 0.08 + angkat * 0.05 * (1 - turun); kk.rotation.z = luncur ? 1.3 + sin(t * 9 + i * PI) * 0.4 : turun * 1.2 })
    sirip.forEach((p, i) => { const s = i ? -1 : 1; p.rotation.x = s * (0.14 + Math.abs(goyang) * 0.12 + turun * 0.5) ; p.rotation.z = luncur ? sin(t * 7 + i * PI) * 0.6 - 0.3 : 0 })
    paruh.rotation.z = -0.15 + turun * 0.5
  })
}

/* ======================= IKAN BUNTAL =======================
   Ikan kecil lonjong berkepala besar, mata besar, mulut kecil seperti paruh, sirip dada mengepak cepat, sirip punggung
   dan dubur di belakang, ekor membulat. Punggung kuning kecokelatan berbintik, perut putih. Gerak: berenang pelan
   dengan sirip, lalu tiba-tiba menelan air dan mengembung jadi bola berduri, mengapung sebentar, lalu mengempis lagi. */
function ikanBuntal() {
  const RB = 0.64
  const tulangA = [[-0.58, 0, 0], [-0.2, 0.01, 0], [0.2, 0.02, 0], [0.52, 0, 0]]
  const tulangB = [[-RB, 0, 0], [-0.2, 0, 0], [0.2, 0, 0], [RB, 0, 0]]
  const pA = profil([[0, 0.05, 0.06], [0.22, 0.17, 0.19, 0.01], [0.55, 0.27, 0.28, 0.01, 2, 1.08], [0.82, 0.26, 0.26], [0.95, 0.15, 0.14], [1, 0.05, 0.05]])
  const pB = (u) => { const x = 2 * u - 1, r = Math.max(0.06, RB * Math.sqrt(Math.max(0, 1 - x * x * 0.985))); return [r, r, 0, 2, 1] }
  const warna = (u, d) => aduk('#F6F2E2', aduk('#C9AE5E', '#9C8540', (d.y - 0.3) / 0.6), (d.y + 0.15) / 0.35)
  const mBadan = bahanTitik({ peta: teksBintik([4, 3], 200, 0.5), kasar: 0.45 })
  const ring = 40, seg = 24
  const badan = loft(tulangA, pA, mBadan, { ring, seg, warna })
  const bola2 = loft(tulangB, pB, mBadan, { ring, seg })
  const geo = badan.geometry
  geo.morphAttributes.position = [bola2.geometry.attributes.position]
  geo.morphAttributes.normal = [bola2.geometry.attributes.normal]
  badan.updateMorphTargets()
  const titik = (geoX, i, j) => { const n = i * (seg + 1) + j; const p = geoX.attributes.position, q = geoX.attributes.normal; return [new THREE.Vector3(p.getX(n), p.getY(n), p.getZ(n)), new THREE.Vector3(q.getX(n), q.getY(n), q.getZ(n))] }
  const pasang = (i, j) => { const [a, na] = titik(geo, i, j), [b, nb] = titik(bola2.geometry, i, j); return { a, b, na, nb } }
  // duri: tegak saat mengembung, rebah di badan saat mengempis
  const tempatDuri = []
  for (let i = 5; i < ring - 4; i += 2) for (let j = 0; j < seg; j += 2) tempatDuri.push(pasang(i, j + (i % 4 ? 1 : 0)))
  const duriGeo = new THREE.ConeGeometry(0.018, 0.15, 5); duriGeo.translate(0, 0.075, 0)
  const duri = new THREE.InstancedMesh(duriGeo, bahan('#E8DDB8', { kasar: 0.5 }), tempatDuri.length)
  duri.castShadow = true; duri.frustumCulled = false
  // mata, mulut, sirip mengikuti permukaan
  const mataP = [1, -1].map((s) => { const m = mataNyata(0.07, '#2E6A5A', { kelopak: bahan('#B9A05A') }); return { m, s, t: pasang(Math.round(ring * 0.8), Math.round(seg * (s > 0 ? 0.4 : 0.1))) } })
  const mulut = grup(bulat(0.045, bahan('#D9C9A0', { kasar: 0.5 }), [0, 0.015, 0], [0.8, 0.6, 1]), bulat(0.04, bahan('#C9B990', { kasar: 0.5 }), [0, -0.02, 0], [0.8, 0.6, 1]))
  const mSirip = bahan('#E0C878', { buram: 0.75, sisi: true, kasar: 0.4 })
  const lembar = (w, h) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w * 0.3, h * 1.1, w, h * 0.9); s.quadraticCurveTo(w * 1.1, 0, w, -h * 0.9); s.quadraticCurveTo(w * 0.3, -h * 1.1, 0, 0); return mesh(new THREE.ShapeGeometry(s, 10), mSirip) }
  const siripDada = [1, -1].map((s) => { const p = new THREE.Group(); const l = lembar(0.16, 0.1); l.rotation.y = s > 0 ? -PI / 2 + 0.4 : PI / 2 - 0.4; p.add(l); return { p, s, t: pasang(Math.round(ring * 0.64), Math.round(seg * (s > 0 ? 0.5 : 0))) } })
  const ekor = new THREE.Group(); const ek = lembar(0.26, 0.2); ek.rotation.y = PI; ekor.add(ek)
  const punggung = new THREE.Group(); const sp = lembar(0.14, 0.07); sp.rotation.z = PI / 2 + 0.6; punggung.add(sp)
  const dubur = new THREE.Group(); const sd = lembar(0.12, 0.06); sd.rotation.z = -PI / 2 - 0.6; dubur.add(sd)
  const tPunggung = pasang(Math.round(ring * 0.22), Math.round(seg * 0.5) - Math.round(seg * 0.25) + seg / 4 * 2 - seg / 2 + seg / 2)
  const tDubur = pasang(Math.round(ring * 0.22), 0)
  const tEkor = pasang(0, 0), tMulut = pasang(ring - 1, 0)
  const g = grup(badan, duri, mulut, ekor, punggung, dubur, ...mataP.map((x) => x.m), ...siripDada.map((x) => x.p), pembatas([-0.95, -0.7, -0.7], [0.9, 0.7, 0.7]))
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3(), n = new THREE.Vector3(), sk = new THREE.Vector3()
  const di = (o, x, k) => o.position.lerpVectors(x.a, x.b, k)
  return hidup(g, (t) => {
    const c = t % 8.5
    let kb = halus((c - 3) / 0.7) * (1 - halus((c - 6) / 1.1))
    kb = Math.min(1, kb * (1 + sin(c * 18) * 0.03 * (c > 3 && c < 3.7 ? 1 : 0)))
    badan.morphTargetInfluences[0] = kb
    tempatDuri.forEach((x, i) => {
      tmp.lerpVectors(x.a, x.b, kb)
      n.lerpVectors(x.na, x.nb, kb).normalize()
      const rebah = new THREE.Vector3(-1, 0, 0).addScaledVector(n, 0.35).normalize()
      n.lerp(rebah, 1 - kb).normalize()
      Q.setFromUnitVectors(Y, n)
      sk.setScalar(0.25 + kb * 0.85)
      M.compose(tmp.addScaledVector(n, -0.01), Q, sk)
      duri.setMatrixAt(i, M)
    })
    duri.instanceMatrix.needsUpdate = true
    mataP.forEach(({ m, t: x }) => { di(m, x, kb); m.position.x -= 0.02 })
    di(mulut, tMulut, kb); mulut.position.x += 0.02
    di(ekor, tEkor, kb); ekor.position.x -= 0.02
    di(punggung, tPunggung, kb); di(dubur, tDubur, kb)
    siripDada.forEach(({ p, s, t: x }, i) => { di(p, x, kb); p.rotation.x = s * (0.2 + sin(t * 16 + i * PI) * 0.45) })
    ekor.rotation.y = sin(t * 5) * 0.4 * (1 - kb * 0.7)
    g.rotation.y = sin(t * 0.9) * 0.25 * (1 - kb) + kb * sin(t * 0.6) * 0.5
    g.rotation.z = kb * sin(t * 0.8) * 0.15
  })
}

export const RESEP_LAIN = {
  dinosaurus: R(trex, 'purba', { geser: (t) => (0.95 / (1.3 * 0.6)) * t * (2 / 5.3), kamera: 'serong', jarak: 1.0 }),
  penguin: (() => { const st = { periode: 11 }; const v = (t) => { const c = t % st.periode; const turun = halus((c - 6) / 0.6) * (1 - halus((c - 9.4) / 0.7)); return 0.3 * (1 - turun) + 1.3 * (turun > 0.98 ? 1 : 0) }; const d = tempuh(v, st.periode); return R(() => penguin(st), 'es', { geser: (t) => d(t) * (2 / 1.45), kamera: 'serong' }) })(),
  'ikan buntal': { buat: ikanBuntal, panggung: 'laut', kamera: 'serong', jarak: 1.1 },
}
