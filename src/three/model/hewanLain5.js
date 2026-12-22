import { THREE, bahan, grup, poros, TAU, acak, kanvas } from './alat.js'
import { loft, profil, aduk, bahanTitik, teksBulu, teksSisik, tungkai, rantai, pasangMata, pembatas, halus, jendela, campur, fr, hidup, mesh, bulat, cakar, tempuh, langkah, kakiBurung, pita, bulu, teksPita, helai, ik2, gabung } from './loftLain.js'
import { panggungLain } from './panggungLain.js'

/* Hewan revisi Desember 2026, bagian 5: ayam (betina), burung gagak, merpati, soang, bebek, flamingo, burung beo,
   brontosaurus. Burung disusun dari badan loft, leher lentur (kurva Bezier, dibentuk ulang tiap bingkai), kepala,
   sayap dari helai bulu yang bisa dilipat rapat di sisi badan atau dibentangkan untuk mengepak, ekor kipas, dan kaki
   bersendi dengan IK (langkah menapak). Badan berputar di sekitar pinggul (pusat), jadi titik patuk di tanah
   dihitung balik ke ruang badan (keLokal) supaya paruh benar-benar menyentuh tanah/air. */

const sin = Math.sin, cos = Math.cos, PI = Math.PI
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const R = (buat, tempat, p = {}) => ({ buat, panggung: 'lain', tempat, tempatLain: panggungLain, ...p })
function resepLaju(buat, tempat, { kec, vmaks, periode, D, ukuran = 2, ...p }) {
  const jarak = tempuh((t) => kec(t % periode) * vmaks, periode)
  return R(() => buat(jarak, kec), tempat, { geser: (t) => jarak(t) * (ukuran / D), ukuran, ...p })
}
const mengkilap = (c, kilau, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: o.kasar ?? 0.42, metalness: 0.1, clearcoat: 0.5, clearcoatRoughness: 0.4, sheen: o.kuatKilau ?? 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(kilau), map: o.peta ?? null, vertexColors: !!o.titik, side: o.sisi ? THREE.DoubleSide : THREE.FrontSide })
const bahanBulu = (kunci, nama, o = {}) => new THREE.MeshStandardMaterial({ map: teksPita(kunci, nama), roughness: o.kasar ?? 0.75, side: THREE.DoubleSide })
const LIPAT = PI / 2 - 0.08 // sudut sayap terlipat rapat di sisi badan

// leher lentur: kurva Bezier dari pangkal B ke kepala H dengan titik kendali C1, C2 (bidang badan), z = geser samping
function leherB(mat, warna, prof, n = 6) {
  const pts = Array.from({ length: n }, (_, i) => [0, i * 0.1, 0])
  const m = loft(pts, prof, mat, { ring: n * 3 + 4, seg: 14, warna, ref: [0, 0, 1], ref2: [1, 0, 0] })
  m.frustumCulled = false
  const atur = (B, C1, C2, H, z = 0) => {
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1), a = (1 - s) ** 3, b = 3 * (1 - s) ** 2 * s, c = 3 * (1 - s) * s * s, d = s ** 3
      pts[i] = [a * B[0] + b * C1[0] + c * C2[0] + d * H[0], a * B[1] + b * C1[1] + c * C2[1] + d * H[1], z * s * s]
    }
    m.userData.bentuk(pts)
  }
  return { m, atur }
}
const leherAuto = (lh, B, H, z) => lh.atur(B, [B[0] + (H[0] - B[0]) * 0.15, B[1] + (H[1] - B[1]) * 0.5], [B[0] + (H[0] - B[0]) * 0.6, B[1] + (H[1] - B[1]) * 0.9], H, z)
const campur2 = (a, b, k) => [campur(a[0], b[0], k), campur(a[1], b[1], k)]

/* sayap dari helai bulu. Ruang lokal: bulu mendatar di bidang XZ, mengarah -X (ke belakang), membentang ke +Z.
   atur(buka 0..1, angkat = sudut putar X: LIPAT = menempel di sisi badan, 0 = datar, negatif = terangkat, miring = ujung turun) */
// jari = jumlah bulu primer terluar yang ramping dan ujungnya terpisah seperti jari (gagak, elang); 0 = tanpa
function sayapB({ mPrimer, mSekunder, mPenutup, n = 9, pj = 0.2, lb = 0.05, lengan = 0.3, pos, s, miring = 0.12, tutup = [0.14, 0.05], jari = 0 }) {
  const p = poros([pos[0], pos[1], s * pos[2]]); p.rotation.order = 'ZXY'; p.scale.z = s
  const helaiB = Array.from({ length: n }, (_, i) => {
    const k = i / (n - 1)
    const uj = Math.max(0, i - (n - 1 - jari)) // 1..jari untuk bulu jari, 0 untuk yang lain
    const b = bulu(pj * (0.72 + k * 0.45) * (uj ? 1.06 : 1), uj ? lb * 0.62 : lb, k > 0.45 ? mPrimer : (mSekunder ?? mPrimer), { ujung: 0.3 })
    b.geometry.rotateX(PI / 2); b.position.y = (n - i) * 0.0025; p.add(b)
    return { b, k, uj }
  })
  const penutup = bulat(1, mPenutup, [0, 0, 0]); p.add(penutup)
  const atur = (buka = 0, angkat = LIPAT, mir = miring) => {
    for (const { b, k, uj } of helaiB) {
      b.position.z = buka * lengan * k + (1 - buka) * k * 0.012
      b.position.x = buka * 0.03 * k
      // dengan jari: bulu sekunder hampir sejajar (sayap lebar bertepi lurus), hanya jari yang menyebar
      const sebar = jari ? (uj ? 0.5 + (uj / jari) * 0.65 : k * 0.3) : k ** 1.6 * 1.05
      b.rotation.y = -PI + buka * sebar + (1 - buka) * k * 0.05
      if (uj) b.rotation.z = buka * uj * 0.03 // ujung jari sedikit bertingkat ke atas
    }
    penutup.position.set(-tutup[0] * 0.45 + buka * 0.02, (n + 2) * 0.0025, tutup[1] * 0.3 + buka * lengan * 0.4)
    penutup.scale.set(tutup[0], 0.014, tutup[1] + buka * lengan * 0.42)
    p.rotation.x = s * angkat; p.rotation.z = mir
  }
  atur()
  return { p, atur }
}
// ekor kipas mendatar mengarah -X; atur(buka) melebarkan kipas; panjang(i) mengatur panjang tiap helai (ekor bertingkat)
function ekorB({ mat, n = 8, pj = 0.18, lb = 0.05, pos, sebar = 0.5, panjang }) {
  const p = poros(pos), m = (n - 1) / 2
  const hl = Array.from({ length: n }, (_, i) => { const b = bulu(pj * (panjang ? panjang(Math.abs(i - m) / m) : 1 - (Math.abs(i - m) / m) * 0.15), lb, mat, { ujung: 0.4 }); b.geometry.rotateX(PI / 2); b.position.y = -Math.abs(i - m) * 0.002; p.add(b); return b })
  const atur = (buka = 0) => hl.forEach((b, i) => { b.rotation.y = PI + ((i - m) / m) * sebar * (0.35 + buka * 0.65) })
  atur()
  return { p, atur }
}
const pasangKaki = (o, pos) => [1, -1].map((s) => { const k = kakiBurung(o); k.akar.position.set(pos[0], pos[1], s * pos[2]); return k })
// selaput renang di antara tiga jari depan (bebek, soang, flamingo)
function selaput(k, jari, lebar, mat) {
  const sd = k.sendi[2], pj = sd.children[sd.children.length - 1]
  const c = cos(lebar) * jari * 0.85, s = sin(lebar) * jari * 0.85
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, -c, -s, 0, -jari, 0, 0, 0, 0, 0, -jari, 0, 0, -c, s], 3)); geo.computeVertexNormals()
  pj.add(mesh(geo, mat))
}
// langkah burung (kiri-kanan bergantian); hasil: naik-turun badan, oleng, kepala ditahan lalu menyentak, sasaran kaki F
function jalanBurung(hipY, { L, tapak = 0.6, angkat, oleng = 0.03, naik = 0.015, jari = 0.03 }) {
  return (fase, v) => {
    const bob = -Math.abs(cos(fase * TAU)) * naik * v
    const F = [0, 1].map((i) => { const f = langkah(fase + i * 0.5, L, angkat * Math.min(1, v * 3), tapak); return [f.x, -hipY + f.y + jari, 0.3 + f.ayun * 0.6 - (0.5 - f.x / L) * 0.2, -f.ayun * 0.8] })
    const q = fr(2 * fase), tahan = q < 0.7 ? 0.5 - q / 0.7 : -0.5 + (q - 0.7) / 0.3
    return { bob, oleng: sin(fase * TAU) * oleng * v, kepalaX: tahan * 0.35 * (L / tapak) * v, F }
  }
}
const pakai = (kaki, F, hipY, bob = 0) => kaki.forEach((k, i) => { k.akar.position.y = hipY + bob; k.atur(F[i][0], F[i][1] - bob, F[i][2], F[i][3]) })
const campurF = (a, b, k) => a.map((x, i) => campur(x, b[i], k))

// rakit burung: badan berputar di pusat (pinggul), kaki di luar badan supaya tetap menapak
function rakit(o) {
  const badanM = loft(o.tulang, profil(o.prof), o.mBadan, { ring: 30, seg: 22, warna: o.warna })
  const lh = leherB(o.mLeher ?? o.mBadan, o.warnaLeher, o.profLeher, o.nLeher ?? 6)
  const k = o.kepala()
  k.kepala.rotation.order = 'YXZ'
  const sayap = o.sayap ? [1, -1].map((s) => sayapB({ ...o.sayap, s })) : []
  const ekor = o.ekor ? ekorB(o.ekor) : null
  const kaki = o.kaki ? pasangKaki(o.kaki, o.pinggul) : []
  if (o.selaput) kaki.forEach((x) => selaput(x, o.kaki.jari, o.kaki.lebarJari ?? 0.4, o.selaput))
  const dalam = grup(badanM, lh.m, k.kepala, ...sayap.map((x) => x.p), ekor?.p, ...(o.tambah ?? []))
  const P = o.pusat ?? [o.pinggul[0], o.pinggul[1]]
  dalam.position.set(-P[0], -P[1], 0)
  const badan = poros([P[0], P[1], 0], dalam)
  const semua = grup(badan, ...kaki.map((x) => x.akar))
  const g = grup(semua, pembatas(...o.batas))
  return { g, semua, badan, P, lh, sayap, ekor, kaki, ...k }
}
function posBadan(r, bob, rz, oleng = 0, yaw = 0) { r.badan.position.set(r.P[0], r.P[1] + bob, 0); r.badan.rotation.set(oleng, yaw, rz) }
// titik dunia (ruang `semua`) -> ruang badan yang dimiringkan rz di sekitar pusat P
function keLokal(W, rz, P, dy = 0) { const x = W[0] - P[0], y = W[1] - P[1] - dy, c = cos(-rz), s = sin(-rz); return [P[0] + x * c - y * s, P[1] + x * s + y * c] }
const kepakSayap = (sayap, buka, angkat, mir) => sayap.forEach((x) => x.atur(buka, angkat, mir))

