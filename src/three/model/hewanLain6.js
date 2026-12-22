import { THREE, bahan, grup, poros, TAU, acak, kanvas, tabung, kerucut } from './alat.js'
import { loft, teksBintik, tungkai, pembatas, halus, jendela, campur, fr, hidup, mesh, bulat, tempuh, langkah, kaki3d, gabung } from './loftLain.js'

/* Resep 3D siput, kepiting, udang revisi 22 Des malam: bentuk mendekati aslinya (hasil riset) dan alam sesuai
   habitatnya, dengan panggung sendiri di file ini:
   - siput darat: cangkang spiral cokelat bergaris, tubuh berlendir, dua pasang tentakel (mata di ujung tentakel atas),
     merayap dengan gelombang otot di atas daun pisang basah berembun, meninggalkan jejak lendir mengilap.
   - kepiting bakau (Scylla serrata): karapas lebar hijau zaitun bergerigi, capit besar, berjalan menyamping di
     lumpur hutan bakau dengan akar tunjang, akar napas, genangan dan air pasang.
   - udang laut: badan bersegmen tembus cahaya, antena panjang, kaki renang berdenyut, sesekali mengibas ekor
     melesat mundur, di dasar laut berpasir dengan lamun, batu, partikel dan pantulan cahaya.
   Ukuran baku: sisi terpanjang model = 2 satuan panggung (skala k = 2 / D), alas y = 0, maju ke +X. */

const sin = Math.sin, cos = Math.cos, PI = Math.PI
const R = (buat, tempatLain, p = {}) => ({ buat, panggung: 'lain', tempat: 'lain6', tempatLain, ...p })
const kabut = (warna, dekat, jauh) => ({ siap: ({ scene }) => { scene.fog = new THREE.Fog(warna, dekat, jauh) } })
const basah = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: o.kasar ?? 0.35, clearcoat: o.lapis ?? 1, clearcoatRoughness: o.kasarLapis ?? 0.15, map: o.peta ?? null, vertexColors: !!o.titik, transparent: o.buram != null, opacity: o.buram ?? 1, side: o.sisi ? THREE.DoubleSide : THREE.FrontSide })
const derau = (a, b) => sin(a * 12.9898 + b * 78.233) * 0.5 + sin(a * 4.1 - b * 3.7) * 0.5 // pola acak halus (-1..1)

/* ---------- pembantu panggung (pola panggungLain.js) ---------- */
const PANJANG = 18
const bungkus = (x, n = PANJANG) => ((((x + n / 2) % n) + n) % n) - n / 2
function arus(items, faktor = 1) {
  const g = grup(...items)
  items.forEach((o) => { o.userData.x0 = o.position.x })
  return { g, tick: (d) => { for (const o of items) o.position.x = bungkus(o.userData.x0 - d * faktor) } }
}
const sebar = (n, buat, { zMin, zMax, hindar = 0.6, rnd, y = 0 }) => Array.from({ length: n }, (_, i) => {
  let z = zMin + rnd() * (zMax - zMin)
  if (Math.abs(z) < hindar) z = Math.sign(z || 1) * (hindar + rnd() * 0.4)
  const o = buat(rnd, i, z); o.position.set(-PANJANG / 2 + (i + rnd() * 0.6) * (PANJANG / n), y, z); o.rotation.y = rnd() * TAU
  return o
})
// tanah memanjang bertekstur; teksturnya digeser sejauh jarak tempuh hewan
function hamparan(gambar, mat, { lebar = 8, z = 0, ulang = 6, y = 0, ukuranT = 256, segZ = 1, bentukY } = {}) {
  const tex = kanvas(ukuranT, ukuranT, gambar)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(ulang * (PANJANG / 16), ulang * (lebar / 16) * 1.6)
  mat.map = tex
  const geo = new THREE.PlaneGeometry(PANJANG, lebar, 1, segZ); geo.rotateX(-PI / 2); geo.translate(0, 0, z)
  if (bentukY) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, bentukY(p.getZ(i))); geo.computeVertexNormals() }
  const m = new THREE.Mesh(geo, mat); m.position.y = y; m.receiveShadow = true
  const satuan = PANJANG / tex.repeat.x
  return { m, tex, tick: (d) => { tex.offset.x = d / satuan } }
}
function bayangan(r = 2.2, op = 0.25) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.ShadowMaterial({ opacity: op }))
  m.rotation.x = -PI / 2; m.position.y = 0.004; m.receiveShadow = true
  return m
}
// air beriak (genangan pasang di bakau)
function air(w, d, warna, pos, { kuat = 0.03, op = 0.85 } = {}) {
  const geo = new THREE.PlaneGeometry(w, d, 40, 16); geo.rotateX(-PI / 2)
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: warna, roughness: 0.08, metalness: 0.05, clearcoat: 1, transparent: true, opacity: op }))
  m.position.set(...pos); m.receiveShadow = true
  const p = geo.attributes.position
  return { m, tick: (t, d) => { for (let i = 0; i < p.count; i++) { const x = p.getX(i) + d, z = p.getZ(i); p.setY(i, sin(x * 2.1 + t * 1.8) * kuat + sin(z * 2.7 - t * 1.3) * kuat * 0.7) } p.needsUpdate = true; geo.computeVertexNormals() } }
}
// banyak benda kecil sama bentuk (embun, akar napas, butir pasir) sebagai satu InstancedMesh yang bergeser
function taburan(geo, mat, daftar, faktor = 1) {
  const im = new THREE.InstancedMesh(geo, mat, daftar.length)
  im.castShadow = false; im.receiveShadow = true
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3()
  const atur = (d) => {
    daftar.forEach((b, i) => { E.set(b.rx ?? 0, b.ry ?? 0, b.rz ?? 0); Q.setFromEuler(E); V.set(bungkus(b.x - d * faktor), b.y, b.z); S.set(...b.s); M.compose(V, Q, S); im.setMatrixAt(i, M) })
    im.instanceMatrix.needsUpdate = true
  }
  atur(0)
  return { m: im, tick: atur }
}

/* ======================= SIPUT (siput darat) =======================
   Cangkang globular 4 putaran dengan menara rendah, cokelat madu bergaris pita gelap spiral dan coretan lidah api,
   garis pertumbuhan halus, bibir mulut cangkang pucat. Tubuh kelabu kecokelatan berbintil, basah mengilap,
   telapak kaki pucat. Dua tentakel atas panjang dengan bintik mata hitam di ujungnya, dua tentakel bawah pendek
   peraba. Gerak: meluncur pelan; gelombang otot berjalan di sepanjang tepi telapak, kepala memanjang-memendek
   dan menoleh, tentakel bergoyang; sesekali satu tentakel mata ditarik masuk lalu dijulurkan lagi; cangkang
   sedikit bergoyang. Jejak lendir mengilap tertinggal di daun. */
