import * as THREE from 'three'
import { acak, bahan, kanvas, TAU } from './alat.js'
import { alaskan, badan, daun, kelopak, lukisKulit, mesh, permukaan, taburan, tangkai } from './buahAlat.js'

/* Bagian buah yang tidak bisa dibentuk dari spesifikasi umum: mahkota nanas/delima, tandan (anggur, duku, langsat,
   kelengkeng, kopi, sawit), sisir pisang, ceri bertangkai, kelapa, ciplukan, pala, asam jawa, kolang-kaling, jambu mete.
   Tiap fungsi khusus(c, alat) mengembalikan daftar { o, putar?, potong?, z? } untuk disusun berderet oleh buah.js. */

const v = (x, y, z) => new THREE.Vector3(x, y, z)

// ---------- mahkota ----------
function mahkota(p, o) {
  const g = new THREE.Group(); g.position.copy(p)
  const rnd = acak('mahkota' + o.jenis)
  if (o.jenis === 'nanas') {
    const n = o.n ?? 34
    for (let i = 0; i < n; i++) {
      const k = i / n
      const d = daun({ panjang: (o.panjang ?? 0.55) * (0.45 + 0.55 * Math.sin(Math.PI * (0.25 + k * 0.6))), lebar: 0.045, lipat: 0.5, lengkung: -0.25 - k * 0.1, warnaD: i % 3 ? '#3E7A3A' : '#5A8E4A', runcing: 1.4, kilap: 0.6, nu: 8, nv: 4 })
      const piv = new THREE.Group(); piv.rotation.y = i * 2.39996; piv.position.y = k * 0.06
      d.rotation.x = 0.15 + (1 - k) * 0.95 + rnd() * 0.1
      piv.add(d); g.add(piv)
    }
  } else if (o.jenis === 'delima') {
    // tabung pendek bergerigi
    const t = mesh(new THREE.CylinderGeometry(o.r * 0.7, o.r, o.h, 18, 1, true), new THREE.MeshStandardMaterial({ color: o.warna, roughness: 0.55, side: THREE.DoubleSide }))
    t.position.y = o.h / 2; g.add(t)
    for (let i = 0; i < 6; i++) { const s = mesh(new THREE.ConeGeometry(o.r * 0.32, o.h * 0.9, 4), bahan(o.warna, { kasar: 0.55 })); const a = (i / 6) * TAU; s.position.set(Math.cos(a) * o.r * 0.72, o.h * 1.35, Math.sin(a) * o.r * 0.72); s.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45); g.add(s) }
  }
  return g
}