/* ======================= AYAM (ayam kampung betina cokelat) =======================
   Bulu cokelat kemerahan, leher keemasan, jengger kecil dan pial pendek merah, muka merah, ekor pendek tegak,
   kaki kuning tanpa taji. Gerak: berjalan dengan kepala menyentak, mematuk biji di tanah, mengais tanah dengan
   kaki bergantian lalu mematuk lagi, memiringkan kepala, berkotek, sesekali mengibas sayap. */
const kecAyam = (c) => jendela(c, 0.1, 0.5, 2.6, 3.0) + jendela(c, 5.0, 5.3, 6.6, 7.0)
function ayam(jarak, kec) {
  const mBadan = bahanTitik({ peta: teksBulu([7, 5]), kasar: 0.75 })
  const mKuning = new THREE.MeshStandardMaterial({ color: '#E2BE58', roughness: 0.5, map: teksSisik([2, 4], 0.6) })
  const mMerah = bahan('#D82A20', { kasar: 0.45 })
  const mEkor = bahanBulu([[0, '#7A4220'], [0.5, '#4E2A14'], [1, '#2A180E']], 'ayamE')
  const ekorT = poros([-0.25, 0.7, 0], ...[1, -1].flatMap((s) => Array.from({ length: 5 }, (_, i) => { const b = bulu(0.2 - i * 0.012, 0.065, mEkor, { ujung: 0.4 }); b.rotation.set(s * 0.22, 0, 1.75 + i * 0.17); b.position.z = s * 0.02; return b })))
  const kepala = () => {
    const kepala = new THREE.Group()
    const sj = new THREE.Shape(); sj.moveTo(-0.04, 0)
    ;[[-0.04, 0.02], [-0.025, 0.014], [-0.014, 0.034], [0, 0.02], [0.012, 0.037], [0.025, 0.018], [0.037, 0.028], [0.05, 0]].forEach(([x, y]) => sj.lineTo(x, y))
    const jGeo = new THREE.ExtrudeGeometry(sj, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }); jGeo.translate(0, 0, -0.005)
    const pa = mesh(new THREE.ConeGeometry(0.017, 0.055, 10), bahan('#D8B868', { kasar: 0.35 }), [0.075, -0.012, 0]); pa.rotation.z = -PI / 2 - 0.35; pa.scale.z = 0.8
    const paruhBawah = poros([0.055, -0.02, 0]); const pb = mesh(new THREE.ConeGeometry(0.011, 0.04, 8), bahan('#C8A858', { kasar: 0.35 }), [0.018, -0.002, 0]); pb.rotation.z = -PI / 2 - 0.15; pb.scale.z = 0.8; paruhBawah.add(pb)
    kepala.add(bulat(0.05, bahan('#C88A48', { kasar: 0.7 }), [0, 0, 0], [1.15, 1, 0.9]), bulat(0.034, mMerah, [0.032, -0.01, 0], [0.9, 0.9, 1.3]), mesh(jGeo, mMerah, [0.005, 0.038, 0]), pa, paruhBawah,
      ...[1, -1].map((s) => bulat(0.014, mMerah, [0.05, -0.045, s * 0.009], [0.8, 1.4, 0.5])), ...pasangMata(0.012, '#D88A1A', [0.035, 0.01, 0.038], 0.9))
    return { kepala, paruhBawah }
  }
  const r = rakit({
    tulang: [[-0.3, 0.62, 0], [-0.12, 0.56, 0], [0.07, 0.57, 0], [0.22, 0.65, 0]],
    prof: [[0, 0.05, 0.07], [0.3, 0.15, 0.17, 0.01], [0.62, 0.16, 0.18], [0.85, 0.12, 0.14, 0.01], [1, 0.05, 0.07]],
    mBadan, warna: (u, d) => { let c = aduk('#C8925A', '#9A5A2C', halus((d.y + 0.3) / 0.6)); c = aduk(c, '#7E4420', halus((d.y - 0.3) / 0.4)); return c },
    profLeher: [[0, 0.08, 0.075], [0.6, 0.05, 0.05], [1, 0.04, 0.042]], warnaLeher: (u) => aduk('#A8642E', '#D29A54', u),
    kepala,
    sayap: { mPrimer: bahanBulu([[0, '#9A5A2C'], [0.6, '#7A4220'], [1, '#4A2812']], 'ayamP'), mPenutup: new THREE.MeshStandardMaterial({ color: '#94522A', roughness: 0.8, map: teksBulu([3, 2]) }), n: 8, pj: 0.17, lb: 0.06, lengan: 0.28, pos: [0.1, 0.67, 0.13], miring: 0.2, tutup: [0.15, 0.07] },
    kaki: { paha: [0.16, 0.06, 0.045], betis: [0.18, 0.038, 0.024], tarsus: [0.13, 0.019, 0.017], jari: 0.08, mPaha: bahan('#8A5028'), mBetis: bahan('#9A5A2C'), mTarsus: mKuning, mJari: mKuning, rJari: 0.011 },
    pinggul: [-0.02, 0.46, 0.065], tambah: [ekorT], batas: [[-0.52, 0, -0.3], [0.42, 0.9, 0.3]],
  })
  const jalan = jalanBurung(0.46, { L: 0.18, angkat: 0.07, oleng: 0.02 })
  const B = [0.19, 0.69]
  return hidup(r.g, (t) => {
    const c = t % 10, v = kec(c), fase = (jarak(t) * 0.6) / 0.18
    const j = jalan(fase, v)
    let patuk = 0
    for (const a of [3.2, 3.65, 4.1, 8.9, 9.35]) patuk += jendela(c, a, a + 0.12, a + 0.22, a + 0.38)
    const condong = jendela(c, 3.0, 3.2, 4.5, 4.7) + jendela(c, 7.0, 7.2, 9.6, 9.9)
    const rz = 0.04 - condong * 0.18
    posBadan(r, j.bob, rz, j.oleng)
    const H0 = [B[0] + 0.1 + j.kepalaX, B[1] + 0.18 - condong * 0.06]
    const H = campur2(H0, keLokal([0.36, 0.08], rz, r.P, j.bob), patuk)
    leherAuto(r.lh, B, H)
    r.kepala.position.set(H[0], H[1], 0)
    r.kepala.rotation.z = -patuk * 1.0 + sin(t * 1.3) * 0.05
    r.kepala.rotation.x = jendela(c, 4.8, 5.0, 5.6, 5.8) * 0.45 // memiringkan kepala, melirik
    r.kepala.rotation.y = sin(t * 0.8) * 0.15
    r.paruhBawah.rotation.z = -(jendela(t % 4.3, 1.0, 1.08, 1.2, 1.3) + jendela(t % 4.3, 1.4, 1.48, 1.6, 1.7)) * 0.3 // berkotek
    // mengais: kaki menyapu tanah ke belakang bergantian
    const F = j.F
    ;[[7.2, 7.65], [7.75, 8.2], [8.3, 8.72]].forEach(([a, b], k) => {
      const i = k % 2, w = jendela(c, a, a + 0.06, b - 0.06, b), s = klem((c - a) / (b - a))
      if (w > 0) F[i] = campurF(F[i], [0.08 - s * 0.2, -0.43 + 0.04 * sin(s * PI) + (1 - s) * 0.02, 0.1 + s * 0.6, -0.5 * (1 - s)], w)
    })
    pakai(r.kaki, F, 0.46, j.bob)
    const kepak = jendela(c, 5.8, 5.95, 6.3, 6.45)
    kepakSayap(r.sayap, kepak * 0.8, campur(LIPAT, 0.2 + sin(c * 28) * 0.5, kepak))
    ekorT.rotation.x = sin(t * 2) * 0.03
  })
}

/* ======================= BURUNG GAGAK (gagak hutan) =======================
   Hitam legam mengkilap kebiruan-ungu, paruh hitam tebal dan kuat melengkung dengan pangkal tertutup bulu kaku,
   kepala datar, mata gelap, kaki hitam bersisik, ekor membulat. Sayap lebar dengan lima bulu primer terluar yang
   ujungnya terpisah seperti jari. Gerak di tanah: berjalan tegap, melompat dua kali, membungkuk sambil berkoak
   "kaak" (paruh terbuka, sayap sedikit terangkat, ekor mengibas), mengepakkan sayap. Lalu terbang dari tanah ke
   udara: berjongkok, melompat sambil mengepak dalam dan berat (sayap setengah dilipat saat naik, dibentang saat
   mengayun turun), naik tinggi sampai di antara awan, terbang mendayung bergantian dengan melayang (sayap datar
   sedikit membentuk V, jari bulu terbuka) sambil meliuk pelan, meluncur turun, mengerem dengan badan tegak dan kaki
   dijulurkan, mendarat, lalu melipat sayap. Kamera ikut naik (ikutTerbang); panggung taman diberi awan (awanGagak). */
