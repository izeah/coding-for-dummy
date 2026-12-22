import { THREE, bahan, grup, poros, kanvas, TAU } from './alat.js'
import { loft, aduk, bahanTitik, teksBulu, pasangMata, pembatas, halus, jendela, campur, hidup, bulat, tempuh, helai, mesh } from './loftLain.js'
import { rakit, posBadan, kepakSayap, leherAuto, campur2, campurF, jalanBurung, pakai, LIPAT, bahanBulu, mengkilap, R, resepLaju } from './hewanLain5.js'

/* Revisi 22 Des: burung yang tadinya masih gumpalan, dibuat mengikuti bentuk dan gerak aslinya (riset foto/rujukan):
   burung kicau (blue jay), anak ayam, merak jantan, angsa putih (mute swan). Disusun dengan pembantu burung dari
   hewanLain5.js (badan loft, leher lentur, sayap helai bulu, ekor kipas, kaki ber-IK).
   Digabung paling akhir di hewan.js, jadi resep di sini menimpa resep lama. */

const sin = Math.sin, cos = Math.cos, PI = Math.PI
// skala model di layar (Model3D.rapikan: sisi terpanjang kotak pembatas = 2 satuan panggung)
const putarZ = (m, a) => { m.rotation.z = a; return m }
const skala = (batas, ukuran = 2) => ukuran / Math.max(...[0, 1, 2].map((i) => batas[1][i] - batas[0][i]))

/* ======================= BURUNG (blue jay, burung kicau biru) =======================
   Jambul biru tegak, punggung biru keunguan, perut putih keabuan, kalung hitam melingkari leher sampai tengkuk,
   garis hitam dari paruh melewati mata, sayap biru terang berpalang hitam dengan ujung putih, ekor panjang biru
   berpalang hitam berujung putih, paruh dan kaki hitam. Gerak: bertengger di dahan sambil menoleh, jambul naik-turun,
   melompat dengan dua kaki menyusuri dahan, mengibas ekor, berteriak "jay-jay" dengan jambul tegak, lalu terbang
   pendek (mengepak, meluncur) dan hinggap lagi di dahan. */
