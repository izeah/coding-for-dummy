import { THREE, bahan, grup, poros, TAU } from './alat.js'
import { loft, profil, aduk, bahanTitik, teksBulu, teksSisik, tungkai, mataNyata, pasangMata, gabung, pembatas, halus, jendela, fr, hidup, mesh, bulat, cakar, tempuh, langkah, kakiBurung, pita, bulu, teksPita, helai } from './loftLain.js'
import { panggungLain } from './panggungLain.js'

/* Hewan revisi Desember 2026, bagian burung: ayam jago, kalkun, burung dodo, burung hantu, elang.
   Burung berjalan memakai kaki bersendi (paha, betis, tarsus, jari) dengan IK, kepala "diam di udara" lalu
   menyentak maju tiap langkah seperti burung asli, leher dibentuk ulang tiap bingkai mengikuti kepala. */

const sin = Math.sin, cos = Math.cos, PI = Math.PI
const R = (buat, tempat, p = {}) => ({ buat, panggung: 'lain', tempat, tempatLain: panggungLain, ...p })
function resepLaju(buat, tempat, { kec, vmaks, periode, D, ukuran = 2, ...p }) {
  const jarak = tempuh((t) => kec(t % periode) * vmaks, periode)
  return R(() => buat(jarak, kec), tempat, { geser: (t) => jarak(t) * (ukuran / D), ukuran, ...p })
}
const mengkilap = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: o.kasar ?? 0.4, metalness: o.logam ?? 0.25, clearcoat: 0.6, sheen: 1, sheenColor: new THREE.Color(o.kilau ?? '#3AFFB0'), side: o.sisi ? THREE.DoubleSide : THREE.FrontSide, map: o.peta ?? null })

// leher lentur dari pangkal B ke kepala H (titik [x,y] di bidang badan), dibentuk ulang tiap bingkai
function leher(mat, warna, prof) {
  const pts = [[0, 0, 0], [0, 0.1, 0], [0, 0.2, 0], [0, 0.3, 0]]
  const m = loft(pts, prof, mat, { ring: 20, seg: 16, warna, ref: [1, 0, 0], ref2: [0, 1, 0] })
  m.frustumCulled = false
  const atur = ([bx, by], [hx, hy], z = 0) => {
    pts[0] = [bx, by, 0]; pts[3] = [hx, hy, z]
    pts[1] = [bx + (hx - bx) * 0.25 - 0.02, by + (hy - by) * 0.4, z * 0.2]
    pts[2] = [bx + (hx - bx) * 0.7, by + (hy - by) * 0.85, z * 0.7]
    m.userData.bentuk(pts)
  }
  return { m, atur }
}
// langkah burung: kaki kiri-kanan bergantian, badan naik-turun dan sedikit oleng; kepala ditahan lalu menyentak
function jalanBurung(kaki, hipY, { L, tapak = 0.6, angkat, oleng = 0.03, naik = 0.015, jari = 0.03 }) {
  return (fase, v) => {
    const bob = -Math.abs(cos(fase * TAU)) * naik * v
    kaki.forEach((k, i) => {
      const f = langkah(fase + i * 0.5, L, angkat * Math.min(1, v * 3), tapak)
      k.atur(f.x, -hipY - bob + f.y + jari, 0.3 + f.ayun * 0.6 - (0.5 - f.x / L) * 0.2, -f.ayun * 0.8)
    })
    const q = fr(2 * fase)
    const tahan = q < 0.7 ? 0.5 - q / 0.7 : -0.5 + (q - 0.7) / 0.3
    return { bob, oleng: sin(fase * TAU) * oleng * v, kepalaX: tahan * 0.35 * L / tapak * v }
  }
}
const pasangKaki = (o, pos) => [1, -1].map((s) => { const k = kakiBurung(o); k.akar.position.set(pos[0], pos[1], s * pos[2]); return k })

/* ======================= AYAM JAGO (ayam hutan merah / ayam kampung jantan) =======================
   Jengger merah besar bergerigi, pial merah menggantung di bawah paruh, cuping telinga putih, bulu leher (hackle)
   panjang jingga keemasan menjuntai ke bahu, punggung merah marun, dada dan perut hitam, sayap cokelat kemerahan
   dengan bulu terbang hitam kehijauan, ekor bulu sabit melengkung tinggi hitam-hijau mengkilap, kaki kuning
   bersisik dengan taji. Gerak: berjalan dengan kepala menyentak, mematuk tanah, lalu berhenti, mengepak sayap
   dan berkokok dengan leher terjulur ke atas dan paruh terbuka. */