const GG = { periode: 26, H: 3.4, hz: 2.5 }
const lompatG = (c) => { let h = 0; for (const a of [3.6, 4.25]) { const s = (c - a) / 0.42; if (s > 0 && s < 1) h += sin(PI * s) } return h }
const jalanGagak = (c) => jendela(c, 0.2, 0.6, 2.8, 3.2) + jendela(c, 9.4, 9.8, 11.3, 11.7)
// kecepatan maju: berjalan dua kali, melompat, lalu melaju saat terbang (melambat saat meluncur turun)
const kecGagak = (c) => jalanGagak(c) + lompatG(c) * 2.2 + jendela(c, 12.3, 13.1, 24.4, 25.0) * (3.4 - 1.2 * halus((c - 20.8) / 1.2))
// tahap terbang gagak (detik dalam siklus): sesudah perilaku di tanah (0-11.8 dtk)
function terbangGagak(c) {
  const w = jendela(c, 12.1, 12.4, 25.0, 25.55) // sayap terbuka
  const jongkok = jendela(c, 11.75, 12.1, 12.25, 12.4)
  let alt = 0, angguk = 0, z = 0, yaw = 0, roll = 0
  if (c > 12.25 && c < 16.2) { const s = (c - 12.25) / 3.95; alt = GG.H * (1 - (1 - s) ** 2.3); angguk = 0.55 * (1 - s) ** 1.5 + 0.06 } // lompat lalu naik curam
  else if (c >= 16.2 && c < 21) { // di antara awan: meliuk pelan kiri-kanan sambil miring ke dalam belokan
    const s = (c - 16.2) / 4.8
    alt = GG.H + sin(s * TAU) * 0.07; z = sin(s * TAU) * 0.16; yaw = -cos(s * TAU) * 0.3 * sin(s * PI); roll = -sin(s * TAU) * 0.4 * sin(s * PI); angguk = 0.05
  } else if (c >= 21 && c < 25) { const s = (c - 21) / 3.75; alt = GG.H * (1 - halus(s)); angguk = -0.14 * (1 - halus((s - 0.6) / 0.25)) }
  const rem = jendela(c, 24.25, 24.55, 24.9, 25.25) // badan tegak, sayap mengerem ke depan, kaki dijulurkan
  angguk += rem * 0.8
  const selip = w * halus(alt / 0.06) * (1 - rem)
  const luncur = jendela(c, 17.1, 17.45, 18.3, 18.65) + jendela(c, 19.4, 19.75, 20.4, 20.75) + jendela(c, 21.4, 21.8, 23.0, 23.4) // melayang tanpa kepak
  const amp = (jendela(c, 12.25, 12.4, 16.0, 16.5) * 1.0 + jendela(c, 16.0, 16.5, 20.8, 21.4) * 0.62 + jendela(c, 20.8, 21.4, 24.1, 24.4) * 0.4) * (1 - luncur) + rem * 0.9 + jongkok * 0.35
  const p = c * GG.hz * TAU, naik = sin(p)
  const angkat = -0.16 - naik * amp - luncur * 0.06 // kepak dalam; saat melayang sayap datar sedikit membentuk V
  const buka = w * (1 - Math.max(0, cos(p)) * 0.3 * Math.min(1, amp)) // saat mengayun naik sayap setengah dilipat (mendayung)
  const sapu = 0.13 - rem * 0.5 + jendela(c, 22.6, 23.0, 24.0, 24.3) * 0.12
  return { w, jongkok, alt, angguk, z, yaw, roll, selip, rem, angkat, buka, sapu, luncur, naik: naik * amp }
}
function gagak(jarak, kec) {
  const mHitam = mengkilap('#16161C', '#4A44A0', { peta: teksBulu([6, 4]), kuatKilau: 0.35 })
  const mBuluH = mengkilap('#1A1A22', '#3A5AA8', { sisi: true, kuatKilau: 0.4 })
  const mParuh = mengkilap('#121214', '#5A5A70', { kasar: 0.3, kuatKilau: 0.3 })
  const kepala = () => {
    const kepala = new THREE.Group()
    // paruh atas tebal, punggung paruh melengkung turun ke ujung
    const atas = loft([[0, 0, 0], [0.04, 0.006, 0], [0.08, -0.001, 0], [0.118, -0.022, 0]], [[0, 0.025, 0.033], [0.35, 0.021, 0.028, 0.003, 2.3], [0.75, 0.011, 0.015, 0.001], [1, 0.002, 0.003]], mParuh, { ring: 16, seg: 12 })
    atas.position.set(0.045, -0.004, 0)
    const paruhBawah = poros([0.045, -0.013, 0], loft([[0, 0, 0], [0.05, -0.004, 0], [0.098, -0.009, 0]], [[0, 0.021, 0.013], [0.5, 0.015, 0.009], [1, 0.002, 0.002]], mParuh, { ring: 12, seg: 10 }))
    const bulu = helai(Array.from({ length: 10 }, (_, i) => [0.045 + (i % 5) * 0.006, 0.006 + (i % 2) * 0.005, (i < 5 ? 1 : -1) * 0.012, 0, PI / 2 + 0.25, 0.035]), bahan('#1A1A1E', { kasar: 0.6 }), { tebal: 0.006, seed: 4 })
    kepala.add(bulat(0.052, mHitam, [0, 0.004, 0], [1.3, 0.9, 0.92]), bulat(0.04, mHitam, [0.012, -0.028, 0], [1.2, 0.9, 0.85]), atas, paruhBawah, bulu, ...pasangMata(0.011, '#2A1A10', [0.034, 0.012, 0.04], 0.85))
    return { kepala, paruhBawah }
  }
  const r = rakit({
    tulang: [[-0.24, 0.42, 0], [-0.08, 0.38, 0], [0.07, 0.4, 0], [0.17, 0.46, 0]],
    prof: [[0, 0.04, 0.04], [0.3, 0.1, 0.105], [0.6, 0.105, 0.11], [0.85, 0.085, 0.09], [1, 0.05, 0.06]],
    mBadan: mHitam, profLeher: [[0, 0.06, 0.055], [0.6, 0.045, 0.042], [1, 0.038, 0.038]], kepala,
    sayap: { mPrimer: mBuluH, mPenutup: mHitam, n: 14, pj: 0.23, lb: 0.066, lengan: 0.34, pos: [0.08, 0.45, 0.085], miring: 0.14, tutup: [0.15, 0.07], jari: 5 },
    ekor: { mat: mBuluH, n: 10, pj: 0.19, lb: 0.05, pos: [-0.22, 0.41, 0], sebar: 0.5, panjang: (q) => 1 - q * q * 0.18 },
    kaki: { paha: [0.1, 0.045, 0.03], betis: [0.13, 0.028, 0.016], tarsus: [0.12, 0.012, 0.011], jari: 0.06, mPaha: mHitam, mBetis: mHitam, mTarsus: bahan('#1C1C1E', { kasar: 0.45 }), mJari: bahan('#1C1C1E', { kasar: 0.45 }), rJari: 0.008 },
    pinggul: [-0.02, 0.33, 0.045], batas: [[-0.5, 0, -0.28], [0.42, 0.72, 0.28]],
  })
  const jalan = jalanBurung(0.33, { L: 0.14, angkat: 0.05, oleng: 0.02 })
  const B = [0.15, 0.47]
  r.g.userData.fokus = r.semua // kamera mengikuti titik ini saat gagak terbang (ikutTerbang)
  r.semua.rotation.order = 'YZX'
  const Fselip = [-0.19, -0.07, -1.4, 1.0], Fmaju = [0.12, -0.25, 0.75, -0.2] // kaki terselip saat terbang, dijulurkan saat mendarat
  return hidup(r.g, (t) => {
    const c = t % GG.periode, h = lompatG(c), mix = jendela(c, 3.4, 3.55, 4.75, 4.9)
    const v = jalanGagak(c), fase = (jarak(t) * 0.6) / 0.14
    const j = jalan(fase, v)
    const tb = terbangGagak(c), darat = 1 - tb.w
    const bungkuk = jendela(c, 5.2, 5.5, 7.4, 7.7), koak = jendela(c, 5.55, 5.65, 5.9, 6.05) + jendela(c, 6.5, 6.6, 6.85, 7.0)
    const kepak = jendela(c, 8.1, 8.3, 9.0, 9.2)
    const bob = j.bob * darat - tb.jongkok * 0.05 + tb.naik * 0.012 // badan sedikit terangkat-turun mengikuti kepakan
    const rz = 0.05 - bungkuk * 0.12 - koak * 0.12 + h * 0.08 - tb.jongkok * 0.16 + tb.angguk
    posBadan(r, bob, rz, j.oleng * darat)
    r.semua.position.set(0, h * 0.09 + tb.alt, tb.z)
    r.semua.rotation.set(tb.roll, tb.yaw, 0)
    const H = [B[0] + 0.09 + j.kepalaX * darat + koak * 0.03 + tb.w * 0.03, B[1] + 0.09 - bungkuk * 0.02 - koak * 0.03 - tb.w * 0.045 + tb.jongkok * 0.01]
    leherAuto(r.lh, B, H)
    r.kepala.position.set(H[0], H[1], 0)
    r.kepala.rotation.z = -koak * 0.25 - bungkuk * 0.1 - tb.angguk * 0.75
    r.kepala.rotation.y = sin(t * 0.7) * 0.25 * (1 - kepak) * darat + tb.yaw * 0.4
    r.paruhBawah.rotation.z = -koak * 0.5
    // melompat: kedua kaki bersama, terlipat sedikit saat di udara; saat terbang kaki terselip, saat mendarat dijulurkan
    const F = j.F.map((f) => campurF(campurF(campurF(f, [0.02, -0.33 + 0.03 + h * 0.05, 0.3 + h * 0.4, -h * 0.5], mix), Fselip, tb.selip), Fmaju, tb.rem))
    pakai(r.kaki, F, 0.33, bob)
    const angkatDarat = campur(LIPAT - koak * 0.35, -0.15 + sin(c * 15) * 0.6, kepak)
    kepakSayap(r.sayap, Math.max(koak * 0.12, kepak * darat, tb.buka), campur(angkatDarat, tb.angkat, tb.w), campur(0.14, tb.sapu, tb.w))
    r.ekor.atur(koak * 0.6 + kepak * 0.8 * darat + tb.w * 0.55 + tb.rem * 0.45 + tb.luncur * 0.2)
    r.ekor.p.rotation.z = 0.06 - koak * 0.25 + sin(t * 1.5) * 0.02 * darat - tb.w * 0.06 - tb.rem * 0.4 + tb.naik * 0.04
  })
}
// awan lembut 3D di langit taman: gumpalan bola bertumpuk (digabung satu mesh per awan) + kabut tipis (sprite)
// di sekitarnya; awan rendah di depan/di belakang jalur terbang supaya gagak terlihat di antara awan
function awanGagak(r) {
  const dasar = panggungLain(r)
  const rnd = acak('awanGagak'), Lx = 26, k = 2 / 0.92 // skala model gagak (ukuran 2 / panjang D)
  const yTerbang = (GG.H + 0.45) * k
  const mAwan = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 1, emissive: '#E4EEF8', emissiveIntensity: 0.3 })
  const geo = new THREE.IcosahedronGeometry(1, 2)
  const tSamar = kanvas(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h) })
  const mSamar = new THREE.SpriteMaterial({ map: tSamar, transparent: true, opacity: 0.6, depthWrite: false })
  const N = 15
  const awan = Array.from({ length: N }, (_, i) => {
    const n = 5 + Math.floor(rnd() * 4), lebar = 1.2 + rnd() * 1.4
    const bola = Array.from({ length: n }, (_, q) => {
      const m = new THREE.Mesh(geo), u = q / (n - 1) - 0.5, s = (0.32 + rnd() * 0.22) * (1 - Math.abs(u) * 0.8) * (lebar / 1.8)
      m.position.set(u * lebar + (rnd() - 0.5) * 0.15, s * 0.35 + (1 - Math.abs(u) * 2) * 0.12, (rnd() - 0.5) * 0.35)
      m.scale.set(s * 1.25, s * 0.8, s); return m
    })
    const g = gabung(bola, mAwan); g.castShadow = false; g.receiveShadow = false
    const kabut = Array.from({ length: 2 }, (_, q) => { const sp = new THREE.Sprite(mSamar); sp.scale.set(lebar * 1.5, lebar * 0.75, 1); sp.position.set((q - 0.5) * lebar * 0.5, 0.05, 0.25); return sp })
    const c = grup(g, ...kabut)
    const lajur = i % 3 // 0: jauh di belakang, 1: dekat di belakang jalur, 2: di depan (lebih rendah/tinggi dari gagak)
    const z = lajur === 0 ? -5 - rnd() * 3 : lajur === 1 ? -1.4 - rnd() * 1.2 : 0.9 + rnd() * 0.9
    let y = yTerbang + (rnd() - 0.5) * 2.6
    if (lajur === 2) y = yTerbang + (i % 2 ? 1 : -1) * (0.9 + rnd() * 0.6)
    if (lajur === 0) y += 0.8
    c.position.set(-Lx / 2 + i * (Lx / N) + rnd() * 0.6, y, z)
    c.userData = { x0: c.position.x, f: lajur === 0 ? 0.45 : lajur === 1 ? 0.8 : 1.1, fase: rnd() * 6 }
    return c
  })
  // kubah langit: biru di atas, pucat di cakrawala (terlihat jelas saat kamera ikut naik)
  const tLangit = kanvas(8, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3A86D6'); g.addColorStop(0.3, '#5FA6E4'); g.addColorStop(0.44, '#9CCBF0'); g.addColorStop(0.5, '#CFE6F5'); g.addColorStop(1, '#CFE6F5'); x.fillStyle = g; x.fillRect(0, 0, w, h) })
  const langit = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), new THREE.MeshBasicMaterial({ map: tLangit, side: THREE.BackSide, fog: false, depthWrite: false }))
  langit.position.y = 4; langit.renderOrder = -1
  const bungkusA = (x) => ((((x + Lx / 2) % Lx) + Lx) % Lx) - Lx / 2
  return {
    ...dasar,
    grup: grup(langit, dasar.grup, ...awan),
    tick: (t, dt) => {
      dasar.tick(t, dt)
      const d = r.geser(t)
      for (const c of awan) { const u = c.userData; c.position.x = bungkusA(u.x0 - d * u.f - t * 0.06); c.scale.setScalar(1 + sin(t * 0.3 + u.fase) * 0.04) }
    },
  }
}

