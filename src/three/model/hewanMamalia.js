import { THREE, bahan, bola, kerucut, tabung, kotak, grup, poros, kanvas, acak, donat, TAU } from './alat.js'
import { loft, ruas, bahanBulu, teksturBulu, ik2, rumbai } from './loft.js'
import { resepMamalia2 } from './hewanMamalia2.js'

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
  const { iris = '#2A1A10', kelopak = null, putih = false, datar = false } = o
  const pupil = bola(r * 0.55, bahan('#050505', { kasar: 0.05 }), [r * 0.55, 0, 0])
  if (datar) pupil.scale.set(1, 0.4, 1.7) // pupil mendatar seperti kambing
  const g = grup(bola(r, bahan(iris, { kasar: 0.06 }), [0, 0, 0]), pupil,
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
  return jaring(loft(titik.map((p, i) => { const u = i / (n - 1), r = Math.max(0.003, r0 * (1 - u) ** (o.pangkat ?? 0.8)); return { p, w: r * (o.pipih ?? 1), h: r, hb: r } }), { segU: 24, segV: 12, sisi: o.sisi ?? [0, 0, 1] }), m)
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
  const { pola = 'jalan', duty = 0.65, langkah = 0.4, angkat = 0.08, bob = 0.015, angguk = 0.05, oleng = 0.02, angguk0 = 0, lipat = [0.9, 0.5], tekan = 0, lambung = null, miring = 0, tapak = false } = gaya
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
  ctx.kaki = kaki; ctx.ekor = ekor
  o.tambah?.(ctx)
  const off = POLA[pola] ?? pola
  let fase = 0, kec = 0
  // kaki yang sedikit terlalu pendek untuk tinggi pinggulnya tidak sampai ke tanah di ujung langkah: telapak melayang dan
  // terseret (selip). Badan diturunkan secukupnya supaya target telapak terjangkau (98,5% panjang kaki) di seluruh fase menapak.
  let turun = 0
  if (gaya.turun !== false) for (const L of kaki) {
    const lc = L.c || 0, psi = L.c ? (L.psi0 ?? 0) : 0
    const dy = L.hip[1] + bob - (L.tinggi + lc * cos(psi)), capai = 0.985 * (L.a + L.b)
    for (const u of [-0.5, 0.5]) {
      const dx = (L.dx ?? 0) + u * langkah - lc * sin(psi)
      turun = Math.max(turun, dy - Math.sqrt(Math.max(0, capai * capai - dx * dx)))
    }
  }
  const yTubuh = -turun
  akar.userData.turun = turun
  const atur = (t, dt) => {
    const k = akar.scale.x || 1
    const target = o.kecepatan ? o.kecepatan(t) : r.laju
    kec = dt ? lerp(kec, target, Math.min(1, dt * 3)) : target
    r.kecepatan = kec
    const gerakan = Math.min(1, kec / (r.laju || 1)) // 0 = diam, 1 = berjalan penuh
    // tapak: irama tetap dan langkah mengecil sebanding kecepatan, sehingga telapak yang menapak bergeser tepat secepat tanah
    // (laju/k * duty / langkah siklus per detik). Semua hewan memakai tapak sejak Des 22; rumus lama (tanpa tapak) membuat
    // telapak yang menapak bergeser v/duty² (2-9x kecepatan tanah) dan hanya disisakan untuk resep lama yang belum disetel.
    fase = (fase + (tapak ? (dt * ((r.laju || 1) / k) * duty) / langkah * (gerakan > 0.002 ? 1 : 0) : (dt * (kec / k)) / (duty * langkah))) % 1
    const lb = lambung ? lambung(fase) : [0, 0] // lompatan: tubuh melambung dan menukik
    // tekan (badan direndahkan, mis. kucing mengendap) dan miring (badan condong, mis. kanguru tegak) boleh berupa fungsi waktu
    const tk = typeof tekan === 'function' ? tekan(t, gerakan) : tekan, mr = typeof miring === 'function' ? miring(t, gerakan) : miring
    const by = yTubuh + bob * cos(fase * TAU * 2) * gerakan - tk + lb[0] * gerakan
    const pitch = mr + sin(fase * TAU) * 0.012 * gerakan + lb[1] * gerakan
    tubuh.position.y = by; tubuh.rotation.z = pitch
    tubuh.rotation.x = sin(fase * TAU) * oleng * gerakan
    kaki.forEach((L, i) => {
      const f = (fase + off[i]) % 1
      const j = jejak(f, duty, langkah * gerakan, angkat * gerakan)
      L._j = j // dipakai uji selip telapak
      const gx = L.hip[0] + (L.dx ?? 0) + j.x
      const fold = L.c ? -(L.depan ? lipat[0] : lipat[1]) * j.ayun * gerakan + (L.psi0 ?? 0) : 0
      const Fx = gx, Fy = j.y + L.tinggi
      const lc = L.c || 0, tx = Fx - lc * sin(fold), ty = Fy + lc * cos(fold)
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
  akar.userData.kaki = kaki; akar.userData.kepala = kepala // dipakai uji selip dan lembar kontak kepala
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
        if (!o.diam) { tn?.userData.geser(dx); dekat.tick(dx) }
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
      // badak hitam: kepala ~1/4 panjang tubuh, dahi cekung di antara dua cula, cula depan tepat di atas lubang hidung
      potongan: [[-0.04, 0.03, 0.15, 0.16, 0.15], [0.08, 0.02, 0.165, 0.165, 0.16], [0.2, -0.03, 0.15, 0.15, 0.14], [0.31, -0.09, 0.13, 0.135, 0.12], [0.4, -0.14, 0.115, 0.12, 0.1, 3], [0.46, -0.17, 0.1, 0.1, 0.085, 3], [0.5, -0.19, 0.075, 0.075, 0.06, 2.6], [0.52, -0.2, 0.03, 0.03]],
      tambah: (kg) => {
        kg.add(tanduk([[0.42, -0.06, 0], [0.45, 0.07, 0], [0.43, 0.2, 0], [0.37, 0.31, 0]], 0.07, mCula, { pipih: 0.85 }))
        kg.add(tanduk([[0.27, 0.03, 0], [0.28, 0.11, 0], [0.26, 0.18, 0]], 0.05, mCula, { pipih: 0.85 }))
        kg.add(...duaMata(0.017, 0.2, -0.03, 0.138, { kelopak: '#6E6A64', serong: 0.9 }))
        kg.add(...lubangHidung(0.017, 0.5, -0.17, 0.045))
        kg.add(kerucut(0.045, 0.085, kulit('#7E7A74'), [0.51, -0.215, 0], [0, 0, -PI / 2 - 0.6], 14)) // bibir atas lancip (mengait)
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.15, lebar: 0.05, tebal: 0.012, m, mDalam: kulit('#5E5A56'), runcing: 1.6 }); t.position.set(-0.02, 0.14, s * 0.1); t.rotation.set(s * 0.5, 0, -0.35); kg.add(t) }
        // garis mulut
        for (const s of [1, -1]) { const b = bola(0.06, kulit('#4A4642'), [0.43, -0.215, s * 0.072], [1, 0.08, 0.2]); b.rotation.z = -0.45; kg.add(b) }
      },
    },
    ekor: { pivot: [-0.98, 0.82, 0], ayun: 0.35, buat: () => grup(tanduk([[0, 0, 0], [-0.05, -0.12, 0], [-0.07, -0.28, 0]], 0.025, m), bola(0.035, kulit('#3A3632'), [-0.07, -0.3, 0], [0.6, 1.4, 0.6])) },
    kaki: {
      depan: { hip: [0.3, 0.6, 0.24], a: 0.27, b: 0.26, ra: 0.15, rb: 0.12, rk: 0.11, kaki: () => kakiTiang(0.105, mKaki, '#4A4640', 3) },
      belakang: { hip: [-0.62, 0.64, 0.25], a: 0.3, b: 0.27, ra: 0.18, rb: 0.12, rk: 0.11, kaki: () => kakiTiang(0.105, mKaki, '#4A4640', 3) },
    },
    gaya: { tapak: true, pola: 'jalan', duty: 0.68, langkah: 0.357, angkat: 0.08, bob: 0.012, angguk: 0.04, oleng: 0.025, angguk0: -0.05 },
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
    gaya: { tapak: true, pola: 'pace', duty: 0.6, langkah: 0.508, angkat: 0.12, bob: 0.02, angguk: 0.06, oleng: 0.05, lipat: [1.1, 0.6] },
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

/* ---------- tambahan bersama (hewan revisi lanjutan) ---------- */
// kumis: helai tipis ke kiri-kanan moncong
function kumis(p, panjang = 0.12, warna = '#F2EEE6', n = 4) {
  const t = []
  for (const s of [1, -1]) for (let i = 0; i < n; i++) t.push({ p: [p[0], p[1] - i * 0.006, s * p[2]], d: [0.3, 0.15 - i * 0.12, s], c: warna })
  return rumbai(t, { r: 0.0022, panjang, sisi: 3 })
}
// jumbai di permukaan loft (duri, surai, bulu gondrong): u sepanjang tulang, v keliling (0 = punggung, 0.5 = perut)
function jumbaiDi(geo, o) {
  const { n = 200, u = [0, 1], v = [0, 1], condong = [0, 0, 0], kuat = 1, warna = ['#555555'], seed = 'j', s = [0.7, 1.2], tanam = 0.01 } = o
  const rnd = acak(seed), t = []
  for (let i = 0; i < n; i++) {
    const uu = u[0] + rnd() * (u[1] - u[0]), vv = (v[0] + rnd() * (v[1] - v[0]) + 2) % 1
    const { p, n: nn } = geo.userData.titik(uu, vv)
    const d = nn.clone().multiplyScalar(kuat).add(new THREE.Vector3(...condong)).normalize()
    t.push({ p: p.clone().addScaledVector(nn, -tanam).toArray(), d: d.toArray(), s: s[0] + rnd() * (s[1] - s[0]), c: warna[i % warna.length] })
  }
  return t
}
// pola lukis tekstur
const keriting = (x, w, h) => { const rnd = acak('keriting'); x.lineWidth = 2.5; for (let i = 0; i < 1400; i++) { x.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.1)'; x.beginPath(); x.arc(rnd() * w, rnd() * h, 2 + rnd() * 4, 0, TAU); x.stroke() } }
const cincin = (warna, n, lebar = 0.5) => (x, w, h) => { x.fillStyle = warna; for (let i = 0; i < n; i++) x.fillRect(((i + 0.25) / n) * w, 0, (lebar / n) * w, h) }
const bercak = (warna, n, seed) => (x, w, h) => { const rnd = acak(seed); x.fillStyle = warna; for (let i = 0; i < n; i++) { x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 50, 14 + rnd() * 30, rnd() * PI, 0, TAU); x.fill() } }
// gerak berselang: jalan sekian detik lalu berhenti (mengendus, makan, menguap)
const selang = (laju, jalan, diam) => (t) => ((t % (jalan + diam)) < jalan ? laju : 0)
const fDiam = (t, jalan, diam) => { const s = (t % (jalan + diam)) - jalan; return s > 0 ? s : -1 } // detik sejak berhenti, -1 = sedang jalan
// tinggi rancangan -> tinggi dunia setelah model dirapikan (air kuda nil dan berang-berang)
const keDunia = (r, y) => y * (r._akar?.scale.y ?? 1) + (r._akar?.position.y ?? 0)
// kamera ke bagian tertentu saja (koala dan kungkang: batang/dahan panjang tidak ikut dibingkai)
function kameraFokus(o = {}) {
  const { arah = [0.3, 0.1, 1], jarak = 1.2, kabut = null, geser = [0, 0, 0] } = o
  return function (ctx) {
    ctx.scene.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(this._fokus ?? ctx.model)
    const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()).add(new THREE.Vector3(...geser).multiplyScalar(size.length()))
    const d = (size.length() / 2 / Math.sin((ctx.cam.fov * PI) / 360)) * jarak
    ctx.cam.position.copy(mid).add(new THREE.Vector3(...arah).normalize().multiplyScalar(d)); ctx.cam.lookAt(mid)
    if (kabut) ctx.scene.fog = new THREE.Fog(...kabut)
  }
}
// air: bidang bening beriak di ketinggian dunia tertentu
function air(y, warna = '#4E8FA0', o = {}) {
  const tex = kanvas(256, 256, (x, w, h) => { x.fillStyle = warna; x.fillRect(0, 0, w, h); const rnd = acak('riak'); x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 2; for (let i = 0; i < 60; i++) { const px = rnd() * w, py = rnd() * h; x.beginPath(); x.ellipse(px, py, 8 + rnd() * 20, 2 + rnd() * 3, 0, 0, TAU); x.stroke() } })
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(o.ulang ?? 20, o.ulang ?? 20)
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity: o.buram ?? 0.8, roughness: 0.12, metalness: 0.1, depthWrite: false })
  const g = new THREE.PlaneGeometry(80, 80); g.rotateX(-PI / 2)
  const a = new THREE.Mesh(g, m); a.position.y = y; a.renderOrder = 2
  a.userData.tick = (t, dx) => { tex.offset.x += dx / (80 / tex.repeat.x); tex.offset.y = sin(t * 0.3) * 0.02 }
  return a
}
// tumbuhan dan benda dunia tambahan
function bunga(rnd, k = 1) {
  const warna = ['#F2C94C', '#EB5757', '#FFFFFF', '#BB6BD9', '#F2994A'][Math.floor(rnd() * 5)]
  const g = grup(tabung(0.012, 0.016, 0.8, kulit('#4C8A3A'), [0, 0.4, 0], null, 5))
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.add(bola(0.07, kulit(warna, 0.7), [cos(a) * 0.07, 0.8, sin(a) * 0.07], [1, 0.3, 1])) }
  g.add(bola(0.05, kulit('#F2B01E'), [0, 0.82, 0]))
  g.children.forEach((c) => { c.castShadow = false })
  g.scale.setScalar(k * (0.7 + rnd() * 0.6))
  return g
}
function jamur(rnd, k = 1) {
  const merah = rnd() > 0.5
  const g = grup(tabung(0.06, 0.07, 0.24, kulit('#F1EADA'), [0, 0.12, 0], null, 10), bola(0.16, kulit(merah ? '#C8402E' : '#A9784A', 0.6), [0, 0.24, 0], [1, 0.55, 1]))
  if (merah) for (let i = 0; i < 6; i++) { const a = rnd() * TAU; g.add(bola(0.025, kulit('#FFFFFF'), [cos(a) * 0.1, 0.3, sin(a) * 0.1])) }
  g.scale.setScalar(k * (0.7 + rnd() * 0.7))
  return g
}
function kayuRebah(rnd, k = 1) {
  const g = grup(tabung(0.18, 0.2, 1.8, kulit('#6E4E34', 0.95), [0, 0.18, 0], [0, 0, PI / 2], 12), tabung(0.15, 0.15, 0.02, kulit('#C9A274'), [0.91, 0.18, 0], [0, 0, PI / 2], 12))
  g.scale.setScalar(k * (0.8 + rnd() * 0.4))
  return g
}
function gunung(warna, x, z, tinggi, lebar, salju = false) {
  const g = grup(kerucut(lebar, tinggi, kulit(warna, 1), [x, tinggi / 2 - 0.5, z], null, 7))
  if (salju) g.add(kerucut(lebar * 0.32, tinggi * 0.32, kulit('#F4F8FF', 1), [x, tinggi * 0.84 - 0.5, z], null, 7))
  g.traverse((c) => { c.castShadow = false })
  return g
}
const lingkar = (n, buat, rMin, rMax, a0 = -PI * 0.15, a1 = -PI * 1.15, seed = 'ling') => {
  const rnd = acak(seed)
  return Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * (i + rnd() * 0.6)) / n, rr = rMin + rnd() * (rMax - rMin), b = buat(rnd, i); b.position.set(cos(a) * rr, b.position.y, sin(a) * rr); return b })
}