// ---------- tandan: buah kecil di tangkai bercabang ----------
// o: { n, bentuk: 'kerucut' | 'rantai' | 'gerombol' | 'ranting', panjang, lebar, warnaT, rTangkai, gagang }
export function tandan(c, o) {
  const { B } = c
  const g = new THREE.Group()
  const rnd = acak(c.nama + 'tandan')
  const n = o.n ?? 24, L = o.panjang ?? 2.2, Rr = o.lebar ?? 0.7
  const ukuran = Math.max(B.R * 2, B.H)
  const geo = permukaan(B, { nu: 32, nv: 24 })
  const pos = [], arah = []
  // poros utama dari pangkal (x = 0) ke ujung (x = L), sedikit melengkung
  const poros = (t) => v(t * L, Math.sin(t * Math.PI) * 0.08 * L, 0)
  for (let i = 0; i < n; i++) {
    const t = o.bentuk === 'rantai' ? 0.08 + (i / n) * 0.92 : 0.12 + Math.sqrt((i + 0.5) / n) * 0.88
    let env
    if (o.bentuk === 'kerucut') env = Rr * (1 - t * 0.75)
    else if (o.bentuk === 'rantai') env = o.gagang ?? ukuran * 0.14
    else env = Rr * Math.sin(Math.PI * Math.min(1, t * 1.1)) ** 0.6
    const a = i * 2.39996 + rnd() * 0.4
    const r = o.bentuk === 'rantai' ? env : env * (0.55 + rnd() * 0.45)
    const pp = poros(t).add(v(0, Math.cos(a) * r, Math.sin(a) * r))
    pos.push(pp); arah.push(poros(t))
  }
  // buah sebagai satu InstancedMesh
  const im = new THREE.InstancedMesh(geo, c.kulit, n)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3()
  pos.forEach((p, i) => {
    const dir = p.clone().sub(arah[i]).normalize()
    q.setFromUnitVectors(v(0, 1, 0), dir.clone().negate())
    q.multiply(new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), rnd() * TAU))
    s.setScalar(0.85 + rnd() * 0.25)
    // pucuk buah menghadap poros (tangkai menempel di pucuk)
    m4.compose(p.clone().add(dir.clone().multiplyScalar(B.H * s.x)), q, s); im.setMatrixAt(i, m4)
  })
  im.castShadow = true; im.receiveShadow = true
  g.add(im)
  // tangkai: poros utama + gagang kecil ke tiap buah
  const mt = bahan(o.warnaT ?? '#7A6A3A', { kasar: 0.8 })
  const titik = Array.from({ length: 9 }, (_, i) => poros(-0.12 + (i / 8) * 1.04))
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik), 24, o.rTangkai ?? 0.035, 8, false), mt))
  const gg = new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0)
  const ig = new THREE.InstancedMesh(gg, mt, n)
  pos.forEach((p, i) => {
    const d = p.clone().sub(arah[i]), len = d.length()
    q.setFromUnitVectors(v(0, 1, 0), d.clone().normalize())
    s.set(o.rGagang ?? 0.012, len, o.rGagang ?? 0.012)
    m4.compose(arah[i], q, s); ig.setMatrixAt(i, m4)
  })
  ig.castShadow = true
  g.add(ig)
  if (o.daun) for (let i = 0; i < o.daun; i++) { const d = daun({ panjang: 0.9, lebar: 0.28, warnaD: o.warnaDaun ?? '#3E7A2E', lengkung: 0.15 }); d.position.copy(poros(-0.1)); d.rotation.set(-0.5 + i * 0.9, 0, 1.3 + i * 0.3); g.add(d) }
  return g
}

// ---------- pisang sesisir ----------
function pisang(c, a) {
  const sp = c.sp.pisang
  const g = new THREE.Group()
  const n = sp.n ?? 4
  for (let i = 0; i < n; i++) {
    const b = c.B
    const one = new THREE.Group()
    one.add(mesh(permukaan(b, { nu: 48, nv: 40 }), c.kulit))
    // ujung hitam dan gagang
    const ujung = mesh(new THREE.SphereGeometry(b.R * 0.16, 8, 6), bahan('#3A2A1A', { kasar: 0.8 })); ujung.position.copy(b.pos(0, 0)); one.add(ujung)
    const gagang = mesh(new THREE.CylinderGeometry(b.R * 0.18, b.R * 0.26, b.H * 0.14, 6), bahan(sp.gagang ?? '#7A8A3A', { kasar: 0.8 }))
    gagang.position.copy(b.pos(0, 1)).add(v(0, b.H * 0.05, 0)); one.add(gagang)
    // pisang direbahkan: ujung gagang di bonggol (x = 0), ujung buah ke +x, melengkung ke atas; berjajar mengipas dua lapis
    one.rotation.z = Math.PI / 2 + 0.1
    one.position.set(b.H * 0.99, 0, 0)
    const piv = new THREE.Group(); piv.add(one)
    piv.rotation.y = (i - (n - 1) / 2) * (sp.sebar ?? 0.26)
    piv.position.y = (i % 2) * b.R * 1.1
    g.add(piv)
  }
  // bonggol sisir
  const bg = mesh(new THREE.CylinderGeometry(c.B.R * 0.55, c.B.R * 0.75, c.B.R * 1.5, 8), bahan(sp.gagang ?? '#6A7A3A', { kasar: 0.85 }))
  bg.rotation.z = Math.PI / 2 - 0.35; bg.position.set(-c.B.R * 0.35, c.B.R * 0.75, 0); g.add(bg)
  alaskan(g)
  const hasil = [{ o: g }]
  for (const p of c.sp.potong ?? []) hasil.push({ o: a.potongan(c, p), potong: true, z: 0.3 })
  return hasil
}

