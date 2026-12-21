import { THREE, bahan, bola, kerucut, tabung, kotak, grup, poros, kanvas, acak, TAU } from './alat.js'
import { loft, ruas, bahanBulu, teksturBulu, ik2, rumbai } from './loft.js'

/* Resep 3D hewan revisi Desember 2026 (19 mamalia), dibuat ulang mengikuti bentuk dan gerak hewan aslinya.
   Tubuh dibangun dengan "loft" (penampang elips di sepanjang tulang punggung, lihat loft.js) jadi badan, leher
   dan kepala mulus; kaki bersendi (paha, betis, telapak/kuku) digerakkan dengan IK supaya telapak menapak tanah
   tanpa tergelincir: kecepatan tanah bergeser = kecepatan telapak saat menapak. Pola langkah mengikuti hewan aslinya:
   jalan empat ketukan (lateral sequence), pace unta (kaki sisi yang sama bersamaan), trot, lompat kelinci/tupai.
   Panggungnya dunia tempat hidupnya (padang pasir, sabana, hutan, sawah, sungai, tundra, pohon eukaliptus)
   dibangun di sini juga (panggung 'mamalia' di panggung.js memanggil r.dunia). Semua menghadap +X. */

const sin = Math.sin, cos = Math.cos, PI = Math.PI
const jaring = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; return o }
const kulit = (c, kasar = 0.85) => bahan(c, { kasar })
const lerp = (a, b, t) => a + (b - a) * t
const halus = (x) => { const s = Math.min(1, Math.max(0, x)); return s * s * (3 - 2 * s) }
const geser = (q, dx, dy, k = 1) => q.map((s) => [s[0] * k + dx, s[1] * k + dy, s[2] * k, s[3] * k, (s[4] ?? s[3]) * k, s[5] ?? 2])

/* ---------- bagian tubuh ---------- */
// mata mengkilap: bola gelap (sedikit cokelat), kelopak tipis, titik cahaya
function mata(r, p, o = {}) {
  const { iris = '#2A1A10', kelopak = null, putih = false } = o
  const g = grup(bola(r, bahan(iris, { kasar: 0.06 }), [0, 0, 0]), bola(r * 0.55, bahan('#050505', { kasar: 0.05 }), [r * 0.55, 0, 0]),
    bola(r * 0.22, bahan('#FFFFFF', { sinar: '#FFFFFF', kuat: 0.8 }), [r * 0.75, r * 0.4, r * 0.35]))
  if (putih) g.add(bola(r * 1.05, bahan('#F2EEE6', { kasar: 0.3 }), [-r * 0.2, 0, 0]))
  if (kelopak) { const k = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.22, 8, 20), kulit(kelopak)); k.rotation.y = PI / 2; k.position.x = r * 0.25; g.add(k) }
  g.position.set(...p)
  return g
}
const duaMata = (r, x, y, z, o) => [1, -1].map((s) => { const m = mata(r, [x, y, s * z], o); m.rotation.y = -s * (o?.serong ?? 0.5); return m })
// lubang hidung: dua elips gelap
const lubangHidung = (r, x, y, z, rot = 0) => [1, -1].map((s) => bola(r, kulit('#1A1412', 0.4), [x, y, s * z], [0.6, 1, 0.7]))

// telinga: lembaran melengkung dari loft pipih
function telinga(o) {
  const { panjang = 0.15, lebar = 0.08, tebal = 0.015, m, mDalam = null, bulat = false, runcing = 1 } = o
  const n = 7
  const q = Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1)
    const w = lebar * (bulat ? Math.sin(Math.PI * (0.12 + u * 0.8)) : Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.85)) ** runcing * (1 - u * 0.6))
    return { p: [0, u * panjang, 0], w: Math.max(0.004, w), h: tebal, hb: tebal * 0.6 }
  })
  const g = grup(jaring(loft(q, { segU: 12, segV: 12, sisi: [0, 0, 1] }), m))
  if (mDalam) { const d = jaring(loft(q.map((s) => ({ ...s, w: s.w * 0.7, h: tebal * 0.5, hb: 0.002, p: [tebal * 0.7, s.p[1] * 0.92 + panjang * 0.04, 0] })), { segU: 12, segV: 10 }), mDalam); g.add(d) }
  return g
}
// tanduk/cula/gading: loft meruncing mengikuti titik-titik
function tanduk(titik, r0, m, o = {}) {
  const n = titik.length
  return jaring(loft(titik.map((p, i) => { const u = i / (n - 1), r = Math.max(0.003, r0 * (1 - u) ** (o.pangkat ?? 0.8)); return { p, w: r * (o.pipih ?? 1), h: r, hb: r } }), { segU: 24, segV: 12 }), m)
}

