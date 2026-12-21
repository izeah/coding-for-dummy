import { THREE, bahan, grup, poros, TAU } from './alat.js'
import { loft, profil, aduk, bahanTitik, teksSisik, teksBintik, teksHalus, tungkai, rantai, mataNyata, pasangMata, gabung, pembatas, halus, jendela, fr, hidup, mesh, bulat, cakar, tempuh, langkah, kaki3d } from './loftLain.js'
import { panggungLain } from './panggungLain.js'

/* Hewan revisi Desember 2026, bagian reptil, amfibi, dan serangga: kadal, buaya, kura-kura, ular, katak, ulat, kecoak.
   Semua menghadap +X, alas y = 0. Ukuran model diatur kotak pembatas (lebar D), jadi jarak tempuh model × ukuran / D
   = pergeseran tanah panggung (r.geser), supaya telapak tidak tergelincir. */

const sin = Math.sin, cos = Math.cos, PI = Math.PI
const R = (buat, tempat, p = {}) => ({ buat, panggung: 'lain', tempat, tempatLain: panggungLain, ...p })
// resep yang lajunya berubah-ubah: kec(t) 0..1 × vmaks, berulang tiap periode
function resepLaju(buat, tempat, { kec, vmaks, periode, D, ukuran = 2, ...p }) {
  const jarak = tempuh((t) => kec(t % periode) * vmaks, periode)
  return R(() => buat(jarak, kec), tempat, { geser: (t) => jarak(t) * (ukuran / D), ukuran, ...p })
}
const kilap = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: o.kasar ?? 0.35, clearcoat: o.lapis ?? 0.8, clearcoatRoughness: 0.2, map: o.peta ?? null })

/* ---------- reptil merangkak (kadal, buaya) ----------
   Tulang punggung meliuk: gelombang berdiri pada badan (bahu dan pinggul berputar berlawanan, seperti kadal asli)
   ditambah gelombang berjalan pada ekor. Kaki mengangkang dengan langkah diagonal (trot): depan kanan bersama
   belakang kiri. Kepala dipasang di ujung tulang dan mengikuti arahnya. */
function merangkak(c, jarak, kec) {
  const tulang = c.tulang
  const pts = tulang.map(([x, y]) => [x, y, 0])
  const badan = loft(pts, c.bentuk, c.mat, { ring: c.ring ?? 56, seg: c.seg ?? 20, warna: c.warna, geser: c.geser, ulang: c.ulang })
  badan.frustumCulled = false
  const xh = c.pinggul.x, xs = c.bahu.x, bentang = xs - xh, xe = tulang[0][0]
  const kaki = []
  for (const [depan, k] of [[false, c.kakiB], [true, c.kakiD]]) for (const s of [1, -1]) {
    const kk = kaki3d(k.a, k.b, k.r, k.mat)
    if (c.telapak) kk.ujung.add(c.telapak(s, depan))
    kaki.push({ kk, s, depan, k, f0: depan ? (s > 0 ? 0 : 0.5) : (s > 0 ? 0.5 : 0) })
  }
  c.kepala.rotation.order = 'YZX'
  const g = grup(badan, c.kepala, ...kaki.map((x) => x.kk.grup))
  const y0 = (x) => { for (let i = 1; i < tulang.length; i++) if (x <= tulang[i][0]) { const a = tulang[i - 1], b = tulang[i]; return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]) } return tulang[tulang.length - 1][1] }
  return hidup(g, (t) => {
    const d = jarak(t), v = kec(t % c.periode)
    const ph = ((d * c.tapak) / c.L) * TAU
    const A = c.ayun * (0.25 + 0.75 * v), At = c.ayunEkor * (0.35 + 0.65 * v)
    const ex = c.ekstra ? c.ekstra(t, v) : {}
    const dada = ex.dada ?? 0
    const zAt = (x) => {
      const dasar = A * cos(ph) * sin((PI * (x - xh)) / bentang)
      if (x >= xh) return x <= xs ? dasar : dasar * 0.5
      const e = (xh - x) / (xh - xe)
      return dasar * Math.exp(-(xh - x) / 0.35) + At * sin(ph - (xh - x) * c.kEkor + (ex.ekorFase ?? 0)) * e ** 1.3
    }
    const yAt = (x) => y0(x) + dada * halus((x - xh) / bentang) + (ex.naik ?? 0)
    for (const p of pts) { p[2] = zAt(p[0]); p[1] = yAt(p[0]) }
    badan.userData.bentuk(pts)
    const n = pts.length, a = pts[n - 2], b = pts[n - 1]
    c.kepala.position.set(...b)
    c.kepala.rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0]) * 0.7 + (ex.toleh ?? 0)
    c.kepala.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]) + (ex.angguk ?? 0)
    for (const { kk, s, depan, k, f0 } of kaki) {
      const xg = depan ? xs : xh
      const sl = (zAt(xg + 0.02) - zAt(xg - 0.02)) / 0.04, nn = Math.hypot(1, sl)
      const H = [xg + (-sl / nn) * k.lebar * s, yAt(xg) - k.turun, zAt(xg) + (1 / nn) * k.lebar * s]
      const f = langkah(ph / TAU + f0, c.L, c.angkat * Math.min(1, v * 3), c.tapak)
      kk.atur(H, [xg + k.maju + f.x, f.y, s * k.sebar + zAt(xg) * 0.5], [depan ? -0.4 : 0.3, 1, s * k.kutub])
      kk.ujung.rotation.y = -s * (depan ? 0.35 : 0.6) + f.ayun * s * 0.3
    }
  })
}
// telapak berjari panjang (kadal, buaya): jari menyebar mendatar ke depan dan samping
function telapak(n, pj, r, mat, cakarC, selaput) {
  return (s) => {
    const g = new THREE.Group()
    const jari = Array.from({ length: n }, (_, i) => {
      const a = (i / (n - 1) - 0.5) * 1.5
      const p = new THREE.Group(); p.rotation.set(0, -a, 0)
      const j = tungkai(pj * (1 - Math.abs(i - (n - 1) * 0.6) * 0.12), r, r * 0.6, mat, 6); j.rotation.z = PI / 2 - 0.12; p.add(j)
      return p
    })
    g.add(...jari, bulat(r * 1.6, mat, [0, 0.005, 0], [1.3, 0.6, 1.3]))
    if (cakarC) jari.forEach((p) => { const c = cakar(r, r * 0.5, cakarC); c.rotation.z = PI / 2 + 0.3; c.position.set(pj * 0.95, -0.005, 0); p.add(c) })
    if (selaput) { const w = new THREE.Mesh(new THREE.CircleGeometry(pj * 0.75, 12, -0.75, 1.5), bahan(selaput, { sisi: true, kasar: 0.8 })); w.rotation.x = -PI / 2; w.position.y = 0.004; g.add(w) }
    g.scale.z = s
    return g
  }
}