/* ---------- 3. LANDAK (hedgehog: kubah berduri cokelat-krem, moncong runcing, kaki pendek tersembunyi, berlari kecil sambil mengendus) ---------- */
function landak(r) {
  const m = bahanBulu({ dasar: '#8A6E54', perut: '#B89A7A', serat: 0.8 })
  const mWajah = bahanBulu({ dasar: '#B8936A', perut: '#D8C0A0', punggung: '#8A6A4A', serat: 0.6 })
  const mKaki = kulit('#9A7A64', 0.7)
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.46, 0.22, 0.03, 0.03], [-0.43, 0.24, 0.16, 0.14, 0.09], [-0.34, 0.27, 0.25, 0.22, 0.13], [-0.18, 0.29, 0.3, 0.27, 0.14], [0.0, 0.29, 0.3, 0.27, 0.14], [0.14, 0.27, 0.26, 0.23, 0.13], [0.25, 0.24, 0.19, 0.17, 0.11], [0.32, 0.21, 0.1, 0.1, 0.08], [0.35, 0.2, 0.04, 0.04]],
    kepala: {
      pivot: [0.3, 0.2, 0], m: mWajah,
      potongan: [[-0.04, 0, 0.09, 0.09, 0.08], [0.04, 0.0, 0.1, 0.09, 0.08], [0.12, -0.02, 0.07, 0.065, 0.06], [0.2, -0.045, 0.04, 0.035, 0.035], [0.26, -0.06, 0.02, 0.018, 0.018], [0.275, -0.062, 0.008, 0.008]],
      tambah: (kg) => {
        kg.add(bola(0.022, bahan('#151010', { kasar: 0.15 }), [0.272, -0.06, 0]))
        kg.add(...duaMata(0.017, 0.085, 0.025, 0.06, { serong: 0.8 }))
        kg.add(kumis([0.24, -0.055, 0.015], 0.07, '#3A2E26', 3))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.045, lebar: 0.032, tebal: 0.006, m: mWajah, mDalam: kulit('#8A6A58'), bulat: true }); t.position.set(-0.01, 0.065, s * 0.07); t.rotation.set(s * 0.6, 0, -0.3); kg.add(t) }
        // duri di ubun-ubun menyambung ke punggung
        const rnd = acak('dahi')
        kg.add(rumbai(Array.from({ length: 40 }, (_, i) => ({ p: [-0.07 + rnd() * 0.08, 0.05 + rnd() * 0.03, (rnd() - 0.5) * 0.12], d: [-1, 0.55, (rnd() - 0.5) * 0.4], s: 0.6 + rnd() * 0.4, c: ['#3E3026', '#EDE3D0', '#5C4634'][i % 3] })), { r: 0.012, panjang: 0.1 }))
      },
    },
    kaki: {
      depan: { hip: [0.18, 0.13, 0.13], a: 0.065, b: 0.06, ra: 0.035, rb: 0.028, rk: 0.024, kaki: () => telapak({ panjang: 0.06, lebar: 0.025, tebal: 0.016, m: mKaki, nCakar: 5, pCakar: 0.015 }) },
      belakang: { hip: [-0.26, 0.13, 0.13], a: 0.065, b: 0.06, ra: 0.04, rb: 0.028, rk: 0.024, kaki: () => telapak({ panjang: 0.07, lebar: 0.026, tebal: 0.016, m: mKaki, nCakar: 5, pCakar: 0.015 }) },
    },
    gaya: { tapak: true, pola: 'trot', duty: 0.55, langkah: 0.1, angkat: 0.03, bob: 0.006, angguk: 0.06, oleng: 0.03 },
    kecepatan: selang(r.laju, 3.5, 1.6),
    tambah: ({ tubuh, badan }) => {
      // ±700 duri: pangkal gelap ujung krem, condong ke belakang menutupi kubah punggung
      tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 720, u: [0.05, 0.93], v: [-0.33, 0.33], condong: [-1.3, 0.2, 0], kuat: 0.9, warna: ['#3E3026', '#EDE3D0', '#5C4634', '#2E241C', '#D8CBB4'], seed: 'duri', s: [0.8, 1.2], tanam: 0.015 }), { r: 0.013, panjang: 0.12 }))
    },
    gerak: (t, dt, { kepala, gerakan }) => { kepala.rotation.y = sin(t * 9) * 0.07 * (1 - gerakan * 0.6); kepala.rotation.z += sin(t * 14) * 0.03 * (1 - gerakan) },
  })
}

/* ---------- 4. HAMSTER (hamster suriah: bulat tanpa leher, emas-putih, kantong pipi menggembung saat berhenti) ---------- */
function hamster(r) {
  const m = bahanBulu({ dasar: '#D99448', punggung: '#BD7632', perut: '#FAF3E8', lebarPerut: 0.3, serat: 0.9 })
  const mPutih = bahanBulu({ dasar: '#F8F0E4', serat: 0.7 })
  const mPink = kulit('#F0B4A4', 0.6)
  const pipi = []
  return berkaki4(r, {
    m, mKaki: mPink,
    badan: [[-0.3, 0.2, 0.03, 0.03], [-0.28, 0.21, 0.14, 0.13, 0.12], [-0.2, 0.23, 0.21, 0.19, 0.17], [-0.06, 0.24, 0.24, 0.21, 0.19], [0.08, 0.23, 0.23, 0.2, 0.18], [0.18, 0.22, 0.19, 0.17, 0.15], [0.24, 0.22, 0.14, 0.13, 0.12], [0.27, 0.22, 0.08, 0.08]],
    kepala: {
      pivot: [0.22, 0.25, 0],
      potongan: [[-0.06, 0, 0.13, 0.12, 0.11], [0.03, 0.0, 0.135, 0.12, 0.11], [0.1, -0.02, 0.115, 0.1, 0.09], [0.16, -0.04, 0.07, 0.06, 0.05], [0.2, -0.05, 0.03, 0.03, 0.025], [0.21, -0.05, 0.01, 0.01]],
      tambah: (kg) => {
        for (const s of [1, -1]) { const p = bola(0.08, mPutih, [0.07, -0.05, s * 0.085], [1.05, 0.85, 0.9]); pipi.push(p); kg.add(p) }
        kg.add(bola(0.016, kulit('#E8908A', 0.5), [0.205, -0.045, 0]))
        kg.add(...duaMata(0.026, 0.09, 0.035, 0.08, { iris: '#0A0606', serong: 0.85 }))
        kg.add(kumis([0.18, -0.05, 0.03], 0.1, '#F4EEE4', 3))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.07, lebar: 0.05, tebal: 0.008, m, mDalam: kulit('#E9A8A0'), bulat: true }); t.position.set(-0.02, 0.085, s * 0.075); t.rotation.set(s * 0.55, 0, -0.25); kg.add(t) }
        kg.add(bola(0.06, mPutih, [0.12, -0.065, 0], [1.2, 0.6, 1.3])) // dagu putih
      },
    },
    ekor: { pivot: [-0.29, 0.2, 0], ayun: 0.2, buat: () => bola(0.02, mPink, [-0.01, -0.005, 0], [1.4, 0.8, 0.8]) },
    kaki: {
      depan: { hip: [0.14, 0.085, 0.11], a: 0.045, b: 0.04, ra: 0.03, rb: 0.022, rk: 0.018, kaki: () => telapak({ panjang: 0.045, lebar: 0.02, tebal: 0.012, m: mPink, cakar: '#F4E4DA', nCakar: 4, pCakar: 0.01 }) },
      belakang: { hip: [-0.18, 0.09, 0.12], a: 0.05, b: 0.04, ra: 0.04, rb: 0.022, rk: 0.018, kaki: () => telapak({ panjang: 0.055, lebar: 0.022, tebal: 0.012, m: mPink, cakar: '#F4E4DA', nCakar: 5, pCakar: 0.01 }) },
    },
    gaya: { tapak: true, pola: 'jalan', duty: 0.6, langkah: 0.08, angkat: 0.025, bob: 0.006, angguk: 0.04, oleng: 0.05 },
    kecepatan: selang(r.laju, 3.2, 2.8),
    gerak: (t, dt, { kepala, gerakan }) => {
      // berhenti: menjejalkan makanan, kantong pipi menggembung lalu kempis lagi saat jalan
      const s = fDiam(t, 3.2, 2.8), g = s < 0 ? 0 : halus(s / 1.2) * (1 - halus((s - 2.2) / 0.6))
      pipi.forEach((p) => p.scale.set(1.05 + 0.45 * g, 0.85 + 0.35 * g, 0.9 + 0.55 * g))
      kepala.rotation.z += sin(t * 18) * 0.025 * g // mengunyah
      kepala.rotation.y = sin(t * 6) * 0.06
    },
  })
}

/* ---------- 5. BERUANG (beruang cokelat: punuk otot di bahu, wajah cekung, telapak plantigrade bercakar panjang, jalan berat sambil mengayun kepala) ---------- */
function beruang(r) {
  const m = bahanBulu({ dasar: '#6E4A2C', punggung: '#4E321C', perut: '#7E5A3A', serat: 1.3, tonjol: 1.8, lukis: (x, w, h) => { const rnd = acak('grizzly'); x.strokeStyle = 'rgba(214,180,130,0.12)'; x.lineWidth = 2; for (let i = 0; i < 500; i++) { const px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 8, py + (rnd() - 0.5) * 4); x.stroke() } } })
  const mKaki = bahanBulu({ dasar: '#4E321E', serat: 1 })
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.9, 0.78, 0.03, 0.03], [-0.87, 0.8, 0.2, 0.2, 0.22], [-0.75, 0.84, 0.3, 0.27, 0.3], [-0.5, 0.85, 0.35, 0.3, 0.34], [-0.2, 0.86, 0.36, 0.31, 0.35], [0.1, 0.92, 0.36, 0.37, 0.34], [0.3, 0.92, 0.33, 0.35, 0.32], [0.48, 0.84, 0.26, 0.27, 0.26], [0.62, 0.74, 0.19, 0.2, 0.2], [0.7, 0.7, 0.14, 0.15, 0.15], [0.74, 0.69, 0.06, 0.06]],
    kepala: {
      pivot: [0.66, 0.7, 0],
      potongan: [[-0.06, 0.02, 0.15, 0.15, 0.14], [0.06, 0.03, 0.18, 0.16, 0.15], [0.16, 0.0, 0.15, 0.13, 0.13], [0.25, -0.05, 0.1, 0.085, 0.09], [0.34, -0.08, 0.08, 0.07, 0.07], [0.4, -0.09, 0.065, 0.06, 0.06], [0.43, -0.095, 0.03, 0.03]],
      tambah: (kg) => {
        kg.add(bola(0.04, bahan('#141010', { kasar: 0.2 }), [0.42, -0.075, 0], [0.8, 0.7, 1.15]))
        kg.add(bola(0.075, bahanBulu({ dasar: '#8A6440', serat: 0.6 }), [0.33, -0.1, 0], [1.4, 0.75, 1])) // moncong lebih terang
        kg.add(...duaMata(0.02, 0.17, 0.055, 0.1, { serong: 0.6 }))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.08, lebar: 0.065, tebal: 0.015, m, mDalam: kulit('#3A2616'), bulat: true }); t.position.set(-0.02, 0.15, s * 0.11); t.rotation.set(s * 0.5, 0, -0.2); kg.add(t) }
        // jambang bulu di pipi
        kg.add(rumbai(Array.from({ length: 30 }, (_, i) => { const s = i % 2 ? 1 : -1; return { p: [-0.02 + (i % 5) * 0.025, -0.06 + (i % 3) * 0.03, s * 0.15], d: [-0.6, -0.3, s], c: i % 3 ? '#6E4A2C' : '#8A6440' } }), { r: 0.025, panjang: 0.07 }))
      },
    },
    ekor: { pivot: [-0.89, 0.86, 0], ayun: 0.1, buat: () => bola(0.05, m, [-0.02, 0, 0], [1.2, 0.8, 0.9]) },
    kaki: {
      depan: { hip: [0.25, 0.82, 0.21], a: 0.4, b: 0.33, ra: 0.17, rb: 0.12, rk: 0.1, kaki: () => telapak({ panjang: 0.2, lebar: 0.1, tebal: 0.06, m: mKaki, cakar: '#D8D0C0', pCakar: 0.08, mundur: 0.3 }) },
      belakang: { hip: [-0.62, 0.82, 0.21], a: 0.4, b: 0.34, ra: 0.21, rb: 0.12, rk: 0.1, kaki: () => telapak({ panjang: 0.25, lebar: 0.1, tebal: 0.06, m: mKaki, cakar: '#C8C0B0', pCakar: 0.045, mundur: 0.55 }) },
    },
    gaya: { tapak: true, pola: 'jalan', duty: 0.65, langkah: 0.425, angkat: 0.1, bob: 0.02, angguk: 0.05, oleng: 0.045, angguk0: -0.12 },
    tambah: ({ tubuh, badan }) => tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 140, u: [0.55, 0.85], v: [-0.2, 0.2], condong: [-0.8, 0.2, 0], warna: ['#5A3A22', '#6E4A2C', '#7A5434'], seed: 'punuk' }), { r: 0.035, panjang: 0.09 })),
    gerak: (t, dt, { kepala, fase }) => { kepala.rotation.y = sin(fase * TAU) * 0.13 },
  })
}

/* ---------- 6. BABI HUTAN (tubuh pipih tinggi di bahu, surai kaku di punggung, moncong panjang bercakram, taring melengkung ke atas, kaki ramping berkuku belah) ---------- */
function babiHutan(r) {
  const m = bahanBulu({ dasar: '#4A3E34', punggung: '#2E2620', perut: '#5E5044', serat: 1.4, tonjol: 2, lukis: (x, w, h) => { const rnd = acak('celeng'); x.strokeStyle = 'rgba(190,170,140,0.18)'; for (let i = 0; i < 400; i++) { const px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 7, py + 2); x.stroke() } } })
  const mKaki = bahanBulu({ dasar: '#2E2620', serat: 0.8 })
  const mGading = bahan('#EFE6D2', { kasar: 0.35 })
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.72, 0.62, 0.03, 0.03], [-0.7, 0.64, 0.14, 0.14, 0.16], [-0.6, 0.66, 0.2, 0.2, 0.22], [-0.4, 0.66, 0.22, 0.22, 0.25], [-0.15, 0.68, 0.23, 0.25, 0.27], [0.1, 0.72, 0.23, 0.28, 0.27], [0.28, 0.72, 0.21, 0.27, 0.26], [0.42, 0.66, 0.17, 0.22, 0.22], [0.52, 0.6, 0.14, 0.17, 0.17], [0.58, 0.56, 0.08, 0.08]],
    kepala: {
      pivot: [0.5, 0.58, 0],
      // kepala baji ~30% panjang tubuh: garis dahi ke moncong lurus menurun, moncong tebal berujung cakram hidung
      potongan: [[-0.05, 0.04, 0.12, 0.17, 0.16], [0.07, 0.02, 0.115, 0.155, 0.14], [0.17, -0.03, 0.095, 0.12, 0.115], [0.27, -0.08, 0.08, 0.095, 0.09], [0.35, -0.115, 0.068, 0.075, 0.072], [0.4, -0.13, 0.062, 0.065, 0.064], [0.42, -0.135, 0.06, 0.062, 0.06]],
      tambah: (kg) => {
        // cakram moncong dengan dua lubang hidung
        kg.add(tabung(0.064, 0.066, 0.026, kulit('#5A4A44', 0.5), [0.428, -0.135, 0], [0, 0, -PI / 2], 20))
        kg.add(...lubangHidung(0.014, 0.443, -0.135, 0.024))
        for (const s of [1, -1]) kg.add(tanduk([[0.29, -0.17, s * 0.06], [0.33, -0.14, s * 0.085], [0.35, -0.09, s * 0.09], [0.33, -0.05, s * 0.08]], 0.016, mGading))
        kg.add(...duaMata(0.015, 0.15, 0.04, 0.095, { serong: 0.8 }))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.11, lebar: 0.05, tebal: 0.012, m, mDalam: kulit('#3A2E28'), runcing: 1.4 }); t.position.set(0.0, 0.14, s * 0.08); t.rotation.set(s * 0.45, 0, -0.5); kg.add(t) }
        kg.add(rumbai(Array.from({ length: 24 }, (_, i) => ({ p: [-0.05 + i * 0.008, 0.18 - i * 0.003, ((i % 3) - 1) * 0.02], d: [-0.5, 1, 0], c: '#221C18' })), { r: 0.015, panjang: 0.07 }))
      },
    },
    ekor: { pivot: [-0.71, 0.7, 0], ayun: 0.7, buat: () => grup(tanduk([[0, 0, 0], [-0.03, -0.12, 0], [-0.03, -0.22, 0]], 0.014, m), rumbai(Array.from({ length: 8 }, (_, i) => ({ p: [-0.03, -0.2, 0], d: [(i % 3 - 1) * 0.3, -1, (i % 2 - 0.5) * 0.4], c: '#1E1814' })), { r: 0.01, panjang: 0.08 })) },
    kaki: {
      depan: { hip: [0.28, 0.56, 0.12], a: 0.24, b: 0.2, c: 0.1, ra: 0.09, rb: 0.045, rc: 0.032, rk: 0.03, kaki: () => kuku(0.032, '#1E1A16', true) },
      belakang: { hip: [-0.5, 0.58, 0.12], a: 0.26, b: 0.2, c: 0.12, ra: 0.12, rb: 0.045, rc: 0.032, rk: 0.03, kaki: () => kuku(0.032, '#1E1A16', true) },
    },
    gaya: { tapak: true, pola: 'trot', duty: 0.5, langkah: 0.3, angkat: 0.07, bob: 0.015, angguk: 0.03, oleng: 0.02, lipat: [1.1, 0.6] },
    kecepatan: selang(r.laju, 4, 2.6),
    tambah: ({ tubuh, badan }) => tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 110, u: [0.3, 0.95], v: [-0.05, 0.05], condong: [-0.5, 0.6, 0], warna: ['#1E1814', '#3A2E26'], seed: 'surai', s: [0.8, 1.4] }), { r: 0.018, panjang: 0.09 })),
    gerak: (t, dt, { kepala, gerakan }) => { const d = 1 - gerakan; kepala.rotation.z += -0.45 * d + sin(t * 10) * 0.05 * d; kepala.rotation.y = sin(t * 3) * 0.12 * d }, // mendengus menggali tanah
  })
}