const lompatJ = (c) => { let h = 0; for (const a of [2.3, 2.75, 3.2, 10.6, 11.05]) { const s = (c - a) / 0.36; if (s > 0 && s < 1) h += sin(PI * s) } return h }
const kecJay = (c) => lompatJ(c) + jendela(c, 8.1, 8.35, 9.45, 9.85) * 2.6
const BJ = [[-0.36, -0.04, -0.28], [0.22, 0.6, 0.28]]
function burungKicau() {
  const mBadan = bahanTitik({ peta: teksBulu([6, 4]), kasar: 0.7 })
  const mKepala = new THREE.MeshStandardMaterial({ color: '#5A84D2', roughness: 0.7, map: teksBulu([2, 2]) })
  const mPutih = new THREE.MeshStandardMaterial({ color: '#EEF0F2', roughness: 0.85, map: teksBulu([2, 2]) })
  const mHitam = bahan('#15171C', { kasar: 0.6 }), mParuh = bahan('#18181A', { kasar: 0.35 })
  const kepala = () => {
    const kepala = new THREE.Group()
    const atas = loft([[0, 0, 0], [0.025, -0.002, 0], [0.05, -0.008, 0]], [[0, 0.012, 0.013], [0.5, 0.008, 0.009], [1, 0.0015, 0.002]], mParuh, { ring: 12, seg: 10 })
    atas.position.set(0.034, -0.004, 0)
    const paruhBawah = poros([0.034, -0.01, 0], loft([[0, 0, 0], [0.022, -0.002, 0], [0.042, -0.004, 0]], [[0, 0.01, 0.006], [0.5, 0.007, 0.004], [1, 0.0015, 0.0015]], mParuh, { ring: 10, seg: 8 }))
    // jambul: helai bulu biru menjulang ke atas-belakang; diputar untuk menegakkan/merebahkan
    const jambul = poros([-0.008, 0.026, 0])
    jambul.add(helai(Array.from({ length: 11 }, (_, i) => [-(i % 4) * 0.008, 0, ((i % 3) - 1) * 0.009, 0, PI + 0.35 + (i % 4) * 0.12, 0.05 - (i % 4) * 0.006]), bahan('#4E7ACC', { kasar: 0.7 }), { tebal: 0.009, seed: 3 }))
    const garis = [1, -1].flatMap((s) => [ // garis hitam paruh-mata-tengkuk
      bulat(0.01, mHitam, [0.03, 0.001, s * 0.024], [1.8, 0.45, 0.55]),
      putarZ(bulat(0.01, mHitam, [-0.012, -0.014, s * 0.03], [2.4, 0.5, 0.5]), 0.7),
    ])
    kepala.add(bulat(0.036, mKepala, [0, 0, 0], [1.15, 1, 0.95]), bulat(0.026, mPutih, [0.012, -0.02, 0], [1.1, 0.9, 1.15]), atas, paruhBawah, jambul, ...garis, ...pasangMata(0.0075, '#1A1410', [0.022, 0.007, 0.029], 0.8))
    return { kepala, paruhBawah, jambul }
  }
  const palang = (biru, ujung) => { const k = [[0, biru]]; for (const p of [0.22, 0.42, 0.62]) k.push([p - 0.02, biru], [p, '#101418'], [p + 0.03, biru]); return [...k, ...ujung] }
  const r = rakit({
    tulang: [[-0.15, 0.15, 0], [-0.06, 0.17, 0], [0.05, 0.21, 0], [0.11, 0.27, 0]],
    prof: [[0, 0.035, 0.035], [0.3, 0.072, 0.078], [0.6, 0.078, 0.084], [0.85, 0.064, 0.07], [1, 0.04, 0.045]],
    mBadan, warna: (u, d) => {
      let c = aduk('#6E8ED4', '#E9EAEC', halus((0.15 - d.y) / 0.55))
      if (d.y < 0.2) c = aduk(c, '#C9CDD6', halus((Math.abs(d.z) - 0.6) / 0.3) * 0.6) // sisi badan keabuan
      if (u > 0.84) c = aduk(c, '#15171C', halus((u - 0.86) / 0.05) * halus((0.45 - d.y) / 0.3)) // kalung hitam di dada atas
      return c
    },
    mLeher: bahanTitik({ peta: teksBulu([2, 2]), kasar: 0.75 }), warnaLeher: (u, d) => {
      const depan = d.x - d.y * 0.4
      if (u < 0.4) return depan > -0.35 ? '#15171C' : '#5E86D0' // kalung melingkar sampai tengkuk
      return depan > 0.15 ? '#EEF0F2' : '#5E86D0'
    },
    profLeher: [[0, 0.045, 0.045], [1, 0.032, 0.033]], kepala,
    sayap: {
      mPrimer: bahanBulu(palang('#3C6ACC', [[0.8, '#2E56B0'], [1, '#1A2650']]), 'jayP'),
      mSekunder: bahanBulu(palang('#4A7ADA', [[0.76, '#4A7ADA'], [0.78, '#101418'], [0.83, '#F4F6F8'], [1, '#F4F6F8']]), 'jayS'),
      mPenutup: new THREE.MeshStandardMaterial({ color: '#5282DA', roughness: 0.7, map: teksBulu([2, 2]) }), n: 8, pj: 0.14, lb: 0.04, lengan: 0.2, pos: [0.05, 0.24, 0.068], miring: 0.42, tutup: [0.07, 0.035],
    },
    ekor: { mat: bahanBulu(palang('#4A78D6', [[0.74, '#4A78D6'], [0.76, '#101418'], [0.84, '#F4F6F8'], [1, '#F4F6F8']]), 'jayE'), n: 10, pj: 0.2, lb: 0.036, pos: [-0.13, 0.155, 0], sebar: 0.22 },
    kaki: { paha: [0.05, 0.024, 0.017], betis: [0.06, 0.015, 0.01], tarsus: [0.05, 0.0065, 0.006], jari: 0.034, mPaha: mBadan, mBetis: bahan('#D8DADE'), mTarsus: mHitam, mJari: mHitam, rJari: 0.0055, cakarC: '#0E0E10' },
    pinggul: [0.0, 0.11, 0.026], pusat: [0.0, 0.13], batas: BJ,
  })
  const B = [0.1, 0.27], F0 = [0.008, -0.1, 0.3, 0.55]
  return hidup(r.g, (t) => {
    const c = t % 12, h = lompatJ(c)
    const w = jendela(c, 7.9, 8.1, 9.9, 10.2), jongkok = jendela(c, 7.7, 7.95, 8.05, 8.2)
    const terbang = c > 8.1 && c < 9.95 ? sin(PI * (c - 8.1) / 1.85) : 0
    const rem = jendela(c, 9.45, 9.65, 9.85, 10.05)
    const jambulNaik = jendela(c, 1.0, 1.2, 2.0, 2.3) + jendela(c, 5.8, 6.0, 7.2, 7.5) + w * 0.5
    const teriak = jendela(c, 6.0, 6.08, 6.3, 6.42) + jendela(c, 6.7, 6.78, 7.0, 7.12)
    const kibas = jendela(c, 4.6, 4.68, 4.85, 4.95) + jendela(c, 5.05, 5.13, 5.3, 5.4)
    r.semua.position.y = h * 0.05 + terbang * 0.26
    const rz = h * 0.15 - teriak * 0.1 - jongkok * 0.15 + w * 0.1 * (1 - rem) + rem * 0.45
    posBadan(r, sin(t * 2.1) * 0.002 * (1 - w) - jongkok * 0.02, rz, 0)
    const H = [B[0] + 0.035 + teriak * 0.008 + w * 0.012, B[1] + 0.05 - jongkok * 0.01 - w * 0.012]
    leherAuto(r.lh, B, H)
    r.kepala.position.set(H[0], H[1], 0)
    const toleh = (1 - w) * (jendela(c, 0.2, 0.5, 1.6, 1.9) * sin(c * 2.2) * 0.7 + jendela(c, 3.7, 4.0, 5.6, 5.9) * sin(c * 1.6 + 1) * 0.6)
    r.kepala.rotation.y = toleh
    r.kepala.rotation.x = jendela(c, 10.3, 10.5, 11.6, 11.9) * 0.35 // memiringkan kepala
    r.kepala.rotation.z = -teriak * 0.25 - rz * 0.6
    r.paruhBawah.rotation.z = -teriak * 0.5
    r.jambul.rotation.z = 0.45 * (1 - jambulNaik) - jambulNaik * 0.25
    // kaki: mencengkeram dahan, terlipat saat melompat, terselip saat terbang, dijulurkan saat hinggap
    const selip = w * halus(terbang / 0.15) * (1 - rem)
    const F = [0, 1].map(() => campurF(campurF(campurF(F0, [0.0, -0.075, 0.6, 0.7], Math.min(1, h)), [-0.045, -0.05, -1.2, 1.0], selip), [0.04, -0.095, 0.7, 0.1], rem))
    pakai(r.kaki, F, 0.11, 0)
    const amp = jendela(c, 8.0, 8.12, 8.6, 8.9) * 1.0 + rem * 0.9 + jongkok * 0.2 + w * 0.08
    kepakSayap(r.sayap, Math.max(w, kibas * 0.25), campur(LIPAT - kibas * 0.25, -0.15 + sin(c * 6 * TAU) * amp, w), campur(0.42, 0.1 - rem * 0.4, w))
    r.ekor.atur(kibas * 0.6 + w * 0.7)
    r.ekor.p.rotation.z = 0.6 - kibas * 0.45 + h * 0.2 - w * 0.45 + rem * 0.3
  })
}