/* ======================= KADAL (kadal kebun, Eutropis multifasciata) =======================
   Badan ramping licin bersisik mengkilap cokelat keperakan dengan garis-garis gelap memanjang, sisi badan gelap
   berbintik putih dan sapuan jingga, perut krem, ekor lebih panjang dari badan, kepala runcing, kaki pendek
   mengangkang berjari lima panjang. Gerak: lari cepat sebentar sambil badan dan ekor meliuk S, berhenti,
   menoleh dan menjulurkan lidah, lalu lari lagi. */
function kadal(jarak, kec) {
  const mKulit = bahanTitik({ peta: teksSisik([14, 3], 0.7), timbul: teksSisik([14, 3], 0.7), kuatTimbul: 0.6, kasar: 0.35 })
  const warna = (u, d) => {
    let c = aduk('#EFE4C8', '#6A5236', (d.y + 0.45) / 0.35) // perut krem ke sisi gelap
    const sisi = 1 - halus((Math.abs(d.y) - 0.15) / 0.25)
    if (sisi > 0.3 && u > 0.45 && u < 0.9) c = aduk(c, fr(u * 37) < 0.3 && fr(u * 11) > 0.5 ? '#F4F0E0' : '#D8832E', 0.35 * sisi) // sisi: jingga dan bintik putih
    c = aduk(c, '#9C7A4E', halus((d.y - 0.25) / 0.3)) // punggung cokelat perunggu
    if (d.y > 0.35 && Math.abs(fr(Math.abs(d.z) * 3.2) - 0.5) < 0.12) c = aduk(c, '#3E2E1C', 0.7) // garis gelap memanjang
    if (u < 0.45 && d.y > 0.2 && fr(u * 22) < 0.25) c = aduk(c, '#5E4630', 0.5)
    return c
  }
  const mKaki = new THREE.MeshStandardMaterial({ color: '#8A6E48', roughness: 0.5, map: teksSisik([2, 2], 0.6) })
  const kepala = new THREE.Group()
  const tKepala = loft([[-0.06, 0, 0], [0.08, 0.004, 0], [0.2, -0.008, 0], [0.27, -0.02, 0]], [[0, 0.06, 0.05], [0.3, 0.068, 0.052, 0.004, 2.6, 0.75], [0.7, 0.045, 0.034, 0, 2.6, 0.7], [1, 0.012, 0.01]], mKulit, {
    ring: 20, seg: 16, warna: (u, d) => (Math.abs(d.y + 0.12) < 0.07 && u > 0.35 ? '#3A2A1A' : d.y < -0.2 ? '#F2E8CC' : aduk('#8E7048', '#A88458', u)),
  })
  const lidah = poros([0.24, -0.022, 0])
  const mLidah = bahan('#D86A7A', { kasar: 0.4 })
  lidah.add(...[1, -1].map((s) => { const j = tungkai(0.05, 0.006, 0.003, mLidah, 6); j.rotation.set(s * 0.25, 0, PI / 2); j.position.x = 0.04; return j }), (() => { const j = tungkai(0.05, 0.007, 0.006, mLidah, 6); j.rotation.z = PI / 2; return j })())
  kepala.add(tKepala, lidah, ...pasangMata(0.016, '#2A1E12', [0.1, 0.022, 0.05], 0.9, { kelopak: bahan('#7E6444') }), ...[1, -1].map((s) => bulat(0.006, '#1A140E', [0.245, 0.005, s * 0.018])))
  const c = {
    tulang: [[-1.55, 0.04], [-1.25, 0.055], [-0.95, 0.07], [-0.65, 0.09], [-0.4, 0.11], [-0.18, 0.125], [0.05, 0.13], [0.28, 0.13], [0.43, 0.135], [0.55, 0.14]],
    bentuk: profil([[0, 0.006, 0.006], [0.25, 0.02, 0.019], [0.5, 0.042, 0.038], [0.63, 0.07, 0.056], [0.72, 0.1, 0.068, 0.004, 2.4, 0.8], [0.84, 0.1, 0.066, 0.004, 2.4, 0.8], [0.92, 0.068, 0.055], [1, 0.058, 0.05]]),
    mat: mKulit, warna, ring: 64, seg: 20, ulang: [1, 1],
    pinggul: { x: -0.18 }, bahu: { x: 0.3 },
    kakiB: { a: 0.13, b: 0.12, r: [0.03, 0.02, 0.013], mat: mKaki, lebar: 0.06, turun: 0.02, sebar: 0.22, maju: -0.02, kutub: 0.9 },
    kakiD: { a: 0.09, b: 0.085, r: [0.024, 0.017, 0.012], mat: mKaki, lebar: 0.06, turun: 0.02, sebar: 0.17, maju: 0.04, kutub: 0.9 },
    telapak: telapak(5, 0.06, 0.006, mKaki, '#2A2018'),
    kepala, periode: 6, L: 0.2, tapak: 0.55, angkat: 0.05, ayun: 0.07, ayunEkor: 0.12, kEkor: 3.2,
    ekstra: (t, v) => {
      const cc = t % 6
      const lid = jendela(cc, 3.6, 3.7, 3.85, 3.95) + jendela(cc, 4.6, 4.7, 4.85, 4.95)
      lidah.scale.x = 0.05 + lid; lidah.visible = lid > 0.02
      return { toleh: jendela(cc, 3.2, 3.6, 4.2, 4.6) * 0.45 - jendela(cc, 4.4, 4.8, 5.4, 5.8) * 0.35, angguk: jendela(cc, 3.1, 3.4, 5.6, 5.9) * -0.12, dada: (1 - v) * 0.02 }
    },
  }
  const g = merangkak(c, jarak, kec)
  g.add(pembatas([-1.58, 0, -0.32], [0.86, 0.3, 0.32]))
  return g
}

/* ======================= BUAYA (buaya muara) =======================
   Badan panjang pipih tertutup sisik keras (osteoderm) berderet di punggung, dua jajar sisik tinggi di ekor, ekor
   besar pipih ke samping, moncong panjang dengan gigi tampak saat mulut tertutup, mata dan lubang hidung di atas
   kepala. Warna zaitun gelap, perut kuning pucat. Gerak: "high walk" (badan terangkat dari tanah, kaki agak di bawah
   badan), ekor menyapu ke kiri-kanan; berhenti lalu membuka mulut lebar (menganga berjemur). */