/* ---------- 7. KELINCI (telinga panjang tegak, mata besar di samping, ekor kapas putih, kaki belakang panjang: melompat dengan dua kaki belakang bersamaan) ---------- */
function kelinci(r) {
  const m = bahanBulu({ dasar: '#9C7E62', punggung: '#7E624A', perut: '#F2EBE0', lebarPerut: 0.25, serat: 1 })
  const mPink = kulit('#E9A8A0', 0.6)
  const kuping = []
  return berkaki4(r, {
    m,
    badan: geser([[-0.42, 0.3, 0.03, 0.03], [-0.4, 0.32, 0.14, 0.14, 0.13], [-0.32, 0.35, 0.19, 0.2, 0.18], [-0.18, 0.36, 0.19, 0.2, 0.18], [-0.02, 0.36, 0.16, 0.17, 0.15], [0.12, 0.37, 0.13, 0.14, 0.12], [0.2, 0.39, 0.1, 0.11, 0.1], [0.25, 0.41, 0.07, 0.07]], 0, -0.08),
    kepala: {
      pivot: [0.22, 0.37, 0],
      potongan: [[-0.07, 0, 0.08, 0.09, 0.08], [0.02, 0.0, 0.095, 0.095, 0.085], [0.1, -0.02, 0.08, 0.075, 0.07], [0.16, -0.045, 0.055, 0.05, 0.05], [0.2, -0.055, 0.03, 0.03, 0.03], [0.215, -0.055, 0.01, 0.01]],
      tambah: (kg) => {
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.28, lebar: 0.065, tebal: 0.012, m, mDalam: mPink, bulat: true }); t.position.set(-0.03, 0.07, s * 0.035); t.rotation.set(s * 0.18, 0, -0.28); kuping.push(t); kg.add(t) }
        kg.add(...duaMata(0.03, 0.06, 0.03, 0.075, { iris: '#2A1608', serong: 1.05, kelopak: '#6E5440' }))
        kg.add(bola(0.014, kulit('#C98078', 0.5), [0.21, -0.045, 0], [0.7, 0.8, 1.2]))
        kg.add(kumis([0.19, -0.055, 0.03], 0.11))
      },
    },
    ekor: { pivot: [-0.41, 0.3, 0], ayun: 0.15, buat: () => bola(0.06, bahanBulu({ dasar: '#FBF8F2', serat: 0.6 }), [-0.02, 0.01, 0]) },
    kaki: {
      depan: { hip: [0.14, 0.22, 0.07], a: 0.1, b: 0.09, ra: 0.045, rb: 0.028, rk: 0.022, kaki: () => telapak({ panjang: 0.06, lebar: 0.03, tebal: 0.018, m, cakar: '#D8CCBE', nCakar: 4, pCakar: 0.008 }) },
      belakang: { hip: [-0.26, 0.24, 0.12], dx: 0.1, a: 0.12, b: 0.12, c: 0.15, psi0: 1.35, ra: 0.11, rb: 0.04, rc: 0.032, rk: 0.026, kaki: () => ({ g: grup(bola(0.035, m, [0.01, -0.01, 0], [1.3, 0.6, 1])), tinggi: 0.02 }) },
    },
    // lompatan: kaki belakang menolak bersamaan, tubuh melambung, kaki depan mendarat bergantian
    gaya: { tapak: true, pola: [0.5, 0.56, 0, 0.02], duty: 0.3, langkah: 0.176, angkat: 0.07, bob: 0, angguk: 0.04, oleng: 0, lipat: [0.6, 0.5], lambung: (f) => { const s = (f - 0.26) / 0.32; return s > 0 && s < 1 ? [0.08 * sin(PI * s), 0.18 * sin(TAU * s) * 0.6] : [0, 0] } },
    kecepatan: selang(r.laju, 3, 2),
    gerak: (t, dt, { kepala, gerakan }) => {
      const d = 1 - gerakan
      kuping.forEach((k, i) => { k.rotation.z = -0.28 - 0.2 * gerakan + (sin(t * 5 + i * 2) > 0.92 ? 0.25 : 0) * d })
      kepala.rotation.z += sin(t * 20) * 0.015 * d - 0.15 * d // hidung kembang-kempis, menunduk mengendus rumput
    },
  })
}

/* ---------- 8. KERBAU (kerbau air: abu-abu kehitaman, tanduk sabit besar ke belakang beruas, kepala rendah, telinga mendatar, berjalan di sawah) ---------- */
function kerbau(r) {
  const m = bahanBulu({ dasar: '#3E3C3E', punggung: '#2E2C2E', perut: '#4E4A4A', serat: 0.4, kasar: 0.7 })
  const mKaki = bahanBulu({ dasar: '#4A4644', serat: 0.3, lukis: (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(0.85, 'rgba(170,160,150,0.6)'); g.addColorStop(1, 'rgba(170,160,150,0.6)'); x.fillStyle = g; x.fillRect(0, 0, w, h) } })
  const mTanduk = bahanBulu({ dasar: '#5A544C', serat: 0.2, tonjol: 3, lukis: cincin('rgba(30,26,22,0.55)', 22, 0.35) })
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.95, 0.86, 0.03, 0.03], [-0.92, 0.88, 0.2, 0.2, 0.22], [-0.8, 0.88, 0.3, 0.25, 0.3], [-0.55, 0.86, 0.36, 0.27, 0.36], [-0.25, 0.85, 0.38, 0.27, 0.38], [0.05, 0.88, 0.37, 0.29, 0.36], [0.28, 0.9, 0.32, 0.3, 0.32], [0.45, 0.84, 0.24, 0.24, 0.25], [0.56, 0.76, 0.17, 0.18, 0.19], [0.64, 0.7, 0.12, 0.12, 0.12], [0.68, 0.69, 0.05, 0.05]],
    kepala: {
      pivot: [0.6, 0.7, 0],
      // kepala kerbau: dahi lebar, moncong pendek dan lebar (tidak meruncing), cingur persegi besar di ujung
      potongan: [[-0.05, 0.03, 0.14, 0.15, 0.14], [0.07, 0.01, 0.15, 0.15, 0.14], [0.16, -0.05, 0.13, 0.13, 0.12], [0.25, -0.115, 0.118, 0.11, 0.105, 2.4], [0.32, -0.16, 0.118, 0.1, 0.092, 2.8], [0.365, -0.19, 0.112, 0.088, 0.078, 3], [0.39, -0.205, 0.07, 0.05, 0.045]],
      tambah: (kg) => {
        kg.add(bola(0.09, kulit('#4A4644', 0.4), [0.37, -0.195, 0], [0.55, 0.8, 1.25])) // cingur basah, lebar
        kg.add(...lubangHidung(0.018, 0.413, -0.185, 0.048))
        kg.add(kotak(0.06, 0.008, 0.25, kulit('#2A2828'), [0.33, -0.24, 0], [0, 0, -0.5], 0.004)) // garis mulut (ujungnya tampak di kedua sisi)
        for (const s of [1, -1]) kg.add(tanduk([[0.03, 0.12, s * 0.08], [0.0, 0.16, s * 0.27], [-0.12, 0.2, s * 0.44], [-0.3, 0.26, s * 0.5], [-0.46, 0.35, s * 0.42], [-0.52, 0.43, s * 0.3]], 0.07, mTanduk, { sisi: [1, 0, 0], pipih: 0.75, pangkat: 0.7 }))
        kg.add(...duaMata(0.022, 0.1, 0.05, 0.122, { kelopak: '#2A2828', serong: 0.9 }))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.15, lebar: 0.06, tebal: 0.014, m, mDalam: kulit('#6A5A56'), runcing: 1.2 }); t.position.set(-0.02, 0.02, s * 0.13); t.rotation.set(s * 1.45, 0, -0.25); kg.add(t) }
      },
    },
    ekor: { pivot: [-0.94, 0.94, 0], ayun: 0.4, buat: () => grup(tanduk([[0, 0, 0], [-0.03, -0.2, 0], [-0.03, -0.48, 0]], 0.022, m), rumbai(Array.from({ length: 10 }, (_, i) => ({ p: [-0.03, -0.46, 0], d: [(i % 3 - 1) * 0.3, -1, (i % 2 - 0.5) * 0.4], c: '#1E1C1C' })), { r: 0.014, panjang: 0.12 })) },
    kaki: {
      depan: { hip: [0.3, 0.78, 0.22], a: 0.34, b: 0.24, c: 0.12, ra: 0.16, rb: 0.07, rc: 0.05, rk: 0.045, kaki: () => kuku(0.05, '#2A2622', true) },
      belakang: { hip: [-0.62, 0.8, 0.23], a: 0.35, b: 0.26, c: 0.12, ra: 0.19, rb: 0.07, rc: 0.05, rk: 0.045, kaki: () => kuku(0.05, '#2A2622', true) },
    },
    gaya: { tapak: true, pola: 'jalan', duty: 0.66, langkah: 0.374, angkat: 0.08, bob: 0.014, angguk: 0.04, oleng: 0.025, angguk0: -0.08 },
    tambah: ({ tubuh }) => tubuh.add(bola(0.1, kulit('#9A948A'), [0.66, 0.6, 0], [0.5, 0.25, 1.1])), // garis pucat di leher bawah
  })
}

/* ---------- dunia tambahan ---------- */
// kebun berbunga dan berjamur (landak, kelinci); k = skala benda dekat
const kebun = (k) => dunia({
  langit: ['#5FA8E8', '#CFEAFB', '#DDEBC8'],
  tanah: ['#6FA04A', bintik(['#5C8C3C', '#86B85A', '#C9A040', '#A86A30', '#7E9A3A'], 220, 4, 12, 'kebun'), 2.5],
  dekat: () => [...sebar(16, (rnd, i) => (i % 4 === 0 ? jamur(rnd, k) : i % 4 === 3 ? rumpun(rnd, '#4E8A3A', 0.5 * k, 9) : bunga(rnd, k)), { zMin: -6, zMax: -1.4, depan: 4 }), hamparanRumput(['#7DB34E', '#5E9A3E'], 600, 0.16 * k)],
  jauh: () => grup(...lingkar(9, (rnd) => pohonDaun(rnd, '#4F8F3F'), 13, 20), ...lingkar(6, (rnd) => { const s = bola(1, mDaun('#5E9A45'), [0, 0.2, 0], [2.2, 1.1, 1.6]); s.castShadow = false; return s }, 9, 12, -PI * 0.2, -PI * 1.1, 'semak')),
})
// kandang hamster: alas serutan kayu, biji bunga matahari, rumah kayu, roda putar
const kandang = dunia({
  langit: ['#F4E2C4', '#FBF0DC', '#F6E6C8'],
  tanah: ['#EAD6A8', (x, w, h) => { const rnd = acak('serut'); for (let i = 0; i < 320; i++) { x.strokeStyle = ['#D8BE88', '#F6E8C4', '#C9A870'][i % 3]; x.lineWidth = 3 + rnd() * 3; x.beginPath(); const px = rnd() * w, py = rnd() * h; x.arc(px, py, 6 + rnd() * 10, rnd() * PI, rnd() * PI + 2.5); x.stroke() } }, 2],
  dekat: () => sebar(18, (rnd, i) => {
    if (i % 6 === 2) { const kayu = kulit('#C89A62', 0.8); const g = grup(kotak(1.4, 0.9, 1.1, kayu, [0, 0.45, 0], null, 0.05), kotak(1.6, 0.08, 1.3, kulit('#A87A48'), [0, 1.0, 0], [0, 0, 0.18], 0.03), tabung(0.3, 0.3, 0.05, kulit('#3A2A1A'), [0.71, 0.38, 0], [0, 0, PI / 2], 20)); return g }
    if (i % 6 === 5) return grup(tabung(0.45, 0.35, 0.25, kulit('#E07A5F', 0.5), [0, 0.12, 0], null, 24), bola(0.3, kulit('#B88A3A'), [0, 0.2, 0], [1, 0.3, 1]))
    const g = grup(); for (let j = 0; j < 5; j++) g.add(bola(0.06, kulit(j % 2 ? '#2A2622' : '#E8E0D0', 0.6), [(rnd() - 0.5) * 0.6, 0.03, (rnd() - 0.5) * 0.6], [1.8, 0.5, 0.9])); return g
  }, { zMin: -5, zMax: -1.3, depan: 5 }),
  jauh: () => {
    const kawat = kulit('#C8CCD0', 0.4)
    const roda = grup(new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.08, 8, 40), kawat), ...Array.from({ length: 8 }, (_, i) => tabung(0.03, 0.03, 4.4, kawat, [0, 0, 0], [0, 0, (i / 8) * PI], 6)))
    roda.position.set(-3, 2.6, -7); roda.name = 'roda'
    const g = grup(roda, tabung(0.1, 0.1, 2.6, kawat, [-3, 1.3, -7.3], null, 8))
    for (let i = 0; i < 30; i++) g.add(tabung(0.025, 0.025, 12, kawat, [-15 + i, 6, -12], null, 4)) // jeruji kandang
    g.traverse((c) => { c.castShadow = false })
    return g
  },
  tambah: (g) => { let roda = null; g.traverse((c) => { if (c.name === 'roda') roda = c }); return { tick: (t) => { if (roda) roda.rotation.z = -t * 0.8 } } },
})
// hutan pinus pegunungan (beruang)
const hutanCemara = dunia({
  langit: ['#4E92D6', '#CBE4F4', '#C8D8C0'],
  tanah: ['#6E7A48', bintik(['#5A6638', '#8A8A54', '#7A5E3A'], 200, 4, 14, 'pinus'), 3],
  dekat: () => [...sebar(10, (rnd, i) => (i % 3 === 0 ? cemara(rnd) : i % 3 === 1 ? batu(rnd, '#8A8478') : rumpun(rnd, '#4E7A3A', 0.35, 8)), { zMin: -9, zMax: -2 }), hamparanRumput(['#7A8A4A', '#5E7040'], 400, 0.12)],
  jauh: () => grup(...lingkar(12, (rnd) => cemara(rnd), 11, 18, -PI * 0.1, -PI * 1.2, 'cemarajauh'), gunung('#7A8A9A', -6, -30, 14, 9, true), gunung('#8A98A8', 8, -28, 11, 8, true), gunung('#6E8090', -18, -24, 10, 7, true)),
})
// hutan tropis lembap (babi hutan)
const hutanTropis = dunia({
  langit: ['#5C9AD0', '#C8E4E8', '#A8C898'],
  tanah: ['#5E6A38', bintik(['#7A5A34', '#4A5A2A', '#8A7040', '#6A4A2A'], 260, 5, 14, 'tropis'), 3],
  dekat: () => [...sebar(12, (rnd, i) => (i % 3 === 0 ? pohonDaun(rnd, '#2F6B32') : i % 3 === 1 ? kayuRebah(rnd) : rumpun(rnd, '#3E7A34', 0.6, 10)), { zMin: -9, zMax: -1.8 }), hamparanRumput(['#5A7A34', '#4A6A2A'], 350, 0.14)],
  jauh: () => grup(...lingkar(14, (rnd) => pohonDaun(rnd, rnd() > 0.5 ? '#2E5E2E' : '#3E7A3A'), 10, 17, -PI * 0.05, -PI * 1.25, 'tropisjauh')),
})
// sawah: petak air berkilau, padi hijau, pohon kelapa, gunung (kerbau)
function kelapa(rnd) {
  const g = grup()
  const batang = grup(); for (let i = 0; i < 6; i++) batang.add(tabung(0.08, 0.09, 0.55, kulit('#8A7058', 0.9), [i * 0.06, 0.27 + i * 0.52, 0], [0, 0, -0.1], 8))
  g.add(batang)
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, d = kotak(1.4, 0.03, 0.3, mDaun('#3E8A3A'), [0.35 + cos(a) * 0.6, 3.1, sin(a) * 0.6], [0, -a, -0.45], 0.01); g.add(d) }
  g.add(bola(0.12, kulit('#6A5A2A'), [0.35, 3.05, 0.1]), bola(0.12, kulit('#6A5A2A'), [0.3, 3.0, -0.1]))
  g.scale.setScalar(1.1 + rnd() * 0.5)
  return g
}
const sawah = dunia({
  langit: ['#3F92E0', '#CDE8FA', '#D8E8C8'],
  tanah: ['#7E8A4E', (x, w, h) => {
    x.fillStyle = 'rgba(96,150,140,0.85)'; for (const [px, py] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]]) x.fillRect(px * w + 10, py * h + 10, w / 2 - 20, h / 2 - 20)
    x.fillStyle = '#4E9A32'; const rnd = acak('padi'); for (let i = 0; i < 1400; i++) { const px = rnd() * w, py = rnd() * h; x.fillRect(px, py, 3, 8) }
  }, 4],
  dekat: () => [...sebar(8, (rnd, i) => (i % 4 === 0 ? kelapa(rnd) : rumpun(rnd, '#6DBE3E', 0.55, 12)), { zMin: -9, zMax: -1.6, depan: 2 }), hamparanRumput(['#7CC84A', '#5FAE3A'], 500, 0.3)],
  jauh: () => grup(...lingkar(8, (rnd) => kelapa(rnd), 12, 18, -PI * 0.1, -PI * 1.2, 'kelapajauh'), gunung('#5E8A6E', -4, -30, 13, 12), gunung('#6E9A80', 10, -27, 9, 9), gunung('#7AA48A', -16, -25, 8, 8)),
})

