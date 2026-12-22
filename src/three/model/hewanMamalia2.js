import { THREE, bahan, bola, kerucut, tabung, kotak, grup, poros, kanvas, acak, TAU } from './alat.js'
import { loft, bahanBulu, rumbai } from './loft.js'
import {
  berkaki4, duaMata, telinga, telapak, bintik, sebar, dunia, kameraRendah, cemara, pohonDaun, batu, rumpun, hamparanRumput,
  kumis, jumbaiDi, cincin, kayuRebah, gunung, lingkar, eukaliptus, mDaun, kulit, jaring, resep, halus, lerp, sabana, hutanTropis, hutanGugur, taman,
} from './hewanMamalia.js'

/* Revisi lanjutan Desember 2026: 10 mamalia lagi dibuat mendekati bentuk dan gerak aslinya, memakai kerangka berkaki4 dari
   hewanMamalia.js (badan loft mulus, kaki ber-IK, pola langkah), ditambah sapi Quaternius yang jalannya dibuat looping mulus.
   Bedanya dengan 19 hewan pertama: gaya.tapak = true, artinya irama langkah dihitung supaya telapak yang menapak bergerak
   persis secepat tanah yang bergeser (tidak tergelincir). Semua menghadap +X. Dipanggil sekali dari akhir hewanMamalia.js
   (resepMamalia2) supaya tidak ada impor melingkar yang membaca nilai sebelum siap. */

const sin = Math.sin, cos = Math.cos, PI = Math.PI
// skala potongan loft [x, y, w, h, hb]: kx panjang, ky tinggi, kw gemuk
const skala = (q, kx = 1, ky = 1, kw = 1) => q.map((s) => [s[0] * kx, s[1] * ky, s[2] * kw, s[3] * kw, (s[4] ?? s[3]) * kw, s[5] ?? 2])
// ekor bulat meruncing di sepanjang titik-titik (x, y)
const ekorTabung = (titik, r0, r1, m, segU = 30) => jaring(loft(titik.map((p, i) => { const r = lerp(r0, r1, i / (titik.length - 1)); return { p: [p[0], p[1], p[2] ?? 0], w: r, h: r } }), { segU, segV: 12 }), m)

/* ---------- pola bulu (dilukis di kanvas tekstur: x = sepanjang tulang, baris atas/bawah = punggung, tengah = perut) ---------- */
// loreng: pita hitam meruncing dari punggung turun ke sisi, kiri dan kanan bersambung di punggung
const loreng = (warna, n, o = {}) => (x, w, h) => {
  const { seed = 'loreng', panjang = [0.2, 0.36], lebar = [5, 11], miring = 26, dari = 0, sampai = 1 } = o
  const rnd = acak(seed)
  x.fillStyle = warna
  for (let i = 0; i < n; i++) {
    const u = (dari + ((sampai - dari) * (i + 0.2 + rnd() * 0.6)) / n) * w
    const L = h * (panjang[0] + rnd() * (panjang[1] - panjang[0])), lb = lebar[0] + rnd() * (lebar[1] - lebar[0]), cond = (rnd() - 0.5) * miring, garpu = rnd() > 0.6
    for (const [y0, arah] of [[0, 1], [h, -1]]) {
      x.beginPath(); x.moveTo(u - lb, y0)
      x.quadraticCurveTo(u - lb * 0.4 + cond * 0.6, y0 + arah * L * 0.5, u + cond, y0 + arah * L)
      x.quadraticCurveTo(u + lb * 0.4 + cond * 0.6, y0 + arah * L * 0.5, u + lb, y0)
      x.fill()
      if (garpu) { x.beginPath(); x.moveTo(u, y0 + arah * L * 0.3); x.quadraticCurveTo(u + 8, y0 + arah * L * 0.5, u + 14 + cond, y0 + arah * L * 0.7); x.lineTo(u + 4, y0 + arah * L * 0.35); x.fill() }
    }
  }
}
// roset macan tutul: cincin bintik hitam terputus mengelilingi pusat yang lebih gelap keemasan
const roset = (n, seed = 'roset', r = [6, 11]) => (x, w, h) => {
  const rnd = acak(seed)
  for (let i = 0; i < n; i++) {
    const cx = rnd() * w, cy = rnd() * h, R = r[0] + rnd() * (r[1] - r[0])
    if (Math.abs(cy - h / 2) < h * 0.12 && rnd() > 0.35) continue // perut lebih polos
    x.fillStyle = 'rgba(176,112,40,0.6)'; x.beginPath(); x.ellipse(cx, cy, R * 0.85, R * 0.7, 0, 0, TAU); x.fill()
    x.fillStyle = '#21160E'
    const k = 3 + Math.floor(rnd() * 3)
    for (let j = 0; j < k; j++) { const a = (j / k) * TAU + rnd() * 0.6; x.beginPath(); x.ellipse(cx + cos(a) * R, cy + sin(a) * R * 0.8, 2.6 + rnd() * 2.2, 1.6 + rnd() * 1.4, a + PI / 2, 0, TAU); x.fill() }
  }
}
// bintik hitam padat (kepala dan kaki macan tutul)
const totol = (warna, n, r0, r1, seed) => (x, w, h) => { const rnd = acak(seed); x.fillStyle = warna; for (let i = 0; i < n; i++) { x.beginPath(); x.arc(rnd() * w, rnd() * h, r0 + rnd() * (r1 - r0), 0, TAU); x.fill() } }
// area kanvas diwarnai lembut (moncong putih, pita hitam panda)
const petak = (warna, u0, u1, v0, v1, lembut = 6) => (x, w, h) => { x.save(); x.filter = `blur(${lembut}px)`; x.fillStyle = warna; x.fillRect(u0 * w, v0 * h, (u1 - u0) * w, (v1 - v0) * h); x.restore() }
const gabung = (...f) => (x, w, h) => f.forEach((g) => g(x, w, h))

/* ---------- wajah kucing (dipakai harimau, macan tutul, singa, kucing) ---------- */
// kg: grup kepala; o: posisi bagian dalam satuan potongan kepala
function wajahKucing(kg, o) {
  const { hidung, rH, bantal, rB, dagu, rD, mata, rM, iris, tel, mTel, mTelDalam, mMoncong, warnaHidung = '#8A4A48', kumisP, kumisL, warnaKumis = '#F4F0E6' } = o
  kg.add(bola(rH, bahan(warnaHidung, { kasar: 0.35 }), hidung, [0.6, 0.65, 1.15])) // cuping hidung
  for (const s of [1, -1]) kg.add(bola(rB, mMoncong, [bantal[0], bantal[1], s * bantal[2]], [1, 0.8, 0.95])) // bantal kumis
  kg.add(bola(rD, mMoncong, dagu, [1.15, 0.7, 1]))
  const m2 = duaMata(rM, mata[0], mata[1], mata[2], { iris, serong: o.serong ?? 0.4, kelopak: o.kelopak ?? '#2A1E16' })
  if (o.celah) m2.forEach((g) => g.children[1].scale.set(1, 1.35, 0.42)) // pupil celah tegak (kucing rumah)
  kg.add(...m2)
  for (const s of [1, -1]) {
    const t = telinga({ panjang: tel.panjang, lebar: tel.lebar, tebal: tel.tebal ?? tel.lebar * 0.2, m: mTel, mDalam: mTelDalam, bulat: tel.bulat, runcing: tel.runcing ?? 1 })
    t.position.set(tel.p[0], tel.p[1], s * tel.p[2]); t.rotation.set(s * (tel.rx ?? 0.3), s * (tel.ry ?? -0.3), tel.rz ?? -0.25)
    kg.add(t)
  }
  kg.add(kumis(kumisP, kumisL, warnaKumis, 5))
}

/* ---------- kucing besar: harimau, macan tutul, singa (punggung lurus, dada dalam, perut ramping, kaki digitigrad, ekor panjang) ---------- */
const BADAN_KB = [[-0.82, 0.8, 0.03, 0.03], [-0.79, 0.8, 0.14, 0.15, 0.16], [-0.68, 0.8, 0.19, 0.18, 0.21], [-0.45, 0.79, 0.2, 0.17, 0.2], [-0.2, 0.8, 0.2, 0.17, 0.2], [0.05, 0.83, 0.21, 0.19, 0.27], [0.27, 0.87, 0.21, 0.2, 0.3], [0.43, 0.88, 0.18, 0.2, 0.27], [0.55, 0.9, 0.14, 0.16, 0.18], [0.65, 0.96, 0.1, 0.11, 0.11], [0.7, 0.99, 0.04, 0.04]]
const KEPALA_KB = [[-0.09, 0.0, 0.1, 0.1, 0.1], [0.0, 0.015, 0.135, 0.125, 0.115], [0.09, 0.005, 0.13, 0.11, 0.105], [0.17, -0.025, 0.1, 0.075, 0.09], [0.23, -0.045, 0.085, 0.06, 0.075], [0.275, -0.055, 0.065, 0.045, 0.055], [0.295, -0.06, 0.03, 0.03]]
// harimau: rostrum felid pendek, moncong tinggi dan lebar dengan bantal kumis besar, mata lebih ke depan
const KEPALA_HARIMAU = [[-0.09, 0.0, 0.1, 0.1, 0.1], [0.0, 0.015, 0.14, 0.13, 0.12], [0.08, 0.01, 0.135, 0.115, 0.11], [0.145, -0.015, 0.11, 0.085, 0.1], [0.19, -0.03, 0.095, 0.07, 0.088], [0.225, -0.04, 0.075, 0.055, 0.07], [0.245, -0.045, 0.035, 0.035]]
const WAJAH_HARIMAU = { hidung: [0.237, -0.018, 0], rH: 0.028, bantal: [0.215, -0.06, 0.04], rB: 0.043, dagu: [0.198, -0.1, 0], rD: 0.032, mata: [0.13, 0.045, 0.088], kumisP: [0.213, -0.058, 0.055], serong: 0.38 }
const EKOR_KB = [[0, 0], [-0.1, -0.08], [-0.2, -0.25], [-0.27, -0.45], [-0.32, -0.6], [-0.42, -0.66], [-0.5, -0.6]]
function kucingBesar(r, o) {
  const { kx = 1, ky = 1, kw = 1, kk = 1, kwk = kw, m, mKepala = m, mKaki = m, mEkor = m, mMoncong, iris = '#C8902A', gaya, ekorK = 1 } = o
  const kaki = (x, y, z, a, b, c, ra, rb, rc, rk, psi0) => ({ hip: [x * kx, y * ky, z * kw], a: a * ky, b: b * ky, c: c * ky, ra: ra * kwk, rb: rb * kwk, rc: rc * kwk, rk: rk * kwk, psi0, kaki: () => ({ g: grup(bola(rk * kwk * 1.5, mKaki, [0.028 * kwk, -0.02 * kwk, 0], [1.35, 0.6, 1.15])), tinggi: 0.036 * kwk }) })
  return berkaki4(r, {
    m, mKaki,
    badan: skala(BADAN_KB, kx, ky, kw),
    kepala: {
      pivot: [0.66 * kx, 0.97 * ky, 0], m: mKepala,
      potongan: skala(o.kepala ?? KEPALA_KB, kk, kk, kk),
      tambah: (kg, ctx) => {
        const g = grup(); g.scale.setScalar(kk); kg.add(g)
        wajahKucing(g, { hidung: [0.287, -0.03, 0], rH: 0.026, bantal: [0.262, -0.072, 0.036], rB: 0.04, dagu: [0.245, -0.108, 0], rD: 0.03, mata: [0.165, 0.035, 0.083], rM: 0.024, iris, mMoncong, mTel: mKepala, mTelDalam: kulit(o.telingaDalam ?? '#3A2A20'), tel: { panjang: 0.075, lebar: 0.07, tebal: 0.014, bulat: true, p: [-0.03, 0.095, 0.085] }, kumisP: [0.26, -0.07, 0.05], kumisL: 0.16, serong: 0.3, ...o.wajah })
        o.tambahKepala?.(g, ctx)
      },
    },
    ekor: { pivot: [-0.8 * kx, 0.8 * ky, 0], ayun: 0.22, ayunX: 0.08, buat: () => { const e = grup(ekorTabung(EKOR_KB.map(([x, y]) => [x * ky * ekorK, y * ky * ekorK]), 0.045 * kw, 0.03 * kw, mEkor)); o.ujungEkor?.(e, EKOR_KB[EKOR_KB.length - 1].map((v) => v * ky * ekorK)); return e } },
    kaki: {
      depan: kaki(0.33, 0.72, 0.14, 0.33, 0.3, 0.09, 0.115, 0.076, 0.056, 0.05, 0.12),
      belakang: kaki(-0.6, 0.76, 0.14, 0.35, 0.3, 0.16, 0.145, 0.072, 0.05, 0.048, 0.35),
    },
    gaya,
    kecepatan: o.kecepatan, tambah: o.tambah, gerak: o.gerak,
  })
}