const SP = { v: 0.05, D: 1.2, pusat: 0.05, ekor: -0.52 }
function cangkang() {
  const W = 4.1, TM = W * TAU, b = Math.log(2.1) / TAU, NT = 190, NP = 18
  const pos = [], col = [], uv = [], idx = []
  const c = new THREE.Color()
  for (let i = 0; i <= NT; i++) {
    const th = (i / NT) * TM, s = Math.exp(b * (th - TM))
    const Rc = 0.115 * s, rho = 0.112 * s, yc = 0.27 * (1 - s)
    for (let j = 0; j <= NP; j++) {
      const ph = (j / NP) * TAU, cp = cos(ph), sp = sin(ph)
      pos.push(cos(th) * (Rc + rho * cp), yc + rho * sp * 0.95, sin(th) * (Rc + rho * cp))
      // warna: dasar cokelat madu, pita spiral gelap, coretan lidah api melintang, puncak pucat aus, bibir krem
      const api = halus((sin(th * 10 + sin(th * 2.7) * 2.2) - 0.35) / 0.4) * 0.55
      c.set(aduk3('#C49556', '#9A6A34', 0.5 + derau(th, ph) * 0.3))
      c.lerp(_cGelap.set('#5A3416'), api)
      const pita = Math.max(Math.exp(-(((ph - 0.32) / 0.09) ** 2)), Math.exp(-(((ph - 0.95) / 0.07) ** 2)) * 0.8, Math.exp(-(((ph - 5.95) / 0.1) ** 2)) * 0.9)
      c.lerp(_cGelap.set('#3E2410'), pita * 0.85)
      if (s < 0.2) c.lerp(_cGelap.set('#D8C6A6'), halus((0.2 - s) / 0.12) * 0.7)
      if (th > TM - 0.3) c.lerp(_cGelap.set('#EFE2C8'), halus((th - TM + 0.3) / 0.15))
      col.push(c.r, c.g, c.b)
      uv.push((th / TAU) * 7, j / NP)
    }
  }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) { const a = i * (NP + 1) + j, d = a + NP + 1; idx.push(a, a + 1, d, a + 1, d + 1, d) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  // mulut cangkang menghadap bawah-depan, menara condong ke samping (+Z) dan sedikit ke atas-belakang
  geo.rotateY(TM - PI / 3); geo.rotateX(PI / 2)
  geo.computeVertexNormals()
  const garis = kanvas(128, 32, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); const q = acak('tumbuh'); for (let i = 0; i < 46; i++) { const v = 170 + Math.floor(q() * 70); x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 0.6 + q() * 1.4; const px = q() * w; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + (q() - 0.5) * 4, h); x.stroke() } })
  garis.wrapS = garis.wrapT = THREE.RepeatWrapping
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, map: garis, bumpMap: garis, bumpScale: 0.6, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25, side: THREE.DoubleSide })
  return mesh(geo, mat)
}
const _cGelap = new THREE.Color(), _cA = new THREE.Color()
const aduk3 = (a, b, k) => _cA.set(a).lerp(_cGelap.set(b), Math.min(1, Math.max(0, k))).getHex()
function siput() {
  const N = 9
  const dasar = [[-0.52, 0.022], [-0.4, 0.034], [-0.25, 0.045], [-0.08, 0.052], [0.08, 0.056], [0.22, 0.062], [0.33, 0.075], [0.41, 0.1], [0.46, 0.12]]
  const pts = dasar.map(([x, y]) => [x, y, 0])
  let tw = 0 // waktu untuk gelombang otot telapak (dibaca fungsi geser)
  const kulit = (u, d) => {
    let c = aduk3('#8A7A66', '#5E5040', halus((d.y + 0.1) / 0.8))
    if (d.y < -0.25) c = aduk3('#B8AA90', '#D0C4AC', halus((-d.y - 0.25) / 0.5)) // tepi dan telapak pucat
    if (u > 0.86) c = aduk3(c, '#4E4236', halus((u - 0.86) / 0.08) * halus(d.y / 0.5)) // kepala lebih gelap
    return aduk3(c, '#3E3428', (derau(u * 40, d.z * 9) * 0.5 + 0.5) * 0.25) // alur kulit berbintil
  }
  const badan = loft(pts, [[0, 0.01, 0.008], [0.07, 0.038, 0.022, 0, 2.4, 0.5], [0.3, 0.07, 0.04, 0, 2.6, 0.45], [0.6, 0.082, 0.05, 0, 2.4, 0.45], [0.8, 0.07, 0.055, 0, 2.2, 0.6], [0.92, 0.056, 0.052], [1, 0.032, 0.034]],
    basah('#FFFFFF', { titik: true, peta: teksBintik([10, 3], 420, 0.62), kasar: 0.3 }),
    { ring: 64, seg: 20, warna: kulit, geser: (u, a) => (sin(a) < -0.1 && u > 0.05 && u < 0.85 ? 0.07 * (0.5 + 0.5 * sin(u * 52 - tw * 5)) * halus((-sin(a) - 0.1) / 0.4) : 0) })
  badan.frustumCulled = false
  // tentakel: tabung lentur dibentuk ulang tiap bingkai; atas panjang bermata, bawah pendek
  const mTent = basah('#6A5C4C', { kasar: 0.3, peta: teksBintik([4, 2], 200, 0.7) })
  const tentakel = (pj, r0, r1) => {
    const tp = Array.from({ length: 5 }, (_, i) => [i * 0.01, 0, 0])
    const m = loft(tp, [[0, r0, r0], [0.85, r1, r1], [1, r1 * 0.8, r1 * 0.8]], mTent, { ring: 12, seg: 8 })
    m.frustumCulled = false
    return { m, tp, pj }
  }
  const atas = [1, -1].map(() => tentakel(0.2, 0.013, 0.007)), bawah = [1, -1].map(() => tentakel(0.065, 0.011, 0.007))
  const mMata = new THREE.MeshPhysicalMaterial({ color: '#141210', roughness: 0.15, clearcoat: 1 })
  const mata = atas.map(() => grup(bulat(0.012, mTent, [0, 0, 0], [1.1, 1, 1]), bulat(0.0075, mMata, [0.006, 0.003, 0])))
  const cg = cangkang()
  const rumah = poros([-0.1, 0.205, -0.015], cg)
  rumah.rotation.x = -0.3
  const g = grup(badan, rumah, ...atas.map((x) => x.m), ...bawah.map((x) => x.m), ...mata, pembatas([-0.55, 0, -0.3], [0.65, 0.6, 0.3]))
  const _a = new THREE.Vector3(), _b = new THREE.Vector3()
  const bentukTent = (tn, akar, arah, pj, lengkung) => {
    _b.copy(arah).normalize()
    for (let i = 0; i < 5; i++) { const s = i / 4; tn.tp[i] = [akar[0] + _b.x * pj * s, akar[1] + _b.y * pj * s - lengkung * s * s, akar[2] + _b.z * pj * s] }
    tn.m.userData.bentuk(tn.tp)
    return tn.tp[4]
  }
  return hidup(g, (t) => {
    tw = t
    const c = t % 12
    // kepala memanjang-memendek dan menoleh pelan; badan menggelombang sedikit
    const julur = sin(t * 1.3) * 0.018, toleh = sin(t * 0.45) * 0.05 + sin(t * 1.1) * 0.012, angkat = 0.012 + sin(t * 0.8) * 0.012
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1), dpn = halus((s - 0.55) / 0.45)
      pts[i][0] = dasar[i][0] + julur * dpn * s
      pts[i][1] = dasar[i][1] + angkat * dpn * dpn
      pts[i][2] = toleh * dpn * dpn + sin(t * 0.9 + s * 3) * 0.003
    }
    badan.userData.bentuk(pts)
    const h = pts[N - 1], h2 = pts[N - 2]
    // tentakel atas: dari puncak kepala ke atas-depan, ditarik masuk sesekali (kiri pada 5-7 dtk, kanan pada 9.3-10.6)
    const tarik = [jendela(c, 5.0, 5.4, 6.4, 7.4), jendela(c, 9.3, 9.6, 10.2, 11.0)]
    atas.forEach((tn, k) => {
      const s = k ? -1 : 1, ext = 1 - tarik[k] * 0.85
      _a.set(0.55 + sin(t * 0.7 + k * 2) * 0.12, 1 - tarik[k] * 0.3, s * (0.42 + sin(t * 0.9 + k) * 0.15) + toleh * 2)
      const ujung = bentukTent(tn, [h2[0] + 0.01, h2[1] + 0.045, h2[2] + s * 0.022], _a, tn.pj * ext, -0.012 * ext)
      mata[k].position.set(...ujung); mata[k].scale.setScalar(1 - tarik[k] * 0.35)
      mata[k].rotation.set(0, -s * 0.5, 0.6)
    })
    bawah.forEach((tn, k) => {
      const s = k ? -1 : 1
      _a.set(1, -0.5 + sin(t * 2.1 + k) * 0.25, s * 0.55 + toleh)
      bentukTent(tn, [h[0] - 0.01, h[1] - 0.012, h[2] + s * 0.022], _a, tn.pj * (0.85 + sin(t * 1.7 + k * 1.3) * 0.15), 0.004)
    })
    // cangkang bergoyang pelan mengikuti dorongan badan
    rumah.position.set(-0.1 + julur * 0.2, 0.205 + sin(t * 1.3 + 1) * 0.004, -0.015 + toleh * 0.15)
    rumah.rotation.set(-0.3 + sin(t * 0.9) * 0.025, sin(t * 0.45) * 0.03, sin(t * 1.3) * 0.02)
  })
}
// daun pisang basah: helai lebar hijau berurat sejajar dengan tulang daun, embun, lumut dan jamur di bawah, jejak lendir
function daunBasah(r) {
  const rnd = acak('daunBasah'), k = 2 / SP.D
  const yDaun = (z) => (z > 0.9 ? -0.55 * (z - 0.9) ** 2 : 0) + (z < -0.25 ? 0.16 * halus((-0.25 - z) / 0.85) : 0) - (z < -1.15 ? 0.5 * (z + 1.15) ** 2 + 0.0 : 0)
  const gbrDaun = (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5C9A34'); g.addColorStop(0.5, '#4E8E2C'); g.addColorStop(1, '#4A8A2A')
    x.fillStyle = g; x.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) { const px = (i / 90) * w + rnd() * 2; x.strokeStyle = i % 3 ? 'rgba(40,80,20,0.28)' : 'rgba(210,240,160,0.35)'; x.lineWidth = i % 3 ? 1 : 1.6; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + h * 0.18, h); x.stroke() }
    for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,255,230,${0.05 + rnd() * 0.08})`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 8 + rnd() * 20, 3 + rnd() * 6, 0.2, 0, TAU); x.fill() }
  }
  const daun = hamparan(gbrDaun, basah('#FFFFFF', { kasar: 0.42, lapis: 0.7, kasarLapis: 0.3, sisi: true }), { lebar: 5, z: -0.4, ulang: 3.2, segZ: 50, bentukY: yDaun, ukuranT: 512 })
  // tulang daun: batang pucat memanjang di belakang siput
  const tulang = tabung(0.11, 0.11, PANJANG, basah('#C2D27E', { kasar: 0.4, lapis: 0.5 }), [0, yDaun(-1.15) + 0.03, -1.15], [0, 0, PI / 2], 16)
  tulang.scale.set(1, 1, 0.55)
  // embun: butir air bening mengilap di permukaan daun (instanced), menghindari jalur siput
  const mEmbun = new THREE.MeshPhysicalMaterial({ color: '#F4FAFF', roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.55, envMapIntensity: 3 })
  const titikEmbun = Array.from({ length: 46 }, (_, i) => {
    let z = -1.0 + rnd() * 2.4
    if (Math.abs(z) < 0.45) z = Math.sign(z || 1) * (0.45 + rnd() * 0.5)
    const s = 0.025 + rnd() ** 2 * 0.07
    return { x: -PANJANG / 2 + (i / 46) * PANJANG + rnd() * 0.3, y: yDaun(z) + s * 0.35, z, s: [s, s * 0.62, s * (0.9 + rnd() * 0.3)] }
  })
  const embun = taburan(new THREE.SphereGeometry(1, 18, 12), mEmbun, titikEmbun)
  embun.m.castShadow = false
  // jejak lendir mengilap di belakang ekor siput (tetap terhadap siput, kilaunya bergeser bersama daun)
  const tLendir = kanvas(256, 32, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0.9)'); x.fillStyle = g; x.fillRect(0, 4, w, h - 8) })
  const tKilau = kanvas(256, 32, (x, w, h) => { x.fillStyle = '#8a9aa0'; x.fillRect(0, 0, w, h); const q = acak('kilau'); for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${0.4 + q() * 0.6})`; x.fillRect(q() * w, 6 + q() * (h - 12), 2 + q() * 6, 1 + q() * 2) } })
  tKilau.wrapS = THREE.RepeatWrapping
  const pjLendir = 6, xEkor = (SP.ekor - SP.pusat) * k
  const lendir = new THREE.Mesh(new THREE.PlaneGeometry(pjLendir, 0.1 * k), new THREE.MeshPhysicalMaterial({ color: '#DDE8EE', map: tKilau, alphaMap: tLendir, transparent: true, opacity: 0.85, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false }))
  lendir.rotation.x = -PI / 2; lendir.position.set(xEkor - pjLendir / 2 + 0.25, 0.006, 0)
  // di bawah daun: tanah lembap berlumut, jamur, daun talas, batang-batang hijau, dikaburkan kabut lembap
  const tanahB = hamparan((x, w, h) => { x.fillStyle = '#4A4430'; x.fillRect(0, 0, w, h); const q = acak('lumut'); for (let i = 0; i < 500; i++) { x.fillStyle = q() > 0.45 ? `rgba(90,${130 + Math.floor(q() * 60)},50,0.8)` : 'rgba(30,26,16,0.6)'; x.beginPath(); x.ellipse(q() * w, q() * h, 2 + q() * 7, 2 + q() * 5, q() * 3, 0, TAU); x.fill() } }, new THREE.MeshStandardMaterial({ roughness: 1 }), { lebar: 16, z: -4, y: -1.6, ulang: 4 })
  const mJamur = bahan('#E8DCC8', { kasar: 0.7 }), mTopi = basah('#C8743A', { kasar: 0.35, lapis: 0.6 })
  const jamur = (q, i) => grup(...Array.from({ length: 2 + (i % 2) }, (_, j) => { const h = 0.25 + q() * 0.3, x0 = (j - 0.5) * 0.25; return grup(tabung(0.035, 0.05, h, mJamur, [x0, h / 2, 0], null, 10), bulat(0.14 + q() * 0.06, mTopi, [x0, h, 0], [1, 0.5, 1])) }))
  const mTalas = basah('#3E7A2E', { kasar: 0.5, lapis: 0.5, sisi: true })
  const talas = (q) => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.9 + q() * 0.5, 24), mTalas); d.scale.set(1, 1.3, 1); d.rotation.set(-1.0 - q() * 0.4, q() * 2, 0); d.position.y = 0.9; return grup(tabung(0.04, 0.05, 1.0, bahan('#5E8E3A'), [0, 0.5, 0], null, 8), d) }
  const lumut = (q) => grup(...Array.from({ length: 4 }, (_, j) => bulat(0.25 + q() * 0.2, bahan(j % 2 ? '#4E8A32' : '#5E9A3A', { kasar: 1 }), [(j - 1.5) * 0.3, 0.05, (q() - 0.5) * 0.3], [1, 0.45, 1])))
  const bawahDaun = arus(sebar(16, (q, i) => (i % 3 === 0 ? jamur(q, i) : i % 3 === 1 ? talas(q) : lumut(q)), { zMin: -6.5, zMax: -3.2, rnd, y: -1.6 }), 0.7)
  const latarDaun = arus(sebar(8, (q) => { const d = talas(q); d.scale.setScalar(1.6); return d }, { zMin: -9, zMax: -7, rnd, y: -1.6 }), 0.5)
  const tetes = arus(sebar(6, () => grup(bulat(0.03, mEmbun, [0, 0, 0], [0.8, 1.2, 0.8])), { zMin: -2.8, zMax: -1.8, rnd, y: 1.2 }), 0.9)
  return {
    grup: grup(daun.m, tulang, embun.m, lendir, tanahB.m, bawahDaun.g, latarDaun.g, tetes.g, bayangan(1.6, 0.22)),
    latar: '#CFE2CA',
    tick: (t) => {
      const d = r.geser(t)
      daun.tick(d); embun.tick(d); tanahB.tick(d * 0.7); bawahDaun.tick(d); latarDaun.tick(d); tetes.tick(d)
      tKilau.offset.x = -d / pjLendir
      tetes.g.children.forEach((o, i) => { const f = fr(t * 0.35 + i * 0.37); o.position.y = 1.4 - f * f * 3; o.visible = f < 0.95 })
    },
  }
}