/* ======================= ANAK AYAM =======================
   Bola bulu halus (bulu kapas) kuning, kepala besar dibanding badan, tanpa jengger dan tanpa ekor, sayap kecil
   pendek, mata hitam bulat, paruh kecil jingga pucat, kaki jingga. Gerak: berlari kecil, berhenti lalu mematuk
   tanah cepat berkali-kali, menoleh, mengepak sayap kecil, menciap. Tiga anak ayam beriringan: dua di belakang
   mengikuti yang di depan (gerak yang sama, sedikit terlambat, jadi tertinggal saat berlari lalu menyusul). */
const kecAnak = (c) => jendela(c, 0.2, 0.4, 1.6, 1.85) + jendela(c, 4.6, 4.8, 5.9, 6.15)
const PA = { periode: 8, vmaks: 0.16 }
const jarakAnak = tempuh((t) => kecAnak(t % PA.periode) * PA.vmaks, PA.periode)
function satuAnak(rnd = 0) {
  const mBulu = bahanTitik({ peta: teksBulu([4, 3]), kasar: 0.95 })
  const mKepala = new THREE.MeshStandardMaterial({ color: '#FFDB5C', roughness: 0.95, map: teksBulu([2, 2]) })
  const mKaki = bahan('#F2A65A', { kasar: 0.55 })
  const kepala = () => {
    const kepala = new THREE.Group()
    const paruh = loft([[0, 0, 0], [0.012, -0.002, 0], [0.022, -0.006, 0]], [[0, 0.009, 0.009], [0.5, 0.006, 0.006], [1, 0.0012, 0.0012]], bahan('#EE9A44', { kasar: 0.5 }), { ring: 10, seg: 10 })
    paruh.position.set(0.04, -0.006, 0)
    const paruhBawah = poros([0.04, -0.01, 0], bulat(0.005, bahan('#E8903C'), [0.008, 0, 0], [2, 0.5, 1.2]))
    const jambul = helai([[0.0, 0.042, 0, 0, PI + 0.4, 0.016], [-0.008, 0.04, 0.004, 0, PI + 0.8, 0.014], [0.006, 0.04, -0.004, 0, PI + 0.1, 0.012]], bahan('#FFE070', { kasar: 1 }), { tebal: 0.005, seed: 2 + rnd })
    kepala.add(bulat(0.045, mKepala, [0, 0, 0], [1.05, 1, 0.95]), paruh, paruhBawah, jambul, ...pasangMata(0.0095, '#0C0A08', [0.022, 0.009, 0.033], 0.72))
    return { kepala, paruhBawah }
  }
  const r = rakit({
    tulang: [[-0.075, 0.105, 0], [-0.025, 0.098, 0], [0.025, 0.103, 0], [0.058, 0.12, 0]],
    prof: [[0, 0.022, 0.022], [0.25, 0.056, 0.056], [0.55, 0.062, 0.063], [0.85, 0.05, 0.053], [1, 0.03, 0.032]],
    mBadan: mBulu, warna: (u, d) => aduk('#F8CF48', '#FFE896', halus((0.2 - d.y) / 0.7)),
    mLeher: mKepala, profLeher: [[0, 0.042, 0.042], [1, 0.036, 0.036]], nLeher: 4, kepala,
    sayap: { mPrimer: bahanBulu([[0, '#FFE07A'], [1, '#F4C848']], 'anakP'), mPenutup: mKepala, n: 5, pj: 0.04, lb: 0.026, lengan: 0.05, pos: [0.018, 0.122, 0.052], miring: 0.35, tutup: [0.04, 0.026] },
    ekor: { mat: bahanBulu([[0, '#FFE07A'], [1, '#F8D458']], 'anakE'), n: 3, pj: 0.025, lb: 0.022, pos: [-0.072, 0.11, 0], sebar: 0.5 },
    kaki: { paha: [0.03, 0.015, 0.011], betis: [0.034, 0.009, 0.006], tarsus: [0.028, 0.005, 0.0045], jari: 0.022, mPaha: mBulu, mBetis: mKaki, mTarsus: mKaki, mJari: mKaki, rJari: 0.0036, cakarC: '#D88A40' },
    pinggul: [0.0, 0.07, 0.022], batas: [[-0.1, 0, -0.08], [0.1, 0.2, 0.08]],
  })
  r.ekor.p.rotation.z = -0.4
  const jalan = jalanBurung(0.07, { L: 0.045, angkat: 0.022, oleng: 0.045, naik: 0.008, jari: 0.009 })
  const B = [0.05, 0.13]
  const tick = (t, d, x) => { // t: waktu (sudah digeser), d: jarak tempuh anak ini dalam satuan badannya
    const c = ((t % PA.periode) + PA.periode) % PA.periode, v = kecAnak(c)
    const j = jalan((d * 0.6) / 0.045, v * 1.6)
    let patuk = 0
    for (const a of [2.2, 2.5, 2.8, 3.1, 6.6, 6.9]) patuk += jendela(c, a, a + 0.06, a + 0.1, a + 0.2)
    const tunduk = jendela(c, 2.1, 2.2, 3.3, 3.45) + jendela(c, 6.5, 6.6, 7.1, 7.2)
    const ciap = jendela(c, 3.9, 3.95, 4.05, 4.1) + jendela(c, 4.25, 4.3, 4.4, 4.45)
    const kepak = jendela(c, 5.95, 6.05, 6.35, 6.45)
    const rz = -tunduk * 0.3 + v * 0.06
    posBadan(r, j.bob, rz, j.oleng)
    const H0 = [B[0] + 0.025 + j.kepalaX * 0.6, B[1] + 0.04 + ciap * 0.008]
    const H = campur2(H0, [B[0] + 0.07, B[1] - 0.05 - patuk * 0.035], tunduk)
    leherAuto(r.lh, B, H)
    r.kepala.position.set(H[0], H[1], 0)
    r.kepala.rotation.z = -tunduk * 0.7 - patuk * 0.5 + ciap * 0.25
    r.kepala.rotation.y = jendela(c, 3.5, 3.7, 4.4, 4.6) * sin(c * 5) * 0.7
    r.paruhBawah.rotation.z = -ciap * 0.6
    pakai(r.kaki, j.F, 0.07, j.bob)
    kepakSayap(r.sayap, kepak, campur(LIPAT, -0.3 + sin(c * 40) * 0.8, kepak))
    r.semua.position.x = x
  }
  return { g: r.semua, tick }
}
function anakAyam() {
  // [pos x, z, skala, terlambat (dtk)]
  const susun = [[0.2, 0.0, 1, 0], [-0.08, 0.1, 0.88, 0.45], [-0.32, -0.07, 0.82, 0.9]]
  const anak = susun.map(([x, z, s], i) => { const a = satuAnak(i); const p = grup(a.g); p.position.z = z; p.scale.setScalar(s); return { ...a, p, x, s, td: susun[i][3] } })
  const g = grup(...anak.map((a) => a.p), pembatas([-0.45, 0, -0.17], [0.32, 0.24, 0.2]))
  return hidup(g, (t) => anak.forEach((a) => {
    const lambat = jarakAnak(Math.max(0, t - a.td)) - jarakAnak(t) // tertinggal saat yang depan berlari, menyusul saat berhenti
    a.tick(t - a.td, jarakAnak(Math.max(0, t - a.td)) / a.s, (a.x + lambat) / a.s)
  }))
}

