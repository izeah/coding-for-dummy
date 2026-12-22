import { THREE, bahan, grup, poros, TAU } from './alat.js'
import { loft, profil, aduk, bahanTitik, teksRambut, teksBintik, tungkai, pasangMata, pembatas, halus, jendela, fr, hidup, mesh, bulat, cakar, tempuh, langkah, kaki3d, helai } from './loftLain.js'
import { panggungLain } from './panggungLain.js'

/* Hewan revisi Desember 2026, bagian mamalia: gorila, monyet, orang utan, kelelawar, anjing laut.
   Badan berbulu dibentuk loft bertekstur rambut; tangan dan kaki memakai IK 3D (kaki3d) supaya telapak/genggaman
   tetap di tanah atau dahan sementara badan bergerak. */

const sin = Math.sin, cos = Math.cos, PI = Math.PI
const R = (buat, tempat, p = {}) => ({ buat, panggung: 'lain', tempat, tempatLain: panggungLain, ...p })
function resepLaju(buat, tempat, { kec, vmaks, periode, D, ukuran = 2, ...p }) {
  const jarak = tempuh((t) => kec(t % periode) * vmaks, periode)
  return R(() => buat(jarak, kec), tempat, { geser: (t) => jarak(t) * (ukuran / D), ukuran, ...p })
}
const bulu = (c, ulang = [3, 3], panjang = 1.2) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, map: teksRambut(ulang, panjang) })
const rot = (x, y, th) => [x * cos(th) - y * sin(th), x * sin(th) + y * cos(th)]

/* ======================= GORILA (gorila punggung perak) =======================
   Sangat besar dan kekar: bahu dan dada lebar, lengan panjang berotot (lebih panjang dari kaki), bulu hitam dengan
   punggung bawah abu-abu perak, kepala besar dengan jambul tulang (kerucut di ubun-ubun) kemerahan, tonjolan alis,
   wajah kulit hitam mengkilap, lubang hidung lebar. Gerak: berjalan empat kaki bertumpu pada buku-buku jari
   (knuckle-walking), lalu berhenti, berdiri tegak dan menepuk-nepuk dada bergantian, kemudian turun lagi. */