// ekor lebat: inti loft sepanjang lengkung + ratusan helai mencuat (tupai, sigung)
function ekorLebat(titik, tebal, m, o = {}) {
  const { n = 220, panjang = 0.1, warna = ['#8A4A22'], r = 0.03, seed = 'ekor', ujung = null } = o
  const k = titik.length
  const g = grup(jaring(loft(titik.map((p, i) => { const u = i / (k - 1), w = tebal[i] ?? tebal[tebal.length - 1]; return { p: [p[0], p[1], 0], w, h: w } }), { segU: 30, segV: 14 }), m))
  const rnd = acak(seed), t = []
  for (let i = 0; i < n; i++) {
    const f = rnd() * (k - 1), j = Math.min(k - 2, Math.floor(f)), s = f - j
    const a = titik[j], b = titik[j + 1], w = (tebal[j] ?? tebal[tebal.length - 1])
    const tg = new THREE.Vector3(b[0] - a[0], b[1] - a[1], 0).normalize()
    const d = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5); d.addScaledVector(tg, -d.dot(tg)).normalize().addScaledVector(tg, 0.6).normalize()
    const p = new THREE.Vector3(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, 0).addScaledVector(d, w * 0.5)
    t.push({ p: p.toArray(), d: d.toArray(), s: 0.6 + rnd() * 0.7, c: ujung && f > (k - 1) * 0.8 ? ujung : warna[i % warna.length] })
  }
  g.add(rumbai(t, { r, panjang }))
  return g
}

/* ---------- 9. RAKUN (abu-abu berbintik, topeng hitam bertepi putih, ekor lebat bercincin, punggung melengkung, tangan seperti jari) ---------- */
function rakun(r) {
  const m = bahanBulu({ dasar: '#8A8580', punggung: '#5E5A56', perut: '#B0AAA2', serat: 1.3, tonjol: 1.6 })
  const mWajah = bahanBulu({ dasar: '#9A948E', serat: 0.8, lukis: (x, w, h) => {
    for (const v of [0.25, 0.75]) {
      x.fillStyle = '#F4F0EA'; x.beginPath(); x.ellipse(0.48 * w, (v < 0.5 ? 0.13 : 0.87) * h, 0.16 * w, 0.06 * h, 0, 0, TAU); x.fill() // alis putih
      x.fillStyle = '#F4F0EA'; x.beginPath(); x.ellipse(0.82 * w, v * h, 0.12 * w, 0.14 * h, 0, 0, TAU); x.fill() // moncong putih
      x.fillStyle = '#16120F'; x.beginPath(); x.ellipse(0.56 * w, v * h, 0.16 * w, 0.09 * h, 0, 0, TAU); x.fill() // topeng
    }
    x.fillStyle = '#2A2420'; x.fillRect(0.5 * w, 0, 0.45 * w, 0.035 * h); x.fillRect(0.5 * w, h - 0.035 * h, 0.45 * w, 0.035 * h) // garis gelap di batang hidung
  } })
  const mKaki = bahanBulu({ dasar: '#3A3430', serat: 0.6 })
  const mEkor = bahanBulu({ dasar: '#A49E96', serat: 1.4, tonjol: 1.6, lukis: cincin('#24201C', 6, 0.45) })
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.42, 0.36, 0.03, 0.03], [-0.4, 0.38, 0.13, 0.13, 0.13], [-0.3, 0.42, 0.19, 0.18, 0.18], [-0.15, 0.42, 0.21, 0.19, 0.19], [0.02, 0.38, 0.2, 0.18, 0.18], [0.15, 0.34, 0.17, 0.16, 0.15], [0.24, 0.31, 0.12, 0.12, 0.11], [0.3, 0.3, 0.06, 0.06]],
    kepala: {
      pivot: [0.27, 0.31, 0], m: mWajah,
      // pipi lebar berbulu, moncong runcing tapi pendek (~30% panjang kepala)
      potongan: [[-0.06, 0.01, 0.1, 0.1, 0.09], [0.02, 0.01, 0.12, 0.105, 0.095], [0.08, 0.0, 0.105, 0.085, 0.08], [0.13, -0.02, 0.065, 0.055, 0.05], [0.17, -0.035, 0.038, 0.035, 0.032], [0.19, -0.042, 0.018, 0.018, 0.017], [0.198, -0.044, 0.006, 0.006]],
      tambah: (kg) => {
        kg.add(bola(0.018, bahan('#121010', { kasar: 0.2 }), [0.192, -0.042, 0]))
        kg.add(...duaMata(0.019, 0.085, 0.03, 0.082, { iris: '#0A0808', serong: 0.65 }))
        kg.add(kumis([0.165, -0.045, 0.026], 0.08, '#E8E4DE', 3))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.075, lebar: 0.045, tebal: 0.01, m: kulit('#F0ECE6'), mDalam: kulit('#4A4440'), runcing: 1.1 }); t.position.set(-0.02, 0.085, s * 0.065); t.rotation.set(s * 0.45, 0, -0.25); kg.add(t) }
      },
    },
    ekor: { pivot: [-0.4, 0.42, 0], ayun: 0.35, buat: () => jaring(loft([[0, 0, 0.04, 0.04], [-0.08, -0.02, 0.065, 0.065], [-0.2, -0.06, 0.075, 0.075], [-0.32, -0.1, 0.07, 0.07], [-0.42, -0.12, 0.055, 0.055], [-0.47, -0.12, 0.02, 0.02]], { segU: 30, segV: 16 }), mEkor) },
    kaki: {
      depan: { hip: [0.14, 0.28, 0.1], a: 0.13, b: 0.12, ra: 0.06, rb: 0.04, rk: 0.035, kaki: () => telapak({ panjang: 0.07, lebar: 0.04, tebal: 0.02, m: mKaki, cakar: '#1A1614', pCakar: 0.015 }) },
      belakang: { hip: [-0.3, 0.36, 0.11], a: 0.18, b: 0.16, ra: 0.08, rb: 0.045, rk: 0.035, kaki: () => telapak({ panjang: 0.1, lebar: 0.04, tebal: 0.02, m: mKaki, cakar: '#1A1614', pCakar: 0.015, mundur: 0.45 }) },
    },
    gaya: { tapak: true, pola: 'jalan', duty: 0.62, langkah: 0.162, angkat: 0.04, bob: 0.01, angguk: 0.05, oleng: 0.045 },
    gerak: (t, dt, { kepala }) => { kepala.rotation.y = sin(t * 1.3) * 0.15 },
  })
}

/* ---------- 10. SIGUNG (hitam dengan dua garis putih membentuk huruf V di punggung, ekor lebat besar diangkat tegak, berjalan lenggak-lenggok) ---------- */
function sigung(r) {
  const putihPunggung = (x, w, h) => {
    x.strokeStyle = '#F2EEE8'; x.lineCap = 'round'
    for (const [y0, y1] of [[0.02, 0.15], [0.98, 0.85]]) { x.lineWidth = 0.07 * h; x.beginPath(); x.moveTo(w * 1.02, y0 * h); x.bezierCurveTo(0.7 * w, y0 * h, 0.4 * w, y1 * h, 0.02 * w, y1 * h); x.stroke() }
  }
  const m = bahanBulu({ dasar: '#141212', perut: '#1E1C1A', serat: 1.2, tonjol: 1.6, lukis: putihPunggung })
  const mKepala = bahanBulu({ dasar: '#141212', serat: 0.8, lukis: (x, w, h) => { x.fillStyle = '#F2EEE8'; x.fillRect(0.0, 0, 0.75 * w, 0.025 * h); x.fillRect(0, h - 0.025 * h, 0.75 * w, 0.025 * h) } })
  const mEkor = bahanBulu({ dasar: '#141212', serat: 1.4 })
  return berkaki4(r, {
    m, mKaki: mEkor,
    badan: [[-0.38, 0.3, 0.03, 0.03], [-0.36, 0.32, 0.13, 0.13, 0.12], [-0.26, 0.34, 0.18, 0.17, 0.16], [-0.1, 0.34, 0.19, 0.17, 0.16], [0.04, 0.32, 0.17, 0.15, 0.14], [0.15, 0.28, 0.13, 0.12, 0.11], [0.22, 0.26, 0.09, 0.09, 0.08], [0.26, 0.25, 0.04, 0.04]],
    kepala: {
      pivot: [0.23, 0.26, 0], m: mKepala,
      potongan: [[-0.05, 0, 0.08, 0.08, 0.07], [0.02, 0.0, 0.085, 0.08, 0.07], [0.09, -0.02, 0.065, 0.055, 0.05], [0.15, -0.04, 0.035, 0.03, 0.03], [0.19, -0.05, 0.016, 0.015, 0.015], [0.2, -0.05, 0.006, 0.006]],
      tambah: (kg) => {
        kg.add(bola(0.014, bahan('#0A0808', { kasar: 0.2 }), [0.197, -0.05, 0]))
        kg.add(...duaMata(0.014, 0.075, 0.025, 0.055, { iris: '#0A0808', serong: 0.7 }))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.035, lebar: 0.03, tebal: 0.006, m: mEkor, bulat: true }); t.position.set(-0.02, 0.07, s * 0.055); t.rotation.set(s * 0.5, 0, -0.3); kg.add(t) }
      },
    },
    // ekor besar diangkat tegak, ujungnya melengkung ke depan; helai hitam bercampur putih
    ekor: { pivot: [-0.36, 0.36, 0], ayun: 0.12, buat: () => ekorLebat([[0, 0], [-0.06, 0.13], [-0.06, 0.3], [0.0, 0.45], [0.1, 0.52], [0.18, 0.5]], [0.05, 0.09, 0.1, 0.09, 0.06, 0.03], mEkor, { n: 320, panjang: 0.1, r: 0.03, warna: ['#141212', '#1E1C1A', '#F2EEE8', '#141212'], seed: 'sigung' }) },
    kaki: {
      depan: { hip: [0.12, 0.23, 0.1], a: 0.1, b: 0.1, ra: 0.05, rb: 0.035, rk: 0.03, kaki: () => telapak({ panjang: 0.06, lebar: 0.035, tebal: 0.018, m: mEkor, cakar: '#D8D0C4', pCakar: 0.025 }) },
      belakang: { hip: [-0.26, 0.27, 0.1], a: 0.12, b: 0.11, ra: 0.07, rb: 0.035, rk: 0.03, kaki: () => telapak({ panjang: 0.08, lebar: 0.035, tebal: 0.018, m: mEkor, cakar: '#B8B0A4', pCakar: 0.015, mundur: 0.45 }) },
    },
    gaya: { tapak: true, pola: 'jalan', duty: 0.62, langkah: 0.115, angkat: 0.035, bob: 0.008, angguk: 0.05, oleng: 0.06 },
  })
}