/* ---------- kaki dan telapak ---------- */
// kuku hewan berkuku (badak, kerbau, kambing): bisa terbelah dua
function kuku(r, warna = '#2A2420', belah = false, tinggi = r * 1.3) {
  const m = bahan(warna, { kasar: 0.45 })
  const g = grup()
  if (belah) for (const s of [1, -1]) g.add(tabung(r * 0.5, r * 0.62, tinggi, m, [r * 0.05, -tinggi / 2, s * r * 0.33], [0, 0, -0.12], 12))
  else g.add(tabung(r * 0.85, r * 1.02, tinggi, m, [r * 0.05, -tinggi / 2, 0], [0, 0, -0.12], 16))
  return { g, tinggi }
}
// telapak berjari dengan cakar (beruang, rakun, sigung, landak, hamster): mendatar ke depan
function telapak(o) {
  const { panjang = 0.12, lebar = 0.06, tebal = 0.035, m, cakar = '#2A2420', nCakar = 5, pCakar = 0.03, mundur = 0.25 } = o
  const g = grup(jaring(loft([[-panjang * mundur, 0, lebar * 0.6, tebal * 0.6, tebal * 0.5], [panjang * 0.1, -tebal * 0.15, lebar, tebal * 0.7, tebal * 0.55], [panjang * 0.6, -tebal * 0.35, lebar * 1.05, tebal * 0.55, tebal * 0.45], [panjang * 0.8, -tebal * 0.45, lebar * 0.9, tebal * 0.4, tebal * 0.35], [panjang * 0.9, -tebal * 0.5, lebar * 0.3, tebal * 0.2]], { segU: 14, segV: 14 }), m))
  g.position.y = -tebal * 0.5
  const mc = bahan(cakar, { kasar: 0.3 })
  for (let i = 0; i < nCakar; i++) {
    const z = (i / (nCakar - 1) - 0.5) * lebar * 1.5
    const c = kerucut(pCakar * 0.22, pCakar, mc, [panjang * 0.86, -tebal * 0.55, z], [0, 0, -PI / 2 - 0.5], 6)
    g.add(c)
  }
  return { g: grup(g), tinggi: tebal * 1.05 }
}
// kaki tiang (badak, kuda nil, mamut): telapak bundar dengan kuku-kuku kecil
function kakiTiang(r, m, warnaKuku = '#3A3430', n = 3) {
  const g = grup(tabung(r * 1.02, r * 1.08, r * 0.5, m, [0, -r * 0.25, 0], null, 20))
  for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.4; g.add(bola(r * 0.32, bahan(warnaKuku, { kasar: 0.4 }), [cos(a) * r * 0.95, -r * 0.32, sin(a) * r * 0.95], [0.6, 0.55, 0.8])) }
  return { g, tinggi: r * 0.5 }
}

// tungkai bersendi: pangkal (bahu/pinggul) -> sendi1 (siku/lutut) -> sendi2 (pergelangan/tumit) -> sendi3 (telapak)
function tungkai(o, m) {
  const { hip, a, b, c = 0, ra, rb, rc = rb * 0.8, rk = rc * 0.9, kaki: buatKaki, depanAtas = 1.15 } = o
  const pangkal = poros(hip)
  pangkal.add(jaring(ruas(a, ra, rb, { depan: depanAtas, pipih: o.pipih ?? 1 }), m))
  const s1 = poros([0, -a, 0]); pangkal.add(s1)
  s1.add(jaring(ruas(b, rb, c ? rc : rk, { pipih: o.pipih ?? 1 }), m))
  const s2 = poros([0, -b, 0]); s1.add(s2)
  if (c) s2.add(jaring(ruas(c, rc, rk, { pipih: o.pipih ?? 1 }), m))
  const s3 = poros([0, -c, 0]); s2.add(s3)
  const kk = buatKaki()
  s3.add(kk.g)
  return { ...o, pangkal, s1, s2, s3, tinggi: kk.tinggi }
}

// pola langkah: urutan fase kaki [kiri depan, kanan depan, kiri belakang, kanan belakang] (kiri = +Z)
const POLA = {
  jalan: [0.25, 0.75, 0, 0.5], // lateral sequence: belakang kiri, depan kiri, belakang kanan, depan kanan
  pace: [0.04, 0.54, 0, 0.5], // unta: kaki sisi yang sama melangkah bersamaan
  trot: [0.5, 0, 0, 0.5], // diagonal bersamaan
}
// lintasan telapak dalam satu siklus: menapak (bergeser ke belakang) lalu terangkat maju
function jejak(f, duty, S, angkat) {
  if (f < duty) return { x: S / 2 - S * (f / duty), y: 0, ayun: 0, s: -1 }
  const s = (f - duty) / (1 - duty)
  return { x: -S / 2 + S * halus(s), y: angkat * sin(PI * s), ayun: sin(PI * s), s }
}

/* Hewan berkaki empat yang berjalan. o:
   badan: potongan loft (ekor ke leher), kepala: { pivot, potongan, tambah(kg, ctx) }, kaki: { depan, belakang } (spek tungkai),
   ekor: { pivot, buat() }, gaya: { pola, duty, langkah, angkat, bob, angguk, oleng, lipat }, m (bahan bulu), mKaki. */
