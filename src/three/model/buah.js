import * as THREE from 'three'
import { acak, bahan, kanvas, tabung, TAU } from './alat.js'
import {
  alaskan, badan, permukaan, belahBujur, belahLintang, bentukDuri, bentukRambut, cangkir, daun, deret, garisBujur, garisLintang,
  iris, kelopak, lukisIsi, lukisKulit, mesh, tangkai, taburan, utuh,
} from './buahAlat.js'
import DATA from './buahData.js'
import { KHUSUS } from './buahKhusus.js'

/* Resep 3D 100 buah Kenal kata. Bentuk, kulit, isi belahan, dan hiasan tiap buah ada di buahData.js
   (hasil riset bentuk asli: warna dan tekstur kulit, tangkai/daun/kelopak, isi saat dibelah, tumbuh bergerombol atau tidak).
   Susunan baku: buah utuh (berputar pelan memamerkan semua sisi) + belahan/irisan di sebelahnya, di atas talenan kayu.
   Buah kecil ditumpuk beberapa butir, buah bertandan disusun di tangkainya (buahKhusus.js). */

const SUDUT = Math.atan2(0.62, 0.7) // sumbu +z lokal menghadap kamera 'serong', sumbu x lokal mendatar di layar

// ---------- panggung: talenan kayu di atas meja bertaplak kotak-kotak ----------
let teksKayu, teksTaplak
function alas() {
  teksKayu ??= kanvas(512, 512, (x, w, h) => {
    x.fillStyle = '#C8955C'; x.fillRect(0, 0, w, h)
    const rnd = acak('kayu')
    for (let i = 0; i < 90; i++) {
      const y = rnd() * h
      x.strokeStyle = `rgba(${rnd() < 0.5 ? '120,72,34' : '235,190,130'},${0.12 + rnd() * 0.2})`; x.lineWidth = 1 + rnd() * 3
      x.beginPath(); x.moveTo(0, y)
      for (let xx = 0; xx <= w; xx += 16) x.lineTo(xx, y + Math.sin(xx * 0.01 + i) * 6 + (rnd() - 0.5) * 2)
      x.stroke()
    }
  })
  teksTaplak ??= kanvas(256, 256, (x, w, h) => {
    x.fillStyle = '#FFF8EE'; x.fillRect(0, 0, w, h)
    x.fillStyle = 'rgba(232,96,96,0.55)'
    for (let i = 0; i < 8; i += 2) { x.fillRect(i * 32, 0, 32, h); x.fillRect(0, i * 32, w, 32) }
  })
  teksTaplak.wrapS = teksTaplak.wrapT = THREE.RepeatWrapping; teksTaplak.repeat.set(5, 5)
  const g = new THREE.Group()
  const papan = tabung(1.42, 1.42, 0.1, new THREE.MeshStandardMaterial({ map: teksKayu, roughness: 0.62 }), [0, -0.05, 0], null, 64)
  const tepi = tabung(1.44, 1.44, 0.06, bahan('#A8743E', { kasar: 0.7 }), [0, -0.07, 0], null, 64)
  const meja = tabung(3.4, 3.4, 0.04, new THREE.MeshStandardMaterial({ map: teksTaplak, roughness: 0.95 }), [0, -0.12, 0], null, 64)
  meja.receiveShadow = true
  g.add(papan, tepi, meja)
  return { grup: g, tick: () => {}, latar: '#FFF1DC' }
}

// ---------- bahan & potongan dari spesifikasi ----------
function siapkan(nama, sp) {
  const B = badan(sp.bentuk)
  const kulit = lukisKulit(B, { benih: nama, ...sp.kulit })
  let ib, il
  return {
    nama, sp, B, kulit,
    get isiB() { return (ib ??= lukisIsi('bujur', garisBujur(B), { ...sp.isi, ...sp.isiB }, nama)) },
    get isiL() { return (il ??= lukisIsi('lintang', garisLintang(B, 0.5), { ...sp.isi, ...sp.isiL }, nama)) },
  }
}