/* ---------- 11. ANJING PUDEL (pudel standar putih potongan kontinental: jambul, telinga berbulu, surai dada, pom-pom di pergelangan, pinggul dan ujung ekor; trot berjingkat) ---------- */
function pudel(r) {
  const mPom = bahanBulu({ dasar: '#F4F0EA', serat: 0.5, tonjol: 4, kasar: 1, lukis: keriting })
  const mKulit = bahanBulu({ dasar: '#EFE6DE', perut: '#F4E8E2', serat: 0.3 })
  const telingaG = []
  return berkaki4(r, {
    m: mKulit, mKaki: mKulit,
    badan: [[-0.4, 0.62, 0.03, 0.03], [-0.38, 0.63, 0.1, 0.1, 0.1], [-0.28, 0.63, 0.12, 0.11, 0.11], [-0.1, 0.62, 0.13, 0.12, 0.13], [0.08, 0.64, 0.14, 0.14, 0.15], [0.2, 0.68, 0.12, 0.13, 0.13], [0.28, 0.76, 0.085, 0.085, 0.085], [0.33, 0.86, 0.07, 0.065, 0.065], [0.36, 0.92, 0.05, 0.05]],
    kepala: {
      pivot: [0.36, 0.94, 0],
      potongan: [[-0.06, 0.02, 0.07, 0.07, 0.06], [0.02, 0.02, 0.075, 0.075, 0.065], [0.08, 0.0, 0.06, 0.055, 0.05], [0.16, -0.03, 0.035, 0.035, 0.035], [0.23, -0.045, 0.028, 0.026, 0.026], [0.26, -0.05, 0.02, 0.018, 0.018], [0.27, -0.05, 0.008, 0.008]],
      tambah: (kg) => {
        kg.add(bola(0.12, mPom, [-0.03, 0.1, 0], [1.05, 0.85, 0.95])) // jambul
        kg.add(bola(0.018, bahan('#141010', { kasar: 0.2 }), [0.268, -0.045, 0], [0.8, 0.8, 1.1]))
        kg.add(...duaMata(0.016, 0.075, 0.03, 0.052, { iris: '#1A100A', serong: 0.7 }))
        for (const s of [1, -1]) { const t = poros([-0.01, 0.0, s * 0.075], bola(0.065, mPom, [0, -0.09, 0], [0.75, 1.7, 0.6])); t.rotation.x = s * 0.15; telingaG.push(t); kg.add(t) }
      },
    },
    ekor: { pivot: [-0.39, 0.66, 0], ayun: 0.25, buat: () => grup(tanduk([[0, 0, 0], [-0.05, 0.1, 0], [-0.06, 0.2, 0]], 0.022, mKulit), bola(0.07, mPom, [-0.06, 0.25, 0])) },
    kaki: {
      depan: { hip: [0.18, 0.56, 0.09], a: 0.25, b: 0.21, c: 0.08, ra: 0.06, rb: 0.036, rc: 0.022, rk: 0.022, kaki: () => ({ g: grup(bola(0.032, mKulit, [0.02, -0.012, 0], [1.4, 0.6, 1])), tinggi: 0.02 }) },
      belakang: { hip: [-0.3, 0.6, 0.09], a: 0.26, b: 0.23, c: 0.1, ra: 0.08, rb: 0.036, rc: 0.022, rk: 0.022, kaki: () => ({ g: grup(bola(0.032, mKulit, [0.02, -0.012, 0], [1.4, 0.6, 1])), tinggi: 0.02 }) },
    },
    gaya: { tapak: true, pola: 'trot', duty: 0.45, langkah: 0.216, angkat: 0.1, bob: 0.02, angguk: 0.03, oleng: 0.01, angguk0: 0.08, lipat: [1.3, 0.8] },
    tambah: ({ tubuh, kaki }) => {
      // surai lebat menutupi dada dan bahu, dua roset di pinggul
      tubuh.add(jaring(loft([[-0.08, 0.66, 0.03, 0.03], [-0.04, 0.67, 0.16, 0.17, 0.18], [0.1, 0.7, 0.2, 0.21, 0.22], [0.24, 0.78, 0.17, 0.2, 0.2], [0.32, 0.88, 0.12, 0.13, 0.13], [0.36, 0.95, 0.04, 0.04]], { segU: 30, segV: 22 }), mPom))
      for (const s of [1, -1]) tubuh.add(bola(0.075, mPom, [-0.3, 0.66, s * 0.09], [1, 1, 0.6]))
      for (const L of kaki) L.s2.add(bola(0.06, mPom, [0, -L.c * 0.4, 0], [1, 1.15, 1])) // pom-pom pergelangan
    },
    gerak: (t, dt, { fase }) => { telingaG.forEach((e, i) => { e.rotation.z = sin(fase * TAU * 2 + i) * 0.12 }) },
  })
}

/* ---------- 12. TUPAI (bajing merah: ekor lebat melengkung S, mata besar berlingkar putih, telinga berjumbai; melompat-lompat lalu diam mengibaskan ekor) ---------- */
function tupai(r) {
  const m = bahanBulu({ dasar: '#A8582A', punggung: '#8A4420', perut: '#F2E6D4', lebarPerut: 0.22, serat: 1 })
  const mEkor = bahanBulu({ dasar: '#9A4E24', serat: 1.4 })
  return berkaki4(r, {
    m,
    badan: [[-0.25, 0.2, 0.03, 0.03], [-0.23, 0.21, 0.09, 0.1, 0.09], [-0.15, 0.22, 0.11, 0.12, 0.11], [-0.03, 0.22, 0.1, 0.11, 0.1], [0.08, 0.22, 0.085, 0.095, 0.085], [0.16, 0.24, 0.065, 0.07, 0.065], [0.2, 0.26, 0.03, 0.03]],
    kepala: {
      pivot: [0.18, 0.27, 0],
      potongan: [[-0.05, 0, 0.065, 0.065, 0.06], [0.02, 0.005, 0.07, 0.065, 0.06], [0.08, -0.01, 0.055, 0.05, 0.045], [0.13, -0.025, 0.03, 0.028, 0.026], [0.155, -0.03, 0.014, 0.014, 0.012], [0.16, -0.03, 0.005, 0.005]],
      tambah: (kg) => {
        kg.add(bola(0.011, bahan('#2A1A14', { kasar: 0.3 }), [0.158, -0.028, 0]))
        kg.add(...duaMata(0.022, 0.04, 0.025, 0.05, { iris: '#0A0606', serong: 0.9, kelopak: '#F0E6D6' }))
        kg.add(kumis([0.14, -0.03, 0.02], 0.06, '#2A1A14', 3))
        for (const s of [1, -1]) {
          const t = telinga({ panjang: 0.06, lebar: 0.028, tebal: 0.006, m, mDalam: kulit('#C88A68'), runcing: 1.3 }); t.position.set(-0.025, 0.05, s * 0.035); t.rotation.set(s * 0.3, 0, -0.2)
          t.add(rumbai(Array.from({ length: 6 }, (_, i) => ({ p: [0, 0.055, 0], d: [(i % 3 - 1) * 0.3, 1, (i % 2 - 0.5) * 0.4], c: '#7A3A18' })), { r: 0.006, panjang: 0.04 }))
          kg.add(t)
        }
      },
    },
    ekor: { pivot: [-0.24, 0.22, 0], ayun: 0.15, buat: () => ekorLebat([[0, 0], [-0.08, 0.04], [-0.13, 0.14], [-0.1, 0.28], [-0.03, 0.38], [0.04, 0.42], [0.08, 0.4]], [0.05, 0.075, 0.085, 0.085, 0.075, 0.06, 0.025], mEkor, { n: 650, panjang: 0.085, r: 0.011, warna: ['#9A4E24', '#B8642E', '#7A3A18', '#C87A40'], seed: 'tupai' }) },
    kaki: {
      depan: { hip: [0.1, 0.16, 0.055], a: 0.07, b: 0.065, ra: 0.03, rb: 0.02, rk: 0.016, kaki: () => telapak({ panjang: 0.04, lebar: 0.02, tebal: 0.012, m, cakar: '#2A1A14', nCakar: 4, pCakar: 0.01 }) },
      belakang: { hip: [-0.17, 0.17, 0.075], dx: 0.06, a: 0.08, b: 0.075, c: 0.085, psi0: 1.3, ra: 0.065, rb: 0.025, rc: 0.02, rk: 0.016, kaki: () => ({ g: grup(bola(0.022, m, [0.01, -0.008, 0], [1.3, 0.6, 1])), tinggi: 0.014 }) },
    },
    gaya: { tapak: true, pola: [0.5, 0.54, 0, 0.03], duty: 0.3, langkah: 0.115, angkat: 0.05, bob: 0, angguk: 0.04, oleng: 0, lipat: [0.6, 0.5], lambung: (f) => { const s = (f - 0.26) / 0.32; return s > 0 && s < 1 ? [0.05 * sin(PI * s), 0.12 * sin(TAU * s)] : [0, 0] } },
    kecepatan: selang(r.laju, 2.2, 1.8),
    gerak: (t, dt, { ekor, kepala, gerakan }) => {
      const d = 1 - gerakan
      ekor.rotation.z = sin(t * 9) * 0.18 * d // ekor dikibas-kibaskan saat berhenti
      kepala.rotation.y = sin(t * 2.5) * 0.3 * d; kepala.rotation.z += 0.15 * d
    },
  })
}

/* ---------- 13. KAMBING (kambing kacang: putih bercak cokelat, tanduk melengkung ke belakang beruas, janggut, telinga menyamping, pupil mendatar; berjalan lalu merumput) ---------- */
function kambing(r) {
  const m = bahanBulu({ dasar: '#EFE8DC', punggung: '#DCD2C2', perut: '#F4EFE6', serat: 1, lukis: bercak('#7A4E2C', 7, 'kambing') })
  const mKepala = bahanBulu({ dasar: '#7A4E2C', perut: '#8A5E3A', serat: 0.8 })
  const mKaki = bahanBulu({ dasar: '#E8E0D2', serat: 0.6 })
  const mTanduk = bahanBulu({ dasar: '#8A8070', serat: 0.2, tonjol: 3, lukis: cincin('rgba(40,34,28,0.45)', 16, 0.35) })
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.55, 0.7, 0.03, 0.03], [-0.53, 0.72, 0.13, 0.13, 0.14], [-0.44, 0.72, 0.18, 0.17, 0.2], [-0.25, 0.7, 0.2, 0.18, 0.22], [-0.05, 0.7, 0.2, 0.18, 0.22], [0.12, 0.72, 0.18, 0.18, 0.2], [0.24, 0.74, 0.13, 0.15, 0.15], [0.32, 0.8, 0.08, 0.09, 0.09], [0.37, 0.88, 0.065, 0.07, 0.07], [0.39, 0.93, 0.03, 0.03]],
    kepala: {
      pivot: [0.37, 0.92, 0], m: mKepala,
      potongan: [[-0.06, 0.02, 0.07, 0.075, 0.07], [0.02, 0.02, 0.075, 0.075, 0.065], [0.1, -0.03, 0.055, 0.06, 0.055], [0.18, -0.08, 0.045, 0.045, 0.045], [0.23, -0.11, 0.038, 0.035, 0.035], [0.25, -0.12, 0.015, 0.015]],
      tambah: (kg) => {
        for (const s of [1, -1]) kg.add(tanduk([[-0.01, 0.07, s * 0.035], [-0.05, 0.16, s * 0.05], [-0.13, 0.22, s * 0.07], [-0.23, 0.21, s * 0.085], [-0.28, 0.16, s * 0.09]], 0.027, mTanduk))
        kg.add(rumbai(Array.from({ length: 16 }, (_, i) => ({ p: [0.17 + (i % 4) * 0.012, -0.12, ((i % 3) - 1) * 0.015], d: [-0.2, -1, ((i % 3) - 1) * 0.2], s: 0.7 + (i % 5) * 0.1, c: i % 2 ? '#5A3820' : '#3A2414' })), { r: 0.012, panjang: 0.1 }))
        kg.add(...duaMata(0.019, 0.07, 0.035, 0.06, { iris: '#C89A3A', datar: true, kelopak: '#5A3820', serong: 1 }))
        kg.add(...lubangHidung(0.008, 0.25, -0.11, 0.015))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.11, lebar: 0.035, tebal: 0.01, m: mKepala, mDalam: kulit('#D8A890'), runcing: 1.2 }); t.position.set(0.0, 0.03, s * 0.065); t.rotation.set(s * 1.25, 0, -0.3); kg.add(t) }
      },
    },
    ekor: { pivot: [-0.54, 0.8, 0], ayun: 0.6, buat: () => tanduk([[0, 0, 0], [-0.03, 0.05, 0], [-0.03, 0.1, 0]], 0.025, mKepala) },
    kaki: {
      depan: { hip: [0.18, 0.64, 0.1], a: 0.27, b: 0.22, c: 0.12, ra: 0.07, rb: 0.035, rc: 0.025, rk: 0.022, kaki: () => kuku(0.024, '#2A2420', true) },
      belakang: { hip: [-0.4, 0.66, 0.1], a: 0.28, b: 0.22, c: 0.13, ra: 0.1, rb: 0.035, rc: 0.025, rk: 0.022, kaki: () => kuku(0.024, '#2A2420', true) },
    },
    gaya: { tapak: true, pola: 'jalan', duty: 0.62, langkah: 0.3, angkat: 0.07, bob: 0.012, angguk: 0.05, oleng: 0.02, lipat: [1.1, 0.6] },
    kecepatan: selang(r.laju, 4, 2.6),
    gerak: (t, dt, { kepala, ekor, gerakan }) => { const d = 1 - gerakan; kepala.rotation.z += -0.8 * d + sin(t * 12) * 0.04 * d; ekor.rotation.z = 0.3 + sin(t * 8) * 0.25 }, // merumput sambil mengunyah, ekor bergoyang
  })
}

/* ---------- 14. MAMUT (mamut berbulu: kepala berkubah tinggi, punggung menurun ke belakang, gading panjang melengkung, belalai berayun, bulu panjang cokelat kemerahan menjuntai) ---------- */
function mamut(r) {
  const m = bahanBulu({ dasar: '#6A4428', punggung: '#4E301C', perut: '#7A5030', serat: 1.6, tonjol: 2.2, garisSerat: 2 })
  const mGading = bahan('#EDE2CA', { kasar: 0.35 })
  const ruasBelalai = []
  return berkaki4(r, {
    m,
    badan: [[-0.85, 1.0, 0.03, 0.03], [-0.82, 1.02, 0.22, 0.22, 0.25], [-0.7, 1.06, 0.32, 0.3, 0.36], [-0.45, 1.1, 0.38, 0.34, 0.42], [-0.15, 1.16, 0.4, 0.38, 0.44], [0.12, 1.24, 0.4, 0.42, 0.42], [0.32, 1.26, 0.36, 0.4, 0.38], [0.48, 1.2, 0.28, 0.32, 0.3], [0.56, 1.12, 0.2, 0.22, 0.22], [0.6, 1.08, 0.08, 0.08]],
    kepala: {
      pivot: [0.52, 1.18, 0],
      potongan: [[-0.12, 0.02, 0.2, 0.26, 0.2], [0.02, 0.06, 0.22, 0.3, 0.24], [0.14, 0.0, 0.2, 0.24, 0.24], [0.22, -0.12, 0.15, 0.14, 0.18], [0.26, -0.24, 0.11, 0.09, 0.1], [0.27, -0.3, 0.07, 0.06, 0.06]],
      tambah: (kg) => {
        // belalai beruas yang bisa melengkung
        let induk = poros([0.27, -0.28, 0]); kg.add(induk)
        const n = 8
        for (let i = 0; i < n; i++) {
          const L = 0.11, r0 = 0.075 * (1 - i / n) + 0.025, r1 = 0.075 * (1 - (i + 1) / n) + 0.025
          induk.add(jaring(ruas(L, r0, r1), m)); ruasBelalai.push(induk)
          const s = poros([0, -L, 0]); induk.add(s); induk = s
        }
        for (const s of [1, -1]) kg.add(tanduk([[0.22, -0.2, s * 0.12], [0.36, -0.42, s * 0.2], [0.58, -0.54, s * 0.27], [0.82, -0.5, s * 0.29], [1.0, -0.32, s * 0.22], [1.06, -0.12, s * 0.1]], 0.065, mGading, { pangkat: 0.6 }))
        kg.add(...duaMata(0.02, 0.16, 0.02, 0.17, { kelopak: '#3A2414', serong: 0.9 }))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.12, lebar: 0.09, tebal: 0.02, m, bulat: true }); t.position.set(-0.02, 0.05, s * 0.2); t.rotation.set(s * 1.3, 0, -0.4); kg.add(t) }
        kg.add(rumbai(Array.from({ length: 40 }, (_, i) => ({ p: [-0.1 + (i % 8) * 0.03, 0.3 + (i % 3) * 0.02, ((i % 5) - 2) * 0.04], d: [-0.6, 0.6, ((i % 5) - 2) * 0.3], c: i % 2 ? '#4E301C' : '#7A5030' })), { r: 0.035, panjang: 0.12 }))
      },
    },
    ekor: { pivot: [-0.84, 1.06, 0], ayun: 0.3, buat: () => grup(tanduk([[0, 0, 0], [-0.04, -0.1, 0], [-0.05, -0.22, 0]], 0.03, m), rumbai(Array.from({ length: 8 }, (_, i) => ({ p: [-0.05, -0.2, 0], d: [(i % 3 - 1) * 0.3, -1, (i % 2 - 0.5) * 0.4], c: '#2E1C10' })), { r: 0.015, panjang: 0.1 })) },
    kaki: {
      depan: { hip: [0.28, 1.0, 0.25], a: 0.48, b: 0.42, ra: 0.19, rb: 0.15, rk: 0.14, kaki: () => kakiTiang(0.14, m, '#3A3028', 4) },
      belakang: { hip: [-0.55, 0.98, 0.26], a: 0.46, b: 0.42, ra: 0.22, rb: 0.15, rk: 0.14, kaki: () => kakiTiang(0.14, m, '#3A3028', 4) },
    },
    gaya: { tapak: true, pola: 'jalan', duty: 0.68, langkah: 0.425, angkat: 0.1, bob: 0.02, angguk: 0.04, oleng: 0.025 },
    tambah: ({ tubuh, badan }) => {
      // bulu panjang menjuntai seperti rok dari sisi dan perut
      tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 420, u: [0.08, 0.92], v: [0.18, 0.82], condong: [0, -2.2, 0], kuat: 0.5, warna: ['#5A3820', '#7A4E2C', '#4A2E18', '#8A5A34'], seed: 'mamut', s: [0.8, 1.3], tanam: 0.03 }).concat(jumbaiDi(badan.geometry, { n: 400, u: [0.1, 0.9], v: [0.25, 0.75], condong: [0, -2.5, 0], kuat: 0.4, warna: ['#6A4428', '#5A3820', '#7A4E2C'], seed: 'mamut2', s: [0.9, 1.3], tanam: 0.03 })), { r: 0.022, panjang: 0.3 }))
      tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 160, u: [0.4, 0.95], v: [-0.2, 0.2], condong: [-0.7, 0.4, 0], warna: ['#5A3820', '#7A4E2C'], seed: 'punukmamut' }), { r: 0.03, panjang: 0.14 }))
    },
    gerak: (t, dt, { fase }) => { ruasBelalai.forEach((s, i) => { s.rotation.z = (i === 0 ? 0.25 : 0.05) + sin(t * 1.4 - i * 0.45) * 0.07 + (i > 4 ? 0.12 : 0); s.rotation.x = sin(fase * TAU + i * 0.3) * 0.04 }) },
  })
}