/* ======================= KEPITING BAKAU (Scylla serrata) =======================
   Karapas lebar halus hijau zaitun gelap berbintik, sembilan gerigi di tiap tepi depan-samping, empat gigi dahi,
   mata hitam di ujung tangkai (bisa dilipat ke lekuknya), capit besar menggembung (atas hijau zaitun, bawah
   jingga, ujung jari cokelat kehitaman, gigi geraham), tiga pasang kaki jalan runcing dan sepasang kaki belakang
   pipih seperti dayung. Menghadap kamera (+Z) dan berjalan menyamping ke +X dengan kaki bergantian. Perilaku:
   berjalan menyamping, berhenti dan mengangkat capit terbuka lebar (mengancam), menjepit-jepit, menyuap lumpur ke
   mulut dengan capit (mulut bergetar), lalu berjalan lagi. */
const KP = { periode: 12, vmaks: 0.3, D: 1.36 }
const kecKepiting = (c) => jendela(c, 0.3, 0.7, 3.9, 4.3) + jendela(c, 9.5, 9.9, 11.2, 11.6)
function kepiting(jarak, kec) {
  const corak = (u, d) => {
    let c = aduk3('#1E2614', '#363E20', halus(Math.abs(d.x) * 1.4 - 0.2) + (derau(u * 20, d.x * 7) * 0.5 + 0.5) * 0.25)
    c = aduk3(c, '#1A2010', Math.exp(-((d.x / 0.12) ** 2)) * jendela(u, 0.4, 0.5, 0.62, 0.7) * 0.6) // alur H di tengah karapas
    if (d.y < -0.2) c = aduk3('#9A9A6E', '#C8C094', halus((-d.y - 0.2) / 0.5)) // bagian bawah pucat
    return c
  }
  const mKarapas = basah('#FFFFFF', { titik: true, peta: teksBintik([3, 3], 300, 0.8), kasar: 0.45, lapis: 0.35, kasarLapis: 0.35 })
  const karapas = loft([[0, 0.205, -0.3], [0, 0.215, -0.1], [0, 0.22, 0.1], [0, 0.21, 0.29]], [[0, 0.2, 0.045, 0, 2.6, 0.6], [0.25, 0.38, 0.1, 0, 2.6, 0.55], [0.55, 0.47, 0.12, 0, 2.8, 0.55], [0.7, 0.45, 0.112, 0, 2.8, 0.55], [0.88, 0.33, 0.085, 0, 2.6, 0.6], [1, 0.16, 0.045, 0, 2.4, 0.7]],
    mKarapas, { ring: 56, seg: 28, warna: corak, geser: (u, a) => (u > 0.5 && u < 0.97 ? Math.abs(cos(a)) ** 16 * Math.max(0, sin(((u - 0.5) / 0.47) * 9 * PI)) ** 3 * 0.06 : 0) })
  const mHijau = new THREE.MeshStandardMaterial({ color: '#3A4426', roughness: 0.5, map: teksBintik([2, 2], 220, 0.75) })
  const mGelap = bahan('#2A2016', { kasar: 0.35 })
  const gigiDahi = [-0.06, -0.02, 0.02, 0.06].map((x) => kerucut(0.014, 0.04, mHijau, [x, 0.21, 0.32], [PI / 2, 0, 0], 6))
  // mata bertangkai
  const mata = [1, -1].map((s) => {
    const p = poros([s * 0.085, 0.235, 0.265])
    const tangkai = tungkai(0.07, 0.013, 0.011, mHijau, 8); tangkai.rotation.x = PI
    p.add(tangkai, bulat(0.024, new THREE.MeshPhysicalMaterial({ color: '#1A140E', roughness: 0.12, clearcoat: 1 }), [0, 0.075, 0]), bulat(0.006, bahan('#FFFFFF', { sinar: '#FFFFFF', kuat: 0.8 }), [0.008, 0.087, 0.016]))
    return p
  })
  // alat mulut (maksiliped) yang bergetar
  const mulut = [1, -1].map((s) => { const m = bulat(1, mHijau, [s * 0.028, 0.16, 0.29], [0.026, 0.035, 0.008]); return m })
  // capit: bahu -> merus -> karpus -> telapak (propodus) + jari tetap, dan dactyl yang bisa membuka
  const warnaCapit = (u, d) => { let c = aduk3('#C87A3A', '#36421F', halus((d.y + 0.15) / 0.5)); return aduk3(c, '#1E140C', halus((u - 0.55) / 0.35)) }
  const mCapit = basah('#FFFFFF', { titik: true, kasar: 0.38, lapis: 0.7, peta: teksBintik([2, 2], 160, 0.82) })
  const ruasX = (len, r0, r1, mat) => { const t = tungkai(len, r0, r1, mat, 12); t.rotation.z = PI / 2; return grup(t) }
  const capit = [1, -1].map((s) => {
    const bahu = poros([s * 0.17, 0.165, 0.2]); bahu.scale.x = s; bahu.rotation.order = 'YZX'
    const merus = ruasX(0.2, 0.036, 0.03, mHijau)
    const siku = poros([0.2, 0, 0]); siku.rotation.order = 'YZX'
    const karpus = ruasX(0.1, 0.034, 0.03, mHijau)
    karpus.add(kerucut(0.012, 0.035, mHijau, [0.05, 0.035, 0], null, 6), kerucut(0.01, 0.03, mHijau, [0.08, 0.03, 0.015], [0.4, 0, 0], 6))
    const pergelangan = poros([0.1, 0, 0]); pergelangan.rotation.order = 'YZX'
    const telapak = loft([[0, 0, 0], [0.08, 0.006, 0], [0.16, 0.006, 0], [0.235, 0, 0]], [[0, 0.035, 0.045], [0.3, 0.05, 0.072], [0.72, 0.048, 0.068], [1, 0.034, 0.05]], mCapit, { ring: 20, seg: 16, warna: (u, d) => aduk3('#C87A3A', '#36421F', halus((d.y + 0.15) / 0.5)) })
    const jariTetap = loft([[0.2, -0.022, 0], [0.28, -0.03, 0], [0.37, -0.03, 0], [0.4, -0.02, 0]], [[0, 0.024, 0.026], [0.6, 0.016, 0.017], [1, 0.003, 0.004]], mCapit, { ring: 14, seg: 10, warna: warnaCapit })
    const engsel = poros([0.21, 0.028, 0])
    const dactyl = loft([[0, 0, 0], [0.08, 0.004, 0], [0.15, -0.012, 0], [0.19, -0.035, 0]], [[0, 0.022, 0.024], [0.6, 0.015, 0.016], [1, 0.003, 0.004]], mCapit, { ring: 14, seg: 10, warna: warnaCapit })
    engsel.add(dactyl, ...[0.05, 0.09, 0.13].map((x) => bulat(0.008, mGelap, [x, -0.016, 0])))
    const gigiT = [0.26, 0.3, 0.34].map((x) => bulat(0.008, mGelap, [x, -0.009, 0]))
    pergelangan.add(telapak, jariTetap, engsel, ...gigiT, kerucut(0.01, 0.03, mHijau, [0.18, 0.05, 0], [0, 0, -0.5], 6))
    karpus.add(pergelangan); siku.add(karpus); merus.add(siku); bahu.add(merus)
    return { bahu, merus, siku, pergelangan, engsel, s }
  })
  // kaki jalan: tiga pasang runcing + sepasang dayung di belakang
  const mKaki = new THREE.MeshStandardMaterial({ color: '#404A28', roughness: 0.45, map: teksBintik([2, 1], 200, 0.7) })
  const mDayung = basah('#4A5430', { kasar: 0.4, lapis: 0.5, sisi: true })
  const kaki = [0, 1, 2, 3].flatMap((i) => [1, -1].map((s) => {
    const dayung = i === 3
    const kk = kaki3d(dayung ? 0.2 : 0.23, dayung ? 0.18 : 0.2, [0.036, 0.028, 0.016], mKaki)
    const ujung = dayung ? bulat(1, mDayung, [0, -0.05, 0], [0.014, 0.065, 0.045]) : tungkai(0.09, 0.016, 0.004, mKaki, 8)
    if (!dayung) ujung.rotation.z = s * 0.25
    kk.ujung.add(ujung)
    const H = [s * (0.27 - i * 0.012), 0.165, 0.1 - i * 0.105]
    const F0 = dayung ? [s * 0.46, 0.24, -0.38] : [s * (0.53 - i * 0.02), 0.085, 0.27 - i * 0.21]
    return { kk, ujung, H, F0, s, i, f0: ((i + (s > 0 ? 0 : 1)) % 2) * 0.5 + i * 0.07 }
  }))
  const badan = grup(karapas, ...gigiDahi, ...mata, ...mulut, ...capit.map((c) => c.bahu))
  const g = grup(badan, ...kaki.map((k) => k.kk.grup), pembatas([-0.68, 0, -0.48], [0.68, 0.5, 0.6]))
  const L = 0.15, tapak = 0.55
  return hidup(g, (t) => {
    const c = t % KP.periode, v = kec(c), fase = (jarak(t) * tapak) / L
    const ancam = jendela(c, 4.4, 4.9, 6.2, 6.8), jepit = jendela(c, 6.6, 6.8, 7.6, 7.9), makan = jendela(c, 7.9, 8.2, 9.2, 9.5)
    const takut = jendela(c, 4.3, 4.45, 4.6, 4.9) // mata dilipat sebentar saat berhenti
    badan.position.y = Math.abs(sin(fase * TAU)) * 0.01 * v - makan * 0.02 + ancam * 0.03
    badan.rotation.x = -makan * 0.08 + ancam * 0.06
    badan.rotation.z = sin(fase * TAU) * 0.025 * v
    mata.forEach((m, k) => { const s = k ? -1 : 1; m.rotation.z = s * (0.15 + takut * 1.3) + sin(t * 1.7 + k) * 0.05; m.rotation.x = -0.25 + sin(t * 0.6 + k * 2) * 0.12 })
    mulut.forEach((m, k) => { m.rotation.y = (k ? -1 : 1) * (0.2 + Math.abs(sin(t * (makan > 0.1 ? 18 : 6) + k)) * 0.5) })
    capit.forEach(({ merus, siku, pergelangan, engsel, s }) => {
      const kanan = s > 0
      const suap = kanan ? makan * (0.5 + 0.5 * sin((c - 7.9) * 4.5)) : 0 // capit kanan mengambil lumpur lalu ke mulut
      merus.rotation.y = -0.9 + ancam * 0.55 + v * sin(fase * TAU) * 0.06 - suap * 0.15
      merus.rotation.z = 0.08 + ancam * 0.95 + sin(t * 9) * 0.03 * ancam - (kanan ? makan * 0.45 - suap * 0.55 : 0)
      siku.rotation.y = -0.66 + ancam * 0.25
      siku.rotation.z = ancam * 0.3
      pergelangan.rotation.y = -1.05 + ancam * 0.5 - suap * 0.25
      pergelangan.rotation.z = -0.1 + ancam * 0.3 - (kanan ? makan * 0.3 : 0)
      const buka = ancam * 0.6 + jepit * (0.5 + 0.5 * sin((c - 6.6) * 12 + s)) * 0.55 + (kanan ? makan * 0.3 * (1 - suap) : 0)
      engsel.rotation.z = 0.02 + buka
    })
    for (const { kk, ujung, H, F0, s, i, f0 } of kaki) {
      const Hy = [H[0], H[1] + badan.position.y, H[2]]
      if (i === 3) { // kaki dayung: terangkat di belakang, mengayuh pelan
        kk.atur(Hy, [F0[0] + sin(t * 2 + s) * 0.03, F0[1] + sin(t * 1.4) * 0.02, F0[2]], [s * 0.2, 1, 0])
        ujung.rotation.set(0.8 + sin(t * 3 + s) * 0.3, 0, s * 0.4)
        continue
      }
      const f = langkah(fase + f0, L, 0.07 * Math.min(1, v * 3), tapak)
      kk.atur(Hy, [F0[0] + f.x, F0[1] + f.y + makan * (i === 0 ? 0.01 : 0), F0[2]], [s * 0.25, 1, 0])
    }
  })
}
// hutan bakau: lumpur kelabu basah berlubang, genangan, akar napas mencuat, pohon bakau berakar tunjang, air pasang di belakang
function lumpurBakau(r) {
  const rnd = acak('bakau')
  const gbrLumpur = (x, w, h) => {
    x.fillStyle = '#5E5244'; x.fillRect(0, 0, w, h)
    const q = acak('lumpur')
    for (let i = 0; i < 700; i++) { const v = q(); x.fillStyle = v > 0.6 ? 'rgba(40,34,26,0.5)' : v > 0.3 ? 'rgba(120,108,90,0.35)' : 'rgba(200,200,190,0.18)'; x.beginPath(); x.ellipse(q() * w, q() * h, 2 + q() * 9, 1 + q() * 5, q() * 3, 0, TAU); x.fill() }
    for (let i = 0; i < 26; i++) { x.strokeStyle = 'rgba(30,24,18,0.4)'; x.lineWidth = 2; x.beginPath(); const cx = q() * w, cy = q() * h; x.ellipse(cx, cy, 5 + q() * 4, 3 + q() * 3, 0, 0, TAU); x.stroke(); x.fillStyle = 'rgba(20,16,12,0.85)'; x.fill() } // lubang kepiting
  }
  const lumpur = hamparan(gbrLumpur, basah('#FFFFFF', { kasar: 0.5, lapis: 0.45, kasarLapis: 0.35 }), { lebar: 9, z: -1.5, ulang: 5 })
  // genangan berkilau di lumpur
  const mGenang = new THREE.MeshPhysicalMaterial({ color: '#5E6A66', roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.75 })
  const genangan = arus(sebar(9, (q) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.35 + q() * 0.45, 28), mGenang); m.rotation.x = -PI / 2; m.scale.set(1.6, 1, 1); m.receiveShadow = true; return grup(m) }, { zMin: -2.2, zMax: 2.2, hindar: 1.0, rnd, y: 0.006 }))
  // akar napas (pneumatofor api-api) mencuat dari lumpur, instanced
  const daftarAkar = []
  for (let i = 0; i < 140; i++) { let z = -3.2 + rnd() * 5.6; if (Math.abs(z) < 1.0) z = Math.sign(z || 1) * (1.0 + rnd() * 0.5); const h = 0.12 + rnd() * 0.3; daftarAkar.push({ x: -PANJANG / 2 + rnd() * PANJANG, y: h / 2, z, s: [1, h, 1], rx: (rnd() - 0.5) * 0.3, rz: (rnd() - 0.5) * 0.3 }) }
  const akarNapas = taburan(new THREE.ConeGeometry(0.02, 1, 6), bahan('#6E5E4A', { kasar: 0.9 }), daftarAkar)
  // daun bakau gugur kekuningan
  const daftarDaun = Array.from({ length: 40 }, () => { let z = -2.5 + rnd() * 4.8; if (Math.abs(z) < 0.8) z += 1.6 * Math.sign(z || 1); return { x: -PANJANG / 2 + rnd() * PANJANG, y: 0.01, z, s: [0.09, 0.008, 0.04], ry: rnd() * TAU } })
  const daunGugur = taburan(new THREE.SphereGeometry(1, 10, 6), bahan('#C8A23A', { kasar: 0.7 }), daftarDaun)
  // pohon bakau (Rhizophora): batang, akar tunjang melengkung ke lumpur, tajuk hijau tua
  const mKayu = bahan('#6A5440', { kasar: 0.9 }), mTajuk = [bahan('#2E5E2A', { kasar: 0.9 }), bahan('#3A6E32', { kasar: 0.9 })]
  const pohon = (q, s = 1) => {
    const akar = Array.from({ length: 9 }, (_, j) => {
      const a = (j / 9) * TAU + q() * 0.4, rr = (0.7 + q() * 0.5) * s, h0 = (0.9 + q() * 0.5) * s
      const kurva = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, h0, 0), new THREE.Vector3(cos(a) * rr * 0.75, h0 * 0.95, sin(a) * rr * 0.75), new THREE.Vector3(cos(a) * rr, -0.05, sin(a) * rr))
      return new THREE.Mesh(new THREE.TubeGeometry(kurva, 10, 0.035 * s, 6))
    })
    const akarM = gabung(akar, mKayu)
    return grup(akarM, tabung(0.09 * s, 0.12 * s, 3.2 * s, mKayu, [0, 2.4 * s, 0], null, 10), ...Array.from({ length: 4 }, (_, j) => bulat((0.8 + q() * 0.4) * s, mTajuk[j % 2], [(j - 1.5) * 0.6 * s, (3.9 + q() * 0.5) * s, (q() - 0.5) * 0.6 * s], [1.2, 0.7, 1.1])))
  }
  const pohonDekat = arus(sebar(6, (q) => pohon(q, 1), { zMin: -4.2, zMax: -3.0, rnd }), 0.85)
  const pohonJauh = arus(sebar(8, (q) => pohon(q, 1.5), { zMin: -9, zMax: -6.5, rnd }), 0.55)
  // air pasang di belakang dengan buih kecil yang maju-mundur
  const pasang = air(PANJANG + 4, 8, '#6E7C62', [0, 0.02, -6.4], { kuat: 0.025, op: 0.92 })
  const mBuih = bahan('#E8EEE4', { buram: 0.7 })
  const buih = arus(Array.from({ length: 12 }, (_, i) => { const b = bulat(0.1, mBuih, [-PANJANG / 2 + i * 1.5, 0.02, -2.45], [3, 0.15, 0.5]); b.castShadow = false; return b }))
  return {
    grup: grup(lumpur.m, genangan.g, akarNapas.m, daunGugur.m, pohonDekat.g, pohonJauh.g, pasang.m, buih.g, bayangan(2.2, 0.3)),
    latar: '#CADBD0',
    tick: (t) => {
      const d = r.geser(t)
      lumpur.tick(d); genangan.tick(d); akarNapas.tick(d); daunGugur.tick(d); pohonDekat.tick(d); pohonJauh.tick(d); pasang.tick(t, d * 0.8)
      buih.tick(d + sin(t * 0.8) * 0.15); buih.g.children.forEach((b, i) => { b.position.z = -2.45 + sin(t * 0.8 + i) * 0.12 })
    },
  }
}