function ayamJago(jarak, kec) {
  const mBadan = bahanTitik({ peta: teksBulu([7, 5]), kasar: 0.6 })
  const warna = (u, d) => {
    let c = aduk('#16180F', '#6E2210', halus((d.y + 0.1) / 0.4))
    c = aduk(c, '#B5431C', halus((d.y - 0.25) / 0.4))
    if (u > 0.62 && d.y < 0.35) c = aduk(c, '#14160F', halus((u - 0.62) / 0.12))
    return c
  }
  const badanM = loft([[-0.32, 0.64, 0], [-0.12, 0.58, 0], [0.08, 0.58, 0], [0.24, 0.66, 0]], profil([[0, 0.05, 0.06], [0.3, 0.14, 0.16, 0.01], [0.62, 0.15, 0.17], [0.85, 0.12, 0.14, 0.01], [1, 0.05, 0.07]]), mBadan, { ring: 30, seg: 22, warna })
  // jubah bulu leher dan bulu pelana yang menjuntai
  const mHackle = bahan('#E8962A', { kasar: 0.5 }), mPelana = bahan('#E07428', { kasar: 0.5 })
  const jubah = helai(Array.from({ length: 26 }, (_, i) => { const a = (i / 25 - 0.5) * 2.4; return [0.17 + cos(a) * 0.03, 0.74, sin(a) * 0.11, -sin(a) * 0.5, -0.5 - cos(a) * 0.3, 0.2] }), mHackle, { tebal: 0.03, seed: 3 })
  const pelana = helai(Array.from({ length: 18 }, (_, i) => { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2) / 8; return [-0.05 - k * 0.22, 0.7 - k * 0.02, s * 0.08, -s * 0.9, -0.6, 0.18] }), mPelana, { tebal: 0.028, seed: 9 })
  // sayap terlipat: penutup sayap merah, bulu terbang hitam kehijauan
  const sayap = [1, -1].map((s) => {
    const p = poros([0.12, 0.64, s * 0.14])
    p.add(bulat(1, bahan('#8E2E16', { kasar: 0.6 }), [-0.12, -0.03, s * 0.01], [0.2, 0.09, 0.03]), bulat(1, mengkilap('#1A2A22'), [-0.22, -0.08, s * 0.005], [0.17, 0.05, 0.025]), bulat(1, bahan('#7A4A20'), [-0.1, -0.08, s * 0.015], [0.12, 0.035, 0.02]))
    return p
  })
  // ekor sabit
  const mEkor = mengkilap('#122822', { sisi: true, kilau: '#40FF90' })
  const ekor = poros([-0.3, 0.66, 0], ...[[1, 0.0, 0.26], [0.85, 0.03, 0.22], [0.85, -0.03, 0.22], [0.7, 0.06, 0.18], [0.7, -0.06, 0.18], [0.55, 0.05, 0.14], [0.55, -0.05, 0.14]].map(([k, z, w]) =>
    pita([[0, 0, z * 0.3], [-0.12 * k, 0.28 * k, z], [-0.32 * k, 0.38 * k, z * 1.3], [-0.5 * k, 0.25 * k, z * 1.5], [-0.58 * k, 0.02 * k, z * 1.6]], (u) => w * 0.45 * (1 - u * 0.7), mEkor, { samping: [0, 0, 1] })))
  // kepala
  const mMerah = bahan('#D8251C', { kasar: 0.45 })
  const kepala = new THREE.Group()
  const sj = new THREE.Shape(); sj.moveTo(-0.07, 0)
  ;[[-0.07, 0.04], [-0.05, 0.025], [-0.03, 0.065], [-0.01, 0.035], [0.01, 0.075], [0.03, 0.04], [0.05, 0.07], [0.065, 0.03], [0.08, 0.045], [0.085, 0]].forEach(([x, y]) => sj.lineTo(x, y))
  const jGeo = new THREE.ExtrudeGeometry(sj, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }); jGeo.translate(0, 0, -0.007)
  const jengger = mesh(jGeo, mMerah, [0.0, 0.035, 0])
  const paruhAtas = poros([0.065, 0.0, 0]); const pa = mesh(new THREE.ConeGeometry(0.022, 0.07, 10), bahan('#E8C050', { kasar: 0.35 })); pa.rotation.z = -PI / 2 - 0.35; pa.position.set(0.03, -0.01, 0); pa.scale.z = 0.8; paruhAtas.add(pa)
  const paruhBawah = poros([0.06, -0.015, 0]); const pb = mesh(new THREE.ConeGeometry(0.015, 0.05, 8), bahan('#D8B040', { kasar: 0.35 })); pb.rotation.z = -PI / 2 - 0.15; pb.position.set(0.022, -0.004, 0); pb.scale.z = 0.8; paruhBawah.add(pb)
  const pial = [1, -1].map((s) => bulat(0.025, mMerah, [0.05, -0.06, s * 0.012], [0.8, 1.6, 0.5]))
  kepala.add(bulat(0.055, bahan('#E89030', { kasar: 0.6 }), [0, 0, 0], [1.15, 1, 0.9]), bulat(0.045, mMerah, [0.03, -0.01, 0], [0.9, 0.9, 1.05]), jengger, paruhAtas, paruhBawah, ...pial,
    ...[1, -1].map((s) => bulat(0.014, bahan('#F4F0E8'), [-0.005, -0.03, s * 0.048], [1, 1.2, 0.4])), ...pasangMata(0.013, '#D87A1A', [0.035, 0.012, 0.042], 0.9))
  const lh = leher(mBadan, (u, d) => aduk('#C86A1E', '#F0A838', u), [[0, 0.075, 0.085], [0.6, 0.05, 0.055], [1, 0.042, 0.045]])
  const mKaki = new THREE.MeshStandardMaterial({ color: '#E0B84A', roughness: 0.5, map: teksSisik([2, 4], 0.6) })
  const kaki = pasangKaki({ paha: [0.17, 0.065, 0.05], betis: [0.2, 0.04, 0.025], tarsus: [0.15, 0.02, 0.018], jari: 0.085, mPaha: bahan('#2A1E14'), mBetis: bahan('#3A2A1A'), mTarsus: mKaki, mJari: mKaki, rJari: 0.012, taji: 0.03 }, [-0.02, 0.48, 0.07])
  const jalan = jalanBurung(kaki, 0.48, { L: 0.2, angkat: 0.08, oleng: 0.02 })
  const badan = grup(badanM, jubah, pelana, ...sayap, ekor, lh.m, kepala)
  const g = grup(badan, ...kaki.map((k) => k.akar), pembatas([-0.92, 0, -0.32], [0.46, 1.05, 0.32]))
  const B = [0.19, 0.7]
  return hidup(g, (t) => {
    const c = t % 9, v = kec(c), fase = (jarak(t) * 0.6) / 0.2
    const j = jalan(fase, v)
    const patuk = jendela(c, 3.1, 3.3, 3.5, 3.7) + jendela(c, 3.9, 4.1, 4.3, 4.5)
    const kokok = jendela(c, 6.3, 6.8, 7.9, 8.4), kepak = jendela(c, 5.6, 5.75, 6.2, 6.4)
    badan.position.y = j.bob; badan.rotation.x = j.oleng
    badan.rotation.z = 0.05 + kokok * 0.25 - patuk * 0.15
    let hx = 0.1 + j.kepalaX, hy = 0.19
    hx += patuk * 0.12; hy += patuk * -0.52 + kokok * 0.12; hx -= kokok * 0.05
    lh.atur(B, [B[0] + hx, B[1] + hy])
    kepala.position.set(B[0] + hx, B[1] + hy, 0)
    kepala.rotation.z = -patuk * 0.9 + kokok * 0.55
    paruhBawah.rotation.z = -kokok * (0.35 + Math.abs(sin(c * 7)) * 0.15)
    pial.forEach((p) => { p.rotation.z = sin(t * 9) * 0.15 * (v + patuk) })
    sayap.forEach((p, i) => { const s = i ? -1 : 1; p.rotation.x = s * kepak * (0.9 + sin(c * 30) * 0.5); p.rotation.z = kepak * 0.3 })
    ekor.rotation.z = sin(fase * TAU) * 0.03
  })
}