function gorila(jarak, kec) {
  const mBulu = bulu('#26262A', [4, 3]), mKulit = new THREE.MeshPhysicalMaterial({ color: '#1A1A1C', roughness: 0.4, clearcoat: 0.5 })
  const torso = poros([-0.22, 0.56, 0])
  const badanM = loft([[-0.14, 0.0, 0], [0.05, 0.03, 0], [0.25, 0.05, 0], [0.45, 0.05, 0], [0.6, 0.02, 0]], profil([[0, 0.13, 0.13], [0.2, 0.22, 0.21, 0.01], [0.5, 0.27, 0.25, 0.02], [0.78, 0.31, 0.25, 0.04, 2.2], [1, 0.14, 0.13]]),
    bahanTitik({ peta: teksRambut([5, 4], 1.3), kasar: 0.95 }), { ring: 30, seg: 22, warna: (u, d) => aduk('#26262A', '#A6A6AC', halus((d.y - 0.15) / 0.3) * jendela(u, 0.08, 0.25, 0.58, 0.72)) })
  torso.add(badanM)
  // kepala
  const kepala = poros([0.6, 0.1, 0])
  const mJambul = bulu('#4A2E22', [2, 2])
  kepala.add(bulat(0.15, mBulu, [0.02, 0.02, 0], [1, 1.05, 0.95]), bulat(0.1, mJambul, [-0.03, 0.13, 0], [1.3, 0.8, 0.55]),
    bulat(0.12, mKulit, [0.1, -0.03, 0], [0.75, 0.85, 1]), mesh(new THREE.CapsuleGeometry(0.035, 0.14, 6, 12), mKulit, [0.14, 0.06, 0]).rotateX(PI / 2),
    bulat(0.07, mKulit, [0.16, -0.06, 0], [0.8, 0.7, 1.15]), ...[1, -1].map((s) => bulat(0.016, '#0A0A0A', [0.215, -0.045, s * 0.025], [0.7, 0.8, 1.2])),
    ...[1, -1].map((s) => bulat(0.03, mKulit, [-0.02, 0.0, s * 0.145], [0.6, 1, 0.4])), ...pasangMata(0.016, '#3A1E10', [0.16, 0.03, 0.05], 0.5))
  const mulut = bulat(0.05, bahan('#5A2A28', { kasar: 0.6 }), [0.17, -0.1, 0], [0.7, 0.2, 1]); kepala.add(mulut)
  torso.add(kepala)
  // tangan dan kaki
  const tinju = () => grup(bulat(0.07, mKulit, [0.01, -0.05, 0], [1.1, 0.9, 1]), bulat(0.06, mBulu, [0, 0, 0]))
  const lengan = [1, -1].map((s) => { const k = kaki3d(0.42, 0.4, [0.1, 0.08, 0.065], mBulu); k.ujung.add(tinju()); return { k, s } })
  const kaki = [1, -1].map((s) => { const k = kaki3d(0.27, 0.27, [0.11, 0.08, 0.06], mBulu); k.ujung.add(bulat(0.07, mKulit, [0.06, -0.035, 0], [1.5, 0.45, 0.9])); return { k, s } })
  const g = grup(torso, ...lengan.map((x) => x.k.grup), ...kaki.map((x) => x.k.grup), pembatas([-0.5, 0, -0.45], [0.9, 1.42, 0.45]))
  const L = 0.3, tapak = 0.65
  return hidup(g, (t) => {
    const c = t % 12, v = kec(c), fase = (jarak(t) * tapak) / L
    const tegak = halus((c - 6.0) / 0.8) * (1 - halus((c - 9.2) / 0.8))
    const tepuk = jendela(c, 6.8, 7.0, 8.8, 9.1)
    const th = 0.4 + tegak * 0.95
    torso.position.set(-0.22 - tegak * 0.05, 0.56 + tegak * 0.12 + Math.abs(sin(fase * PI)) * 0.015 * v, 0)
    torso.rotation.z = th
    torso.rotation.x = sin(fase * TAU) * 0.04 * v
    kepala.rotation.z = -th + 0.35 + tegak * 0.25 + sin(t * 1.3) * 0.04
    kepala.rotation.y = jendela(c, 4.8, 5.4, 5.8, 6.2) * 0.35
    mulut.scale.y = 0.2 + tepuk * Math.abs(sin(c * 6)) * 0.8
    const P = torso.position
    const titik = (lx, ly, lz) => { const [x, y] = rot(lx, ly, th); return [P.x + x, P.y + y, lz] }
    const urut = { lb: 0, ld: 0.25, rb: 0.5, rd: 0.75 } // urutan langkah lateral: belakang kiri, depan kiri, belakang kanan, depan kanan
    lengan.forEach(({ k, s }) => {
      const S = titik(0.5, 0.05, s * 0.3)
      const f = langkah(fase + (s > 0 ? urut.ld : urut.rd), L, 0.1 * Math.min(1, v * 3), tapak)
      const tanah = [S[0] + 0.06 + f.x, 0.11 + f.y, s * 0.36]
      const pukul = (s > 0 ? sin(c * 11) : -sin(c * 11)) * 0.5 + 0.5
      const dada = titik(0.34, -0.3 - 0.12 * pukul * tepuk, s * 0.11)
      const T = tanah.map((x, i) => x + (dada[i] - x) * tegak)
      k.atur(S, T, [-1 + tegak * 0.5, -0.2 - tegak, s * 0.7])
      k.ujung.rotation.z = tegak * 1.4
    })
    kaki.forEach(({ k, s }) => {
      const H = titik(0.0, -0.08, s * 0.16)
      const f = langkah(fase + (s > 0 ? urut.lb : urut.rb), L, 0.08 * Math.min(1, v * 3), tapak)
      k.atur(H, [H[0] + 0.02 + f.x * (1 - tegak), 0.06 + f.y, s * 0.2], [1, 0.1, s * 0.4])
    })
  })
}

/* ======================= MONYET (monyet ekor panjang / kera ekor panjang) =======================
   Badan ramping berbulu cokelat keabuan, perut lebih pucat, wajah berkulit merah muda kecokelatan dengan moncong
   pendek, jambang pucat, rambut ubun-ubun menyisir ke belakang, telinga kecil, mata menghadap depan, dan ekor
   yang sangat panjang (lebih panjang dari badan). Gerak: berjalan empat kaki di atas dahan dengan urutan langkah
   diagonal khas primata, ekor melengkung menjuntai sebagai penyeimbang, berhenti menoleh ke sekeliling. */