/* ======================= MERPATI (merpati batu) =======================
   Badan gemuk abu-abu kebiruan, kepala kecil abu tua, leher berkilau hijau-ungu, dua garis hitam melintang di
   sayap, ujung ekor bergaris hitam, mata jingga, paruh gelap dengan cere putih di pangkalnya, kaki merah.
   Gerak: berjalan sambil kepala mengangguk maju-mundur (khas merpati), mematuk remah, mengibaskan sayap, lalu
   "berdekut": tembolok menggembung, membungkuk, ekor mengembang, sambil berputar. Lalu terbang dari tanah ke udara:
   berjongkok, mengepak kuat (sayap bertepuk di atas punggung), lepas landas condong naik dengan kaki terselip, berputar
   satu lingkaran di udara sambil miring ke dalam belokan, meluncur turun, mengerem dengan badan tegak dan kaki
   dijulurkan, lalu mendarat dan melipat sayap. Kamera ikut naik (ikutTerbang). */
// kecepatan maju: dua kali berjalan, lalu melesat saat terbang naik, melambat saat berputar, meluncur turun
const kecMerpati = (c) => jendela(c, 0.2, 0.5, 3.4, 3.7) + jendela(c, 6.6, 6.9, 8.6, 8.9) + jendela(c, 11.7, 12.4, 14.0, 15.6) * 4 + jendela(c, 16.6, 17.2, 18.2, 18.9) * 2.2
function merpati(jarak, kec) {
  const mBadan = bahanTitik({ peta: teksBulu([7, 5]), kasar: 0.75 })
  const mLeher = mengkilap('#FFFFFF', '#7AFFC0', { titik: true, peta: teksBulu([3, 3]), kasar: 0.5 })
  const mKepala = new THREE.MeshStandardMaterial({ color: '#6A7282', roughness: 0.8, map: teksBulu([2, 2]) })
  const warnaKilau = (u, d) => { let c = aduk('#8E5CA0', '#3E8E66', halus(Math.abs(d.z) * 1.4 - 0.3)); c = aduk('#8A92A0', c, halus(u / 0.25)); return aduk(c, '#6A7282', halus((u - 0.78) / 0.15)) }
  const tembolok = bulat(0.055, mengkilap('#7A6A90', '#60FFB0'), [0.15, 0.35, 0], [0.9, 1, 1.15])
  const kepala = () => {
    const kepala = new THREE.Group()
    const paruh = loft([[0, 0, 0], [0.02, -0.002, 0], [0.036, -0.008, 0]], [[0, 0.011, 0.012], [0.6, 0.008, 0.009], [1, 0.002, 0.003]], bahan('#3A3438', { kasar: 0.4 }), { ring: 10, seg: 10 })
    paruh.position.set(0.036, -0.006, 0)
    const paruhBawah = poros([0.036, -0.01, 0], bulat(0.006, bahan('#3A3438'), [0.015, 0, 0], [3, 0.6, 1.4]))
    kepala.add(bulat(0.038, mKepala, [0, 0, 0], [1.2, 1, 0.92]), paruh, paruhBawah, bulat(0.009, bahan('#F2F0EA', { kasar: 0.9 }), [0.04, 0.002, 0], [1.3, 0.8, 1.3]), ...pasangMata(0.0095, '#E05A18', [0.022, 0.01, 0.03], 0.8))
    return { kepala, paruhBawah }
  }
  const r = rakit({
    tulang: [[-0.2, 0.3, 0], [-0.06, 0.27, 0], [0.08, 0.29, 0], [0.16, 0.34, 0]],
    prof: [[0, 0.04, 0.04], [0.3, 0.1, 0.1], [0.6, 0.11, 0.115, -0.01], [0.85, 0.09, 0.1], [1, 0.05, 0.055]],
    mBadan, warna: (u, d) => { let c = aduk('#AEB4BE', '#959CA8', halus((d.y + 0.2) / 0.7)); if (u > 0.72) c = aduk(c, '#8E7E96', halus((u - 0.72) / 0.12) * halus((0.6 - d.y) / 0.6)); return c },
    mLeher, warnaLeher: warnaKilau, profLeher: [[0, 0.065, 0.06], [0.5, 0.045, 0.042], [1, 0.03, 0.03]], kepala,
    sayap: { mPrimer: bahanBulu([[0, '#6E7480'], [1, '#3E424C']], 'merpatiP'), mSekunder: bahanBulu([[0, '#B8BEC8'], [0.44, '#B8BEC8'], [0.47, '#202228'], [0.56, '#202228'], [0.59, '#B8BEC8'], [0.69, '#B8BEC8'], [0.72, '#202228'], [0.81, '#202228'], [0.84, '#AEB4BE'], [1, '#8A909A']], 'merpatiS'), mPenutup: new THREE.MeshStandardMaterial({ color: '#B4BAC4', roughness: 0.8, map: teksBulu([2, 2]) }), n: 8, pj: 0.17, lb: 0.048, lengan: 0.25, pos: [0.07, 0.34, 0.08], miring: 0.12, tutup: [0.065, 0.04] },
    ekor: { mat: bahanBulu([[0, '#9AA2AE'], [0.7, '#9AA2AE'], [0.76, '#2A2C32'], [1, '#2A2C32']], 'merpatiE'), n: 8, pj: 0.14, lb: 0.045, pos: [-0.19, 0.3, 0], sebar: 0.4 },
    kaki: { paha: [0.07, 0.035, 0.025], betis: [0.08, 0.022, 0.014], tarsus: [0.06, 0.01, 0.009], jari: 0.045, mPaha: mKepala, mBetis: bahan('#8A909C'), mTarsus: bahan('#C8505A', { kasar: 0.5 }), mJari: bahan('#C8505A', { kasar: 0.5 }), rJari: 0.007, cakarC: '#3A3030' },
    pinggul: [-0.01, 0.21, 0.04], tambah: [tembolok], batas: [[-0.4, 0, -0.24], [0.3, 0.56, 0.24]],
  })
  const jalan = jalanBurung(0.21, { L: 0.09, angkat: 0.035, oleng: 0.025 })
  const B = [0.13, 0.36]
  r.g.userData.fokus = r.semua // kamera mengikuti titik ini saat merpati terbang (ikutTerbang)
  r.semua.rotation.order = 'YZX'
  const Fselip = [-0.075, -0.075, -1.25, 1.0], Fmaju = [0.075, -0.15, 0.75, -0.2] // kaki terselip saat terbang, dijulurkan saat mendarat
  return hidup(r.g, (t) => {
    const c = t % MP.periode, v = kec(c), fase = (jarak(t) * 0.6) / 0.09
    const j = jalan(fase, Math.min(v, 1))
    // --- terbang: jongkok, lepas landas, naik, berputar, meluncur turun, mengerem, mendarat ---
    const tb = terbangMerpati(c)
    const darat = 1 - tb.w
    let patuk = 0
    for (const a of [4.0, 4.45, 4.9]) patuk += jendela(c, a, a + 0.1, a + 0.18, a + 0.32)
    const dekut = jendela(c, 9.1, 9.4, 10.5, 10.8), denyut = dekut * Math.max(0, sin((c - 9.1) * 7))
    const tunduk = jendela(c, 3.85, 4.0, 5.1, 5.3)
    const bob = j.bob * darat - tb.jongkok * 0.035
    const rz = 0.02 - tunduk * 0.15 - dekut * 0.12 - denyut * 0.08 - tb.jongkok * 0.14 + tb.angguk
    posBadan(r, bob, rz, j.oleng * darat)
    r.semua.position.set(tb.x, tb.alt, tb.z)
    r.semua.rotation.set(tb.miring, dekut * sin((c - 9.1) * 2.2) * 0.7 + tb.arah, 0) // berputar sambil berdekut / berbelok di udara
    const H0 = [B[0] + 0.06 + j.kepalaX * 1.5 * darat + tb.w * 0.025, B[1] + 0.09 - dekut * 0.03 - denyut * 0.02 - tb.w * 0.035 + tb.jongkok * 0.01]
    const H = campur2(H0, keLokal([0.24, 0.04], rz, r.P, bob), patuk)
    leherAuto(r.lh, B, H)
    r.kepala.position.set(H[0], H[1], 0)
    r.kepala.rotation.z = -patuk * 0.9 - denyut * 0.3 - tb.angguk * 0.8
    r.kepala.rotation.y = sin(t * 0.9) * 0.2 * (1 - dekut) * darat
    r.paruhBawah.rotation.z = -patuk * 0.3
    tembolok.scale.set(0.9 + dekut * 0.35, 1 + dekut * 0.4 + denyut * 0.15, 1.15 + dekut * 0.5)
    const F = j.F.map((f) => campurF(campurF(f, Fselip, tb.selip), Fmaju, tb.rem))
    pakai(r.kaki, F, 0.21, bob)
    const kepak = jendela(c, 5.5, 5.62, 6.0, 6.15)
    const angkatDarat = campur(LIPAT - dekut * 0.12, -0.1 + sin(c * 30) * 0.7, kepak)
    kepakSayap(r.sayap, Math.max(kepak, tb.w), campur(angkatDarat, tb.angkat, tb.w), campur(0.12, tb.sapu, tb.w))
    r.ekor.atur(dekut + kepak * 0.5 + tb.w * 0.5 + tb.rem * 0.5)
    r.ekor.p.rotation.z = 0.05 + dekut * 0.3 + sin(t * 1.7) * 0.02 * darat - tb.w * 0.08 - tb.rem * 0.35
  })
}
// tahap terbang merpati (detik dalam siklus): sesudah perilaku di tanah (0-11 dtk)
const MP = { periode: 20, Htinggi: 0.95, jari2: 0.26 }
function terbangMerpati(c) {
  const w = jendela(c, 11.3, 11.6, 18.95, 19.5) // sayap terbuka
  const jongkok = jendela(c, 11.05, 11.45, 11.6, 11.75)
  let alt = 0, angguk = 0, x = 0, z = 0, arah = 0, miring = 0
  if (c > 11.6 && c < 14.2) { const s = (c - 11.6) / 2.6; alt = MP.Htinggi * (1 - (1 - s) ** 2.2); angguk = 0.5 * (1 - s) + 0.12 } // lepas landas curam, lalu mendatar
  else if (c >= 14.2 && c < 16.8) { // berputar satu lingkaran sambil miring ke dalam belokan
    const s = (c - 14.2) / 2.6, a = TAU * halus(s)
    alt = MP.Htinggi + sin(s * PI) * 0.06; x = MP.jari2 * sin(a); z = -MP.jari2 * (1 - cos(a)); arah = a; miring = -0.6 * sin(s * PI); angguk = 0.12 - sin(s * PI) * 0.05
  } else if (c >= 16.8 && c < 19.1) { const s = (c - 16.8) / 2.3; alt = MP.Htinggi * (1 - halus(s)); angguk = -0.12 * (1 - halus((s - 0.7) / 0.2)) }
  const rem = jendela(c, 18.45, 18.75, 19.0, 19.3) // badan tegak, sayap mengerem, kaki dijulurkan
  angguk += rem * 0.75
  const selip = w * halus(alt / 0.05) * (1 - rem)
  const amp = jendela(c, 11.45, 11.6, 13.6, 14.3) * 1.05 + jendela(c, 14.2, 14.5, 16.4, 16.9) * 0.45 * (0.55 + 0.45 * sin(c * 2.4)) + rem * 0.95 + jongkok * 0.25
  const angkat = -0.2 + sin(c * 5 * TAU) * amp // kepakan penuh: sayap bertepuk di atas punggung
  const sapu = 0.12 - rem * 0.5 + jendela(c, 16.9, 17.3, 18.3, 18.5) * 0.15 // saat mengerem sayap disapu ke depan
  return { w, jongkok, alt, angguk, x, z, arah, miring, selip, rem, angkat, sapu }
}
// kamera ikut naik-turun bersama burung (resep: siap + gerak); model menyimpan titiknya di userData.fokus
const _vF = new THREE.Vector3()
export const ikutTerbang = (ikut = 0.82) => ({
  siap: (ctx) => { ctx.cam0 = ctx.cam.position.clone(); ctx.lihat0 = ctx.mid.clone(); ctx.model.userData.fokus?.getWorldPosition(_vF); ctx.fy0 = _vF.y },
  gerak: (t, ctx) => {
    const f = ctx.model.userData.fokus
    if (!f || !ctx.cam0) return
    const dy = (f.getWorldPosition(_vF).y - ctx.fy0) * ikut
    ctx.cam.position.set(ctx.cam0.x, ctx.cam0.y + dy, ctx.cam0.z)
    ctx.cam.lookAt(ctx.lihat0.x, ctx.lihat0.y + dy, ctx.lihat0.z)
  },
})