function berkaki4(r, o) {
  const { m, mKaki = m, gaya = {} } = o
  const { pola = 'jalan', duty = 0.65, langkah = 0.4, angkat = 0.08, bob = 0.015, angguk = 0.05, oleng = 0.02, angguk0 = 0, lipat = [0.9, 0.5], tekan = 0 } = gaya
  const akar = grup()
  const tubuh = grup(); akar.add(tubuh)
  const badan = jaring(loft(o.badan, { segU: o.segU ?? 56, segV: 28 }), m)
  tubuh.add(badan)
  const ctx = { tubuh, akar, badan, m, mKaki }
  // kepala
  const kepala = poros(o.kepala.pivot)
  if (o.kepala.potongan) kepala.add(jaring(loft(o.kepala.potongan, { segU: 40, segV: 26 }), o.kepala.m ?? m))
  tubuh.add(kepala)
  ctx.kepala = kepala
  o.kepala.tambah?.(kepala, ctx)
  // ekor
  let ekor = null
  if (o.ekor) { ekor = poros(o.ekor.pivot, o.ekor.buat(ctx)); tubuh.add(ekor) }
  // kaki: kiri depan, kanan depan, kiri belakang, kanan belakang
  const kaki = []
  for (const [spek, depan] of [[o.kaki.depan, true], [o.kaki.belakang, false]]) for (const s of [1, -1]) {
    const t = tungkai({ ...spek, hip: [spek.hip[0], spek.hip[1], s * spek.hip[2]], depan }, mKaki)
    tubuh.add(t.pangkal); kaki.push(t)
  }
  // urutan push: depan kiri, depan kanan, belakang kiri, belakang kanan
  o.tambah?.(ctx)
  const off = POLA[pola] ?? pola
  let fase = 0, kec = 0
  const yTubuh = 0
  const atur = (t, dt) => {
    const k = akar.scale.x || 1
    const target = o.kecepatan ? o.kecepatan(t) : r.laju
    kec = dt ? lerp(kec, target, Math.min(1, dt * 3)) : target
    r.kecepatan = kec
    const gerakan = Math.min(1, kec / (r.laju || 1)) // 0 = diam, 1 = berjalan penuh
    fase = (fase + (dt * (kec / k)) / (duty * langkah)) % 1
    const by = yTubuh + bob * cos(fase * TAU * 2) * gerakan - tekan
    const pitch = sin(fase * TAU) * 0.012 * gerakan
    tubuh.position.y = by; tubuh.rotation.z = pitch
    tubuh.rotation.x = sin(fase * TAU) * oleng * gerakan
    kaki.forEach((L, i) => {
      const f = (fase + off[i]) % 1
      const j = jejak(f, duty, langkah * gerakan, angkat * gerakan)
      const gx = L.hip[0] + (L.dx ?? 0) + j.x
      const fold = L.c ? -(L.depan ? lipat[0] : lipat[1]) * j.ayun * gerakan + (L.psi0 ?? 0) : 0
      const Fx = gx, Fy = j.y + L.tinggi
      const tx = Fx - L.c * sin(fold), ty = Fy + L.c * cos(fold)
      // pangkal kaki dalam ruang akar (tubuh bergeser + miring), lalu target ke ruang pangkal
      const cp = cos(pitch), sp = sin(pitch)
      const hx = L.hip[0] * cp - L.hip[1] * sp, hy = L.hip[0] * sp + L.hip[1] * cp + by
      const rx = tx - hx, ry = ty - hy
      const lx = rx * cp + ry * sp, ly = -rx * sp + ry * cp
      const [a1, a2] = ik2(L.a, L.b, lx, ly, L.tekuk ?? (L.depan ? -1 : 1))
      L.pangkal.rotation.z = a1; L.s1.rotation.z = a2
      L.s2.rotation.z = fold - (pitch + a1 + a2)
      const kakiSudut = L.c ? fold * 0.6 : (j.s >= 0 ? -0.9 * sin(PI * Math.min(1, j.s * 1.4)) * gerakan : 0)
      L.s3.rotation.z = kakiSudut - fold
    })
    kepala.rotation.z = angguk0 + sin(fase * TAU * 2 + 0.6) * angguk * gerakan
    if (ekor) { ekor.rotation.y = sin(fase * TAU) * (o.ekor.ayun ?? 0.3) + sin(t * 1.7) * 0.05; ekor.rotation.x = sin(fase * TAU) * (o.ekor.ayunX ?? 0) }
    o.gerak?.(t, dt, { ...ctx, fase, kec, gerakan })
  }
  akar.userData.tick = atur
  atur(0, 0)
  return akar
}