const MONYET = { D: 1.3, bawah: 0.35, tebal: 0.08 }
function monyet(jarak, kec) {
  const mBulu = bulu('#8E785C', [3, 3], 1.1)
  const badanM = loft([[-0.28, 0.37, 0], [-0.1, 0.36, 0], [0.08, 0.37, 0], [0.24, 0.42, 0]], profil([[0, 0.06, 0.07], [0.2, 0.11, 0.12], [0.5, 0.1, 0.11, -0.005], [0.8, 0.115, 0.12], [1, 0.06, 0.07]]),
    bahanTitik({ peta: teksRambut([4, 3], 1.1), kasar: 0.95 }), { ring: 28, seg: 20, warna: (u, d) => aduk('#C8BCA6', '#8E785C', halus((d.y + 0.3) / 0.5)) })
  const kepala = poros([0.33, 0.49, 0]); kepala.rotation.order = 'YXZ'
  const mWajah = bahan('#C8907A', { kasar: 0.55 })
  kepala.add(bulat(0.095, mBulu, [-0.01, 0.01, 0], [1, 0.95, 0.95]), bulat(0.07, mWajah, [0.05, -0.01, 0], [0.75, 0.9, 0.95]), bulat(0.045, mWajah, [0.1, -0.035, 0], [0.9, 0.75, 1]),
    ...[1, -1].map((s) => bulat(0.004, '#2A1A14', [0.142, -0.03, s * 0.012])), bulat(0.03, bahan('#7A4A3E'), [0.12, -0.06, 0], [0.6, 0.15, 1]),
    ...[1, -1].map((s) => bulat(0.05, bahan('#B8AC96', { kasar: 0.95 }), [0.0, -0.03, s * 0.075], [0.7, 0.9, 0.5])), ...[1, -1].map((s) => bulat(0.025, mWajah, [-0.01, 0.02, s * 0.09], [0.5, 1, 0.4])),
    ...[1, -1].map((s) => bulat(0.012, '#E8D8C0', [0.09, 0.03, s * 0.026], [0.4, 0.5, 0.8])), ...pasangMata(0.011, '#7A4A1A', [0.095, 0.03, 0.028], 0.15),
    helai(Array.from({ length: 10 }, (_, i) => [0.02 - (i % 5) * 0.025, 0.09, (Math.floor(i / 5) - 0.5) * 0.03, -PI / 2, PI / 2 + 0.6, 0.09]), mBulu, { tebal: 0.02, seed: 2 }))
  // ekor panjang yang lentur
  const ptsE = Array.from({ length: 12 }, (_, i) => [-0.28 - i * 0.05, 0.4, 0])
  const ekor = loft(ptsE, profil([[0, 0.035, 0.035], [0.5, 0.024, 0.024], [1, 0.012, 0.012]]), bahanTitik({ peta: teksRambut([6, 1]), kasar: 0.95 }), { ring: 40, seg: 10, warna: () => '#7E6A50', ref: [0, 0, 1], ref2: [0, 1, 0] })
  ekor.frustumCulled = false
  const telapak = (tangan) => grup(bulat(0.035, bahan('#5A4A3E', { kasar: 0.7 }), [tangan ? 0.0 : 0.03, -0.012, 0], [tangan ? 1.1 : 1.8, 0.5, 0.9]))
  const lengan = [1, -1].map((s) => { const k = kaki3d(0.17, 0.17, [0.04, 0.03, 0.022], mBulu); k.ujung.add(telapak(true)); return { k, s } })
  const kaki = [1, -1].map((s) => { const k = kaki3d(0.19, 0.19, [0.05, 0.035, 0.025], mBulu); k.ujung.add(telapak(false)); return { k, s } })
  const badan = grup(badanM, kepala)
  const g = grup(badan, ekor, ...lengan.map((x) => x.k.grup), ...kaki.map((x) => x.k.grup), pembatas([-0.8, -MONYET.bawah, -0.3], [0.5, 0.65, 0.3]))
  const L = 0.22, tapak = 0.6
  return hidup(g, (t) => {
    const c = t % 10, v = kec(c), fase = (jarak(t) * tapak) / L
    badan.position.y = Math.abs(sin(fase * TAU)) * 0.012 * v
    badan.rotation.x = sin(fase * TAU) * 0.04 * v
    kepala.rotation.y = jendela(c, 5.4, 5.9, 6.6, 7.1) * 0.8 - jendela(c, 7.3, 7.8, 8.3, 8.8) * 0.6
    kepala.rotation.x = sin(t * 0.9) * 0.08
    kepala.rotation.z = jendela(c, 6.0, 6.3, 6.6, 6.9) * 0.2
    // ekor: naik melengkung di pangkal lalu menjuntai di bawah dahan, berayun pelan
    for (let i = 0; i < ptsE.length; i++) {
      const u = i / (ptsE.length - 1)
      const a = 0.4 - u * 2.1 + sin(t * 1.3 - u * 2) * 0.25 * u
      if (i === 0) { ptsE[0] = [-0.28, 0.4 + badan.position.y, 0]; continue }
      const p = ptsE[i - 1]
      ptsE[i] = [p[0] - cos(a) * 0.07, Math.max(-MONYET.bawah + 0.02, p[1] + sin(a) * 0.07), sin(t * 0.8 + u * 3) * 0.06 * u]
    }
    ekor.userData.bentuk(ptsE)
    const urut = { lb: 0, rd: 0.25, rb: 0.5, ld: 0.75 } // urutan diagonal primata
    lengan.forEach(({ k, s }) => {
      const S = [0.18, 0.4 + badan.position.y, s * 0.08]
      const f = langkah(fase + (s > 0 ? urut.ld : urut.rd), L, 0.07 * Math.min(1, v * 3), tapak)
      k.atur(S, [0.22 + f.x, 0.035 + f.y, s * 0.035], [-1, 0, s * 0.3])
    })
    kaki.forEach(({ k, s }) => {
      const H = [-0.22, 0.36 + badan.position.y, s * 0.07]
      const f = langkah(fase + (s > 0 ? urut.lb : urut.rb), L, 0.07 * Math.min(1, v * 3), tapak)
      k.atur(H, [-0.16 + f.x, 0.035 + f.y, s * 0.035], [1, 0.4, s * 0.3])
    })
  })
}