function buaya(jarak, kec) {
  const mKulit = bahanTitik({ peta: teksSisik([20, 4], 1.2), timbul: teksSisik([20, 4], 1.2), kuatTimbul: 2.2, kasar: 0.7 })
  const warna = (u, d) => {
    let c = aduk('#E4D9A0', '#5E6A3A', (d.y + 0.4) / 0.4)
    c = aduk(c, '#3E4628', halus((d.y - 0.2) / 0.4))
    if (u < 0.5 && d.y > -0.3 && fr(u * 18) < 0.35) c = aduk(c, '#2A2E1A', 0.6) // belang ekor
    if (u > 0.5 && d.y > 0.3 && fr(u * 40 + Math.abs(d.z) * 3) < 0.3) c = aduk(c, '#2E3420', 0.4)
    return c
  }
  // sisik punggung: deret tonjolan; di ekor jadi dua jajar sisik tinggi
  const geser = (u, a) => {
    const atas = a - PI / 2
    if (Math.abs(atas) > 0.9) return 0
    const baris = Math.max(0, cos(u * 70 * PI)) ** 2
    if (u < 0.52) { const jajar = Math.exp(-(((Math.abs(atas) - 0.32) / 0.12) ** 2)); return baris * jajar * 0.35 * (0.4 + u) }
    return baris * Math.max(0, cos(atas * 9)) ** 3 * 0.07 * (u < 0.92 ? 1 : 0)
  }
  const mKaki = new THREE.MeshStandardMaterial({ color: '#4E5A32', roughness: 0.75, map: teksSisik([3, 3], 1) })
  const mKepala = bahanTitik({ peta: teksSisik([6, 2], 0.8), timbul: teksSisik([6, 2], 0.8), kuatTimbul: 1.4, kasar: 0.7 })
  const kepala = new THREE.Group()
  const wKepala = (u, d) => aduk(aduk('#E8DCA8', '#5E6A3A', (d.y + 0.2) / 0.4), '#3E4628', (d.y - 0.3) / 0.4)
  const atasK = loft([[-0.05, 0.0, 0], [0.2, 0.0, 0], [0.5, -0.025, 0], [0.82, -0.035, 0]], [[0, 0.14, 0.08], [0.25, 0.15, 0.07, 0.01, 3, 0.4], [0.5, 0.1, 0.045, 0, 3, 0.4], [0.85, 0.075, 0.035, 0, 3, 0.4], [0.95, 0.08, 0.04], [1, 0.03, 0.02]], mKepala, { ring: 30, seg: 18, warna: wKepala })
  const rahang = poros([0.0, -0.035, 0])
  rahang.add(loft([[-0.05, 0, 0], [0.3, -0.01, 0], [0.8, -0.005, 0]], [[0, 0.13, 0.05], [0.3, 0.12, 0.04, -0.005, 3, 1.2], [0.8, 0.07, 0.03, 0, 3, 1.2], [1, 0.025, 0.015]], mKepala, { ring: 24, seg: 16, warna: (u, d) => aduk('#EDE2B0', '#5E6A3A', (d.y + 0.1) / 0.6) }))
  const mulut = bulat(1, bahan('#E8C0A0', { kasar: 0.6 }), [0.36, 0.0, 0], [0.42, 0.012, 0.085]); rahang.add(mulut)
  const gigiM = bahan('#F2ECD8', { kasar: 0.3 })
  const deret = (n, y, lebar0, arah) => gabung([1, -1].flatMap((s) => Array.from({ length: n }, (_, i) => {
    const x = 0.04 + i * (0.74 / n), w = lebar0 * (1 - x * 0.62) + (i === 3 ? 0.006 : 0)
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.009, i === 3 ? 0.05 : 0.032, 5), gigiM); m.position.set(x, y, s * w); m.rotation.x = arah > 0 ? 0 : PI; return m
  })), gigiM)
  rahang.add(deret(13, 0.022, 0.115, 1))
  const gigiAtas = deret(14, -0.03, 0.13, -1)
  const mata = [1, -1].map((s) => { const m = mataNyata(0.022, '#B8A030', { pupil: 'celah', kelopak: bahan('#4E5A32') }); m.position.set(0.12, 0.065, s * 0.06); m.rotation.set(-0.5 * s, s > 0 ? 0.6 : PI - 0.6, 0); return m })
  const benjolMata = [1, -1].map((s) => bulat(0.032, mKaki, [0.11, 0.05, s * 0.06], [1.3, 0.7, 1]))
  const hidung = bulat(0.035, mKaki, [0.8, 0.0, 0], [1, 0.6, 1.3])
  kepala.add(atasK, rahang, gigiAtas, ...benjolMata, ...mata, hidung, ...[1, -1].map((s) => bulat(0.008, '#1A1A10', [0.81, 0.02, s * 0.015])))
  const c = {
    tulang: [[-2.1, 0.12], [-1.7, 0.15], [-1.3, 0.19], [-0.9, 0.23], [-0.55, 0.27], [-0.2, 0.29], [0.15, 0.29], [0.45, 0.28], [0.65, 0.28], [0.8, 0.28]],
    bentuk: profil([[0, 0.012, 0.04], [0.2, 0.04, 0.09], [0.4, 0.075, 0.13], [0.52, 0.16, 0.14, 0, 2.6, 0.75], [0.68, 0.24, 0.13, 0.01, 2.8, 0.7], [0.82, 0.21, 0.12, 0, 2.8, 0.7], [0.92, 0.15, 0.1], [1, 0.14, 0.08]]),
    mat: mKulit, warna, geser, ring: 80, seg: 22,
    pinggul: { x: -0.4 }, bahu: { x: 0.42 },
    kakiB: { a: 0.17, b: 0.17, r: [0.07, 0.05, 0.035], mat: mKaki, lebar: 0.15, turun: 0.04, sebar: 0.3, maju: -0.02, kutub: 0.5 },
    kakiD: { a: 0.14, b: 0.14, r: [0.055, 0.04, 0.03], mat: mKaki, lebar: 0.15, turun: 0.04, sebar: 0.28, maju: 0.06, kutub: 0.5 },
    telapak: (s, depan) => telapak(depan ? 5 : 4, depan ? 0.07 : 0.09, 0.012, mKaki, '#3A3424', depan ? null : '#4A5430')(s),
    kepala, periode: 12, L: 0.36, tapak: 0.65, angkat: 0.08, ayun: 0.06, ayunEkor: 0.2, kEkor: 2,
    ekstra: (t, v) => {
      const cc = t % 12
      const nganga = jendela(cc, 8.2, 8.9, 10.6, 11.3)
      rahang.rotation.z = -nganga * 0.55
      return { angguk: nganga * 0.25, naik: v * 0.02 - (1 - v) * 0.05, toleh: jendela(cc, 7.2, 7.8, 8.2, 8.8) * 0.2 }
    },
  }
  const g = merangkak(c, jarak, kec)
  g.add(pembatas([-2.12, 0, -0.45], [1.66, 0.5, 0.45]))
  return g
}

