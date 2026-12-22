import { THREE, bahan, bola, kerucut, tabung, kotak, grup, poros, kanvas, acak, TAU } from './alat.js'
import { loft, ruas, bahanBulu, rumbai } from './loft.js'
import {
  berkaki4, duaMata, lubangHidung, telinga, tanduk, kuku, bintik, sebar, dunia, kameraRendah, akasia, cemara, pohonDaun, batu, rumpun,
  hamparanRumput, jumbaiDi, cincin, bercak, selang, bunga, gunung, lingkar, kayuRebah, mDaun, kulit, jaring, resep, halus, lerp, ekorLebat, air, jamur,
} from './hewanMamalia.js'

/* Resep 3D mamalia revisi 22 Des malam (hasil riset tiap hewan, ringkasannya di komentar tiap hewan):
   rusa timor jantan bertanduk tiga cabang, banteng Jawa jantan (hitam kebiruan, kaus kaki dan pantat putih), serigala abu,
   zebra dataran bergaris tegas bersurai tegak, rubah merah, jerapah retikulata (bercak poligon, ossicone, leher panjang, pace),
   dan llama Andes yang diperbarui (wol panjang, rumbai benang di telinga, dataran tinggi berbatu).
   Semua memakai kerangka berkaki4 dari hewanMamalia.js (badan loft mulus, kaki ber-IK, gaya.tapak = telapak tidak tergelincir).
   Tiap hewan berdiri di alam aslinya: padang rumput tepi hutan tropis (rusa), savana Bekol Baluran dengan pohon gebang dan
   Gunung Baluran (banteng), hutan pinus bersalju dengan jejak kaki (serigala), sabana Afrika berakasia payung (zebra, jerapah),
   padang rumput tepi hutan berbunga (rubah), altiplano Andes berbatu dengan rumput ichu, danau dan gunung bersalju (llama).
   hewan.js meng-assign file ini sesudah RESEP_MAMALIA3, jadi llama di sini menimpa llama lama. */

const sin = Math.sin, cos = Math.cos, PI = Math.PI

/* ---------- alat bersama (sebagian disalin dari hewanMamalia3.js) ---------- */
const gabung = (...f) => (x, w, h) => f.forEach((g) => g && g(x, w, h))
// warna di ujung moncong (kanvas kepala: x = sepanjang kepala, ujung kanan = hidung)
const ujungMoncong = (warna, dari = 0.72, lembut = 0.08) => (x, w, h) => {
  const g = x.createLinearGradient((dari - lembut) * w, 0, (dari + lembut) * w, 0)
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, warna); x.fillStyle = g; x.fillRect((dari - lembut) * w, 0, w, h)
}
// pita bawah (dagu, leher bawah, perut): v 0.5 = bagian bawah; dari..sampai = rentang sepanjang tulang
const pitaBawah = (warna, lebar, dari = 0, sampai = 1, lembut = 0.06) => (x, w, h) => {
  const g = x.createLinearGradient(0, (0.5 - lebar - lembut) * h, 0, (0.5 + lebar + lembut) * h)
  const a = lembut / (2 * (lebar + lembut))
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(a, warna); g.addColorStop(1 - a, warna); g.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = g; x.fillRect(dari * w, (0.5 - lebar - lembut) * h, (sampai - dari) * w, (lebar + lembut) * 2 * h)
}
// gradien sepanjang ruas kaki (kanvas ruas: x = dari pangkal ke ujung kaki)
const gradKaki = (atas, bawah, dari = 0.3, sampai = 0.8) => (x, w, h) => { const g = x.createLinearGradient(dari * w, 0, sampai * w, 0); g.addColorStop(0, atas); g.addColorStop(1, bawah); x.fillStyle = g; x.fillRect(0, 0, w, h) }
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
// ganti bahan ruas kaki: b = betis/lengan bawah, c = tulang kering (cannon)
function warnaiKaki(kaki, o) {
  for (const L of kaki) {
    if (o.b) L.s1.children[0].material = o.b
    if (o.c && L.c) L.s2.children[0].material = o.c
  }
}
// gumpal wol: bola-bola kecil di permukaan loft (satu InstancedMesh); warna boleh fungsi (u, v) supaya mengikuti pola bulu
const geoGumpal = new THREE.IcosahedronGeometry(1, 1)
function gumpal(geo, o) {
  const { n = 200, u = [0, 1], v = [0, 1], r = [0.03, 0.05], warna = ['#F2EEE4'], seed = 'g', tanam = 0.45, pipih = 0.7 } = o
  const rnd = acak(seed)
  const im = new THREE.InstancedMesh(geoGumpal, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), n)
  const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const uu = u[0] + rnd() * (u[1] - u[0]), vv = (v[0] + rnd() * (v[1] - v[0]) + 2) % 1
    const { p, n: nn } = geo.userData.titik(uu, vv)
    const rr = r[0] + rnd() * (r[1] - r[0])
    q.setFromUnitVectors(up, nn)
    mat.compose(p.clone().addScaledVector(nn, rr * (1 - tanam)), q, new THREE.Vector3(rr, rr * pipih, rr))
    im.setMatrixAt(i, mat); im.setColorAt(i, c.set(typeof warna === 'function' ? warna(uu, vv, rnd) : warna[i % warna.length]))
  }
  im.castShadow = true; im.receiveShadow = true
  return im
}
// helai bulu/wol di permukaan loft yang warnanya mengikuti pola (u, v)
function helaiPola(geo, o, warna) {
  const { n = 300, u = [0, 1], v = [0, 1], condong = [0, -1, 0], kuat = 0.6, s = [0.7, 1.2], seed = 'hp' } = o
  const rnd = acak(seed), t = [], c = new THREE.Vector3(...condong)
  for (let i = 0; i < n; i++) {
    const uu = u[0] + rnd() * (u[1] - u[0]), vv = (v[0] + rnd() * (v[1] - v[0]) + 2) % 1
    const { p, n: nn } = geo.userData.titik(uu, vv)
    t.push({ p: p.clone().addScaledVector(nn, -0.01).toArray(), d: nn.clone().multiplyScalar(kuat).add(c).normalize().toArray(), s: s[0] + rnd() * (s[1] - s[0]), c: warna(uu, vv, rnd) })
  }
  return t
}
// ekor tipis menjuntai dengan jumbai rambut di ujung (banteng, zebra, jerapah)
function ekorJumbai(titik, r0, m, warna, o = {}) {
  const ujung = titik[titik.length - 1]
  const tuft = rumbai(Array.from({ length: o.n ?? 14 }, (_, i) => ({ p: [ujung[0], ujung[1] + (o.naik ?? 0.04), (i % 3 - 1) * r0 * 0.6], d: [((i % 5) - 2) * 0.12, -1, ((i % 4) - 1.5) * 0.15], s: 0.7 + (i % 4) * 0.12, c: warna[i % warna.length] })), { r: o.rJ ?? r0 * 1.2, panjang: o.pJ ?? 0.12, sisi: 4 })
  return grup(tanduk(titik, r0, m, { pangkat: 0.35 }), tuft)
}
// jejak kaki dan kepulan (debu kering atau salju) yang bergeser bersama tanah
function jejakDanKepul(akar, warnaKepul, warnaJejak, o = {}) {
  const { nKepul = 16, nJejak = 16, umurJejak = 8, buram = 0.6 } = o
  const mJejak = new THREE.MeshStandardMaterial({ color: warnaJejak, transparent: true, opacity: 0, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const geoJ = new THREE.CircleGeometry(1, 16); geoJ.rotateX(-PI / 2)
  const kepul = Array.from({ length: nKepul }, () => { const d = new THREE.Mesh(geoGumpal, new THREE.MeshStandardMaterial({ color: warnaKepul, transparent: true, opacity: 0, roughness: 1, depthWrite: false })); d.scale.setScalar(0.001); d.userData.umur = 9; akar.add(d); return d })
  const jejak = Array.from({ length: nJejak }, () => { const j = new THREE.Mesh(geoJ, mJejak.clone()); j.scale.setScalar(0.001); j.userData.umur = 99; j.renderOrder = 1; akar.add(j); return j })
  let iK = 0, iJ = 0
  return {
    injak(x, z, r, panjang = 1.4) {
      const j = jejak[iJ++ % nJejak]; j.position.set(x, 0.004, z); j.scale.set(r * panjang, 1, r); j.userData.umur = 0
      const d = kepul[iK++ % nKepul]; d.position.set(x, r * 0.4, z); d.userData.umur = 0; d.userData.r = r * 1.2; d.userData.v = [0.05, 0.1, (z > 0 ? 1 : -1) * 0.05]
    },
    tick(dt, dxl) {
      for (const d of kepul) {
        const u = (d.userData.umur += dt)
        if (u > 1.2) { d.material.opacity = 0; continue }
        const v = d.userData.v
        d.position.x += v[0] * dt - dxl; d.position.y += v[1] * dt; d.position.z += v[2] * dt
        d.scale.setScalar(d.userData.r * (0.6 + u * 1.4)); d.scale.y *= 0.6
        d.material.opacity = 0.55 * (1 - u / 1.2) * Math.min(1, u * 6)
      }
      for (const j of jejak) { const u = (j.userData.umur += dt); j.position.x -= dxl; j.material.opacity = u > umurJejak ? 0 : buram * Math.min(1, u * 4) * (1 - u / umurJejak) }
    },
  }
}
// pasang jejak di setiap awal fase menapak (dipanggil dari gerak berkaki4)
function pemijak(akar, off, langkah, jk, r) {
  const fLalu = [0, 0, 0, 0]
  return (dt, fase, kec, gerakan, kaki) => {
    const k = akar.scale.x || 1
    kaki.forEach((L, i) => { const f = (fase + off[i]) % 1; if (f < fLalu[i] && gerakan > 0.3 && dt) jk.injak(L.hip[0] + (L.dx ?? 0) + (langkah * gerakan) / 2, L.hip[2], r); fLalu[i] = f })
    if (dt) jk.tick(dt, (kec / k) * dt)
  }
}
const POLA_TROT = [0.5, 0, 0, 0.5], POLA_JALAN = [0.25, 0.75, 0, 0.5], POLA_PACE = [0.04, 0.54, 0, 0.5]
// telinga yang bergerak: simpan grup telinga lalu putar pelan (berkedut, berputar ke arah suara)
function gerakTelinga(tel, t, o = {}) {
  const { dasar = 0, ayun = 0.15, kedut = 0.35, cepat = 1 } = o
  tel.forEach((e, i) => {
    const s = i ? -1 : 1, kd = Math.max(0, sin(t * 2.3 * cepat + i * 1.7) - 0.92) * 12 // kedutan singkat sesekali
    e.rotation.y = e.userData.y0 + s * (dasar + sin(t * 0.7 * cepat + i) * ayun)
    e.rotation.x = e.userData.x0 + s * kd * kedut * 0.3
  })
}
const simpanSudut = (e) => { e.userData.x0 = e.rotation.x; e.userData.y0 = e.rotation.y; return e }

/* ---------- pola bulu per piksel ---------- */
// bercak jerapah retikulata: sel Voronoi (berkala di arah keliling), garis krem tipis di antaranya; sel = [banyak sepanjang u, keliling v]
const retikulasi = (o = {}) => (x, w, h) => {
  const { sel = [12, 4], garis = 0.1, gelap = ['#9C4C22', '#A6582A', '#8E441E', '#B06230'], seed = 'jrp', pudar = null, muat = 1 } = o
  const [nx, ny] = sel, rnd = acak(seed), titik = []
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) titik.push([i + 0.18 + rnd() * 0.64, j + 0.18 + rnd() * 0.64, rgb(gelap[Math.floor(rnd() * gelap.length)])])
  const img = x.getImageData(0, 0, w, h), d = img.data
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const gx = (px / w) * nx, gy = (py / h) * ny, ci = Math.floor(gx), cj = Math.floor(gy)
    let d1 = 9, d2 = 9, c1 = null
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const i = ci + di; if (i < 0 || i >= nx) continue
      const jj = cj + dj, j = (jj + ny) % ny, tt = titik[j * nx + i]
      const ex = gx - tt[0], ey = gy - (tt[1] + (jj - j))
      const dd = Math.sqrt(ex * ex + ey * ey)
      if (dd < d1) { d2 = d1; d1 = dd; c1 = tt[2] } else if (dd < d2) d2 = dd
    }
    let a = halus((d2 - d1 - garis) / 0.06) * muat
    if (pudar) a *= 1 - pudar(px / w, py / h)
    const k = (py * w + px) * 4, n = 0.92 + 0.08 * sin(px * 0.7 + py * 1.3) * sin(py * 0.37)
    for (let c = 0; c < 3; c++) d[k + c] = d[k + c] * (1 - a) + c1[c] * n * a
  }
  x.putImageData(img, 0, 0)
}
// garis zebra dataran: fase garis sebagai fungsi (u, s) dengan s = 0 punggung .. 1 perut
function faseZebra(u, s, n = 30) {
  const badan = u * n * (1 + 0.22 * halus((u - 0.68) / 0.25)) + 0.35 * sin(s * 5 + u * 9) // tegak, lebih rapat di leher
  const pantat = s * 7.5 + u * 11 + 0.25 * sin(u * 28) // menyerong lalu mendatar di paha belakang
  return lerp(badan, pantat, halus((0.3 - u) / 0.12))
}
const garisZebra = (o = {}) => (x, w, h) => {
  const { n = 30, gelap = '#1C1816', perut = true } = o
  const G = rgb(gelap), img = x.getImageData(0, 0, w, h), d = img.data
  for (let py = 0; py < h; py++) {
    const v = py / h, s = Math.min(v, 1 - v) * 2
    for (let px = 0; px < w; px++) {
      const u = px / w, f = faseZebra(u, s, n), fr = f - Math.floor(f)
      const lebar = 0.5 - 0.16 * s, c0 = Math.abs(fr - lebar / 2), c = Math.min(c0, 1 - c0)
      let a = halus((lebar / 2 - c) / 0.05 + 0.5)
      const wr = halus((0.3 - u) / 0.12)
      if (perut) {
        a *= 1 - halus((s - 0.84) / 0.06) * (1 - wr) // garis berhenti sebelum perut
        if (u > 0.3 && u < 0.72) a = Math.max(a, halus((s - 0.94) / 0.02)) // garis tengah perut hitam
      }
      a = Math.max(a, halus((0.04 - s) / 0.012)) // garis punggung
      const k = (py * w + px) * 4
      for (let cc = 0; cc < 3; cc++) d[k + cc] = d[k + cc] * (1 - a) + G[cc] * a
    }
  }
  x.putImageData(img, 0, 0)
}