/* ---------- dunia tambahan (2) ---------- */
// hutan gugur musim semi-gugur (rakun, sigung, tupai): pohon jingga, kayu rebah, daun berserakan
const hutanGugur = (k) => dunia({
  langit: ['#5A98D8', '#D2E6F2', '#E6D8B8'],
  tanah: ['#7A7A3E', bintik(['#C87A2A', '#A85A22', '#D8A040', '#6A6A34', '#8A4A20'], 320, 4, 12, 'gugur'), 2.5],
  dekat: () => [...sebar(12, (rnd, i) => (i % 3 === 0 ? kayuRebah(rnd, k) : i % 3 === 1 ? jamur(rnd, k * 0.8) : rumpun(rnd, '#6A7A34', 0.45 * k, 9)), { zMin: -7, zMax: -1.5, depan: 2 }), hamparanRumput(['#8A8A44', '#6E7A3A'], 400, 0.12 * k)],
  jauh: () => grup(...lingkar(14, (rnd, i) => pohonDaun(rnd, ['#D2782E', '#C8A03A', '#B8562A', '#6E8A3A'][i % 4]), 10, 17, -PI * 0.05, -PI * 1.25, 'gugurjauh')),
})
// taman kota berumput rapi: pagar tanaman, bunga, pohon, lampu taman (anjing pudel)
const taman = dunia({
  langit: ['#4E9BE6', '#D2ECFA', '#D8ECC8'],
  tanah: ['#7DBE5A', (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)'; x.fillRect((i / 8) * w, 0, w / 8, h) } bintik(['#6AAE4A', '#8ACB66'], 120, 3, 8, 'taman')(x, w, h) }, 4],
  dekat: () => sebar(10, (rnd, i) => {
    if (i % 3 === 0) return kotak(1.8, 0.7, 0.7, mDaun('#3E8A3A'), [0, 0.35, 0], null, 0.25) // pagar tanaman
    if (i % 3 === 1) { const g = grup(tabung(0.04, 0.05, 2.2, kulit('#2A2E34', 0.5), [0, 1.1, 0], null, 8), bola(0.16, bahan('#FFF6D8', { sinar: '#FFE9A8', kuat: 0.5 }), [0, 2.25, 0])); return g } // lampu taman
    return grup(...Array.from({ length: 6 }, (_, j) => { const b = bunga(rnd, 0.5); b.position.set((rnd() - 0.5) * 0.8, 0, (rnd() - 0.5) * 0.5); return b }))
  }, { zMin: -7, zMax: -1.6, depan: 2 }),
  jauh: () => grup(...lingkar(12, (rnd) => pohonDaun(rnd, '#4E9A44'), 10, 17, -PI * 0.1, -PI * 1.2, 'tamanjauh')),
})
// bukit berumput dengan pagar kayu dan batu (kambing)
const bukit = dunia({
  langit: ['#4A96E2', '#D0EAFA', '#D2E6C0'],
  tanah: ['#7AAE4E', bintik(['#68A040', '#8CBE5C', '#A8A060'], 200, 4, 12, 'bukit'), 3],
  dekat: () => [...sebar(10, (rnd, i) => {
    if (i % 3 === 0) { const kayu = kulit('#8A6A48', 0.9); return grup(tabung(0.05, 0.05, 0.9, kayu, [-0.6, 0.45, 0], null, 6), tabung(0.05, 0.05, 0.9, kayu, [0.6, 0.45, 0], null, 6), kotak(1.5, 0.08, 0.05, kayu, [0, 0.7, 0], null, 0.01), kotak(1.5, 0.08, 0.05, kayu, [0, 0.4, 0], null, 0.01)) }
    return i % 3 === 1 ? batu(rnd, '#A09A90') : rumpun(rnd, '#5E9A42', 0.35, 9)
  }, { zMin: -8, zMax: -1.6, depan: 2 }), hamparanRumput(['#86BA56', '#689E44'], 500, 0.14)],
  jauh: () => grup(...lingkar(7, () => { const s = bola(1, kulit('#8ABE62', 1), [0, -1.2, 0], [7, 3.2, 4]); s.castShadow = false; return s }, 14, 20, -PI * 0.1, -PI * 1.2, 'bukitjauh'), gunung('#7E9AAE', -5, -32, 12, 10, true), gunung('#90A8BA', 9, -30, 9, 8, true)),
})
// tundra bersalju zaman es: salju, rumput kering, cemara bersalju, gunung es, salju turun (mamut)
const tundra = dunia({
  langit: ['#8AAED0', '#E2EEF6', '#EEF2F6'],
  tanah: ['#EEF2F6', bintik(['#D8E2EC', '#C8D4DE', '#B8B08A', '#FFFFFF'], 220, 4, 14, 'salju'), 3],
  dekat: () => [...sebar(9, (rnd, i) => (i % 3 === 0 ? cemara(rnd, true) : i % 3 === 1 ? batu(rnd, '#8A8E94') : rumpun(rnd, '#B8A870', 0.3, 8)), { zMin: -9, zMax: -2 }), hamparanRumput(['#C8B880', '#A89A68'], 250, 0.14)],
  jauh: () => grup(gunung('#C8D4E0', -6, -30, 15, 11, true), gunung('#D8E2EC', 9, -28, 12, 9, true), gunung('#B8C6D4', -18, -25, 10, 8, true), ...lingkar(8, (rnd) => cemara(rnd, true), 12, 18, -PI * 0.1, -PI * 1.2, 'tundrajauh')),
  tambah: (g) => {
    const rnd = acak('salju')
    const titik = Array.from({ length: 160 }, () => ({ p: [(rnd() - 0.5) * 12, rnd() * 5, (rnd() - 0.5) * 8], d: [0, 1, 0], c: '#FFFFFF' }))
    const im = rumbai(titik, { r: 0.025, panjang: 0.04, sisi: 4 }); im.castShadow = false
    g.add(im)
    return { tick: (t) => { im.position.y = -((t * 0.5) % 5); im.position.x = sin(t * 0.3) * 0.3 } }
  },
})

/* ---------- 15. KUDA NIL (badan tong besar, kaki pendek, kepala raksasa bermoncong lebar; mata, telinga dan lubang hidung di atas kepala; berjalan di air dangkal lalu menguap lebar) ---------- */
function kudaNil(r) {
  const m = bahanBulu({ dasar: '#7C6E74', punggung: '#6A5C62', perut: '#C9918C', lebarPerut: 0.18, serat: 0.15, kasar: 0.45, tonjol: 0.6 })
  const mMulut = kulit('#D98A8C', 0.5)
  const mGigi = bahan('#F2EBDA', { kasar: 0.3 })
  let rahang = null
  return berkaki4(r, {
    m,
    badan: [[-0.85, 0.55, 0.03, 0.03], [-0.82, 0.57, 0.22, 0.2, 0.22], [-0.7, 0.58, 0.33, 0.28, 0.32], [-0.45, 0.58, 0.4, 0.32, 0.36], [-0.15, 0.58, 0.42, 0.33, 0.37], [0.12, 0.6, 0.4, 0.33, 0.36], [0.32, 0.6, 0.34, 0.3, 0.32], [0.46, 0.58, 0.26, 0.25, 0.26], [0.54, 0.57, 0.2, 0.2, 0.2], [0.58, 0.57, 0.08, 0.08]],
    kepala: {
      pivot: [0.52, 0.6, 0],
      potongan: [[-0.06, 0.04, 0.18, 0.18, 0.12], [0.08, 0.06, 0.19, 0.17, 0.1], [0.2, 0.02, 0.15, 0.12, 0.06], [0.32, 0.0, 0.18, 0.1, 0.05, 2.8], [0.44, 0.0, 0.21, 0.11, 0.05, 2.8], [0.52, -0.01, 0.19, 0.09, 0.04, 2.6], [0.56, -0.02, 0.1, 0.05, 0.03]],
      tambah: (kg) => {
        // mata menonjol di atas kepala, telinga kecil, lubang hidung di ujung atas moncong
        for (const s of [1, -1]) { kg.add(bola(0.05, m, [0.14, 0.17, s * 0.1], [1, 0.75, 1])); kg.add(mata(0.024, [0.16, 0.2, s * 0.115], { kelopak: '#8A6E70', iris: '#3A2414' })) }
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.05, lebar: 0.035, tebal: 0.01, m, mDalam: mMulut, bulat: true }); t.position.set(0.0, 0.2, s * 0.1); t.rotation.set(s * 0.4, 0, -0.2); kg.add(t) }
        for (const s of [1, -1]) kg.add(bola(0.035, m, [0.5, 0.08, s * 0.075], [1, 0.6, 1]), bola(0.014, kulit('#1A1214', 0.4), [0.51, 0.11, s * 0.075], [1.4, 0.5, 0.8]))
        kg.add(bola(0.18, mMulut, [0.32, -0.045, 0], [1.25, 0.12, 0.85])) // langit-langit mulut
        // rahang bawah berengsel, dengan lidah dan taring
        rahang = poros([0.1, -0.04, 0])
        rahang.add(jaring(loft([[0, 0, 0.15, 0.04, 0.1], [0.15, -0.02, 0.17, 0.04, 0.1], [0.3, -0.03, 0.2, 0.04, 0.1, 2.6], [0.42, -0.03, 0.2, 0.04, 0.09, 2.6], [0.46, -0.03, 0.1, 0.03, 0.05]], { segU: 24, segV: 20 }), m))
        rahang.add(bola(0.15, mMulut, [0.22, 0.015, 0], [1.3, 0.15, 0.85]))
        for (const s of [1, -1]) rahang.add(kerucut(0.022, 0.12, mGigi, [0.38, 0.06, s * 0.15], [0, 0, -0.15], 10), kerucut(0.012, 0.05, mGigi, [0.44, 0.03, s * 0.05], [0, 0, -0.9], 8))
        kg.add(rahang)
      },
    },
    ekor: { pivot: [-0.84, 0.62, 0], ayun: 0.8, buat: () => grup(tanduk([[0, 0, 0], [-0.03, -0.06, 0], [-0.04, -0.14, 0]], 0.03, m), rumbai(Array.from({ length: 6 }, (_, i) => ({ p: [-0.04, -0.13, 0], d: [(i % 3 - 1) * 0.3, -1, 0], c: '#3A2E30' })), { r: 0.01, panjang: 0.05 })) },
    kaki: {
      depan: { hip: [0.3, 0.38, 0.24], a: 0.18, b: 0.15, ra: 0.14, rb: 0.12, rk: 0.11, kaki: () => kakiTiang(0.11, m, '#5A4A4C', 4) },
      belakang: { hip: [-0.55, 0.4, 0.25], a: 0.2, b: 0.15, ra: 0.17, rb: 0.12, rk: 0.11, kaki: () => kakiTiang(0.11, m, '#5A4A4C', 4) },
    },
    gaya: { tapak: true, pola: 'jalan', duty: 0.68, langkah: 0.255, angkat: 0.06, bob: 0.012, angguk: 0.03, oleng: 0.03 },
    kecepatan: selang(r.laju, 5, 3.6),
    gerak: (t, dt, { kepala }) => {
      // berhenti lalu menguap lebar memperlihatkan taring
      const s = fDiam(t, 5, 3.6), buka = s < 0.4 ? 0 : sin(PI * Math.min(1, (s - 0.4) / 2.8)) ** 0.7
      rahang.rotation.z = -0.95 * buka
      kepala.rotation.z += 0.4 * buka
    },
  })
}

/* ---------- 16. BERANG-BERANG (berang-berang laut: telentang mengapung, kaki depan memegang kerang di dada, kaki belakang berselaput mengayuh, kepala bulat krem berkumis) ---------- */
function berangBerang(r) {
  const m = bahanBulu({ dasar: '#5A3E2C', punggung: '#4A3222', perut: '#6A4A34', serat: 1.2, tonjol: 1.4 })
  const mWajah = bahanBulu({ dasar: '#D2BEA0', perut: '#E2D2B8', serat: 0.8 })
  const mGelap = kulit('#3A2A20', 0.7)
  const akar = grup(), tubuh = grup(); akar.add(tubuh)
  tubuh.add(jaring(loft([[-0.55, 0.1, 0.03, 0.03], [-0.5, 0.11, 0.1, 0.07, 0.08], [-0.38, 0.13, 0.16, 0.11, 0.12], [-0.18, 0.15, 0.2, 0.13, 0.14], [0.02, 0.16, 0.2, 0.13, 0.14], [0.2, 0.17, 0.17, 0.12, 0.12], [0.32, 0.2, 0.12, 0.09, 0.09], [0.38, 0.24, 0.08, 0.07, 0.07]], { segU: 40, segV: 24 }), m))
  // kepala terangkat menatap ke depan
  const kepala = poros([0.38, 0.27, 0])
  kepala.add(jaring(loft([[-0.06, 0, 0.09, 0.09, 0.08], [0.02, 0.02, 0.1, 0.095, 0.085], [0.09, 0.01, 0.085, 0.075, 0.07], [0.14, -0.01, 0.055, 0.045, 0.045], [0.165, -0.015, 0.03, 0.025, 0.025], [0.17, -0.015, 0.01, 0.01]], { segU: 30, segV: 22 }), mWajah))
  kepala.add(bola(0.022, bahan('#1A1210', { kasar: 0.25 }), [0.165, -0.005, 0], [0.7, 0.75, 1.2]))
  kepala.add(...duaMata(0.016, 0.08, 0.035, 0.06, { iris: '#0A0606', serong: 0.7 }))
  kepala.add(kumis([0.14, -0.02, 0.035], 0.1, '#F6F2EA', 4))
  for (const s of [1, -1]) kepala.add(bola(0.02, mGelap, [-0.01, 0.06, s * 0.08], [0.6, 1, 0.8]))
  kepala.rotation.z = 0.35
  tubuh.add(kepala)
  // kaki depan memegang kerang di dada
  const tangan = poros([0.22, 0.22, 0])
  for (const s of [1, -1]) tangan.add(jaring(loft([{ p: [0.02, 0, s * 0.11], w: 0.035, h: 0.035 }, { p: [0.0, 0.08, s * 0.08], w: 0.032, h: 0.032 }, { p: [-0.03, 0.13, s * 0.04], w: 0.03, h: 0.028 }, { p: [-0.035, 0.145, s * 0.025], w: 0.01, h: 0.01 }], { segU: 14, segV: 12 }), m))
  const kerang = grup(bola(0.045, kulit('#E2D2B8', 0.5), [0, 0.006, 0], [1, 0.35, 0.9]), bola(0.045, kulit('#C8A888', 0.5), [0, -0.006, 0], [1, 0.35, 0.9]))
  kerang.position.set(-0.04, 0.16, 0); kerang.rotation.z = 0.9
  tangan.add(kerang)
  tubuh.add(tangan)
  // kaki belakang berselaput mencuat di atas air
  const kakiB = [1, -1].map((s) => { const k = poros([-0.42, 0.18, s * 0.08], bola(0.07, mGelap, [-0.03, 0.08, 0], [0.55, 1.5, 1])); tubuh.add(k); return k })
  const ekor = poros([-0.52, 0.11, 0], jaring(loft([[0, 0, 0.05, 0.03], [-0.1, 0.02, 0.055, 0.025], [-0.25, 0.05, 0.05, 0.02], [-0.32, 0.06, 0.025, 0.015]], { segU: 16, segV: 12 }), m))
  tubuh.add(ekor)
  akar.userData.tick = (t, dt) => {
    r.kecepatan = r.laju // hanyut pelan, air beriak lewat
    tubuh.position.y = sin(t * 1.4) * 0.012
    tubuh.rotation.x = sin(t * 0.9) * 0.08; tubuh.rotation.z = sin(t * 0.7) * 0.03
    kepala.rotation.y = sin(t * 0.5) * 0.35
    tangan.rotation.z = sin(t * 5) * 0.08 // menggosok kerang
    kakiB.forEach((k, i) => { k.rotation.z = sin(t * 3 + i * PI) * 0.35 })
    ekor.rotation.y = sin(t * 1.5) * 0.15
  }
  akar.userData.tick(0, 0)
  return akar
}