/* ======================= ORANG UTAN =======================
   Kera besar berbulu panjang jingga kemerahan yang menjuntai (terutama di lengan), lengan sangat panjang dan kuat,
   kaki pendek, wajah berkulit abu-abu kecokelatan dengan mata kecil dan mulut menonjol. Gerak: bergelantungan di
   bawah dahan, berpindah tangan bergantian (satu tangan menggenggam, tangan lain meraih ke depan), badan berayun
   seperti bandul dan kaki menjuntai mengikuti ayunan. */
const UTAN = { D: 1.66, genggam: 1.56, tebal: 0.08 }
function orangUtan(jarak, kec) {
  const mBulu = bulu('#B0521E', [3, 4], 1.6)
  const mHelai = bahan('#A2471A', { kasar: 0.95 }), mKulit = bahan('#4E3E34', { kasar: 0.6 })
  const torso = poros([0, 0.98, 0])
  const badanM = loft([[0, -0.46, 0], [0.01, -0.3, 0], [0.02, -0.12, 0], [0, 0.02, 0]], profil([[0, 0.12, 0.11], [0.3, 0.19, 0.17], [0.65, 0.2, 0.16], [0.9, 0.2, 0.14], [1, 0.12, 0.1]]),
    bahanTitik({ peta: teksRambut([4, 4], 1.6), kasar: 0.95 }), { ref: [1, 0, 0], ring: 26, seg: 20, warna: (u, d) => aduk('#C86A2E', '#8E3A14', halus((-d.x + 0.3) / 0.8)) })
  const rumbai = helai(Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * TAU; return [cos(a) * 0.17, -0.2 - (i % 3) * 0.08, sin(a) * 0.18, sin(a) * 0.15, -cos(a) * 0.15, 0.22] }), mHelai, { tebal: 0.03, seed: 6 })
  const kepala = poros([0.04, 0.1, 0]); kepala.rotation.order = 'YXZ'
  kepala.add(bulat(0.13, mBulu, [0, 0.03, 0], [1, 1.05, 1]), bulat(0.1, mKulit, [0.07, 0.0, 0], [0.7, 1, 0.95]), bulat(0.07, bahan('#5E4A3E', { kasar: 0.6 }), [0.12, -0.06, 0], [0.85, 0.75, 1.1]),
    bulat(0.04, bahan('#3A2E28'), [0.155, -0.09, 0], [0.6, 0.18, 1.1]), ...[1, -1].map((s) => bulat(0.008, '#1A1410', [0.17, -0.03, s * 0.014])), ...pasangMata(0.014, '#3A1E10', [0.125, 0.03, 0.035], 0.3),
    helai(Array.from({ length: 16 }, (_, i) => [-0.06 + (i % 4) * 0.03, 0.14, (Math.floor(i / 4) - 1.5) * 0.04, (Math.floor(i / 4) - 1.5) * 0.4, -0.3, 0.1]), mHelai, { tebal: 0.025, seed: 7 }))
  // helai bulu panjang menggantung di lengan (di sisi ruas yang menghadap bawah saat lengan terangkat)
  const helaiLengan = (len) => helai(Array.from({ length: 14 }, (_, i) => [((i % 2) - 0.5) * 0.06, -len * (0.15 + (i / 14) * 0.8), (i % 3 - 1) * 0.04, PI + (i % 2 ? 0.3 : -0.3), 0.25, 0.16]), mHelai, { tebal: 0.028, seed: 11 })
  const lengan = [1, -1].map((s) => { const k = kaki3d(0.34, 0.33, [0.07, 0.055, 0.045], mBulu); k.s1.add(helaiLengan(0.34)); k.s2.add(helaiLengan(0.33)); k.ujung.add(bulat(0.055, mKulit, [0, 0.02, 0], [0.9, 1.2, 0.8])); return { k, s } })
  const kaki = [1, -1].map((s) => { const k = kaki3d(0.22, 0.2, [0.07, 0.05, 0.04], mBulu); k.ujung.add(bulat(0.055, mKulit, [0.03, -0.02, 0], [1.3, 0.8, 0.8])); return { k, s } })
  torso.add(badanM, rumbai, kepala)
  const g = grup(torso, ...lengan.map((x) => x.k.grup), ...kaki.map((x) => x.k.grup), pembatas([-0.55, 0, -0.42], [0.55, UTAN.D, 0.42]))
  const L = 0.42, tapak = 0.62
  return hidup(g, (t) => {
    const v = kec(t % 12), fase = (jarak(t) * tapak) / L
    const ayun = sin(fase * TAU)
    torso.position.set(ayun * 0.05, 0.98 + Math.abs(cos(fase * TAU)) * 0.03, -ayun * 0.04)
    torso.rotation.x = ayun * 0.12
    torso.rotation.z = -0.05 + cos(fase * TAU) * 0.05
    kepala.rotation.y = sin(t * 0.4) * 0.35
    kepala.rotation.x = -ayun * 0.1
    lengan.forEach(({ k, s }) => {
      const [x, y] = [torso.position.x, torso.position.y]
      const S = [x + 0.01, y - 0.0 + s * ayun * 0.03, s * 0.2 + torso.position.z]
      const f = langkah(fase + (s > 0 ? 0 : 0.5), L, 0.14 * Math.min(1, v * 3), tapak)
      k.atur(S, [f.x * 0.9, UTAN.genggam - f.y, s * 0.17], [-0.6, -0.4, s])
    })
    kaki.forEach(({ k, s }, i) => {
      const H = [torso.position.x, torso.position.y - 0.5, s * 0.11 + torso.position.z]
      const ay = sin(fase * TAU - 0.9 + i * 0.4) * 0.12
      k.atur(H, [H[0] + 0.12 + ay, H[1] - 0.36, s * 0.16], [1, 0.3, s * 0.5])
    })
  })
}