/* ---------- dunia (panggung) ---------- */
// kubah langit bergradasi (tidak kena kabut)
function langit(atas, bawah, cakrawala = bawah) {
  const tex = kanvas(4, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, atas); g.addColorStop(0.42, bawah); g.addColorStop(0.5, cakrawala); g.addColorStop(1, cakrawala); x.fillStyle = g; x.fillRect(0, 0, w, h) })
  const m = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
  const s = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), m)
  s.renderOrder = -10
  return s
}
// tanah luas bertekstur; teksturnya bergeser saat hewan berjalan
function tanah(warna, lukis, ubin = 3, ukuran = 80) {
  const tex = kanvas(512, 512, (x, w, h) => { x.fillStyle = warna; x.fillRect(0, 0, w, h); lukis?.(x, w, h) })
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(ukuran / ubin, ukuran / ubin)
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })
  const g = new THREE.PlaneGeometry(ukuran, ukuran)
  g.rotateX(-PI / 2)
  const t = new THREE.Mesh(g, m); t.receiveShadow = true
  t.userData.geser = (dx) => { tex.offset.x += dx / ubin }
  return t
}
// bintik-bintik untuk tekstur tanah
const bintik = (warna, n, rMin, rMax, seed = 'b') => (x, w, h) => {
  const rnd = acak(seed)
  for (let i = 0; i < n; i++) { x.fillStyle = warna[i % warna.length]; x.globalAlpha = 0.25 + rnd() * 0.5; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, rMin + rnd() * (rMax - rMin), (rMin + rnd() * (rMax - rMin)) * 0.6, rnd() * PI, 0, TAU); x.fill() }
  x.globalAlpha = 1
}
// benda-benda yang bergeser ke -X mengikuti kecepatan hewan, muncul lagi di depan
function arus(items, R = 12) {
  const g = grup(...items)
  return { g, tick: (dx) => { for (const o of g.children) { o.position.x -= dx; if (o.position.x < -R) o.position.x += 2 * R } } }
}
// sebar benda acak di pita z tertentu (menjauhi jalur hewan)
function sebar(n, buat, o = {}) {
  const { R = 12, zMin = -9, zMax = -1.4, depan = 0, rnd = acak('sebar' + n) } = o
  return Array.from({ length: n }, (_, i) => {
    const b = buat(rnd, i)
    const zz = i < depan ? 1.6 + rnd() * 2.5 : zMin + rnd() * (zMax - zMin)
    b.position.set(-R + (i + rnd() * 0.8) * ((2 * R) / n), b.position.y, zz)
    b.rotation.y = rnd() * TAU
    return b
  })
}
// dunia lengkap: langit, tanah, benda dekat yang bergeser, benda jauh yang diam, tick tambahan
function dunia(o) {
  return (r) => {
    const g = grup()
    if (o.langit) g.add(langit(...o.langit))
    const tn = o.tanah ? tanah(...o.tanah) : null
    if (tn) g.add(tn)
    const dekat = arus(o.dekat ? o.dekat() : [], o.R ?? 12)
    g.add(dekat.g)
    if (o.jauh) g.add(o.jauh())
    const ext = o.tambah?.(g, r)
    return {
      grup: g,
      tick: (t, dt) => {
        const dx = (r.kecepatan ?? r.laju ?? 0) * dt
        tn?.userData.geser(dx); dekat.tick(dx)
        ext?.tick?.(t, dt, dx)
      },
      apung: ext?.apung,
    }
  }
}
// kamera lebih rendah supaya langit dan cakrawala terlihat di belakang hewan
function kameraRendah(o = {}) {
  const { naik = 0.12, arah = [0.62, 0.16, 0.78], jarak = 1, kabut = null, lihat = 0 } = o
  return (ctx) => {
    const { cam, mid, size } = ctx
    const d = cam.position.distanceTo(mid) * jarak
    const v = new THREE.Vector3(...arah).normalize().multiplyScalar(d)
    cam.position.copy(mid).add(v); cam.position.y += size.y * naik
    cam.lookAt(mid.x, mid.y + size.y * lihat, mid.z)
    if (kabut) ctx.scene.fog = new THREE.Fog(...kabut)
  }
}