/* ======================= KALKUN (kalkun jantan memamerkan diri) =======================
   Badan besar membulat berbulu perunggu gelap mengkilap, ekor membentuk kipas setengah lingkaran tegak dengan bulu
   bergaris (cokelat, pita hitam, ujung krem), sayap terkulai sampai hampir menyentuh tanah dengan bulu terbang
   bergaris hitam-putih, kepala dan leher tanpa bulu kebiruan dengan benjolan merah, snood merah menjuntai di atas
   paruh, pial merah di leher, janggut bulu hitam di dada. Gerak: melangkah pelan dengan kipas terbuka (strut),
   berhenti lalu "glugluk" (menggeleng cepat, snood berayun), dada menggembung, kipas berputar pamer. */
function kalkun(jarak, kec) {
  const mBadan = bahanTitik({ peta: teksBulu([9, 7]), kasar: 0.45, logam: 0.15 })
  const warna = (u, d) => aduk(aduk('#2A1A10', '#5A3A22', halus((d.y + 0.2) / 0.6)), '#7A5030', fr(u * 9) < 0.2 && d.y > -0.2 ? 0.5 : 0)
  const badanM = loft([[-0.36, 0.62, 0], [-0.12, 0.6, 0], [0.12, 0.62, 0], [0.28, 0.68, 0]], profil([[0, 0.08, 0.1], [0.3, 0.22, 0.22, 0.01], [0.6, 0.23, 0.23, 0], [0.85, 0.17, 0.18, 0.02], [1, 0.06, 0.08]]), mBadan, { ring: 30, seg: 24, warna })
  // kipas ekor: bulu bergaris disusun setengah lingkaran tegak
  const tPita = teksPita([[0, '#4A2E18'], [0.55, '#6E4826'], [0.68, '#7A5430'], [0.72, '#140C06'], [0.84, '#1A1008'], [0.88, '#B8864E'], [1, '#E6D2A8']], 'kalkun')
  const mKipas = new THREE.MeshStandardMaterial({ map: tPita, roughness: 0.6, side: THREE.DoubleSide })
  const kipas = poros([-0.32, 0.72, 0])
  for (let i = 0; i < 19; i++) {
    const a = (i / 18 - 0.5) * PI * 1.12
    const p = new THREE.Group(); p.rotation.x = a
    const b = bulu(0.78, 0.14, mKipas, { ujung: 0.3 }); b.geometry.rotateX(PI / 2); b.rotation.z = PI / 2; b.position.x = -i % 2 * 0.01; p.add(b)
    kipas.add(p)
  }
  const tPenutup = teksPita([[0, '#3A2414'], [0.7, '#5E3A20'], [0.85, '#1A1008'], [1, '#8A6038']], 'kalkun2')
  const mPenutup = new THREE.MeshStandardMaterial({ map: tPenutup, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide })
  for (let i = 0; i < 13; i++) {
    const a = (i / 12 - 0.5) * PI * 1.0
    const p = new THREE.Group(); p.rotation.x = a; p.position.x = 0.05
    const b = bulu(0.38, 0.12, mPenutup); b.geometry.rotateX(PI / 2); b.rotation.z = PI / 2 - 0.25; p.add(b)
    kipas.add(p)
  }
  kipas.rotation.z = 0.12
  // sayap terkulai dengan bulu terbang bergaris
  const tBelang = teksPita([[0, '#1A1612'], [0.12, '#1A1612'], [0.14, '#E8E4DA'], [0.24, '#E8E4DA'], [0.26, '#1A1612'], [0.38, '#1A1612'], [0.4, '#E8E4DA'], [0.5, '#E8E4DA'], [0.52, '#1A1612'], [0.64, '#1A1612'], [0.66, '#E8E4DA'], [0.76, '#E8E4DA'], [0.78, '#1A1612'], [1, '#2A2018']], 'belang')
  const mBelang = new THREE.MeshStandardMaterial({ map: tBelang, roughness: 0.7, side: THREE.DoubleSide })
  const sayap = [1, -1].map((s) => {
    const p = poros([0.12, 0.7, s * 0.2])
    p.add(bulat(1, bahan('#4A3020', { kasar: 0.5 }), [-0.16, -0.08, s * 0.02], [0.26, 0.15, 0.04]))
    for (let k = 0; k < 6; k++) { const b = bulu(0.36, 0.07, mBelang); b.geometry.rotateX(PI / 2); b.rotation.set(0, 0, -PI / 2 - 0.25 - k * 0.12); b.position.set(-0.02 - k * 0.04, -0.12, s * (0.04 + k * 0.004)); p.add(b) }
    p.rotation.x = s * 0.15
    return p
  })
  const janggut = helai(Array.from({ length: 10 }, (_, i) => [0.3, 0.66, (i - 4.5) * 0.006, 0, -0.3, 0.2]), bahan('#141210', { kasar: 0.9 }), { tebal: 0.008, seed: 4 })
  // kepala dan leher tanpa bulu
  const mKulit = bahan('#B8CCE6', { kasar: 0.5 }), mMerah = bahan('#C8222A', { kasar: 0.45 })
  const lh = leher(bahanTitik({ kasar: 0.5 }), (u, d) => (fr(u * 6 + d.z * 2) < 0.35 && u < 0.85 ? '#C8222A' : aduk('#C84048', '#B8CCE6', u * 1.4)), [[0, 0.075, 0.08], [0.5, 0.042, 0.045], [1, 0.036, 0.038]])
  const benjol = gabung(Array.from({ length: 14 }, (_, i) => { const a = i * 2.4; const b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6)); b.position.set(-0.03 + (i % 5) * 0.008, -0.04 - Math.floor(i / 5) * 0.025, sin(a) * 0.03); return b }), mMerah)
  const snood = poros([0.045, 0.035, 0]); const sn = tungkai(0.11, 0.013, 0.008, mMerah, 8); snood.add(sn)
  const pial = bulat(0.03, mMerah, [0.02, -0.06, 0], [1, 1.8, 0.6])
  const kepala = grup(bulat(0.045, mKulit, [0, 0, 0], [1.2, 1, 0.85]), benjol, snood, pial, (() => { const c = mesh(new THREE.ConeGeometry(0.014, 0.05, 8), bahan('#D8C8A8', { kasar: 0.4 })); c.rotation.z = -PI / 2 - 0.3; c.position.set(0.065, -0.008, 0); return c })(), ...pasangMata(0.011, '#3A2414', [0.025, 0.012, 0.035], 0.9))
  const mKaki = new THREE.MeshStandardMaterial({ color: '#C8988A', roughness: 0.5, map: teksSisik([2, 4], 0.6) })
  const kaki = pasangKaki({ paha: [0.18, 0.08, 0.06], betis: [0.2, 0.05, 0.03], tarsus: [0.17, 0.024, 0.02], jari: 0.1, mPaha: bahan('#2A1A10'), mBetis: bahan('#3A2416'), mTarsus: mKaki, mJari: mKaki, rJari: 0.014, taji: 0.025 }, [-0.02, 0.5, 0.09])
  const jalan = jalanBurung(kaki, 0.5, { L: 0.18, angkat: 0.07, oleng: 0.04 })
  const badan = grup(badanM, kipas, ...sayap, janggut, lh.m, kepala)
  const g = grup(badan, ...kaki.map((k) => k.akar), pembatas([-0.45, 0, -0.82], [0.5, 1.6, 0.82]))
  const B = [0.26, 0.74]
  return hidup(g, (t) => {
    const c = t % 9, v = kec(c), fase = (jarak(t) * 0.6) / 0.18
    const j = jalan(fase, v)
    const gluk = jendela(c, 5.0, 5.2, 6.4, 6.6), gembung = jendela(c, 4.4, 5.0, 7.0, 7.8)
    badan.position.y = j.bob; badan.rotation.x = j.oleng
    badanM.scale.set(1, 1 + gembung * 0.06, 1 + gembung * 0.08)
    const geleng = gluk * sin(c * 38) * 0.03
    const hx = 0.06 + j.kepalaX - gembung * 0.06, hy = 0.2 + gluk * 0.04
    lh.atur(B, [B[0] + hx, B[1] + hy], geleng)
    kepala.position.set(B[0] + hx, B[1] + hy, geleng)
    kepala.rotation.z = 0.1 + gluk * 0.25
    snood.rotation.z = -0.5 + sin(t * 5) * 0.15 + gluk * sin(c * 38 + 1) * 0.6
    snood.rotation.x = gluk * sin(c * 31) * 0.5
    kipas.rotation.y = sin(t * 0.5) * 0.12 + gembung * sin(c * 1.6) * 0.15
    kipas.scale.setScalar(1 + gembung * 0.05)
    sayap.forEach((p, i) => { p.rotation.z = gluk * sin(c * 26 + i) * 0.05 })
  })
}