/* ======================= KURA-KURA (kura-kura darat) =======================
   Tempurung kubah tinggi yang tersusun dari sisik-sisik (5 sisik tengah, 4 sisik sisi tiap sisi, deret sisik tepi),
   tiap sisik bercincin pertumbuhan dengan pusat terang dan alur gelap di antaranya; plastron rata di bawah. Kaki
   seperti tiang bersisik dengan cakar tumpul, leher keriput, kepala berparuh. Gerak: berjalan sangat lambat dengan
   tiga kaki selalu menapak, kepala maju-mundur, berhenti sebentar menoleh lalu berjalan lagi. */
function tempurung() {
  const geo = new THREE.SphereGeometry(1, 72, 30, 0, TAU, 0, PI * 0.56)
  const arah = (lat, lon) => { lat *= PI / 180; lon *= PI / 180; return new THREE.Vector3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon)) }
  const pusat = [[40, 0], [66, 0], [90, 0], [66, 180], [40, 180]].map(([a, b]) => ({ v: arah(a, b), r: 0.42, jenis: 0 }))
  for (const s of [1, -1]) for (const lon of [42, 82, 118, 152]) pusat.push({ v: arah(36, s * lon), r: 0.42, jenis: 1 })
  for (let i = 0; i < 24; i++) pusat.push({ v: arah(5, i * 15 + 7.5), r: 0.2, jenis: 2 })
  const p = geo.attributes.position, n = p.count, col = new Float32Array(n * 3), cl = new THREE.Color(), v = new THREE.Vector3()
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(p, i).normalize()
    let d1 = 9, d2 = 9, best = null
    for (const q of pusat) { const d = Math.acos(Math.min(1, v.dot(q.v))); if (d < d1) { d2 = d1; d1 = d; best = q } else if (d < d2) d2 = d }
    const alur = 1 - halus((d2 - d1) / 0.07)
    const f = Math.min(1, d1 / best.r)
    let c = best.jenis === 2 ? aduk('#C89A52', '#6A4A26', f * 1.3) : aduk('#D8AE5A', '#5E3E1C', f ** 0.8)
    if (fr(f * 5) < 0.18) c = aduk(c, '#3E2812', 0.35) // cincin pertumbuhan
    c = aduk(c, '#24170C', alur * 0.85)
    cl.set(c); col.set([cl.r, cl.g, cl.b], i * 3)
    const lat = Math.asin(v.y)
    const k = (1 - alur * 0.025 + (1 - f) * 0.02) * (lat < 0.2 ? 1 + (0.2 - lat) * 0.4 : 1)
    p.setXYZ(i, v.x * k, v.y * k, v.z * k)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  geo.computeVertexNormals()
  const m = mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, map: teksHalus([3, 3]) }), [0, 0, 0], [0.62, 0.42, 0.5])
  return m
}
function kuraKura(jarak, kec) {
  const tem = tempurung(); tem.position.y = 0.12
  const plastron = bulat(1, bahan('#D8BE7E', { kasar: 0.7 }), [0, 0.12, 0], [0.6, 0.06, 0.47])
  const mKulit = new THREE.MeshStandardMaterial({ color: '#8E8068', roughness: 0.8, map: teksSisik([3, 3], 1.4), bumpMap: teksSisik([3, 3], 1.4), bumpScale: 1.5 })
  const cangkang = grup(tem, plastron)
  // leher dan kepala menjulur dari depan tempurung
  const leher = poros([0.45, 0.2, 0])
  const lj = tungkai(0.26, 0.075, 0.065, mKulit, 14); lj.rotation.z = PI / 2 + 0.35
  const kepala = poros([0.24, 0.09, 0])
  kepala.add(bulat(0.085, mKulit, [0.03, 0, 0], [1.25, 0.9, 0.95]), bulat(0.06, bahan('#7A6C54', { kasar: 0.6 }), [0.1, -0.015, 0], [1, 0.8, 0.95]),
    bulat(0.05, bahan('#4A4032', { kasar: 0.5 }), [0.13, -0.035, 0], [0.9, 0.35, 0.9]), ...pasangMata(0.018, '#3A2412', [0.07, 0.03, 0.06], 0.8, { kelopak: bahan('#7A6C54') }))
  leher.add(lj, kepala)
  const ekor = poros([-0.55, 0.16, 0]); const ej = tungkai(0.12, 0.035, 0.01, mKulit, 8); ej.rotation.z = -PI / 2 + 0.4; ekor.add(ej)
  const kaki = [[0.28, 1, 0.5], [0.28, -1, 0], [-0.3, 1, 0.75], [-0.3, -1, 0.25]].map(([x, s, f0]) => {
    const depan = x > 0
    const kk = kaki3d(0.15, 0.14, [0.075, 0.07, 0.065], mKulit)
    kk.ujung.add(bulat(0.07, mKulit, [0, 0.015, 0], [1.1, 0.5, 1.1]), ...[-0.5, -0.2, 0.1, 0.4].map((a) => { const c = cakar(0.04, 0.012, '#3A3020'); c.rotation.set(0, a, PI / 2 + 0.6); c.position.set(cos(a) * 0.07, 0.01, -sin(a) * 0.07); return c }))
    return { kk, x, s, f0, depan }
  })
  const badan = grup(cangkang, leher, ekor)
  const g = grup(badan, ...kaki.map((k) => k.kk.grup), pembatas([-0.68, 0, -0.42], [0.95, 0.62, 0.42]))
  const L = 0.14, tapak = 0.75
  return hidup(g, (t) => {
    const d = jarak(t), v = kec(t % 11), cc = t % 11
    const fase = (d * tapak) / L
    badan.position.y = 0.03 + sin(fase * TAU * 2) * 0.006
    badan.rotation.x = sin(fase * TAU) * 0.025
    const jul = 0.6 + 0.4 * v - jendela(cc, 8.6, 9.0, 9.6, 10.2) * 0.5
    leher.position.x = 0.36 + jul * 0.1
    leher.rotation.z = sin(fase * TAU * 2) * 0.05 * v
    leher.rotation.y = jendela(cc, 7.9, 8.4, 8.6, 9.0) * 0.5 - jendela(cc, 9.8, 10.2, 10.6, 11) * 0.4
    ekor.rotation.y = sin(fase * TAU) * 0.2
    for (const { kk, x, s, f0, depan } of kaki) {
      const f = langkah(fase + f0, L, 0.06 * Math.min(1, v * 3), tapak)
      kk.atur([x * 0.9, badan.position.y + 0.17, s * 0.27], [x + f.x + (depan ? 0.04 : -0.02), f.y, s * 0.4], [depan ? -0.6 : 0.4, 0.5, s])
      kk.ujung.rotation.y = s * (depan ? -0.3 : 0.4)
    }
  })
}