/* ---------- 1. HARIMAU (harimau sumatera: jingga menyala, loreng hitam rapat, perut dan pipi putih, telinga hitam bertitik putih; berjalan mengendap di hutan) ---------- */
function harimau(r) {
  const m = bahanBulu({ dasar: '#E07624', punggung: '#C85E18', perut: '#F7F0E4', lebarPerut: 0.2, serat: 1, lukis: loreng('#17110D', 30, { seed: 'harimau' }) })
  const mKepala = bahanBulu({ dasar: '#E07624', serat: 0.8, lukis: gabung(petak('#F7F0E4', 0.55, 1, 0.22, 0.78, 5), loreng('#17110D', 9, { seed: 'dahi', panjang: [0.08, 0.14], lebar: [2, 4], miring: 8, dari: 0.25, sampai: 0.75 }), petak('#F7F0E4', 0.45, 0.62, 0.06, 0.14, 3), petak('#F7F0E4', 0.45, 0.62, 0.86, 0.94, 3)) })
  const mKaki = bahanBulu({ dasar: '#E58232', perut: '#F4EADA', lebarPerut: 0.18, serat: 0.8, lukis: loreng('#17110D', 7, { seed: 'kakiH', panjang: [0.14, 0.22], lebar: [3, 6], dari: 0.1, sampai: 0.7 }) })
  const mEkor = bahanBulu({ dasar: '#E07624', serat: 0.6, lukis: gabung(cincin('#17110D', 10, 0.35), petak('#17110D', 0.9, 1, 0, 1, 1)) })
  return kucingBesar(r, {
    kx: 1.08, ky: 0.95, m, mKepala, mKaki, mEkor, kepala: KEPALA_HARIMAU, wajah: WAJAH_HARIMAU, mMoncong: bahanBulu({ dasar: '#F8F2E8', serat: 0.5 }), iris: '#D8A030', telingaDalam: '#F2E6D6',
    tambahKepala: (g) => { for (const s of [1, -1]) g.add(bola(0.03, kulit('#F4F0E8'), [-0.05, 0.13, s * 0.105], [0.3, 1, 1])) }, // bintik putih di balik telinga
    gaya: { pola: 'jalan', duty: 0.62, langkah: 0.5, angkat: 0.1, bob: 0.012, angguk: 0.02, oleng: 0.02, angguk0: -0.12, lipat: [1.1, 0.7], tapak: true },
    gerak: (t, dt, { kepala, fase }) => { kepala.rotation.y = sin(fase * TAU) * 0.06 },
  })
}

/* ---------- 2. MACAN TUTUL (badan ramping lebih rendah, keemasan dengan roset; bintik padat di kepala dan kaki; ekor panjang berujung putih; berlari) ---------- */
function macanTutul(r) {
  const m = bahanBulu({ dasar: '#D8A24E', punggung: '#C48A38', perut: '#F4EAD6', lebarPerut: 0.18, serat: 0.9, lukis: roset(150, 'roset') })
  const mKepala = bahanBulu({ dasar: '#D8A24E', serat: 0.7, lukis: gabung(petak('#F4EAD6', 0.6, 1, 0.25, 0.75, 4), totol('#21160E', 70, 1.5, 3.2, 'kepalaMT')) })
  const mKaki = bahanBulu({ dasar: '#DCA858', perut: '#F2E6D0', serat: 0.7, lukis: totol('#21160E', 120, 2, 4.5, 'kakiMT') })
  const mEkor = bahanBulu({ dasar: '#D8A24E', serat: 0.6, lukis: gabung(roset(30, 'ekorMT', [4, 7]), cincin('#21160E', 6, 0.12), petak('#F4EAD6', 0.94, 1, 0, 1, 1)) })
  return kucingBesar(r, {
    kx: 1.0, ky: 0.76, kw: 0.82, kwk: 0.92, kk: 0.84, ekorK: 1.35, m, mKepala, mKaki, mEkor, mMoncong: bahanBulu({ dasar: '#F4EAD8', serat: 0.5 }), iris: '#B8C050',
    // lari gallop putar: belakang kiri, belakang kanan, depan kiri, depan kanan; badan melambung dan menukik
    gaya: { pola: [0.52, 0.62, 0, 0.1], duty: 0.34, langkah: 0.52, angkat: 0.14, bob: 0, angguk: 0.05, oleng: 0.01, angguk0: -0.05, lipat: [1.4, 0.9], tapak: true,
      lambung: (f) => [0.05 * sin(TAU * (f - 0.2)) + 0.02, 0.09 * sin(TAU * (f - 0.05))] },
    gerak: (t, dt, { ekor, fase }) => { ekor.rotation.z = 0.25 + sin(fase * TAU) * 0.12 }, // ekor terangkat sebagai penyeimbang
  })
}

/* ---------- 3. SINGA (singa jantan: cokelat kekuningan polos, surai lebat cokelat tua mengelilingi kepala sampai dada, jumbai hitam di ujung ekor; berjalan gagah di sabana) ---------- */
function singa(r) {
  const m = bahanBulu({ dasar: '#C99A58', punggung: '#B8874A', perut: '#E8D2AC', lebarPerut: 0.22, serat: 1 })
  const mKepala = bahanBulu({ dasar: '#CDA060', serat: 0.7, lukis: petak('#EEDCBE', 0.6, 1, 0.25, 0.75, 4) })
  const mSurai = bahanBulu({ dasar: '#8A5826', punggung: '#6E4420', serat: 1.6, tonjol: 3, kasar: 1 })
  const warnaSurai = ['#7A4A20', '#9A6A30', '#5E3A18', '#B07A3A', '#6E4420']
  return kucingBesar(r, {
    m, mKepala, mKaki: m, mEkor: m, mMoncong: bahanBulu({ dasar: '#F0E2C8', serat: 0.5 }), iris: '#B88A2A',
    tambahKepala: (g) => {
      // surai: cangkang tebal di belakang wajah, helai-helai mencuat ke belakang
      const gs = loft([[-0.22, 0.0, 0.05, 0.05], [-0.17, 0.0, 0.2, 0.19, 0.24], [-0.07, -0.01, 0.235, 0.21, 0.28], [0.03, -0.02, 0.215, 0.19, 0.27], [0.09, -0.03, 0.15, 0.14, 0.2], [0.115, -0.03, 0.06, 0.06, 0.08]], { segU: 26, segV: 22 })
      g.add(jaring(gs, mSurai))
      g.add(rumbai(jumbaiDi(gs, { n: 260, u: [0.12, 0.92], condong: [-0.7, -0.15, 0], warna: warnaSurai, seed: 'surai', s: [0.7, 1.3], tanam: 0.02 }), { r: 0.028, panjang: 0.12 }))
    },
    tambah: ({ tubuh, badan }) => {
      // surai leher dan dada menjuntai
      tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 220, u: [0.8, 0.98], condong: [-0.3, -0.7, 0], warna: warnaSurai, seed: 'dada', s: [0.8, 1.4], tanam: 0.015 }), { r: 0.03, panjang: 0.15 }))
    },
    ujungEkor: (e, p) => e.add(rumbai(Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * TAU; return { p: [p[0], p[1], 0], d: [-0.3 + cos(a) * 0.5, 0.6, sin(a) * 0.6], s: 0.8 + (i % 3) * 0.2, c: i % 2 ? '#2A1C12' : '#3E2A1A' } }), { r: 0.025, panjang: 0.09 })),
    gaya: { pola: 'jalan', duty: 0.62, langkah: 0.48, angkat: 0.09, bob: 0.012, angguk: 0.025, oleng: 0.02, angguk0: -0.02, lipat: [1.1, 0.7], tapak: true },
    gerak: (t, dt, { kepala, fase }) => { kepala.rotation.y = sin(fase * TAU) * 0.05 },
  })
}

/* ---------- 4. KUCING (kucing kampung belang oranye: kepala bulat, telinga tegak runcing, mata hijau berpupil celah, kaki ramping berkaus putih,
   ekor tegak melengkung; berjalan lentur lalu mengendap merendah) ---------- */