// bentuk taburan menurut jenisnya
function bentukTabur(t) {
  if (t.jenis === 'duri') return bentukDuri(t.r ?? 0.03, t.h ?? 0.08, t.seg ?? 5)
  if (t.jenis === 'rambut') return bentukRambut(t.h ?? 0.2, t.r ?? 0.012, t.lentik ?? 0.08)
  if (t.jenis === 'butir') return new THREE.SphereGeometry(t.r ?? 0.05, 9, 7).translate(0, (t.r ?? 0.05) * (t.benam ?? 0.3), 0)
  if (t.jenis === 'biji') return new THREE.SphereGeometry(1, 8, 6).scale(t.r ?? 0.01, (t.r ?? 0.01) * 0.6, (t.r ?? 0.01) * 1.5)
  if (t.jenis === 'sisik') return daun({ panjang: t.h ?? 0.15, lebar: t.r ?? 0.05, lipat: 0.2, lengkung: t.lengkung ?? -0.3, nu: 6, nv: 4 }).geometry
  return new THREE.SphereGeometry(1, 8, 6).scale(t.r ?? 0.03, t.h ?? 0.015, t.r ?? 0.03) // benjol
}
function bahanTabur(t) {
  if (t.ujungWarna) { // gradasi warna dari pangkal ke ujung (sisik buah naga hijau di ujung)
    const [a, b] = t.ujungWarna
    const map = kanvas(4, 64, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, a); g.addColorStop(0.55, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h) })
    return new THREE.MeshStandardMaterial({ map, roughness: t.kasar ?? 0.5, side: THREE.DoubleSide })
  }
  if (t.jenis === 'sisik') return new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: t.kasar ?? 0.5, side: THREE.DoubleSide })
  return new THREE.MeshStandardMaterial({ color: t.warna ? '#FFFFFF' : '#FFFFFF', roughness: t.kasar ?? 0.6 })
}
function tabur(c, saring) {
  const g = []
  for (const [i, t] of (c.sp.hias?.tabur ?? []).entries()) {
    const B2 = saring ? { ...c.B, pos: c.B.pos, normal: c.B.normal } : c.B
    const im = taburan(B2, {
      n: t.n ?? 200, geo: bentukTabur(t), mat: bahanTabur(t), ukuran: t.ukuran ?? [0.8, 1.2], warna: t.ujungWarna ? null : t.warna ?? ['#888', '#999'],
      s0: t.s0 ?? (saring?.s0 ?? 0.03), s1: Math.min(t.s1 ?? 0.97, saring?.s1 ?? 1), benih: c.nama + i, rebah: t.rebah ?? 0, rapat: t.rapat ?? 1, skala: t.skala,
    })
    if (saring?.bujur) { // hanya separuh (th 0..PI): sembunyikan yang di sisi lain dengan skala 0
      const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3()
      for (let k = 0; k < im.count; k++) { im.getMatrixAt(k, m); m.decompose(p, q, s); if (p.z < 0.005) { s.setScalar(0); m.compose(p, q, s); im.setMatrixAt(k, m) } }
    }
    g.push(im)
  }
  return g
}

// buah utuh + tangkai, daun, kelopak, taburan; mengembalikan grup (berdiri di sumbu y)
function buahUtuh(c, o = {}) {
  const { B, sp } = c
  const g = new THREE.Group()
  g.add(utuh(B, o.kulit ?? c.kulit, o.nu, o.nv))
  tabur(c).forEach((x) => g.add(x))
  const h = sp.hias ?? {}
  const atas = B.pos(0, 1), bawah = B.pos(0, 0)
  const goyang = []
  if (h.kelopak) for (const k of [h.kelopak].flat()) g.add(kelopak(k.bawah ? bawah : atas.clone().add(new THREE.Vector3(0, k.naik ?? -0.005, 0)), k.bawah ? { turun: Math.PI - (k.turun ?? 1.9), ...k } : k))
  if (h.tangkai && !o.tanpaTangkai) {
    const t = tangkai(atas, h.tangkai)
    g.add(t)
    for (const d of [h.daun ?? []].flat()) {
      const piv = new THREE.Group(); piv.position.copy(atas).add(new THREE.Vector3(0, (h.tangkai.panjang ?? 0.2) * (d.naik ?? 0.35), 0)); piv.rotation.y = d.arah ?? 0.5
      const lf = daun(d); lf.rotation.z = -(d.sudut ?? 1.15)
      piv.add(lf); g.add(piv); goyang.push(piv)
    }
  }
  if (h.pantat) { const m = mesh(new THREE.SphereGeometry(B.R * 0.06, 10, 6), bahan(h.pantat, { kasar: 0.9 })); m.scale.y = 0.35; m.position.copy(bawah); g.add(m) }
  if (h.mahkota) g.add(KHUSUS.mahkota(atas, h.mahkota))
  g.userData.goyang = goyang
  return g
}