/* ======================= MERAK (merak biru jantan) =======================
   Leher dan dada biru metalik, jambul kipas kecil (tangkai tipis berujung bulu), garis kulit putih di atas dan bawah
   mata, punggung hijau perunggu bersisik, sayap cokelat kemerahan, kaki abu-abu bertaji. "Ekor" panjangnya adalah
   bulu penutup ekor (±2/3 panjang tubuh) yang tiap helainya bermata (inti biru tua, cincin biru kehijauan, cincin
   perunggu). Gerak: berjalan dengan bulu ekor menyeret di belakang, mematuk, lalu mengangkat bulu ekor menjadi kipas
   setengah lingkaran tegak (ekor cokelat asli menyangga), menggetarkannya, berputar memamerkan, lalu menurunkannya. */
const kecMerak = (c) => jendela(c, 0.2, 0.6, 3.6, 4.0) + jendela(c, 13.3, 13.7, 15.6, 16.0)
const BM = [[-1.02, 0, -0.9], [0.32, 1.42, 0.9]]
function teksBuluMerak() {
  return kanvas(256, 64, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, '#6A5A2A'); g.addColorStop(0.5, '#4A6A22'); g.addColorStop(0.72, '#2E7A3A'); g.addColorStop(1, '#22603A')
    x.fillStyle = g; x.fillRect(0, 0, w, h)
    x.strokeStyle = 'rgba(200,220,120,.35)'; x.lineWidth = 1
    for (let i = 0; i < 90; i++) { const px = (i / 90) * w; x.beginPath(); x.moveTo(px, h / 2); x.lineTo(px + 10, 2); x.moveTo(px, h / 2); x.lineTo(px + 10, h - 2); x.stroke() } // serat bulu
    x.fillStyle = '#E8E0B0'; x.fillRect(0, h / 2 - 1, w * 0.8, 2) // tangkai
    const mata = [['#A8822A', 0.12, 0.46], ['#3AA07A', 0.095, 0.37], ['#2A62C8', 0.07, 0.28], ['#121A4E', 0.04, 0.17]]
    for (const [c, rx, ry] of mata) { x.fillStyle = c; x.beginPath(); x.ellipse(w * 0.865, h / 2, w * rx, h * ry, 0, 0, TAU); x.fill() }
  })
}
function geoBuluMerak(L, lb) {
  const s = new THREE.Shape()
  s.moveTo(0, -0.005); s.lineTo(L * 0.62, -lb * 0.3); s.bezierCurveTo(L * 0.76, -lb * 0.56, L, -lb * 0.5, L, 0); s.bezierCurveTo(L, lb * 0.5, L * 0.76, lb * 0.56, L * 0.62, lb * 0.3); s.lineTo(0, 0.005); s.closePath()
  const geo = new THREE.ShapeGeometry(s, 10), p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / L, p.getY(i) / lb + 0.5)
  return geo
}
function merak(jarak, kec) {
  const mBadan = mengkilap('#FFFFFF', '#40FFD0', { titik: true, peta: teksBulu([5, 4]), kasar: 0.5, kuatKilau: 0.6 })
  const mBiru = mengkilap('#2050C0', '#40E0FF', { peta: teksBulu([3, 3]), kasar: 0.45 })
  const mPutih = bahan('#F4F2EC', { kasar: 0.8 })
  const kepala = () => {
    const kepala = new THREE.Group()
    const paruh = loft([[0, 0, 0], [0.025, -0.004, 0], [0.045, -0.012, 0]], [[0, 0.013, 0.014], [0.5, 0.009, 0.01], [1, 0.002, 0.002]], bahan('#9A9286', { kasar: 0.45 }), { ring: 10, seg: 10 })
    paruh.position.set(0.035, -0.006, 0)
    const paruhBawah = poros([0.035, -0.012, 0], bulat(0.007, bahan('#8A8276'), [0.015, 0, 0], [2.6, 0.5, 1.2]))
    const tangkai = bahan('#2A4A6A', { kasar: 0.6 }), ujung = mengkilap('#1E6A9A', '#40FFB0', { kasar: 0.4 })
    const jambul = grup(...Array.from({ length: 7 }, (_, i) => { // jambul kipas: tangkai telanjang berujung bulu
      const g = poros([-0.008, 0.028, 0]); g.rotation.set((i - 3) * 0.17, 0, 0.3)
      g.add(mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.06, 5), tangkai, [0, 0.03, 0]), bulat(0.0075, ujung, [0, 0.062, 0], [0.7, 1.2, 1.3]))
      return g
    }))
    const garis = [1, -1].flatMap((s) => [bulat(0.012, mPutih, [0.015, 0.016, s * 0.028], [1.8, 0.45, 0.4]), bulat(0.012, mPutih, [0.012, -0.01, s * 0.03], [1.9, 0.5, 0.4])])
    kepala.add(bulat(0.038, mBiru, [0, 0, 0], [1.2, 1, 0.92]), paruh, paruhBawah, jambul, ...garis, ...pasangMata(0.0085, '#2A1A10', [0.02, 0.004, 0.031], 0.8))
    return { kepala, paruhBawah }
  }
  // bulu penutup ekor: tiga lapis (panjang di belakang, pendek di depan), satu bahan bertekstur mata
  const mTrain = new THREE.MeshStandardMaterial({ map: teksBuluMerak(), roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide })
  const LAPIS = [[0.9, 0.2, 15], [0.72, 0.18, 14], [0.52, 0.16, 11]]
  const pangkal = [-0.21, 0.47, 0]
  const train = poros(pangkal)
  const helaiT = LAPIS.flatMap(([L, lb, n], lp) => { const geo = geoBuluMerak(L, lb); return Array.from({ length: n }, (_, i) => { const m = mesh(geo, mTrain); m.castShadow = true; train.add(m); return { m, L, lp, phi: ((i + 0.5) / n) * 2 - 1 + (lp === 1 ? 0.5 / n : 0) } }) })
  const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4()
  const aturTrain = (k, getar, t) => {
    for (const { m, L, lp, phi } of helaiT) {
      const dlm = 2 - lp // 2 = lapis terpanjang
      const turun = Math.asin(Math.min(0.9, (pangkal[1] - 0.03 - lp * 0.015) / L)), psi = phi * 0.14
      const a = phi * 1.3 + getar * 0.035 * sin(t * 38 + phi * 9) // sudut kipas dari tegak
      _x.set(-cos(turun) * cos(psi), -sin(turun), cos(turun) * sin(psi)).lerp(_y.set(-0.28, cos(a), sin(a)), k).normalize()
      _z.set(0, 1, 0).lerp(_y.set(1, 0.28, 0), k).normalize()
      _z.addScaledVector(_x, -_z.dot(_x)).normalize(); _y.crossVectors(_z, _x)
      m.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z))
      m.position.set(-0.016 * dlm * k, -0.006 * dlm * (1 - k), 0)
    }
  }
  const r = rakit({
    tulang: [[-0.26, 0.42, 0], [-0.1, 0.38, 0], [0.06, 0.4, 0], [0.16, 0.46, 0]],
    prof: [[0, 0.04, 0.04], [0.3, 0.105, 0.115], [0.6, 0.115, 0.12], [0.85, 0.095, 0.1], [1, 0.055, 0.06]],
    mBadan, warna: (u, d) => {
      let c = aduk('#4E8A3E', '#7A8A30', halus((u - 0.2) / 0.4)) // punggung hijau perunggu
      c = aduk(c, '#18283A', halus((-0.1 - d.y) / 0.4)) // perut gelap
      return aduk(c, '#1E4EB8', halus((u - 0.7) / 0.12)) // dada biru
    },
    mLeher: mBiru, profLeher: [[0, 0.06, 0.062], [0.5, 0.04, 0.04], [1, 0.03, 0.031]], nLeher: 7, kepala,
    sayap: { mPrimer: bahanBulu([[0, '#C06A2C'], [1, '#8A4A20']], 'merakP'), mSekunder: bahanBulu([[0, '#4A4030'], [1, '#2E2820']], 'merakS'), mPenutup: new THREE.MeshStandardMaterial({ color: '#C8B48A', roughness: 0.8, map: teksBulu([2, 2], true) }), n: 9, pj: 0.2, lb: 0.06, lengan: 0.32, pos: [0.06, 0.45, 0.105], miring: 0.16, tutup: [0.11, 0.05] },
    ekor: { mat: bahanBulu([[0, '#7A5A3A'], [1, '#5A3E28']], 'merakE'), n: 10, pj: 0.3, lb: 0.05, pos: [-0.22, 0.43, 0], sebar: 0.55 },
    kaki: { paha: [0.13, 0.055, 0.04], betis: [0.15, 0.03, 0.02], tarsus: [0.14, 0.016, 0.014], jari: 0.08, mPaha: bahan('#2A2A34'), mBetis: bahan('#8A8478'), mTarsus: bahan('#8A8478', { kasar: 0.5 }), mJari: bahan('#8A8478', { kasar: 0.5 }), rJari: 0.01, taji: 0.02 },
    pinggul: [-0.02, 0.33, 0.05], tambah: [train], batas: BM,
  })
  const jalan = jalanBurung(0.33, { L: 0.15, angkat: 0.05, oleng: 0.02 })
  const B = [0.14, 0.48]
  return hidup(r.g, (t) => {
    const c = t % 16, v = kec(c), fase = (jarak(t) * 0.6) / 0.15
    const j = jalan(fase, v)
    const kipas = jendela(c, 6.4, 7.6, 11.6, 12.8), getar = jendela(c, 7.9, 8.1, 9.2, 9.4) + jendela(c, 10.4, 10.6, 11.2, 11.4)
    let patuk = 0
    for (const a of [4.6, 5.1]) patuk += jendela(c, a, a + 0.12, a + 0.2, a + 0.36)
    const tunduk = jendela(c, 4.4, 4.55, 5.45, 5.65)
    const rz = 0.03 - tunduk * 0.15 + kipas * 0.08
    posBadan(r, j.bob + getar * sin(t * 38) * 0.002, rz, j.oleng)
    r.semua.rotation.y = -jendela(c, 8.6, 9.4, 10.6, 11.4) * 0.8 // berbalik menghadapkan kipas ke penonton
    const H0 = [B[0] + 0.08 + j.kepalaX, B[1] + 0.2 - kipas * 0.02]
    const H = campur2(H0, [0.42, 0.1], tunduk * (0.3 + patuk * 0.7))
    leherAuto(r.lh, B, H)
    r.kepala.position.set(H[0], H[1], 0)
    r.kepala.rotation.z = -tunduk * 0.9
    r.kepala.rotation.y = sin(t * 0.8) * 0.25 * (1 - tunduk)
    pakai(r.kaki, j.F, 0.33, j.bob)
    aturTrain(halus(kipas), getar, t)
    // sayap agak terkulai saat memamerkan kipas; ekor cokelat asli terangkat menyangga
    kepakSayap(r.sayap, kipas * 0.12, LIPAT + kipas * 0.25, 0.16 + kipas * 0.35)
    r.ekor.atur(kipas)
    r.ekor.p.rotation.z = 0.25 - kipas * 1.55
  })
}