function kucing(r) {
  const m = bahanBulu({ dasar: '#E39340', punggung: '#C8742C', perut: '#FAF0E2', lebarPerut: 0.2, serat: 0.8, lukis: loreng('#B25E24', 18, { seed: 'kucing', panjang: [0.16, 0.3], lebar: [4, 8] }) })
  const mKepala = bahanBulu({ dasar: '#E39340', serat: 0.6, lukis: gabung(petak('#FAF0E2', 0.62, 1, 0.24, 0.76, 4), loreng('#B25E24', 5, { seed: 'M', panjang: [0.06, 0.1], lebar: [2, 3], miring: 4, dari: 0.25, sampai: 0.55 })) })
  const mKaki = bahanBulu({ dasar: '#E39340', serat: 0.6, lukis: gabung(cincin('rgba(178,94,36,0.3)', 4, 0.3), petak('#FAF0E2', 0.8, 1, 0, 1, 2)) })
  const mPutih = bahanBulu({ dasar: '#FAF2E6', serat: 0.5 })
  const mEkor = bahanBulu({ dasar: '#E39340', serat: 0.7, lukis: cincin('#B25E24', 8, 0.4) })
  // mengendap: 0 = berdiri, 1 = merendah penuh (siklus 10 detik: jalan 4, mengendap pelan 3, diam mengintai 1.5, bangkit)
  const endap = (t) => { const s = t % 10; return s < 4 ? 0 : s < 4.6 ? halus((s - 4) / 0.6) : s < 8.5 ? 1 : 1 - halus((s - 8.5) / 0.8) }
  const ekor = [[0, 0], [-0.05, 0.04], [-0.08, 0.11], [-0.085, 0.19], [-0.07, 0.26], [-0.04, 0.31], [-0.01, 0.33]]
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.27, 0.27, 0.02, 0.02], [-0.25, 0.27, 0.062, 0.065, 0.07], [-0.2, 0.265, 0.082, 0.074, 0.084], [-0.1, 0.265, 0.08, 0.068, 0.072], [0.0, 0.27, 0.082, 0.07, 0.084], [0.09, 0.28, 0.08, 0.074, 0.092], [0.15, 0.29, 0.07, 0.068, 0.078], [0.2, 0.31, 0.055, 0.054, 0.055], [0.235, 0.34, 0.044, 0.044, 0.044], [0.25, 0.355, 0.02, 0.02]],
    kepala: {
      pivot: [0.245, 0.365, 0], m: mKepala,
      // kepala bulat sepanjang lebarnya, moncong sangat pendek: dahi turun hampir tegak ke hidung kecil
      potongan: [[-0.06, 0, 0.068, 0.068, 0.064], [-0.01, 0.008, 0.086, 0.082, 0.075], [0.04, 0.004, 0.086, 0.076, 0.072], [0.075, -0.01, 0.066, 0.055, 0.06], [0.098, -0.02, 0.046, 0.036, 0.045], [0.112, -0.025, 0.03, 0.024, 0.03], [0.118, -0.027, 0.012, 0.012]],
      tambah: (kg) => wajahKucing(kg, { hidung: [0.115, -0.012, 0], rH: 0.012, bantal: [0.104, -0.034, 0.019], rB: 0.02, dagu: [0.093, -0.056, 0], rD: 0.015, mata: [0.062, 0.022, 0.056], rM: 0.022, iris: '#9CC23A', celah: true, kelopak: '#3A2A1E', serong: 0.55, warnaHidung: '#D98A86', mMoncong: mPutih, mTel: mKepala, mTelDalam: kulit('#F0B8A8'), tel: { panjang: 0.095, lebar: 0.062, tebal: 0.009, runcing: 1.25, p: [-0.015, 0.06, 0.048], rx: 0.25, ry: -0.35, rz: -0.12 }, kumisP: [0.103, -0.033, 0.028], kumisL: 0.085, warnaKumis: '#E8E0D4' }),
    },
    ekor: { pivot: [-0.26, 0.28, 0], ayun: 0.3, ayunX: 0.12, buat: () => ekorTabung(ekor, 0.02, 0.013, mEkor) },
    kaki: {
      depan: { hip: [0.13, 0.24, 0.048], a: 0.11, b: 0.105, c: 0.035, ra: 0.042, rb: 0.026, rc: 0.02, rk: 0.019, psi0: 0.12, kaki: () => ({ g: grup(bola(0.024, mPutih, [0.009, -0.007, 0], [1.3, 0.6, 1.1])), tinggi: 0.013 }) },
      belakang: { hip: [-0.18, 0.25, 0.052], a: 0.12, b: 0.11, c: 0.065, ra: 0.06, rb: 0.028, rc: 0.02, rk: 0.019, psi0: 0.35, kaki: () => ({ g: grup(bola(0.024, mPutih, [0.009, -0.007, 0], [1.35, 0.6, 1.1])), tinggi: 0.013 }) },
    },
    gaya: { pola: 'jalan', duty: 0.6, langkah: 0.13, angkat: 0.03, bob: 0.004, angguk: 0.015, oleng: 0.015, angguk0: 0.05, lipat: [1.1, 0.7], tapak: true, tekan: (t) => endap(t) * 0.075 },
    kecepatan: (t) => { const s = t % 10; return r.laju * (s < 4 ? 1 : s < 7.5 ? 0.35 : s < 8.5 ? 0 : 0.35) },
    gerak: (t, dt, { kepala, ekor: e }) => {
      const c = endap(t)
      kepala.rotation.z += -0.22 * c // kepala menjulur rendah saat mengendap
      e.rotation.z = -0.9 * c + sin(t * 1.3) * 0.08 // ekor turun mendatar saat mengendap
      if (c > 0.9) e.rotation.y += sin(t * 14) * 0.08 // ujung ekor bergetar mengintai
    },
  })
}

/* ---------- 5. PANDA (badan bulat putih, kaki, bahu, telinga dan lingkar mata hitam; berjalan berat lalu duduk makan bambu) ---------- */
// pose buatan tangan dicampur dengan pose jalan menurut bobot w (0..1): badan diputar a pada titik (px, py) lalu titik itu ke (tx, ty)
function pose(ctx, w, p) {
  const { tubuh, kaki, kepala } = ctx
  tubuh.position.x = 0
  if (w <= 0.001) return
  if (p.badan) {
    const [a, px, py, tx, ty] = p.badan, ca = cos(a), sa = sin(a)
    tubuh.rotation.z = lerp(tubuh.rotation.z, a, w)
    tubuh.position.x = lerp(0, tx - (px * ca - py * sa), w)
    tubuh.position.y = lerp(tubuh.position.y, ty - (px * sa + py * ca), w)
    tubuh.rotation.x *= 1 - w
  }
  p.kaki?.forEach((q, i) => { if (q) ['pangkal', 's1', 's2', 's3'].forEach((k, j) => { if (q[j] != null) kaki[i][k].rotation.z = lerp(kaki[i][k].rotation.z, q[j], w) }) })
  if (p.kepala != null) kepala.rotation.z = lerp(kepala.rotation.z, p.kepala, w)
}
// batang bambu berdaun
function bambu(tinggi, r, m, mDaunB, nDaun = 3, rnd = Math.random) {
  const g = grup()
  const ruasN = Math.max(2, Math.round(tinggi / (r * 9)))
  for (let i = 0; i < ruasN; i++) { const h = tinggi / ruasN; g.add(tabung(r, r * 1.05, h * 0.97, m, [0, h * (i + 0.5), 0], null, 8)); g.add(tabung(r * 1.18, r * 1.18, r * 0.5, m, [0, h * (i + 1), 0], null, 8)) }
  for (let i = 0; i < nDaun; i++) { const y = tinggi * (0.55 + 0.45 * rnd()), a = rnd() * TAU; const d = kerucut(r * 1.6, r * 9, mDaunB, [cos(a) * r * 4, y, sin(a) * r * 4], [cos(a) * 1.2, 0, -sin(a) * 1.2], 4); d.scale.z = 0.25; g.add(d) }
  return g
}
function panda(r) {
  const mPutih = bahanBulu({ dasar: '#F1EFE8', punggung: '#E6E2D8', perut: '#E8E4DA', serat: 1.2, tonjol: 1.6, lukis: petak('#1C1A1A', 0.66, 0.84, -0.1, 1.1, 5) }) // pita hitam melingkari bahu
  const mHitam = bahanBulu({ dasar: '#1E1C1C', serat: 1, tonjol: 1.6 })
  const mKepala = bahanBulu({ dasar: '#F4F2EC', serat: 0.8 })
  const mBambu = kulit('#7DAA3A', 0.6), mDaunB = mDaun('#5E9A34')
  const batang = bambu(0.75, 0.026, mBambu, mDaunB, 4, acak('bambuP'))
  const siklus = 13, jalan = 5.5
  const duduk = (t) => { const s = t % siklus; return s < jalan + 0.4 ? 0 : s < jalan + 1.6 ? halus((s - jalan - 0.4) / 1.2) : s < siklus - 1.2 ? 1 : 1 - halus((s - siklus + 1.2) / 1.2) }
  return berkaki4(r, {
    m: mPutih, mKaki: mHitam,
    badan: [[-0.78, 0.74, 0.03, 0.03], [-0.75, 0.76, 0.22, 0.22, 0.22], [-0.62, 0.79, 0.32, 0.3, 0.3], [-0.38, 0.81, 0.36, 0.32, 0.33], [-0.1, 0.82, 0.37, 0.33, 0.34], [0.15, 0.83, 0.35, 0.33, 0.33], [0.35, 0.83, 0.3, 0.3, 0.29], [0.5, 0.8, 0.22, 0.23, 0.22], [0.6, 0.78, 0.16, 0.17, 0.17], [0.66, 0.78, 0.06, 0.06]],
    kepala: {
      pivot: [0.6, 0.84, 0], m: mKepala,
      potongan: [[-0.12, 0.02, 0.2, 0.2, 0.18], [0.0, 0.03, 0.23, 0.22, 0.2], [0.12, 0.01, 0.2, 0.18, 0.17], [0.22, -0.04, 0.12, 0.1, 0.11], [0.29, -0.07, 0.085, 0.07, 0.075], [0.33, -0.08, 0.05, 0.05, 0.045], [0.345, -0.08, 0.02, 0.02]],
      tambah: (kg) => {
        kg.add(bola(0.035, bahan('#141212', { kasar: 0.25 }), [0.335, -0.06, 0], [0.7, 0.6, 1.2])) // hidung
        for (const s of [1, -1]) {
          const lm = bola(0.06, mHitam, [0.195, 0.035, s * 0.135], [1.15, 0.8, 0.45]); lm.rotation.set(s * 0.5, -s * 0.55, 0.45); kg.add(lm) // lingkar mata miring
          const t = telinga({ panjang: 0.11, lebar: 0.1, tebal: 0.03, m: mHitam, bulat: true }); t.position.set(-0.05, 0.17, s * 0.15); t.rotation.set(s * 0.45, 0, -0.15); kg.add(t)
        }
        kg.add(...duaMata(0.016, 0.225, 0.045, 0.145, { iris: '#140E0A', serong: 0.8 }))
      },
    },
    ekor: { pivot: [-0.77, 0.8, 0], ayun: 0.05, buat: () => bola(0.06, mPutih, [-0.02, 0, 0], [1.1, 0.8, 0.9]) },
    kaki: {
      depan: { hip: [0.3, 0.74, 0.2], a: 0.36, b: 0.33, ra: 0.17, rb: 0.12, rk: 0.11, tekuk: -1, kaki: () => telapak({ panjang: 0.18, lebar: 0.11, tebal: 0.06, m: mHitam, cakar: '#3A3632', pCakar: 0.04, mundur: 0.35 }) },
      belakang: { hip: [-0.55, 0.76, 0.2], a: 0.38, b: 0.33, ra: 0.2, rb: 0.12, rk: 0.1, kaki: () => telapak({ panjang: 0.22, lebar: 0.11, tebal: 0.06, m: mHitam, cakar: '#3A3632', pCakar: 0.035, mundur: 0.5 }) },
    },
    gaya: { pola: 'jalan', duty: 0.68, langkah: 0.42, angkat: 0.08, bob: 0.02, angguk: 0.04, oleng: 0.05, angguk0: -0.1, tapak: true },
    kecepatan: (t) => (t % siklus < jalan ? r.laju : 0),
    tambah: ({ kaki }) => { batang.position.set(0.04, -0.02, -0.06); batang.rotation.set(0.2, 0, -0.5); kaki[0].s3.add(batang) },
    gerak: (t, dt, ctx) => {
      const w = duduk(t), kunyah = sin(t * 7)
      ctx.kepala.rotation.y = sin(ctx.fase * TAU) * 0.1 * (1 - w)
      batang.scale.setScalar(Math.max(0.001, halus((w - 0.4) / 0.4)))
      // duduk bersandar pada pantat: kaki belakang terjulur ke depan, tangan kiri membawa bambu ke mulut
      pose(ctx, w, {
        badan: [1.05, -0.74, 0.52, -0.5, 0.1],
        kaki: [[-0.35 + kunyah * 0.06, 2.0 + kunyah * 0.1, null, 0.3], [-0.85, 0.9, null, 0.6], [0.3, -0.35, null, 0.5], [0.45, -0.3, null, 0.5]],
        kepala: -0.75 + kunyah * 0.04,
      })
    },
  })
}