/* ---------- tumbuhan dan benda alam ---------- */
const mAwan = new THREE.MeshBasicMaterial({ color: '#FFFFFF', fog: false, transparent: true, opacity: 0.93, depthWrite: false })
const mAwanBawah = new THREE.MeshBasicMaterial({ color: '#E4EAF2', fog: false, transparent: true, opacity: 0.9, depthWrite: false })
const geoAwan = new THREE.SphereGeometry(1, 16, 10)
// awan kumulus: beberapa bola pipih putih dengan dasar keabuan, di langit jauh
function awan(rnd, k = 1) {
  const g = grup()
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(geoAwan, i < 3 ? mAwan : mAwanBawah); b.position.set((i - 2) * 1.1 + rnd() * 0.5, i < 3 ? 0.4 + rnd() * 0.5 : 0, (rnd() - 0.5) * 0.6); b.scale.set(1.3 + rnd() * 0.8, i < 3 ? 0.9 + rnd() * 0.4 : 0.45, 1); g.add(b) }
  g.scale.setScalar(k * (0.9 + rnd() * 0.6)); g.renderOrder = -5
  return g
}
const deretAwan = (n, seed, y = [9, 14], R = [26, 33]) => lingkar(n, (rnd) => { const a = awan(rnd, 1.4); a.position.y = y[0] + rnd() * (y[1] - y[0]); return a }, R[0], R[1], -PI * 0.12, -PI * 0.95, seed)
// palem berdaun kipas (gebang Corypha utan di Baluran, lontar di Nusa Tenggara): batang lurus abu, mahkota kipas bulat
const geoKipas = new THREE.CircleGeometry(1, 10, -PI * 0.42, PI * 0.84)
function palemKipas(rnd, o = {}) {
  const { tinggi = 6, warna = '#6A8C3C', batang = '#8C8478', kering = '#A88A58', r = 1 } = o
  const g = grup(tabung(0.11 * r, 0.17 * r, tinggi, kulit(batang, 1), [0, tinggi / 2, 0], [0, 0, (rnd() - 0.5) * 0.06], 8))
  const mD = bahan(warna, { kasar: 0.85, sisi: true }), mK = bahan(kering, { kasar: 0.9, sisi: true })
  const n = 13
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rnd() * 0.3, mati = i % 4 === 3, naik = mati ? -0.9 : 0.25 + (i % 3) * 0.25
    const tangkai = poros([0, tinggi, 0]); tangkai.rotation.set(0, a, 0)
    const daun = new THREE.Mesh(geoKipas, mati ? mK : mD); daun.castShadow = true
    daun.position.set(0.1 * r, 0, 0); daun.rotation.set(-PI / 2, 0, 0); daun.scale.setScalar(r * (0.85 + rnd() * 0.3)) // kipas mendatar mengarah ke luar
    const sub = grup(daun); sub.rotation.z = naik; tangkai.add(sub); g.add(tangkai)
  }
  g.add(bola(0.32 * r, mK, [0, tinggi - 0.15 * r, 0], [1, 1.3, 1])) // pelepah tua menggantung
  return g
}
// akasia payung (Vachellia tortilis): batang bercabang dua-tiga, tajuk datar lebar seperti payung
function akasiaPayung(rnd, k = 1) {
  const kayu = kulit('#5E4430', 0.95), daun = mDaun(rnd() > 0.5 ? '#6E8A3A' : '#7A9440')
  const t = 1.6 + rnd() * 0.5
  const g = grup(tabung(0.07, 0.11, t, kayu, [0, t / 2, 0], [0, 0, 0.06], 7))
  for (const [sx, sz] of [[1, 0.3], [-1, -0.2], [0.2, -1]]) g.add(tabung(0.035, 0.06, 1.1, kayu, [sx * 0.32, t + 0.32, sz * 0.25], [sz * 0.7, 0, -sx * 0.75], 6))
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, rr = i ? 0.75 + rnd() * 0.25 : 0 ; g.add(bola(0.55 + rnd() * 0.2, daun, [cos(a) * rr, t + 0.72 + rnd() * 0.1, sin(a) * rr * 0.8], [1.5, 0.28, 1.3])) }
  g.scale.setScalar(k * (1 + rnd() * 0.4))
  return g
}
// sarang rayap sabana
function sarangRayap(rnd, warna = '#B07A4A') {
  const m = kulit(warna, 1)
  const g = grup(kerucut(0.35, 1.3, m, [0, 0.62, 0], null, 9), kerucut(0.16, 0.7, m, [0.22, 0.4, 0.08], [0, 0, -0.15], 7), bola(0.42, m, [0, 0.08, 0], [1, 0.35, 1]))
  g.scale.setScalar(0.6 + rnd() * 0.5)
  return g
}
// semak dan perdu bulat
function semak(rnd, warna = '#4E7A34', k = 1) {
  const m = mDaun(warna), g = grup()
  for (let i = 0; i < 4; i++) g.add(bola(0.3 + rnd() * 0.15, m, [(rnd() - 0.5) * 0.5, 0.22 + rnd() * 0.15, (rnd() - 0.5) * 0.4], [1.2, 0.8, 1]))
  g.scale.setScalar(k * (0.8 + rnd() * 0.5))
  return g
}
// rumput tinggi (ichu Andes, alang-alang): rumpun kerucut tipis rapat
const rumputTinggi = (rnd, warna, tinggi = 0.6, n = 18) => rumpun(rnd, warna, tinggi, n)
// batu besar berlumut/berlichen
function bongkah(rnd, warna = '#8A8478', lumut = null, k = 1) {
  const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), kulit(warna, 0.95)); b.castShadow = b.receiveShadow = true
  const s = k * (0.4 + rnd() * 0.5); b.scale.set(s * 1.3, s * (0.6 + rnd() * 0.3), s); b.position.y = s * 0.25; b.rotation.set(rnd(), rnd(), rnd())
  const g = grup(b)
  if (lumut) g.add(bola(s * 0.55, kulit(lumut, 1), [s * 0.2, s * 0.62, 0], [1.4, 0.3, 1.1]))
  return g
}
// salju bertumpuk di atas batu dan kayu
const tumpukSalju = (r, p, s = [1.4, 0.35, 1.1]) => bola(r, kulit('#F6F9FC', 0.9), p, s)
// pinus bersalju (lebih tinggi dan rapat daripada cemara biasa)
function pinusSalju(rnd, k = 1) {
  const g = grup(tabung(0.08, 0.12, 0.9, kulit('#4A3626'), [0, 0.45, 0], null, 7))
  const hijau = mDaun(rnd() > 0.5 ? '#25543A' : '#2E5E40'), putih = kulit('#F2F6FA', 0.9)
  for (let i = 0; i < 5; i++) { const r = 0.85 - i * 0.15, y = 0.8 + i * 0.5; g.add(kerucut(r, 0.85, hijau, [0, y, 0], null, 9), kerucut(r * 0.62, 0.32, putih, [0, y + 0.18, 0], null, 9)) }
  g.scale.setScalar(k * (1.1 + rnd() * 0.9))
  return g
}
// pagar batu Andes (pirca): batu-batu bersudut ditumpuk
const geoBatuPagar = new THREE.DodecahedronGeometry(1, 0)
function pagarBatu(rnd, panjang = 2.4) {
  const g = grup(), m = [kulit('#8E867A', 1), kulit('#7A7468', 1), kulit('#A09888', 1)]
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(geoBatuPagar, m[i % 3]); b.castShadow = true; b.position.set((i / 8 - 0.5) * panjang, 0.16 + (i % 2) * 0.2, (rnd() - 0.5) * 0.1); b.scale.set(0.2 + rnd() * 0.1, 0.15 + rnd() * 0.05, 0.16); b.rotation.set(rnd(), rnd(), rnd()); g.add(b) }
  return g
}
// rumah batu beratap jerami (altiplano)
function rumahJerami(rnd) {
  const g = grup(kotak(1.8, 1.1, 1.4, kulit('#9A8C78', 1), [0, 0.55, 0], null, 0.05), kerucut(1.45, 1.1, kulit('#C8A85A', 1), [0, 1.62, 0], [0, PI / 4, 0], 4), kotak(0.42, 0.7, 0.05, kulit('#5A4232'), [0.3, 0.35, 0.71], null, 0.01))
  g.scale.setScalar(0.9 + rnd() * 0.3)
  return g
}
// burung kondor berputar jauh di langit (siluet sayap lebar)
function kondor(R = 9, y = 9) {
  const m = kulit('#1E1C1E', 0.8)
  const sayap = (s) => { const p = poros([0, 0, 0], kotak(0.12, 0.02, 0.9, m, [0, 0, s * 0.45], [0, s * 0.15, 0], 0.01)); return p }
  const sk = sayap(1), sk2 = sayap(-1)
  const burung = grup(bola(0.08, m, [0, 0, 0], [2, 0.8, 0.9]), bola(0.04, kulit('#E8DCD0'), [0.13, 0.01, 0]), sk, sk2)
  const pusar = grup(burung); burung.position.set(R, 0, 0); burung.rotation.set(0.35, -PI / 2, 0)
  pusar.position.set(-4, y, -16)
  pusar.traverse((c) => { c.castShadow = false })
  return { g: pusar, tick: (t) => { pusar.rotation.y = t * 0.12; const f = 0.05 * sin(t * 1.5); sk.rotation.x = f; sk2.rotation.x = -f } }
}
// salju turun (satu InstancedMesh, bergeser pelan)
function saljuTurun(n = 180) {
  const rnd = acak('saljuTurun')
  const im = rumbai(Array.from({ length: n }, () => ({ p: [(rnd() - 0.5) * 12, rnd() * 5, (rnd() - 0.5) * 8], d: [0, 1, 0], c: '#FFFFFF' })), { r: 0.022, panjang: 0.035, sisi: 4 }); im.castShadow = false
  return { g: im, tick: (t) => { im.position.y = -((t * 0.45) % 5); im.position.x = sin(t * 0.3) * 0.3 } }
}
const tanpaBayang = (g) => { g.traverse((c) => { c.castShadow = false }); return g }
const bukitJauh = (n, warna, seed, R = [15, 21], s = [8, 3, 4]) => lingkar(n, () => bola(1, kulit(warna, 1), [0, -1.3, 0], s), R[0], R[1], -PI * 0.05, -PI * 1.2, seed)