/* ---------- 17. BISON (punuk bahu sangat besar, kepala besar rendah, tanduk pendek melengkung, surai wol cokelat muda di kepala-bahu-kaki depan, janggut, pinggul ramping) ---------- */
function bison(r) {
  const m = bahanBulu({ dasar: '#4A3020', punggung: '#3A2418', perut: '#4E3424', serat: 1.2, tonjol: 1.6, lukis: (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.48, 'rgba(0,0,0,0)'); g.addColorStop(0.62, 'rgba(110,74,42,0.9)'); g.addColorStop(1, 'rgba(100,66,38,0.95)'); x.fillStyle = g; x.fillRect(0, 0, w, h) } })
  const mKepala = bahanBulu({ dasar: '#3A2418', serat: 1.4, tonjol: 2 })
  const mKaki = bahanBulu({ dasar: '#3A2418', serat: 1 })
  const mTanduk = bahan('#1E1A16', { kasar: 0.4 })
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.9, 0.86, 0.03, 0.03], [-0.87, 0.88, 0.17, 0.17, 0.2], [-0.75, 0.9, 0.25, 0.22, 0.27], [-0.5, 0.9, 0.3, 0.25, 0.31], [-0.2, 0.94, 0.34, 0.32, 0.34], [0.05, 1.02, 0.38, 0.44, 0.38], [0.24, 1.04, 0.38, 0.46, 0.38], [0.4, 0.96, 0.32, 0.38, 0.34], [0.52, 0.84, 0.24, 0.27, 0.27], [0.58, 0.76, 0.16, 0.18, 0.18], [0.6, 0.74, 0.06, 0.06]],
    kepala: {
      pivot: [0.55, 0.72, 0], m: mKepala,
      potongan: [[-0.08, 0.02, 0.18, 0.2, 0.18], [0.06, 0.0, 0.19, 0.2, 0.18], [0.18, -0.06, 0.16, 0.16, 0.15], [0.28, -0.14, 0.12, 0.12, 0.11], [0.34, -0.2, 0.1, 0.09, 0.09], [0.37, -0.22, 0.05, 0.05, 0.05]],
      tambah: (kg) => {
        for (const s of [1, -1]) kg.add(tanduk([[0.02, 0.14, s * 0.14], [0.01, 0.18, s * 0.24], [0.03, 0.27, s * 0.28], [0.07, 0.34, s * 0.25]], 0.04, mTanduk, { sisi: [1, 0, 0] }))
        kg.add(...lubangHidung(0.018, 0.36, -0.2, 0.04))
        kg.add(...duaMata(0.02, 0.12, 0.04, 0.155, { kelopak: '#2A1A10', serong: 1 }))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.08, lebar: 0.04, tebal: 0.012, m: mKepala, runcing: 1.2 }); t.position.set(-0.02, 0.06, s * 0.18); t.rotation.set(s * 1.3, 0, -0.3); kg.add(t) }
        // jambul wol tebal di dahi dan janggut panjang
        kg.add(rumbai(Array.from({ length: 70 }, (_, i) => ({ p: [-0.1 + (i % 7) * 0.03, 0.16 + (i % 3) * 0.02, ((i % 9) - 4) * 0.035], d: [0.2 - (i % 4) * 0.2, 1, ((i % 9) - 4) * 0.15], s: 0.8 + (i % 4) * 0.12, c: ['#6E4A2A', '#5A3C22', '#7A5230'][i % 3] })), { r: 0.03, panjang: 0.12 }))
        kg.add(rumbai(Array.from({ length: 30 }, (_, i) => ({ p: [0.05 + (i % 6) * 0.04, -0.17 - (i % 6) * 0.01, ((i % 5) - 2) * 0.03], d: [-0.3, -1, ((i % 5) - 2) * 0.2], s: 0.8 + (i % 3) * 0.2, c: i % 2 ? '#2E1C12' : '#4A3020' })), { r: 0.03, panjang: 0.2 }))
      },
    },
    ekor: { pivot: [-0.89, 0.94, 0], ayun: 0.5, buat: () => grup(tanduk([[0, 0, 0], [-0.03, -0.12, 0], [-0.03, -0.3, 0]], 0.022, m), rumbai(Array.from({ length: 10 }, (_, i) => ({ p: [-0.03, -0.28, 0], d: [(i % 3 - 1) * 0.3, -1, (i % 2 - 0.5) * 0.4], c: '#1E140E' })), { r: 0.016, panjang: 0.12 })) },
    kaki: {
      depan: { hip: [0.28, 0.78, 0.2], a: 0.33, b: 0.27, c: 0.12, ra: 0.15, rb: 0.07, rc: 0.05, rk: 0.045, kaki: () => kuku(0.05, '#1E1A16', true) },
      belakang: { hip: [-0.65, 0.82, 0.2], a: 0.35, b: 0.28, c: 0.14, ra: 0.17, rb: 0.065, rc: 0.045, rk: 0.042, kaki: () => kuku(0.048, '#1E1A16', true) },
    },
    gaya: { tapak: true, pola: 'jalan', duty: 0.66, langkah: 0.405, angkat: 0.08, bob: 0.015, angguk: 0.05, oleng: 0.025, angguk0: -0.3 },
    tambah: ({ tubuh, badan, kaki }) => {
      // jubah wol di punuk, bahu dan lengan atas
      tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 520, u: [0.5, 0.97], v: [-0.42, 0.42], condong: [-0.6, -0.3, 0], kuat: 0.8, warna: ['#6E4A2A', '#5A3C22', '#7A5230', '#4E3420'], seed: 'bison', s: [0.8, 1.2], tanam: 0.03 }), { r: 0.028, panjang: 0.12 }))
      for (const L of kaki.slice(0, 2)) L.pangkal.add(rumbai(Array.from({ length: 26 }, (_, i) => ({ p: [((i % 3) - 1) * 0.08, -0.06 - (i % 9) * 0.03, ((i % 2) - 0.5) * 0.18], d: [-0.3, -1, ((i % 2) - 0.5) * 0.6], c: i % 2 ? '#5A3C22' : '#6E4A2A' })), { r: 0.028, panjang: 0.16 }))
    },
  })
}

/* ---------- 18. KOALA (abu-abu berbulu tebal, telinga bulat berjumbai putih, hidung hitam besar; memanjat batang pohon eukaliptus dengan cakar, berhenti sambil menoleh) ---------- */
function koala(r) {
  const m = bahanBulu({ dasar: '#8E8E8C', punggung: '#7A7A78', perut: '#EDE8E0', lebarPerut: 0.24, serat: 1.2, tonjol: 1.6 })
  const mKaki = bahanBulu({ dasar: '#6E6E6C', serat: 0.8 })
  const mPutih = bahanBulu({ dasar: '#F2EEE8', serat: 0.8 })
  const inti = berkaki4(r, {
    m, mKaki,
    badan: [[-0.3, 0.26, 0.03, 0.03], [-0.28, 0.27, 0.15, 0.15, 0.13], [-0.18, 0.29, 0.21, 0.2, 0.17], [-0.04, 0.3, 0.21, 0.2, 0.17], [0.08, 0.3, 0.19, 0.18, 0.15], [0.16, 0.3, 0.15, 0.14, 0.12], [0.21, 0.3, 0.08, 0.08]],
    kepala: {
      pivot: [0.2, 0.36, 0],
      potongan: [[-0.08, 0, 0.15, 0.14, 0.12], [0.02, 0.0, 0.16, 0.14, 0.12], [0.09, -0.02, 0.13, 0.11, 0.1], [0.13, -0.04, 0.08, 0.07, 0.06], [0.15, -0.05, 0.03, 0.03, 0.03]],
      tambah: (kg) => {
        kg.add(bola(0.05, bahan('#1A1A1C', { kasar: 0.2 }), [0.14, -0.02, 0], [0.75, 1.35, 0.95])) // hidung besar
        kg.add(...duaMata(0.017, 0.09, 0.045, 0.085, { iris: '#1A120C', serong: 0.7 }))
        for (const s of [1, -1]) {
          const t = poros([-0.03, 0.12, s * 0.15], bola(0.1, m, [0, 0, 0], [0.38, 1, 1]), bola(0.075, mPutih, [0.025, 0, 0], [0.25, 0.9, 0.9]))
          t.add(rumbai(Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * TAU; return { p: [0.02, sin(a) * 0.085, cos(a) * 0.085], d: [0.2, sin(a), cos(a)], c: i % 3 ? '#F2EEE8' : '#D8D4CE' } }), { r: 0.018, panjang: 0.06 }))
          t.rotation.y = s * 0.3; kg.add(t)
        }
      },
    },
    kaki: {
      depan: { hip: [0.12, 0.22, 0.14], a: 0.13, b: 0.12, ra: 0.06, rb: 0.045, rk: 0.04, kaki: () => telapak({ panjang: 0.07, lebar: 0.05, tebal: 0.025, m: mKaki, cakar: '#2A2622', pCakar: 0.03 }) },
      belakang: { hip: [-0.2, 0.22, 0.14], a: 0.13, b: 0.12, ra: 0.08, rb: 0.05, rk: 0.04, kaki: () => telapak({ panjang: 0.08, lebar: 0.05, tebal: 0.025, m: mKaki, cakar: '#2A2622', pCakar: 0.025 }) },
    },
    // memanjat: dua tangan meraih bersamaan, lalu dua kaki menyusul
    gaya: { tapak: true, pola: [0.02, 0, 0.52, 0.5], duty: 0.55, langkah: 0.16, angkat: 0.05, bob: 0.015, angguk: 0.03, oleng: 0.02 },
    kecepatan: selang(r.laju, 2.6, 2.6),
    gerak: (t, dt, { kepala, gerakan }) => { kepala.rotation.y = -1.0 + sin(t * 0.8) * 0.25 * (1 - gerakan) }, // menoleh ke arah kita
  })
  // diputar: "tanah" kerangka berkaki empat menjadi permukaan batang yang tegak
  const pegang = grup(inti); pegang.rotation.z = PI / 2
  const Rt = 0.2, H = 4.2
  const kulitBatang = kanvas(128, 512, (x, w, h) => {
    x.fillStyle = '#D8D2C4'; x.fillRect(0, 0, w, h)
    const rnd = acak('eukaliptus'); for (let i = 0; i < 40; i++) { x.fillStyle = ['#B8B0A0', '#E8E2D6', '#A89A84', '#C8C8B8'][i % 4]; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 18, 20 + rnd() * 50, 0, 0, TAU); x.fill() }
  })
  kulitBatang.wrapS = kulitBatang.wrapT = THREE.RepeatWrapping; kulitBatang.repeat.set(1, 3)
  const batang = new THREE.Mesh(new THREE.CylinderGeometry(Rt, Rt * 1.1, H, 24), new THREE.MeshStandardMaterial({ map: kulitBatang, roughness: 0.85 }))
  batang.position.set(Rt - 0.04, -0.5, 0); batang.castShadow = batang.receiveShadow = true
  // ranting berdaun panjang kebiruan yang ikut turun saat koala naik
  const mDaunE = mDaun('#7FA88A')
  const ranting = [0.6, -0.4, -1.4].map((y, i) => {
    const a = [0.4, -0.9, 1.5][i]
    const g = grup(tabung(0.02, 0.03, 0.6, kulit('#A89A84'), [0.3, 0.1, 0], [0, 0, -1.1], 6))
    for (let j = 0; j < 9; j++) g.add(kotak(0.22, 0.01, 0.05, mDaunE, [0.35 + (j % 3) * 0.12, 0.12 - (j % 4) * 0.06, ((j % 3) - 1) * 0.08], [0.3 * ((j % 3) - 1), 0, -0.9 - (j % 2) * 0.4], 0.005))
    g.position.set(Rt - 0.04 + cos(a) * Rt, y, sin(a) * Rt); g.rotation.y = -a
    return g
  })
  const akar = grup(pegang, batang, ...ranting)
  akar.userData.tick = (t, dt) => {
    inti.userData.tick(t, dt)
    const dy = (r.kecepatan ?? 0) * dt
    kulitBatang.offset.y += (dy * kulitBatang.repeat.y) / H
    ranting.forEach((g) => { g.position.y -= dy; if (g.position.y < -2.4) g.position.y += 3 })
  }
  r._fokus = inti
  return akar
}