/* ---------- 6. BERUANG KUTUB (putih krem, leher panjang, kepala kecil memanjang berhidung hitam, telinga kecil, telapak sangat besar; berjalan di es) ---------- */
function beruangKutub(r) {
  const m = bahanBulu({ dasar: '#EEE4CA', punggung: '#E2D6B8', perut: '#E4D8BE', serat: 1.4, tonjol: 1.8 })
  const mKaki = bahanBulu({ dasar: '#E8DCC2', serat: 1.2, tonjol: 1.8 })
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.88, 0.88, 0.03, 0.03], [-0.85, 0.9, 0.2, 0.2, 0.22], [-0.72, 0.92, 0.29, 0.27, 0.3], [-0.48, 0.92, 0.33, 0.29, 0.33], [-0.2, 0.9, 0.33, 0.28, 0.32], [0.08, 0.88, 0.31, 0.28, 0.31], [0.3, 0.87, 0.27, 0.26, 0.27], [0.48, 0.85, 0.2, 0.2, 0.21], [0.62, 0.85, 0.15, 0.15, 0.16], [0.75, 0.86, 0.12, 0.12, 0.12], [0.83, 0.87, 0.05, 0.05]],
    kepala: {
      pivot: [0.79, 0.85, 0],
      // kepala kecil dibanding tubuh, garis dahi ke hidung lurus sedikit cembung (hidung romawi), moncong tebal tidak meruncing tajam
      potongan: [[-0.06, 0.01, 0.1, 0.11, 0.1], [0.04, 0.02, 0.11, 0.105, 0.1], [0.12, 0.005, 0.095, 0.1, 0.09], [0.2, -0.02, 0.075, 0.09, 0.075], [0.27, -0.04, 0.062, 0.075, 0.062], [0.31, -0.05, 0.052, 0.06, 0.052], [0.33, -0.053, 0.025, 0.025]],
      tambah: (kg) => {
        kg.add(bola(0.035, bahan('#121010', { kasar: 0.2 }), [0.323, -0.035, 0], [0.75, 0.75, 1.15])) // hidung hitam
        for (const s of [1, -1]) { const b = bola(0.045, kulit('#2A2422'), [0.27, -0.083, s * 0.043], [1, 0.1, 0.22]); b.rotation.z = -0.22; kg.add(b) } // bibir hitam di kedua sisi
        kg.add(...duaMata(0.016, 0.11, 0.045, 0.078, { iris: '#100C0A', serong: 0.6 }))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.055, lebar: 0.055, tebal: 0.014, m, mDalam: kulit('#8A8070'), bulat: true }); t.position.set(-0.03, 0.1, s * 0.085); t.rotation.set(s * 0.6, 0, -0.3); kg.add(t) }
      },
    },
    ekor: { pivot: [-0.87, 0.92, 0], ayun: 0.08, buat: () => bola(0.05, m, [-0.02, 0, 0], [1.2, 0.8, 0.9]) },
    kaki: {
      depan: { hip: [0.3, 0.8, 0.2], a: 0.4, b: 0.36, ra: 0.16, rb: 0.11, rk: 0.1, kaki: () => telapak({ panjang: 0.25, lebar: 0.13, tebal: 0.06, m: mKaki, cakar: '#2A2622', pCakar: 0.04, mundur: 0.35 }) },
      belakang: { hip: [-0.65, 0.84, 0.2], a: 0.42, b: 0.38, ra: 0.2, rb: 0.11, rk: 0.1, kaki: () => telapak({ panjang: 0.27, lebar: 0.13, tebal: 0.06, m: mKaki, cakar: '#2A2622', pCakar: 0.035, mundur: 0.5 }) },
    },
    gaya: { pola: 'jalan', duty: 0.66, langkah: 0.5, angkat: 0.1, bob: 0.02, angguk: 0.05, oleng: 0.04, angguk0: -0.05, tapak: true },
    tambah: ({ tubuh, badan }) => tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 120, u: [0.15, 0.85], v: [0.42, 0.58], condong: [0, -1, 0], warna: ['#ECE4D0', '#E0D6C0'], seed: 'perutBK', s: [0.8, 1.2] }), { r: 0.03, panjang: 0.07 })), // bulu perut menjuntai
    gerak: (t, dt, { kepala, fase }) => { kepala.rotation.y = sin(fase * TAU) * 0.16 }, // kepala berayun pelan
  })
}

/* ---------- 7. TIKUS (tikus rumah: abu-abu kecokelatan, telinga bulat besar tipis, moncong runcing merah muda berkumis panjang, mata manik hitam,
   ekor panjang telanjang bercincin; berlari cepat lalu berhenti mengendus) ---------- */
function tikus(r) {
  const m = bahanBulu({ dasar: '#8C857C', punggung: '#756E66', perut: '#DCD4CA', lebarPerut: 0.22, serat: 1 })
  const mPink = kulit('#E8A8A0', 0.55)
  const mEkor = bahanBulu({ dasar: '#D9A49A', serat: 0.2, kasar: 0.6, lukis: cincin('rgba(150,90,84,0.45)', 40, 0.3) })
  const kuping = []
  const siklus = 4.2, lari = 1.6
  return berkaki4(r, {
    m,
    badan: [[-0.12, 0.068, 0.01, 0.01], [-0.11, 0.073, 0.04, 0.04, 0.034], [-0.07, 0.083, 0.054, 0.055, 0.045], [-0.02, 0.086, 0.054, 0.054, 0.045], [0.03, 0.081, 0.045, 0.045, 0.04], [0.07, 0.076, 0.034, 0.034, 0.032], [0.095, 0.074, 0.02, 0.02]],
    kepala: {
      pivot: [0.09, 0.078, 0],
      potongan: [[-0.03, 0, 0.03, 0.03, 0.028], [0.0, 0.004, 0.035, 0.032, 0.028], [0.035, -0.004, 0.026, 0.022, 0.02], [0.06, -0.012, 0.015, 0.013, 0.012], [0.075, -0.016, 0.007, 0.007, 0.006], [0.08, -0.017, 0.003, 0.003]],
      tambah: (kg) => {
        kg.add(bola(0.006, mPink, [0.079, -0.015, 0]))
        kg.add(...duaMata(0.0085, 0.024, 0.012, 0.024, { iris: '#060404', serong: 0.95 }))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.045, lebar: 0.042, tebal: 0.003, m, mDalam: mPink, bulat: true }); t.position.set(-0.01, 0.024, s * 0.02); t.rotation.set(s * 0.55, s * -0.2, -0.2); kuping.push(t); kg.add(t) }
        const k = kumis([0.072, -0.015, 0.008], 0.055, '#3A3430', 4); k.name = 'kumis'; kg.add(k)
      },
    },
    ekor: { pivot: [-0.115, 0.068, 0], ayun: 0.25, buat: () => ekorTabung([[0, 0], [-0.06, -0.035], [-0.13, -0.055], [-0.2, -0.058], [-0.26, -0.05], [-0.31, -0.03], [-0.34, -0.012]], 0.008, 0.0022, mEkor, 40) },
    kaki: {
      depan: { hip: [0.05, 0.05, 0.026], a: 0.03, b: 0.028, ra: 0.012, rb: 0.008, rk: 0.007, kaki: () => telapak({ panjang: 0.018, lebar: 0.011, tebal: 0.005, m: mPink, cakar: '#E8D0C8', nCakar: 4, pCakar: 0.004 }) },
      belakang: { hip: [-0.08, 0.052, 0.03], a: 0.035, b: 0.032, c: 0.03, psi0: 1.0, ra: 0.022, rb: 0.009, rc: 0.007, rk: 0.006, kaki: () => telapak({ panjang: 0.026, lebar: 0.012, tebal: 0.005, m: mPink, cakar: '#E8D0C8', nCakar: 5, pCakar: 0.004, mundur: 0.3 }) },
    },
    gaya: { pola: 'trot', duty: 0.45, langkah: 0.055, angkat: 0.014, bob: 0.003, angguk: 0.04, oleng: 0.01, lipat: [0.9, 0.6], tapak: true, miring: (t, g) => 0.16 * (1 - g) },
    kecepatan: (t) => (t % siklus < lari ? r.laju : 0),
    gerak: (t, dt, { kepala, gerakan }) => {
      const d = 1 - gerakan
      kepala.rotation.z += (0.12 + sin(t * 3) * 0.12) * d - 0.16 * d // mendongak mengendus ke kiri-kanan
      kepala.rotation.y = sin(t * 2.3) * 0.35 * d
      kepala.scale.x = 1 + sin(t * 40) * 0.015 * d // hidung kembang kempis
      kuping.forEach((k, i) => { k.rotation.z = -0.2 + sin(t * 4 + i) * 0.15 * d })
    },
  })
}