/* ---------- dunia ---------- */
// padang rumput tepi hutan tropis (rusa timor: savana Nusa Tenggara/Jawa yang berbatasan dengan hutan, ada lontar dan semak)
const tepiHutanTropis = dunia({
  langit: ['#3E8CDA', '#CFE6F4', '#CFE0B8'],
  tanah: ['#86A84A', gabung(bintik(['#76983E', '#9AB858', '#B4B868', '#6E8A3A', '#C8B870'], 320, 3, 11, 'padangRusa'), (x, w, h) => {
    const rnd = acak('helaiRusa'); x.lineWidth = 1.4
    for (let i = 0; i < 600; i++) { const px = rnd() * w, py = rnd() * h; x.strokeStyle = rnd() > 0.5 ? 'rgba(190,200,110,0.5)' : 'rgba(80,120,50,0.45)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 5, py - 4 - rnd() * 7); x.stroke() }
  }), 3],
  dekat: () => [...sebar(13, (rnd, i) => (i < 2 ? rumputTinggi(rnd, '#A8B058', 0.42, 12) : i % 4 === 0 ? semak(rnd, '#3E7A34', 1.2) : i % 4 === 1 ? semak(rnd, '#4A7A30') : i % 4 === 2 ? rumputTinggi(rnd, '#B8B460', 0.7, 16) : batu(rnd, '#9A9080')), { zMin: -7, zMax: -2, depan: 2 }),
    // pohon tepi hutan dan lontar agak jauh supaya tajuknya terlihat
    ...sebar(8, (rnd, i) => (i % 3 === 0 ? palemKipas(rnd, { tinggi: 4.5 + rnd() * 1.5, warna: '#5E8A3A', r: 0.9 }) : pohonDaun(rnd, ['#3E7A34', '#2E6A2E'][i % 2])), { zMin: -15, zMax: -8, rnd: acak('pohonRusa') }),
    ...Array.from({ length: 6 }, (_, i) => { const rnd = acak('bungaRusa' + i); const g = grup(...Array.from({ length: 4 }, () => { const b = bunga(rnd, 0.35); b.position.set((rnd() - 0.5) * 0.8, 0, (rnd() - 0.5) * 0.6); return b })); g.position.set(-11 + i * 4, 0, -1.6 - (i % 2) * 0.8); return g }),
    hamparanRumput(['#8AAE4C', '#A8B85A'], 520, 0.2)],
  jauh: () => {
    const rndW = acak('hutanRusa')
    // dinding hutan: pohon-pohon tinggi rapat di belakang padang
    const g = grup(...lingkar(22, (rnd, i) => { const p = pohonDaun(rnd, ['#2E5E2A', '#3A6E32', '#285428', '#4A7A38'][i % 4]); p.scale.multiplyScalar(1.6 + rnd() * 0.8); return p }, 12, 15, -PI * 0.08, -PI * 1.1, 'hutanRusa'),
      ...lingkar(4, (rnd) => palemKipas(rnd, { tinggi: 7, warna: '#56843A', r: 1 }), 11, 12, -PI * 0.3, -PI * 0.9, 'lontarJauh'),
      ...bukitJauh(7, '#5E8A4A', 'bukitRusa', [20, 25], [9, 4, 5]), gunung('#6A8A86', 4 + rndW() * 3, -33, 14, 10), ...deretAwan(6, 'awanRusa'))
    return tanpaBayang(g)
  },
})
// savana Bekol, Taman Nasional Baluran (banteng): rumput kering keemasan, pohon gebang, akasia berduri, Gunung Baluran
const baluran = dunia({
  langit: ['#3C86D4', '#D8E8F0', '#E6D6A6'],
  tanah: ['#C2A45E', gabung(bintik(['#B09050', '#D4BC7A', '#9A8048', '#8A8E4A', '#C8A868'], 380, 3, 12, 'bekol'), (x, w, h) => {
    const rnd = acak('rumputBekol'); x.lineWidth = 1.5
    for (let i = 0; i < 650; i++) { const px = rnd() * w, py = rnd() * h; x.strokeStyle = rnd() > 0.5 ? 'rgba(232,206,130,0.6)' : 'rgba(150,120,60,0.5)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 6, py - 5 - rnd() * 8); x.stroke() }
    x.strokeStyle = 'rgba(110,80,40,0.3)'; x.lineWidth = 1; for (let i = 0; i < 24; i++) { let px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (rnd() - 0.5) * 26; py += (rnd() - 0.5) * 26; x.lineTo(px, py) } x.stroke() } // retak tanah kemarau
  }), 3],
  dekat: () => [...sebar(12, (rnd, i) => (i < 2 ? rumpun(rnd, '#D8B862', 0.35, 10) : i % 3 === 0 ? semak(rnd, '#8A8A44', 0.9) : i % 3 === 1 ? batu(rnd, '#A8987A') : rumputTinggi(rnd, '#D2B058', 0.55, 14)), { zMin: -7, zMax: -2, depan: 2 }),
    ...sebar(7, (rnd, i) => (i % 2 === 0 ? palemKipas(rnd, { tinggi: 5.5 + rnd() * 2, r: 1.1 }) : akasia(rnd)), { zMin: -17, zMax: -9, rnd: acak('pohonBekol') }),
    hamparanRumput(['#D8BA66', '#BC9E52'], 520, 0.22)],
  jauh: () => {
    // Gunung Baluran: gunung api tua bertepi kawah patah, hijau keabuan
    const gb = grup(tabung(2.2, 16, 10, kulit('#6E7C5E', 1), [-3, 4.5, -33], null, 11), kerucut(2.6, 2.4, kulit('#7E8A6A', 1), [-1.2, 10.4, -33], [0, 0, -0.5], 9))
    const g = grup(gb, ...lingkar(9, (rnd) => palemKipas(rnd, { tinggi: 7 + rnd() * 3, r: 1.2 }), 12, 18, -PI * 0.1, -PI * 1.1, 'gebangJauh'),
      ...lingkar(8, (rnd) => akasia(rnd), 11, 17, -PI * 0.05, -PI * 1.15, 'akasiaBaluran'), ...bukitJauh(6, '#A8A068', 'bukitBekol', [19, 24]), ...deretAwan(5, 'awanBaluran'))
    return tanpaBayang(g)
  },
})
// hutan pinus bersalju (serigala): salju tebal, pinus bersalju, batu dan kayu tertimbun salju, salju turun
const hutanSalju = dunia({
  langit: ['#7EA6CE', '#DCE8F2', '#EEF2F6'],
  tanah: ['#EEF3F8', gabung(bintik(['#DCE4EE', '#CAD6E2', '#FFFFFF', '#E4EAF2'], 260, 4, 16, 'saljuSerigala'), (x, w, h) => {
    const rnd = acak('saljuGaris'); x.strokeStyle = 'rgba(160,180,205,0.35)'; x.lineWidth = 2
    for (let i = 0; i < 40; i++) { const px = rnd() * w, py = rnd() * h; x.beginPath(); x.ellipse(px, py, 20 + rnd() * 40, 4 + rnd() * 6, 0, 0, PI); x.stroke() } // gundukan salju tertiup angin
  }), 3],
  dekat: () => [...sebar(13, (rnd, i) => {
    if (i % 4 === 0 || i % 4 === 2) return pinusSalju(rnd, 1.25)
    if (i % 4 === 1) { const b = bongkah(rnd, '#7E848C'); const sb = b.children[0].scale; b.add(tumpukSalju(1, [0, sb.y * 0.75 + 0.25, 0], [sb.x * 0.95, sb.y * 0.4, sb.z * 0.9])); return b }
    const k = kayuRebah(rnd, 0.9); k.add(tumpukSalju(0.5, [0, 0.36, 0], [1.9, 0.18, 0.32])); return k
  }, { zMin: -9, zMax: -2.2, depan: 1 }), hamparanRumput(['#B8B49A', '#9EA088'], 160, 0.12)],
  jauh: () => tanpaBayang(grup(...lingkar(24, (rnd) => pinusSalju(rnd, 1.6), 10, 16, -PI * 0.05, -PI * 1.15, 'pinusJauh'),
    gunung('#C8D4E0', -6, -31, 16, 11, true), gunung('#D8E2EC', 9, -29, 13, 9, true), gunung('#B4C2D2', -19, -26, 11, 8, true))),
  tambah: (g) => { const s = saljuTurun(); g.add(s.g); return { tick: (t) => s.tick(t) } },
})
// sabana Afrika (zebra, jerapah): rumput kering emas-hijau, akasia payung, sarang rayap, gunung bersalju jauh di cakrawala
const sabanaAfrika = (k = 1) => dunia({
  langit: ['#3A88D8', '#D6EAF6', '#EAD9A8'],
  tanah: ['#C6AC64', gabung(bintik(['#B49A52', '#D6C480', '#9C9048', '#A8A858', '#C49A60'], 360, 3, 12, 'serengeti'), (x, w, h) => {
    const rnd = acak('helaiSerengeti'); x.lineWidth = 1.5
    for (let i = 0; i < 620; i++) { const px = rnd() * w, py = rnd() * h; x.strokeStyle = rnd() > 0.5 ? 'rgba(230,208,130,0.55)' : 'rgba(150,140,70,0.45)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 6, py - 5 - rnd() * 8); x.stroke() }
  }), 3],
  dekat: () => [...sebar(11, (rnd, i) => (i < 2 ? rumpun(rnd, '#C8B05C', 0.3 * k, 10) : i % 3 === 0 ? sarangRayap(rnd) : i % 3 === 1 ? semak(rnd, '#7A8A3E', 0.8) : rumputTinggi(rnd, '#CCB25E', 0.5 * k, 14)), { zMin: -7, zMax: -2, depan: 2 }),
    ...sebar(5, (rnd) => akasiaPayung(rnd, 0.75 * k), { zMin: -21, zMax: -12, rnd: acak('akasiaDekat') }),
    hamparanRumput(['#D2BA66', '#B4A452'], 520, 0.2 * k)],
  jauh: () => tanpaBayang(grup(...lingkar(12, (rnd) => akasiaPayung(rnd, 0.85 * k), 15, 21, -PI * 0.05, -PI * 1.15, 'akasiaJauh'),
    ...bukitJauh(6, '#B8A874', 'bukitSerengeti', [20, 25], [9, 2.6, 4]), gunung('#7E8AA0', 8, -34, 13, 14, true), ...deretAwan(6, 'awanSerengeti'))),
})
// padang rumput tepi hutan beriklim sedang (rubah merah): rumput tinggi, bunga liar, kayu rebah, jamur, hutan campuran di belakang
const padangRubah = dunia({
  langit: ['#4A94DE', '#D4EAF8', '#D2E6C0'],
  tanah: ['#7AAE4A', gabung(bintik(['#68A040', '#8CC05A', '#A8C060', '#F2E070', '#FFFFFF', '#C878C8'], 320, 2, 8, 'padangRubah'), (x, w, h) => {
    const rnd = acak('helaiRubah'); x.lineWidth = 1.3
    for (let i = 0; i < 700; i++) { const px = rnd() * w, py = rnd() * h; x.strokeStyle = rnd() > 0.5 ? 'rgba(150,200,90,0.55)' : 'rgba(60,110,40,0.45)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 5, py - 4 - rnd() * 7); x.stroke() }
  }), 2.5],
  dekat: () => [...sebar(14, (rnd, i) => {
    if (i < 3) return rumputTinggi(rnd, '#6EA444', 0.32, 14)
    if (i % 5 === 0) { const p = pohonDaun(rnd, '#3E8A3A'); p.scale.multiplyScalar(1.5); return p }
    if (i % 5 === 1) return grup(...Array.from({ length: 6 }, () => { const b = bunga(rnd, 0.32); b.position.set((rnd() - 0.5) * 0.8, 0, (rnd() - 0.5) * 0.6); return b }))
    if (i % 5 === 2) { const k = kayuRebah(rnd, 0.6); k.add(jamur(rnd, 0.5)); return k }
    if (i % 5 === 3) { const c = cemara(rnd); c.scale.multiplyScalar(1.6); return c }
    return rumputTinggi(rnd, '#7AAE48', 0.45, 16)
  }, { zMin: -7, zMax: -1.6, depan: 3 }), hamparanRumput(['#7CB24C', '#5E9A3C'], 560, 0.16)],
  jauh: () => tanpaBayang(grup(...lingkar(20, (rnd, i) => { const p = i % 3 ? pohonDaun(rnd, ['#3A7A36', '#4E8A3E', '#2E6A30'][i % 3]) : cemara(rnd); p.scale.multiplyScalar(2.2 + rnd()); return p }, 10, 14, -PI * 0.05, -PI * 1.15, 'hutanRubah'),
    ...bukitJauh(6, '#7AAE5A', 'bukitRubah', [18, 24]), gunung('#8AA2B8', -6, -33, 11, 11, false), ...deretAwan(6, 'awanRubah'))),
})
// altiplano Andes (llama): rumput ichu keemasan, bongkah batu berlichen, pagar batu, danau biru, gunung api bersalju, kondor
const altiplano = dunia({
  langit: ['#1E66CC', '#B8D6F2', '#DCD8C0'],
  tanah: ['#A89A62', gabung(bintik(['#948856', '#BCAE72', '#8A7E64', '#76724E', '#9A8C78', '#6E8A4A'], 360, 3, 12, 'puna4'), (x, w, h) => {
    const rnd = acak('kerikilPuna'); for (let i = 0; i < 260; i++) { x.fillStyle = ['rgba(120,110,100,0.6)', 'rgba(170,160,150,0.6)'][i % 2]; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 1.5 + rnd() * 3, 1 + rnd() * 2, rnd() * PI, 0, TAU); x.fill() }
  }), 3],
  dekat: () => [...sebar(14, (rnd, i) => (i < 2 ? rumputTinggi(rnd, '#D2BC6A', 0.4, 14) : i % 4 === 0 ? bongkah(rnd, '#8A8278', '#B8B060', 1.2) : i % 4 === 1 ? rumputTinggi(rnd, '#D8C070', 0.75, 20) : i % 4 === 2 ? pagarBatu(rnd) : rumputTinggi(rnd, '#C8B060', 0.55, 16)), { zMin: -8, zMax: -2, depan: 2 }),
    hamparanRumput(['#C8B46A', '#A89C58'], 500, 0.18)],
  jauh: () => {
    const danau = air(0.02, '#3A78B8', { buram: 0.92, ulang: 30 }); danau.geometry = new THREE.CircleGeometry(1, 40); danau.geometry.rotateX(-PI / 2); danau.scale.set(9, 1, 2.4); danau.position.set(2, 0.02, -15)
    const g = grup(danau, gunung('#6E6A70', -8, -30, 19, 11, true), gunung('#7C7880', 7, -32, 22, 12, true), gunung('#625E66', 18, -27, 14, 9, true), gunung('#848088', -20, -27, 13, 9, true),
      ...bukitJauh(7, '#9A8E62', 'bukitPuna', [17, 22], [8, 2.8, 4]), ...lingkar(3, (rnd) => rumahJerami(rnd), 12, 13, -PI * 0.25, -PI * 0.75, 'rumahPuna'), ...deretAwan(5, 'awanAndes', [11, 15]))
    return tanpaBayang(g)
  },
  tambah: (g) => { const k = kondor(); g.add(k.g); return { tick: (t) => k.tick(t) } },
})

/* ---------- 1. RUSA (rusa timor jantan, Rusa timorensis: bulu cokelat keabuan kasar, dagu dan perut pucat, kaki lebih gelap,
   surai kasar di leher, telinga besar, ekor panjang berujung jumbai gelap, tanduk lyre tiga cabang per sisi; jalan anggun lalu berhenti waspada) ---------- */
function rusa(r) {
  const m = bahanBulu({ dasar: '#7E6248', punggung: '#5E4632', perut: '#C4B092', lebarPerut: 0.18, serat: 1.2, garisSerat: 1.3 })
  const mKepala = bahanBulu({ dasar: '#8A6E50', serat: 0.8, lukis: gabung(pitaBawah('rgba(214,198,168,0.9)', 0.12, 0.15, 0.9), ujungMoncong('#5E4A36', 0.8, 0.06)) })
  const mKaki = bahanBulu({ dasar: '#64503C', serat: 0.9 })
  const mBetis = bahanBulu({ dasar: '#58442F', serat: 0.8, lukis: gradKaki('#64503C', '#3E2E22') })
  const mTel = bahanBulu({ dasar: '#8A6E52', serat: 0.6 }); mTel.side = THREE.DoubleSide
  const mTanduk = bahanBulu({ dasar: '#B8A684', serat: 0.4, tonjol: 3, lukis: gradKaki('#6E5A44', '#E6DCC4', 0.1, 0.9) })
  const tel = []
  const surai = ['#5E4834', '#6E5640', '#4E3C2C']
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.55, 0.93, 0.03, 0.03], [-0.53, 0.95, 0.13, 0.14, 0.16], [-0.45, 0.96, 0.18, 0.18, 0.26], [-0.3, 0.94, 0.185, 0.175, 0.27], [-0.1, 0.93, 0.185, 0.175, 0.26], [0.08, 0.96, 0.18, 0.18, 0.25],
      [0.2, 1.0, 0.15, 0.17, 0.2], [0.28, 1.09, 0.105, 0.12, 0.135], [0.34, 1.2, 0.085, 0.092, 0.098], [0.38, 1.3, 0.068, 0.075, 0.07], [0.4, 1.34, 0.03, 0.03]],
    kepala: {
      pivot: [0.39, 1.33, 0], m: mKepala,
      potongan: [[-0.07, 0.0, 0.055, 0.06, 0.055], [0.0, 0.0, 0.06, 0.062, 0.055], [0.07, -0.03, 0.048, 0.048, 0.046], [0.14, -0.065, 0.035, 0.034, 0.034], [0.2, -0.09, 0.028, 0.026, 0.027], [0.23, -0.1, 0.022, 0.02, 0.02], [0.245, -0.104, 0.01, 0.01]],
      tambah: (kg) => {
        kg.add(bola(0.019, kulit('#1A1412', 0.25), [0.236, -0.097, 0], [0.8, 0.85, 1.25])) // hidung hitam basah
        kg.add(bola(0.026, mKepala, [0.17, -0.118, 0], [1.6, 0.5, 0.9])) // rahang bawah
        kg.add(...duaMata(0.019, 0.045, 0.012, 0.052, { iris: '#1E140C', kelopak: '#4A3626', serong: 0.95 }))
        for (const s of [1, -1]) kg.add(bola(0.01, kulit('#2A1E16'), [0.08, -0.01, s * 0.046], [2, 0.8, 0.6])) // kelenjar di depan mata
        for (const s of [1, -1]) {
          const t = telinga({ panjang: 0.13, lebar: 0.064, tebal: 0.01, runcing: 0.9, m: mTel, mDalam: kulit('#D8C8B0') })
          const e = poros([-0.05, 0.045, s * 0.045], t); e.rotation.set(s * 1.05, s * -0.35, 0.25); kg.add(simpanSudut(e)); tel.push(e)
          // tanduk lyre: batang utama naik ke belakang, cabang alis ke depan, garpu di puncak
          kg.add(bola(0.02, mTanduk, [-0.03, 0.062, s * 0.032], [1, 0.5, 1]))
          kg.add(tanduk([[-0.03, 0.06, s * 0.032], [-0.05, 0.15, s * 0.07], [-0.085, 0.26, s * 0.11], [-0.11, 0.37, s * 0.125], [-0.13, 0.47, s * 0.105]], 0.017, mTanduk, { pangkat: 0.45 }))
          kg.add(tanduk([[-0.04, 0.09, s * 0.045], [0.02, 0.13, s * 0.075], [0.07, 0.2, s * 0.085]], 0.012, mTanduk, { pangkat: 0.6 }))
          kg.add(tanduk([[-0.11, 0.37, s * 0.123], [-0.08, 0.44, s * 0.115], [-0.065, 0.51, s * 0.1]], 0.011, mTanduk, { pangkat: 0.6 }))
        }
      },
    },
    ekor: { pivot: [-0.54, 0.98, 0], ayun: 0.25, buat: () => ekorJumbai([[0, 0, 0], [-0.03, -0.05, 0], [-0.045, -0.13, 0], [-0.045, -0.19, 0]], 0.026, m, ['#3A2A1E', '#4E3A2A'], { pJ: 0.07, rJ: 0.016, n: 12 }) },
    kaki: {
      depan: { hip: [0.17, 0.86, 0.1], a: 0.27, b: 0.28, c: 0.25, ra: 0.088, rb: 0.04, rc: 0.026, rk: 0.023, kaki: () => kuku(0.028, '#2A2420', true) },
      belakang: { hip: [-0.4, 0.92, 0.11], a: 0.3, b: 0.3, c: 0.27, ra: 0.125, rb: 0.042, rc: 0.026, rk: 0.023, kaki: () => kuku(0.028, '#2A2420', true) },
    },
    gaya: { pola: 'jalan', duty: 0.62, langkah: 0.36, angkat: 0.09, bob: 0.01, angguk: 0.04, oleng: 0.015, lipat: [1.25, 0.85], tapak: true },
    kecepatan: selang(r.laju, 5, 3.5),
    tambah: ({ tubuh, badan, kaki }) => {
      warnaiKaki(kaki, { b: mBetis })
      // surai kasar jantan di leher bawah dan tengkuk
      tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 110, u: [0.72, 0.97], v: [0.25, 0.75], condong: [0.1, -1.2, 0], kuat: 0.7, warna: surai, seed: 'suraiRusa', s: [0.6, 1.1] })
        .concat(jumbaiDi(badan.geometry, { n: 50, u: [0.74, 0.98], v: [-0.12, 0.12], condong: [-0.6, 0.3, 0], kuat: 0.7, warna: surai, seed: 'tengkukRusa', s: [0.5, 0.9] })), { r: 0.014, panjang: 0.07, sisi: 4 }))
    },
    gerak: (t, dt, { kepala, ekor, gerakan }) => {
      const d = 1 - gerakan
      // berhenti: kepala tegak waspada lalu menoleh ke arah kamera, sesekali menunduk merumput
      const rumput = halus((sin(t * 0.55) - 0.3) * 2.5)
      kepala.rotation.z += d * (0.12 - rumput * 1.05) + sin(t * 8) * 0.015 * d * rumput
      kepala.rotation.y = d * (1 - rumput) * 0.45 * sin(t * 0.9 + 0.5)
      ekor.rotation.z = 0.1 + d * 0.15 * Math.max(0, sin(t * 6)) // ekor mengibas
      gerakTelinga(tel, t, { ayun: 0.12 + d * 0.2, kedut: 0.6 })
    },
  })
}