/* ======================= BURUNG DODO =======================
   Burung tak bisa terbang dari Mauritius: badan gemuk membulat abu-abu kecokelatan, perut lebih pucat, sayap
   sangat kecil berbulu putih kekuningan, jumbai bulu ekor keriting putih keabu-abuan, kepala abu dengan kulit
   muka gundul gelap, paruh sangat besar panjang kekuningan dengan ujung bengkok kehitaman, kaki kuning kokoh.
   Gerak: berjalan lambat terhuyung-huyung (badan oleng ke kiri-kanan), sesekali mematuk buah di tanah dan
   mengibaskan sayap kecilnya. */
function dodo(jarak, kec) {
  const mBadan = bahanTitik({ peta: teksBulu([6, 5]), kasar: 0.8 })
  const warna = (u, d) => aduk(aduk('#C8C2B4', '#8A8780', halus((d.y + 0.3) / 0.5)), '#6E6C66', halus((d.y - 0.4) / 0.5))
  const badanM = loft([[-0.34, 0.5, 0], [-0.12, 0.45, 0], [0.1, 0.47, 0], [0.24, 0.6, 0]], profil([[0, 0.08, 0.09], [0.3, 0.26, 0.26, 0.0, 2, 1.1], [0.62, 0.27, 0.27, 0.01, 2, 1.12], [0.85, 0.2, 0.2, 0.02], [1, 0.1, 0.1]]), mBadan, { ring: 30, seg: 24, warna })
  const mEkor = bahan('#ECE8DC', { kasar: 0.8, sisi: true })
  const ekor = poros([-0.34, 0.58, 0], ...[-0.08, -0.04, 0, 0.04, 0.08].map((z, i) => pita([[0, 0, z], [-0.06, 0.08, z * 1.5], [-0.02, 0.17, z * 1.8], [0.05, 0.16 - (i % 2) * 0.02, z * 1.9]], (u) => 0.06 * (1 - u * 0.6), mEkor, { samping: [0, 0, 1] })))
  const sayap = [1, -1].map((s) => { const p = poros([0.02, 0.58, s * 0.25]); p.add(bulat(1, bahan('#E0D8B8', { kasar: 0.8 }), [-0.05, -0.02, 0], [0.09, 0.05, 0.02]), bulat(1, bahan('#F0EAD0', { kasar: 0.8 }), [-0.1, -0.04, 0], [0.05, 0.03, 0.015])); return p })
  // kepala dengan paruh besar bengkok
  const kepala = new THREE.Group()
  const mParuh = bahanTitik({ kasar: 0.4 })
  const paruh = loft([[0.0, 0.0, 0], [0.12, -0.005, 0], [0.22, 0.0, 0], [0.27, -0.035, 0]], [[0, 0.04, 0.05], [0.4, 0.033, 0.042, 0.006, 2.4], [0.75, 0.026, 0.036, 0.008, 2.4], [0.9, 0.022, 0.03], [1, 0.006, 0.008]], mParuh, { ring: 20, seg: 14, warna: (u) => (u > 0.8 ? '#3A3628' : u > 0.7 ? aduk('#D8C870', '#3A3628', (u - 0.7) / 0.1) : aduk('#B8BE78', '#DCCC6A', u)) })
  paruh.position.set(0.04, -0.02, 0); paruh.scale.set(1.4, 1.3, 1.25)
  const paruhBawah = poros([0.05, -0.05, 0]); paruhBawah.scale.set(1.4, 1.3, 1.25); paruhBawah.add(loft([[0, 0, 0], [0.18, -0.005, 0]], [[0, 0.032, 0.02], [1, 0.008, 0.006]], bahan('#B8B270', { kasar: 0.4 }), { ring: 10, seg: 10 }))
  kepala.add(bulat(0.085, bahan('#8E8C86', { kasar: 0.8 }), [-0.02, 0.01, 0], [1.1, 1, 0.95]), bulat(0.07, bahan('#3E3C36', { kasar: 0.6 }), [0.03, -0.01, 0], [0.9, 0.8, 1.05]), paruh, paruhBawah,
    ...pasangMata(0.016, '#E8E0A0', [0.035, 0.01, 0.06], 0.9), ...[1, -1].map((s) => bulat(0.008, '#2A2820', [0.17, 0.005, s * 0.022], [2, 0.6, 0.6])))
  const lh = leher(bahanTitik({ peta: teksBulu([3, 3]), kasar: 0.8 }), (u, d) => aduk('#7E7C76', '#A8A49A', -d.x), [[0, 0.13, 0.13], [0.6, 0.09, 0.09], [1, 0.075, 0.075]])
  const mKaki = new THREE.MeshStandardMaterial({ color: '#D8B048', roughness: 0.5, map: teksSisik([2, 4], 0.7) })
  const kaki = pasangKaki({ paha: [0.15, 0.08, 0.06], betis: [0.15, 0.05, 0.04], tarsus: [0.12, 0.035, 0.03], jari: 0.09, mPaha: bahan('#8A8780'), mBetis: mKaki, mTarsus: mKaki, mJari: mKaki, rJari: 0.018 }, [0.0, 0.34, 0.11])
  const jalan = jalanBurung(kaki, 0.34, { L: 0.15, angkat: 0.06, oleng: 0.1, naik: 0.02 })
  const badan = grup(badanM, ekor, ...sayap, lh.m, kepala)
  const g = grup(badan, ...kaki.map((k) => k.akar), pembatas([-0.52, 0, -0.34], [0.72, 1.0, 0.34]))
  const B = [0.22, 0.64]
  return hidup(g, (t) => {
    const c = t % 8, v = kec(c), fase = (jarak(t) * 0.6) / 0.15
    const j = jalan(fase, v)
    const patuk = jendela(c, 4.6, 5.0, 5.6, 6.0), kibas = jendela(c, 6.4, 6.5, 7.0, 7.2)
    badan.position.y = j.bob; badan.rotation.x = j.oleng
    badan.rotation.z = -patuk * 0.15
    const hx = 0.08 + j.kepalaX + patuk * 0.1, hy = 0.18 - patuk * 0.5
    lh.atur(B, [B[0] + hx, B[1] + hy])
    kepala.position.set(B[0] + hx, B[1] + hy, 0)
    kepala.rotation.z = -0.1 - patuk * 0.9 + sin(t * 1.1) * 0.05
    paruhBawah.rotation.z = -jendela(c, 5.1, 5.2, 5.4, 5.5) * 0.3
    sayap.forEach((p, i) => { const s = i ? -1 : 1; p.rotation.x = s * kibas * (0.6 + sin(c * 28) * 0.4) })
    ekor.rotation.x = sin(fase * TAU) * 0.15 * v
  })
}