// potongan menurut spesifikasi; mengembalikan objek yang sudah diputar menghadap kamera
function potongan(c, p) {
  const { B } = c
  let o
  if (p.j === 'bujur') {
    o = belahBujur(B, c.kulit, c.isiB)
    tabur(c, { bujur: true }).forEach((x) => o.add(x))
    if (p.biji3d) { const b = p.biji3d; const s = mesh(new THREE.SphereGeometry(b.r, 24, 16), bahan(b.warna, { kasar: b.kasar ?? 0.35 })); s.position.set(B.geser(b.s ?? 0.45) + (b.x ?? 0), B.y(b.s ?? 0.45), 0); s.scale.z = b.timbul ?? 0.55; o.add(s) }
    if (p.ulas3d) { // daging berbentuk umbi yang menyembul dari bidang belahan (durian, nangka)
      const u = p.ulas3d, m = new THREE.MeshPhysicalMaterial({ color: u.warna, roughness: 0.35, clearcoat: 0.5 })
      const geo = new THREE.SphereGeometry(1, 24, 16)
      for (let i = 0; i < u.n; i++) {
        const s = 0.3 + (0.4 * (i + 0.5)) / u.n
        const e = mesh(geo, m); e.scale.set(...u.r)
        e.position.set(B.geser(s) + (i % 2 ? 0.2 : -0.2) * B.R, B.y(s), 0); e.rotation.z = (i % 2 ? -1 : 1) * 0.25
        o.add(e)
      }
    }
    const w = new THREE.Group(); w.add(o)
    o.rotation.set(0, Math.PI, p.tegak ? 0 : Math.PI / 2)
    w.rotation.x = -(p.condong ?? 0.95)
    return w
  }
  if (p.j === 'lintang' || p.j === 'atas') {
    o = belahLintang(B, c.kulit, c.isiL, p.sc ?? 0.5, p.j === 'atas')
    tabur(c, p.j === 'atas' ? { s0: p.sc ?? 0.5 } : { s1: p.sc ?? 0.5 }).forEach((x) => o.add(x))
    if (p.biji3d) { const b = p.biji3d; const s = mesh(new THREE.SphereGeometry(b.r, 24, 16), bahan(b.warna, { kasar: b.kasar ?? 0.35 })); s.position.set(B.geser(p.sc ?? 0.5), B.y(p.sc ?? 0.5), 0); s.scale.y = b.timbul ?? 0.55; o.add(s) }
    if (p.j === 'atas') o.rotation.x = Math.PI
    const w = new THREE.Group(); w.add(o); w.rotation.x = p.condong ?? 0.55
    return w
  }
  if (p.j === 'iris') {
    const [s0, s1] = p.s ?? [0.45, 0.53]
    o = iris(B, c.kulit, c.isiL, s0, s1, p.setengah, c.isiB)
    const w = new THREE.Group(); w.add(o)
    if (p.setengah) o.rotation.x = -Math.PI / 2 // berdiri di sisi datarnya, penampang menghadap kamera
    else w.rotation.x = p.condong ?? 0.7 // irisan bundar bersandar
    return w
  }
  if (p.j === 'kupas') return kupas(c, p)
  return KHUSUS[p.j](c, p)
}

// buah dikupas: cangkir kulit terbuka + daging (bening berkilau) di dalamnya
function kupas(c, p) {
  const { B } = c
  const sc = p.sc ?? 0.55
  const g = cangkir(B, c.kulit, p.dalam ?? '#F4E8D8', sc, p.tebal ?? 0.1)
  tabur(c, { s1: sc }).forEach((x) => g.add(x))
  const d = p.daging
  const B2 = badan(d.bentuk)
  const m = new THREE.MeshPhysicalMaterial({ color: d.warna ?? '#FFFFFF', roughness: d.kasar ?? 0.22, clearcoat: d.kilap ?? 0.7, clearcoatRoughness: 0.15, transparent: (d.bening ?? 1) < 1, opacity: d.bening ?? 1 })
  if (d.sinar) { m.emissive = new THREE.Color(d.warna); m.emissiveIntensity = d.sinar }
  const isi = mesh(permukaan(B2, { nu: 56, nv: 40 }), m)
  isi.position.set(B.geser(0.5), B.y(sc) - B2.H * (p.benam ?? 0.45), 0)
  g.add(isi)
  if (d.ujung) { const u = mesh(new THREE.SphereGeometry(B2.R * 0.12, 10, 8), bahan(d.ujung, { kasar: 0.5 })); u.position.copy(isi.position).add(B2.pos(0, 1)); u.scale.y = 0.5; g.add(u) }
  const w = new THREE.Group(); w.add(g); w.rotation.x = p.condong ?? 0.35
  return w
}