/* ======================= KELELAWAR =======================
   Badan kecil berbulu cokelat gelap, kepala bermoncong pendek dengan telinga besar runcing, mata kecil. Sayapnya
   selaput kulit tipis yang terbentang di antara lengan dan jari-jari yang sangat panjang (jari 2-5), dari jari
   kelima sampai ke kaki, dan di antara kedua kaki serta ekor; ibu jari kecil bercakar di pergelangan.
   Gerak: terbang di langit malam dengan kepakan cepat; sayap melipat saat diangkat dan terbentang saat dikepak
   ke bawah, badan naik turun mengikuti kepakan. */
function kelelawar() {
  const mBulu = bulu('#4A3428', [2, 2], 0.8)
  const badanM = loft([[-0.15, 0, 0], [-0.05, 0.005, 0], [0.05, 0.01, 0], [0.11, 0.01, 0]], profil([[0, 0.03, 0.03], [0.3, 0.065, 0.055], [0.7, 0.07, 0.06], [1, 0.045, 0.045]]), bahanTitik({ peta: teksRambut([3, 2], 0.8), kasar: 0.95 }), { ring: 20, seg: 16, warna: (u, d) => aduk('#5E4636', '#3A2A20', d.y + 0.5) })
  const mKulit = bahan('#2E2420', { kasar: 0.6 })
  const kepala = poros([0.14, 0.015, 0], bulat(0.05, mBulu, [0, 0, 0], [1.05, 0.95, 1]), bulat(0.03, mKulit, [0.045, -0.008, 0], [0.9, 0.75, 0.9]), bulat(0.01, '#1A1410', [0.073, -0.002, 0], [0.6, 0.8, 1.6]),
    ...pasangMata(0.008, '#0A0A0A', [0.04, 0.018, 0.026], 0.5),
    ...[1, -1].map((s) => { const t = mesh(new THREE.ConeGeometry(0.03, 0.085, 8), mKulit, [-0.005, 0.06, s * 0.03]); t.rotation.set(s * 0.45, 0, -0.25); t.scale.z = 0.4; return t }))
  const mSelaput = new THREE.MeshStandardMaterial({ color: '#3A2C28', roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.93 })
  const mTulang = bahan('#241C18', { kasar: 0.6 })
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const X = V(1, 0, 0)
  const ruas = () => { const m = tungkai(1, 0.008, 0.006, mTulang, 6); return m }
  const pasang = (m, a, b) => { m.position.copy(a); const d = b.clone().sub(a); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()) }
  const sayap = [1, -1].map((s) => {
    const tl = Array.from({ length: 7 }, ruas)
    const geo = new THREE.BufferGeometry()
    const nTitik = 16
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nTitik * 3), 3))
    // segitiga: kipas dari pergelangan (jari 2-5) dan kipas dari pusat sisi badan (lengan, jari 5, kaki)
    const idx = []
    // urutan titik: 0 S, 1 E, 2 W, 3 D2, 4 c23, 5 D3, 6 c34, 7 D4, 8 c45, 9 D5, 10 c5F, 11 F, 12 H, 13 C (pusat), 14 ekor, 15 cEkor
    for (const [a, b] of [[3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]]) idx.push(2, a, b)
    for (const [a, b] of [[0, 1], [1, 2], [2, 9], [9, 10], [10, 11], [11, 12], [12, 0]]) idx.push(13, a, b)
    idx.push(12, 11, 15, 12, 15, 14)
    geo.setIndex(idx)
    const selaput = mesh(geo, mSelaput); selaput.frustumCulled = false
    const ibu = cakar(0.02, 0.006, '#1A1410')
    return { s, tl, geo, selaput, ibu }
  })
  const ekorT = ruas()
  const kaki = [1, -1].map(() => grup(tungkai(0.05, 0.008, 0.006, mTulang, 6), ...[0, 1, 2].map((k) => { const c = cakar(0.015, 0.004, '#1A1410'); c.position.set(0, -0.05, (k - 1) * 0.008); return c })))
  const badan = grup(badanM, kepala)
  const g = grup(badan, ...sayap.flatMap((w) => [...w.tl, w.selaput, w.ibu]), ekorT, ...kaki, pembatas([-0.35, -0.3, -0.85], [0.3, 0.3, 0.85]))
  const putarX = (v, a) => v.applyAxisAngle(X, a)
  return hidup(g, (t) => {
    const w = t * 7.5, kepak = sin(w), angkat = cos(w) // kepak > 0: sayap di atas
    const lipat = halus((angkat + 0.2) / 1.2) * 0.55 // saat sayap naik (gerak ke atas), sayap melipat
    badan.position.y = -kepak * 0.035
    badan.rotation.z = 0.08 + sin(t * 0.8) * 0.04
    kepala.rotation.z = -0.1 + kepak * 0.05
    for (const { s, tl, geo, ibu } of sayap) {
      const by = badan.position.y
      const el = kepak * 0.85 // sudut angkat sayap
      const S = V(0.06, by + 0.02, s * 0.045)
      const arah = (x, z, ang) => putarX(V(x, 0, z * s).normalize(), -s * ang)
      const E = S.clone().add(arah(-0.35 - lipat * 0.5, 1, el * 0.9).multiplyScalar(0.17))
      const W = E.clone().add(arah(0.55 + lipat * 0.9, 1 - lipat * 0.4, el * 1.15).multiplyScalar(0.24))
      const jari = [[0.6, 0.29], [0.25, 0.36], [-0.45, 0.28], [-1.05, 0.25]].map(([a, l]) => {
        const sudut = a * (1 - lipat * 0.75) + 0.15 // sudut jari dari arah bentang (+ = ke depan)
        const dir = putarX(V(sin(sudut), 0, cos(sudut) * s), -s * el * (1.35 + lipat * 0.4)).multiplyScalar(l * (1 - lipat * 0.25))
        return W.clone().add(dir)
      })
      const H = V(-0.12, by - 0.015, s * 0.035), F = V(-0.24 - lipat * 0.02, by - 0.03 - kepak * 0.02, s * 0.085)
      const Ek = V(-0.33, by - 0.01, 0)
      const lengkung = (a, b, k = 0.28) => { const m = a.clone().add(b).multiplyScalar(0.5); return m.lerp(W, k) }
      const C = S.clone().lerp(H, 0.5).add(E.clone().sub(S).multiplyScalar(0.6)).add(jari[3].clone().sub(W).multiplyScalar(0.2))
      const titik = [S, E, W, jari[0], lengkung(jari[0], jari[1], 0.12), jari[1], lengkung(jari[1], jari[2]), jari[2], lengkung(jari[2], jari[3]), jari[3], (() => { const m = jari[3].clone().add(F).multiplyScalar(0.5); return m.lerp(C, 0.25) })(), F, H, C, Ek, F.clone().lerp(Ek, 0.5).lerp(H, 0.35)]
      const p = geo.attributes.position
      titik.forEach((q, i) => p.setXYZ(i, q.x, q.y, q.z))
      p.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere()
      pasang(tl[0], S, E); pasang(tl[1], E, W); jari.forEach((d, i) => pasang(tl[2 + i], W, d)); pasang(tl[6], H, F)
      ibu.position.copy(W).add(V(0.02, 0.005, 0)); ibu.rotation.set(0, 0, PI / 2)
    }
    pasang(ekorT, V(-0.15, badan.position.y, 0), V(-0.33, badan.position.y - 0.01, 0))
    kaki.forEach((k, i) => { const s = i ? -1 : 1; k.position.set(-0.24, badan.position.y - 0.03, s * 0.085); k.rotation.z = PI / 2 + 0.3 })
  })
}