/* ======================= ULAR (sanca bermotif) =======================
   Tubuh panjang silindris tanpa kaki, sisik halus mengkilap, motif bercak cokelat bertepi gelap di atas dasar krem
   kecokelatan, perut terang, kepala pipih segitiga dengan mata berpupil celah, lidah bercabang yang dijulurkan.
   Gerak: merayap serpentin (undulasi lateral): tiap bagian badan mengikuti jalur berkelok yang sama di tanah,
   jadi tubuh tidak tergelincir; kepala sedikit terangkat dan lidah menjulur-julur. */
function ular() {
  const N = 48, Len = 3.1, A = 0.24, kk = TAU / 1.25, v = 0.5, xKepala = 1.15
  const pts = Array.from({ length: N }, (_, i) => [-Len / 2 + (i * Len) / (N - 1), 0.07, 0])
  const warna = (u, d) => {
    if (d.y < -0.55) return aduk('#EFE6CC', '#D8C8A0', fr(u * 120) < 0.5 ? 0 : 0.6) // sisik perut
    const q = fr(u * 26 + 0.12 * sin(u * 80)), sisi = Math.abs(d.z) > 0.75 && d.y < 0.4
    const qs = fr(u * 26 + 0.5)
    let c = aduk('#D9BE82', '#B8955A', (0.3 - d.y) / 0.8)
    const bercak = sisi ? Math.abs(qs - 0.5) < 0.22 : (q < 0.55 && d.y > -0.3)
    if (bercak) { const tepi = sisi ? Math.abs(qs - 0.5) > 0.15 : q < 0.07 || q > 0.48; c = tepi ? '#2A1C10' : '#7A5430' }
    if (u > 0.97) c = '#7A5430'
    return c
  }
  const badan = loft(pts, profil([[0, 0.006, 0.006], [0.12, 0.035, 0.032], [0.35, 0.075, 0.066], [0.7, 0.085, 0.075, 0, 2.2, 0.65], [0.93, 0.06, 0.052], [1, 0.05, 0.042]]),
    bahanTitik({ peta: teksSisik([60, 4], 0.8), timbul: teksSisik([60, 4], 0.8), kuatTimbul: 0.5, kasar: 0.3 }), { ring: 96, seg: 16, warna })
  badan.frustumCulled = false
  const mKepala = new THREE.MeshStandardMaterial({ color: '#8A6238', roughness: 0.35, map: teksSisik([3, 2], 0.7) })
  const kepala = new THREE.Group(); kepala.rotation.order = 'YZX'
  kepala.add(bulat(1, mKepala, [0.05, 0, 0], [0.13, 0.045, 0.075]), bulat(1, bahan('#E8DCB8', { kasar: 0.4 }), [0.06, -0.018, 0], [0.11, 0.025, 0.06]),
    bulat(1, bahan('#3A2814', { kasar: 0.4 }), [0.08, 0.03, 0], [0.07, 0.012, 0.025]), ...pasangMata(0.016, '#B89040', [0.08, 0.018, 0.052], 1.0, { pupil: 'celah' }))
  const lidah = poros([0.17, -0.01, 0])
  const mL = bahan('#2A1418', { kasar: 0.4 })
  const pangkal = tungkai(0.09, 0.006, 0.005, mL, 6); pangkal.rotation.z = PI / 2
  const cabang = [1, -1].map((s) => { const j = tungkai(0.05, 0.005, 0.002, mL, 6); j.rotation.set(s * 0.45, 0, PI / 2); j.position.x = 0.085; return j })
  lidah.add(pangkal, ...cabang); kepala.add(lidah)
  const g = grup(badan, kepala, pembatas([-1.6, 0, -0.45], [1.32, 0.3, 0.45]))
  const zAt = (x, geser) => A * (0.3 + 0.7 * halus((xKepala - x) / 0.7)) * sin(kk * (x + geser))
  return hidup(g, (t) => {
    const geser = v * t
    // dari kepala ke belakang menyusuri jalur, catat titik tiap Len/(N-1)
    const jarakTitik = Len / (N - 1)
    let x = xKepala, z = zAt(x, geser), tempuhS = 0, j = N - 1
    pts[j][0] = x; pts[j][2] = z
    const dx = 0.005
    while (j > 0) {
      const x2 = x - dx, z2 = zAt(x2, geser), ds = Math.hypot(dx, z2 - z)
      if (tempuhS + ds >= jarakTitik) { const f = (jarakTitik - tempuhS) / ds; j--; pts[j][0] = x - dx * f; pts[j][2] = z + (z2 - z) * f; x = pts[j][0]; z = pts[j][2]; tempuhS = 0 } else { tempuhS += ds; x = x2; z = z2 }
    }
    for (const p of pts) p[1] = 0.065 + 0.07 * halus((p[0] - (xKepala - 0.55)) / 0.55)
    badan.userData.bentuk(pts)
    const a = pts[N - 2], b = pts[N - 1]
    kepala.position.set(...b)
    kepala.rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0])
    kepala.rotation.z = -0.1 + sin(t * 1.3) * 0.04
    const lid = jendela(t % 2.4, 1.2, 1.3, 1.65, 1.8)
    lidah.scale.x = 0.05 + lid; lidah.visible = lid > 0.03
    cabang.forEach((c, i) => { c.rotation.x = (i ? -1 : 1) * (0.35 + sin(t * 40) * 0.2) })
  })
}

/* ======================= KATAK (katak hijau) =======================
   Badan pendek lebar tanpa ekor, kulit licin mengkilap hijau berbintik gelap dengan lipatan punggung terang, perut
   putih, mata besar menonjol di atas kepala berpupil mendatar, mulut lebar. Kaki belakang sangat panjang terlipat Z
   saat duduk, jari berselaput; kaki depan pendek. Gerak: duduk, kantong suara di bawah dagu mengembung-kempis
   (berkuak), lalu melompat jauh dengan kaki belakang terentang ke daun teratai berikutnya. */