// kamera gagak: ikut naik bersama burung dan makin mendatar saat tinggi, supaya latarnya langit dan awan
const ikutGagak = {
  siap: (ctx) => { ctx.cam0 = ctx.cam.position.clone(); ctx.lihat0 = ctx.mid.clone(); ctx.model.userData.fokus?.getWorldPosition(_vF); ctx.fy0 = _vF.y },
  gerak: (t, ctx) => {
    const f = ctx.model.userData.fokus
    if (!f || !ctx.cam0) return
    const dy = f.getWorldPosition(_vF).y - ctx.fy0, datar = halus(dy / 3.5) * (ctx.cam0.y - ctx.lihat0.y) * 0.8
    ctx.cam.position.set(ctx.cam0.x, ctx.cam0.y + dy * 0.95 - datar, ctx.cam0.z)
    ctx.cam.lookAt(ctx.lihat0.x, ctx.lihat0.y + dy * 0.95, ctx.lihat0.z)
  },
}

/* ======================= telaga: berjalan di darat lalu berenang (soang, bebek) =======================
   Panggung `telaga` menaruh pulau-pulau berumput selebar T.Ld di antara air sepanjang T.Lp (satuan panggung).
   w = 0 di darat, 1 saat berenang, dihitung dari jarak tempuh yang sama dengan panggung. */
const TELAGA_SOANG = { Lp: 6, Ld: 2.8, a: -0.3, v: 0.3 }, TELAGA_BEBEK = { Lp: 5.6, Ld: 2.6, a: -0.3, v: 0.3 }
function diAir(T, d) { const p = (((d - T.a) % T.Lp) + T.Lp) % T.Lp; return halus((p - T.Ld + 0.35) / 0.4) * (1 - halus((p - T.Lp + 0.7) / 0.4)) }

/* ======================= SOANG (angsa domestik / angsa cina putih) =======================
   Putih bersih, leher panjang ramping melengkung, paruh oranye dengan tonjolan (kenop) oranye besar di pangkal
   paruh, kaki oranye berselaput. Gerak: berjalan terhuyung dengan leher tegak, sesekali menjulurkan leher dan
   "honk" dengan paruh terbuka, lalu turun ke air dan berenang (kaki mengayuh), mencelupkan kepala minum,
   dan berdiri di air sambil mengepakkan sayap lebar. */
function soang(T) {
  const D = 1.24, k = 2 / D
  const mPutih = bahanTitik({ peta: teksBulu([7, 5]), kasar: 0.75 })
  const mOranye = bahan('#F08A24', { kasar: 0.4 })
  const kepala = () => {
    const kepala = new THREE.Group()
    const paruh = loft([[0, 0, 0], [0.05, -0.005, 0], [0.1, -0.014, 0]], [[0, 0.032, 0.034], [0.5, 0.025, 0.024, 0, 2.5], [1, 0.012, 0.008]], mOranye, { ring: 14, seg: 12 })
    paruh.position.set(0.06, -0.01, 0)
    const paruhBawah = poros([0.06, -0.022, 0], loft([[0, 0, 0], [0.05, -0.004, 0], [0.09, -0.006, 0]], [[0, 0.026, 0.01], [0.6, 0.02, 0.008], [1, 0.006, 0.004]], bahan('#E07A1E', { kasar: 0.4 }), { ring: 10, seg: 10 }))
    kepala.add(bulat(0.06, bahan('#F6F4EE', { kasar: 0.8 }), [0, 0, 0], [1.3, 0.95, 0.9]), paruh, paruhBawah, bulat(0.03, bahan('#E8781A', { kasar: 0.4 }), [0.065, 0.028, 0], [1.2, 0.95, 0.75]), bulat(0.008, bahan('#F8C890'), [0.158, -0.022, 0], [1.4, 0.6, 1]), ...pasangMata(0.012, '#4A2A12', [0.035, 0.015, 0.045], 0.8))
    return { kepala, paruhBawah }
  }
  const putihP = bahanBulu([[0, '#F4F2EC'], [0.8, '#E4E0D8'], [1, '#BCB8B0']], 'soangP')
  const r = rakit({
    tulang: [[-0.42, 0.5, 0], [-0.18, 0.45, 0], [0.08, 0.48, 0], [0.28, 0.6, 0]],
    prof: [[0, 0.05, 0.06], [0.25, 0.17, 0.16, 0.01], [0.55, 0.19, 0.18, -0.01], [0.82, 0.15, 0.15], [1, 0.07, 0.07]],
    mBadan: mPutih, warna: (u, d) => aduk('#F6F4EE', '#DCD8CE', halus((-d.y + 0.1) / 0.8)),
    warnaLeher: () => '#F6F4EE', profLeher: [[0, 0.08, 0.075], [0.3, 0.05, 0.048], [0.8, 0.038, 0.036], [1, 0.04, 0.04]], nLeher: 8, kepala,
    sayap: { mPrimer: putihP, mPenutup: new THREE.MeshStandardMaterial({ color: '#F2F0EA', roughness: 0.8, map: teksBulu([3, 2]) }), n: 9, pj: 0.3, lb: 0.07, lengan: 0.45, pos: [0.12, 0.58, 0.15], miring: 0.15, tutup: [0.22, 0.08] },
    ekor: { mat: putihP, n: 7, pj: 0.13, lb: 0.05, pos: [-0.4, 0.52, 0], sebar: 0.5 },
    kaki: { paha: [0.13, 0.06, 0.045], betis: [0.14, 0.035, 0.022], tarsus: [0.1, 0.02, 0.018], jari: 0.1, mPaha: mPutih, mBetis: bahan('#EEEAE2'), mTarsus: mOranye, mJari: mOranye, rJari: 0.013, lebarJari: 0.55, cakarC: '#A86020' },
    selaput: bahan('#EC8222', { kasar: 0.5, sisi: true }),
    pinggul: [-0.06, 0.35, 0.09], pusat: [-0.02, 0.47], batas: [[-0.62, 0, -0.36], [0.62, 1.2, 0.36]],
  })
  r.ekor.p.rotation.z = -0.25
  const L = 0.15, jalan = jalanBurung(0.35, { L, angkat: 0.06, oleng: 0.07, naik: 0.02 })
  const B = [0.26, 0.64], turun = 0.38 + 0.06 / k, yAir = -0.06 / k
  return hidup(r.g, (t) => {
    const d = T.v * t, w = diAir(T, d), v = 1 - w, fase = ((d / k) * 0.6) / L
    const j = jalan(fase, v)
    const honk = jendela(t % 7, 4.0, 4.3, 5.0, 5.3) * v
    const minum = jendela(t % 9, 5.0, 5.4, 6.0, 6.4) * w, kepak = jendela(t % 13, 9.0, 9.3, 10.4, 10.7) * w
    const ySemua = -w * turun + sin(t * 1.5) * 0.01 * w + kepak * 0.12
    r.semua.position.y = ySemua
    const rz = j.oleng * 0 + kepak * 0.35 - minum * 0.1
    posBadan(r, j.bob, rz, j.oleng, sin(fase * TAU) * 0.06 * v)
    // leher: tegak berbentuk S; honk menjulur ke depan; minum: kepala ke permukaan air
    let H = [0.36 + j.kepalaX * 0.5, 1.08], C1 = [0.34, 0.75], C2 = [0.28, 0.98]
    H = campur2(H, [0.5, 1.02], honk); C1 = campur2(C1, [0.36, 0.78], honk); C2 = campur2(C2, [0.4, 0.98], honk)
    const Hm = keLokal([0.55, yAir - ySemua + 0.07], rz, r.P)
    H = campur2(H, Hm, minum); C1 = campur2(C1, [0.4, 0.75], minum); C2 = campur2(C2, [0.55, 0.62], minum)
    r.lh.atur(B, C1, C2, H, sin(t * 0.6) * 0.03)
    r.kepala.position.set(H[0], H[1], sin(t * 0.6) * 0.03)
    r.kepala.rotation.z = honk * 0.35 - minum * 1.1
    r.kepala.rotation.y = sin(t * 0.5) * 0.25 * (1 - honk)
    r.paruhBawah.rotation.z = -honk * (0.3 + Math.abs(sin(t * 14)) * 0.15)
    // kaki: berjalan di darat, mengayuh saat berenang
    const F = j.F.map((f, i) => campurF(f, [sin(t * 3.5 + i * PI) * 0.07, -0.2 + cos(t * 3.5 + i * PI) * 0.03, 1.0 + sin(t * 3.5 + i * PI) * 0.5, -0.3], w))
    pakai(r.kaki, F, 0.35, j.bob)
    kepakSayap(r.sayap, kepak, campur(LIPAT, -0.2 + sin(t * 9) * 0.6, kepak))
    r.ekor.p.rotation.y = sin(t * 3) * 0.08 * w
  })
}