/* ---------- 2. BANTENG (banteng Jawa jantan, Bos javanicus: hitam kebiruan, "kaus kaki" putih di bawah lutut, pantat putih besar,
   moncong dan bercak di atas mata putih, punuk bahu tinggi, tameng tanduk di dahi, tanduk melengkung ke atas; jalan berat, berhenti merumput) ---------- */
function banteng(r) {
  const putih = '#EEEAE2'
  // bercak putih besar di pantat (ujung belakang kanvas badan), tepi lembut dari elips berlapis
  const pantatPutih = (x, w, h) => { for (let i = 0; i < 6; i++) { x.fillStyle = i === 5 ? putih : 'rgba(238,234,226,0.22)'; x.beginPath(); x.ellipse(0, h / 2, (0.19 - i * 0.012) * w, (0.46 - i * 0.02) * h, 0, 0, TAU); x.fill() } }
  const m = bahanBulu({ dasar: '#262A32', punggung: '#1A1D24', perut: '#30333A', serat: 0.7, tonjol: 1.1, lukis: pantatPutih })
  const mataPutih = (x, w, h) => { x.fillStyle = 'rgba(238,234,226,0.95)'; for (const v of [0.16, 0.84]) { x.beginPath(); x.ellipse(0.36 * w, v * h, 0.035 * w, 0.045 * h, 0, 0, TAU); x.fill() } }
  const mKepala = bahanBulu({ dasar: '#24272E', serat: 0.6, lukis: gabung(mataPutih, ujungMoncong(putih, 0.82, 0.05), pitaBawah('rgba(238,234,226,0.9)', 0.1, 0.72, 1)) })
  const mKaki = bahanBulu({ dasar: '#22252C', serat: 0.6 })
  const mBetis = bahanBulu({ dasar: '#22252C', serat: 0.5, lukis: gradKaki('#22252C', putih, 0.62, 0.8) })
  const mPutih = bahanBulu({ dasar: putih, serat: 0.4 })
  const mTanduk = bahanBulu({ dasar: '#3A3830', serat: 0.2, tonjol: 2.5, lukis: gradKaki('#8A8270', '#1A1A18', 0.1, 0.7) })
  const tel = []
  return berkaki4(r, {
    m, mKaki,
    // punuk bahu (gumba) tinggi, punggung menurun ke pinggul, leher pendek tebal
    badan: [[-0.72, 0.94, 0.03, 0.03], [-0.7, 0.96, 0.15, 0.14, 0.18], [-0.6, 0.98, 0.22, 0.18, 0.26], [-0.42, 0.97, 0.25, 0.19, 0.3], [-0.2, 0.98, 0.27, 0.21, 0.33], [0.02, 1.02, 0.27, 0.26, 0.34],
      [0.18, 1.04, 0.24, 0.29, 0.33], [0.3, 1, 0.17, 0.22, 0.29], [0.4, 0.98, 0.12, 0.14, 0.2], [0.47, 0.98, 0.09, 0.1, 0.12], [0.5, 0.99, 0.03, 0.03]],
    kepala: {
      pivot: [0.49, 0.99, 0], m: mKepala,
      potongan: [[-0.07, 0.02, 0.1, 0.1, 0.09], [0.02, 0.02, 0.105, 0.1, 0.09], [0.1, -0.03, 0.09, 0.086, 0.085], [0.18, -0.09, 0.074, 0.07, 0.072], [0.25, -0.14, 0.078, 0.064, 0.068, 2.5], [0.3, -0.168, 0.082, 0.06, 0.064, 2.8], [0.33, -0.18, 0.056, 0.045, 0.046], [0.342, -0.185, 0.015, 0.015]],
      tambah: (kg) => {
        kg.add(...duaMata(0.02, 0.085, 0.0, 0.09, { kelopak: '#141416', serong: 1.1, iris: '#2A1A10' }))
        kg.add(...lubangHidung(0.014, 0.335, -0.168, 0.042))
        kg.add(bola(0.06, kulit('#3A3C40', 0.35), [0.33, -0.17, 0], [0.4, 0.6, 1.1])) // cermin hidung gelap
        kg.add(bola(0.06, mTanduk, [-0.05, 0.1, 0], [0.75, 0.32, 1.65])) // tameng tanduk di dahi (jantan)
        for (const s of [1, -1]) {
          const t = telinga({ panjang: 0.14, lebar: 0.06, tebal: 0.012, m: mKepala, mDalam: kulit('#C8B4A4') })
          const e = poros([-0.03, 0.03, s * 0.095], t); e.rotation.set(s * 1.55, 0, -0.3); kg.add(simpanSudut(e)); tel.push(e)
          // tanduk: keluar ke samping lalu melengkung naik, ujung condong ke depan-dalam
          kg.add(tanduk([[-0.06, 0.08, s * 0.07], [-0.065, 0.1, s * 0.15], [-0.045, 0.15, s * 0.205], [-0.005, 0.22, s * 0.21], [0.03, 0.27, s * 0.17]], 0.034, mTanduk, { pangkat: 0.55 }))
        }
        // gelambir kecil di bawah rahang
        kg.add(tanduk([[-0.02, -0.08, 0], [-0.05, -0.14, 0], [-0.1, -0.17, 0]], 0.035, m, { pipih: 0.35, pangkat: 0.6 }))
      },
    },
    ekor: { pivot: [-0.71, 1.04, 0], ayun: 0.25, buat: () => ekorJumbai([[0, 0, 0], [-0.04, -0.12, 0], [-0.05, -0.3, 0], [-0.05, -0.5, 0]], 0.022, m, ['#121418', '#26282C'], { pJ: 0.14, rJ: 0.015 }) },
    kaki: {
      depan: { hip: [0.2, 0.78, 0.15], a: 0.27, b: 0.25, c: 0.2, ra: 0.105, rb: 0.07, rc: 0.048, rk: 0.044, kaki: () => kuku(0.046, '#2A2420', true) },
      belakang: { hip: [-0.52, 0.88, 0.16], a: 0.33, b: 0.28, c: 0.21, ra: 0.15, rb: 0.07, rc: 0.048, rk: 0.044, kaki: () => kuku(0.046, '#2A2420', true) },
    },
    gaya: { pola: 'jalan', duty: 0.65, langkah: 0.42, angkat: 0.07, bob: 0.012, angguk: 0.05, oleng: 0.022, lipat: [1.0, 0.6], tapak: true },
    kecepatan: selang(r.laju, 6, 4),
    tambah: ({ tubuh, kaki }) => {
      warnaiKaki(kaki, { b: mBetis, c: mPutih })
      for (const s of [1, -1]) tubuh.add(bola(0.06, m, [-0.5, 1.1, s * 0.17], [1.2, 0.7, 1])) // tulang pinggul menonjol
    },
    gerak: (t, dt, { kepala, ekor, gerakan }) => {
      const d = 1 - gerakan
      kepala.rotation.z += -0.95 * d + sin(t * 9) * 0.03 * d // menunduk merumput sambil mengunyah
      kepala.rotation.y = sin(t * 0.4) * 0.15 * d
      ekor.rotation.y += sin(t * 2.3) * 0.25 * (0.4 + d) // ekor mengibas lalat
      gerakTelinga(tel, t, { ayun: 0.1, kedut: 0.8 })
    },
  })
}