const KATAK = { P: 3.4, jd: 3, ukuran: 1.1, D: 0.95 }
function katak() {
  const mKulit = bahanTitik({ peta: teksBintik([3, 2], 90, 0.45), kasar: 0.25 })
  const warna = (u, d) => {
    let c = aduk('#F4F2DC', '#7DB848', (d.y + 0.3) / 0.35)
    c = aduk(c, '#4E8A2E', halus((d.y - 0.2) / 0.5))
    if (d.y > 0.2 && Math.abs(Math.abs(d.z) - 0.62) < 0.07 && u < 0.75) c = '#B8D878' // lipatan punggung
    if (Math.abs(d.y + 0.05) < 0.05 && u > 0.72 && Math.abs(d.z) > 0.5) c = '#2E4A1E' // garis mulut
    return c
  }
  const badan = loft([[-0.28, 0.0, 0], [-0.1, 0.01, 0], [0.08, 0.02, 0], [0.2, 0.02, 0], [0.3, 0.0, 0]],
    [[0, 0.07, 0.06], [0.2, 0.16, 0.11, 0.01], [0.48, 0.17, 0.11, 0.015, 2.2, 0.85], [0.72, 0.15, 0.085, 0.01, 2.4, 0.7], [0.9, 0.1, 0.055, 0, 2.6, 0.7], [1, 0.03, 0.025]], mKulit, { ring: 36, seg: 22, warna })
  const mata = [1, -1].map((s) => { const m = grup(bulat(0.05, mKulit === null ? null : bahan('#5E9A38', { kasar: 0.3 }), [0, -0.01, 0], [1, 0.9, 1]), (() => { const e = mataNyata(0.042, '#C89A30', { pupil: 'datar' }); e.position.set(0.012, 0.012, s * 0.012); e.rotation.y = s > 0 ? 0.9 : PI - 0.9; return e })()); m.position.set(0.15, 0.085, s * 0.075); return m })
  const kantong = bulat(0.05, new THREE.MeshPhysicalMaterial({ color: '#F0EAC8', roughness: 0.2, clearcoat: 1, transmission: 0, transparent: true, opacity: 0.92 }), [0.18, -0.045, 0])
  const isi = grup(badan, ...mata, kantong, ...[1, -1].map((s) => bulat(0.008, '#1E2A14', [0.285, 0.03, s * 0.02])), ...[1, -1].map((s) => bulat(0.022, bahan('#A8B070', { kasar: 0.4 }), [0.08, 0.05, s * 0.11], [1, 0.3, 1])))
  const mKaki = new THREE.MeshPhysicalMaterial({ color: '#6EA840', roughness: 0.3, clearcoat: 0.8, map: teksBintik([1, 2], 60, 0.5) })
  const mSelaput = bahan('#7AAE48', { sisi: true, kasar: 0.4 })
  const kakiSelaput = () => {
    const sh = new THREE.Shape(); sh.moveTo(0, 0)
    const jari = [-0.55, -0.27, 0, 0.27, 0.55], pj = [0.09, 0.12, 0.15, 0.12, 0.08]
    jari.forEach((a, i) => { const x = sin(a) * pj[i], y = -cos(a) * pj[i]; sh.lineTo(x * 0.75 - 0.01, y * 0.75); sh.lineTo(x, y); sh.lineTo(x * 0.75 + 0.01, y * 0.75) })
    sh.lineTo(0, 0)
    const geo = new THREE.ShapeGeometry(sh); geo.rotateY(PI / 2)
    const m = mesh(geo, mSelaput)
    return grup(m, ...jari.map((a, i) => { const j = tungkai(pj[i], 0.007, 0.006, mKaki, 6); j.rotation.x = -a; j.add(bulat(0.01, mKaki, [0, -pj[i], 0])); return j }))
  }
  // kaki belakang: paha, betis, tarsus, telapak berselaput; menekuk di bidang yang diputar ke luar
  const duduk = [1.2, -2.72, 3.04, 0.05], lompat = [-0.55, -0.15, -0.25, -0.2]
  const belakang = [1, -1].map((s) => {
    const { akar, sendi } = rantai([{ len: 0.26, r0: 0.065, r1: 0.04, mat: mKaki }, { len: 0.27, r0: 0.045, r1: 0.028, mat: mKaki }, { len: 0.14, r0: 0.026, r1: 0.02, mat: mKaki }])
    const kaki = kakiSelaput(); kaki.position.y = -0.14; sendi[2].add(kaki); sendi.push(kaki)
    const pangkal = poros([-0.22, 0.03, s * 0.1], akar); pangkal.rotation.order = 'YXZ'; pangkal.rotation.y = -s * 0.5
    return { pangkal, sendi, s }
  })
  const depan = [1, -1].map((s) => {
    const { akar, sendi } = rantai([{ len: 0.1, r0: 0.03, r1: 0.022, mat: mKaki }, { len: 0.1, r0: 0.022, r1: 0.018, mat: mKaki }])
    sendi[1].add(...[-0.6, -0.2, 0.2, 0.6].map((a) => { const j = tungkai(0.045, 0.008, 0.006, mKaki, 6); j.position.y = -0.1; j.rotation.set(a, 0, 1.2); j.add(bulat(0.009, mKaki, [0, -0.045, 0])); return j }))
    const pangkal = poros([0.1, -0.03, s * 0.12], akar); pangkal.rotation.order = 'YXZ'; pangkal.rotation.x = s * 0.25
    return { pangkal, sendi }
  })
  isi.add(...belakang.map((b) => b.pangkal), ...depan.map((d) => d.pangkal))
  const tubuh = poros([0, 0.1, 0], isi)
  const g = grup(tubuh, pembatas([-0.42, 0, -0.3], [0.53, 0.3, 0.3]))
  const lompatM = KATAK.jd / (KATAK.ukuran / KATAK.D) // jarak lompat dalam satuan model (hanya untuk catatan)
  void lompatM
  return hidup(g, (t) => {
    const c = t % KATAK.P
    const kuak = jendela(c, 0.3, 0.45, 1.3, 1.5)
    kantong.scale.setScalar(0.25 + kuak * (0.75 + 0.35 * Math.abs(sin(c * 9))))
    const jongkok = jendela(c, 1.65, 1.95, 1.95, 2.05)
    const q = halus((c - 2.0) / 0.55) * (c < 2.6 ? 1 : 1)
    const udara = c > 2.0 && c < 2.55
    const rentang = udara ? Math.max(0, 1 - Math.max(0, (q - 0.25) / 0.65)) : 0
    const mendarat = jendela(c, 2.5, 2.58, 2.65, 2.95)
    tubuh.position.y = 0.1 - jongkok * 0.03 + (udara ? sin(q * PI) * 0.42 : 0) - mendarat * 0.02
    tubuh.rotation.z = 0.3 + jongkok * 0.08 + (udara ? 0.4 * (1 - q) - 0.35 * q : 0) - mendarat * 0.25
    isi.position.y = Math.abs(sin(c * 3)) * 0.004 * kuak
    for (const { sendi } of belakang) for (let i = 0; i < 4; i++) sendi[i].rotation.z = duduk[i] + (lompat[i] - duduk[i]) * rentang
    depan.forEach(({ sendi }) => { const maju = udara ? halus(q / 0.6) : 0; sendi[0].rotation.z = -0.5 + maju * 1.6 - mendarat * 0.3; sendi[1].rotation.z = 0.6 - maju * 0.5 })
  })
}

/* ======================= ULAT (ulat daun) =======================
   Badan bulat panjang beruas-ruas (13 ruas) hijau dengan garis putih di sisi, bintik hitam-kuning di punggung tiap
   ruas dan lubang napas jingga, kepala bulat kecokelatan dengan mata tunggal kecil, tiga pasang kaki sejati di depan
   dan kaki semu gemuk di perut serta ujung belakang. Gerak: merayap dengan gelombang ruas yang terangkat berjalan
   dari ekor ke kepala; tiap ruas maju selangkah saat gelombang lewat, sisanya diam menempel di daun. */