/* ======================= ANJING LAUT (anjing laut pelabuhan) =======================
   Tubuh gemuk berbentuk torpedo tanpa daun telinga, kulit berbulu pendek abu-abu keperakan berbintik gelap, kepala
   bulat dengan mata besar hitam mengkilap, moncong pendek berkumis, lubang hidung berbentuk V, sirip depan kecil
   bercakar dan sepasang sirip belakang yang mengipas di ujung badan. Gerak di darat: "galumphing", melata
   menggelembungkan punggung seperti ulat (badan melengkung naik lalu dada terangkat maju), sirip belakang terangkat,
   berhenti sebentar dengan kepala dan sirip belakang terangkat (pose pisang). */
const SEAL = { periode: 9, D: 1.66 }
function anjingLaut(jarak, kec) {
  const mKulit = bahanTitik({ peta: teksBintik([6, 3], 150, 0.45), kasar: 0.55 })
  const warna = (u, d) => aduk(aduk('#D8D6CE', '#8E9294', halus((d.y + 0.3) / 0.5)), '#5A5E62', halus((d.y - 0.3) / 0.5))
  const dasar = [[-0.68, 0.1], [-0.5, 0.13], [-0.3, 0.17], [-0.1, 0.19], [0.1, 0.2], [0.28, 0.21], [0.42, 0.25], [0.52, 0.29]]
  const pts = dasar.map(([x, y]) => [x, y, 0])
  const badanM = loft(pts, profil([[0, 0.05, 0.04], [0.15, 0.11, 0.09], [0.42, 0.2, 0.17, 0, 2, 0.8], [0.62, 0.21, 0.18, 0, 2, 0.8], [0.82, 0.15, 0.13], [0.9, 0.12, 0.11], [1, 0.11, 0.1]]), mKulit, { ring: 40, seg: 22, warna })
  badanM.frustumCulled = false
  const kepala = new THREE.Group(); kepala.rotation.order = 'YZX'
  const mMoncong = new THREE.MeshStandardMaterial({ color: '#9A9C9C', roughness: 0.5, map: teksBintik([2, 2], 60, 0.6) })
  kepala.add(bulat(0.12, mMoncong, [0.03, 0.01, 0], [1.05, 0.95, 0.95]), bulat(0.07, bahan('#A8A8A2', { kasar: 0.6 }), [0.12, -0.02, 0], [0.9, 0.75, 1]),
    ...[1, -1].map((s) => bulat(0.045, bahan('#B8B8B2', { kasar: 0.6 }), [0.15, -0.035, s * 0.03], [0.7, 0.6, 0.6])), ...[1, -1].map((s) => { const n = bulat(0.012, '#1A1A1A', [0.182, 0.0, s * 0.013], [0.5, 0.9, 0.5]); n.rotation.x = s * 0.5; return n }),
    ...pasangMata(0.03, '#0E0E10', [0.08, 0.035, 0.065], 0.55, { besarPupil: 0.85 }),
    helai(Array.from({ length: 14 }, (_, i) => { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2); return [0.16, -0.03 - k * 0.008, s * 0.045, s * (PI / 2 - 0.2), -0.25 + k * 0.08, 0.09] }), bahan('#E8E4D8', { kasar: 0.5 }), { tebal: 0.003, seed: 3 }))
  const mSirip = bahan('#6E7274', { kasar: 0.6 })
  const siripD = [1, -1].map((s) => { const p = poros([0.25, 0.08, s * 0.16]); const m = bulat(1, mSirip, [0.0, -0.06, s * 0.02], [0.07, 0.08, 0.025]); p.add(m, ...[0, 1, 2].map((k) => { const c = cakar(0.02, 0.005, '#2A2420'); c.position.set(0.04 - k * 0.012, -0.12, s * 0.03); return c })); return p })
  const siripB = [1, -1].map((s) => {
    const sh = new THREE.Shape(); sh.moveTo(0, -0.02); sh.lineTo(-0.16, -0.08); sh.quadraticCurveTo(-0.2, 0, -0.16, 0.08); sh.lineTo(0, 0.02)
    const geo = new THREE.ShapeGeometry(sh, 6); geo.rotateX(PI / 2)
    const p = poros([-0.66, 0.1, s * 0.035], mesh(geo, bahan('#54585A', { kasar: 0.6, sisi: true })))
    p.rotation.y = -s * 0.25
    return p
  })
  const g = grup(badanM, kepala, ...siripD, ...siripB, pembatas([-0.88, 0, -0.32], [0.78, 0.6, 0.32]))
  const y0 = dasar.map((p) => p[1])
  return hidup(g, (t) => {
    const c = t % SEAL.periode, v = kec(c)
    const tau = fr(jarak(t) / 0.24)
    const lengkung = sin(Math.min(1, tau / 0.55) * PI) * v // punggung melengkung (pinggul ditarik maju)
    const dada = Math.max(0, sin(((tau - 0.45) / 0.5) * PI)) * (tau > 0.45 && tau < 0.95 ? 1 : 0) * v // dada terangkat maju
    const pisang = jendela(c, 5.6, 6.3, 7.6, 8.3)
    for (let i = 0; i < pts.length; i++) {
      const x = dasar[i][0]
      pts[i][1] = y0[i] + lengkung * 0.11 * Math.exp(-(((x + 0.18) / 0.28) ** 2)) + dada * 0.08 * halus((x - 0.05) / 0.4) + pisang * (0.18 * halus((x - 0.1) / 0.45) + 0.12 * halus((-0.35 - x) / 0.3))
      pts[i][2] = sin(t * 0.7 + x * 2) * 0.01
    }
    badanM.userData.bentuk(pts)
    const a = pts[pts.length - 2], b = pts[pts.length - 1]
    kepala.position.set(b[0] + 0.05, b[1] + 0.02, b[2])
    kepala.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]) * 0.6 - 0.05 + dada * 0.15 - pisang * 0.2
    kepala.rotation.y = jendela(c, 6.3, 6.7, 7.0, 7.4) * 0.5
    siripD.forEach((p, i) => { p.rotation.z = -0.3 + lengkung * 0.6 - dada * 0.4; p.position.y = 0.08 + dada * 0.05; p.rotation.x = (i ? -1 : 1) * 0.2 })
    siripB.forEach((p) => { p.position.y = pts[0][1]; p.rotation.z = -0.1 - lengkung * 0.35 - pisang * 0.6 })
  })
}