/* ---------- 19. KUNGKANG (kungkang berjari tiga: bergelantungan terbalik di dahan dengan cakar kait panjang, wajah krem bergaris mata gelap tersenyum, bulu kusut kehijauan, bergerak sangat lambat) ---------- */
function kungkang(r) {
  const m = bahanBulu({ dasar: '#8A7C64', punggung: '#7A7058', perut: '#9A8C72', serat: 1.6, tonjol: 2, garisSerat: 2, lukis: bercak('rgba(110,130,80,0.35)', 10, 'lumut') })
  const mWajah = bahanBulu({ dasar: '#C8B898', serat: 0.8 })
  const mCakar = bahan('#3A3226', { kasar: 0.4 })
  const cakarKait = () => {
    const g = grup(bola(0.035, m, [0, 0.02, 0], [1, 0.8, 1]))
    for (const z of [-0.022, 0, 0.022]) g.add(tanduk([[0, 0, z], [0.04, -0.03, z], [0.05, -0.08, z], [0.02, -0.11, z], [-0.02, -0.1, z]], 0.012, mCakar, { pangkat: 0.6 }))
    return { g, tinggi: 0.06 }
  }
  const inti = berkaki4(r, {
    m, mKaki: m,
    badan: [[-0.32, 0.5, 0.03, 0.03], [-0.3, 0.51, 0.13, 0.12, 0.12], [-0.2, 0.52, 0.17, 0.15, 0.15], [-0.05, 0.52, 0.17, 0.15, 0.15], [0.08, 0.52, 0.15, 0.13, 0.13], [0.17, 0.52, 0.11, 0.1, 0.1], [0.22, 0.53, 0.07, 0.07]],
    kepala: {
      pivot: [0.22, 0.54, 0],
      potongan: [[-0.06, 0, 0.09, 0.09, 0.08], [0.02, 0.0, 0.1, 0.095, 0.085], [0.08, -0.01, 0.09, 0.08, 0.075], [0.11, -0.015, 0.06, 0.05, 0.05], [0.12, -0.015, 0.02, 0.02]],
      tambah: (kg) => {
        kg.add(bola(0.085, mWajah, [0.065, -0.005, 0], [0.5, 0.85, 1.05])) // wajah krem
        for (const s of [1, -1]) { const g = bola(0.032, kulit('#2A2018', 0.7), [0.1, 0.02, s * 0.045], [0.35, 0.4, 1.2]); g.rotation.x = s * 0.35; kg.add(g) } // garis mata gelap
        kg.add(...duaMata(0.012, 0.11, 0.022, 0.04, { iris: '#0A0606', serong: 0.4 }))
        kg.add(bola(0.02, bahan('#2A2018', { kasar: 0.3 }), [0.125, -0.01, 0], [0.7, 0.8, 1.1]))
        kg.add(donat(0.022, 0.004, kulit('#3A2A20'), [0.118, -0.035, 0], [PI, PI / 2, 0], PI)) // senyum
      },
    },
    kaki: {
      depan: { hip: [0.12, 0.46, 0.15], a: 0.26, b: 0.24, ra: 0.06, rb: 0.045, rk: 0.035, kaki: cakarKait },
      belakang: { hip: [-0.24, 0.46, 0.15], a: 0.24, b: 0.22, ra: 0.07, rb: 0.045, rk: 0.035, kaki: cakarKait },
    },
    gaya: { tapak: true, pola: 'jalan', duty: 0.75, langkah: 0.22, angkat: 0.06, bob: 0.01, angguk: 0.02, oleng: 0.03 },
    tambah: ({ tubuh, badan, kaki }) => {
      // bulu kusut panjang (di dunia: menjuntai ke bawah karena tubuh terbalik)
      tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 320, u: [0.05, 0.95], v: [-0.42, 0.42], condong: [-0.4, 1.2, 0], kuat: 0.8, warna: ['#8A7C64', '#7A7058', '#9A8C6E', '#6E7A58'], seed: 'kungkang', s: [0.8, 1.3], tanam: 0.02 }), { r: 0.024, panjang: 0.12 }))
      for (const L of kaki) L.pangkal.rotation.x = Math.sign(L.hip[2]) * 0.24 // tangan dan kaki menyatu di atas dahan
    },
    gerak: (t, dt, { kepala }) => { kepala.rotation.x = PI; kepala.rotation.y = -1.05 + sin(t * 0.4) * 0.15 }, // wajah tegak menoleh ke kita
  })
  const pegang = grup(inti); pegang.rotation.x = PI // bergelantungan: atas jadi bawah
  const Rb = 0.06, L = 3.2
  const kulitDahan = kanvas(64, 256, (x, w, h) => { x.fillStyle = '#6E5440'; x.fillRect(0, 0, w, h); const rnd = acak('dahan'); for (let i = 0; i < 60; i++) { x.fillStyle = ['#5A4232', '#7E6450', '#5E7A3E'][i % 3]; x.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 8, 10 + rnd() * 30) } })
  kulitDahan.wrapS = kulitDahan.wrapT = THREE.RepeatWrapping; kulitDahan.repeat.set(1, 8)
  const dahan = new THREE.Mesh(new THREE.CylinderGeometry(Rb, Rb * 1.1, L, 16), new THREE.MeshStandardMaterial({ map: kulitDahan, roughness: 0.9 }))
  dahan.rotation.z = PI / 2; dahan.position.y = Rb; dahan.castShadow = dahan.receiveShadow = true
  // dedaunan dan lumut di dahan, ikut bergeser
  const daun = Array.from({ length: 5 }, (_, i) => { const g = grup(...Array.from({ length: 6 }, (_, j) => kotak(0.14, 0.008, 0.07, mDaun(j % 2 ? '#3E8A3A' : '#5AA048'), [(j - 3) * 0.04, 0.03 + (j % 2) * 0.03, (j % 3 - 1) * 0.06], [0, j, 0.3], 0.004))); g.position.set(-1.5 + i * 0.75, Rb * 1.6, 0); return g })
  const akar = grup(pegang, dahan, ...daun)
  akar.userData.tick = (t, dt) => {
    inti.userData.tick(t, dt)
    const dx = (r.kecepatan ?? 0) * dt
    kulitDahan.offset.y -= (dx * kulitDahan.repeat.y) / L
    daun.forEach((g) => { g.position.x -= dx; if (g.position.x < -1.6) g.position.x += 3.2 })
  }
  r._fokus = inti
  return akar
}

/* ---------- dunia tambahan (3) ---------- */
// tepi sungai Afrika: lumpur, air dangkal beriak, alang-alang, akasia di seberang (kuda nil)
const sungai = dunia({
  langit: ['#4A96DC', '#CDE6F6', '#D8D8B8'],
  tanah: ['#6E5E44', bintik(['#5A4A36', '#7E6E52', '#4E4030'], 160, 4, 14, 'lumpur'), 3],
  dekat: () => sebar(10, (rnd, i) => (i % 3 === 2 ? batu(rnd, '#7A7268') : rumpun(rnd, '#5E8A3A', 1.1, 14)), { zMin: -8, zMax: -1.8, depan: 2 }),
  jauh: () => grup(...lingkar(8, (rnd) => akasia(rnd), 14, 20, -PI * 0.1, -PI * 1.2, 'akasiasungai'), ...lingkar(6, () => { const s = bola(1, kulit('#8AA05A', 1), [0, -0.3, 0], [5, 0.9, 3]); s.castShadow = false; return s }, 11, 13, -PI * 0.1, -PI * 1.2, 'tebing')),
  tambah: (g, r) => { const a = air(keDunia(r, 0.27), '#5E8A80', { buram: 0.8 }); g.add(a); return { tick: (t, dt, dx) => a.userData.tick(t, dx) } },
})
// teluk laut dingin: air beriak, rumput laut mengapung, tebing batu di kejauhan (berang-berang)
const laut = dunia({
  langit: ['#5A9AD6', '#D2E8F4', '#B8D4E0'],
  tanah: ['#2E5A66', bintik(['#264E5A', '#3A6A74'], 80, 6, 16, 'dasar'), 4],
  jauh: () => grup(...lingkar(9, (rnd) => { const s = bola(1, kulit(rnd() > 0.5 ? '#6E6A66' : '#827C74', 1), [0, 0, 0], [3 + rnd() * 3, 2 + rnd() * 3, 2.5]); s.castShadow = false; return s }, 16, 22, -PI * 0.05, -PI * 1.25, 'tebing'), ...lingkar(6, (rnd) => cemara(rnd), 19, 23, -PI * 0.1, -PI * 1.2, 'pantai')),
  tambah: (g, r) => {
    const y = keDunia(r, 0.13)
    const a = air(y, '#3E7E96', { buram: 0.86, ulang: 26 }); g.add(a)
    const rnd = acak('kelp')
    const kelp = arus(Array.from({ length: 10 }, (_, i) => { const k = grup(...Array.from({ length: 5 }, (_, j) => kotak(0.5, 0.015, 0.12, mDaun(j % 2 ? '#6A6A2A' : '#7E7A34'), [j * 0.35, 0, (rnd() - 0.5) * 0.3], [0, rnd() * 0.6 - 0.3, 0], 0.006)), bola(0.06, mDaun('#8A7A30'), [-0.2, 0.02, 0])); k.position.set(-12 + i * 2.4, y + 0.005, (i % 2 ? -1 : 1) * (1.6 + rnd() * 4)); k.rotation.y = rnd() * TAU; return k }), 12)
    g.add(kelp.g)
    return { tick: (t, dt, dx) => { a.userData.tick(t, dx); kelp.tick(dx) } }
  },
})
// padang rumput prairi Amerika: rumput emas tinggi, bukit meja di kejauhan (bison)
const prairi = dunia({
  langit: ['#3E8EDC', '#CFE6F8', '#E8DCB0'],
  tanah: ['#B8A060', bintik(['#A08A4A', '#C8B070', '#8A8A48'], 200, 4, 14, 'prairi'), 3],
  dekat: () => [...sebar(10, (rnd, i) => (i % 3 === 0 ? batu(rnd, '#9A8A74') : rumpun(rnd, i % 2 ? '#B8A050' : '#8A9A4A', 0.45, 12)), { zMin: -9, zMax: -1.8, depan: 2 }), hamparanRumput(['#C8B060', '#A89A50'], 600, 0.28)],
  jauh: () => grup(...[[-8, -30, 7, 3], [6, -28, 9, 2.4], [18, -22, 6, 2.8], [-20, -20, 5, 2]].map(([x, z, rr, h]) => { const g = tabung(rr * 0.8, rr, h, kulit('#B8784A', 1), [x, h / 2 - 0.3, z], null, 9); g.castShadow = false; return g })),
})
// hutan eukaliptus Australia: rumput kering, pohon berbatang pucat bertajuk kebiruan (koala; tanah tidak bergeser)
function eukaliptus(rnd) {
  const g = grup(tabung(0.12, 0.18, 4.5, kulit('#D8D2C4', 0.8), [0, 2.25, 0], [0, 0, (rnd() - 0.5) * 0.1], 10))
  for (let i = 0; i < 5; i++) g.add(bola(0.9 + rnd() * 0.4, mDaun(i % 2 ? '#7FA88A' : '#6E9A7E'), [(rnd() - 0.5) * 1.6, 4.4 + rnd() * 1.2, (rnd() - 0.5) * 1.6], [1, 0.7, 1]))
  g.scale.setScalar(0.9 + rnd() * 0.5)
  return g
}
const hutanEukaliptus = dunia({
  diam: true,
  langit: ['#3E8EDC', '#D2EAF8', '#E6DCB8'],
  tanah: ['#B8A868', bintik(['#A0904E', '#C8B878', '#8A7A44'], 200, 4, 14, 'aussie'), 3],
  dekat: () => [...sebar(9, (rnd, i) => (i % 3 === 0 ? eukaliptus(rnd) : rumpun(rnd, '#A8A050', 0.4, 10)), { zMin: -8, zMax: -2.5 }), hamparanRumput(['#B8A860', '#9A9A50'], 400, 0.2)],
  jauh: () => grup(...lingkar(12, (rnd) => eukaliptus(rnd), 9, 16, -PI * 0.05, -PI * 1.25, 'eukjauh')),
})
// tajuk hutan hujan: tanpa tanah, dedaunan berlapis, akar gantung (kungkang)
const hutanHujan = dunia({
  langit: ['#6AAAD8', '#B8DCC0', '#2E5E30'],
  jauh: () => {
    const rnd = acak('tajuk'), g = grup()
    for (let i = 0; i < 26; i++) { const a = rnd() * TAU, rr = 7 + rnd() * 8; const b = bola(1.5 + rnd() * 1.5, mDaun(['#2E6E32', '#3E8A3A', '#24582A', '#4E9A44'][i % 4]), [cos(a) * rr, -2 + rnd() * 7, sin(a) * rr], [1.3, 0.9, 1.2]); b.castShadow = false; g.add(b) }
    for (let i = 0; i < 6; i++) { const a = -PI * 0.2 - i * 0.45; g.add(tabung(0.25, 0.35, 16, kulit('#5A4A3A'), [cos(a) * 9, 2, sin(a) * 9], null, 10)) }
    return g
  },
  tambah: (g) => {
    const rnd = acak('liana')
    const liana = arus(Array.from({ length: 12 }, (_, i) => { const p = tabung(0.015, 0.015, 3 + rnd() * 3, kulit('#4E6A34'), [0, 0, 0], null, 5); p.position.set(-12 + i * 2, 1.5 + rnd() * 2, -1.5 - rnd() * 5); p.castShadow = false; return p }), 12)
    g.add(liana.g)
    return { tick: (t, dt, dx) => liana.tick(dx) }
  },
})

/* ---------- daftar resep ---------- */
// resep hewan berjalan: buat() memakai objek resep itu sendiri (untuk berbagi kecepatan dengan panggung)
function resep(buat, p = {}) {
  const r = { panggung: 'mamalia', kamera: 'serong', ...p }
  r.buat = () => (r._akar = buat(r))
  return r
}
const KABUT_GURUN = ['#F2DDB0', 9, 34]

// dipakai hewanMamalia2.js (10 mamalia revisi lanjutan dan sapi)
export { berkaki4, mata, duaMata, lubangHidung, telinga, tanduk, kuku, telapak, kakiTiang, langit, tanah, bintik, arus, sebar, dunia, kameraRendah, kameraFokus,
  akasia, cemara, pohonDaun, batu, rumpun, hamparanRumput, kumis, jumbaiDi, cincin, bercak, selang, fDiam, keDunia, air, bunga, jamur, kayuRebah, gunung, lingkar,
  ekorLebat, eukaliptus, mDaun, kulit, jaring, resep, halus, lerp, sabana, hutanTropis, hutanGugur, taman }

export const RESEP_MAMALIA = {
  badak: resep(badak, { dunia: sabana, laju: 0.425, siap: kameraRendah({ kabut: ['#E8E0C0', 10, 38] }) }),
  unta: resep(unta, { dunia: gurun, laju: 0.656, siap: kameraRendah({ kabut: KABUT_GURUN, naik: 0.05 }) }),
  landak: resep(landak, { dunia: kebun(1.6), laju: 0.7, siap: kameraRendah({ kabut: ['#DDEBC8', 9, 30], naik: 0.1 }) }),
  hamster: resep(hamster, { dunia: kandang, laju: 0.8, siap: kameraRendah({ kabut: ['#F6E6C8', 9, 30], naik: 0.12 }) }),
  beruang: resep(beruang, { dunia: hutanCemara, laju: 0.51, siap: kameraRendah({ kabut: ['#C8D8C0', 10, 40] }) }),
  'babi hutan': resep(babiHutan, { dunia: hutanTropis, laju: 1.1, siap: kameraRendah({ kabut: ['#A8C898', 8, 30] }) }),
  kelinci: resep(kelinci, { dunia: kebun(1), laju: 1.76, siap: kameraRendah({ kabut: ['#DDEBC8', 9, 30], naik: 0.08 }) }),
  kerbau: resep(kerbau, { dunia: sawah, laju: 0.468, siap: kameraRendah({ kabut: ['#D8E8C8', 10, 40] }) }),
  rakun: resep(rakun, { dunia: hutanGugur(1.2), laju: 0.585, siap: kameraRendah({ kabut: ['#E6D8B8', 9, 32] }) }),
  sigung: resep(sigung, { dunia: hutanGugur(1.4), laju: 0.574, siap: kameraRendah({ kabut: ['#E6D8B8', 9, 32] }) }),
  'anjing pudel': resep(pudel, { dunia: taman, laju: 1.62, siap: kameraRendah({ kabut: ['#D8ECC8', 10, 38], naik: 0.08 }) }),
  tupai: resep(tupai, { dunia: hutanGugur(1.8), laju: 1.968, siap: kameraRendah({ kabut: ['#E6D8B8', 9, 32], naik: 0.08 }) }),
  kambing: resep(kambing, { dunia: bukit, laju: 1.0, siap: kameraRendah({ kabut: ['#D2E6C0', 10, 40] }) }),
  mamut: resep(mamut, { dunia: tundra, laju: 0.425, siap: kameraRendah({ kabut: ['#EEF2F6', 9, 36] }) }),
  'kuda nil': resep(kudaNil, { dunia: sungai, laju: 0.357, siap: kameraRendah({ kabut: ['#D8D8B8', 10, 38], naik: 0.15 }) }),
  'berang-berang': resep(berangBerang, { dunia: laut, laju: 0.15, siap: kameraRendah({ kabut: ['#B8D4E0', 10, 36], naik: 0.35 }) }),
  bison: resep(bison, { dunia: prairi, laju: 0.558, siap: kameraRendah({ kabut: ['#E8DCB0', 10, 40] }) }),
  koala: resep(koala, { dunia: hutanEukaliptus, laju: 0.26, ukuran: 4.2, siap: kameraFokus({ arah: [0.35, 0.05, 1], jarak: 1.25, kabut: ['#E6DCB8', 10, 40] }) }),
  kungkang: resep(kungkang, { dunia: hutanHujan, laju: 0.06, ukuran: 3.2, siap: kameraFokus({ arah: [0.25, -0.12, 1], jarak: 1.3 }) }),
}

// 10 mamalia revisi lanjutan (luak, bever, kucing, beruang kutub, harimau, macan tutul, singa, panda, kanguru, tikus) dan sapi
Object.assign(RESEP_MAMALIA, resepMamalia2())