// pohon-pohon dan tetumbuhan sederhana untuk dunia
const mDaun = (c) => bahan(c, { kasar: 0.9 })
function akasia(rnd) {
  const kayu = kulit('#6B4A33', 0.95)
  const g = grup(tabung(0.07, 0.1, 1.4, kayu, [0, 0.7, 0], [0, 0, 0.1], 8), tabung(0.04, 0.06, 0.7, kayu, [0.25, 1.4, 0], [0, 0, -0.6], 8), tabung(0.04, 0.06, 0.7, kayu, [-0.2, 1.35, 0], [0, 0, 0.6], 8))
  for (let i = 0; i < 5; i++) g.add(bola(0.5, mDaun('#6E8F3A'), [(i - 2) * 0.35, 1.75 + rnd() * 0.15, (rnd() - 0.5) * 0.5], [1.4, 0.32, 1.1]))
  g.scale.setScalar(1.4 + rnd() * 0.8)
  return g
}
function cemara(rnd, salju = false) {
  const g = grup(tabung(0.06, 0.09, 0.5, kulit('#5A3E2A'), [0, 0.25, 0], null, 8))
  for (let i = 0; i < 3; i++) { g.add(kerucut(0.55 - i * 0.13, 0.8, mDaun('#2F6B3E'), [0, 0.6 + i * 0.42, 0], null, 9)); if (salju) g.add(kerucut(0.3 - i * 0.07, 0.3, kulit('#F4F8FF'), [0, 0.85 + i * 0.42, 0], null, 9)) }
  g.scale.setScalar(1.2 + rnd() * 1.2)
  return g
}
function pohonDaun(rnd, warna = '#4F8F3F') {
  const g = grup(tabung(0.08, 0.12, 1.3, kulit('#6B4A33'), [0, 0.65, 0], null, 8))
  for (let i = 0; i < 4; i++) g.add(bola(0.5 + rnd() * 0.2, mDaun(warna), [(rnd() - 0.5) * 0.6, 1.5 + rnd() * 0.5, (rnd() - 0.5) * 0.6]))
  g.scale.setScalar(1 + rnd() * 0.9)
  return g
}
function batu(rnd, warna = '#9A8E80') {
  const b = bola(0.2 + rnd() * 0.25, kulit(warna, 0.95), [0, 0.05, 0], [1.3, 0.6 + rnd() * 0.3, 1])
  b.geometry = new THREE.DodecahedronGeometry(1, 1)
  b.scale.multiplyScalar(0.25 + rnd() * 0.2)
  return b
}
function rumpun(rnd, warna = '#5C9A42', tinggi = 0.25, n = 7) {
  const m = mDaun(warna)
  const g = grup(...Array.from({ length: n }, (_, i) => kerucut(0.025, tinggi * (0.6 + rnd() * 0.6), m, [(rnd() - 0.5) * 0.15, tinggi * 0.4, (rnd() - 0.5) * 0.15], [(rnd() - 0.5) * 0.6, 0, (rnd() - 0.5) * 0.6], 4)))
  g.children.forEach((c) => { c.castShadow = false })
  return g
}
// rumput rendah tersebar rapat (satu InstancedMesh) di petak yang ikut bergeser
function hamparanRumput(warna, n = 500, tinggi = 0.12, R = 6, zLuar = 5) {
  const rnd = acak('hampar' + warna)
  const titik = Array.from({ length: n }, () => ({ p: [(rnd() * 2 - 1) * R, 0, (rnd() * 2 - 1) * zLuar], d: [(rnd() - 0.5) * 0.5, 1, (rnd() - 0.5) * 0.5], s: 0.6 + rnd() * 0.8, c: rnd() > 0.5 ? warna[0] : warna[1] }))
  const im = rumbai(titik, { r: 0.02, panjang: tinggi, sisi: 3 })
  im.castShadow = false
  return im
}