export const RESEP_MAMALIA_LAIN = {
  gorila: resepLaju(gorila, 'hutan', { kec: (c) => jendela(c, 0.2, 0.7, 5.0, 5.6) + jendela(c, 10.6, 11.0, 12, 12.1), vmaks: 0.3, periode: 12, D: 1.42, kamera: 'serong', jarak: 1.0 }),
  monyet: resepLaju(monyet, 'dahan', { kec: (c) => jendela(c, 0.2, 0.6, 4.6, 5.2) + jendela(c, 9.2, 9.6, 10, 10.1), vmaks: 0.32, periode: 10, D: MONYET.D, tebalDahan: MONYET.tebal, tinggiDahan: MONYET.bawah * (2 / MONYET.D) - MONYET.tebal, kamera: 'serong', jarak: 1.0 }),
  'orang utan': resepLaju(orangUtan, 'dahan', { kec: () => 1, vmaks: 0.2, periode: 12, D: UTAN.D, tebalDahan: UTAN.tebal, tinggiDahan: (UTAN.genggam + 0.05) * (2 / UTAN.D), kamera: 'serong', jarak: 1.0 }),
  kelelawar: R(kelelawar, 'malam', { geser: (t) => 1.3 * t, kamera: 'serong', jarak: 0.95 }),
  'anjing laut': resepLaju(anjingLaut, 'pantai', { kec: (c) => jendela(c, 0.1, 0.6, 5.0, 5.5), vmaks: 0.22, periode: SEAL.periode, D: SEAL.D, kamera: 'serong', jarak: 1.0 }),
}