// ---------- ceri sepasang bertangkai ----------
function ceri(c, a) {
  const g = new THREE.Group()
  const atasLeher = v(0, c.B.H * 2.6, 0)
  const pos = [v(-c.B.R * 1.05, 0, 0), v(c.B.R * 1.05, 0, c.B.R * 0.2), v(c.B.R * 0.1, 0, c.B.R * 1.9)]
  pos.forEach((p, i) => {
    const b = a.buahUtuh(c, { tanpaTangkai: true }); b.position.copy(p); g.add(b)
    const top = c.B.pos(0, 1).add(p)
    const tujuan = i < 2 ? atasLeher : v(c.B.R * 1.6, c.B.H * 1.2, c.B.R * 3.2)
    const kurva = new THREE.CatmullRomCurve3([top, top.clone().lerp(tujuan, 0.5).add(v(p.x * 0.3, 0, 0)), tujuan])
    g.add(mesh(new THREE.TubeGeometry(kurva, 20, 0.014, 6, false), bahan('#5E7A2A', { kasar: 0.7 })))
  })
  const d = daun({ panjang: 0.55, lebar: 0.2, warnaD: '#3E8A2E', lengkung: 0.2 }); d.position.copy(atasLeher); d.rotation.set(0, 0.6, -1.25); g.add(d)
  alaskan(g)
  return [{ o: g }]
}

// ---------- kelapa: buah utuh (sabut cokelat) + belahan berdaging putih dan air ----------
function kelapa(c, a) {
  const B = c.B
  const utuh = a.buahUtuh(c)
  // tiga "mata" kelapa
  for (let i = 0; i < 3; i++) { const m = mesh(new THREE.SphereGeometry(B.R * 0.08, 10, 8), bahan('#2A160A', { kasar: 0.9 })); m.position.copy(B.pos((i / 3) * TAU, 0.95)); m.scale.y = 0.5; utuh.add(m) }
  const w0 = new THREE.Group(); w0.add(utuh); alaskan(w0)
  // belahan: tempurung + daging putih tebal + air
  const sc = 0.5
  const cup = new THREE.Group()
  const luar = mesh(permukaan(B, { s1: sc, nu: 64, nv: 30 }), c.kulit)
  const mk = (k, warna, sisi) => { const gg = permukaan(B, { s1: sc, nu: 64, nv: 30 }); const p = gg.attributes.position, yc = B.y(sc); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * k, yc - (yc - p.getY(i)) * k, p.getZ(i) * k); return mesh(gg, new THREE.MeshStandardMaterial({ color: warna, roughness: 0.55, side: sisi })) }
  cup.add(luar, mk(0.93, '#6A4426', THREE.BackSide), mk(0.8, '#FBF8F0', THREE.BackSide))
  const rim = mesh(new THREE.RingGeometry(B.r(sc) * 0.8, B.r(sc), 64), new THREE.MeshStandardMaterial({ color: '#F4EEE2', roughness: 0.6, side: THREE.DoubleSide }))
  rim.rotation.x = -Math.PI / 2; rim.position.y = B.y(sc); cup.add(rim)
  const coklat = mesh(new THREE.RingGeometry(B.r(sc) * 0.9, B.r(sc) * 0.94, 64), new THREE.MeshStandardMaterial({ color: '#5A3A20', roughness: 0.7, side: THREE.DoubleSide }))
  coklat.rotation.x = -Math.PI / 2; coklat.position.y = B.y(sc) + 0.002; cup.add(coklat)
  const air = mesh(new THREE.CircleGeometry(B.r(sc) * 0.78, 48), new THREE.MeshPhysicalMaterial({ color: '#E8F2F4', roughness: 0.05, transparent: true, opacity: 0.6, clearcoat: 1 }))
  air.rotation.x = -Math.PI / 2; air.position.y = B.y(sc) - B.H * 0.12; cup.add(air)
  const w = new THREE.Group(); w.add(cup); w.rotation.x = 0.5
  return [{ o: w0, putar: true }, { o: w, potong: true, z: 0.3 }]
}