/* ---------- 8. LUAK (luak/badger: badan pendek lebar rendah, punggung abu-abu berbintik, perut dan kaki hitam, kepala putih bergaris hitam melewati mata,
   telinga kecil berujung putih, cakar depan panjang untuk menggali; berjalan bergoyang lalu menggali) ---------- */
function luak(r) {
  const m = bahanBulu({ dasar: '#8C8A86', punggung: '#9E9C98', perut: '#242220', lebarPerut: 0.26, serat: 1.6, tonjol: 2, lukis: (x, w, h) => { const rnd = acak('luak'); for (let i = 0; i < 900; i++) { x.strokeStyle = rnd() > 0.5 ? 'rgba(240,238,232,0.35)' : 'rgba(20,20,20,0.3)'; x.lineWidth = 1.5; const px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 7, py + (rnd() - 0.5) * 3); x.stroke() } } })
  const mKepala = bahanBulu({ dasar: '#F2F0EA', serat: 0.6, lukis: gabung(petak('#161414', 0.12, 1.02, 0.1, 0.24, 2), petak('#161414', 0.12, 1.02, 0.76, 0.9, 2), petak('#2A2826', 0.0, 0.7, 0.38, 0.62, 3)) })
  const mHitam = bahanBulu({ dasar: '#1E1C1A', serat: 1 })
  const siklus = 8, jalan = 4.6
  const gali = (t) => { const s = t % siklus; return s < jalan + 0.4 ? 0 : s < jalan + 1 ? halus((s - jalan - 0.4) / 0.6) : s < siklus - 0.5 ? 1 : 1 - halus((s - siklus + 0.5) / 0.5) }
  const tanahGali = bola(0.06, kulit('#6A5034', 1), [0.5, 0.0, 0], [1.4, 0.4, 1.2])
  return berkaki4(r, {
    m, mKaki: mHitam,
    badan: [[-0.42, 0.28, 0.03, 0.03], [-0.4, 0.29, 0.13, 0.11, 0.12], [-0.32, 0.3, 0.19, 0.14, 0.15], [-0.15, 0.31, 0.21, 0.15, 0.16], [0.02, 0.31, 0.2, 0.15, 0.16], [0.16, 0.29, 0.17, 0.14, 0.15], [0.26, 0.26, 0.13, 0.11, 0.12], [0.32, 0.24, 0.08, 0.08], [0.35, 0.235, 0.03, 0.03]],
    kepala: {
      pivot: [0.32, 0.24, 0], m: mKepala,
      potongan: [[-0.05, 0.01, 0.08, 0.075, 0.07], [0.03, 0.01, 0.085, 0.07, 0.065], [0.1, -0.005, 0.06, 0.05, 0.05], [0.17, -0.02, 0.035, 0.03, 0.03], [0.21, -0.028, 0.022, 0.02, 0.02], [0.225, -0.03, 0.01, 0.01]],
      tambah: (kg) => {
        kg.add(bola(0.02, bahan('#121010', { kasar: 0.3 }), [0.22, -0.024, 0], [0.8, 0.8, 1.2]))
        kg.add(...duaMata(0.011, 0.088, 0.02, 0.05, { iris: '#0A0606', serong: 0.8 }))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.032, lebar: 0.036, tebal: 0.008, m: mHitam, mDalam: kulit('#F2F0EA'), bulat: true }); t.position.set(-0.03, 0.06, s * 0.068); t.rotation.set(s * 0.7, 0, -0.3); kg.add(t) }
      },
    },
    ekor: { pivot: [-0.41, 0.3, 0], ayun: 0.2, buat: () => grup(ekorTabung([[0, 0], [-0.05, 0.01], [-0.1, -0.01]], 0.03, 0.015, m), rumbai(Array.from({ length: 18 }, (_, i) => ({ p: [-0.05 - (i % 6) * 0.01, 0, 0], d: [-1, (i % 3 - 1) * 0.5, (i % 2 - 0.5) * 0.8], c: i % 2 ? '#B8B6B0' : '#8C8A86' })), { r: 0.012, panjang: 0.07 })) },
    kaki: {
      depan: { hip: [0.18, 0.21, 0.12], a: 0.1, b: 0.095, ra: 0.055, rb: 0.04, rk: 0.035, kaki: () => telapak({ panjang: 0.08, lebar: 0.045, tebal: 0.025, m: mHitam, cakar: '#D8D0C0', pCakar: 0.045 }) },
      belakang: { hip: [-0.28, 0.22, 0.13], a: 0.11, b: 0.095, ra: 0.07, rb: 0.04, rk: 0.035, kaki: () => telapak({ panjang: 0.09, lebar: 0.045, tebal: 0.025, m: mHitam, cakar: '#B8B0A0', pCakar: 0.025, mundur: 0.45 }) },
    },
    gaya: { pola: 'jalan', duty: 0.66, langkah: 0.15, angkat: 0.04, bob: 0.006, angguk: 0.04, oleng: 0.06, angguk0: -0.08, tapak: true },
    kecepatan: (t) => (t % siklus < jalan ? r.laju : 0),
    tambah: ({ tubuh }) => tubuh.add(tanahGali),
    gerak: (t, dt, { kepala, kaki }) => {
      const w = gali(t)
      kepala.rotation.z += -0.4 * w + sin(t * 9) * 0.05 * w // moncong menyuruk ke tanah
      for (let i = 0; i < 2; i++) { const g = sin(t * 11 + i * PI); kaki[i].pangkal.rotation.z += (0.35 + 0.3 * g) * w; kaki[i].s1.rotation.z += -0.6 * Math.max(0, g) * w } // cakar depan mengais bergantian
      tanahGali.scale.set(1.4 * (0.2 + w), 0.4 * (0.2 + w * (1 + sin(t * 11) * 0.15)), 1.2 * (0.2 + w))
      tanahGali.visible = w > 0.05
    },
  })
}

/* ---------- 9. BEVER (berang-berang bever: cokelat mengkilap, punggung membungkuk, kepala bulat, gigi seri oranye, ekor pipih lebar bersisik,
   kaki belakang berselaput; berjalan bergoyang lalu mengerat ranting) ---------- */
function bever(r) {
  const m = bahanBulu({ dasar: '#6E4A2C', punggung: '#5A3A22', perut: '#8A6444', serat: 1.3, tonjol: 1.4, kasar: 0.6 })
  const mHitam = kulit('#2A2422', 0.6)
  const mSisik = bahanBulu({ dasar: '#3A3634', serat: 0.1, tonjol: 3, kasar: 0.55, lukis: (x, w, h) => { x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 2; for (let i = -h; i < w; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke() } } })
  const ranting = grup(tabung(0.012, 0.012, 0.28, kulit('#B89A6A', 0.8), [0, 0, 0], [PI / 2, 0, 0], 8), tabung(0.0125, 0.0125, 0.05, kulit('#F0DCB0', 0.8), [0, 0, 0.02], [PI / 2, 0, 0], 8)) // ranting dikupas
  const siklus = 9, jalan = 4
  const kerat = (t) => { const s = t % siklus; return s < jalan + 0.5 ? 0 : s < jalan + 1.2 ? halus((s - jalan - 0.5) / 0.7) : s < siklus - 0.6 ? 1 : 1 - halus((s - siklus + 0.6) / 0.6) }
  // kaki belakang berselaput: lembaran hitam melebar
  const selaput = () => { const g = grup(jaring(loft([[-0.02, 0, 0.02, 0.008], [0.03, -0.004, 0.035, 0.007], [0.07, -0.006, 0.045, 0.005], [0.09, -0.007, 0.04, 0.004], [0.1, -0.007, 0.01, 0.003]], { segU: 12, segV: 10 }), mHitam)); return { g, tinggi: 0.01 } }
  return berkaki4(r, {
    m, mKaki: m,
    badan: [[-0.4, 0.22, 0.03, 0.03], [-0.38, 0.23, 0.16, 0.15, 0.15], [-0.28, 0.27, 0.23, 0.22, 0.2], [-0.12, 0.3, 0.24, 0.24, 0.22], [0.04, 0.29, 0.21, 0.21, 0.2], [0.16, 0.26, 0.16, 0.16, 0.16], [0.24, 0.24, 0.12, 0.12, 0.12], [0.28, 0.235, 0.06, 0.06]],
    kepala: {
      pivot: [0.25, 0.25, 0],
      potongan: skala([[-0.06, 0, 0.1, 0.1, 0.09], [0.03, 0.005, 0.105, 0.095, 0.085], [0.1, -0.01, 0.085, 0.075, 0.07], [0.16, -0.03, 0.06, 0.05, 0.05], [0.19, -0.04, 0.045, 0.035, 0.04], [0.2, -0.045, 0.02, 0.02]], 1.25, 1.25, 1.25),
      tambah: (kepala) => {
        const kg = grup(); kg.scale.setScalar(1.25); kepala.add(kg)
        kg.add(bola(0.022, bahan('#1A1414', { kasar: 0.3 }), [0.195, -0.025, 0], [0.7, 0.7, 1.2]))
        for (const s of [1, -1]) kg.add(kotak(0.012, 0.038, 0.014, bahan('#E8782A', { kasar: 0.35 }), [0.18, -0.083, s * 0.008], [0, 0, 0.15], 0.004)) // gigi seri oranye
        kg.add(...duaMata(0.012, 0.075, 0.035, 0.07, { iris: '#0A0606', serong: 0.85 }))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.03, lebar: 0.032, tebal: 0.008, m, bulat: true }); t.position.set(-0.03, 0.08, s * 0.07); t.rotation.set(s * 0.7, 0, -0.3); kg.add(t) }
        kg.add(kumis([0.17, -0.04, 0.03], 0.07, '#E8E0D0', 3))
        ranting.position.set(0.17, -0.075, 0); kg.add(ranting)
      },
    },
    ekor: { pivot: [-0.38, 0.19, 0], ayun: 0.18, buat: () => jaring(loft([[0, 0, 0.035, 0.03], [-0.05, -0.03, 0.06, 0.025], [-0.12, -0.06, 0.1, 0.02], [-0.22, -0.08, 0.115, 0.018], [-0.3, -0.09, 0.095, 0.016], [-0.34, -0.092, 0.055, 0.014], [-0.36, -0.093, 0.015, 0.01]], { segU: 24, segV: 14 }), mSisik) },
    kaki: {
      depan: { hip: [0.14, 0.14, 0.12], a: 0.07, b: 0.068, ra: 0.05, rb: 0.035, rk: 0.03, kaki: () => telapak({ panjang: 0.05, lebar: 0.035, tebal: 0.018, m: mHitam, cakar: '#2A2420', pCakar: 0.015 }) },
      belakang: { hip: [-0.24, 0.16, 0.15], a: 0.08, b: 0.075, ra: 0.085, rb: 0.04, rk: 0.03, kaki: selaput },
    },
    gaya: { pola: 'jalan', duty: 0.7, langkah: 0.12, angkat: 0.035, bob: 0.008, angguk: 0.04, oleng: 0.07, angguk0: -0.05, tapak: true },
    kecepatan: (t) => (t % siklus < jalan ? r.laju : 0),
    gerak: (t, dt, { kepala, ekor }) => {
      const w = kerat(t)
      ranting.scale.setScalar(Math.max(0.001, w)); ranting.rotation.z = t * 1.5 // ranting diputar sambil dikerat
      kepala.rotation.z += -0.12 * w + sin(t * 22) * 0.03 * w // rahang mengerat cepat
      kepala.rotation.y = sin(t * 0.9) * 0.15 * w
      ekor.rotation.z = -0.1 + sin(t * 1.2) * 0.05
    },
  })
}