/* ======================= BEBEK (bebek mallard jantan) =======================
   Kepala hijau berkilau, kalung putih di leher, dada cokelat kemerahan, badan abu-abu pucat, punggung cokelat
   keabuan, ekor putih dengan bulu hitam melengkung ke atas, paruh kuning pipih lebar, sayap dengan cermin biru
   (spekulum) bergaris putih, kaki oranye berselaput. Gerak: berjalan terhuyung-huyung (badan oleng kiri-kanan),
   "kwek" sambil mengibas ekor, lalu berenang, menungging mencari makan (kepala masuk air, ekor ke atas). */
function bebek(T) {
  const D = 0.76, k = 2 / D
  const mBadan = bahanTitik({ peta: teksBulu([7, 5]), kasar: 0.75 })
  const mLeher = mengkilap('#FFFFFF', '#50FFB0', { titik: true, kasar: 0.45 })
  const mHijau = mengkilap('#1A5436', '#3AE8A0', { kasar: 0.35, peta: teksBulu([2, 2]) })
  const mKuning = bahan('#E8C838', { kasar: 0.4 }), mOranye = bahan('#F2862A', { kasar: 0.45 })
  const kepala = () => {
    const kepala = new THREE.Group()
    const paruh = loft([[0, 0, 0], [0.04, -0.006, 0], [0.085, -0.012, 0]], [[0, 0.026, 0.02, 0, 3], [0.5, 0.028, 0.012, 0, 3, 1], [0.9, 0.026, 0.01, 0, 3], [1, 0.015, 0.006]], mKuning, { ring: 14, seg: 14 })
    paruh.position.set(0.05, -0.012, 0)
    const paruhBawah = poros([0.05, -0.02, 0], loft([[0, 0, 0], [0.08, -0.004, 0]], [[0, 0.022, 0.006, 0, 3], [0.85, 0.022, 0.005, 0, 3], [1, 0.012, 0.004]], bahan('#D8A838', { kasar: 0.4 }), { ring: 10, seg: 12 }))
    kepala.add(bulat(0.05, mHijau, [0, 0, 0], [1.25, 0.95, 0.85]), paruh, paruhBawah, bulat(0.007, bahan('#1A1A1A'), [0.134, -0.022, 0], [1, 0.5, 1.6]), ...pasangMata(0.009, '#3A2210', [0.03, 0.012, 0.038], 0.8))
    return { kepala, paruhBawah }
  }
  const ekorHitam = poros([-0.25, 0.36, 0], ...[0.008, -0.008].map((z) => pita([[0, 0, z], [-0.03, 0.035, z], [-0.012, 0.065, z * 2], [0.018, 0.058, z * 2.5]], 0.014, mengkilap('#141418', '#3AE8A0', { sisi: true }))))
  const r = rakit({
    tulang: [[-0.28, 0.34, 0], [-0.1, 0.31, 0], [0.08, 0.33, 0], [0.2, 0.39, 0]],
    prof: [[0, 0.035, 0.04], [0.22, 0.11, 0.1, 0.01], [0.55, 0.125, 0.115, -0.01], [0.82, 0.105, 0.1], [1, 0.05, 0.05]],
    mBadan, warna: (u, d) => {
      let c = aduk('#D8D6CE', '#B4B2AA', halus((d.y + 0.1) / 0.6))
      c = aduk(c, '#8A7A66', halus((d.y - 0.5) / 0.4))
      if (u < 0.18) c = aduk('#18181C', c, halus((u - 0.1) / 0.08))
      if (u > 0.66) c = aduk(c, '#6E3A24', halus((u - 0.66) / 0.1) * halus((0.75 - d.y) / 0.5))
      return c
    },
    mLeher, warnaLeher: (u) => (u < 0.18 ? aduk('#6E3A24', '#F4F2EE', halus((u - 0.12) / 0.06)) : aduk('#F4F2EE', '#1E5A3A', halus((u - 0.26) / 0.06))),
    profLeher: [[0, 0.06, 0.055], [0.5, 0.04, 0.038], [1, 0.035, 0.034]], kepala,
    sayap: { mPrimer: bahanBulu([[0, '#9A9080'], [1, '#6E6658']], 'bebekP'), mSekunder: bahanBulu([[0, '#8A8070'], [0.35, '#8A8070'], [0.4, '#F0F0F0'], [0.45, '#3040B0'], [0.85, '#4A58D0'], [0.9, '#101018'], [0.94, '#F0F0F0'], [1, '#F0F0F0']], 'bebekS'), mPenutup: new THREE.MeshStandardMaterial({ color: '#9C9284', roughness: 0.8, map: teksBulu([2, 2]) }), n: 8, pj: 0.15, lb: 0.05, lengan: 0.25, pos: [0.06, 0.39, 0.1], miring: 0.1, tutup: [0.11, 0.05] },
    ekor: { mat: bahanBulu([[0, '#E8E8E4'], [1, '#C8C8C4']], 'bebekE'), n: 7, pj: 0.08, lb: 0.035, pos: [-0.26, 0.35, 0], sebar: 0.5 },
    kaki: { paha: [0.08, 0.04, 0.03], betis: [0.09, 0.025, 0.016], tarsus: [0.06, 0.012, 0.011], jari: 0.06, mPaha: mBadan, mBetis: bahan('#B4B2AA'), mTarsus: mOranye, mJari: mOranye, rJari: 0.008, lebarJari: 0.55, cakarC: '#A86020' },
    selaput: bahan('#EE8A2C', { kasar: 0.5, sisi: true }),
    pinggul: [-0.05, 0.23, 0.055], pusat: [-0.02, 0.32], tambah: [ekorHitam], batas: [[-0.4, 0, -0.25], [0.36, 0.66, 0.25]],
  })
  r.ekor.p.rotation.z = -0.2
  const L = 0.08, jalan = jalanBurung(0.23, { L, angkat: 0.035, oleng: 0.1, naik: 0.01 })
  const B = [0.17, 0.42], turun = 0.28 + 0.06 / k, yAir = -0.06 / k
  return hidup(r.g, (t) => {
    const d = T.v * t, w = diAir(T, d), v = 1 - w, fase = ((d / k) * 0.6) / L
    const j = jalan(fase, v)
    const kwek = (jendela(t % 6, 3.0, 3.08, 3.2, 3.3) + jendela(t % 6, 3.45, 3.53, 3.65, 3.75)) * v
    const nungging = jendela(t % 11, 6.0, 6.5, 8.0, 8.5) * w, kibas = jendela(t % 11, 8.6, 8.7, 9.3, 9.4)
    const ySemua = -w * turun + sin(t * 1.6) * 0.006 * w + nungging * 0.04
    r.semua.position.y = ySemua
    const rz = -nungging * 1.25
    posBadan(r, j.bob, rz, j.oleng, sin(fase * TAU) * 0.1 * v)
    let H = [B[0] + 0.06 + j.kepalaX * 0.6 + kwek * 0.02, B[1] + 0.13 - kwek * 0.02]
    H = campur2(H, keLokal([0.36, yAir - ySemua - 0.06], rz, r.P), nungging)
    leherAuto(r.lh, B, H)
    r.kepala.position.set(H[0], H[1], 0)
    r.kepala.rotation.z = -kwek * 0.2 - nungging * 0.6
    r.kepala.rotation.y = sin(t * 0.7) * 0.25 * (1 - nungging)
    r.paruhBawah.rotation.z = -kwek * 0.45
    const F = j.F.map((f, i) => campurF(f, [sin(t * 4 + i * PI) * 0.04, -0.13 + cos(t * 4 + i * PI) * 0.02, 1.0 + sin(t * 4 + i * PI) * 0.5, -0.3], w))
    pakai(r.kaki, F, 0.23, j.bob)
    kepakSayap(r.sayap, 0, LIPAT)
    const goyang = sin(t * 16) * 0.35 * Math.max(kwek, kibas)
    r.ekor.p.rotation.y = goyang; ekorHitam.rotation.y = goyang
  })
}

/* ======================= FLAMINGO (flamingo karibia) =======================
   Bulu merah muda (lebih tua di sayap), bulu terbang hitam yang terlihat saat sayap dibentang, leher sangat
   panjang berbentuk S, paruh bengkok ke bawah di tengah (pangkal pucat, ujung hitam), mata kuning, kaki panjang
   merah muda dengan "lutut" (pergelangan) menekuk ke belakang, kaki berselaput. Gerak: berdiri dengan satu kaki
   (kaki lain dilipat di bawah perut), lalu menurunkan kaki dan berjalan pelan di air dangkal, mencari makan
   dengan kepala terbalik di dalam air sambil menyapu ke kiri-kanan, lalu meregangkan sayap. */