// ---------- jambu mete: buah semu (tangkai menggembung) + biji mete di ujungnya ----------
function mete(c, a) {
  const B = c.B
  const nutB = badan({ profil: [[0, 0], [0.1, 0.02], [0.17, 0.15], [0.18, 0.35], [0.14, 0.5], [0.06, 0.58], [0, 0.6]], lengkung: -0.12, pipih: 0.75 })
  const nutM = lukisKulit(nutB, { warna: '#8A9A6A', variasi: 0.5, pola: [{ jenis: 'noda', warna: '#5A6A3A', n: 8, ukuran: 4, kuat: 0.4 }], kasar: 0.55 })
  const satu = () => {
    const g = new THREE.Group()
    const buah = a.buahUtuh(c)
    const nut = mesh(permukaan(nutB, { nu: 40, nv: 30 }), nutM)
    nut.rotation.z = Math.PI; nut.position.set(B.geser(0) - 0.05, 0.04, 0)
    buah.position.y = nutB.H
    nut.position.y = nutB.H + 0.04
    g.add(buah, nut)
    return g
  }
  const g1 = satu(); g1.rotation.z = Math.PI / 2 - 0.15
  const g2 = satu(); g2.rotation.set(0, 2.2, -Math.PI / 2 + 0.2); g2.scale.setScalar(0.85)
  const w1 = alaskan(new THREE.Group().add(g1)), w2 = alaskan(new THREE.Group().add(g2))
  return [{ o: w1 }, { o: w2, z: 0.25 }]
}

// ---------- ciplukan: kelopak kertas berbentuk lampion + buah jingga di dalamnya ----------
function ciplukan(c) {
  const B = c.B
  const kulit = c.kulit.clone(); kulit.transparent = true; kulit.opacity = 0.82; kulit.side = THREE.DoubleSide; kulit.depthWrite = false
  const berry = new THREE.MeshPhysicalMaterial({ color: '#FFA51E', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 })
  const tutup = new THREE.Group()
  const bola = mesh(new THREE.SphereGeometry(0.3, 28, 20), berry); bola.position.y = 0.38
  tutup.add(bola, mesh(permukaan(B, { nu: 60, nv: 40 }), kulit), tangkai(B.pos(0, 1), { panjang: 0.18, r: 0.014, warnaT: '#7A7A3A', miring: 0.6 }))
  alaskan(tutup)
  // yang terbuka: kelopak kertas mekar ke atas memperlihatkan buah
  const buka = new THREE.Group()
  const b2 = mesh(new THREE.SphereGeometry(0.3, 28, 20), berry); b2.position.y = 0.3
  buka.add(b2, kelopak(new THREE.Vector3(0, 0.04, 0), { n: 5, panjang: 0.62, lebar: 0.2, turun: 1.05, warnaD: '#D8CE8A', lengkung: 0.25, lipat: 0.35, runcing: 1 }))
  alaskan(buka)
  return [{ o: tutup, putar: true }, { o: buka, z: 0.3, potong: true }]
}

// ---------- asam jawa: polong cokelat berbuku-buku + satu polong terbuka ----------
function asam(c, a) {
  const g = new THREE.Group()
  const p1 = a.buahUtuh(c); p1.rotation.set(0, 0, Math.PI / 2)
  const p2 = a.buahUtuh(c); p2.rotation.set(0, 0.5, Math.PI / 2 + 0.1); p2.position.set(0.05, 0.16, 0.24)
  g.add(p1, p2); alaskan(g)
  return [{ o: g }, { o: a.potongan(c, { j: 'bujur' }), potong: true, z: 0.35 }]
}