/* ---------- 10. KANGURU (kanguru merah: kepala kecil berleher ramping, telinga panjang tegak, tangan kecil, paha besar dan telapak kaki panjang,
   ekor tebal panjang; melompat dengan dua kaki belakang bersamaan, lalu berdiri tegak bertumpu pada ekor) ---------- */
function kanguru(r) {
  const m = bahanBulu({ dasar: '#B46C3C', punggung: '#9C5A30', perut: '#EEDCC4', lebarPerut: 0.24, serat: 1 })
  const mKepala = bahanBulu({ dasar: '#B87244', serat: 0.7, lukis: petak('#E8D4BC', 0.55, 1, 0.3, 0.7, 4) })
  const mTangan = bahanBulu({ dasar: '#AC6838', serat: 0.8 })
  const siklus = 7, lompat = 4.2
  // condong badan: hampir datar saat melompat, tegak saat berdiri
  const condong = (t, g) => lerp(0.85, 0.12, g)
  const tangan = []
  return berkaki4(r, {
    m,
    badan: [[-0.25, 0.58, 0.03, 0.03], [-0.23, 0.58, 0.17, 0.18, 0.19], [-0.12, 0.6, 0.21, 0.21, 0.23], [0.02, 0.63, 0.18, 0.18, 0.2], [0.16, 0.66, 0.135, 0.135, 0.145], [0.28, 0.69, 0.1, 0.1, 0.105], [0.38, 0.72, 0.07, 0.07, 0.07], [0.46, 0.75, 0.05, 0.05], [0.49, 0.76, 0.02, 0.02]],
    kepala: {
      pivot: [0.46, 0.76, 0], m: mKepala,
      potongan: skala([[-0.05, 0.0, 0.05, 0.055, 0.05], [0.02, 0.01, 0.06, 0.06, 0.05], [0.08, 0.0, 0.05, 0.045, 0.04], [0.14, -0.015, 0.035, 0.032, 0.03], [0.19, -0.025, 0.025, 0.022, 0.022], [0.21, -0.028, 0.012, 0.012]], 1.15, 1.15, 1.15),
      tambah: (kg) => {
        kg.add(bola(0.016, bahan('#1A1414', { kasar: 0.3 }), [0.205, -0.02, 0], [0.7, 0.8, 1.3]))
        kg.add(...duaMata(0.013, 0.06, 0.025, 0.042, { iris: '#140C08', serong: 0.85, kelopak: '#3A2418' }))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.13, lebar: 0.055, tebal: 0.009, m: mKepala, mDalam: kulit('#E8CDB0'), runcing: 1.2 }); t.position.set(-0.015, 0.05, s * 0.03); t.rotation.set(s * 0.3, s * -0.4, -0.15); kg.add(t) }
        kg.add(kumis([0.19, -0.025, 0.015], 0.05, '#2A1A12', 3))
      },
    },
    ekor: { pivot: [-0.22, 0.57, 0], ayun: 0.06, buat: () => ekorTabung([[0, 0], [-0.15, -0.08], [-0.32, -0.2], [-0.5, -0.33], [-0.66, -0.42], [-0.8, -0.47]], 0.11, 0.028, m) },
    kaki: {
      // kaki depan bawaan tidak dipakai (disembunyikan); tangan kecil dibuat sendiri di dada
      depan: { hip: [0.3, 0.5, 0.06], a: 0.1, b: 0.1, ra: 0.02, rb: 0.02, rk: 0.02, kaki: () => ({ g: grup(), tinggi: 0 }) },
      belakang: { hip: [0, 0.55, 0.11], a: 0.27, b: 0.32, c: 0.26, psi0: 1.42, ra: 0.145, rb: 0.05, rc: 0.032, rk: 0.026, kaki: () => ({ g: grup(bola(0.03, mTangan, [0.025, -0.01, 0], [1.6, 0.5, 0.9])), tinggi: 0.016 }) },
    },
    gaya: { turun: false, pola: [0.5, 0.5, 0, 0.01], duty: 0.36, langkah: 0.48, angkat: 0.05, bob: 0, angguk: 0.03, oleng: 0, lipat: [0.3, 0.35], tapak: true, miring: condong,
      lambung: (f) => { const s = (f - 0.36) / 0.64; return s > 0 ? [0.13 * sin(PI * s), -0.12 * sin(TAU * s)] : [0, 0.08 * sin(PI * f / 0.36)] } },
    kecepatan: (t) => (t % siklus < lompat ? r.laju : 0),
    tambah: ({ tubuh, kaki }) => {
      kaki[0].pangkal.visible = kaki[1].pangkal.visible = false
      for (const L of kaki.slice(2)) L.pangkal.add(bola(0.14, mTangan, [0.035, -0.11, 0], [1.05, 1.35, 0.72])) // paha besar berotot
      for (const s of [1, -1]) {
        const lengan = poros([0.34, 0.62, s * 0.075], jaring(loft([[0, 0.01, 0.022, 0.022], [0, -0.05, 0.026, 0.026], [0, -0.1, 0.018, 0.018], [0, -0.11, 0.01, 0.01]].map(([x, y, w, h]) => ({ p: [x, y, 0], w, h })), { segU: 10, segV: 10, sisi: [0, 0, 1] }), mTangan))
        const bawah = poros([0, -0.1, 0], jaring(loft([[0, 0.01, 0.016, 0.016], [0, -0.05, 0.017, 0.017], [0, -0.1, 0.013, 0.013], [0.01, -0.12, 0.016, 0.01], [0.02, -0.13, 0.006, 0.006]].map(([x, y, w, h]) => ({ p: [x, y, 0], w, h })), { segU: 10, segV: 10, sisi: [0, 0, 1] }), mTangan))
        lengan.add(bawah); tubuh.add(lengan); tangan.push([lengan, bawah])
      }
    },
    gerak: (t, dt, { kepala, ekor, gerakan, fase }) => {
      const c = condong(t, gerakan)
      kepala.rotation.z = -c * 1.08 - 0.05 + sin(fase * TAU) * 0.05 * gerakan + sin(t * 1.3) * 0.05 * (1 - gerakan) // kepala tetap tegak
      kepala.rotation.y = sin(t * 0.8) * 0.4 * (1 - gerakan)
      ekor.rotation.z = lerp(-0.62, -0.12 + sin(fase * TAU + 1) * 0.12, gerakan) // berdiri: ekor menapak tanah; melompat: berayun menyeimbangkan
      tangan.forEach(([a, b], i) => { a.rotation.z = -c + 0.5 + sin(t * 2 + i) * 0.05; b.rotation.z = 0.9 }) // tangan terlipat di depan dada
    },
  })
}

/* ---------- SAPI: model Quaternius (Farm Animals) dengan klip jalan yang dipotong ke satu siklus ----------
   Penyebab jalannya tidak mulus: klip 'Armature|Walk' di FBX panjangnya 3,33 detik, padahal gerak langkahnya hanya 0-1,667 detik
   (40 bingkai). Kunci terakhir di 3,333 detik berpose sama dengan bingkai 40, jadi separuh klip sapi membeku diam sementara rumput
   terus bergeser (sapi meluncur), lalu tiba-tiba melangkah lagi. Selain itu laju 1,1 jauh di atas kecepatan telapak yang menapak (~0,6).
   Perbaikan: klip dicuplik ulang 0-40 bingkai (bingkai akhir = bingkai awal, diulang LoopRepeat), dan kecepatan tanah tiap saat
   diambil dari kecepatan telapak yang sedang menapak (dihitung sekali dari klipnya), jadi kaki tidak tergelincir. */