/* ======================= UDANG (udang laut) =======================
   Badan bersegmen tembus cahaya kelabu-kebiruan berbintik kromatofor, karapas dengan rostrum bergerigi ke depan,
   mata hitam bertangkai, sepasang antena sangat panjang menjulur ke belakang, antenula pendek dan sisik antena,
   lima pasang kaki jalan tipis, lima pasang kaki renang (pleopod) di bawah perut yang berdenyut bergelombang dari
   belakang ke depan, kipas ekor (telson dan uropod) bertepi merah-biru. Perilaku: berjalan pelan di pasir sambil
   kaki renang berdenyut dan antena menyapu, berhenti mengais pasir dengan kaki depan, lalu tiba-tiba mengibas
   perut ke bawah sehingga melesat mundur dan naik (refleks kabur), melayang turun, lalu berenang maju dengan kaki
   renang dan turun lagi ke dasar. */
const UD = { periode: 12, vmaks: 0.3, D: 1.24 }
const kecUdang = (c) => jendela(c, 0.3, 0.8, 4.4, 4.9) * 0.55 - jendela(c, 7.45, 7.5, 7.65, 7.95) * 9 - jendela(c, 7.6, 7.9, 8.6, 9.3) * 0.5 + jendela(c, 9.6, 10.0, 11.3, 11.8) * 1.2
// lengkung perut (0 lurus, 1 tertekuk penuh ke bawah) dan ketinggian badan dari dasar
const lengkungU = (c) => jendela(c, 7.42, 7.5, 7.62, 8.4) + sin(c * 0.9) * 0.03
const tinggiU = (c) => { const naik = c > 7.48 && c < 9.4 ? sin((PI / 2) * Math.min(1, (c - 7.48) / 0.45)) * (1 - halus((c - 7.95) / 1.45)) * 0.34 : 0; return naik + jendela(c, 9.4, 9.9, 11.3, 11.95) * 0.1 }
function tulangUdang(lengkung) {
  // dari depan karapas ke ujung telson (lalu dibalik jadi belakang -> depan untuk loft)
  const p = [[0.37, 0.165], [0.26, 0.18], [0.13, 0.185], [0.02, 0.18]]
  let x = 0.02, y = 0.18, a = PI - 0.1
  const sendi = []
  for (let i = 0; i < 7; i++) {
    a += (i < 2 ? 0.05 : 0.13) + lengkung * 0.5
    const L = i < 6 ? 0.085 : 0.05
    x += cos(a) * L; y += sin(a) * L
    p.push([x, y]); sendi.push([x, y, a])
  }
  return { pts: p.reverse().map(([px, py]) => [px, py, 0]), sendi }
}
function udang(jarak, kec) {
  const sambung = [0.06, 0.145, 0.23, 0.315, 0.4, 0.485, 0.57].map((d) => d / 0.93)
  const warnaU = (u, d) => {
    let c = aduk3('#DCD8D0', '#98AAB0', halus((d.y + 0.1) / 0.8)) // tembus pucat, punggung kelabu kebiruan
    const bintik = derau(u * 70, d.z * 11 + d.y * 7)
    if (bintik > 0.62) c = aduk3(c, '#A84A30', Math.min(0.8, (bintik - 0.62) * 3)) // kromatofor
    if (u < 0.62 && d.y > 0.88) c = aduk3(c, '#6A5A50', 0.7) // saluran cerna di punggung perut
    if (u > 0.7 && u < 0.9 && d.y < 0.3 && d.y > -0.5) c = aduk3(c, '#C89A6A', 0.35 * jendela(u, 0.7, 0.75, 0.85, 0.9)) // hati di dalam karapas
    for (const s of sambung) c = aduk3(c, '#6E7C80', Math.exp(-(((u - s) / 0.012) ** 2)) * 0.75)
    if (u < 0.08) c = aduk3(c, '#D07A5A', halus((0.08 - u) / 0.06) * 0.6)
    return c
  }
  let lk = 0
  const awal = tulangUdang(0)
  const mBadan = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.88, sheen: 0.6, sheenColor: new THREE.Color('#CFEFF8'), sheenRoughness: 0.4 })
  const badanM = loft(awal.pts, [[0, 0.012, 0.014], [0.06, 0.022, 0.034], [0.15, 0.032, 0.05], [0.35, 0.045, 0.068], [0.55, 0.052, 0.079], [0.63, 0.058, 0.088, 0.004], [0.8, 0.062, 0.09, 0.006], [0.95, 0.045, 0.07], [1, 0.028, 0.044]],
    mBadan, { ring: 72, seg: 18, warna: warnaU, geser: (u) => { let g = 0; for (const s of sambung) g -= 0.07 * Math.exp(-(((u - s) / 0.009) ** 2)); return g } })
  badanM.frustumCulled = false
  const mBening = new THREE.MeshPhysicalMaterial({ color: '#E8DCD4', roughness: 0.25, clearcoat: 1, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
  const mMerah = new THREE.MeshPhysicalMaterial({ color: '#D8907A', roughness: 0.3, clearcoat: 0.8, transparent: true, opacity: 0.85 })
  // rostrum bergerigi
  const rostrum = loft([[0.355, 0.185, 0], [0.43, 0.197, 0], [0.52, 0.215, 0]], [[0, 0.007, 0.022], [0.5, 0.005, 0.013], [1, 0.001, 0.002]], mBening, { ring: 14, seg: 8 })
  const gigiR = Array.from({ length: 7 }, (_, i) => kerucut(0.004, 0.016, mBening, [0.37 + i * 0.022, 0.2 + i * 0.0025 + 0.01, 0], [0, 0, -0.5], 4))
  // mata bertangkai
  const mMata = new THREE.MeshPhysicalMaterial({ color: '#0C0C0E', roughness: 0.1, clearcoat: 1 })
  const mata = [1, -1].map((s) => grup(tungkai(0.04, 0.011, 0.012, mBening, 8), bulat(0.026, mMata, [0, -0.048, 0]), bulat(0.006, bahan('#FFFFFF', { sinar: '#FFFFFF', kuat: 0.9 }), [0.012, -0.05, 0.016])))
  mata.forEach((m, k) => { const s = k ? -1 : 1; m.position.set(0.335, 0.19, s * 0.028); m.rotation.set(s * -2.1, 0, -1.0) })
  // antena panjang (sapuan ke belakang di sisi badan), antenula pendek, sisik antena
  const mAntena = new THREE.MeshStandardMaterial({ color: '#C8644C', roughness: 0.4, transparent: true, opacity: 0.9 })
  const sungut = (titik, r) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((q) => new THREE.Vector3(...q))), 48, r, 5), mAntena)
  const antena = [1, -1].map((s) => poros([0.36, 0.165, s * 0.03], sungut([[0, 0, 0], [0.08, 0.03, s * 0.05], [0.1, 0.1, s * 0.13], [-0.05, 0.16, s * 0.21], [-0.35, 0.17, s * 0.26], [-0.65, 0.14, s * 0.29], [-0.93, 0.1, s * 0.29]], 0.005)))
  const antenula = [1, -1].flatMap((s) => [0, 1].map((j) => poros([0.37, 0.175, s * 0.015], sungut([[0, 0, 0], [0.07, 0.015 + j * 0.02, s * (0.015 + j * 0.01)], [0.15, 0.03 + j * 0.05, s * (0.03 + j * 0.03)]], 0.0028))))
  const sisik = [1, -1].map((s) => { const m = bulat(1, mBening, [0.42, 0.16, s * 0.045], [0.07, 0.006, 0.018]); m.rotation.y = -s * 0.15; return m })
  // kaki jalan (pereiopod)
  const mKaki = new THREE.MeshPhysicalMaterial({ color: '#D8A898', roughness: 0.3, clearcoat: 0.6, transparent: true, opacity: 0.85 })
  const kaki = [0.3, 0.24, 0.18, 0.12, 0.065].flatMap((x, i) => [1, -1].map((s) => ({ kk: kaki3d(0.1 + i * 0.006, 0.11 + i * 0.008, [0.007, 0.005, 0.003], mKaki), x, i, s, f0: (i % 2) * 0.5 + (s > 0 ? 0 : 0.25) })))
  // kaki renang (pleopod): dayung pipih berbulu di bawah ruas perut 1-5
  const geoPleo = new THREE.SphereGeometry(1, 12, 8); geoPleo.translate(0, -1, 0)
  const pleopod = [1, 2, 3, 4, 5].flatMap((j) => [1, -1].map((s) => { const m = mesh(geoPleo, mKaki); m.scale.set(0.016, 0.04, 0.014); return { m, j, s } }))
  // kipas ekor: telson runcing di tengah, uropod pipih bertepi merah-biru
  const bilah = (tepi) => {
    const geo = new THREE.SphereGeometry(1, 20, 10), p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color()
    for (let i = 0; i < p.count; i++) { const x = (1 - p.getX(i)) / 2; c.set('#E4E2DC'); if (tepi) { c.lerp(_cGelap.set('#C84A34'), halus((x - 0.55) / 0.2)); c.lerp(_cGelap.set('#2E5EC0'), halus((x - 0.82) / 0.12)) } else c.lerp(_cGelap.set('#C8705A'), halus((x - 0.6) / 0.3)); col.set([c.r, c.g, c.b], i * 3) }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.translate(-1, 0, 0)
    return geo
  }
  const mEkor = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 1, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  const ekor = new THREE.Group(), gTelson = bilah(false), gUro = bilah(true)
  const telson = mesh(gTelson, mEkor); telson.scale.set(0.065, 0.009, 0.016)
  const uropod = [-1.6, -0.6, 0.6, 1.6].map((q) => { const m = mesh(gUro, mEkor); m.scale.set(0.1, 0.007, 0.03); m.position.z = Math.sign(q) * 0.012; m.userData.q = q; return m })
  ekor.add(telson, ...uropod)
  const badan = grup(badanM, rostrum, ...gigiR, ...mata, ...antena, ...antenula, ...sisik, ...pleopod.map((p) => p.m), ekor)
  const semua = grup(badan, ...kaki.map((k) => k.kk.grup))
  const g = grup(semua, pembatas([-0.62, 0, -0.3], [0.62, 0.46, 0.3]))
  const L = 0.07, tapak = 0.6
  return hidup(g, (t) => {
    const c = t % UD.periode, v = kec(c)
    lk = lengkungU(c)
    const alt = tinggiU(c), renang = halus(alt / 0.06)
    const tb = tulangUdang(lk)
    badanM.userData.bentuk(tb.pts)
    const ais = jendela(c, 5.0, 5.3, 6.9, 7.2), waspada = jendela(c, 7.0, 7.15, 7.35, 7.45)
    semua.position.y = alt + sin(t * 1.3) * 0.004
    badan.rotation.z = -ais * 0.12 + lk * 0.25 - jendela(c, 9.4, 9.8, 10.4, 11.0) * 0.06 + jendela(c, 11.0, 11.5, 11.7, 11.95) * 0.06
    // kipas ekor di ujung perut, mengembang saat mengibas
    const [tx, ty, ta] = tb.sendi[6]
    ekor.position.set(tx, ty, 0); ekor.rotation.z = ta - PI
    const kipas = 0.35 + lk * 0.75 + renang * 0.15
    uropod.forEach((m) => { m.rotation.y = m.userData.q * 0.22 * kipas })
    // kaki renang: gelombang dari belakang ke depan, kuat saat berenang
    const kuat = 0.3 + renang * 0.7 + v * 0.3
    pleopod.forEach(({ m, j, s }) => { const [px, py, pa] = tb.sendi[j - 1]; m.position.set(px + 0.03, py - 0.055, s * 0.022); m.rotation.set(s * 0.15, 0, pa - PI + 0.35 + sin(t * 11 - j * 1.1) * 0.55 * kuat - lk * 1.0) })
    // antena menyapu; waspada: berkedut
    antena.forEach((a, k) => { const s = k ? -1 : 1; a.rotation.set(s * (sin(t * 0.8 + k) * 0.08 + waspada * sin(t * 40) * 0.05), s * (0.05 + sin(t * 0.55 + k * 2) * 0.08), sin(t * 0.7 + k) * 0.05 - lk * 0.2) })
    antenula.forEach((a, k) => { a.rotation.set(0, sin(t * 3 + k) * 0.25, sin(t * 2.3 + k * 1.7) * 0.2) })
    mata.forEach((m, k) => { m.rotation.z = -1.0 + sin(t * 0.5 + k) * 0.08 })
    // kaki jalan: menapak di pasir saat berjalan, mengais saat makan, terlipat rapat saat melayang
    const fase = (jarak(t) * tapak) / L
    for (const { kk, x, i, s, f0 } of kaki) {
      const H = [x, 0.13, s * 0.022]
      const f = langkah(fase + f0, L, 0.03 * Math.min(1, Math.abs(v) * 4), tapak)
      const garuk = i < 2 ? ais * (0.5 + 0.5 * sin(t * 7 + i * 2 + s)) : 0
      const dasarF = [x + 0.03 - i * 0.012 + f.x + garuk * 0.04, -semua.position.y + 0.004 + f.y + garuk * 0.05, s * (0.11 + i * 0.008)]
      const lipat = [x - 0.03, 0.07, s * 0.05]
      kk.atur(H, dasarF.map((q, n) => campur(q, lipat[n], renang)), [0, 1, s * 0.5])
    }
  })
}
// dasar laut berpasir: pasir beriak, kaustik, berkas cahaya, padang lamun bergoyang, batu berlumut, kerang, partikel melayang
function dasarPasir(r) {
  const rnd = acak('dasarPasir')
  const pasir = hamparan((x, w, h) => { x.fillStyle = '#C4B48C'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(140,120,84,0.55)'; x.lineWidth = 3; for (let i = 0; i < 12; i++) { x.beginPath(); for (let k = 0; k <= 16; k++) x.lineTo((k / 16) * w, (i / 12) * h + sin(k * 0.9 + i) * 5); x.stroke() } const q = acak('pasirU'); for (let i = 0; i < 500; i++) { const v = 150 + Math.floor(q() * 90); x.fillStyle = `rgb(${v},${v - 12},${v - 40})`; x.fillRect(q() * w, q() * h, 2, 2) } }, new THREE.MeshStandardMaterial({ roughness: 1 }), { lebar: 30, z: -8, ulang: 7 })
  // kaustik: jaring cahaya bergoyang di pasir
  const tK = kanvas(256, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.filter = 'blur(1.5px)'; x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 2; const q = acak('kaustikU'); for (let i = 0; i < 28; i++) { const cx = q() * w, cy = q() * h, rr = 16 + q() * 24; x.beginPath(); for (let k = 0; k <= 7; k++) { const a = (k / 7) * TAU, s = rr * (0.75 + 0.25 * sin(a * 3 + i)); x.lineTo(cx + cos(a) * s, cy + sin(a) * s) } x.stroke() } })
  tK.wrapS = tK.wrapT = THREE.RepeatWrapping; tK.repeat.set(5, 4)
  const kaustik = new THREE.Mesh(new THREE.PlaneGeometry(PANJANG, 14), new THREE.MeshBasicMaterial({ map: tK, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false }))
  kaustik.rotation.x = -PI / 2; kaustik.position.set(0, 0.008, -4)
  // berkas cahaya miring dari permukaan
  const tB = kanvas(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); const g2 = x.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g2; x.fillRect(0, 0, w, h) })
  const mB = new THREE.MeshBasicMaterial({ map: tB, color: '#DFF6FF', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })
  const berkas = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8 + rnd() * 0.8, 8), mB); m.position.set(-5 + i * 2 + rnd(), 3.5, -1.5 - rnd() * 3); m.rotation.z = 0.3; m.userData.f = rnd() * 6; return m })
  // lamun: helai pita hijau bergoyang
  const mLamun = [bahan('#4E8A3A', { kasar: 0.7, sisi: true }), bahan('#6A9A3E', { kasar: 0.7, sisi: true })]
  const helaiLamun = []
  const rumpun = (q) => grup(...Array.from({ length: 5 }, (_, j) => {
    const h = 0.5 + q() * 0.6, lb = 0.035 + q() * 0.02
    const geo = new THREE.PlaneGeometry(lb, h, 1, 6); geo.translate(0, h / 2, 0)
    const gp = geo.attributes.position, bengkok = (q() - 0.5) * 0.5
    for (let n = 0; n < gp.count; n++) { const y = gp.getY(n) / h; gp.setX(n, gp.getX(n) * (1 - y * 0.5) + bengkok * y * y); gp.setZ(n, -0.08 * y * y) }
    geo.computeVertexNormals()
    const m = new THREE.Mesh(geo, mLamun[j % 2]); m.position.set((q() - 0.5) * 0.25, 0, (q() - 0.5) * 0.25); m.rotation.y = q() * TAU; m.userData.f = q() * 6; m.castShadow = true
    helaiLamun.push(m); return m
  }))
  const lamun = arus(sebar(22, rumpun, { zMin: -3.5, zMax: 2.0, hindar: 0.75, rnd }))
  // batu berlumut, kerang, bintang laut kecil
  const mBatu = [bahan('#7E766A', { kasar: 0.9 }), bahan('#6A6E5E', { kasar: 0.9 })]
  const batu = (q, i) => { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + q() * 0.25, 1), mBatu[i % 2]); b.scale.set(1.3, 0.6 + q() * 0.3, 1); b.position.y = 0.05; b.castShadow = true; b.receiveShadow = true; return grup(b, ...(i % 2 ? [] : [bulat(0.1, bahan('#5E8A3A', { kasar: 1 }), [0.05, 0.16, 0], [1.4, 0.3, 1])])) }
  const mKerang = bahan('#EADBC8', { kasar: 0.6 })
  const kerang = (q) => grup(...Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 6, 0, TAU, 0, PI / 2), mKerang); m.scale.set(1, 0.4, 1.1); m.position.set((q() - 0.5) * 0.4, 0, (q() - 0.5) * 0.4); return m }))
  const hias = arus(sebar(14, (q, i) => (i % 3 === 0 ? kerang(q) : batu(q, i)), { zMin: -3.8, zMax: 2.2, hindar: 0.8, rnd }))
  const latarBatu = arus(sebar(8, (q, i) => { const b = batu(q, i); b.scale.setScalar(2.5 + q() * 1.5); return b }, { zMin: -9, zMax: -6, rnd }), 0.6)
  // partikel melayang (salju laut)
  const NP = 220, posP = new Float32Array(NP * 3)
  for (let i = 0; i < NP; i++) posP.set([(rnd() - 0.5) * 10, rnd() * 3.2, -4 + rnd() * 6.5], i * 3)
  const gP = new THREE.BufferGeometry(); gP.setAttribute('position', new THREE.BufferAttribute(posP, 3))
  const partikel = new THREE.Points(gP, new THREE.PointsMaterial({ color: '#F2FAF6', size: 0.025, transparent: true, opacity: 0.7, depthWrite: false }))
  // gelembung kecil naik
  const mGel = bahan('#E8F8FF', { kaca: 0.45 })
  const gelembung = Array.from({ length: 10 }, () => { const m = bulat(0.02 + rnd() * 0.025, mGel, [(rnd() - 0.5) * 5, rnd() * 3, -1 - rnd() * 2]); m.castShadow = false; return m })
  let dLalu = 0
  return {
    grup: grup(pasir.m, kaustik, ...berkas, lamun.g, hias.g, latarBatu.g, partikel, ...gelembung, bayangan(1.8, 0.28)),
    latar: '#2F7F92',
    tick: (t, dt) => {
      const d = r.geser(t), dd = d - dLalu
      dLalu = d
      pasir.tick(d); lamun.tick(d); hias.tick(d); latarBatu.tick(d)
      tK.offset.set(d / (PANJANG / 5) + sin(t * 0.5) * 0.02, t * 0.015)
      berkas.forEach((m) => { m.rotation.z = 0.3 + sin(t * 0.3 + m.userData.f) * 0.04 })
      for (const m of helaiLamun) { m.rotation.z = sin(t * 1.1 + m.userData.f) * 0.22; m.rotation.x = sin(t * 0.8 + m.userData.f) * 0.12 }
      const p = gP.attributes.position
      for (let i = 0; i < NP; i++) {
        let x = p.getX(i) - dd * 0.9 + sin(t * 0.4 + i) * 0.0015, y = p.getY(i) - (dt ?? 0) * 0.03
        if (x < -5) x += 10; if (x > 5) x -= 10; if (y < 0) y += 3.2
        p.setXY(i, x, y)
      }
      p.needsUpdate = true
      gelembung.forEach((m, i) => { m.position.y += (dt ?? 0) * (0.3 + (i % 3) * 0.1); m.position.x += sin(t * 2.5 + i) * 0.002; if (m.position.y > 3.2) m.position.y = 0.1 })
    },
  }
}

const laju = (kec, periode, vmaks, D) => { const j = tempuh((t) => kec(t % periode) * vmaks, periode); return { j, geser: (t) => j(t) * (2 / D) } }
const LK = laju(kecKepiting, KP.periode, KP.vmaks, KP.D), LU = laju(kecUdang, UD.periode, UD.vmaks, UD.D)

export const RESEP_LAIN6 = {
  siput: R(siput, daunBasah, { geser: (t) => SP.v * t * (2 / SP.D), kamera: 'serong', jarak: 0.95, ...kabut('#CFE2CA', 7, 22) }),
  kepiting: R(() => kepiting(LK.j, kecKepiting), lumpurBakau, { geser: LK.geser, kamera: 'serong', jarak: 1.0, ...kabut('#CADBD0', 7, 22) }),
  udang: R(() => udang(LU.j, kecUdang), dasarPasir, { geser: LU.geser, kamera: 'serong', jarak: 0.95, ...kabut('#2F7F92', 2.5, 12) }),
}