/* ---------- 1. BADAK (badak sumatera/putih: dua cula, kulit tebal berlipat, kepala rendah) ---------- */
function badak(r) {
  const m = bahanBulu({ dasar: '#8C8A86', punggung: '#76736F', perut: '#9C9892', serat: 0.25, tonjol: 2, lukis: (x, w, h) => {
    // lipatan kulit tebal di bahu dan paha, keriput halus
    x.strokeStyle = 'rgba(40,36,32,0.5)'; x.lineWidth = 5
    for (const u of [0.33, 0.62]) { x.beginPath(); x.moveTo(u * w, 0); x.bezierCurveTo(u * w - 18, h * 0.25, u * w + 10, h * 0.4, u * w - 6, h * 0.5); x.bezierCurveTo(u * w + 10, h * 0.6, u * w - 18, h * 0.75, u * w, h); x.stroke() }
    x.lineWidth = 1.2; x.strokeStyle = 'rgba(40,36,32,0.18)'
    const rnd = acak('keriput'); for (let i = 0; i < 260; i++) { const px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 14, py + 6 + rnd() * 8); x.stroke() }
  } })
  const mKaki = bahanBulu({ dasar: '#85827D', serat: 0.2, tonjol: 2, lukis: (x, w, h) => { x.strokeStyle = 'rgba(40,36,32,0.3)'; x.lineWidth = 1.5; for (let i = 0; i < 40; i++) { x.beginPath(); x.moveTo((i / 40) * w, 0); x.lineTo((i / 40) * w + 4, h); x.stroke() } } })
  const mCula = bahan('#8A8478', { kasar: 0.6 })
  return berkaki4(r, {
    m, mKaki,
    badan: [[-1.0, 0.74, 0.03, 0.03], [-0.97, 0.76, 0.2, 0.2, 0.22], [-0.86, 0.76, 0.33, 0.27, 0.3], [-0.62, 0.73, 0.4, 0.29, 0.35], [-0.3, 0.71, 0.44, 0.28, 0.37], [0.0, 0.72, 0.44, 0.29, 0.36],
      [0.25, 0.76, 0.4, 0.3, 0.33], [0.45, 0.74, 0.32, 0.26, 0.28], [0.6, 0.68, 0.25, 0.21, 0.22], [0.72, 0.62, 0.2, 0.18, 0.18], [0.78, 0.6, 0.1, 0.08]],
    kepala: {
      pivot: [0.66, 0.63, 0],
      potongan: [[-0.04, 0.03, 0.15, 0.16, 0.15], [0.08, 0.02, 0.17, 0.17, 0.16], [0.22, -0.04, 0.155, 0.15, 0.14], [0.36, -0.12, 0.13, 0.13, 0.12], [0.48, -0.19, 0.12, 0.11, 0.11, 3], [0.56, -0.23, 0.115, 0.095, 0.095, 3.2], [0.61, -0.26, 0.09, 0.07, 0.06, 3], [0.635, -0.27, 0.03, 0.03]],
      tambah: (kg) => {
        kg.add(tanduk([[0.47, -0.08, 0], [0.5, 0.06, 0], [0.48, 0.2, 0], [0.42, 0.32, 0]], 0.07, mCula, { pipih: 0.85 }))
        kg.add(tanduk([[0.32, -0.0, 0], [0.33, 0.08, 0], [0.31, 0.15, 0]], 0.05, mCula, { pipih: 0.85 }))
        kg.add(...duaMata(0.018, 0.24, -0.02, 0.145, { kelopak: '#6E6A64', serong: 0.9 }))
        kg.add(...lubangHidung(0.018, 0.62, -0.2, 0.045))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.15, lebar: 0.05, tebal: 0.012, m, mDalam: kulit('#5E5A56'), runcing: 1.6 }); t.position.set(-0.02, 0.14, s * 0.1); t.rotation.set(s * 0.5, 0, -0.35); kg.add(t) }
        // garis mulut
        kg.add(kotak(0.12, 0.008, 0.2, kulit('#4A4642'), [0.56, -0.3, 0], [0, 0, -0.35], 0.004))
      },
    },
    ekor: { pivot: [-0.98, 0.82, 0], ayun: 0.35, buat: () => grup(tanduk([[0, 0, 0], [-0.05, -0.12, 0], [-0.07, -0.28, 0]], 0.025, m), bola(0.035, kulit('#3A3632'), [-0.07, -0.3, 0], [0.6, 1.4, 0.6])) },
    kaki: {
      depan: { hip: [0.3, 0.6, 0.24], a: 0.27, b: 0.26, ra: 0.15, rb: 0.12, rk: 0.11, kaki: () => kakiTiang(0.105, mKaki, '#4A4640', 3) },
      belakang: { hip: [-0.62, 0.64, 0.25], a: 0.3, b: 0.27, ra: 0.18, rb: 0.12, rk: 0.11, kaki: () => kakiTiang(0.105, mKaki, '#4A4640', 3) },
    },
    gaya: { pola: 'jalan', duty: 0.68, langkah: 0.42, angkat: 0.08, bob: 0.012, angguk: 0.04, oleng: 0.025, angguk0: -0.05 },
  })
}