function cuplikSiklus(klip, T, fps = 24) {
  const n = Math.round(T * fps)
  const tracks = klip.tracks.map((tr) => {
    const ip = tr.createInterpolant(), s = tr.getValueSize()
    const times = new Float32Array(n + 1), values = new Float32Array((n + 1) * s)
    for (let i = 0; i <= n; i++) { times[i] = (i / fps); const v = ip.evaluate(i === n ? 0 : i / fps); values.set(v, i * s) } // bingkai akhir = bingkai awal: sambungan tanpa loncatan
    return new tr.constructor(tr.name, times, values)
  })
  return new THREE.AnimationClip(klip.name + ' siklus', n / fps, tracks)
}
// kecepatan telapak menapak sepanjang siklus (satuan model, arah ke belakang), dihaluskan
function profilTapak(obj, mixer, aksi, T, N = 48) {
  const kaki = ['FrontLowLegL_end', 'FrontLowLegR_end', 'BackLowLegL_end', 'BackLowLegR_end'].map((n) => obj.getObjectByName(n)).filter(Boolean)
  if (!kaki.length) return null
  const v = new THREE.Vector3(), inv = new THREE.Matrix4()
  const pos = []
  for (let i = 0; i <= N; i++) {
    aksi.time = (i / N) * T; mixer.update(0); obj.updateMatrixWorld(true); inv.copy(obj.matrixWorld).invert()
    pos.push(kaki.map((k) => k.getWorldPosition(v).applyMatrix4(inv).toArray()))
  }
  const ys = pos.flat().map((p) => p[1]), yMin = Math.min(...ys), ambang = yMin + 0.12 * (Math.max(...ys) - yMin)
  const mentah = []
  for (let i = 0; i < N; i++) {
    let jml = 0, n = 0
    kaki.forEach((_, j) => { const a = pos[i][j], b = pos[i + 1][j]; if (a[1] < ambang && b[1] < ambang) { jml += -(b[2] - a[2]) / (T / N); n++ } }) // maju = +Z lokal (diputar ke +X dunia)
    mentah.push(n ? jml / n : NaN)
  }
  const rata = mentah.filter((x) => !Number.isNaN(x)).reduce((a, b) => a + b, 0) / Math.max(1, mentah.filter((x) => !Number.isNaN(x)).length)
  const isi = mentah.map((x) => (Number.isNaN(x) ? rata : x))
  return isi.map((_, i) => { let s = 0; for (let d = -3; d <= 3; d++) s += isi[(i + d + N) % N]; return Math.max(0, s / 7) }) // rata-rata bergeser melingkar
}
const SIKLUS_SAPI = 40 / 24 // satu siklus langkah klip Walk: 40 bingkai pada 24 fps
function sapi() {
  const r = {
    fbx: 'quaternius/CowFarm', putar: Math.PI / 2, panggung: 'mamalia', dunia: peternakan(), laju: 0.6, kamera: 'serong',
    siap: kameraRendah({ kabut: ['#D8ECC8', 10, 40] }),
    tambah: (obj) => {
      const asli = THREE.AnimationClip.findByName(obj.userData.animasi ?? [], 'Armature|Walk')
      if (!asli) return
      const klip = cuplikSiklus(asli, SIKLUS_SAPI)
      const mixer = new THREE.AnimationMixer(obj), aksi = mixer.clipAction(klip)
      aksi.setLoop(THREE.LoopRepeat, Infinity); aksi.play()
      const prof = profilTapak(obj, mixer, aksi, SIKLUS_SAPI)
      aksi.time = 0; mixer.update(0)
      let t0 = null
      obj.userData.tick = (t) => {
        const dt = t0 == null ? 0 : Math.min(0.05, Math.max(0, t - t0)); t0 = t // t sudah diperlambat kalau pengguna minta gerak dikurangi
        mixer.update(dt)
        if (prof) { const f = (aksi.time / SIKLUS_SAPI) * prof.length, i = Math.floor(f) % prof.length; r.kecepatan = lerp(prof[i], prof[(i + 1) % prof.length], f - Math.floor(f)) * obj.scale.x }
      }
    },
  }
  return r
}