const kecFlamingo = (c) => jendela(c, 5.7, 6.1, 8.6, 9.0)
function flamingo(jarak, kec) {
  const mPink = bahanTitik({ peta: teksBulu([6, 5]), kasar: 0.75 })
  const mKaki = bahan('#E87890', { kasar: 0.5 })
  const kepala = () => {
    const kepala = new THREE.Group()
    const paruh = loft([[0, 0, 0], [0.045, 0.002, 0], [0.08, -0.012, 0], [0.1, -0.045, 0], [0.105, -0.08, 0]], [[0, 0.024, 0.022], [0.35, 0.022, 0.02, 0, 2.4], [0.6, 0.017, 0.016], [0.85, 0.011, 0.01], [1, 0.004, 0.004]], bahanTitik({ kasar: 0.35 }), { ring: 22, seg: 12, ref: [0, 0, 1], ref2: [1, 0, 0], warna: (u) => aduk('#F2D8D0', '#16141A', halus((u - 0.5) / 0.1)) })
    paruh.position.set(0.035, -0.005, 0)
    kepala.add(bulat(0.04, bahan('#F7B0BC', { kasar: 0.75 }), [0, 0, 0], [1.2, 1, 0.9]), paruh, bulat(0.02, bahan('#F4DCD8', { kasar: 0.8 }), [0.03, -0.005, 0], [1, 0.9, 1.4]), ...pasangMata(0.009, '#F0D040', [0.018, 0.01, 0.032], 0.7))
    return { kepala, paruhBawah: new THREE.Group() }
  }
  const r = rakit({
    tulang: [[-0.28, 1.02, 0], [-0.1, 0.98, 0], [0.08, 1.0, 0], [0.2, 1.06, 0]],
    prof: [[0, 0.03, 0.035], [0.25, 0.11, 0.12, 0.01], [0.55, 0.125, 0.13], [0.82, 0.1, 0.11], [1, 0.05, 0.06]],
    mBadan: mPink, warna: (u, d) => aduk('#F8B0BC', '#EE6E86', halus((d.y + 0.2) / 0.7)),
    warnaLeher: (u) => aduk('#F49AAA', '#F8BCC6', u), profLeher: [[0, 0.06, 0.055], [0.15, 0.04, 0.036], [0.5, 0.03, 0.028], [0.9, 0.028, 0.026], [1, 0.034, 0.034]], nLeher: 9, kepala,
    sayap: { mPrimer: bahanBulu([[0, '#2A1E24'], [1, '#100C10']], 'flamingoP'), mPenutup: new THREE.MeshStandardMaterial({ color: '#F05A78', roughness: 0.75, map: teksBulu([3, 2]) }), n: 9, pj: 0.24, lb: 0.055, lengan: 0.42, pos: [0.08, 1.07, 0.11], miring: 0.18, tutup: [0.22, 0.075] },
    ekor: { mat: bahanBulu([[0, '#F48A9C'], [1, '#E86A80']], 'flamingoE'), n: 6, pj: 0.1, lb: 0.04, pos: [-0.26, 1.02, 0], sebar: 0.4 },
    kaki: { paha: [0.12, 0.05, 0.035], betis: [0.4, 0.022, 0.016], tarsus: [0.45, 0.016, 0.014], jari: 0.07, mPaha: mPink, mBetis: mKaki, mTarsus: mKaki, mJari: mKaki, rJari: 0.01, lebarJari: 0.5, cakarC: '#6A3040' },
    selaput: bahan('#E07088', { kasar: 0.5, sisi: true }),
    pinggul: [-0.02, 0.96, 0.05], pusat: [0, 1.0], batas: [[-0.45, 0, -0.35], [0.55, 1.8, 0.35]],
  })
  r.kaki.forEach((x) => x.sendi[2].add(bulat(0.022, mKaki, [0, 0, 0], [1, 1, 0.9]))) // "lutut" (pergelangan) menonjol
  const jalan = jalanBurung(0.96, { L: 0.3, angkat: 0.12, oleng: 0.02, naik: 0.02 })
  const B = [0.17, 1.08], LIPAT_KAKI = [-0.15, -0.15, -2.49, 1.2]
  return hidup(r.g, (t) => {
    const c = t % 16, v = kec(c), fase = (jarak(t) * 0.6) / 0.3
    const j = jalan(fase, v)
    const satu = 1 - jendela(c, 4.9, 5.6, 14.7, 15.5)
    const makan = jendela(c, 9.4, 10.0, 12.4, 13.0), regang = jendela(c, 13.2, 13.5, 14.2, 14.5)
    const rz = -makan * 0.2
    posBadan(r, j.bob, rz, j.oleng + satu * 0.03)
    // leher S saat diam; mencari makan: kepala terbalik di permukaan air, menyapu ke kiri-kanan
    const sapu = sin(t * 3) * 0.06 * makan
    let H = [0.25 + sin(t * 0.4) * 0.02, 1.62], C1 = [0.42, 1.2], C2 = [-0.02, 1.45]
    H = campur2(H, keLokal([0.48, 0.14], rz, r.P, j.bob), makan); C1 = campur2(C1, [0.4, 1.05], makan); C2 = campur2(C2, [0.52, 0.55], makan)
    r.lh.atur(B, C1, C2, H, sapu)
    r.kepala.position.set(H[0], H[1], sapu)
    r.kepala.rotation.z = -makan * 2.7
    r.kepala.rotation.y = sin(t * 0.5) * 0.4 * (1 - makan)
    const F = j.F
    F[1] = campurF(F[1], LIPAT_KAKI, satu)
    F[0] = campurF(F[0], [0, F[0][1], 0.3, 0], satu * (1 - v))
    r.kaki[0].akar.position.z = 0.05 - satu * 0.035
    pakai(r.kaki, F, 0.96, j.bob)
    kepakSayap(r.sayap, regang, campur(LIPAT, -0.1 + sin(c * 9) * 0.25, regang))
  })
}

/* ======================= BURUNG BEO (makaw merah) =======================
   Merah menyala, sayap dengan pita kuning lalu hijau dan biru, ekor sangat panjang merah berujung biru, muka putih
   tanpa bulu di sekitar mata kuning pucat, paruh besar bengkok (atas putih gading, bawah hitam), kaki abu-abu
   dua jari ke depan dua ke belakang mencengkeram dahan. Gerak: bertengger, memiringkan kepala ke kiri-kanan
   dengan penasaran, mengangguk, berteriak dengan paruh terbuka, mengepakkan sayap lebar memamerkan warnanya. */
function beo() {
  const mMerah = bahanTitik({ peta: teksBulu([6, 5]), kasar: 0.6 })
  const mKepala = new THREE.MeshStandardMaterial({ color: '#DA2028', roughness: 0.6, map: teksBulu([2, 2]) })
  const mPutih = bahan('#F4EEE8', { kasar: 0.85 })
  const kepala = () => {
    const kepala = new THREE.Group()
    const atas = loft([[0, 0, 0], [0.04, 0.012, 0], [0.075, 0.0, 0], [0.09, -0.035, 0], [0.075, -0.065, 0]], [[0, 0.04, 0.03], [0.3, 0.036, 0.027, 0, 2.3], [0.6, 0.026, 0.02], [0.85, 0.014, 0.012], [1, 0.003, 0.003]], bahanTitik({ kasar: 0.3 }), { ring: 22, seg: 14, ref: [0, 0, 1], ref2: [1, 0, 0], warna: (u) => (u < 0.12 ? '#3A3430' : aduk('#EDE4D2', '#2A2622', halus((u - 0.82) / 0.12))) })
    atas.position.set(0.05, 0.005, 0)
    const paruhBawah = poros([0.05, -0.025, 0], bulat(0.025, bahan('#1A1A1A', { kasar: 0.35 }), [0.02, -0.005, 0], [1.1, 0.7, 0.9]))
    const muka = [1, -1].map((s) => bulat(0.04, mPutih, [0.035, -0.005, s * 0.036], [1.1, 0.95, 0.5]))
    kepala.add(bulat(0.065, mKepala, [0, 0, 0], [1.05, 1, 0.95]), ...muka, atas, paruhBawah, ...pasangMata(0.011, '#F2E6B0', [0.04, 0.008, 0.05], 0.75))
    return { kepala, paruhBawah }
  }
  // kaki zigodaktil mencengkeram dahan (dahan memanjang ke arah z model)
  const mJari = bahan('#5A5A5E', { kasar: 0.6 })
  const kaki = [1, -1].map((s) => {
    const p = poros([0.02, 0.0, s * 0.045], tungkai(0.05, 0.016, 0.014, mJari, 8).translateY(0.05))
    for (const [a, z] of [[0, -0.01], [0, 0.012], [PI, -0.008], [PI, 0.01]]) {
      const j = new THREE.Group(); j.position.set(0, 0.005, z); j.rotation.y = a
      const r1 = tungkai(0.035, 0.008, 0.007, mJari, 6); r1.rotation.z = PI / 2 - 0.3; j.add(r1)
      const r2 = poros([0.033, -0.01, 0]); const t2 = tungkai(0.03, 0.007, 0.005, mJari, 6); r2.add(t2); const ck = cakar(0.02, 0.005, '#1A1818'); ck.position.y = -0.03; ck.rotation.z = PI - 0.6; r2.add(ck); r2.rotation.z = 0.9; j.add(r2)
      p.add(j)
    }
    return p
  })
  const r = rakit({
    tulang: [[-0.06, 0.04, 0], [-0.03, 0.14, 0], [0.02, 0.25, 0], [0.05, 0.33, 0]],
    prof: [[0, 0.05, 0.05], [0.3, 0.1, 0.1], [0.6, 0.11, 0.11], [0.85, 0.09, 0.095], [1, 0.06, 0.065]],
    mBadan: mMerah, warna: (u, d) => aduk('#E2242C', '#B8161E', halus((-d.x + 0.2) / 0.8)),
    mLeher: mMerah, warnaLeher: () => '#D81E26', profLeher: [[0, 0.08, 0.075], [1, 0.06, 0.058]], kepala,
    sayap: { mPrimer: bahanBulu([[0, '#2E9E4E'], [0.35, '#2E9E4E'], [0.5, '#2A60C8'], [1, '#1E3E9E']], 'beoP'), mSekunder: bahanBulu([[0, '#3AA84A'], [0.4, '#2A8AB0'], [1, '#2048B0']], 'beoS'), mPenutup: new THREE.MeshStandardMaterial({ color: '#F2C41A', roughness: 0.6, map: teksBulu([2, 2]) }), n: 9, pj: 0.26, lb: 0.06, lengan: 0.42, pos: [0.0, 0.3, 0.095], miring: 1.15, tutup: [0.12, 0.06] },
    ekor: { mat: bahanBulu([[0, '#C81A22'], [0.65, '#D41E26'], [0.8, '#2A5AC8'], [1, '#1E3E9E']], 'beoE'), n: 6, pj: 0.5, lb: 0.045, pos: [-0.06, 0.06, 0], sebar: 0.18, panjang: (a) => 1 - a * 0.45 },
    pinggul: [0.02, 0.05, 0], pusat: [0.02, 0.05], tambah: [], batas: [[-0.25, -0.5, -0.2], [0.2, 0.55, 0.2]],
  })
  r.g.add(...kaki)
  r.ekor.p.rotation.z = 1.2
  const B = [0.04, 0.33]
  return hidup(r.g, (t) => {
    const c = t % 12
    const miring = jendela(c, 1.0, 1.4, 2.6, 3.0) - jendela(c, 3.4, 3.8, 4.6, 5.0) * 0.8
    const angguk = jendela(c, 5.2, 5.4, 6.0, 6.2) * sin(c * 14)
    const teriak = jendela(c, 6.4, 6.5, 6.75, 6.9) + jendela(c, 7.1, 7.2, 7.45, 7.6)
    const kp = jendela(c, 8.5, 8.8, 10.2, 10.5)
    const rz = -kp * 0.25 - teriak * 0.08
    posBadan(r, sin(t * 2) * 0.002, rz, 0)
    r.badan.scale.setScalar(1 + sin(t * 2.2) * 0.008)
    const H = [B[0] + 0.03 + teriak * 0.02, B[1] + 0.08 + angguk * 0.02]
    leherAuto(r.lh, B, H)
    r.kepala.position.set(H[0], H[1], 0)
    r.kepala.rotation.x = miring * 0.55
    r.kepala.rotation.y = sin(t * 0.6) * 0.35
    r.kepala.rotation.z = -teriak * 0.2 + angguk * 0.15
    r.paruhBawah.rotation.z = -teriak * 0.45
    kepakSayap(r.sayap, kp, campur(LIPAT, -0.35 + sin(c * 10) * 0.5, kp), campur(1.15, 0.95, kp))
    r.ekor.p.rotation.x = sin(t * 1.1) * 0.06
    r.ekor.p.rotation.z = 1.2 - kp * 0.25
  })
}