/* ---------- 2. UNTA (unta baktria berpunuk dua, berjalan pace di padang pasir) ---------- */
function unta(r) {
  const m = bahanBulu({ dasar: '#C49A62', punggung: '#A97E4A', perut: '#D8B886', serat: 0.7 })
  const mKaki = bahanBulu({ dasar: '#C8A06A', serat: 0.5 })
  const mBulu = '#9A6E3E'
  const o = berkaki4(r, {
    m, mKaki,
    badan: [[-0.78, 1.26, 0.03, 0.03], [-0.76, 1.28, 0.16, 0.14, 0.16], [-0.66, 1.3, 0.24, 0.2, 0.24], [-0.45, 1.3, 0.28, 0.22, 0.27], [-0.2, 1.31, 0.3, 0.22, 0.27], [0.05, 1.32, 0.3, 0.22, 0.27],
      [0.28, 1.3, 0.27, 0.22, 0.26], [0.45, 1.24, 0.2, 0.2, 0.2], [0.58, 1.12, 0.12, 0.14, 0.15], [0.7, 1.0, 0.09, 0.11, 0.12], [0.86, 0.98, 0.085, 0.1, 0.1], [0.98, 1.08, 0.08, 0.09, 0.09],
      [1.06, 1.26, 0.075, 0.08, 0.08], [1.1, 1.4, 0.075, 0.08, 0.08], [1.12, 1.48, 0.05, 0.05]],
    segU: 70,
    kepala: {
      pivot: [1.1, 1.46, 0],
      potongan: [[-0.08, 0.0, 0.07, 0.07, 0.07], [0.0, 0.02, 0.085, 0.085, 0.075], [0.09, 0.0, 0.075, 0.07, 0.065], [0.2, -0.04, 0.055, 0.055, 0.055], [0.29, -0.07, 0.05, 0.05, 0.05], [0.33, -0.09, 0.045, 0.045, 0.045], [0.355, -0.1, 0.02, 0.02]],
      tambah: (kg) => {
        kg.add(...duaMata(0.017, 0.06, 0.035, 0.07, { kelopak: '#8A6440', serong: 0.7 }))
        // bulu mata lebat di atas mata
        for (const s of [1, -1]) kg.add(kotak(0.035, 0.006, 0.012, kulit('#3A2A1A'), [0.065, 0.055, s * 0.078], [0, 0, 0.2], 0.003))
        kg.add(...[1, -1].map((s) => kotak(0.03, 0.006, 0.008, kulit('#2A1E14'), [0.33, -0.065, s * 0.03], [0, s * 0.4, 0.3], 0.003)))
        // bibir atas terbelah
        kg.add(kotak(0.005, 0.03, 0.01, kulit('#5A4028'), [0.35, -0.1, 0], null, 0.002))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.07, lebar: 0.03, tebal: 0.008, m, mDalam: kulit('#6E5030'), bulat: true }); t.position.set(-0.04, 0.07, s * 0.05); t.rotation.set(s * 0.7, 0, -0.5); kg.add(t) }
        // jambul bulu di ubun-ubun
        kg.add(rumbai(Array.from({ length: 18 }, (_, i) => ({ p: [-0.04 + (i % 6) * 0.012, 0.07, ((i % 3) - 1) * 0.03], d: [-0.4, 1, ((i % 3) - 1) * 0.5], c: mBulu })), { r: 0.012, panjang: 0.05 }))
      },
    },
    ekor: { pivot: [-0.77, 1.3, 0], ayun: 0.4, buat: () => grup(tanduk([[0, 0, 0], [-0.04, -0.15, 0], [-0.04, -0.35, 0]], 0.025, m), rumbai(Array.from({ length: 8 }, (_, i) => ({ p: [-0.04, -0.28 - i * 0.01, (i % 3 - 1) * 0.01], d: [(i % 3 - 1) * 0.2, -1, 0], c: '#5A3E22' })), { r: 0.015, panjang: 0.12 })) },
    kaki: {
      depan: { hip: [0.34, 1.16, 0.17], a: 0.44, b: 0.36, c: 0.24, ra: 0.11, rb: 0.065, rc: 0.045, rk: 0.05, dx: 0.04, kaki: () => ({ g: grup(bola(0.08, kulit('#4A3A2A', 0.9), [0.03, -0.035, 0], [1.25, 0.45, 1.05])), tinggi: 0.07 }) },
      belakang: { hip: [-0.56, 1.18, 0.18], a: 0.42, b: 0.4, c: 0.24, ra: 0.14, rb: 0.06, rc: 0.045, rk: 0.05, kaki: () => ({ g: grup(bola(0.075, kulit('#4A3A2A', 0.9), [0.03, -0.035, 0], [1.25, 0.45, 1.05])), tinggi: 0.07 }) },
    },
    gaya: { pola: 'pace', duty: 0.6, langkah: 0.62, angkat: 0.12, bob: 0.02, angguk: 0.06, oleng: 0.05, lipat: [1.1, 0.6] },
    tambah: ({ tubuh }) => {
      // dua punuk berbulu, bulu panjang di leher bawah, lutut berbulu
      const pk = (x) => jaring(loft([[x - 0.17, 1.46, 0.02, 0.02], [x - 0.13, 1.5, 0.12, 0.07, 0.05], [x - 0.05, 1.62, 0.14, 0.12, 0.05], [x + 0.03, 1.66, 0.12, 0.1, 0.05], [x + 0.11, 1.56, 0.1, 0.06, 0.05], [x + 0.16, 1.46, 0.02, 0.02]], { segU: 24, segV: 18 }), m)
      tubuh.add(pk(-0.38), pk(0.14))
      const rnd = acak('unta')
      const jumbai = []
      for (let i = 0; i < 40; i++) { const u = rnd(); jumbai.push({ p: [0.5 + u * 0.4, 1.06 - u * 0.12 + (u > 0.6 ? (u - 0.6) * 0.3 : 0), (rnd() - 0.5) * 0.14], d: [(rnd() - 0.5) * 0.3, -1, (rnd() - 0.5) * 0.3], s: 0.6 + rnd() * 0.6, c: rnd() > 0.5 ? mBulu : '#8A5E30' }) }
      for (const xp of [-0.38, 0.14]) for (let i = 0; i < 14; i++) jumbai.push({ p: [xp - 0.04 + (rnd() - 0.5) * 0.16, 1.62 + rnd() * 0.03, (rnd() - 0.5) * 0.12], d: [(rnd() - 0.5), 0.6, (rnd() - 0.5)], s: 0.5 + rnd() * 0.4, c: mBulu })
      tubuh.add(rumbai(jumbai, { r: 0.025, panjang: 0.13 }))
    },
  })
  return o
}