/* ---------- dunia baru ---------- */
// rumpun bambu
function rumpunBambu(rnd, k = 1) {
  const g = grup(), m = kulit(rnd() > 0.5 ? '#7FAE44' : '#6E9E3C', 0.7), md = mDaun('#4E8E34')
  for (let i = 0; i < 5; i++) { const b = bambu(3 + rnd() * 2.5, 0.05 + rnd() * 0.02, m, md, 6, rnd); b.position.set((rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 0.7); b.rotation.set((rnd() - 0.5) * 0.12, 0, (rnd() - 0.5) * 0.12); g.add(b) }
  g.scale.setScalar(k)
  return g
}
function hutanBambu() {
  return dunia({
    langit: ['#7AB4D8', '#DCEDE6', '#CFE2C4'],
    tanah: ['#6E8A3E', bintik(['#8A9A48', '#5E7A34', '#B8A860', '#7A6A3A'], 260, 3, 10, 'bambu'), 2.5],
    dekat: () => [...sebar(10, (rnd, i) => (i % 2 === 0 ? rumpunBambu(rnd, 0.9) : i % 4 === 1 ? batu(rnd, '#8A8A80') : rumpun(rnd, '#5E9A3E', 0.4, 9)), { zMin: -7, zMax: -1.6, depan: 2 }), hamparanRumput(['#7AA448', '#5E8A3A'], 450, 0.14)],
    jauh: () => grup(...lingkar(16, (rnd) => rumpunBambu(rnd, 1.3), 9, 16, -PI * 0.05, -PI * 1.25, 'bambujauh'), gunung('#7E9A86', -6, -30, 13, 8), gunung('#8EA896', 8, -28, 11, 7), gunung('#9AB4A2', -18, -24, 9, 6)),
  })
}
// lautan es kutub: salju dan es biru, bongkah es, laut gelap dengan es terapung, salju turun
function bongkahEs(rnd, k = 1) {
  const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), bahan(rnd() > 0.5 ? '#DDEEF8' : '#C8E2F2', { kasar: 0.25 }))
  b.scale.set((0.3 + rnd() * 0.5) * k, (0.2 + rnd() * 0.35) * k, (0.3 + rnd() * 0.4) * k); b.position.y = 0.05 * k; b.castShadow = true; b.receiveShadow = true
  return b
}
function esKutub() {
  return dunia({
    langit: ['#7EA8D2', '#E4EEF6', '#F0F4F8'],
    tanah: ['#E0EBF4', (x, w, h) => { bintik(['#D0E2EE', '#C6DCEA', '#FFFFFF', '#B8D4E6'], 260, 5, 18, 'es')(x, w, h); x.strokeStyle = 'rgba(150,190,215,0.5)'; x.lineWidth = 1.5; const rnd = acak('retak'); for (let i = 0; i < 30; i++) { let px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 4; j++) { px += (rnd() - 0.5) * 50; py += (rnd() - 0.5) * 50; x.lineTo(px, py) } x.stroke() } }, 3],
    dekat: () => sebar(10, (rnd, i) => (i % 3 === 2 ? rumpun(rnd, '#FFFFFF', 0.12, 6) : bongkahEs(rnd, 1 + (i % 2))), { zMin: -8, zMax: -1.8, depan: 2 }),
    jauh: () => {
      const g = grup()
      const laut = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), bahan('#2E5A78', { kasar: 0.15 })); laut.rotation.x = -PI / 2; laut.position.set(0, 0.02, -26); g.add(laut)
      const rnd = acak('esapung')
      for (let i = 0; i < 12; i++) { const a = -PI * 0.1 - (i / 12) * PI * 1.05, d = 13 + rnd() * 8; const e = tabung(1 + rnd() * 1.5, 1.2 + rnd() * 1.5, 0.3, bahan('#E6F2FA', { kasar: 0.3 }), [cos(a) * d, 0.1, sin(a) * d], null, 7); e.castShadow = false; g.add(e) }
      g.add(gunung('#DCE8F2', -8, -34, 12, 10, true), gunung('#E8F0F6', 10, -32, 9, 8, true))
      return g
    },
    tambah: (g) => {
      const rnd = acak('saljuKutub')
      const im = rumbai(Array.from({ length: 140 }, () => ({ p: [(rnd() - 0.5) * 12, rnd() * 5, (rnd() - 0.5) * 8], d: [0, 1, 0], c: '#FFFFFF' })), { r: 0.022, panjang: 0.035, sisi: 4 }); im.castShadow = false
      g.add(im)
      return { tick: (t) => { im.position.y = -((t * 0.4) % 5); im.position.x = sin(t * 0.3) * 0.3 } }
    },
  })
}
// lumbung jerami: lantai papan, bal jerami, karung gandum, butir jagung (dunia tikus: semua tampak raksasa)
function lumbung() {
  return dunia({
    langit: ['#E8CFA0', '#F4E2BC', '#E0C490'],
    tanah: ['#B88A58', (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)'; x.fillRect(0, (i / 8) * h, w, h / 8); x.fillStyle = 'rgba(60,36,20,0.5)'; x.fillRect(0, (i / 8) * h, w, 2) } const rnd = acak('jerami'); x.lineWidth = 2; for (let i = 0; i < 260; i++) { x.strokeStyle = rnd() > 0.5 ? '#E8C870' : '#D0A850'; const px = rnd() * w, py = rnd() * h, a = rnd() * PI; x.beginPath(); x.moveTo(px, py); x.lineTo(px + cos(a) * 14, py + sin(a) * 14); x.stroke() } }, 2.5],
    dekat: () => sebar(12, (rnd, i) => {
      if (i % 4 === 0) { const b = kotak(3, 1.6, 1.8, bahanBulu({ dasar: '#E2C068', serat: 2.5, tonjol: 3 }), [0, 0.8, 0], null, 0.15); return grup(b, kotak(3.02, 0.08, 1.82, kulit('#8A6A3A'), [0, 0.5, 0], null, 0.02), kotak(3.02, 0.08, 1.82, kulit('#8A6A3A'), [0, 1.1, 0], null, 0.02)) } // bal jerami
      if (i % 4 === 1) return grup(bola(0.9, kulit('#C8B088', 0.95), [0, 0.8, 0], [1, 1.1, 0.85]), kerucut(0.35, 0.5, kulit('#B8A078'), [0, 1.85, 0], null, 10)) // karung gandum
      if (i % 4 === 2) { const g = grup(); for (let j = 0; j < 7; j++) g.add(bola(0.06, kulit('#F2C030', 0.5), [(rnd() - 0.5) * 0.9, 0.04, (rnd() - 0.5) * 0.7], [1, 0.7, 0.8])); return g } // butir jagung
      return grup(tabung(0.25, 0.3, 0.5, kulit('#8A8A90', 0.4), [0, 0.25, 0], null, 18), tabung(0.27, 0.27, 0.04, kulit('#6E6E74', 0.4), [0, 0.5, 0], null, 18)) // ember
    }, { zMin: -7, zMax: -1.4, depan: 3 }),
    jauh: () => {
      const kayu = kulit('#9A6A40', 0.9)
      const g = grup(kotak(60, 10, 0.4, bahanBulu({ dasar: '#9A6A40', serat: 0.5, lukis: (x, w, h) => { x.fillStyle = 'rgba(50,30,16,0.6)'; for (let i = 0; i < 40; i++) x.fillRect((i / 40) * w, 0, 3, h) } }), [0, 4.5, -11], null, 0))
      for (let i = 0; i < 6; i++) g.add(kotak(0.4, 10, 0.4, kayu, [-15 + i * 6, 4.5, -10.6], null, 0))
      g.add(kotak(4, 3, 0.2, bahan('#FFF2C8', { sinar: '#FFE6A0', kuat: 0.6 }), [3, 5.5, -10.7], null, 0)) // jendela bercahaya
      g.traverse((c) => { c.castShadow = false })
      return g
    },
  })
}
// tepi kolam bever: tanah lumpur, air tenang di belakang, rumah bever dari tumpukan ranting, tunggul pohon bekas digerogoti
function tunggul(rnd) {
  const kayu = kulit('#8A6440', 0.9)
  return grup(tabung(0.16, 0.2, 0.35, kayu, [0, 0.17, 0], null, 10), kerucut(0.16, 0.22, kulit('#D8B47A', 0.8), [0, 0.45, 0], null, 10), tabung(0.12, 0.16, 0.25, kayu, [0, 0.62, 0], null, 10))
}
function kolamBever() {
  return dunia({
    langit: ['#5E9ED8', '#D4E8F4', '#C8DCC0'],
    tanah: ['#7A6A48', bintik(['#6A5A3C', '#8A7A54', '#5E7A3A'], 200, 4, 12, 'lumpurB'), 3],
    dekat: () => [...sebar(10, (rnd, i) => (i % 3 === 0 ? tunggul(rnd) : i % 3 === 1 ? rumpun(rnd, '#6E8A3A', 0.7, 12) : kayuRebah(rnd, 0.7)), { zMin: -3, zMax: -1.4, depan: 2 }), hamparanRumput(['#7A9A48', '#5E7A3A'], 350, 0.14)],
    jauh: () => {
      const g = grup()
      const tex = kanvas(256, 256, (x, w, h) => { x.fillStyle = '#4E7E86'; x.fillRect(0, 0, w, h); const rnd = acak('kolamB'); x.strokeStyle = 'rgba(255,255,255,0.3)'; for (let i = 0; i < 50; i++) { x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 20, 2, 0, 0, TAU); x.stroke() } })
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(16, 6)
      const air = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.1, metalness: 0.1 })); air.rotation.x = -PI / 2; air.position.set(0, 0.03, -18.5); g.add(air)
      // rumah bever: kubah ranting di tengah kolam
      const rnd = acak('pondok'), kayu = kulit('#6E5034', 0.95)
      const pondok = grup(bola(2.2, kulit('#5E4A34', 1), [0, 0, 0], [1.3, 0.75, 1]))
      for (let i = 0; i < 60; i++) { const a = rnd() * TAU, e = rnd() * 1.1; pondok.add(tabung(0.05, 0.06, 1.6 + rnd(), kayu, [cos(a) * cos(e) * 2.6, sin(e) * 1.5, sin(a) * cos(e) * 2.1], [rnd() * PI, rnd() * PI, rnd() * PI], 5)) }
      pondok.position.set(-11, 0, -14); g.add(pondok)
      g.add(...lingkar(12, (rnd2) => pohonDaun(rnd2, '#4E8A3E'), 13, 19, -PI * 0.05, -PI * 1.25, 'pohonKolam'), ...lingkar(8, (rnd2) => cemara(rnd2), 15, 20, -PI * 0.1, -PI * 1.2, 'cemaraKolam'))
      g.traverse((c) => { c.castShadow = false })
      return g
    },
  })
}
// padang outback Australia: tanah merah, rumput spinifex, eukaliptus jarang, batu merah besar di cakrawala
function outback() {
  return dunia({
    langit: ['#3A8AE0', '#CFE4F6', '#F0D8B0'],
    tanah: ['#B86A3E', bintik(['#A85A30', '#C87A48', '#9A8A50', '#D89060'], 240, 4, 14, 'outback'), 3],
    dekat: () => [...sebar(12, (rnd, i) => (i % 4 === 0 ? eukaliptus(rnd) : i % 4 === 1 ? batu(rnd, '#A8603A') : rumpun(rnd, '#A8A048', 0.45, 14)), { zMin: -9, zMax: -1.8, depan: 2 }), hamparanRumput(['#B8A452', '#9A9A48'], 400, 0.14)],
    jauh: () => {
      const batuMerah = bola(1, kulit('#B8582E', 1), [-4, -0.5, -30], [11, 4, 5]); batuMerah.castShadow = false
      return grup(batuMerah, ...lingkar(9, (rnd) => eukaliptus(rnd), 12, 19, -PI * 0.1, -PI * 1.2, 'outbackjauh'))
    },
  })
}
// peternakan: padang rumput hijau berpagar kayu, gulungan jerami, lumbung merah dan silo di kejauhan
function lumbungMerah() {
  const merah = kulit('#B8382E', 0.8), putih = kulit('#F4F0E8', 0.7)
  const g = grup(kotak(5, 3, 4, merah, [0, 1.5, 0], null, 0.05))
  const atap = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 4.2, 3, 1), kulit('#5A4A44', 0.8)); atap.rotation.set(PI / 2, 0, PI / 2); atap.position.set(0, 3.6, 0); atap.scale.set(1, 1, 0.55); g.add(atap)
  g.add(kotak(1.6, 2, 0.1, putih, [0, 1, 2.02], null, 0.02), kotak(1.4, 1.8, 0.12, merah, [0, 1, 2.04], null, 0.02), tabung(0.9, 0.9, 6, kulit('#C8C8CC', 0.4), [3.6, 3, 0], null, 18), bola(0.9, kulit('#9A9AA0', 0.4), [3.6, 6, 0], [1, 0.6, 1]))
  return g
}
function pagar(rnd) {
  const kayu = kulit('#8A6A48', 0.9)
  return grup(tabung(0.05, 0.06, 1.0, kayu, [-0.9, 0.5, 0], null, 6), tabung(0.05, 0.06, 1.0, kayu, [0.9, 0.5, 0], null, 6), kotak(2.0, 0.09, 0.05, kayu, [0, 0.8, 0], null, 0.01), kotak(2.0, 0.09, 0.05, kayu, [0, 0.45, 0], null, 0.01))
}
function peternakan() {
  return dunia({
    langit: ['#4A9AE8', '#D2EAFA', '#D6EAC4'],
    tanah: ['#76B04C', bintik(['#66A040', '#8CC45C', '#A8C060', '#F2E070'], 240, 3, 10, 'ternak'), 3],
    dekat: () => [...sebar(10, (rnd, i) => {
      if (i % 3 === 0) { const g = tabung(0.6, 0.6, 0.9, bahanBulu({ dasar: '#E0BE62', serat: 2.5, tonjol: 3 }), [0, 0.6, 0], [PI / 2, 0, 0], 20); return grup(g) } // gulungan jerami
      if (i % 3 === 1) return grup(...Array.from({ length: 4 }, (_, j) => { const b = bunga(rnd); b.position.set((rnd() - 0.5) * 0.6, 0, (rnd() - 0.5) * 0.4); return b }))
      return rumpun(rnd, '#5E9E3E', 0.35, 9)
    }, { zMin: -6, zMax: -1.6, depan: 2 }), ...Array.from({ length: 12 }, (_, i) => { const p = pagar(); p.position.set(-12 + i * 2, 0, -2.6); return p }), hamparanRumput(['#86BE56', '#68A244'], 550, 0.16)],
    jauh: () => {
      const l = lumbungMerah(); l.position.set(-5, 0, -16); l.rotation.y = 0.4
      const g = grup(l, ...lingkar(7, () => { const s = bola(1, kulit('#86BC5E', 1), [0, -1.2, 0], [7, 3, 4]); s.castShadow = false; return s }, 15, 21, -PI * 0.1, -PI * 1.2, 'bukitTernak'), ...lingkar(9, (rnd) => pohonDaun(rnd, '#4E9A44'), 12, 19, -PI * 0.15, -PI * 1.2, 'pohonTernak'))
      g.traverse((c) => { c.castShadow = false })
      return g
    },
  })
}
// bunga kecil (salinan sederhana; bunga di hewanMamalia.js tidak diekspor ulang supaya daftar impor pendek)
function bunga(rnd) {
  const warna = ['#F2C94C', '#FFFFFF', '#BB6BD9', '#F2994A'][Math.floor(rnd() * 4)]
  const g = grup(tabung(0.01, 0.014, 0.4, kulit('#4C8A3A'), [0, 0.2, 0], null, 5))
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.add(bola(0.045, kulit(warna, 0.7), [cos(a) * 0.045, 0.4, sin(a) * 0.045], [1, 0.3, 1])) }
  g.add(bola(0.03, kulit('#F2B01E'), [0, 0.41, 0]))
  g.children.forEach((c) => { c.castShadow = false })
  return g
}

/* ---------- daftar resep (dipanggil dari hewanMamalia.js setelah semua alat di sana siap) ---------- */
export function resepMamalia2() {
  const kabutSabana = ['#E8E0C0', 10, 38]
  return {
    harimau: resep(harimau, { dunia: hutanTropis, laju: 0.62, siap: kameraRendah({ kabut: ['#A8C898', 8, 30] }) }),
    'macan tutul': resep(macanTutul, { dunia: sabana, laju: 2.1, siap: kameraRendah({ kabut: kabutSabana }) }),
    singa: resep(singa, { dunia: sabana, laju: 0.62, siap: kameraRendah({ kabut: kabutSabana }) }),
    kucing: resep(kucing, { dunia: taman, laju: 0.75, siap: kameraRendah({ kabut: ['#D8ECC8', 10, 38], naik: 0.08 }) }),
    panda: resep(panda, { dunia: hutanBambu(), laju: 0.45, siap: kameraRendah({ kabut: ['#CFE2C4', 9, 32] }) }),
    'beruang kutub': resep(beruangKutub, { dunia: esKutub(), laju: 0.55, siap: kameraRendah({ kabut: ['#F0F4F8', 10, 40] }) }),
    tikus: resep(tikus, { dunia: lumbung(), laju: 2.2, siap: kameraRendah({ kabut: ['#E8D0A8', 9, 30], naik: 0.1 }) }),
    luak: resep(luak, { dunia: hutanGugur(1.5), laju: 0.7, siap: kameraRendah({ kabut: ['#E6D8B8', 9, 32] }) }),
    bever: resep(bever, { dunia: kolamBever(), laju: 0.5, siap: kameraRendah({ kabut: ['#C8DCC0', 10, 38], naik: 0.1 }) }),
    kanguru: resep(kanguru, { dunia: outback(), laju: 1.9, siap: kameraRendah({ kabut: ['#F0D8B0', 10, 40] }) }),
    sapi: sapi(),
  }
}