/* ======================= BURUNG HANTU (burung hantu bertelinga, seperti beluk) =======================
   Badan tegak gempal berbulu cokelat bergaris gelap, dada krem kecokelatan bercoret, wajah berbentuk cakram
   (piringan bulu) dengan tepi gelap, mata besar jingga menghadap ke depan, paruh kecil bengkok, jumbai bulu
   "telinga" di atas kepala, kaki berbulu dengan cakar hitam mencengkeram dahan. Gerak: bertengger di dahan pada
   malam hari, kepala berputar jauh ke kiri dan ke kanan (sampai menghadap belakang), memiringkan kepala,
   berkedip pelan, dan sesekali mengembangkan bulunya. */
function burungHantu() {
  const mBadan = bahanTitik({ peta: teksBulu([7, 6], true), kasar: 0.85 })
  const warna = (u, d) => {
    let c = aduk('#D8B07A', '#7A5634', halus((-d.x + 0.2) / 0.6))
    if (u < 0.15) c = aduk(c, '#6A4A2C', 0.4)
    return c
  }
  const badanM = loft([[0.0, 0.06, 0], [0.01, 0.25, 0], [0.02, 0.45, 0], [0.0, 0.6, 0]], profil([[0, 0.08, 0.09], [0.2, 0.2, 0.21, 0.02], [0.55, 0.22, 0.23, 0.02], [0.85, 0.18, 0.19], [1, 0.12, 0.13]]), mBadan, { ref: [1, 0, 0], ring: 28, seg: 24, warna })
  const sayap = [1, -1].map((s) => { const p = poros([-0.02, 0.5, s * 0.19]); p.add(bulat(1, new THREE.MeshStandardMaterial({ color: '#7A5634', roughness: 0.85, map: teksBulu([3, 3], true) }), [-0.06, -0.18, 0], [0.14, 0.25, 0.05])); p.rotation.x = s * 0.08; return p })
  const ekor = bulat(1, bahan('#6A4A2C', { kasar: 0.85 }), [-0.17, 0.08, 0], [0.08, 0.14, 0.1])
  // kepala
  const kepala = poros([0.01, 0.66, 0])
  const kepalaM = bulat(0.2, new THREE.MeshStandardMaterial({ color: '#8A6440', roughness: 0.85, map: teksBulu([3, 3], true) }), [0, 0.06, 0], [0.95, 0.82, 1.05])
  const mCakram = bahan('#C8945A', { kasar: 0.9, sisi: true }), mTepi = bahan('#3A2414', { kasar: 0.9 })
  const cakram = [1, -1].flatMap((s) => {
    const d = mesh(new THREE.SphereGeometry(0.11, 24, 12, 0, TAU, 0, PI * 0.42), mCakram, [0.11, 0.06, s * 0.075])
    d.rotation.z = PI / 2; d.rotation.y = s * 0.35; d.scale.set(1, 0.45, 1); d.position.x = 0.16
    const tepi = mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 24, PI * 1.3), mTepi, [0.115, 0.06, s * 0.08]); tepi.rotation.set(0, PI / 2 + s * 0.35, s > 0 ? PI * 0.85 : -PI * 0.15)
    return [d, tepi]
  })
  const mataG = [1, -1].map((s) => { const m = mataNyata(0.05, '#F08A14', { besarPupil: 0.62 }); m.position.set(0.13, 0.08, s * 0.072); m.rotation.y = s * 0.12; return m })
  const kelopak = [1, -1].map((s) => { const k = mesh(new THREE.SphereGeometry(0.054, 20, 10, 0, TAU, 0, PI / 2), bahan('#8A6440', { kasar: 0.85 }), [0.13, 0.08, s * 0.072]); k.rotation.z = -0.2; return k })
  const paruh = mesh(new THREE.ConeGeometry(0.022, 0.07, 10), bahan('#3A3632', { kasar: 0.35 }), [0.2, 0.02, 0]); paruh.rotation.z = PI + 0.25
  const tekak = bulat(0.06, bahan('#F2EAD8', { kasar: 0.9 }), [0.13, -0.06, 0], [0.8, 0.5, 1.2])
  const telinga = [1, -1].map((s) => { const p = poros([0.02, 0.2, s * 0.1]); p.add(...[0, 1, 2].map((k) => { const c = mesh(new THREE.ConeGeometry(0.025 - k * 0.004, 0.13 - k * 0.02, 6), bahan(k ? '#4A3420' : '#6A4A2C', { kasar: 0.9 }), [k * -0.012, 0.06, s * k * 0.01]); c.scale.z = 0.5; return c })); p.rotation.set(s * -0.35, 0, -0.25); return p })
  kepala.add(kepalaM, ...cakram, ...mataG, ...kelopak, paruh, tekak, ...telinga)
  kepala.rotation.order = 'YXZ'
  // kaki berbulu mencengkeram dahan (dahan memanjang ke arah z model)
  const mBuluKaki = bahan('#D8BC8A', { kasar: 0.95 }), mJari = bahan('#8A7A60', { kasar: 0.6 })
  const kaki = [1, -1].map((s) => {
    const p = poros([0.03, 0.0, s * 0.08], bulat(0.05, mBuluKaki, [0, 0.05, 0], [1, 1.3, 0.9]))
    for (const [a, z] of [[0, -0.02], [0, 0.02], [PI, -0.01], [PI, 0.015]]) {
      const j = new THREE.Group(); j.position.set(0, 0.01, z); j.rotation.y = a
      const r1 = tungkai(0.05, 0.012, 0.01, mJari, 6); r1.rotation.z = PI / 2 - 0.2; j.add(r1)
      const r2 = poros([0.05, -0.01, 0]); const t2 = tungkai(0.045, 0.01, 0.008, mJari, 6); r2.add(t2); const ck = cakar(0.03, 0.007, '#141210'); ck.position.y = -0.045; ck.rotation.z = PI - 0.6; r2.add(ck); r2.rotation.z = 0.6; j.add(r2)
      p.add(j)
    }
    return p
  })
  const tubuh = grup(badanM, ...sayap, ekor, kepala)
  const g = grup(tubuh, ...kaki, pembatas([-0.3, -0.05, -0.3], [0.32, 1.02, 0.3]))
  return hidup(g, (t) => {
    const c = t % 14
    // putaran kepala: ke kiri, kembali, lalu jauh ke kanan sampai hampir menghadap belakang
    const yaw = jendela(c, 1.0, 1.8, 3.6, 4.4) * 1.5 - jendela(c, 6.0, 7.2, 9.4, 10.6) * 2.6 + jendela(c, 11.5, 12, 12.6, 13.1) * 0.5
    kepala.rotation.y = 0.35 + yaw
    kepala.rotation.x = sin(t * 0.7) * 0.08 + jendela(c, 4.6, 5.0, 5.6, 6.0) * 0.35
    kepala.rotation.z = sin(t * 0.5) * 0.04 - jendela(c, 12, 12.3, 12.8, 13.2) * 0.15
    const kedip = Math.max(jendela(c, 5.2, 5.3, 5.45, 5.6), jendela(c, 10.9, 11.0, 11.15, 11.3), jendela(t % 3.7, 2.0, 2.1, 2.2, 2.3))
    kelopak.forEach((k) => { k.rotation.z = 1.4 - kedip * 2.7; k.visible = kedip > 0.02 })
    const kembang = jendela(c, 7.5, 8.0, 8.6, 9.4)
    tubuh.scale.set(1 + kembang * 0.08 + sin(t * 1.8) * 0.006, 1 + sin(t * 1.8) * 0.006, 1 + kembang * 0.1)
    sayap.forEach((p, i) => { p.rotation.x = (i ? -1 : 1) * (0.08 + kembang * 0.2) })
  })
}