// tumpukan beberapa buah kecil (bluberi, zaitun, kurma, ceri)
function tumpuk(buatSatu, n, rnd, B, renggang = 1) {
  const g = new THREE.Group()
  const d = Math.max(B.R * 2, B.H) * 0.98 * renggang
  const tempat = n <= 3 ? [[-0.5, 0], [0.5, 0], [0, 0.85]] : [[0, 0], ...Array.from({ length: Math.min(6, n - 1) }, (_, i) => [Math.cos((i / Math.min(6, n - 1)) * TAU) * 1.05, Math.sin((i / Math.min(6, n - 1)) * TAU) * 1.05])]
  tempat.slice(0, n).forEach(([a, b], i) => {
    const o = buatSatu(i)
    o.rotation.set((rnd() - 0.5) * 0.4, rnd() * TAU, (rnd() - 0.5) * 0.4 + (B.H > B.R * 2.4 ? Math.PI / 2 : 0))
    alaskan(o)
    o.position.x += a * d; o.position.z += b * d
    g.add(o)
  })
  if (n > 7) { const o = buatSatu(7); o.rotation.set(0.3, 1, 0.2); alaskan(o); o.position.y += B.H * 0.55; g.add(o) }
  return g
}

// ---------- resep ----------
export function bangun(item) {
  const sp = DATA[item.nama]
  if (!sp) return null
  const rnd = acak(item.nama)
  const c = siapkan(item.nama, sp)
  const benda = []
  const goyang = []
  let guling = null
  if (sp.khusus) {
    for (const b of KHUSUS[sp.khusus](c, { buahUtuh, potongan, tumpuk, rnd, siapkan })) benda.push(b)
  } else {
    let whole
    if (sp.jumlah > 1) whole = tumpuk((i) => { const o = buahUtuh(c, { nu: 40, nv: 30 }); goyang.push(...o.userData.goyang); if (i % 2 && sp.miringAcak) o.rotation.z = 1; return o }, sp.jumlah, rnd, c.B, sp.renggang)
    else {
      whole = buahUtuh(c); goyang.push(...whole.userData.goyang)
      if (sp.baring) { whole.rotation.order = 'ZYX'; whole.rotation.z = Math.PI / 2 + (sp.miring ?? 0); guling = whole } // buah rebah berguling pelan di sumbunya sendiri
      else if (sp.miring) whole.rotation.z = sp.miring
    }
    const pw = new THREE.Group(); pw.add(whole); alaskan(pw)
    benda.push({ o: pw, putar: !(sp.jumlah > 1) && !guling })
    for (const p of sp.potong ?? []) benda.push({ o: potongan(c, p), z: p.z ?? 0.18 * c.B.R * 2, potong: true })
  }
  const g = deret(benda, sp.jarak ?? 0.1)
  const akar = new THREE.Group(); akar.add(g); akar.rotation.y = SUDUT
  const bungkus = g.children
  // gerak: buah utuh berputar pelan, potongan sedikit bergoyang membuka, daun melambai
  const potongs = bungkus.filter((w, i) => benda[i].potong)
  const putars = bungkus.filter((w, i) => benda[i].putar)
  const sudut0 = potongs.map((w) => w.rotation.x)
  akar.userData.tick = (t) => {
    putars.forEach((w) => { w.rotation.y = t * 0.45 })
    if (guling) guling.rotation.y = t * 0.5
    potongs.forEach((w, i) => { w.rotation.x = sudut0[i] + Math.sin(t * 1.1 + i) * 0.05 })
    goyang.forEach((d, i) => { d.rotation.x = Math.sin(t * 1.6 + i * 1.3) * 0.08 })
    benda.forEach((b) => b.tick?.(t))
  }
  return akar
}

export function resep(item) {
  if (!DATA[item.nama]) return null
  return { buat: async () => bangun(item), panggung: 'buah', alas, kamera: 'serong', jarak: 0.8, pameran: true }
}