/* ---------- 3. SERIGALA (serigala abu, Canis lupus: abu agouti dengan pelana punggung gelap, pipi dan perut krem, kerah bulu tebal,
   telinga tegak segitiga, mata kuning, kaki panjang ramping, ekor lebat menjuntai berujung hitam; trot lalu berhenti mengendus, jejak di salju) ---------- */
function serigala(r) {
  const m = bahanBulu({ dasar: '#7A756C', punggung: '#3A3632', perut: '#D8CCB8', lebarPerut: 0.22, serat: 1.6, garisSerat: 1.6, lukis: (x, w, h) => { const rnd = acak('agouti'); for (let i = 0; i < 900; i++) { x.fillStyle = rnd() > 0.5 ? 'rgba(40,36,32,0.18)' : 'rgba(230,220,200,0.18)'; x.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 10, 1.5) } } })
  const mKepala = bahanBulu({ dasar: '#7E7870', punggung: '#4A4640', serat: 1.0, lukis: gabung(pitaBawah('rgba(232,224,208,0.95)', 0.2, 0.1, 1), ujungMoncong('rgba(70,64,58,0.6)', 0.86, 0.05)) })
  const mKaki = bahanBulu({ dasar: '#8E8478', serat: 1.0, lukis: gradKaki('#6E6A62', '#A89A84', 0.2, 0.9) })
  const mBetis = bahanBulu({ dasar: '#968872', serat: 0.9 })
  const mTel = bahanBulu({ dasar: '#6E6A64', serat: 0.8 }); mTel.side = THREE.DoubleSide
  const warnaBulu = ['#7A756C', '#968E82', '#55514C', '#B4A894']
  const tel = []
  const langkah = 0.34
  let jejak = null, pijak = null
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.5, 0.74, 0.03, 0.03], [-0.48, 0.75, 0.11, 0.12, 0.13], [-0.4, 0.75, 0.145, 0.14, 0.16], [-0.25, 0.75, 0.145, 0.14, 0.17], [-0.05, 0.76, 0.15, 0.15, 0.21], [0.12, 0.78, 0.155, 0.16, 0.25],
      [0.24, 0.82, 0.15, 0.15, 0.23], [0.32, 0.88, 0.125, 0.13, 0.15], [0.38, 0.95, 0.1, 0.11, 0.11], [0.42, 1.0, 0.08, 0.085, 0.085], [0.44, 1.02, 0.03, 0.03]],
    kepala: {
      pivot: [0.43, 1.0, 0], m: mKepala,
      potongan: [[-0.09, 0.0, 0.075, 0.075, 0.07], [-0.01, 0.01, 0.085, 0.08, 0.07], [0.06, 0.0, 0.07, 0.064, 0.06], [0.11, -0.028, 0.05, 0.045, 0.05], [0.17, -0.044, 0.04, 0.036, 0.04], [0.22, -0.052, 0.033, 0.03, 0.032], [0.245, -0.054, 0.014, 0.014]],
      tambah: (kg) => {
        kg.add(bola(0.022, kulit('#141210', 0.3), [0.238, -0.04, 0], [0.8, 0.75, 1.15])) // hidung hitam
        kg.add(bola(0.04, mKepala, [0.15, -0.085, 0], [1.9, 0.5, 0.9])) // rahang bawah
        kg.add(...duaMata(0.016, 0.06, 0.03, 0.06, { iris: '#C8962A', kelopak: '#2A2420', serong: 0.6 }))
        for (const s of [1, -1]) {
          const t = telinga({ panjang: 0.1, lebar: 0.055, tebal: 0.012, runcing: 1.4, m: mTel, mDalam: kulit('#D8CCBA') })
          const e = poros([-0.045, 0.065, s * 0.05], t); e.rotation.set(s * 0.32, 0, 0.12); kg.add(simpanSudut(e)); tel.push(e)
        }
        // jambang pipi: bulu mengembang ke belakang-samping
        kg.add(rumbai(Array.from({ length: 30 }, (_, i) => { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2) / 15; return { p: [-0.02 - k * 0.05, -0.02 - k * 0.04, s * 0.075], d: [-0.8, -0.3, s * 0.6], s: 0.7 + (i % 3) * 0.15, c: ['#DCD2C0', '#B4AA9A', '#E8E0D0'][i % 3] } }), { r: 0.014, panjang: 0.06, sisi: 4 }))
      },
    },
    ekor: { pivot: [-0.49, 0.79, 0], ayun: 0.15, buat: () => ekorLebat([[0, 0, 0], [-0.06, -0.05, 0], [-0.1, -0.14, 0], [-0.13, -0.25, 0], [-0.14, -0.34, 0]], [0.03, 0.045, 0.05, 0.045, 0.028], m, { n: 200, panjang: 0.07, r: 0.022, warna: warnaBulu, ujung: '#1E1C1A', seed: 'ekorSerigala' }) },
    kaki: {
      depan: { hip: [0.18, 0.64, 0.085], a: 0.22, b: 0.26, c: 0.12, ra: 0.072, rb: 0.036, rc: 0.028, rk: 0.026, psi0: 0.1, kaki: () => ({ g: grup(bola(0.028, mBetis, [0.014, -0.009, 0], [1.35, 0.62, 1.05])), tinggi: 0.017 }) },
      belakang: { hip: [-0.36, 0.68, 0.09], a: 0.24, b: 0.24, c: 0.16, ra: 0.1, rb: 0.04, rc: 0.028, rk: 0.026, psi0: 0.3, kaki: () => ({ g: grup(bola(0.028, mBetis, [0.014, -0.009, 0], [1.35, 0.62, 1.05])), tinggi: 0.017 }) },
    },
    gaya: { pola: 'trot', duty: 0.5, langkah, angkat: 0.06, bob: 0.01, angguk: 0.02, oleng: 0.012, angguk0: -0.12, lipat: [1.3, 1.0], tapak: true },
    kecepatan: selang(r.laju, 6, 2.6),
    tambah: ({ tubuh, badan, kaki, akar }) => {
      warnaiKaki(kaki, { b: mBetis, c: mBetis })
      // kerah bulu tebal di leher dan bahu, bulu panjang di belakang paha
      tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 300, u: [0.62, 0.97], v: [0, 1], condong: [-1, -0.3, 0], kuat: 0.8, warna: warnaBulu, seed: 'kerahSerigala', s: [0.7, 1.3] })
        .concat(jumbaiDi(badan.geometry, { n: 70, u: [0.05, 0.22], v: [0.25, 0.75], condong: [-0.8, -1, 0], kuat: 0.6, warna: warnaBulu, seed: 'pahaSerigala', s: [0.6, 1] })), { r: 0.016, panjang: 0.075, sisi: 4 }))
      jejak = jejakDanKepul(akar, '#FFFFFF', '#9EB0C8', { umurJejak: 9, buram: 0.75 })
      pijak = pemijak(akar, POLA_TROT, langkah, jejak, 0.03)
    },
    gerak: (t, dt, { kepala, ekor, gerakan, fase, kec, kaki }) => {
      pijak(dt, fase, kec, gerakan, kaki)
      const d = 1 - gerakan
      // berhenti: mengangkat kepala mencium angin lalu menunduk mengendus salju
      const endus = halus((sin(t * 0.8) + 0.2) * 1.5)
      kepala.rotation.z += d * (0.3 - endus * 0.75) + d * sin(t * 13) * 0.01
      kepala.rotation.y = d * sin(t * 0.6) * 0.3
      ekor.rotation.z = -0.1 + 0.08 * sin(t * 1.3)
      gerakTelinga(tel, t, { ayun: 0.08 + 0.15 * d, kedut: 0.5 })
    },
  })
}