/* ======================= ELANG (elang botak) =======================
   Badan cokelat gelap, kepala dan ekor putih, paruh kuning besar bengkok, mata kuning di bawah alis menonjol,
   sayap sangat lebar dengan bulu primer di ujung terbuka seperti jari, kaki kuning terlipat di bawah ekor.
   Gerak: melayang tinggi memanfaatkan angin dengan sayap terbentang hampir diam (sedikit melentur), berbelok
   perlahan dengan memiringkan badan, menoleh melihat ke bawah, dan sesekali mengepak beberapa kali. */
function elang() {
  const mBadan = bahanTitik({ peta: teksBulu([6, 4]), kasar: 0.8 })
  const badanM = loft([[-0.42, 0, 0], [-0.15, 0.0, 0], [0.1, 0.01, 0], [0.3, 0.03, 0]], profil([[0, 0.05, 0.04], [0.3, 0.12, 0.1, 0], [0.6, 0.12, 0.11, -0.005], [0.85, 0.09, 0.085], [1, 0.07, 0.07]]), mBadan, { ring: 26, seg: 20, warna: (u, d) => (u > 0.9 ? '#F4F0E6' : aduk('#3A2414', '#4E3420', d.y)) })
  const kepala = poros([0.33, 0.04, 0])
  const mPutih = new THREE.MeshStandardMaterial({ color: '#F6F2E8', roughness: 0.85, map: teksBulu([2, 2]) })
  const paruh = loft([[0, 0, 0], [0.06, 0.005, 0], [0.11, -0.005, 0], [0.13, -0.04, 0]], [[0, 0.03, 0.03], [0.5, 0.022, 0.028, 0.004, 2.4], [0.85, 0.012, 0.016], [1, 0.003, 0.004]], bahan('#F2C02A', { kasar: 0.35 }), { ring: 16, seg: 12 })
  paruh.position.set(0.08, -0.005, 0)
  kepala.add(bulat(0.085, mPutih, [0.02, 0.01, 0], [1.25, 0.95, 0.9]), paruh, ...[1, -1].map((s) => bulat(0.02, mPutih, [0.07, 0.035, s * 0.04], [1.4, 0.5, 0.7])), ...pasangMata(0.016, '#E8C838', [0.06, 0.018, 0.05], 0.7))
  kepala.rotation.order = 'YXZ'
  // sayap: lengan (penutup + bulu sekunder) dan tangan dengan bulu primer terbuka seperti jari
  const tBulu = teksPita([[0, '#3A2414'], [0.7, '#2E1C10'], [1, '#1E120A']], 'elang')
  const mSayap = new THREE.MeshStandardMaterial({ color: '#FFFFFF', map: tBulu, roughness: 0.8, side: THREE.DoubleSide })
  const mPenutup = new THREE.MeshStandardMaterial({ color: '#4A3018', roughness: 0.85, map: teksBulu([4, 2]), side: THREE.DoubleSide })
  const lembar = (titik, mat) => { const s = new THREE.Shape(); s.moveTo(...titik[0]); titik.slice(1).forEach((p) => s.lineTo(...p)); const geo = new THREE.ShapeGeometry(s); geo.rotateX(PI / 2); return mesh(geo, mat) }
  const sayap = [1, -1].map((s) => {
    const bahu = poros([0.05, 0.03, s * 0.08]); bahu.rotation.order = 'XYZ'
    const lengan = lembar([[0.1, 0], [0.12, 0.3], [0.1, 0.62], [-0.06, 0.66], [-0.22, 0.6], [-0.28, 0.3], [-0.3, 0.05], [-0.05, 0]], mPenutup)
    const sekunder = Array.from({ length: 9 }, (_, i) => { const b = bulu(0.16, 0.08, mSayap, { ujung: 0.35 }); b.geometry.rotateX(PI / 2); b.rotation.y = PI + 0.1; b.position.set(-0.17, 0.002, 0.07 + i * 0.065); return b })
    const tangan = poros([0, 0, 0.6])
    tangan.add(lembar([[0.1, 0], [0.04, 0.3], [-0.04, 0.33], [-0.2, 0.06], [-0.2, 0]], mPenutup))
    const primer = Array.from({ length: 7 }, (_, i) => { const a = -0.1 - i * 0.2; const b = bulu(0.42 - Math.abs(i - 2.5) * 0.03, 0.075, mSayap, { ujung: 0.3 }); b.geometry.rotateX(PI / 2); b.rotation.y = -PI / 2 + a + 0.25; b.position.set(0.03 - i * 0.035, 0.003 * i, 0.22 + i * 0.012); return b })
    tangan.add(...primer)
    bahu.add(lengan, ...sekunder, tangan)
    bahu.scale.z = s
    return { bahu, tangan, s }
  })
  const ekor = poros([-0.4, 0, 0], ...Array.from({ length: 7 }, (_, i) => { const b = bulu(0.28, 0.09, mPutih, { ujung: 0.4 }); b.geometry.rotateX(PI / 2); b.rotation.y = PI + (i - 3) * 0.1; return b }))
  const mKaki = bahan('#F2C02A', { kasar: 0.5 })
  const kaki = [1, -1].map((s) => grup(bulat(0.03, mKaki, [-0.32, -0.07, s * 0.04], [1.6, 0.7, 0.8]), ...[0, 1, 2].map((k) => { const c = cakar(0.03, 0.008); c.position.set(-0.27, -0.08, s * (0.03 + k * 0.012)); c.rotation.z = PI / 2; return c })))
  const tubuh = grup(badanM, kepala, ...sayap.map((x) => x.bahu), ekor, ...kaki)
  const g = grup(tubuh, pembatas([-0.7, -0.35, -1.36], [0.62, 0.4, 1.36]))
  g.position.y = 0
  return hidup(g, (t) => {
    const c = t % 10
    const kepak = jendela(c, 6.0, 6.2, 7.8, 8.0)
    const fk = sin(c * 7.5) * kepak
    tubuh.rotation.x = sin(t * 0.45) * 0.22 // miring berbelok
    tubuh.rotation.z = 0.05 + sin(t * 0.6) * 0.04 - kepak * 0.06
    tubuh.position.y = -fk * 0.04
    for (const { bahu, tangan, s } of sayap) {
      bahu.rotation.x = s * (-0.12 - sin(t * 1.3) * 0.04 + fk * 0.75)
      bahu.rotation.y = s * (0.05 - kepak * 0.12)
      tangan.rotation.x = s * (0.08 + sin(t * 1.3 + 0.6) * 0.05 + fk * 0.35)
      tangan.rotation.y = s * (-0.12 + kepak * 0.2 * (1 - fk))
    }
    kepala.rotation.y = sin(t * 0.35) * 0.4
    kepala.rotation.z = -0.25 + sin(t * 0.5) * 0.12
    ekor.rotation.x = sin(t * 0.45) * 0.25
  })
}