/* ---------- dunia: padang pasir untuk unta ---------- */
const gurun = dunia({
  langit: ['#3F8FE0', '#BFE3FA', '#F4DDB0'],
  tanah: ['#E6C27E', (x, w, h) => {
    // riak pasir
    x.strokeStyle = 'rgba(176,130,70,0.35)'; x.lineWidth = 3
    for (let i = 0; i < 26; i++) { x.beginPath(); const y = (i / 26) * h; x.moveTo(0, y); for (let px = 0; px <= w; px += 16) x.lineTo(px, y + sin(px * 0.05 + i) * 5); x.stroke() }
    bintik(['#F2D69A', '#C9A060'], 120, 3, 10, 'pasir')(x, w, h)
  }, 2.5],
  dekat: () => {
    const items = sebar(10, (rnd, i) => {
      if (i % 3 === 0) { // kaktus saguaro
        const mk = kulit('#4E8A4A', 0.8)
        const g = grup(tabung(0.09, 0.1, 1.0, mk, [0, 0.5, 0], null, 10), bola(0.09, mk, [0, 1.0, 0]), tabung(0.06, 0.06, 0.35, mk, [0.16, 0.6, 0], null, 8), tabung(0.06, 0.06, 0.2, mk, [0.1, 0.42, 0], [0, 0, PI / 2], 8), bola(0.06, mk, [0.16, 0.78, 0]))
        g.scale.setScalar(0.9 + rnd() * 0.8)
        return g
      }
      return i % 3 === 1 ? batu(rnd, '#B88A5A') : rumpun(rnd, '#9A9A4A', 0.2, 6)
    }, { zMin: -7, zMax: -1.5, depan: 2 })
    return items
  },
  jauh: () => {
    // bukit pasir (dune) berlapis di kejauhan, matahari terik
    const g = grup()
    const rnd = acak('dune')
    for (let i = 0; i < 9; i++) {
      const a = -PI * 0.2 - (i / 8) * PI * 1.1, rr = 15 + rnd() * 9
      const d = bola(1, kulit(i % 2 ? '#E9C786' : '#DDB26E', 1), [cos(a) * rr, -1.2, sin(a) * rr], [5 + rnd() * 4, 2.2 + rnd() * 1.8, 3.2])
      d.rotation.y = -a; d.castShadow = false
      g.add(d)
    }
    const mt = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 12), new THREE.MeshBasicMaterial({ color: '#FFF6D0', fog: false }))
    mt.position.set(-14, 11, -26)
    const halo = new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 12), new THREE.MeshBasicMaterial({ color: '#FFF1B0', transparent: true, opacity: 0.35, fog: false, depthWrite: false }))
    halo.position.copy(mt.position)
    g.add(mt, halo)
    return g
  },
  tambah: (g) => {
    // bukit pasir dekat yang ikut bergeser + debu tertiup
    const rnd = acak('dunedekat')
    const dune = arus(Array.from({ length: 5 }, (_, i) => { const d = bola(1, kulit('#E3BD78', 1), [-14 + i * 6.5, -0.55, -5 - rnd() * 3], [2.6, 0.9 + rnd() * 0.5, 1.6]); d.castShadow = false; return d }), 16)
    const debu = Array.from({ length: 14 }, () => { const b = bola(0.05 + rnd() * 0.08, bahan('#F0D8A8', { buram: 0.35 }), [(rnd() - 0.5) * 8, rnd() * 0.4, (rnd() - 0.5) * 4]); b.castShadow = false; return b })
    g.add(dune.g, ...debu)
    return { tick: (t, dt, dx) => { dune.tick(dx * 0.6); debu.forEach((b, i) => { b.position.x -= dx * 1.6 + dt * 0.6; b.position.y = 0.05 + Math.abs(sin(t * 0.8 + i)) * 0.35; if (b.position.x < -5) b.position.x += 10 }) } }
  },
})
const sabana = dunia({
  langit: ['#4A9BE0', '#CDE9F8', '#E8DDB0'],
  tanah: ['#C9B46A', bintik(['#B09A50', '#D8C880', '#8A8A48'], 160, 4, 14, 'sabana'), 3],
  dekat: () => [...sebar(8, (rnd, i) => (i % 2 ? akasia(rnd) : batu(rnd, '#A89A84')), { zMin: -10, zMax: -2.5 }), hamparanRumput(['#B8A452', '#9C9A4A'], 500, 0.16)],
  jauh: () => grup(...Array.from({ length: 6 }, (_, i) => { const a = -PI * 0.3 - i * 0.25, d = bola(1, kulit('#9AAE7A', 1), [cos(a) * 24, -2, sin(a) * 24], [8, 3, 4]); d.castShadow = false; return d })),
})

/* ---------- daftar resep ---------- */
// resep hewan berjalan: buat() memakai objek resep itu sendiri (untuk berbagi kecepatan dengan panggung)
function resep(buat, p = {}) {
  const r = { panggung: 'mamalia', kamera: 'serong', ...p }
  r.buat = () => buat(r)
  return r
}
const KABUT_GURUN = ['#F2DDB0', 9, 34]

export const RESEP_MAMALIA = {
  badak: resep(badak, { dunia: sabana, laju: 0.5, siap: kameraRendah({ kabut: ['#E8E0C0', 10, 38] }) }),
  unta: resep(unta, { dunia: gurun, laju: 0.8, siap: kameraRendah({ kabut: KABUT_GURUN, naik: 0.05 }) }),
}