/* ---------- 4. ZEBRA (zebra dataran, Equus quagga: garis hitam tegas di atas putih, tegak di badan, menyerong lalu mendatar di pantat,
   mendatar di kaki, garis tengah perut, surai tegak bergaris, moncong hitam, telinga besar berujung hitam, ekor berjumbai; jalan, berhenti merumput) ---------- */
function zebra(r) {
  const putih = '#F4F1EA'
  const m = bahanBulu({ dasar: putih, serat: 0.45, tonjol: 0.7, lukis: garisZebra({ n: 30 }) })
  const mKepala = bahanBulu({ dasar: putih, serat: 0.35, lukis: gabung(garisZebra({ n: 16, perut: false }), ujungMoncong('#1C1816', 0.8, 0.05)) })
  const mKaki = bahanBulu({ dasar: putih, serat: 0.35, lukis: cincin('#1C1816', 9, 0.45) })
  const mBetis = bahanBulu({ dasar: putih, serat: 0.35, lukis: cincin('#1C1816', 8, 0.42) })
  const mKering = bahanBulu({ dasar: putih, serat: 0.3, lukis: gabung(cincin('#1C1816', 6, 0.4), gradKaki('rgba(28,24,22,0)', '#1C1816', 0.6, 0.95)) })
  const mTel = bahanBulu({ dasar: putih, serat: 0.4, lukis: gradKaki('rgba(28,24,22,0)', '#1C1816', 0.55, 0.85) }); mTel.side = THREE.DoubleSide
  const tel = []
  let surai = null
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.62, 1.08, 0.03, 0.03], [-0.6, 1.1, 0.17, 0.17, 0.2], [-0.5, 1.12, 0.235, 0.23, 0.27], [-0.3, 1.08, 0.245, 0.23, 0.3], [-0.08, 1.06, 0.245, 0.23, 0.31], [0.1, 1.08, 0.235, 0.24, 0.31],
      [0.22, 1.12, 0.2, 0.23, 0.27], [0.31, 1.21, 0.135, 0.17, 0.16], [0.38, 1.33, 0.105, 0.135, 0.12], [0.43, 1.43, 0.082, 0.1, 0.085], [0.46, 1.49, 0.03, 0.03]],
    kepala: {
      pivot: [0.45, 1.48, 0], m: mKepala,
      potongan: [[-0.08, 0.0, 0.062, 0.078, 0.072], [0.0, -0.01, 0.068, 0.082, 0.074], [0.1, -0.07, 0.056, 0.066, 0.062], [0.19, -0.135, 0.047, 0.052, 0.052], [0.26, -0.18, 0.045, 0.048, 0.048], [0.31, -0.21, 0.043, 0.04, 0.043], [0.335, -0.225, 0.015, 0.015]],
      tambah: (kg) => {
        kg.add(...duaMata(0.021, 0.055, 0.005, 0.066, { iris: '#1E120C', kelopak: '#1C1816', serong: 1.05 }))
        kg.add(...lubangHidung(0.012, 0.325, -0.205, 0.032))
        for (const s of [1, -1]) {
          const t = telinga({ panjang: 0.13, lebar: 0.055, tebal: 0.01, runcing: 0.9, m: mTel, mDalam: kulit('#E8E0D4') })
          const e = poros([-0.05, 0.075, s * 0.04], t); e.rotation.set(s * 0.25, 0, 0.1); kg.add(simpanSudut(e)); tel.push(e)
        }
      },
    },
    ekor: { pivot: [-0.61, 1.15, 0], ayun: 0.25, buat: () => ekorJumbai([[0, 0, 0], [-0.04, -0.08, 0], [-0.05, -0.22, 0], [-0.05, -0.36, 0]], 0.026, mKaki, ['#141210', '#2A2420'], { pJ: 0.2, rJ: 0.016, n: 18 }) },
    kaki: {
      depan: { hip: [0.2, 0.97, 0.13], a: 0.32, b: 0.32, c: 0.28, ra: 0.11, rb: 0.05, rc: 0.032, rk: 0.03, kaki: () => kuku(0.042, '#1C1816', false, 0.055) },
      belakang: { hip: [-0.48, 1.02, 0.14], a: 0.35, b: 0.34, c: 0.3, ra: 0.15, rb: 0.05, rc: 0.032, rk: 0.03, kaki: () => kuku(0.042, '#1C1816', false, 0.055) },
    },
    gaya: { pola: 'jalan', duty: 0.62, langkah: 0.4, angkat: 0.08, bob: 0.01, angguk: 0.05, oleng: 0.018, lipat: [1.0, 0.6], tapak: true },
    kecepatan: selang(r.laju, 6, 3.5),
    tambah: ({ tubuh, badan, kaki }) => {
      warnaiKaki(kaki, { b: mBetis, c: mKering })
      // surai tegak pendek, bergaris hitam-putih mengikuti garis leher
      const t = [], rnd = acak('suraiZebra')
      for (let i = 0; i < 150; i++) {
        const u = 0.74 + rnd() * 0.27, vv = (rnd() - 0.5) * 0.05
        const { p, n } = badan.geometry.userData.titik(Math.min(u, 0.995), (vv + 1) % 1)
        const f = faseZebra(u, 0), fr = f - Math.floor(f)
        t.push({ p: p.toArray(), d: n.clone().multiplyScalar(1).add(new THREE.Vector3(-0.25, 0.2, 0)).normalize().toArray(), s: 0.75 + rnd() * 0.4, c: fr < 0.48 ? '#1C1816' : rnd() > 0.85 ? '#2A2420' : putih })
      }
      surai = rumbai(t, { r: 0.018, panjang: 0.11, sisi: 4 })
      tubuh.add(surai)
    },
    gerak: (t, dt, { kepala, ekor, gerakan }) => {
      const d = 1 - gerakan
      kepala.rotation.z += -0.95 * d * halus((sin(t * 0.7) + 0.6) * 2) + sin(t * 9) * 0.02 * d // merumput, sesekali mengangkat kepala
      ekor.rotation.y += sin(t * 2.1) * 0.3 * (0.3 + d)
      ekor.rotation.z = 0.08
      gerakTelinga(tel, t, { ayun: 0.18, kedut: 0.7, cepat: 1.3 })
    },
  })
}

/* ---------- 5. RUBAH (rubah merah, Vulpes vulpes: jingga kemerahan, dagu, dada dan ujung ekor putih, "kaus kaki" hitam,
   punggung telinga hitam, moncong runcing, ekor sangat lebat; trot ringan, berhenti memiringkan kepala mendengar tikus di rumput) ---------- */