/* ======================= BRONTOSAURUS =======================
   Dinosaurus raksasa pemakan tumbuhan berkaki empat: leher sangat panjang terangkat, kepala kecil, badan besar
   seperti tong dengan punggung tertinggi di pinggul, ekor sangat panjang meruncing seperti cambuk, kaki tegak
   bagai tiang dengan telapak bundar seperti gajah. Gerak: berjalan lambat dan berat (urutan kaki samping:
   belakang kiri, depan kiri, belakang kanan, depan kanan), badan sedikit bergoyang, leher berayun pelan ke
   samping dan naik-turun, ekor mengayun. */
const BR = { P: 2.6, L: 0.8, tapak: 0.72, D: 6.2 }
BR.v = BR.L / (BR.tapak * BR.P)
function bronto() {
  const mKulit = bahanTitik({ peta: teksSisik([14, 3]), timbul: teksSisik([14, 3]), kuatTimbul: 1.1, kasar: 0.8 })
  const warna = (u, d) => {
    let c = aduk('#D2C8A0', '#8A8C66', halus((d.y + 0.35) / 0.6))
    c = aduk(c, '#5E6648', halus((d.y - 0.25) / 0.5))
    if (d.y > 0.1 && u > 0.12 && u < 0.62 && fr(u * 34) < 0.35) c = aduk(c, '#4A5236', 0.45)
    return c
  }
  const dasar = [[-3.2, 0.9, 0], [-2.6, 1.02, 0], [-1.9, 1.28, 0], [-1.2, 1.6, 0], [-0.6, 1.85, 0], [0, 1.8, 0], [0.6, 1.7, 0], [1.1, 1.88, 0], [1.6, 2.35, 0], [2.0, 2.9, 0], [2.28, 3.35, 0], [2.48, 3.52, 0]]
  const bentuk = profil([[0, 0.02, 0.02], [0.15, 0.08, 0.09], [0.3, 0.18, 0.2], [0.42, 0.38, 0.45, 0.05], [0.52, 0.52, 0.62, 0, 2, 1.1], [0.6, 0.47, 0.56, -0.02], [0.67, 0.3, 0.34], [0.76, 0.19, 0.21], [0.9, 0.12, 0.13], [1, 0.1, 0.11]])
  const badanM = loft(dasar, bentuk, mKulit, { ring: 72, seg: 22, warna })
  badanM.frustumCulled = false
  const mKaki = new THREE.MeshStandardMaterial({ color: '#7E8060', roughness: 0.85, map: teksSisik([3, 3]), bumpMap: teksSisik([3, 3]), bumpScale: 1 })
  const mTelapak = bahan('#6A6A4E', { kasar: 0.9 })
  // kepala kecil memanjang
  const kepala = new THREE.Group()
  const tengkorak = loft([[-0.05, 0, 0], [0.12, 0.012, 0], [0.25, -0.02, 0], [0.34, -0.05, 0]], [[0, 0.1, 0.1], [0.3, 0.105, 0.11, 0.01], [0.7, 0.08, 0.08], [1, 0.05, 0.05]], mKulit, { ring: 20, seg: 16, warna: (u, d) => aduk(aduk('#C8C098', '#8A8C66', (d.y + 0.3) / 0.5), '#5E6648', (d.y - 0.3) / 0.5) })
  const mulut = bulat(1, bahan('#3A2A22', { kasar: 0.7 }), [0.2, -0.06, 0], [0.13, 0.008, 0.07])
  kepala.add(tengkorak, mulut, bulat(0.04, mKulit, [0.16, 0.08, 0], [1.3, 0.6, 1]), ...pasangMata(0.022, '#3A2A10', [0.08, 0.035, 0.085], 0.6))
  // kaki tiang: dua ruas + telapak bundar (selalu mendatar)
  const kaki = [[-0.6, 1.62, 0.42, 0.8, 0.75, 1, 0], [0.55, 1.52, 0.36, 0.75, 0.65, -1, 0.25], [-0.6, 1.62, -0.42, 0.8, 0.75, 1, 0.5], [0.55, 1.52, -0.36, 0.75, 0.65, -1, 0.75]].map(([x, y, z, a, b, tekuk, off]) => {
    const rt = rantai([{ len: a, r0: tekuk > 0 ? 0.26 : 0.2, r1: 0.17, mat: mKaki }, { len: b, r0: 0.16, r1: 0.14, mat: mKaki }])
    rt.akar.position.set(x, y, z)
    const tp = poros([0, -b, 0], mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 18), mTelapak, [0, -0.05, 0]))
    rt.sendi[1].add(tp)
    return { ...rt, tp, a, b, y, tekuk, off }
  })
  const badan = grup(badanM, kepala)
  const g = grup(badan, ...kaki.map((k) => k.akar), pembatas([-BR.D / 2 - 0.15, 0, -0.9], [BR.D / 2 - 0.15, 3.9, 0.9]))
  const pts = dasar.map((p) => [...p])
  const _a = new THREE.Vector2()
  return hidup(g, (t) => {
    const fase = t / BR.P
    const bob = sin(fase * TAU * 2) * 0.025
    badan.position.y = bob; badan.rotation.x = sin(fase * TAU) * 0.015
    for (const k of kaki) {
      const f = langkah(fase + k.off, BR.L, 0.16, BR.tapak)
      k.akar.position.y = k.y + bob
      const [t1, t2] = ik2([0, 0], [f.x, -(k.y + bob) + 0.11 + f.y], k.a, k.b, k.tekuk)
      k.sendi[0].rotation.z = t1; k.sendi[1].rotation.z = t2; k.tp.rotation.z = -(t1 + t2)
    }
    // leher berayun ke samping dan naik-turun pelan; ekor mengayun seperti cambuk
    for (let i = 0; i < pts.length; i++) {
      const x = dasar[i][0]
      const e = Math.max(0, (x - 0.9) / 1.6), et = Math.max(0, (-0.6 - x) / 2.6)
      pts[i][2] = sin(t * 0.5) * 0.35 * e * e + sin(fase * TAU - x * 0.7) * 0.32 * et ** 1.5
      pts[i][1] = dasar[i][1] + (sin(t * 0.32) * 0.18 + sin(fase * TAU * 2 + 1) * 0.03) * e + sin(fase * TAU * 2) * 0.03 * et
    }
    badanM.userData.bentuk(pts)
    const n = pts.length, ujung = pts[n - 1], sbl = pts[n - 2]
    kepala.position.set(ujung[0] - 0.03, ujung[1] - 0.02, ujung[2])
    _a.set(ujung[0] - sbl[0], ujung[1] - sbl[1])
    kepala.rotation.set(0, -Math.atan2(ujung[2] - sbl[2], ujung[0] - sbl[0]) * 0.5, Math.atan2(_a.y, _a.x) - 0.75 + sin(t * 0.7) * 0.06, 'YXZ')
  })
}

export const RESEP_LAIN5 = {
  ayam: resepLaju(ayam, 'peternakan', { kec: kecAyam, vmaks: 0.26, periode: 10, D: 0.94, kamera: 'serong', jarak: 1.0 }),
  'burung gagak': resepLaju(gagak, 'taman', { kec: kecGagak, vmaks: 0.2, periode: GG.periode, D: 0.92, rumputTaman: true, kamera: 'serong', jarak: 1.0, tempatLain: awanGagak, ...ikutGagak }),
  merpati: resepLaju(merpati, 'taman', { kec: kecMerpati, vmaks: 0.16, periode: MP.periode, D: 0.7, kamera: 'serong', jarak: 1.0, ...ikutTerbang() }),
  soang: R(() => soang(TELAGA_SOANG), 'telaga', { geser: (t) => TELAGA_SOANG.v * t, telaga: TELAGA_SOANG, kamera: 'serong', jarak: 1.05 }),
  bebek: R(() => bebek(TELAGA_BEBEK), 'telaga', { geser: (t) => TELAGA_BEBEK.v * t, telaga: TELAGA_BEBEK, kamera: 'serong', jarak: 1.05 }),
  flamingo: resepLaju(flamingo, 'laguna', { kec: kecFlamingo, vmaks: 0.16, periode: 16, D: 1.8, tinggiAir: 0.1, kamera: 'serong', jarak: 1.0 }),
  'burung beo': R(beo, 'tropis', { putar: -1.0, tebalDahan: 0.07, tinggiDahan: 0.83, kamera: 'serong', jarak: 0.95 }),
  brontosaurus: R(bronto, 'purba', { geser: (t) => BR.v * t * (2 / BR.D), kamera: 'serong', jarak: 0.95 }),
}

// pembantu burung dipakai ulang oleh hewanBurung.js (burung kicau, anak ayam, merak, angsa)
export { rakit, posBadan, keLokal, kepakSayap, leherAuto, leherB, campur2, campurF, jalanBurung, pakai, LIPAT, bahanBulu, mengkilap, R, resepLaju, selaput, sayapB, ekorB, terbangMerpati, terbangGagak }