/* ======================= ANGSA (angsa putih / mute swan) =======================
   Putih bersih, badan besar memanjang seperti perahu dengan ekor runcing terangkat, leher panjang melengkung
   bentuk S yang anggun, paruh jingga dengan kenop HITAM di pangkalnya dan kulit muka hitam, ujung paruh hitam.
   Berbeda dari soang (kenop jingga, leher tegak, lebih banyak di darat). Gerak: berenang meluncur tenang di danau,
   leher mengayun pelan, mencelupkan kepala ke air mencari makan, mengangkat sayap melengkung di atas punggung
   (busking), lalu bangkit sedikit di air sambil membentangkan dan mengepakkan sayapnya. */
const BA = [[-0.48, 0, -0.34], [0.52, 0.98, 0.34]], AIR_A = 0.15, VA = 0.09
function angsa() {
  const mPutih = bahanTitik({ peta: teksBulu([7, 5]), kasar: 0.8 })
  const mKepala = new THREE.MeshStandardMaterial({ color: '#FBFBF8', roughness: 0.85, map: teksBulu([2, 2]) })
  const mHitam = bahan('#141414', { kasar: 0.45 })
  const putihP = bahanBulu([[0, '#FAFAF6'], [1, '#E6E6E0']], 'angsaP')
  const kepala = () => {
    const kepala = new THREE.Group()
    const paruh = loft([[0, 0, 0], [0.04, -0.008, 0], [0.08, -0.016, 0], [0.095, -0.02, 0]], [[0, 0.022, 0.02], [0.4, 0.019, 0.013], [0.85, 0.016, 0.008], [1, 0.01, 0.004]], bahan('#F07A24', { kasar: 0.45 }), { ring: 16, seg: 12 })
    paruh.position.set(0.05, -0.012, 0)
    const paruhBawah = poros([0.05, -0.024, 0], loft([[0, 0, 0], [0.04, -0.006, 0], [0.085, -0.01, 0]], [[0, 0.016, 0.007], [0.5, 0.014, 0.006], [1, 0.006, 0.003]], bahan('#D86A20', { kasar: 0.5 }), { ring: 12, seg: 10 }))
    const kenop = bulat(0.016, mHitam, [0.058, 0.006, 0], [1.4, 0.9, 0.9]) // kenop hitam di pangkal paruh
    const kuku = bulat(0.01, mHitam, [0.142, -0.032, 0], [1.4, 0.6, 1.2]) // ujung paruh hitam
    const muka = [1, -1].map((s) => bulat(0.015, mHitam, [0.045, -0.006, s * 0.022], [1.7, 0.85, 0.5])) // kulit muka hitam
    kepala.add(bulat(0.05, mKepala, [0, 0, 0], [1.35, 0.92, 0.85]), paruh, paruhBawah, kenop, kuku, ...muka, ...pasangMata(0.008, '#2A1A10', [0.028, 0.008, 0.036], 0.85))
    return { kepala, paruhBawah }
  }
  const r = rakit({
    tulang: [[-0.42, 0.29, 0], [-0.22, 0.2, 0], [0.08, 0.19, 0], [0.28, 0.24, 0]],
    prof: [[0, 0.02, 0.02], [0.18, 0.12, 0.09, 0.01], [0.45, 0.19, 0.15, -0.01], [0.75, 0.18, 0.15], [0.92, 0.13, 0.12, 0.01], [1, 0.06, 0.06]],
    mBadan: mPutih, warna: (u, d) => aduk('#FBFBF7', '#E2E2DC', halus((-0.2 - d.y) / 0.6)),
    mLeher: mKepala, profLeher: [[0, 0.075, 0.08], [0.3, 0.05, 0.052], [1, 0.037, 0.039]], nLeher: 9, kepala,
    sayap: { mPrimer: putihP, mPenutup: new THREE.MeshStandardMaterial({ color: '#F6F6F2', roughness: 0.8, map: teksBulu([3, 2]) }), n: 10, pj: 0.32, lb: 0.075, lengan: 0.42, pos: [0.12, 0.31, 0.15], miring: 0.1, tutup: [0.26, 0.09] },
    ekor: { mat: putihP, n: 8, pj: 0.12, lb: 0.04, pos: [-0.4, 0.28, 0], sebar: 0.35 },
    pinggul: [0, 0.18, 0], pusat: [0.0, 0.18], batas: BA,
  })
  const B = [0.25, 0.3]
  return hidup(r.g, (t) => {
    const c = t % 16
    const celup = jendela(c, 2.6, 3.4, 5.0, 5.8) // kepala masuk ke air
    const busk = jendela(c, 6.6, 7.4, 10.0, 10.8) // sayap melengkung di atas punggung
    const bentang = jendela(c, 12.0, 12.4, 13.6, 14.1) // bangkit dan mengepakkan sayap
    const bob = sin(t * 1.3) * 0.006 + bentang * 0.09
    const rz = -celup * 0.1 + bentang * 0.35 + sin(t * 0.9) * 0.015
    posBadan(r, bob, rz, sin(t * 0.7) * 0.02)
    r.semua.rotation.y = sin(t * 0.4) * 0.08
    // leher S: pangkal B, kendali C1 maju, C2 mundur, kepala H; saat mencelup leher menjulur ke depan-bawah
    const ay = sin(t * 0.8) * 0.02
    let H = [0.32 + ay - busk * 0.05, 0.84 - busk * 0.04 + bentang * 0.04], C1 = [0.58, 0.5], C2 = [-0.02 - busk * 0.04, 0.86]
    H = campur2(H, [0.66, 0.05 - bob], celup); C1 = campur2(C1, [0.48, 0.34], celup); C2 = campur2(C2, [0.62, 0.3], celup)
    r.lh.atur(B, C1, C2, H)
    r.kepala.position.set(H[0], H[1], 0)
    r.kepala.rotation.z = -0.7 - celup * 0.8 - busk * 0.15 + bentang * 0.3
    r.kepala.rotation.y = sin(t * 0.5) * 0.15 * (1 - celup)
    r.paruhBawah.rotation.z = -jendela(c, 14.6, 14.7, 14.9, 15.0) * 0.3
    const kp = bentang, angkatBusk = campur(LIPAT, 0.8, busk)
    kepakSayap(r.sayap, Math.max(busk * 0.2, kp), campur(angkatBusk, -0.3 + sin(c * 2.6 * TAU) * 0.75, kp), campur(0.1, 0.35, busk * (1 - kp)))
    r.ekor.atur(bentang * 0.6 + busk * 0.3)
    r.ekor.p.rotation.z = -0.35 - busk * 0.2 - celup * 0.25
  })
}

const kAngsa = skala(BA)
export const RESEP_BURUNG = {
  burung: R(() => burungKicau(), 'dahan', { geser: tempuhJay(), tinggiDahan: (0 - BJ[0][1]) * skala(BJ) - 0.05, tebalDahan: 0.05, kamera: 'serong', jarak: 0.85 }),
  'anak ayam': R(anakAyam, 'peternakan', { geser: (t) => jarakAnak(t) * skala([[-0.45, 0, -0.17], [0.32, 0.24, 0.2]]), kamera: 'serong', jarak: 0.85 }),
  merak: resepLaju(merak, 'taman', { kec: kecMerak, vmaks: 0.2, periode: 16, D: 1.8, rumputTaman: true, kamera: 'serong', jarak: 0.8 }),
  angsa: R(angsa, 'danau', { geser: (t) => VA * t * kAngsa, tinggiAir: AIR_A * kAngsa, kamera: 'serong', jarak: 0.95 }),
}
function tempuhJay() { const j = tempuh((t) => kecJay(t % 12) * 0.5, 12); const k = skala(BJ); return (t) => j(t) * k }