// ---------- pala: buah utuh + belahan + biji berbalut fuli merah ----------
let teksFuli
function pala(c, a) {
  teksFuli ??= kanvas(256, 128, (x, w, h) => {
    x.fillStyle = '#4A2614'; x.fillRect(0, 0, w, h)
    const rnd = acak('fuli')
    for (let i = 0; i < 26; i++) {
      x.strokeStyle = i % 3 ? '#D8182A' : '#B80E1E'; x.lineWidth = 5 + rnd() * 6
      let px = rnd() * w; x.beginPath(); x.moveTo(px, h)
      for (let y = h; y >= 0; y -= 8) { px += (rnd() - 0.5) * 14; x.lineTo(px, y) }
      x.stroke()
    }
  })
  const utuh = a.buahUtuh(c); const w0 = alaskan(new THREE.Group().add(utuh))
  const biji = mesh(new THREE.SphereGeometry(0.22, 32, 20), new THREE.MeshStandardMaterial({ map: teksFuli, roughness: 0.35 }))
  biji.scale.y = 1.15
  return [{ o: w0, putar: true }, { o: a.potongan(c, { j: 'bujur', tegak: true }), potong: true, z: 0.3 }, { o: alaskan(new THREE.Group().add(biji)), z: 0.5, potong: true }]
}

// ---------- kopi: ranting dengan daun berpasangan dan gerombol buah merah/hijau ----------
function kopi(c) {
  const g = new THREE.Group()
  const B = c.B
  const hijau = lukisKulit(B, { warna: '#9AB83A', variasi: 0.5, kasar: 0.25, kilap: 0.8 })
  const jingga = lukisKulit(B, { warna: '#E8701E', variasi: 0.5, kasar: 0.25, kilap: 0.8 })
  const geo = permukaan(B, { nu: 28, nv: 20 })
  const L = 3.2
  const ranting = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(-0.2, 0.5, 0), v(L * 0.35, 0.58, 0.05), v(L * 0.7, 0.55, -0.05), v(L, 0.5, 0)]), 24, 0.04, 8, false), bahan('#7A6A4A', { kasar: 0.8 }))
  g.add(ranting)
  const rnd = acak('kopi')
  ;[0.1, 0.42, 0.75].forEach((t, k) => {
    const x0 = t * L
    for (let i = 0; i < 9; i++) {
      const a2 = (i / 9) * TAU, mat = k === 2 ? (i % 2 ? hijau : jingga) : i % 4 === 0 ? jingga : c.kulit
      const m = mesh(geo, mat); m.scale.setScalar(0.32)
      m.position.set(x0 + (rnd() - 0.5) * 0.15, 0.55 + Math.sin(a2) * 0.2, Math.cos(a2) * 0.2)
      m.rotation.set(Math.cos(a2) * 1.4, 0, -Math.sin(a2) * 1.4 + Math.PI / 2)
      g.add(m)
    }
    for (const sg of [-1, 1]) {
      const d = daun({ panjang: 1.1, lebar: 0.32, warnaD: '#2E5E26', lengkung: 0.12, lipat: 0.2, kilap: 0.3 })
      d.position.set(x0 + 0.18, 0.55, 0); d.rotation.set(sg * 1.25, 0, -1.1 + k * 0.1)
      g.add(d)
    }
  })
  alaskan(g)
  return [{ o: g }]
}