function rubah(r) {
  const putih = '#F4EEE4'
  const dadaPutih = (x, w, h) => { x.fillStyle = putih; x.beginPath(); x.ellipse(0.9 * w, 0.5 * h, 0.2 * w, 0.24 * h, 0, 0, TAU); x.fill() }
  const m = bahanBulu({ dasar: '#CE621E', punggung: '#B0501A', perut: putih, lebarPerut: 0.16, serat: 1.3, garisSerat: 1.4, lukis: dadaPutih })
  const mKepala = bahanBulu({ dasar: '#D06620', punggung: '#B85A1C', serat: 0.9, lukis: gabung(pitaBawah(putih, 0.2, 0.3, 1, 0.05), ujungMoncong('rgba(206,98,30,0)', 0.9, 0.02)) })
  const mKaki = bahanBulu({ dasar: '#C25C1E', serat: 1.0, lukis: gradKaki('#C25C1E', '#3A2418', 0.5, 0.95) })
  const mHitam = bahanBulu({ dasar: '#24160F', serat: 0.8 })
  const mTel = bahanBulu({ dasar: '#2A1A12', serat: 0.6, lukis: gradKaki('#B85A1C', '#1E140E', 0.0, 0.45) }); mTel.side = THREE.DoubleSide
  const warnaEkor = ['#C85E1E', '#B4521A', '#D8742E', '#A84A18']
  const tel = []
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.3, 0.4, 0.02, 0.02], [-0.28, 0.41, 0.08, 0.085, 0.09], [-0.22, 0.41, 0.1, 0.1, 0.1], [-0.1, 0.41, 0.1, 0.095, 0.1], [0.02, 0.42, 0.1, 0.1, 0.12], [0.12, 0.44, 0.1, 0.1, 0.13],
      [0.19, 0.47, 0.09, 0.09, 0.11], [0.24, 0.51, 0.07, 0.072, 0.075], [0.27, 0.55, 0.058, 0.06, 0.058], [0.285, 0.575, 0.02, 0.02]],
    kepala: {
      pivot: [0.28, 0.57, 0], m: mKepala,
      potongan: [[-0.06, 0.0, 0.055, 0.055, 0.05], [-0.01, 0.01, 0.062, 0.058, 0.05], [0.04, 0.0, 0.05, 0.045, 0.042], [0.08, -0.02, 0.032, 0.028, 0.03], [0.12, -0.03, 0.022, 0.02, 0.021], [0.15, -0.034, 0.016, 0.014, 0.015], [0.162, -0.035, 0.007, 0.007]],
      tambah: (kg) => {
        kg.add(bola(0.011, kulit('#141010', 0.3), [0.158, -0.031, 0], [0.9, 0.8, 1.2])) // hidung hitam
        kg.add(bola(0.022, kulit(putih), [0.1, -0.05, 0], [1.9, 0.45, 0.8])) // rahang bawah putih
        kg.add(...duaMata(0.012, 0.045, 0.018, 0.04, { iris: '#C88A20', kelopak: '#1E140E', serong: 0.6 }))
        for (const s of [1, -1]) {
          const t = telinga({ panjang: 0.085, lebar: 0.05, tebal: 0.008, runcing: 1.5, m: mTel, mDalam: kulit('#EEE2D0') })
          const e = poros([-0.022, 0.048, s * 0.034], t); e.rotation.set(s * 0.28, 0, 0.06); kg.add(simpanSudut(e)); tel.push(e)
        }
        // jambang pipi putih
        kg.add(rumbai(Array.from({ length: 16 }, (_, i) => { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2) / 8; return { p: [0.0 - k * 0.03, -0.025 - k * 0.012, s * 0.05], d: [-0.6, -0.4, s * 0.7], s: 0.7 + (i % 3) * 0.15, c: i % 3 ? putih : '#E8D8C4' } }), { r: 0.012, panjang: 0.04, sisi: 4 }))
      },
    },
    ekor: { pivot: [-0.29, 0.43, 0], ayun: 0.2, buat: () => ekorLebat([[0, 0, 0], [-0.07, -0.02, 0], [-0.15, -0.06, 0], [-0.23, -0.09, 0], [-0.3, -0.1, 0], [-0.36, -0.09, 0]], [0.028, 0.05, 0.062, 0.062, 0.05, 0.028], m, { n: 280, panjang: 0.07, r: 0.024, warna: warnaEkor, ujung: putih, seed: 'ekorRubah' }) },
    kaki: {
      depan: { hip: [0.14, 0.34, 0.06], a: 0.13, b: 0.14, c: 0.06, ra: 0.045, rb: 0.02, rc: 0.015, rk: 0.014, psi0: 0.1, kaki: () => ({ g: grup(bola(0.018, mHitam, [0.008, -0.006, 0], [1.35, 0.62, 1.05])), tinggi: 0.012 }) },
      belakang: { hip: [-0.2, 0.36, 0.065], a: 0.14, b: 0.14, c: 0.08, ra: 0.06, rb: 0.022, rc: 0.015, rk: 0.014, psi0: 0.3, kaki: () => ({ g: grup(bola(0.018, mHitam, [0.008, -0.006, 0], [1.35, 0.62, 1.05])), tinggi: 0.012 }) },
    },
    gaya: { pola: 'trot', duty: 0.48, langkah: 0.22, angkat: 0.05, bob: 0.008, angguk: 0.02, oleng: 0.01, lipat: [1.3, 1.0], tapak: true },
    kecepatan: selang(r.laju, 5, 3),
    tambah: ({ kaki }) => warnaiKaki(kaki, { b: mHitam, c: mHitam }),
    gerak: (t, dt, { kepala, ekor, gerakan }) => {
      const d = 1 - gerakan
      // berhenti: menunduk ke rumput, kepala dimiringkan kiri-kanan mendengarkan tikus
      kepala.rotation.z += -0.45 * d
      kepala.rotation.x = d * 0.35 * sin(t * 1.2)
      kepala.rotation.y = d * 0.25
      ekor.rotation.z = 0.05 + 0.12 * d + 0.04 * sin(t * 1.6)
      gerakTelinga(tel, t, { dasar: -0.1 * d, ayun: 0.1 + 0.2 * d, kedut: 0.5, cepat: 1.4 })
    },
  })
}

/* ---------- 6. JERAPAH (jerapah retikulata: bercak poligon cokelat-oranye bergaris krem tipis, kaki bawah pucat, dua ossicone berjumbai hitam,
   leher sangat panjang bersurai pendek, punggung miring dari bahu tinggi ke pinggul, ekor panjang berjumbai; berjalan pace, leher mengangguk tiap langkah) ---------- */
function jerapah(r) {
  const krem = '#EEDFC0'
  const mBadan = bahanBulu({ dasar: krem, serat: 0.4, tonjol: 0.6, lukis: retikulasi({ sel: [9, 6], garis: 0.09, seed: 'badanJrp', pudar: (u, v) => halus((Math.min(v, 1 - v) * 2 - 0.78) / 0.15) * 0.75 }) })
  const mLeher = bahanBulu({ dasar: krem, serat: 0.4, tonjol: 0.6, lukis: retikulasi({ sel: [10, 3], garis: 0.1, seed: 'leherJrp' }) })
  const mKepala = bahanBulu({ dasar: '#D8B07A', serat: 0.4, lukis: gabung(retikulasi({ sel: [5, 4], garis: 0.22, seed: 'kepalaJrp', gelap: ['#B0703C', '#A86838'], pudar: (u) => halus((u - 0.45) / 0.15) }), ujungMoncong('#7A5A44', 0.86, 0.06)) })
  const mKaki = bahanBulu({ dasar: krem, serat: 0.4, lukis: retikulasi({ sel: [6, 3], garis: 0.12, seed: 'pahaJrp', pudar: (u) => halus((u - 0.55) / 0.35) }) })
  const mBetis = bahanBulu({ dasar: krem, serat: 0.4, lukis: retikulasi({ sel: [7, 3], garis: 0.16, seed: 'betisJrp', muat: 0.85, pudar: (u) => halus((u - 0.05) / 0.5) }) })
  const mPucat = bahanBulu({ dasar: '#F2E8D4', serat: 0.3 })
  const mHitam = kulit('#1E1814', 0.8)
  const tel = []
  let kepalaJ = null, lidah = null
  return berkaki4(r, {
    m: mBadan, mKaki,
    // punggung miring: bahu tinggi (pangkal leher), turun ke pinggul
    badan: [[-0.42, 0.88, 0.03, 0.03], [-0.4, 0.9, 0.12, 0.12, 0.14], [-0.32, 0.92, 0.16, 0.15, 0.19], [-0.18, 0.95, 0.17, 0.16, 0.21], [-0.02, 0.99, 0.175, 0.18, 0.22], [0.12, 1.03, 0.17, 0.2, 0.22],
      [0.22, 1.06, 0.14, 0.19, 0.19], [0.29, 1.09, 0.1, 0.14, 0.14], [0.32, 1.12, 0.05, 0.05]],
    kepala: {
      // "kepala" berkaki4 = leher (satu loft dari bahu ke tengkuk); kepala sebenarnya poros di ujung leher supaya tetap datar saat leher mengangguk
      pivot: [0.22, 1.08, 0], m: mLeher,
      potongan: [[-0.05, -0.05, 0.1, 0.13, 0.15], [0.03, 0.1, 0.088, 0.095, 0.105], [0.11, 0.34, 0.072, 0.072, 0.078], [0.18, 0.6, 0.06, 0.058, 0.062], [0.23, 0.82, 0.052, 0.05, 0.052], [0.26, 0.94, 0.047, 0.046, 0.046], [0.27, 0.99, 0.02, 0.02]],
      tambah: (leher) => {
        // surai pendek kemerahan di belakang leher (cari sisi loft yang menghadap ke belakang)
        const geo = leher.children[0].geometry
        const vBel = geo.userData.titik(0.5, 0).n.x < geo.userData.titik(0.5, 0.5).n.x ? 0 : 0.5
        const rnd = acak('suraiJrp'), t = []
        for (let i = 0; i < 120; i++) { const u = 0.08 + rnd() * 0.88, { p, n } = geo.userData.titik(u, (vBel + (rnd() - 0.5) * 0.04 + 1) % 1); t.push({ p: p.toArray(), d: n.toArray(), s: 0.7 + rnd() * 0.4, c: ['#8A4A24', '#7A3E1E', '#9A5A2E'][i % 3] }) }
        leher.add(rumbai(t, { r: 0.014, panjang: 0.05, sisi: 4 }))
        kepalaJ = poros([0.26, 0.97, 0]); kepalaJ.scale.setScalar(1.25); leher.add(kepalaJ)
        kepalaJ.add(jaring(loft([[-0.06, 0.0, 0.045, 0.05, 0.05], [0.0, 0.0, 0.05, 0.055, 0.052], [0.06, -0.025, 0.042, 0.045, 0.044], [0.12, -0.055, 0.034, 0.035, 0.035], [0.17, -0.08, 0.03, 0.03, 0.031], [0.2, -0.093, 0.028, 0.026, 0.027], [0.215, -0.098, 0.012, 0.012]], { segU: 32, segV: 22 }), mKepala))
        kepalaJ.add(...duaMata(0.016, 0.025, 0.01, 0.046, { iris: '#1A0E08', kelopak: '#2A1A10', serong: 1.0 }))
        kepalaJ.add(...lubangHidung(0.008, 0.2, -0.085, 0.022))
        kepalaJ.add(bola(0.03, mKepala, [0.06, 0.035, 0], [1.2, 0.6, 0.9])) // ossicone tengah (benjol dahi)
        lidah = bola(0.012, kulit('#3A2A44', 0.4), [0.2, -0.11, 0], [2.4, 0.5, 1]); lidah.scale.setScalar(0.001); kepalaJ.add(lidah) // lidah ungu kehitaman
        for (const s of [1, -1]) {
          // ossicone: tanduk tulang berlapis kulit, ujung berjumbai rambut hitam
          kepalaJ.add(tanduk([[-0.03, 0.03, s * 0.022], [-0.04, 0.075, s * 0.028], [-0.05, 0.11, s * 0.03]], 0.016, mKepala, { pangkat: 0.12 }))
          kepalaJ.add(bola(0.016, mHitam, [-0.05, 0.115, s * 0.03], [1, 0.8, 1]))
          const t2 = telinga({ panjang: 0.085, lebar: 0.034, tebal: 0.008, runcing: 1.1, m: mKepala, mDalam: kulit('#F0E4D0') })
          const e = poros([-0.055, 0.025, s * 0.04], t2); e.rotation.set(s * 1.25, s * -0.3, -0.2); kepalaJ.add(simpanSudut(e)); tel.push(e)
        }
      },
    },
    ekor: { pivot: [-0.41, 0.96, 0], ayun: 0.15, buat: () => ekorJumbai([[0, 0, 0], [-0.03, -0.1, 0], [-0.04, -0.3, 0], [-0.04, -0.48, 0]], 0.017, mBadan, ['#141010', '#2A201A'], { pJ: 0.17, rJ: 0.012, n: 22 }) },
    kaki: {
      depan: { hip: [0.16, 0.9, 0.1], a: 0.3, b: 0.3, c: 0.26, ra: 0.088, rb: 0.04, rc: 0.026, rk: 0.024, kaki: () => kuku(0.034, '#2A2420', true) },
      belakang: { hip: [-0.3, 0.86, 0.11], a: 0.3, b: 0.3, c: 0.24, ra: 0.11, rb: 0.042, rc: 0.026, rk: 0.024, kaki: () => kuku(0.034, '#2A2420', true) },
    },
    gaya: { pola: 'pace', duty: 0.6, langkah: 0.5, angkat: 0.08, bob: 0.01, angguk: 0.06, oleng: 0.03, lipat: [1.1, 0.7], tapak: true },
    kecepatan: selang(r.laju, 7, 4),
    tambah: ({ kaki }) => warnaiKaki(kaki, { b: mBetis, c: mPucat }),
    gerak: (t, dt, { kepala, ekor, gerakan, fase }) => {
      const d = 1 - gerakan
      // berjalan: leher mengayun maju-mundur tiap langkah; berhenti: leher ditegakkan meraih daun akasia, lidah menjulur
      const raih = halus((sin(t * 0.6) + 0.3) * 1.8)
      kepala.rotation.z += sin(fase * TAU * 2) * 0.035 * gerakan + d * (0.12 * raih - 0.05)
      kepalaJ.rotation.z = -kepala.rotation.z * 0.7 + d * raih * 0.35 + sin(t * 0.9) * 0.03
      kepalaJ.rotation.y = d * (1 - raih) * 0.35 * sin(t * 0.5)
      lidah.scale.setScalar(Math.max(0.001, d * raih * halus(sin(t * 3) * 2)))
      ekor.rotation.y += sin(t * 1.8) * 0.25 * (0.3 + d)
      gerakTelinga(tel, t, { ayun: 0.12, kedut: 0.6 })
    },
  })
}