export const RESEP_BURUNG = {
  'ayam jago': resepLaju(ayamJago, 'peternakan', { kec: (c) => jendela(c, 0.1, 0.5, 2.7, 3.0) + jendela(c, 4.6, 4.9, 5.3, 5.6), vmaks: 0.3, periode: 9, D: 1.38, kamera: 'serong', jarak: 1.0 }),
  kalkun: resepLaju(kalkun, 'peternakan', { kec: (c) => jendela(c, 0.2, 0.7, 3.6, 4.2) + jendela(c, 7.6, 8.0, 8.6, 9.0), vmaks: 0.2, periode: 9, D: 1.64, kamera: 'serong', jarak: 1.0 }),
  'burung dodo': resepLaju(dodo, 'hutan', { kec: (c) => jendela(c, 0.2, 0.6, 4.0, 4.4), vmaks: 0.2, periode: 8, D: 1.24, kamera: 'serong', warnaTanah: '#7E8A44' }),
  'burung hantu': R(burungHantu, 'dahan', { malam: true, putar: -1.15, tebalDahan: 0.1, tinggiDahan: -0.1, kamera: 'serong', jarak: 1.05 }),
  elang: R(elang, 'langit', { geser: (t) => 1.6 * t, kamera: 'serong', jarak: 0.95 }),
}