// ---------- kolang-kaling: semangkuk biji kenyal bening ----------
function mangkuk(c) {
  const B = c.B
  const g = new THREE.Group()
  const profil = [[0, 0], [0.5, 0], [0.55, 0.03], [0.85, 0.32], [1.05, 0.62], [1.08, 0.66], [1.02, 0.66], [0.8, 0.36], [0.5, 0.08], [0, 0.08]]
  const lathe = new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), 64)
  g.add(mesh(lathe, new THREE.MeshPhysicalMaterial({ color: '#F8F6F0', roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide })))
  g.add(mesh(new THREE.TorusGeometry(1.05, 0.02, 8, 64).rotateX(Math.PI / 2).translate(0, 0.65, 0), bahan('#3A6AB8', { kasar: 0.3 })))
  const kulit = c.kulit.clone(); kulit.transparent = true; kulit.opacity = 0.88
  const geo = permukaan(B, { nu: 28, nv: 20 })
  const rnd = acak('kolang')
  for (let i = 0; i < 20; i++) { // gundukan biji menyembul di atas bibir mangkuk
    const r = i === 0 ? 0 : 0.2 + ((i % 7) / 7) * 0.5, t = i * 2.39996 + rnd() * 0.3
    const m = mesh(geo, kulit); m.scale.setScalar(0.52)
    m.position.set(Math.cos(t) * r, 0.22 + (0.75 - r) * 0.6 + Math.floor(i / 7) * 0.06, Math.sin(t) * r)
    m.rotation.set(rnd() * TAU, rnd() * TAU, Math.PI / 2 + (rnd() - 0.5))
    g.add(m)
  }
  const sirup = mesh(new THREE.CircleGeometry(0.86, 48), new THREE.MeshPhysicalMaterial({ color: '#F8E8E0', roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1 }))
  sirup.rotation.x = -Math.PI / 2; sirup.position.y = 0.42; g.add(sirup)
  const lepas = new THREE.Group()
  for (let i = 0; i < 3; i++) { const m = mesh(geo, kulit); m.scale.setScalar(0.52); m.position.set(i * 0.45, 0, i * 0.22); m.rotation.set(0, i, Math.PI / 2); lepas.add(m) }
  alaskan(lepas)
  return [{ o: g }, { o: lepas, z: 0.4 }]
}

// ---------- tandan buah sawit: ratusan buah rapat di bonggol, berduri ----------
function sawit(c, a) {
  const g = new THREE.Group()
  const inti = badan({ profil: [[0, 0], [0.5, 0.1], [0.75, 0.6], [0.7, 1.2], [0.4, 1.7], [0, 1.85]] })
  g.add(mesh(permukaan(inti, { nu: 40, nv: 30 }), bahan('#4A2A1A', { kasar: 0.8 })))
  const geo = permukaan(c.B, { nu: 14, nv: 10 }).scale(0.42, 0.42, 0.42)
  g.add(taburan(inti, { n: 150, geo, mat: c.kulit, ukuran: [0.85, 1.1], s0: 0.06, s1: 0.94, benih: 'sawit', rebah: 0.15 }))
  g.add(taburan(inti, { n: 60, geo: new THREE.ConeGeometry(0.02, 0.4, 5).translate(0, 0.2, 0), mat: bahan('#3A2A1A', { kasar: 0.7 }), ukuran: [0.7, 1.2], s0: 0.1, s1: 0.9, benih: 'duri', rebah: 0.4 }))
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.5, 8).translate(0, -0.2, 0), bahan('#6A5A3A', { kasar: 0.85 })))
  g.rotation.z = Math.PI / 2 - 0.2
  const w = alaskan(new THREE.Group().add(g))
  const lepas = new THREE.Group()
  const b1 = a.buahUtuh(c); b1.scale.setScalar(0.5); b1.rotation.z = 1.3; lepas.add(b1)
  alaskan(lepas)
  const belah = a.potongan(c, { j: 'bujur', tegak: true }); belah.scale.setScalar(0.5)
  return [{ o: w }, { o: lepas, z: 0.45 }, { o: belah, z: 0.4, potong: true }]
}

export const KHUSUS = { mahkota, mete, ciplukan, asam, pala, kopi, mangkuk, sawit, tandan: (c, a) => [{ o: alaskan(tandan(c, c.sp.tandan)) }, ...(c.sp.potong ?? []).map((p) => ({ o: a.potongan(c, p), potong: true, z: 0.25 }))], pisang, ceri, kelapa }
export { badan, lukisKulit, kelopak, tangkai, v }