/* ---------- 7. LLAMA (llama Andes: leher panjang tegak, kepala kecil bermuka panjang, telinga pisang melengkung ke dalam berumbai benang warna,
   bibir belah, wol panjang bergelombang putih berbercak cokelat di badan dan leher, "celana" wol di paha, kaki bawah ramping; berjalan pace) ---------- */
function llama(r) {
  const putih = '#F2EBDF', cokelat = '#8E5630'
  // pola warna: leher dan kepala cokelat kastanye, pelana cokelat di punggung, badan dan kaki putih krem
  const cok = (u, v) => { const s = Math.min(v, 1 - v) * 2; return u > 0.7 ? 1 : u > 0.62 ? halus((u - 0.62) / 0.08) : (u > 0.3 && u < 0.56 ? (1 - halus((s - 0.42) / 0.1)) * halus((u - 0.3) / 0.04) * (1 - halus((u - 0.52) / 0.04)) : 0) }
  const lukisLlama = (x, w, h) => {
    const img = x.getImageData(0, 0, w, h), d = img.data, C = rgb(cokelat)
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const a = cok(px / w, py / h), k = (py * w + px) * 4; for (let c = 0; c < 3; c++) d[k + c] = d[k + c] * (1 - a) + C[c] * a }
    x.putImageData(img, 0, 0)
    const rnd = acak('wolLlama4'); x.lineWidth = 2
    for (let i = 0; i < 1700; i++) { x.strokeStyle = rnd() > 0.45 ? 'rgba(255,255,255,0.3)' : 'rgba(90,60,30,0.22)'; x.beginPath(); x.arc(rnd() * w, rnd() * h, 2 + rnd() * 4, rnd() * TAU, rnd() * TAU + 4); x.stroke() }
  }
  const m = bahanBulu({ dasar: putih, serat: 0.9, tonjol: 2.6, lukis: lukisLlama })
  const mKepala = bahanBulu({ dasar: '#94603A', serat: 0.6, lukis: gabung(pitaBawah('rgba(160,112,72,0.9)', 0.15, 0.4, 1), ujungMoncong('#6A4428', 0.88, 0.05)) })
  const mKaki = bahanBulu({ dasar: '#EFE6D8', serat: 0.8 })
  const mBetis = bahanBulu({ dasar: '#EDE4D4', serat: 0.6, lukis: gradKaki('#EFE6D8', '#D8CCB8', 0.3, 1) })
  const warnaWol = (u, v, rnd) => { const a = cok(u, v); return a > 0.5 ? (rnd() > 0.5 ? '#94603A' : '#84522E') : (rnd() > 0.5 ? '#F6F0E6' : '#EADFCE') }
  const benang = ['#E8336A', '#F2A81E', '#2A9AD8', '#E85A2A', '#7A3AB8']
  const tel = []
  let rahang = null
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.46, 0.84, 0.03, 0.03], [-0.44, 0.86, 0.12, 0.13, 0.14], [-0.36, 0.87, 0.165, 0.16, 0.18], [-0.18, 0.86, 0.17, 0.155, 0.185], [0.0, 0.86, 0.17, 0.155, 0.19], [0.15, 0.88, 0.155, 0.155, 0.175],
      [0.24, 0.93, 0.115, 0.125, 0.125], [0.28, 1.03, 0.08, 0.085, 0.085], [0.305, 1.16, 0.07, 0.072, 0.072], [0.32, 1.3, 0.064, 0.066, 0.066], [0.33, 1.42, 0.058, 0.058, 0.058], [0.335, 1.49, 0.03, 0.03]],
    kepala: {
      pivot: [0.33, 1.49, 0], m: mKepala,
      potongan: [[-0.065, 0.0, 0.052, 0.058, 0.052], [0.0, 0.0, 0.058, 0.06, 0.052], [0.06, -0.02, 0.046, 0.045, 0.045], [0.11, -0.035, 0.037, 0.036, 0.037], [0.15, -0.043, 0.032, 0.029, 0.031], [0.172, -0.046, 0.026, 0.022, 0.025], [0.182, -0.047, 0.01, 0.01]],
      tambah: (kg) => {
        // jambul wol di ubun-ubun
        kg.add(gumpal(kg.children[0].geometry, { n: 22, u: [0, 0.28], v: [-0.16, 0.16], r: [0.018, 0.026], warna: ['#9A6640', '#8A5832', '#A87048'], seed: 'jambulLlama4' }))
        kg.add(...duaMata(0.018, 0.045, 0.018, 0.05, { iris: '#140C08', kelopak: '#2A1A10', serong: 0.95 }))
        kg.add(...lubangHidung(0.007, 0.172, -0.03, 0.016))
        kg.add(kotak(0.004, 0.026, 0.003, kulit('#3A2416'), [0.181, -0.052, 0], null, 0)) // bibir atas terbelah
        rahang = poros([0.09, -0.06, 0], bola(0.03, mKepala, [0.05, -0.005, 0], [1.9, 0.5, 0.85])); kg.add(rahang) // rahang bawah (mengunyah)
        for (const s of [1, -1]) {
          // telinga pisang: naik lalu melengkung ke dalam; rumbai benang warna-warni menggantung di tengahnya
          const e = poros([-0.025, 0.035, s * 0.03], tanduk([[0, 0, 0], [0.0, 0.05, s * 0.02], [-0.005, 0.1, s * 0.016], [-0.015, 0.14, s * -0.006]], 0.022, mKepala, { pangkat: 0.45, pipih: 0.45, sisi: [1, 0, 0] }))
          e.add(rumbai(Array.from({ length: 10 }, (_, i) => ({ p: [0.004, 0.065, s * 0.035], d: [(i % 3 - 1) * 0.25, -1, s * (0.2 + (i % 2) * 0.2)], s: 0.8 + (i % 4) * 0.1, c: benang[i % benang.length] })), { r: 0.006, panjang: 0.06, sisi: 3 }))
          e.add(bola(0.012, kulit(benang[s > 0 ? 0 : 2], 0.9), [0.004, 0.068, s * 0.03]))
          kg.add(simpanSudut(e)); tel.push(e)
        }
      },
    },
    ekor: { pivot: [-0.45, 0.92, 0], ayun: 0.2, buat: () => grup(bola(0.05, m, [-0.05, 0.015, 0], [1.4, 0.9, 0.9]), bola(0.035, m, [-0.1, 0.0, 0], [1.2, 0.9, 0.9])) },
    kaki: {
      depan: { hip: [0.17, 0.74, 0.095], a: 0.28, b: 0.27, c: 0.17, ra: 0.07, rb: 0.03, rc: 0.023, rk: 0.021, kaki: () => kuku(0.024, '#3A3028', true) },
      belakang: { hip: [-0.32, 0.77, 0.1], a: 0.29, b: 0.28, c: 0.18, ra: 0.09, rb: 0.03, rc: 0.023, rk: 0.021, kaki: () => kuku(0.024, '#3A3028', true) },
    },
    gaya: { pola: 'pace', duty: 0.6, langkah: 0.32, angkat: 0.06, bob: 0.008, angguk: 0.02, oleng: 0.035, lipat: [1.1, 0.6], tapak: true },
    kecepatan: selang(r.laju, 5, 3),
    tambah: ({ tubuh, badan, kaki }) => {
      warnaiKaki(kaki, { b: mBetis, c: mBetis })
      // wol tebal bergelombang di badan dan leher, rumbai wol panjang menjuntai di sisi bawah badan, "celana" wol di paha
      // wol tebal: helai-helai menjuntai ke bawah-belakang (lebih panjang di badan, pendek di leher)
      tubuh.add(rumbai(helaiPola(badan.geometry, { n: 700, u: [0.03, 0.66], v: [0, 1], condong: [-0.35, -0.9, 0], kuat: 0.7, seed: 'wolLlama4' }, warnaWol), { r: 0.024, panjang: 0.075, sisi: 4 }))
      tubuh.add(rumbai(helaiPola(badan.geometry, { n: 380, u: [0.62, 0.97], v: [0, 1], condong: [-0.2, -0.8, 0], kuat: 0.9, seed: 'wolLeher4', s: [0.6, 1] }, warnaWol), { r: 0.02, panjang: 0.05, sisi: 4 }))
      tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 160, u: [0.1, 0.66], v: [0.28, 0.72], condong: [0, -1.6, 0], kuat: 0.4, warna: ['#F2EADC', '#E6DACA', '#F8F2E8'], seed: 'juntaiLlama', s: [0.7, 1.2], tanam: 0.02 }), { r: 0.02, panjang: 0.11, sisi: 4 }))
      tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 70, u: [0.66, 0.92], v: [0.3, 0.7], condong: [0.3, -1.2, 0], kuat: 0.5, warna: ['#94603A', '#84522E', '#A06A40'], seed: 'juntaiLeher', s: [0.6, 1], tanam: 0.02 }), { r: 0.018, panjang: 0.08, sisi: 4 }))
      for (const L of kaki) L.pangkal.add(rumbai(helaiPola(L.pangkal.children[0].geometry, { n: 60, u: [0.1, 0.8], v: [0, 1], condong: [0, -1, 0], kuat: 0.6, seed: 'celana' + L.hip[0] + L.hip[2] }, (u, v, rnd) => warnaWol(0.1, 0.5, rnd)), { r: 0.018, panjang: 0.05, sisi: 4 }))
    },
    gerak: (t, dt, { kepala, gerakan }) => {
      const d = 1 - gerakan
      kepala.rotation.z += sin(t * 0.8) * 0.12 * d; kepala.rotation.y = sin(t * 0.5) * 0.4 * d // berhenti, menoleh waspada
      rahang.rotation.y = sin(t * 6) * 0.12 * d; rahang.rotation.z = -Math.abs(sin(t * 6)) * 0.06 * d // memamah biak (rahang ke samping)
      gerakTelinga(tel, t, { ayun: 0.15, kedut: 0.6 })
    },
  })
}

export const RESEP_MAMALIA4 = {
  rusa: resep(rusa, { dunia: tepiHutanTropis, laju: 0.57, siap: kameraRendah({ kabut: ['#CFE0B8', 12, 42] }) }),
  banteng: resep(banteng, { dunia: baluran, laju: 0.62, siap: kameraRendah({ kabut: ['#E6D6A6', 12, 44] }) }),
  serigala: resep(serigala, { dunia: hutanSalju, laju: 1.6, siap: kameraRendah({ kabut: ['#E8EEF4', 9, 34] }) }),
  zebra: resep(zebra, { dunia: sabanaAfrika(1.3), laju: 0.8, siap: kameraRendah({ kabut: ['#EAD9A8', 12, 44] }) }),
  rubah: resep(rubah, { dunia: padangRubah, laju: 1.65, siap: kameraRendah({ kabut: ['#D2E6C0', 9, 34], naik: 0.08 }) }),
  jerapah: resep(jerapah, { dunia: sabanaAfrika(1.6), laju: 0.48, siap: kameraRendah({ kabut: ['#EAD9A8', 12, 46], naik: 0.04, jarak: 0.92 }) }),
  llama: resep(llama, { dunia: altiplano, laju: 0.66, siap: kameraRendah({ kabut: ['#CCDAEA', 26, 95], naik: 0.02 }) }),
}