const ULAT = { P: 1.7, L: 0.2, D: 1.75 }
function ulat() {
  const N = 30, Len = 1.5, nRuas = 13, w = 0.22
  const s0 = Array.from({ length: N }, (_, i) => -Len / 2 + (i * Len) / (N - 1))
  const pts = s0.map((x) => [x, 0.09, 0])
  const warna = (u, d) => {
    const q = fr(u * nRuas)
    let c = aduk('#C8E890', '#5DAE2E', (d.y + 0.5) / 0.5)
    c = aduk(c, '#3E8A1E', halus((d.y - 0.3) / 0.5))
    if (Math.abs(d.y + 0.08) < 0.07 && Math.abs(d.z) > 0.8) c = '#F4F6E8' // garis sisi
    if (Math.abs(q - 0.5) < 0.09 && d.y > 0.45 && Math.abs(Math.abs(d.z) - 0.45) < 0.12 && u > 0.1 && u < 0.93) c = Math.abs(q - 0.5) < 0.04 && Math.abs(Math.abs(d.z) - 0.45) < 0.06 ? '#F2C81E' : '#161616'
    if (Math.abs(q - 0.45) < 0.05 && Math.abs(d.y - 0.15) < 0.08 && Math.abs(d.z) > 0.85) c = '#E8741E'
    return c
  }
  const badan = loft(pts, profil([[0, 0.03, 0.03], [0.06, 0.07, 0.065], [0.2, 0.09, 0.085, 0, 2, 0.7], [0.85, 0.095, 0.088, 0, 2, 0.7], [0.96, 0.082, 0.078], [1, 0.07, 0.07]]),
    bahanTitik({ peta: teksHalus([4, 2]), kasar: 0.45 }), { ring: 78, seg: 18, warna, geser: (u) => (u > 0.03 && u < 0.97 ? -0.09 * (0.5 + 0.5 * cos(u * nRuas * TAU)) ** 6 : 0) })
  badan.frustumCulled = false
  const kepala = new THREE.Group(); kepala.rotation.order = 'YZX'
  const mK = kilap('#6A7A2A', { kasar: 0.3 })
  kepala.add(bulat(0.075, mK, [0.04, -0.01, 0], [1, 1.05, 1.1]), bulat(0.03, bahan('#3A2E14', { kasar: 0.4 }), [0.1, -0.045, 0], [0.8, 0.6, 1.2]),
    ...[1, -1].flatMap((s) => [0, 1, 2].map((k) => bulat(0.008, '#101010', [0.085 + k * 0.006, 0.005 - k * 0.01, s * (0.045 - k * 0.004)]))),
    ...[1, -1].map((s) => { const a = tungkai(0.025, 0.006, 0.003, mK, 5); a.position.set(0.1, -0.03, s * 0.03); a.rotation.set(s * 0.5, 0, 2); return a }))
  const mKaki = bahan('#9ACC5E', { kasar: 0.6 }), mSejati = bahan('#3A3020', { kasar: 0.5 })
  // kaki semu di ruas perut (titik 9..17) dan ujung belakang (titik 1); kaki sejati di depan (titik 24..27)
  const semu = [1, 9, 11, 14, 16].flatMap((i) => [1, -1].map((s) => ({ i, s, m: grup(tungkai(0.04, 0.03, 0.026, mKaki, 8), bulat(0.026, bahan('#5E7E2E'), [0, -0.04, 0], [1, 0.4, 1])) })))
  const sejati = [23, 25, 27].flatMap((i) => [1, -1].map((s) => ({ i, s, m: (() => { const k = tungkai(0.05, 0.012, 0.005, mSejati, 6); k.rotation.x = s * 0.4; return grup(k) })() })))
  const g = grup(badan, kepala, ...semu.map((x) => x.m), ...sejati.map((x) => x.m), pembatas([-0.85, 0, -0.25], [0.9, 0.3, 0.25]))
  return hidup(g, (t) => {
    const tau = fr(t / ULAT.P)
    const pusat = -Len / 2 - w + tau * (Len + 2 * w)
    for (let i = 0; i < N; i++) {
      const lewat = halus((pusat - s0[i]) / w + 0.5)
      pts[i][0] = s0[i] + ULAT.L * lewat - ULAT.L * tau
      pts[i][1] = 0.085 + 0.11 * Math.exp(-(((pusat - s0[i]) / (w * 0.55)) ** 2))
      pts[i][2] = sin(t * 0.7 + s0[i] * 2) * 0.015
    }
    badan.userData.bentuk(pts)
    const a = pts[N - 2], b = pts[N - 1]
    kepala.position.set(b[0] + 0.01, b[1] - 0.01, b[2])
    kepala.rotation.y = sin(t * 0.9) * 0.3
    kepala.rotation.z = -0.25 + Math.atan2(b[1] - a[1], b[0] - a[0]) * 0.6
    for (const { i, s, m } of semu) { const p = pts[i]; m.position.set(p[0], p[1] - 0.05, p[2] + s * 0.05); m.rotation.x = s * 0.25 }
    for (const { i, s, m } of sejati) { const p = pts[i]; m.position.set(p[0], p[1] - 0.05, p[2] + s * 0.045); m.rotation.z = sin(t * 4 + i) * 0.3 }
  })
}

/* ======================= KECOAK (kecoak amerika) =======================
   Badan pipih lonjong cokelat kemerahan mengkilap, perisai dada (pronotum) menutupi kepala dengan tepi kuning
   pucat, sayap menutupi perut, antena sangat panjang (lebih panjang dari badan), sepasang serkus di ujung perut,
   enam kaki berduri. Gerak: lari sangat cepat dengan langkah tripod (tiga kaki menapak bergantian: depan dan
   belakang satu sisi bersama tengah sisi lain), berhenti tiba-tiba sambil antena bergoyang, lalu lari lagi. */
function kecoak(jarak, kec) {
  const mBadan = kilap('#5A2A12', { kasar: 0.3 })
  const perut = loft([[-0.5, 0.11, 0], [-0.2, 0.12, 0], [0.15, 0.13, 0], [0.3, 0.13, 0]], [[0, 0.035, 0.025], [0.25, 0.17, 0.06, 0, 2.6, 0.7], [0.75, 0.19, 0.065, 0, 2.6, 0.7], [1, 0.14, 0.05]], mBadan, { ring: 24, seg: 16 })
  // sayap depan: dua lembar lonjong mengkilap bertumpuk sedikit di tengah, berurat halus
  const urat = (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 32; const x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 32); x.strokeStyle = 'rgba(60,30,10,.35)'; x.lineWidth = 1; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, 16); x.quadraticCurveTo(60, 4 + i * 3, 128, i * 4); x.stroke() } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t })()
  const mSayap = new THREE.MeshPhysicalMaterial({ color: '#8A4418', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, map: urat })
  const sayap = [1, -1].map((s) => { const m = bulat(1, mSayap, [-0.12, 0.17, s * 0.06], [0.44, 0.04, 0.135]); m.rotation.y = s * 0.06; m.rotation.x = -s * 0.12; return m })
  // perisai dada: kubah pipih, tekstur melingkar dengan tepi kuning pucat
  const pola = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); const gr = x.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, '#5A2A10'); gr.addColorStop(0.55, '#7A3C16'); gr.addColorStop(0.72, '#D8B868'); gr.addColorStop(0.95, '#C8A050'); gr.addColorStop(1, '#6A3410'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); x.fillStyle = '#3A1A08'; x.beginPath(); x.ellipse(64, 64, 26, 34, 0, 0, TAU); x.fill(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t })()
  const pg = new THREE.SphereGeometry(1, 32, 12, 0, TAU, 0, PI / 2)
  const pu = pg.attributes.position, uvA = pg.attributes.uv
  for (let i = 0; i < pu.count; i++) uvA.setXY(i, pu.getX(i) * 0.5 + 0.5, pu.getZ(i) * 0.5 + 0.5)
  const pronotum = mesh(pg, new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.25, clearcoat: 1, map: pola }), [0.3, 0.14, 0], [0.17, 0.065, 0.18])
  const kepala = grup(bulat(0.07, kilap('#3A1A0A'), [0.4, 0.1, 0], [0.8, 0.9, 1]), ...pasangMata(0.022, '#1A0E06', [0.42, 0.11, 0.045], 0.6))
  // antena panjang melengkung
  const mAntena = bahan('#4A2410', { kasar: 0.4 })
  const antena = [1, -1].map((s) => {
    const kurva = new THREE.CatmullRomCurve3([[0, 0, 0], [0.15, 0.08, s * 0.05], [0.45, 0.12, s * 0.22], [0.8, 0.06, s * 0.45], [1.05, -0.02, s * 0.62]].map((p) => new THREE.Vector3(...p)))
    const a = mesh(new THREE.TubeGeometry(kurva, 40, 0.006, 5), mAntena)
    return poros([0.46, 0.13, s * 0.03], a)
  })
  const serkus = [1, -1].map((s) => { const c = mesh(new THREE.ConeGeometry(0.014, 0.12, 6), bahan('#5A2A12')); c.rotation.z = PI / 2 + 0.15; c.rotation.x = s * 0.4; c.position.set(-0.55, 0.12, s * 0.035); return c })
  const mKaki = kilap('#6A3418', { kasar: 0.4 })
  const duriGeo = new THREE.ConeGeometry(0.006, 0.035, 4)
  const kaki = [[0.22, 0.2, 0.2, [0.4, 0.26], 0], [0.05, 0.24, 0.27, [0.04, 0.38], 0.5], [-0.12, 0.29, 0.34, [-0.45, 0.33], 0]].flatMap(([x, a, b, [fx, fz], f0]) => [1, -1].map((s) => {
    const kk = kaki3d(a, b, [0.022, 0.016, 0.009], mKaki)
    for (let k = 0; k < 3; k++) { const d = mesh(duriGeo, mKaki); d.position.set(0.012 * s, -b * (0.3 + k * 0.22), 0.01 * s); d.rotation.set(s * 0.9, 0, 0.6); kk.s2.children[0].add(d) }
    const tarsus = tungkai(0.12, 0.009, 0.004, mKaki, 5); tarsus.rotation.z = PI / 2 - 0.15
    kk.ujung.add(tarsus)
    return { kk, x, s, fx, fz, f0: s > 0 ? f0 : 0.5 - f0 }
  }))
  const badan = grup(perut, ...sayap, pronotum, kepala, ...antena, ...serkus)
  const g = grup(badan, ...kaki.map((k) => k.kk.grup), pembatas([-0.68, 0, -0.62], [1.55, 0.3, 0.62]))
  const L = 0.22, tapak = 0.5
  return hidup(g, (t) => {
    const d = jarak(t), v = kec(t % 4.5)
    const fase = (d * tapak) / L
    badan.position.y = Math.abs(sin(fase * TAU)) * 0.008 * v
    badan.rotation.x = sin(fase * TAU) * 0.03 * v
    antena.forEach((a, i) => { const s = i ? -1 : 1; a.rotation.y = s * (0.1 + sin(t * (v > 0.5 ? 3 : 6.5) + i * 2) * (0.12 + 0.2 * (1 - v))) - v * s * 0.15; a.rotation.z = sin(t * 4.3 + i) * 0.15 * (1 - v) + v * 0.08 })
    for (const { kk, x, s, fx, fz, f0 } of kaki) {
      const f = langkah(fase + f0, L, 0.08 * Math.min(1, v * 3), tapak)
      kk.atur([x, 0.1 + badan.position.y, s * 0.07], [fx + f.x, f.y, s * fz], [0, 1, s * 0.4])
      kk.ujung.rotation.y = -s * (fx > 0.2 ? 0.6 : fx < -0.2 ? 2.5 : 1.57)
    }
  })
}

export const RESEP_REPTIL = {
  kadal: resepLaju(kadal, 'kebun', { kec: (c) => jendela(c, 0.1, 0.4, 2.6, 2.9), vmaks: 0.9, periode: 6, D: 2.44, kamera: 'serong', jarak: 1.0 }),
  buaya: resepLaju(buaya, 'sungai', { kec: (c) => jendela(c, 0.2, 1.0, 6.4, 7.2), vmaks: 0.42, periode: 12, D: 3.78, kamera: 'serong', jarak: 1.0 }),
  'kura-kura': resepLaju(kuraKura, 'kebun', { kec: (c) => jendela(c, 0.2, 0.8, 7.2, 7.9), vmaks: 0.085, periode: 11, D: 1.63, kamera: 'serong' }),
  ular: R(ular, 'hutan', { geser: (t) => 0.5 * t * (2 / 2.92), kamera: 'serong', jarak: 0.95 }),
  katak: R(katak, 'kolam', { jarakDaun: KATAK.jd, ukuran: KATAK.ukuran, geser: (t) => (Math.floor(t / KATAK.P) + halus(((t % KATAK.P) - 2.0) / 0.55)) * KATAK.jd, kamera: 'serong', jarak: 1.25 }),
  ulat: R(ulat, 'lantai', { jenisLantai: 'daun', geser: (t) => ((ULAT.L * t) / ULAT.P) * (2 / ULAT.D), kamera: 'serong' }),
  kecoak: resepLaju(kecoak, 'lantai', { kec: (c) => jendela(c, 0.05, 0.25, 2.0, 2.2), vmaks: 2.0, periode: 4.5, D: 2.23, kamera: 'serong', jarak: 1.0 }),
}
