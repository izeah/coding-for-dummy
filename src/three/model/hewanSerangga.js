import { THREE, bahan, grup, poros, TAU, acak, kanvas } from './alat.js'
import { loft, aduk, tungkai, gabung, pembatas, halus, jendela, hidup, mesh, bulat, tempuh, langkah, kaki3d, campur } from './loftLain.js'

/* Resep 3D serangga dan kalajengking revisi 22 Des malam: semut, kumbang, kepik, jangkrik, kupu-kupu, kalajengking.
   Bentuk, pola, dan gerak meniru hewan aslinya (riset singkat di komentar tiap hewan), habitat dibuat dekat (makro):
   butir tanah, helai rumput, dan daun berukuran besar di sekitar hewan.
   Semua model dibuat dengan kotak pembatas bersisi terpanjang 2, berpusat di asal, alas y = 0, menghadap +X,
   jadi satuan model sama dengan satuan panggung (Model3D tidak mengubah skalanya) dan jarak tempuh = pergeseran tanah. */

const sin = Math.sin, cos = Math.cos, PI = Math.PI, abs = Math.abs
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

// bahan kitin mengkilap (lapisan bening di atas warna dasar)
const kilap = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: o.kasar ?? 0.32, clearcoat: o.lapis ?? 1, clearcoatRoughness: o.kl ?? 0.12, map: o.peta ?? null, side: o.sisi ? THREE.DoubleSide : THREE.FrontSide, vertexColors: !!o.titik })

// arahkan objek (yang memanjang ke -Y lokal, seperti tungkai) ke arah (x, y, z) dalam ruang induk dari induknya
const _a = new THREE.Vector3(), _bawah = new THREE.Vector3(0, -1, 0), _q = new THREE.Quaternion()
function arah(o, x, y, z, induk) { _a.set(x, y, z).normalize(); o.quaternion.setFromUnitVectors(_bawah, _a); if (induk) o.quaternion.premultiply(_q.copy(induk.quaternion).invert()) }

/* kaki serangga: paha + betis (IK 3D) dan tarsus yang rebah ke tanah ke arah luar.
   h: pangkal (koksa) di badan, kaki menapak di (fx, fz); sudut alpha = arah tarsus dari +X ke sisi s. */
function kakiSerangga({ a, b, r, tar, mat, matT, h, f, s, alpha, f0, kutub, angkat = 0.08, rTar }) {
  const kk = kaki3d(a, b, r, mat)
  const tp = new THREE.Group(), tm = tungkai(tar, rTar ?? r[2], (rTar ?? r[2]) * 0.55, matT ?? mat, 6)
  tm.rotation.x = -(PI / 2 - 0.28); tp.add(tm); tp.rotation.y = Math.atan2(cos(alpha), s * sin(alpha))
  kk.ujung.add(tp)
  return { kk, h, f, s, f0, kutub: kutub ?? [0, 1, s * 0.25], angkat, tinggi: tar * sin(0.28) }
}
// gerakkan kaki: fase berjalan (jarak × tapak / L), dy = naik-turun badan, kaki menapak tetap di tanah
function atasKaki(kaki, fase, L, tapak, v, dy = 0, ekstra) {
  for (const k of kaki) {
    const st = langkah(fase + k.f0, L, k.angkat * Math.min(1, v * 3), tapak)
    const e = ekstra?.(k) ?? [0, 0, 0]
    k.kk.atur([k.h[0], k.h[1] + dy, k.h[2]], [k.f[0] + st.x * Math.min(1, v * 4) + e[0], k.tinggi + st.y + e[1], k.f[1] + e[2]], k.kutub)
  }
}

const R = (buat, habitat, p = {}) => ({ buat, panggung: 'lain', tempat: 'serangga', tempatLain: habitat, ...p })
// kabut senada latar supaya kejauhan memudar (kesan lensa makro); cahaya bisa diwarnai (senja)
const kabut = (warna, dekat, jauh, o = {}) => (ctx) => {
  ctx.scene.fog = new THREE.Fog(warna, dekat, jauh)
  if (o.env != null) ctx.scene.environmentIntensity = o.env
  ctx.scene.traverse((x) => {
    if (x.isDirectionalLight && o.matahari) { x.color.set(o.matahari); x.intensity = o.kuat ?? x.intensity; if (o.posisi) x.position.set(...o.posisi) }
    if (x.isHemisphereLight && o.langit) { x.color.set(o.langit); x.groundColor.set(o.bumi ?? '#3A3020'); x.intensity = o.kuatLangit ?? x.intensity }
  })
}

/* ======================= alat habitat ======================= */
// tanah lebar bertekstur; teksturnya digeser sejauh d supaya tanah lewat di bawah kaki
function tanahGeser(gambar, { panjang = 40, lebar = 26, ulang = [8, 5.2], warna = '#FFFFFF', kasar = 1, timbul = 0, z = -7, y = 0 } = {}) {
  const tex = kanvas(512, 512, gambar); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(...ulang)
  const mat = new THREE.MeshStandardMaterial({ color: warna, map: tex, roughness: kasar })
  if (timbul) { mat.bumpMap = tex; mat.bumpScale = timbul }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(panjang, lebar), mat); m.rotation.x = -PI / 2; m.position.set(0, y, z); m.receiveShadow = true
  const satuan = panjang / ulang[0]
  return { m, tick: (d) => { tex.offset.x = d / satuan } }
}
// isi selebar L (x di -L/2..L/2) diulang dua salinan yang bergeser ke -X sejauh d × faktor, bersambung tanpa celah
function ulangGeser(isi, L, faktor = 1) {
  const b = isi.clone(); const g = grup(isi, b)
  return { g, tick: (d) => { const m = (((d * faktor) % L) + L) % L; isi.position.x = -m; b.position.x = L - m } }
}
// banyak benda kecil sejenis dalam satu InstancedMesh; atur(i, o, rnd) mengisi posisi/putar/skala, warna(i) opsional
const _o = new THREE.Object3D(), _w = new THREE.Color()
function tebar(geo, mat, n, atur, warna, { bayang = true } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, n)
  for (let i = 0; i < n; i++) {
    _o.position.set(0, 0, 0); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, 1)
    atur(i, _o); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix)
    if (warna) im.setColorAt(i, _w.set(warna(i)))
  }
  im.castShadow = bayang; im.receiveShadow = true
  return im
}
// kubah langit bergradasi (atas ke bawah); tidak terkena kabut
function kubah(stop, r = 44) {
  const tex = kanvas(4, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); stop.forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.fillRect(0, 0, w, h) })
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }))
  m.renderOrder = -1
  return m
}
// daun: bidang bertekstur (bentuk daun dari alpha) yang dilengkungkan: tepi menggulung, ujung melengkung
function daunGeo(pj, lb, { gulung = 0.12, lengkung = 0.1, kerut = 0, seg = [14, 6] } = {}) {
  const g = new THREE.PlaneGeometry(pj, lb, ...seg); g.rotateX(-PI / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (pj / 2), z = p.getZ(i) / (lb / 2)
    p.setY(i, gulung * lb * z * z + lengkung * pj * (x * x * 0.6 + x * 0.2) + kerut * sin(x * 9 + z * 3) * lb * 0.05)
  }
  g.computeVertexNormals()
  return g
}
const cacheDaun = new Map()
// tekstur daun: helaian (ujung meruncing ke +x), ibu tulang, tulang cabang; kering = cokelat berbercak
function teksDaun(nama, { dasar, tepi, urat, bercak = 0, lubang = 0, bentuk = 0.5 }) {
  if (!cacheDaun.has(nama)) cacheDaun.set(nama, kanvas(256, 128, (x, w, h) => {
    const rnd = acak(nama)
    x.clearRect(0, 0, w, h)
    const garis = () => { x.beginPath(); x.moveTo(2, h / 2); x.bezierCurveTo(w * 0.25, h * (0.5 - bentuk), w * 0.7, h * (0.5 - bentuk * 0.8), w - 2, h / 2); x.bezierCurveTo(w * 0.7, h * (0.5 + bentuk * 0.8), w * 0.25, h * (0.5 + bentuk), 2, h / 2); x.closePath() }
    const gr = x.createRadialGradient(w * 0.45, h / 2, 4, w * 0.45, h / 2, w * 0.55); gr.addColorStop(0, dasar); gr.addColorStop(1, tepi)
    garis(); x.fillStyle = gr; x.fill()
    x.save(); garis(); x.clip()
    for (let i = 0; i < bercak; i++) { x.fillStyle = `rgba(${60 + rnd() * 50},${35 + rnd() * 25},15,${0.25 + rnd() * 0.35})`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 12, 2 + rnd() * 8, rnd() * 3, 0, TAU); x.fill() }
    x.strokeStyle = urat; x.lineWidth = 3; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke()
    x.lineWidth = 1.4
    for (let i = 1; i < 9; i++) for (const s of [1, -1]) { const x0 = i * w * 0.1; x.beginPath(); x.moveTo(x0, h / 2); x.quadraticCurveTo(x0 + w * 0.06, h / 2 - s * h * 0.18, x0 + w * 0.11, h / 2 - s * h * 0.42); x.stroke() }
    x.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < lubang; i++) { x.beginPath(); x.ellipse(w * (0.2 + rnd() * 0.6), h * (0.3 + rnd() * 0.4), 2 + rnd() * 6, 2 + rnd() * 4, 0, 0, TAU); x.fill() }
    x.restore()
  }))
  return cacheDaun.get(nama)
}
const bahanDaun = (tex, o = {}) => new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: o.kasar ?? 0.75, color: o.warna ?? '#FFFFFF' })
// batu tak beraturan (ikosahedron diacak)
function batuGeo(seed, detail = 1, acakan = 0.28) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, rnd = acak(seed), peta = new Map()
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`
    if (!peta.has(k)) peta.set(k, 1 + (rnd() - 0.5) * acakan * 2)
    const f = peta.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f)
  }
  g.computeVertexNormals()
  return g
}
// tekstur kulit kayu / tanah: titik dan goresan acak
const bintikTanah = (dasar, warna, n, seed, r = [1, 4]) => (x, w, h) => {
  x.fillStyle = dasar; x.fillRect(0, 0, w, h)
  const rnd = acak(seed)
  for (let i = 0; i < n; i++) { x.fillStyle = warna[Math.floor(rnd() * warna.length)]; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, r[0] + rnd() * (r[1] - r[0]), r[0] + rnd() * (r[1] - r[0]) * 0.7, rnd() * 3, 0, TAU); x.fill() }
}
// kulit kayu: bintik serat halus, lalu alur memanjang (searah u) bergelombang yang bersambung di tepi kanvas
const teksKulitKayu = (dasar, garis, seed) => (x, w, h) => {
  x.fillStyle = dasar; x.fillRect(0, 0, w, h)
  const rnd = acak(seed)
  for (let i = 0; i < 1400; i++) { x.fillStyle = garis[Math.floor(rnd() * garis.length)]; x.globalAlpha = 0.15 + rnd() * 0.25; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 10, 1 + rnd() * 2) }
  for (let i = 0; i < 26; i++) {
    const y0 = rnd() * h, a = 1 + rnd() * 3, f = 1 + Math.floor(rnd() * 3), ph = rnd() * TAU
    x.strokeStyle = garis[2] ?? garis[0]; x.globalAlpha = 0.5 + rnd() * 0.4; x.lineWidth = 0.8 + rnd() * 2.5
    x.beginPath(); for (let k = 0; k <= 32; k++) { const u = (k / 32) * w, y = y0 + sin((k / 32) * TAU * f + ph) * a; k ? x.lineTo(u, y) : x.moveTo(u, y) } x.stroke()
  }
  x.globalAlpha = 1
}

/* ======================= SEMUT (semut rangrang, Oecophylla smaragdina) =======================
   Pekerja oranye kemerahan: kepala besar dengan sepasang rahang panjang bergerigi, mata majemuk hitam, antena siku
   (skapus panjang lalu funikulus beruas yang menekuk ke bawah), dada ramping memanjang, satu ruas pinggang (petiolus),
   perut (gaster) lonjong bergaris ruas agak kecokelatan, enam kaki panjang ramping. Jalan tripod: kaki depan dan
   belakang satu sisi bersama kaki tengah sisi lain. Antena terus mengetuk-ngetuk tanah. Beberapa semut berbaris
   di jalur yang sama, dua di antaranya menggigit remah putih. Panggung: tanah humus di dekat akar pohon, butir tanah,
   ranting, dan daun gugur yang besar (difoto dekat). */
const SEMUT = { v: 0.8, L: 0.3, tapak: 0.5 }
function semut({ bawa = false, seed = 0 } = {}) {
  const mTubuh = kilap('#9C3410', { kasar: 0.42, lapis: 0.6, kl: 0.3 })
  const mKaki = kilap('#A63E16', { kasar: 0.45, lapis: 0.4 })
  const mGaster = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 })
  // gaster: lonjong dengan garis tepi ruas (tergit) yang lebih gelap
  const gaster = loft([[-0.7, 0.25, 0], [-0.46, 0.3, 0], [-0.22, 0.33, 0]], [[0, 0.025, 0.025], [0.18, 0.13, 0.11], [0.5, 0.185, 0.155], [0.82, 0.14, 0.12], [1, 0.035, 0.035]], mGaster, {
    ring: 30, seg: 18, warna: (u, d) => { const garis = [0.3, 0.5, 0.68, 0.84].some((g) => abs(u - g) < 0.025); return aduk(aduk('#7E2E0E', '#B05A28', klem(-d.y * 0.6 + 0.3)), '#6A2A0C', garis ? 0.65 : 0) },
  })
  const petiolus = grup(bulat(0.04, mTubuh, [-0.17, 0.35, 0], [0.75, 1.35, 1]), mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), mTubuh, [-0.17, 0.33, 0]))
  petiolus.children[1].rotation.z = PI / 2
  // dada: ramping memanjang, tonjolan pronotum di depan dan propodeum di belakang
  const dada = loft([[-0.14, 0.34, 0], [0.0, 0.335, 0], [0.15, 0.355, 0], [0.3, 0.39, 0]], [[0, 0.03, 0.04], [0.14, 0.055, 0.065], [0.42, 0.036, 0.046], [0.72, 0.066, 0.07], [0.9, 0.07, 0.068], [1, 0.03, 0.035]], mTubuh, { ring: 30, seg: 14 })
  // kepala: agak segitiga (lebar di belakang), mata majemuk hitam besar, rahang bergerigi
  const kepala = new THREE.Group(); kepala.position.set(0.36, 0.4, 0)
  const tKepala = loft([[-0.02, 0, 0], [0.07, 0, 0], [0.17, -0.01, 0]], [[0, 0.04, 0.04], [0.25, 0.1, 0.078], [0.6, 0.092, 0.07], [0.9, 0.06, 0.05], [1, 0.03, 0.03]], mTubuh, { ring: 22, seg: 16 })
  const mMata = kilap('#100804', { kasar: 0.15 })
  kepala.add(tKepala, ...[1, -1].map((s) => bulat(0.034, mMata, [0.075, 0.025, s * 0.082], [1.1, 1.25, 0.6])), bulat(0.03, mTubuh, [0.16, 0.0, 0], [1, 0.6, 1.4]))
  const bRahang = new THREE.Shape()
  bRahang.moveTo(0, 0.03); bRahang.quadraticCurveTo(0.08, 0.05, 0.16, -0.012)
  ;[[0.14, -0.006], [0.134, 0.008], [0.118, 0.0], [0.108, 0.013], [0.092, 0.004], [0.08, 0.016], [0.062, 0.008], [0.04, 0.014], [0.015, 0.008], [0, 0]].forEach(([u, w]) => bRahang.lineTo(u, w))
  const gRahang = new THREE.ExtrudeGeometry(bRahang, { depth: 0.018, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 6 }); gRahang.rotateX(PI / 2)
  const mRahang = kilap('#9A4416', { kasar: 0.3, sisi: true })
  const rahang = [1, -1].map((s) => { const m = mesh(gRahang, mRahang); m.scale.z = s; const p = poros([0.16, -0.025, s * 0.04], m); p.userData.s = s; return p })
  kepala.add(...rahang)
  // antena siku: skapus panjang ke atas-depan, siku, funikulus 5 ruas melengkung ke bawah
  const mAntena = kilap('#8E3412', { kasar: 0.45, lapis: 0.4 })
  const antena = [1, -1].map((s) => {
    const skapus = new THREE.Group(); skapus.add(tungkai(0.24, 0.011, 0.014, mAntena, 6)); skapus.position.set(0.13, 0.035, s * 0.035)
    const ruas = []; let induk = skapus, pj = 0.24
    for (let i = 0; i < 5; i++) { const r = new THREE.Group(); r.position.y = -pj; r.add(tungkai(0.07, 0.012 + i * 0.0015, 0.013 + i * 0.0016, mAntena, 6)); induk.add(r); ruas.push(r); induk = r; pj = 0.07 }
    kepala.add(skapus)
    return { skapus, ruas, s }
  })
  // remah yang digigit (butir putih kekuningan tak beraturan)
  if (bawa) { const rm = mesh(batuGeo('remah' + seed, 1, 0.22), kilap('#F2E6C8', { kasar: 0.8, lapis: 0 }), [0.27, -0.02, 0], [0.1, 0.075, 0.085]); kepala.add(rm) }
  const kaki = [
    [0.22, 0.32, 0.04, 0.55, 0.36, 0.55, 0.28, 0.33, [0.2, 1, 0.3]],
    [0.08, 0.31, 0.04, 0.06, 0.52, 1.45, 0.3, 0.34, [0, 1, 0.25]],
    [-0.04, 0.32, 0.04, -0.48, 0.47, 2.4, 0.34, 0.42, [-0.25, 1, 0.25]],
  ].flatMap(([hx, hy, hz, fx, fz, al, a, b, kt], j) => [1, -1].map((s) => kakiSerangga({ a, b, r: [0.022, 0.016, 0.01], tar: 0.2, mat: mKaki, matT: mAntena, h: [hx, hy, s * hz], f: [fx, s * fz], s, alpha: al, f0: (j % 2 === 0) === (s > 0) ? 0 : 0.5, kutub: [kt[0], kt[1], s * kt[2]], angkat: 0.09 })))
  const badan = grup(gaster, petiolus, dada, kepala)
  const g = grup(badan, ...kaki.map((k) => k.kk.grup))
  const fase0 = seed * 0.37
  const tick = (t, d, v = 1) => {
    const fase = (d * SEMUT.tapak) / SEMUT.L + fase0
    const dy = abs(sin(fase * TAU)) * 0.006
    badan.position.y = dy; badan.rotation.y = sin(fase * TAU) * 0.035
    gaster.rotation.z = sin(fase * TAU * 2) * 0.01
    kepala.rotation.y = sin(t * 1.7 + seed) * 0.08; kepala.rotation.z = -0.06 + sin(t * 2.3 + seed) * 0.04
    rahang.forEach((r) => { r.rotation.y = r.userData.s * (bawa ? 0.05 : 0.12 + 0.12 * (0.5 + 0.5 * sin(t * 2.6 + seed))) })
    for (const { skapus, ruas, s } of antena) {
      const k = t * 5.2 + (s > 0 ? 0 : 1.9) + seed
      arah(skapus, 0.35 + sin(k * 0.5) * 0.12, 0.85, s * (0.5 + sin(k * 0.37) * 0.12))
      // funikulus menekuk ke depan-bawah lalu mengetuk tanah
      const ketuk = 0.5 + 0.5 * sin(k)
      ruas.forEach((r, i) => { r.rotation.set(0, 0, 0); arah(r, 1, i === 0 ? 0.9 - ketuk * 0.4 : -0.15 - ketuk * 0.25, s * (i === 0 ? 0.25 : 0.06), i === 0 ? skapus : null) })
      for (let i = 1; i < ruas.length; i++) { ruas[i].quaternion.identity(); ruas[i].rotateZ(-0.12 - ketuk * 0.1); ruas[i].rotateX(s * 0.03) }
    }
    atasKaki(kaki, fase, SEMUT.L, SEMUT.tapak, v, dy)
  }
  return { g, tick }
}
function buatSemut() {
  const s = semut()
  const g = grup(s.g, pembatas([-1, 0, -0.72], [1, 0.75, 0.72]))
  return hidup(g, (t) => s.tick(t, SEMUT.v * t))
}
// tanah humus dekat akar pohon: butir tanah, kerikil, ranting, daun gugur, kecambah, akar besar, pangkal batang di belakang
function habitatSemut(r) {
  const d = (t) => r.geser(t), L = 14, rnd = acak('semut-tanah')
  const t = tanahGeser(bintikTanah('#5E4432', ['#4A3424', '#6E5038', '#7A5A3E', '#3A281A', '#8A6A48'], 2600, 'humus', [1, 5]), { ulang: [12, 7.8], timbul: 2, kasar: 1 })
  const isi = new THREE.Group()
  // butir tanah dan kerikil kecil (sepadan dengan semut)
  isi.add(tebar(batuGeo('butir', 0, 0.35), bahan('#FFFFFF', { kasar: 1 }), 420, (i, o) => { const s = 0.012 + rnd() ** 2.5 * 0.09; o.position.set((rnd() - 0.5) * L, s * 0.4, -5 + rnd() * 7); o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); o.scale.set(s, s * (0.6 + rnd() * 0.5), s) }, () => ['#5A4030', '#6E523A', '#4A382A', '#7E6650', '#8A7A66'][Math.floor(rnd() * 5)]))
  // daun gugur kering: tiga jenis warna, menggulung di tepi
  const jenis = [['cokelat', '#9A6230', '#5E3418', '#4A2810', 6, 3], ['kuning', '#C8963E', '#8A5A22', '#6A4418', 3, 1], ['tua', '#6E4A2A', '#3E2814', '#2E1C0E', 8, 4]]
  jenis.forEach(([nm, dasar, tepi, urat, bercak, lubang], k) => {
    const geo = daunGeo(2.4, 1.2, { gulung: 0.22 + k * 0.06, lengkung: 0.06, kerut: 0.5 })
    isi.add(tebar(geo, bahanDaun(teksDaun('gugur' + nm, { dasar, tepi, urat, bercak, lubang, bentuk: 0.48 })), 7, (i, o) => {
      let z = -6 + rnd() * 7.6; if (z > -0.9 && z < 0.9) z = z < 0 ? -0.9 - rnd() * 0.6 : 0.9 + rnd() * 0.5
      const s = 0.55 + rnd() * 0.8; o.position.set((rnd() - 0.5) * L, 0.03 + k * 0.01, z); o.rotation.set((rnd() - 0.5) * 0.25, rnd() * TAU, (rnd() - 0.5) * 0.2); o.scale.setScalar(s)
    }, null, { bayang: false }))
  })
  // ranting kering
  const mRanting = new THREE.MeshStandardMaterial({ color: '#6A4E36', roughness: 1, map: kanvas(128, 64, teksKulitKayu('#6A4E36', ['#4A3424', '#8A6E50', '#3A2A1C'], 'ranting')) })
  for (let i = 0; i < 4; i++) {
    const x0 = (rnd() - 0.5) * L, z0 = -1.3 - rnd() * 3, a = (rnd() - 0.5) * 0.5 + (rnd() > 0.5 ? PI : 0)
    const pts = [0, 1, 2, 3].map((k) => new THREE.Vector3(x0 + cos(a) * k * 0.9, 0.06 + sin(k * 2) * 0.02, z0 + sin(a) * k * 0.9 + (rnd() - 0.5) * 0.2))
    isi.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.05 + rnd() * 0.03, 7), mRanting))
  }
  // akar besar menjalar di belakang jalur semut, pangkal batang pohon di kejauhan
  const mAkar = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.95, map: (() => { const x = kanvas(512, 256, teksKulitKayu('#6A4E34', ['#3E2A1A', '#58402A', '#2A1C10', '#7E644A'], 'akar')); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(5, 2); return x })() })
  const akar = (pts, rr) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, rr, 12), mAkar)
  isi.add(akar([[-7, -0.2, -2.4], [-4, 0.25, -2.2], [-1, 0.32, -2.5], [2, 0.2, -2.1], [5, 0.3, -2.6], [7, -0.15, -2.4]], 0.42))
  isi.add(akar([[-1, 0.25, -2.5], [0.5, 0.15, -3.6], [1.5, 0.4, -5], [2.5, 1.2, -6.5]], 0.32))
  isi.add(mesh(new THREE.CylinderGeometry(1.6, 2.4, 9, 20), mAkar, [3, 4.3, -8.5]))
  isi.add(akar([[-6, -0.1, -3.4], [-4.5, 0.4, -4.4], [-3.4, 0.9, -6], [-2.6, 2, -7.5]], 0.36))
  const ulang = ulangGeser(isi, L)
  // semut lain di jalur yang sama (dua menggigit remah); jalannya ikut jarak tempuh, jadi diam terhadap kamera
  const teman = [[2.3, -0.12, true], [4.6, 0.1, false], [-2.3, 0.14, true], [-4.6, -0.1, false]].map(([x, z, b], i) => { const s = semut({ bawa: b, seed: i + 1 }); s.g.position.set(x, 0, z); return s })
  const g = grup(t.m, ulang.g, ...teman.map((s) => s.g))
  return { grup: g, latar: '#B8AE94', tick: (tt) => { const dd = d(tt); t.tick(dd); ulang.tick(dd); teman.forEach((s) => s.tick(tt, dd)) } }
}

/* ======================= KUMBANG (kumbang badak / kumbang kelapa, Oryctes rhinoceros) =======================
   Badan lonjong kekar, hitam mengilap kecokelatan; tanduk panjang di kepala melengkung ke belakang; pronotum lebar
   dengan cekungan di depan; elitra (sayap keras) halus berbintik dengan alur tengah; bagian bawah cokelat kemerahan
   berbulu; kaki kekar dengan tibia depan bergigi untuk menggali. Gerak: berjalan pelan di atas batang kayu lapuk,
   berhenti, membuka elitra lalu membentangkan sayap tipis cokelat bening dan mendengungkannya seperti hendak terbang,
   lalu melipatnya lagi dan berjalan. Panggung: batang kayu tumbang yang lapuk (kulit kayu terkelupas, lumut, jamur
   kuping) di lantai hutan yang lembap dan teduh. */
const KUMBANG = { P: 11, vmaks: 0.32, L: 0.22, tapak: 0.55, R: 2.3 }
KUMBANG.kec = (c) => Math.max(jendela(c, -1, -0.5, 3.6, 4.3), jendela(c, 9.2, 9.9, 12, 13))
KUMBANG.jarak = tempuh((t) => KUMBANG.kec(t % KUMBANG.P) * KUMBANG.vmaks, KUMBANG.P)
// tekstur sayap tipis: selaput cokelat bening dengan urat gelap
const teksSayapTipis = (nama, dasar, urat, tepi) => kanvas(256, 128, (x, w, h) => {
  x.fillStyle = dasar; x.fillRect(0, 0, w, h)
  x.strokeStyle = urat; x.lineCap = 'round'
  ;[[0.05, 3.5], [0.22, 2.2], [0.4, 1.6], [0.6, 1.4], [0.78, 1.2]].forEach(([y, lw]) => { x.lineWidth = lw; x.beginPath(); x.moveTo(0, h * y); x.quadraticCurveTo(w * 0.5, h * (y + 0.02), w, h * (y * 0.7 + 0.15)); x.stroke() })
  x.lineWidth = 1; for (let i = 1; i < 7; i++) { x.beginPath(); x.moveTo(w * i * 0.14, 0); x.lineTo(w * i * 0.14 + 10, h); x.stroke() }
  if (tepi) { x.fillStyle = tepi; x.fillRect(0, 0, w, h * 0.06) }
})
function kumbang() {
  const { R: RK } = KUMBANG
  const mHitam = kilap('#2A140A', { kasar: 0.28, kl: 0.08 })
  const mMerah = new THREE.MeshStandardMaterial({ color: '#5A2412', roughness: 0.85 })
  // elitra: dua belahan kubah; tekstur bintik halus dan garis alur
  const teksEl = kanvas(256, 256, (x, w, h) => { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h); const rnd = acak('elitra'); for (let i = 0; i < 900; i++) { const v = 150 + rnd() * 70; x.fillStyle = `rgb(${v},${v * 0.92},${v * 0.86})`; x.beginPath(); x.arc(rnd() * w, rnd() * h, 0.6 + rnd() * 1.4, 0, TAU); x.fill() } x.strokeStyle = 'rgba(90,60,40,.35)'; for (let i = 0; i < 6; i++) { x.lineWidth = 1.5; x.beginPath(); x.moveTo(i * w / 6 + 10, 0); x.lineTo(i * w / 6 + 10, h); x.stroke() } })
  const mElitra = new THREE.MeshPhysicalMaterial({ color: '#3A1C0E', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, map: teksEl, bumpMap: teksEl, bumpScale: 0.6, side: THREE.DoubleSide })
  const gEl = new THREE.SphereGeometry(1, 30, 16, 0, PI, 0, PI * 0.6)
  const engsel = [0.06, 0.44, 0]
  const elitra = [1, -1].map((s) => {
    const m = mesh(gEl, mElitra, [-0.27 - engsel[0], 0.2 - engsel[1], 0], [0.36, 0.28, s * 0.265])
    const p = poros(engsel, m); p.userData.s = s; return p
  })
  // perut berbulu di bawah elitra (tampak saat elitra terbuka)
  const perut = bulat(1, mMerah, [-0.24, 0.2, 0], [0.34, 0.12, 0.22])
  const garisPerut = [0.2, 0.36, 0.52].map((u) => mesh(new THREE.TorusGeometry(1, 0.035, 6, 24), bahan('#3A160A', { kasar: 0.8 }), [-0.24 - u * 0.4 + 0.1, 0.2, 0], [0.04, 0.12, 0.22]))
  garisPerut.forEach((g) => { g.rotation.y = PI / 2 })
  // sayap tipis: terlipat di bawah elitra, membentang ke luar-belakang saat dibuka
  const tSayap = teksSayapTipis('kumbang', '#A07040', '#3A1E0C', '#2A1408')
  const mSayap = new THREE.MeshStandardMaterial({ map: tSayap, transparent: true, opacity: 0.85, side: THREE.DoubleSide, roughness: 0.35, depthWrite: false })
  const bSayap = new THREE.Shape(); bSayap.moveTo(0, -0.05); bSayap.quadraticCurveTo(0.4, -0.26, 0.78, -0.14); bSayap.quadraticCurveTo(0.92, -0.02, 0.8, 0.1); bSayap.quadraticCurveTo(0.45, 0.17, 0, 0.05); bSayap.closePath()
  const gSayap = new THREE.ShapeGeometry(bSayap, 12); { const p = gSayap.attributes.position, uv = gSayap.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.92, p.getY(i) / 0.45 + 0.5) }
  gSayap.rotateX(PI / 2); gSayap.rotateY(-PI / 2) // bentang ke +z, tepi depan ke +x
  const sayap = [1, -1].map((s) => { const m = mesh(gSayap, mSayap); m.scale.z = s; m.castShadow = false; const p = poros([0.02, 0.4, s * 0.05], m); p.userData.s = s; return p })
  // pronotum: perisai lebar dengan cekungan di depan-atas dan dua bintil di tepi belakang cekungan
  const gPro = new THREE.SphereGeometry(1, 32, 20); { const p = gPro.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const c = Math.max(0, x) * Math.max(0, y); p.setX(i, x - c * 0.75); p.setY(i, y - c * 0.3) } gPro.computeVertexNormals() }
  const pronotum = mesh(gPro, mHitam, [0.24, 0.31, 0], [0.22, 0.2, 0.29])
  const bintil = [1, -1].map((s) => bulat(0.03, mHitam, [0.2, 0.47, s * 0.07], [1, 1.2, 1]))
  // kepala kecil dengan tanduk panjang melengkung ke belakang
  const kepala = new THREE.Group(); kepala.position.set(0.44, 0.26, 0)
  const tanduk = loft([[0.02, 0.02, 0], [0.09, 0.16, 0], [0.11, 0.32, 0], [0.06, 0.44, 0], [-0.03, 0.5, 0]], [[0, 0.075, 0.06], [0.35, 0.045, 0.045], [0.75, 0.025, 0.028], [1, 0.006, 0.006]], mHitam, { ring: 26, seg: 10, ref: [1, 0, 0], ref2: [0, 0, 1] })
  kepala.add(bulat(0.1, mHitam, [0.02, 0, 0], [1.1, 0.75, 1.1]), bulat(0.06, mHitam, [0.1, -0.03, 0], [1, 0.5, 1.3]), tanduk,
    ...[1, -1].map((s) => bulat(0.026, kilap('#0A0604', { kasar: 0.1 }), [0.05, 0.0, s * 0.095])))
  // antena pendek dengan gada lamela (tiga lempeng) cokelat kemerahan
  const mAnt = kilap('#6A2A10', { kasar: 0.4 })
  const antena = [1, -1].map((s) => {
    const p = poros([0.1, -0.02, s * 0.07], tungkai(0.07, 0.008, 0.007, mAnt, 5))
    const gada = new THREE.Group(); gada.position.y = -0.07
    for (let k = 0; k < 3; k++) { const l = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 10), mAnt, [0, -0.018, (k - 1) * 0.011]); l.rotation.x = PI / 2; gada.add(l) }
    p.add(gada); p.userData.s = s; kepala.add(p); return p
  })
  // kaki kekar: tibia depan bergigi, duri di tibia lain, tarsus dengan cakar
  const mKaki = kilap('#1C0A04', { kasar: 0.3 })
  const gigi = new THREE.ConeGeometry(0.014, 0.05, 5)
  const kaki = [
    [0.3, 0.2, 0.1, 0.62, 0.4, 0.55, 0.2, 0.24, [0.4, 1, 0.3], 0.14],
    [0.02, 0.18, 0.12, 0.02, 0.52, 1.5, 0.22, 0.26, [0, 1, 0.3], 0.16],
    [-0.12, 0.18, 0.12, -0.45, 0.48, 2.3, 0.24, 0.3, [-0.35, 1, 0.3], 0.18],
  ].flatMap(([hx, hy, hz, fx, fz, al, a, b, kt, tar], j) => [1, -1].map((s) => {
    const k = kakiSerangga({ a, b, r: [0.032, 0.026, 0.02], tar, mat: mKaki, h: [hx, hy, s * hz], f: [fx, s * fz], s, alpha: al, f0: (j % 2 === 0) === (s > 0) ? 0 : 0.5, kutub: [kt[0], kt[1], s * kt[2]], angkat: 0.07, rTar: 0.012 })
    const n = j === 0 ? 3 : 2
    for (let i = 0; i < n; i++) { const d = mesh(gigi, mKaki, [0.018, -b * (0.45 + i * 0.22), s * 0.012]); d.rotation.set(s * 0.5, 0, j === 0 ? -1.2 : -0.7); k.kk.s2.children[0].add(d) }
    return k
  }))
  // permukaan kayu melengkung: telapak di samping sedikit lebih rendah
  const lengkung = (z) => Math.sqrt(RK * RK - z * z) - RK
  const badan = grup(perut, ...garisPerut, ...elitra, ...sayap, pronotum, ...bintil, kepala)
  const g = grup(badan, ...kaki.map((k) => k.kk.grup), pembatas([-1, 0, -0.6], [1, 0.9, 0.6]))
  return hidup(g, (t, dt) => {
    const c = t % KUMBANG.P, d = KUMBANG.jarak(t), v = KUMBANG.kec(c)
    const buka = halus((c - 4.5) / 0.8) * (1 - halus((c - 8.1) / 0.8)) // elitra
    const bentang = halus((c - 5.3) / 0.7) * (1 - halus((c - 7.3) / 0.7)) // sayap tipis
    const dengung = jendela(c, 6.0, 6.3, 7.1, 7.4)
    const fase = (d * KUMBANG.tapak) / KUMBANG.L
    const dy = abs(sin(fase * TAU)) * 0.008 * v + dengung * 0.035
    badan.position.y = dy; badan.rotation.z = dengung * 0.08 + buka * 0.04
    badan.rotation.x = sin(fase * TAU) * 0.02 * v
    for (const e of elitra) { const s = e.userData.s; e.rotation.set(-s * buka * 1.25, s * buka * 0.35, buka * 0.25) }
    for (const w of sayap) {
      const s = w.userData.s, k = sin(t * 70) * dengung
      w.rotation.set(-s * (0.12 - bentang * 0.22 + k * 0.55), -s * campur(PI / 2 - 0.12, 0.3, bentang), -bentang * 0.1)
      w.children[0].scale.set(campur(0.35, 1, bentang), 1, s * campur(0.42, 1, bentang)); w.visible = bentang > 0.01
    }
    kepala.rotation.z = sin(t * 0.9) * 0.05 - dengung * 0.08; kepala.rotation.y = sin(t * 0.6) * 0.08
    antena.forEach((a) => { const s = a.userData.s; arah(a, 0.8, -0.2 + sin(t * 3 + s) * 0.3, s * 0.7) })
    atasKaki(kaki, fase, KUMBANG.L, KUMBANG.tapak, v, dy, (k) => [0, dt ? lengkung(k.f[1]) : 0, 0]) // pose ukur (dt = 0): alas tepat di y = 0
  })
}
// batang kayu tumbang yang lapuk di lantai hutan teduh
function habitatKumbang(r) {
  const d = (t) => r.geser(t), RK = KUMBANG.R, L = 12, rnd = acak('kayu')
  // kulit kayu gelap yang terkelupas di sana-sini memperlihatkan kayu lapuk pucat, bercak lumut
  const tex = kanvas(1024, 512, (x, w, h) => {
    teksKulitKayu('#4A3A2C', ['#2E241A', '#5E4C3A', '#1E1810', '#6A5642'], 'kulit-kayu')(x, w, h)
    const q = acak('lapuk')
    // kayu lapuk yang terlihat di bekas kulit terkelupas: bercak pucat tak beraturan berserat memanjang
    for (let i = 0; i < 16; i++) {
      const cx = q() * w, cy = q() * h, rw = 60 + q() * 160, rh = 14 + q() * 34
      x.fillStyle = '#7A6044'; x.beginPath(); for (let k = 0; k <= 20; k++) { const a = (k / 20) * TAU, f = 0.75 + q() * 0.35; x.lineTo(cx + cos(a) * rw * f, cy + sin(a) * rh * f) } x.fill()
      x.strokeStyle = 'rgba(150,120,86,.7)'; x.lineWidth = 1.2; for (let k = 0; k < 14; k++) { const yy = cy + (q() - 0.5) * rh * 1.3; x.beginPath(); x.moveTo(cx - rw * 0.8, yy); x.lineTo(cx + rw * 0.8, yy + (q() - 0.5) * 3); x.stroke() }
    }
    for (let i = 0; i < 20; i++) { const cx = q() * w, cy = q() * h; for (let k = 0; k < 30; k++) { x.fillStyle = ['#4A6224', '#5A722C', '#3A521C'][k % 3]; x.globalAlpha = 0.6; x.beginPath(); x.arc(cx + (q() - 0.5) * 70, cy + (q() - 0.5) * 18, 1.5 + q() * 3.5, 0, TAU); x.fill() } }
    x.globalAlpha = 1
  })
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 1.5)
  const mKayu = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 3, roughness: 0.95 })
  const gKayu = new THREE.CylinderGeometry(RK, RK, 40, 48, 1, true); gKayu.rotateZ(PI / 2)
  { const uv = gKayu.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)) } // u searah sumbu kayu, alur kulit memanjang
  const kayu = mesh(gKayu, mKayu, [0, -RK, 0])
  // lantai hutan: serasah gelap, daun gugur, pakis, batang lain di kejauhan
  const lantai = tanahGeser(bintikTanah('#3E3024', ['#2E2418', '#5A4430', '#6A5236', '#4A3A28'], 2400, 'serasah', [2, 7]), { y: -RK + 0.25, timbul: 1.5 })
  const isi = new THREE.Group()
  // jamur kuping di sisi kayu dan jamur payung kecil di atasnya
  const mJamur = new THREE.MeshStandardMaterial({ color: '#D8B88A', roughness: 0.8 }), mJamur2 = new THREE.MeshStandardMaterial({ color: '#B07A44', roughness: 0.75 })
  const gKuping = new THREE.SphereGeometry(1, 20, 8, 0, TAU, 0, PI / 2)
  for (let i = 0; i < 9; i++) {
    const a = 0.75 + rnd() * 0.5, sisi = i % 3 === 0 ? 1 : -1, x0 = (rnd() - 0.5) * L
    const y = -RK + RK * cos(a), z = sisi * RK * sin(a)
    for (let k = 0; k < 3; k++) { const s = 0.22 - k * 0.05 + rnd() * 0.05; const m = mesh(gKuping, k % 2 ? mJamur2 : mJamur, [x0 + (k - 1) * 0.2, y - k * 0.14, z + sisi * 0.05], [s, s * 0.28, s * 0.8]); m.rotation.x = -sisi * (a - 0.25); isi.add(m) }
  }
  for (let i = 0; i < 5; i++) {
    const x0 = (rnd() - 0.5) * L, z = (rnd() > 0.5 ? 1 : -1) * (0.9 + rnd() * 0.4), y = Math.sqrt(RK * RK - z * z) - RK, h = 0.18 + rnd() * 0.2
    const tangkai = mesh(new THREE.CylinderGeometry(0.018, 0.026, h, 8), bahan('#EEE2C8', { kasar: 0.8 }), [x0, y + h / 2, z])
    const tudung = mesh(gKuping, mJamur2, [x0, y + h, z], [0.1, 0.07, 0.1])
    isi.add(tangkai, tudung)
  }
  // gumpalan lumut tebal di punggung kayu (jauh dari jalur kumbang)
  const gLumut = new THREE.IcosahedronGeometry(1, 1)
  const pusatLumut = Array.from({ length: 6 }, () => [(rnd() - 0.5) * L, (rnd() > 0.5 ? 1 : -1) * (0.8 + rnd() * 0.9)])
  isi.add(tebar(gLumut, new THREE.MeshStandardMaterial({ roughness: 1, color: '#FFFFFF' }), 150, (i, o) => {
    const [cx, cz] = pusatLumut[i % 6], z = cz + (rnd() - 0.5) * 0.35, y = Math.sqrt(RK * RK - z * z) - RK, s = 0.018 + rnd() * 0.03
    o.position.set(cx + (rnd() - 0.5) * 0.7, y, z); o.scale.set(s, s * 0.8, s)
  }, () => ['#3E6420', '#4A7024', '#365A1A', '#5A7A2E'][Math.floor(rnd() * 4)]))
  // daun gugur di lantai hutan
  const gDaun = daunGeo(2.2, 1.1, { gulung: 0.25, lengkung: 0.05, kerut: 0.5 })
  isi.add(tebar(gDaun, bahanDaun(teksDaun('gugurHutan', { dasar: '#7A5228', tepi: '#4A2E14', urat: '#3A2410', bercak: 8, lubang: 2 })), 16, (i, o) => {
    const z = (rnd() > 0.5 ? 1 : -1) * (RK + 0.6 + rnd() * 3); o.position.set((rnd() - 0.5) * L, -RK + 0.28, z - 1.5); o.rotation.y = rnd() * TAU; o.scale.setScalar(0.6 + rnd() * 0.6)
  }, null, { bayang: false }))
  // pakis di belakang
  // ental pakis: pangkal di titik asal, naik lalu melengkung turun
  const gPakis = new THREE.PlaneGeometry(2.6, 0.7, 16, 2); gPakis.rotateX(-PI / 2); gPakis.translate(1.3, 0, 0)
  { const p = gPakis.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 2.6; p.setY(i, (1.4 * u - 1.5 * u * u) * 2.6) } gPakis.computeVertexNormals() }
  const mPakis = bahanDaun(kanvas(256, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#4E8A34'; for (let i = 0; i < 26; i++) { const u = 6 + i * 9.4, l = h * 0.48 * (1 - i / 30); x.beginPath(); x.ellipse(u, h / 2 - l / 2, 4.5, l / 2, 0.35, 0, TAU); x.ellipse(u, h / 2 + l / 2, 4.5, l / 2, -0.35, 0, TAU); x.fill() } x.fillStyle = '#3A6A24'; x.fillRect(0, h / 2 - 1.5, w, 3) }))
  for (let i = 0; i < 5; i++) {
    const x0 = (rnd() - 0.5) * L, z0 = -RK - 1.6 - rnd() * 3
    for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + rnd() * 0.3, m = mesh(gPakis, mPakis, [x0, -RK + 0.25, z0]); m.rotation.set(0, -a, 0); m.scale.setScalar(0.8 + rnd() * 0.4); m.castShadow = false; isi.add(m) }
  }
  // batang pohon di kejauhan
  const mPohon = new THREE.MeshStandardMaterial({ color: '#5A4A3A', roughness: 1, map: kanvas(256, 512, teksKulitKayu('#5A4A3A', ['#3A2E22', '#6E5C48', '#2A2016'], 'pohon')) })
  for (let i = 0; i < 3; i++) isi.add(mesh(new THREE.CylinderGeometry(0.45, 0.6, 16, 12), mPohon, [(i - 1) * 4.2 + rnd(), 5, -12 - rnd() * 3]))
  const ulang = ulangGeser(isi, L)
  return {
    grup: grup(kayu, lantai.m, ulang.g, kubah([[0, '#C8DCB0'], [0.5, '#A8BE92'], [1, '#6E7A58']])),
    latar: '#A8BE92',
    tick: (tt) => { const dd = d(tt); tex.offset.x = -dd / (40 / 3); lantai.tick(dd); ulang.tick(dd) },
  }
}

/* ======================= KEPIK (kepik merah tujuh bintik, Coccinella) =======================
   Kubah bulat merah mengilap (elitra) dengan tujuh bintik hitam: satu di pangkal tengah, tiga di tiap belahan;
   pronotum hitam dengan bercak putih di kedua sudut depan; kepala kecil hitam berbintik putih, antena pendek bergada,
   kaki pendek hitam. Gerak: berjalan di atas daun, berhenti, membuka elitra, membentangkan sayap tipis yang
   terlipat di bawahnya, terbang pendek berputar di atas daun lalu mendarat lagi dan melipat sayapnya.
   Panggung: helai daun hijau besar di taman (difoto dekat), tangkai dengan kutu daun (makanan kepik), latar kabur. */
const KEPIK = { P: 12, L: 0.12, tapak: 0.55, x0: -0.42, x1: 0.12 }
// posisi berjalan: maju pelan dari x0 ke x1 dalam 0..4 dtk
const majuKepik = (c) => campur(KEPIK.x0, KEPIK.x1, halus(c / 4.2) * 0.15 + klem(c / 4.2) * 0.85)
const jalurKepik = new THREE.CatmullRomCurve3([[KEPIK.x1, 0, 0], [0.38, 0.22, -0.2], [0.3, 0.45, -0.45], [-0.1, 0.55, -0.35], [-0.5, 0.45, 0.05], [-0.68, 0.22, 0.1], [-0.56, 0.05, 0.02], [KEPIK.x0, 0, 0]].map((p) => new THREE.Vector3(...p)))
function kepik() {
  // elitra: dua belahan kubah, bintik diwarnai per titik (pinggir bintik halus)
  const bintik = [[0.55, 0.83, 0, 0.21], [0.42, 0.55, 0.72, 0.17], [-0.08, 0.6, 0.79, 0.23], [-0.58, 0.45, 0.68, 0.17]].map(([x, y, z, r]) => ({ v: new THREE.Vector3(x, y, z).normalize(), r }))
  const gEl = new THREE.SphereGeometry(1, 48, 24, 0, PI, 0, PI * 0.56)
  { const p = gEl.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize()
      let k = 0; for (const b of bintik) k = Math.max(k, 1 - halus((v.angleTo(b.v) - b.r * 0.85) / (b.r * 0.3)))
      c.set('#D8261A').lerp(new THREE.Color('#F04A2A'), klem(v.y * 0.6)).lerp(new THREE.Color('#0E0A08'), k)
      col.set([c.r, c.g, c.b], i * 3)
    }
    gEl.setAttribute('color', new THREE.BufferAttribute(col, 3)) }
  const mEl = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide })
  const engsel = [0.2, 0.3, 0]
  const elitra = [1, -1].map((s) => { const m = mesh(gEl, mEl, [-0.04 - engsel[0], 0.12 - engsel[1], 0], [0.33, 0.2, s * 0.28]); const pv = poros(engsel, m); pv.userData.s = s; return pv })
  const mHitam = kilap('#0E0C0A', { kasar: 0.3 })
  const perut = bulat(1, mHitam, [-0.04, 0.11, 0], [0.3, 0.07, 0.25])
  // pronotum hitam dengan bercak putih di sudut depan
  const gPro = new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, PI / 2)
  { const p = gPro.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color()
    for (let i = 0; i < p.count; i++) { const putih = halus((abs(p.getZ(i)) - 0.6) / 0.12) * halus((p.getX(i) - 0.15) / 0.2); c.set('#0E0C0A').lerp(new THREE.Color('#F2EEE2'), putih); col.set([c.r, c.g, c.b], i * 3) }
    gPro.setAttribute('color', new THREE.BufferAttribute(col, 3)) }
  const pronotum = mesh(gPro, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }), [0.26, 0.11, 0], [0.12, 0.13, 0.22])
  const kepala = new THREE.Group(); kepala.position.set(0.36, 0.1, 0)
  kepala.add(bulat(0.07, mHitam, [0, 0, 0], [0.8, 0.7, 1.1]), ...[1, -1].map((s) => bulat(0.015, bahan('#EDE8DA', { kasar: 0.5 }), [0.04, 0.035, s * 0.035])), ...[1, -1].map((s) => bulat(0.028, kilap('#1A1410', { kasar: 0.1 }), [0.03, 0.01, s * 0.065], [0.8, 1.1, 0.7])))
  const antena = [1, -1].map((s) => { const a = poros([0.05, 0.02, s * 0.045], tungkai(0.08, 0.006, 0.006, mHitam, 5), bulat(0.013, mHitam, [0, -0.085, 0], [1, 1.4, 1])); a.userData.s = s; kepala.add(a); return a })
  // sayap tipis bening keabu-abuan berurat gelap
  const mSayap = new THREE.MeshStandardMaterial({ map: teksSayapTipis('kepik', '#C8BEAE', '#5A4A3A', '#3A2A1A'), transparent: true, opacity: 0.6, side: THREE.DoubleSide, roughness: 0.3, depthWrite: false })
  const bS = new THREE.Shape(); bS.moveTo(0, -0.03); bS.quadraticCurveTo(0.25, -0.14, 0.5, -0.07); bS.quadraticCurveTo(0.58, 0, 0.5, 0.07); bS.quadraticCurveTo(0.25, 0.1, 0, 0.03); bS.closePath()
  const gS = new THREE.ShapeGeometry(bS, 10); { const p = gS.attributes.position, uv = gS.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.58, p.getY(i) / 0.3 + 0.5) }
  gS.rotateX(PI / 2); gS.rotateY(-PI / 2)
  const sayap = [1, -1].map((s) => { const m = mesh(gS, mSayap); m.scale.z = s; m.castShadow = false; const pv = poros([0.12, 0.25, s * 0.04], m); pv.userData.s = s; return pv })
  const kaki = [[0.2, 0.08, 0.08, 0.36, 0.26, 0.6], [0.04, 0.07, 0.1, 0.03, 0.31, 1.5], [-0.1, 0.07, 0.1, -0.26, 0.28, 2.4]].flatMap(([hx, hy, hz, fx, fz, al], j) => [1, -1].map((s) => kakiSerangga({ a: 0.12, b: 0.13, r: [0.018, 0.014, 0.01], tar: 0.07, mat: mHitam, h: [hx, hy, s * hz], f: [fx, s * fz], s, alpha: al, f0: (j % 2 === 0) === (s > 0) ? 0 : 0.5, kutub: [0, 1, s * 0.6], angkat: 0.05, rTar: 0.009 })))
  const badan = grup(perut, ...elitra, ...sayap, pronotum, kepala)
  const tubuh = grup(badan, ...kaki.map((k) => k.kk.grup))
  const g = grup(tubuh, pembatas([-1, 0, -0.62], [1, 0.95, 0.62]))
  const _p = new THREE.Vector3(), _t = new THREE.Vector3()
  return hidup(g, (t) => {
    const c = t % KEPIK.P
    const buka = halus((c - 4.4) / 0.6) * (1 - halus((c - 11.0) / 0.6))
    const bentang = halus((c - 4.9) / 0.5) * (1 - halus((c - 10.6) / 0.5))
    const terbang = jendela(c, 5.5, 5.8, 10.1, 10.4) // kaki terlipat, sayap mengepak cepat
    let x = majuKepik(c), y = 0, z = 0, yaw = 0, pitch = 0
    if (c > 5.6 && c < 10.4) {
      const u = halus((c - 5.6) / 4.8) * 0.3 + ((c - 5.6) / 4.8) * 0.7
      jalurKepik.getPointAt(u, _p); jalurKepik.getTangentAt(u, _t)
      x = _p.x; y = _p.y; z = _p.z
      yaw = Math.atan2(-_t.z, _t.x) * klem(Math.min(u, 1 - u) * 6); pitch = Math.asin(klem(_t.y, -1, 1)) * 0.5
    } else if (c >= 10.4) x = KEPIK.x0
    tubuh.position.set(x, y, z); tubuh.rotation.set(0, yaw, pitch * 0.6 + terbang * 0.35); tubuh.scale.setScalar(1.25)
    for (const e of elitra) { const s = e.userData.s; e.rotation.set(-s * buka * 0.9, s * buka * 0.15, buka * 0.35) }
    for (const w of sayap) {
      const s = w.userData.s, k = sin(t * 46) * terbang
      w.rotation.set(-s * (0.1 - bentang * 0.1 + k * 0.9), -s * campur(PI / 2 - 0.1, 0.25, bentang), -bentang * 0.2)
      w.children[0].scale.set(campur(0.4, 1, bentang), 1, s * campur(0.45, 1, bentang)); w.visible = bentang > 0.01
    }
    kepala.rotation.y = sin(t * 1.1) * 0.15; kepala.rotation.z = sin(t * 0.8) * 0.05
    antena.forEach((a) => { const s = a.userData.s; arah(a, 0.7, 0.2 + sin(t * 4 + s) * 0.2, s * 0.6) })
    const jalan = c < 4.4 ? jendela(c, 0, 0.4, 3.8, 4.3) : 0
    const fase = ((majuKepik(Math.min(c, 4.4)) - KEPIK.x0) / 1.25 * KEPIK.tapak) / KEPIK.L
    // saat terbang kaki dilipat ke bawah badan
    atasKaki(kaki, fase, KEPIK.L, KEPIK.tapak, jalan + 0.001, 0, (k) => [(0.0 - k.f[0] * 0.4) * terbang, 0.06 * terbang, -k.f[1] * 0.55 * terbang])
  })
}
// daun taman yang lebar (hijau mengilap) dan tangkainya; latar kabur hijau-kuning seperti foto makro
function habitatKepik() {
  const rnd = acak('kepik-daun')
  const teks = kanvas(512, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h)
    const garis = () => { x.beginPath(); x.moveTo(2, h / 2); x.bezierCurveTo(w * 0.2, h * 0.02, w * 0.72, h * 0.04, w - 2, h / 2); x.bezierCurveTo(w * 0.72, h * 0.96, w * 0.2, h * 0.98, 2, h / 2); x.closePath() }
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2E7420'); gr.addColorStop(0.5, '#47962E'); gr.addColorStop(1, '#2E7420')
    garis(); x.fillStyle = gr; x.fill(); x.save(); garis(); x.clip()
    const q = acak('urat-kepik')
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${q() > 0.5 ? '255,255,200' : '20,60,10'},0.05)`; x.beginPath(); x.arc(q() * w, q() * h, 3 + q() * 12, 0, TAU); x.fill() }
    x.strokeStyle = '#6CAE48'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke()
    x.lineWidth = 1.8; x.strokeStyle = '#58A03C'
    for (let i = 0; i < 11; i++) for (const s of [1, -1]) { const x0 = 14 + i * w * 0.085; x.beginPath(); x.moveTo(x0, h / 2); x.quadraticCurveTo(x0 + w * 0.06, h / 2 - s * h * 0.2, x0 + w * 0.12, h / 2 - s * h * 0.46); x.stroke() }
    x.strokeStyle = 'rgba(120,180,80,.45)'; x.lineWidth = 0.8
    for (let i = 0; i < 260; i++) { const px = q() * w, py = q() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (q() - 0.5) * 24, py + (q() - 0.5) * 24); x.stroke() }
    x.restore()
  })
  const mDaun = new THREE.MeshPhysicalMaterial({ map: teks, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3 })
  // daun utama tempat kepik: hampir datar di tengah, tepinya sedikit menggulung, ujung melengkung turun
  const gUtama = new THREE.PlaneGeometry(7.4, 3.4, 40, 16); gUtama.rotateX(-PI / 2)
  { const p = gUtama.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const tepi = Math.max(0, abs(z) - 0.7); p.setY(i, tepi * tepi * 0.18 - Math.max(0, x - 1.8) ** 2 * 0.09 - Math.max(0, -x - 2.6) ** 2 * 0.08 - 0.004) } gUtama.computeVertexNormals() }
  const utama = mesh(gUtama, mDaun, [0.1, 0, 0]); utama.castShadow = false // bidang ber-alphaTest yang memberi bayangan sangat berat di HP
  const mTangkai = new THREE.MeshPhysicalMaterial({ color: '#5E9A34', roughness: 0.5, clearcoat: 0.3 })
  const tangkai = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-3.5, -0.1, 0], [-4.4, -0.35, 0.1], [-5.2, -0.9, 0.0], [-5.6, -2.4, -0.4], [-5.7, -5, -0.6]].map((v) => new THREE.Vector3(...v))), 30, 0.09, 10), mTangkai)
  // kutu daun hijau di tangkai
  const kutu = tebar(new THREE.SphereGeometry(1, 10, 8), kilap('#9AD058', { kasar: 0.5, lapis: 0.3 }), 14, (i, o) => { const u = 0.15 + rnd() * 0.5; o.position.set(-3.6 - u * 2, -0.12 - u * u * 1.6 + 0.08, (rnd() - 0.5) * 0.12); o.scale.set(0.05, 0.035, 0.035); o.rotation.y = rnd() * TAU })
  // daun-daun lain di sekitar, di kejauhan memudar oleh kabut
  const gLain = daunGeo(4.2, 1.9, { gulung: 0.1, lengkung: 0.12, seg: [16, 6] })
  const lain = [[-1.5, -1.2, -3.2, 0.4, 0.3], [3.2, -0.7, -2.6, -0.6, 0.2], [2.8, -1.6, 2.6, 2.6, -0.3], [-4.2, 0.8, -4.8, 1.2, 0.4], [5.5, 1.4, -6, -0.3, 0.3], [-2.5, -2.5, 3.4, 3.4, 0.2], [0.5, 2.6, -8, 0.8, -0.4]].map(([x, y, z, ry, rz]) => { const m = mesh(gLain, mDaun, [x, y, z]); m.rotation.set(0, ry, rz); m.castShadow = false; return m })
  const batang = mesh(new THREE.CylinderGeometry(0.16, 0.2, 14, 12), mTangkai, [-5.7, -4, -0.6])
  // bulatan cahaya kabur di latar (bokeh)
  const mBokeh = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false, fog: false })
  const bokeh = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.6 + rnd() * 1.4, 24), mBokeh(['#F8F4C0', '#CDEB9A', '#FFE08A', '#E8F8D0'][Math.floor(rnd() * 4)])); const a = -0.6 + rnd() * 2.6; m.position.set(cos(a) * -18 + (rnd() - 0.5) * 6, 1 + rnd() * 9, -16 - rnd() * 6); m.lookAt(0, 2, 0); return m })
  const g = grup(utama, tangkai, kutu, ...lain, batang, ...bokeh, kubah([[0, '#E8F2C8'], [0.45, '#B8D890'], [1, '#6A9A48']]))
  return { grup: g, latar: '#B8D890', tick: (tt) => { lain.forEach((m, i) => { m.rotation.x = sin(tt * 0.7 + i) * 0.03 }) } }
}

/* ======================= JANGKRIK (jangkrik ladang, Gryllus bimaculatus) =======================
   Hitam kecokelatan mengilap, kepala bulat besar, antena tipis lebih panjang dari badan, pronotum seperti pelana,
   sayap depan (tegmina) rata di punggung dan menekuk turun di sisi dengan urat cermin dan bintik kuning di pangkal,
   ujung sayap belakang mencuat, dua serkus panjang di ujung perut, kaki belakang dengan paha besar untuk melompat
   dan betis berduri. Gerak: jantan mengerik (sayap depan diangkat lalu digesek bergetar cepat), antena melambai,
   lalu jongkok dan melompat jauh, mendarat, dan mengerik lagi. Panggung: rerumputan saat senja, helai rumput
   tinggi (sudut pandang serangga), tanah berkerikil, kunang-kunang dan bulan di langit jingga-ungu. */
const JANGKRIK = { P: 8, jd: 1.35 }
JANGKRIK.kerik = (c) => Math.max(jendela(c, -2, -1.6, 3.3, 3.7), jendela(c, 6.0, 6.4, 9.3, 9.7))
JANGKRIK.lompat = (c) => klem((c - 4.6) / 0.55)
function jangkrik() {
  const mHitam = kilap('#1A120C', { kasar: 0.3, kl: 0.1 })
  const mCokelat = kilap('#3A2414', { kasar: 0.4 })
  // perut beruas: punggung gelap, sisi bawah lebih terang, garis ruas
  const perut = loft([[-0.52, 0.2, 0], [-0.3, 0.22, 0], [-0.05, 0.25, 0], [0.16, 0.27, 0]], [[0, 0.04, 0.035], [0.15, 0.1, 0.08], [0.55, 0.13, 0.1], [1, 0.11, 0.1]], new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, clearcoat: 0.6 }), {
    ring: 30, seg: 16, warna: (u, d) => aduk(aduk('#5A3A20', '#1A120C', klem(d.y + 0.6)), '#0A0806', [0.2, 0.36, 0.52, 0.68, 0.84].some((g) => abs(u - g) < 0.02) ? 0.6 : 0),
  })
  const serkus = [1, -1].map((s) => { const c = tungkai(0.32, 0.014, 0.004, mCokelat, 6); const pv = poros([-0.5, 0.21, s * 0.03], c); arah(pv, -1, 0.15, s * 0.32); return pv })
  // sayap depan: bidang rata di punggung yang ditekuk turun di sisi; tekstur urat dan bintik kuning di pangkal
  const tTeg = kanvas(256, 128, (x, w, h) => {
    x.fillStyle = '#2A1A0E'; x.fillRect(0, 0, w, h)
    const q = acak('tegmina'); x.strokeStyle = 'rgba(150,110,70,.55)'; x.lineWidth = 1.2
    for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, h * (0.1 + i * 0.1)); x.bezierCurveTo(w * 0.3, h * (0.1 + i * 0.1) + q() * 10, w * 0.6, h * (0.05 + i * 0.1), w, h * (0.1 + i * 0.1)); x.stroke() }
    x.strokeStyle = 'rgba(170,130,80,.5)'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(w * 0.5, h * 0.3, w * 0.16, h * 0.18, 0.3, 0, TAU); x.stroke() // urat "cermin" penghasil bunyi
    for (let i = 0; i < 30; i++) { x.beginPath(); x.moveTo(w * (0.25 + q() * 0.5), h * q() * 0.6); x.lineTo(w * (0.25 + q() * 0.5), h * q() * 0.6); x.stroke() }
    x.fillStyle = '#E8B838'; x.beginPath(); x.ellipse(w * 0.93, h * 0.22, 12, 9, 0, 0, TAU); x.fill() // bintik kuning di pangkal
  })
  const mTeg = new THREE.MeshPhysicalMaterial({ map: tTeg, roughness: 0.35, clearcoat: 0.8, side: THREE.DoubleSide })
  const gTeg = new THREE.PlaneGeometry(0.66, 0.3, 14, 8); gTeg.rotateX(-PI / 2); gTeg.translate(-0.33, 0, 0.15)
  { const p = gTeg.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i); if (z > 0.14) { const k = z - 0.14; p.setZ(i, 0.14 + Math.sin(k / 0.16) * 0.06); p.setY(i, -(1 - Math.cos(Math.min(PI / 2, k / 0.1))) * 0.1 - Math.max(0, k - 0.15) * 0.7) } p.setY(i, p.getY(i) + x * 0.04) } gTeg.computeVertexNormals() }
  const tegmina = [1, -1].map((s) => { const m = mesh(gTeg, mTeg); m.scale.z = s; const pv = poros([0.16, 0.37, 0], m); pv.userData.s = s; return pv })
  const ekorSayap = [1, -1].map((s) => { const m = bulat(1, kilap('#6A5038', { kasar: 0.4 }), [-0.62, 0.33, s * 0.025], [0.16, 0.012, 0.03]); m.rotation.z = 0.06; return m })
  // pronotum pelana, kepala bulat besar dengan mata dan palpus
  const pronotum = loft([[0.15, 0.32, 0], [0.25, 0.33, 0], [0.34, 0.33, 0]], [[0, 0.12, 0.09, 0, 3.2], [0.5, 0.145, 0.11, 0, 3.4], [1, 0.13, 0.1, 0, 3.2]], mHitam, { ring: 12, seg: 24 })
  const kepala = new THREE.Group(); kepala.position.set(0.4, 0.32, 0)
  kepala.add(bulat(0.14, mHitam, [0.02, 0, 0], [0.95, 1.0, 0.92]), bulat(0.07, mCokelat, [0.1, -0.09, 0], [1, 0.7, 1.2]),
    ...[1, -1].map((s) => bulat(0.035, kilap('#2A1A10', { kasar: 0.1 }), [0.05, 0.06, s * 0.11], [0.9, 1.2, 0.6])),
    ...[1, -1].map((s) => { const p = tungkai(0.08, 0.012, 0.008, bahan('#B89A70', { kasar: 0.6 }), 5); const pv = poros([0.12, -0.11, s * 0.04], p); arah(pv, 0.4, -1, s * 0.3); return pv }))
  // antena panjang dari ruas-ruas kecil supaya bisa melengkung
  const mAnt = kilap('#2A1A10', { kasar: 0.45 })
  const antena = [1, -1].map((s) => {
    // lengkung tetap: naik sedikit ke depan lalu melengkung ke belakang-luar di atas badan; diayun dari pangkalnya
    const kurva = new THREE.CatmullRomCurve3([[0, 0, 0], [0.1, 0.14, s * 0.08], [0.06, 0.32, s * 0.3], [-0.2, 0.42, s * 0.5], [-0.6, 0.4, s * 0.66], [-0.98, 0.3, s * 0.76]].map((p) => new THREE.Vector3(...p)))
    const geo = new THREE.TubeGeometry(kurva, 48, 0.0065, 5)
    { const p = geo.attributes.position, n = 49; for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 6) / (n - 1), c = kurva.getPointAt(Math.min(1, k)); const f = 1 - k * 0.6; p.setXYZ(i, c.x + (p.getX(i) - c.x) * f, c.y + (p.getY(i) - c.y) * f, c.z + (p.getZ(i) - c.z) * f) } geo.computeVertexNormals() }
    const akar = poros([0.12, 0.07, s * 0.05], mesh(geo, mAnt)); kepala.add(akar)
    return { akar, s }
  })
  // kaki: depan dan tengah biasa; belakang dengan paha besar dan betis berduri
  const kaki = [[0.3, 0.24, 0.07, 0.5, 0.26, 0.6, 0.15, 0.17, [0.3, 1, 0.3], 0.1], [0.12, 0.23, 0.08, 0.18, 0.34, 1.3, 0.17, 0.19, [0, 1, 0.3], 0.1]].flatMap(([hx, hy, hz, fx, fz, al, a, b, kt, tar]) => [1, -1].map((s) =>
    kakiSerangga({ a, b, r: [0.025, 0.018, 0.012], tar, mat: mCokelat, h: [hx, hy, s * hz], f: [fx, s * fz], s, alpha: al, f0: 0, kutub: [kt[0], kt[1], s * kt[2]], angkat: 0.06, rTar: 0.012 })))
  const mPaha = new THREE.MeshPhysicalMaterial({ color: '#3A2616', roughness: 0.4, clearcoat: 0.6, map: kanvas(64, 64, (x, w, h) => { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7A6A5A'; x.lineWidth = 2; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(0, i * 8 + 2); x.lineTo(w, i * 8 - 6); x.stroke() } }) })
  const duri = new THREE.ConeGeometry(0.008, 0.04, 4)
  const belakang = [1, -1].map((s) => {
    const kk = kaki3d(0.42, 0.42, [0.06, 0.022, 0.014], mPaha, mCokelat)
    for (let i = 0; i < 6; i++) for (const sisi of [1, -1]) { const d = mesh(duri, mCokelat, [sisi * 0.012, -0.12 - i * 0.05, s * 0.012]); d.rotation.set(0, 0, sisi * 0.6 + PI); kk.s2.children[0].add(d) }
    const tp = new THREE.Group(), tm = tungkai(0.13, 0.012, 0.007, mCokelat, 5); tm.rotation.x = -(PI / 2 - 0.28); tp.add(tm); tp.rotation.y = Math.atan2(cos(2.8), s * sin(2.8)); kk.ujung.add(tp)
    return { kk, s }
  })
  const badan = grup(perut, ...serkus, ...tegmina, ...ekorSayap, pronotum, kepala)
  const g = grup(badan, ...kaki.map((k) => k.kk.grup), ...belakang.map((b) => b.kk.grup), pembatas([-1, 0, -0.55], [1, 0.8, 0.55]))
  return hidup(g, (t) => {
    const c = t % JANGKRIK.P, kerik = JANGKRIK.kerik(c)
    const jongkok = jendela(c, 4.25, 4.55, 4.6, 4.7) + jendela(c, 5.15, 5.2, 5.3, 5.6) * 0.7
    const u = (c - 4.6) / 0.55, udara = u > 0 && u < 1 ? 1 : 0
    const y = udara ? 4 * 0.4 * u * (1 - u) : 0
    badan.position.y = y - jongkok * 0.06
    badan.rotation.z = udara ? (0.45 - u * 0.8) : -jongkok * 0.08 + kerik * 0.04
    for (const w of tegmina) { const s = w.userData.s; w.rotation.set(-s * kerik * 0.12, s * sin(t * 90) * 0.05 * kerik, -kerik * 0.55) }
    kepala.rotation.z = sin(t * 0.7) * 0.05; kepala.rotation.y = sin(t * 0.5) * 0.1
    for (const { akar, s } of antena) { const k = t * 1.3 + (s > 0 ? 0 : 2); akar.rotation.set(s * sin(k * 1.3) * 0.12, s * sin(k) * 0.2 - s * udara * 0.2, sin(k * 0.7) * 0.12 - udara * 0.25) }
    // kaki depan dan tengah: menapak (saat melayang ikut badan, terjulur ke depan)
    for (const k of kaki) k.kk.atur([k.h[0], k.h[1] + badan.position.y, k.h[2]], [k.f[0] + udara * 0.1, k.tinggi + y * 0.7 + udara * 0.05, k.f[1]], k.kutub)
    // kaki belakang: lutut tinggi; saat melompat paha dan betis lurus ke belakang
    const lurus = udara ? 1 - halus((u - 0.35) / 0.6) : 0
    for (const { kk, s } of belakang) {
      const fx = campur(-0.6, -0.95, lurus) + jongkok * 0.05, fy = campur(0.04, badan.position.y + 0.1, Math.max(lurus, udara * 0.85))
      kk.atur([-0.02, 0.27 + badan.position.y, s * 0.11], [fx, fy, s * 0.2], [-0.25, 1, s * 0.08])
    }
  })
}
// rerumputan senja: helai rumput tinggi, tanah berkerikil, kunang-kunang, bulan
function habitatJangkrik(r) {
  const d = (t) => r.geser(t), L = 14, rnd = acak('rumput-senja')
  const t = tanahGeser(bintikTanah('#3A2E24', ['#2C2218', '#4A3C2C', '#5A4A38', '#241C14', '#3E4A24'], 2600, 'tanah-senja', [1, 5]), { timbul: 2 })
  const isi = new THREE.Group()
  // helai rumput: bidang meruncing yang melengkung, banyak dalam satu InstancedMesh
  const gHelai = new THREE.PlaneGeometry(0.16, 1, 1, 8); gHelai.translate(0, 0.5, 0)
  { const p = gHelai.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * 0.92)); p.setZ(i, y * y * 0.35) } gHelai.computeVertexNormals() }
  const mHelai = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7, color: '#FFFFFF' })
  // helai tinggi hanya di belakang jalur; di depan (arah kamera) dan di jalur hanya rumput pendek
  isi.add(tebar(gHelai, mHelai, 560, (i, o) => {
    const tinggi = i < 380, z = tinggi ? -7 + rnd() * 6.1 : (rnd() > 0.5 ? 0.5 + rnd() * 2.2 : -0.5 - rnd() * 0.5)
    const h = tinggi ? 1.1 + rnd() * 2.8 : 0.12 + rnd() * 0.3
    o.position.set((rnd() - 0.5) * L, 0, z); o.rotation.set((rnd() - 0.5) * 0.3, rnd() * TAU, (rnd() - 0.5) * 0.3); o.scale.set(1 + rnd(), h, h * (0.6 + rnd() * 0.8))
  }, () => ['#4E6A2A', '#5E7A30', '#6A7A34', '#7A7438', '#3E5A24', '#8A7A40'][Math.floor(rnd() * 6)]))
  // kerikil
  isi.add(tebar(batuGeo('kerikil-senja', 1, 0.3), bahan('#FFFFFF', { kasar: 0.9 }), 120, (i, o) => { const s = 0.02 + rnd() ** 2 * 0.14; o.position.set((rnd() - 0.5) * L, s * 0.3, -5 + rnd() * 7); o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); o.scale.set(s, s * 0.7, s) }, () => ['#6A5E50', '#7E7060', '#5A4E42'][Math.floor(rnd() * 3)]))
  // rumput kering rebah
  isi.add(tebar(gHelai, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, color: '#9A8050' }), 40, (i, o) => { o.position.set((rnd() - 0.5) * L, 0.02, -3 + rnd() * 5); o.rotation.set(PI / 2 - 0.05, 0, rnd() * TAU); o.scale.set(1.2, 1 + rnd(), 0.2) }))
  const ulang = ulangGeser(isi, L)
  // kunang-kunang: titik cahaya hijau kekuningan yang melayang dan berkedip
  const mKunang = new THREE.MeshBasicMaterial({ color: '#E8FF8A', fog: false })
  const kunang = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mKunang); m.userData = { x: (rnd() - 0.5) * 10, y: 0.8 + rnd() * 2.5, z: -2 - rnd() * 6, f: rnd() * TAU }; return m })
  const bulan = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32), new THREE.MeshBasicMaterial({ color: '#FFF4D8', fog: false })); bulan.position.set(-12, 11, -30); bulan.lookAt(0, 0, 0)
  const g = grup(t.m, ulang.g, ...kunang, bulan, kubah([[0, '#1E2250'], [0.35, '#5A3A6A'], [0.5, '#C8705A'], [0.56, '#F0A868'], [1, '#6A4A3A']]))
  return {
    grup: g, latar: '#8A5A5A',
    tick: (tt) => {
      const dd = d(tt); t.tick(dd); ulang.tick(dd)
      kunang.forEach((m) => { const u = m.userData; m.position.set(u.x + sin(tt * 0.4 + u.f) * 0.6, u.y + sin(tt * 0.9 + u.f) * 0.3, u.z); m.scale.setScalar(0.3 + 0.7 * Math.max(0, sin(tt * 1.3 + u.f * 3)) ** 2) })
    },
  }
}

/* ======================= KUPU-KUPU (kupu-kupu raja helena / kupu-kupu sayap burung, Troides helena) =======================
   Sayap depan panjang meruncing, hitam beludru dengan garis abu keputihan di antara urat; sayap belakang membulat
   dengan tepi bergerigi, kuning emas dengan urat hitam, pita tepi hitam dan bintik segitiga hitam; badan hitam dengan
   kerah merah di dada dan perut kekuningan di sisi bawah; antena panjang bergada, belalai menggulung saat terbang
   dan terjulur saat mengisap nektar. Gerak: hinggap di kuntum bunga soka sambil membuka-menutup sayap pelan dan
   mengisap madu, lalu terbang mengepak berkeliling dengan lintasan naik-turun dan mendarat lagi di bunga yang sama.
   Panggung: taman bunga soka (Ixora) merah-jingga dan bunga tahi ayam (Lantana), daun hijau mengilap, langit cerah. */
const KUPU = { P: 16, hinggap: [0, 0.5, 0] }
const jalurKupu = new THREE.CatmullRomCurve3([[0, 0.5, 0], [0.3, 0.72, 0.15], [0.62, 0.98, -0.2], [0.35, 1.18, -0.62], [-0.3, 1.1, -0.66], [-0.82, 0.92, -0.2], [-0.78, 0.82, 0.38], [-0.38, 0.72, 0.42], [-0.16, 0.58, 0.12], [0, 0.5, 0]].map((p) => new THREE.Vector3(...p)))
// sayap dari garis tepi (x searah badan, z bentang); tekstur dilukis dengan garis tepi yang sama
function sayapKupu(titik, lukis) {
  const xs = titik.map((p) => p[0]), zs = titik.map((p) => p[1])
  const x0 = Math.min(...xs) - 0.02, x1 = Math.max(...xs) + 0.02, z0 = 0, z1 = Math.max(...zs) + 0.02
  const W = 256, H = 256, P = (x, z) => [((x - x0) / (x1 - x0)) * W, (1 - (z - z0) / (z1 - z0)) * H]
  const bentuk = new THREE.Shape(); bentuk.moveTo(...titik[0]); bentuk.splineThru(titik.slice(1).map((p) => new THREE.Vector2(...p))); bentuk.closePath()
  const geo = new THREE.ShapeGeometry(bentuk, 24)
  { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / (x1 - x0), (p.getY(i) - z0) / (z1 - z0)) }
  geo.rotateX(PI / 2)
  const tex = kanvas(W, H, (x) => {
    x.beginPath(); titik.forEach((q, i) => (i ? x.lineTo(...P(...q)) : x.moveTo(...P(...q)))); x.closePath(); x.save(); x.clip()
    lukis(x, P); x.restore()
  })
  tex.anisotropy = 8
  return { geo, mat: new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.55 }) }
}
const DEPAN = [[0.06, 0.0], [0.11, 0.16], [0.15, 0.4], [0.17, 0.62], [0.15, 0.75], [0.08, 0.77], [-0.04, 0.71], [-0.14, 0.62], [-0.2, 0.5], [-0.17, 0.3], [-0.11, 0.12], [-0.05, 0.02]]
const BELAKANG = [[0.02, 0.0], [0.04, 0.2], [0.01, 0.42], [-0.08, 0.5], [-0.17, 0.49], [-0.25, 0.51], [-0.34, 0.45], [-0.41, 0.4], [-0.47, 0.31], [-0.5, 0.24], [-0.52, 0.15], [-0.47, 0.08], [-0.32, 0.04], [-0.15, 0.0]]
function kupuKupu() {
  // sayap depan: hitam beludru, garis abu di antara urat bagian luar
  const depan = sayapKupu(DEPAN, (x, P) => {
    x.fillStyle = '#121010'; x.fillRect(0, 0, 256, 256)
    const ujung = [[0.17, 0.66], [0.12, 0.76], [0.02, 0.75], [-0.08, 0.68], [-0.14, 0.61], [-0.19, 0.5], [-0.17, 0.36]]
    ujung.forEach(([ux, uz], i) => { if (i) { const [ax, az] = ujung[i - 1], [ox, oz] = P(0, 0.05), [mx, mz] = P((ux + ax) / 2, (uz + az) / 2); const g = x.createLinearGradient(ox, oz, mx, mz); g.addColorStop(0.35, 'rgba(150,150,140,0)'); g.addColorStop(0.85, 'rgba(170,168,156,.7)'); g.addColorStop(1, 'rgba(120,118,110,.3)'); x.strokeStyle = g; x.lineWidth = 7; x.beginPath(); x.moveTo(ox, oz); x.lineTo(mx, mz); x.stroke() } })
    x.strokeStyle = '#050404'; x.lineWidth = 2.2; ujung.forEach(([ux, uz]) => { x.beginPath(); x.moveTo(...P(0, 0.03)); x.lineTo(...P(ux, uz)); x.stroke() })
    x.lineWidth = 3; x.beginPath(); x.moveTo(...P(0.07, 0.0)); x.lineTo(...P(0.16, 0.7)); x.stroke()
  })
  // sayap belakang: kuning emas, urat hitam, pangkal hitam, pita tepi hitam dengan bintik segitiga
  const belakang = sayapKupu(BELAKANG, (x, P) => {
    const [cx, cz] = P(-0.1, 0.08), g = x.createRadialGradient(cx, cz, 10, cx, cz, 220); g.addColorStop(0, '#E8A810'); g.addColorStop(0.6, '#F8CC22'); g.addColorStop(1, '#F2BE18')
    x.fillStyle = g; x.fillRect(0, 0, 256, 256)
    x.fillStyle = '#141010'; x.beginPath(); x.moveTo(...P(0.02, 0.0)); x.lineTo(...P(0.03, 0.2)); x.lineTo(...P(-0.12, 0.14)); x.lineTo(...P(-0.32, 0.06)); x.lineTo(...P(-0.15, -0.01)); x.fill()
    const tepi = BELAKANG.slice(2, 13)
    x.strokeStyle = '#141010'; x.lineWidth = 2.2; tepi.forEach(([ux, uz]) => { x.beginPath(); x.moveTo(...P(0, 0.03)); x.lineTo(...P(ux, uz)); x.stroke() })
    x.lineWidth = 16; x.lineJoin = 'round'; x.beginPath(); tepi.forEach((q, i) => (i ? x.lineTo(...P(...q)) : x.moveTo(...P(...q)))); x.stroke()
    tepi.forEach(([ux, uz], i) => { if (!i) return; const [ax, az] = tepi[i - 1], mx = (ux + ax) / 2, mz = (uz + az) / 2, k = 0.78; x.fillStyle = '#141010'; x.beginPath(); x.moveTo(...P(mx, mz)); x.lineTo(...P(ax * 0.93, az * 0.93)); x.lineTo(...P(mx * k, mz * k)); x.lineTo(...P(ux * 0.93, uz * 0.93)); x.fill() })
  })
  const sayap = [1, -1].flatMap((s) => [[depan, [0.07, 0.065, s * 0.035], 0], [belakang, [0.02, 0.055, s * 0.035], 1]].map(([w, pos, k]) => { const m = mesh(w.geo, w.mat); m.scale.z = s; const pv = poros(pos, m); pv.userData = { s, k }; return pv }))
  // badan: kepala, dada berbulu hitam dengan kerah merah, perut hitam berisi kuning di bawah
  const mHitam = new THREE.MeshStandardMaterial({ color: '#141210', roughness: 0.85 })
  const perut = loft([[-0.42, 0.03, 0], [-0.25, 0.045, 0], [-0.05, 0.055, 0]], [[0, 0.012, 0.012], [0.3, 0.032, 0.032], [0.8, 0.04, 0.04], [1, 0.03, 0.03]], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), { ring: 24, seg: 12, warna: (u, d) => aduk('#16120E', '#E8C020', klem(-d.y * 1.4 - 0.1)) })
  const dada = bulat(1, mHitam, [0.04, 0.06, 0], [0.085, 0.055, 0.05])
  const kerah = [1, -1].map((s) => bulat(0.024, bahan('#D02818', { kasar: 0.7 }), [0.1, 0.06, s * 0.03], [1, 1.1, 0.7]))
  const kepala = grup(bulat(0.04, mHitam, [0.14, 0.065, 0]), ...[1, -1].map((s) => bulat(0.026, kilap('#2A2418', { kasar: 0.2 }), [0.15, 0.072, s * 0.028])))
  const mAnt = bahan('#0E0C0A', { kasar: 0.6 })
  const antena = [1, -1].map((s) => { const a = poros([0.16, 0.09, s * 0.012], tungkai(0.3, 0.005, 0.005, mAnt, 5), bulat(0.014, mAnt, [0, -0.3, 0], [1, 2, 1])); arah(a, 0.85, 0.4, s * 0.32); return a })
  // belalai: gulungan saat terbang, terjulur lurus ke bunga saat hinggap
  const mBelalai = bahan('#2A2018', { kasar: 0.6 })
  const gulung = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const a = i * 0.5, r = 0.028 - i * 0.001; return new THREE.Vector3(0.17 + sin(a) * r, 0.035 - (1 - cos(a)) * r, 0) })), 40, 0.004, 5), mBelalai)
  const julur = poros([0.17, 0.04, 0], tungkai(0.17, 0.004, 0.003, mBelalai, 5))
  // enam kaki ramping
  const kaki = [[0.08, 0.6, 0.12], [0.04, 0.0, 0.14], [0.0, -0.6, 0.15]].flatMap(([x, ax, pj]) => [1, -1].map((s) => { const k = poros([x, 0.035, s * 0.02], tungkai(pj, 0.006, 0.004, mHitam, 5)); k.userData = { ax, s }; return k }))
  const tubuh = grup(perut, dada, ...kerah, kepala, ...antena, gulung, julur, ...kaki, ...sayap)
  const g = grup(tubuh, pembatas([-1, 0, -0.85], [1, 1.35, 0.85]))
  const _p = new THREE.Vector3(), _t = new THREE.Vector3()
  return hidup(g, (t) => {
    const c = t % KUPU.P
    const u = klem((c - 6) / 9.6), udara = c > 6 && c < 15.6 ? 1 : 0
    const ke = jendela(c, 5.6, 6.1, 15.3, 15.8) // 0 hinggap .. 1 terbang
    let pos = KUPU.hinggap, yaw = 0, naik = 0
    if (udara) { const k = halus(u) * 0.25 + u * 0.75; jalurKupu.getPointAt(k, _p); jalurKupu.getTangentAt(k, _t); pos = [_p.x, _p.y, _p.z]; yaw = Math.atan2(-_t.z, _t.x) * klem(Math.min(k, 1 - k) * 7); naik = _t.y }
    const om = t * TAU * 4.2
    const bob = sin(om - 0.6) * 0.035 * ke
    tubuh.position.set(pos[0], pos[1] + bob, pos[2]); tubuh.rotation.set(0, yaw, 0.12 * ke + naik * 0.3)
    // sayap: hinggap = buka-tutup pelan (berjemur), terbang = kepak cepat
    const pelan = 1.45 - 1.15 * halus(0.5 + 0.5 * sin(t * 0.9 - 1))
    for (const w of sayap) {
      const { s, k } = w.userData
      const th = campur(pelan, 0.5 + 0.85 * sin(om - k * 0.35), ke)
      w.rotation.set(-s * th, 0, k ? -0.05 : 0.08)
    }
    gulung.visible = ke > 0.5; julur.visible = ke <= 0.5
    arah(julur, 0.35, -1, 0); julur.scale.y = 1 - ke
    antena.forEach((a, i) => { const s = i ? -1 : 1; arah(a, 0.85, 0.35 + sin(t * 1.5 + i) * 0.06 - ke * 0.1, s * (0.32 + sin(t * 1.1 + i) * 0.04)) })
    for (const k of kaki) { const { ax, s } = k.userData; arah(k, sin(ax) * (1 - ke * 0.4) - ke * 0.5, -1, s * (0.55 - ke * 0.4)) }
  })
}
// taman bunga soka dan tahi ayam, daun mengilap, langit cerah berawan
function habitatKupu() {
  const rnd = acak('taman-kupu')
  // kuntum soka: tabung tipis + empat kelopak; banyak kuntum membentuk kubah bunga (InstancedMesh)
  const kelopak = (a, r, w) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 10)); m.scale.set(r, w, 1); m.rotation.set(-PI / 2, 0, a); m.position.set(cos(a) * r, 0, -sin(a) * r); return m }
  const gKuntum = (() => { const ms = [0, 1, 2, 3].map((i) => kelopak((i * PI) / 2 + 0.4, 0.045, 0.026)); const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.12, 6)); tb.position.y = -0.06; ms.push(tb); return gabung(ms).geometry })()
  const gabungBunga = []
  // pusat-pusat kubah bunga: satu tepat di bawah tempat hinggap
  const pusat = [[0, 0.2, 0, 0.32], [1.6, -0.4, -1.4, 0.3], [-1.7, -0.2, -1.1, 0.34], [2.6, 0.3, -3.2, 0.32], [-0.6, -0.9, -2.6, 0.3], [-3.2, 0.6, -3.6, 0.33], [3.6, -0.8, 0.6, 0.3], [-2.4, -1.0, 1.4, 0.28], [0.9, 0.9, -5.5, 0.35], [-4.6, -0.2, -6, 0.35], [4.8, 0.4, -6.5, 0.35]]
  const kuntum = tebar(gKuntum, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, color: '#FFFFFF' }), pusat.length * 46, (i, o) => {
    const [cx, cy, cz, r] = pusat[Math.floor(i / 46)], k = i % 46, a = k * 2.399, h = Math.sqrt((k + 0.5) / 46)
    const el = Math.acos(1 - h * 0.85) // sebaran di tudung kubah
    const n = new THREE.Vector3(cos(a) * sin(el), cos(el), sin(a) * sin(el))
    o.position.set(cx + n.x * r, cy + n.y * r * 0.8, cz + n.z * r); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); o.rotateY(rnd() * TAU)
    o.scale.setScalar(k < 4 && Math.floor(i / 46) === 0 ? 0.9 : 0.85 + rnd() * 0.3)
  }, () => ['#E8301E', '#F0461E', '#E83A28', '#F25A22', '#D82A1A'][Math.floor(rnd() * 5)])
  gabungBunga.push(kuntum)
  // bunga tahi ayam (Lantana): kubah kecil kuning di tengah, jingga-merah muda di tepi
  const lantana = [[2.2, -0.6, 1.2], [-1.2, -0.7, 0.9], [3.1, -0.2, -1.8], [-3.6, -0.5, -0.6], [1.0, -1.2, -3.4]]
  gabungBunga.push(tebar(gKuntum, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.55, color: '#FFFFFF' }), lantana.length * 24, (i, o) => {
    const [cx, cy, cz] = lantana[Math.floor(i / 24)], k = i % 24, a = k * 2.399, h = Math.sqrt((k + 0.5) / 24), el = Math.acos(1 - h * 0.7)
    const n = new THREE.Vector3(cos(a) * sin(el), cos(el), sin(a) * sin(el))
    o.position.set(cx + n.x * 0.16, cy + n.y * 0.12, cz + n.z * 0.16); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); o.scale.setScalar(0.55)
  }, (i) => { const k = i % 24; return k < 6 ? '#F8D020' : k < 14 ? '#F89A28' : '#F0608A' }))
  // daun soka: lonjong mengilap tersusun di bawah tiap kubah bunga
  const tDaun = teksDaun('soka', { dasar: '#3E8A2E', tepi: '#24601C', urat: '#78B85A', bentuk: 0.42 })
  const gDaun = daunGeo(1.1, 0.4, { gulung: 0.1, lengkung: -0.05, seg: [10, 4] })
  const daun = tebar(gDaun, new THREE.MeshPhysicalMaterial({ map: tDaun, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.4, clearcoat: 0.6 }), (pusat.length + lantana.length) * 8, (i, o) => {
    const p = [...pusat, ...lantana][Math.floor(i / 8)], k = i % 8, a = (k / 8) * TAU + rnd() * 0.3, turun = 0.25 + (k % 2) * 0.35
    o.position.set(p[0] + cos(a) * 0.6, p[1] - turun, p[2] - sin(a) * 0.6); o.rotation.set(0, a, -0.35 - rnd() * 0.3); o.rotation.order = 'YZX'
  }, null, { bayang: false })
  // tangkai dari tiap kubah ke bawah
  const mTangkai = new THREE.MeshStandardMaterial({ color: '#5E7A34', roughness: 0.8 })
  const tangkai = [...pusat, ...lantana].map(([x, y, z]) => mesh(new THREE.CylinderGeometry(0.03, 0.05, 6, 6), mTangkai, [x + 0.05, y - 3.05, z]))
  // semak latar, rumput taman jauh di bawah, awan
  // semak latar: gumpalan bergelombang bertekstur dedaunan
  const tSemak = kanvas(256, 256, (x, w, h) => { x.fillStyle = '#2E5A22'; x.fillRect(0, 0, w, h); const q = acak('semak'); for (let i = 0; i < 700; i++) { x.fillStyle = ['#3E7A2E', '#25481C', '#4E8A36', '#5E9A40'][i % 4]; x.beginPath(); x.ellipse(q() * w, q() * h, 4 + q() * 7, 2 + q() * 3, q() * 3, 0, TAU); x.fill() } })
  tSemak.wrapS = tSemak.wrapT = THREE.RepeatWrapping; tSemak.repeat.set(3, 2)
  const mSemak = new THREE.MeshStandardMaterial({ map: tSemak, bumpMap: tSemak, bumpScale: 4, roughness: 0.95 }), gSemak = batuGeo('semak-taman', 3, 0.16)
  const semak = Array.from({ length: 10 }, (_, i) => mesh(gSemak, mSemak, [(i - 4.5) * 2.8 + rnd(), -2.2 + rnd() * 1.6, -9 - rnd() * 4], [2.2 + rnd(), 1.9 + rnd(), 1.8]))
  const lantai = mesh(new THREE.PlaneGeometry(60, 40), bahan('#6AA040', { kasar: 1 }), [0, -4, -6]); lantai.rotation.x = -PI / 2
  const mAwan = new THREE.MeshBasicMaterial({ color: '#FFFFFF', fog: false })
  const awan = [[-14, 12, -32], [6, 14, -36], [20, 10, -30]].map(([x, y, z]) => grup(...[0, 1, 2, 3].map((k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(2.2 + k * 0.4, 16, 10), mAwan); m.position.set(x + (k - 1.5) * 2.6, y + (k % 2) * 0.8, z); m.scale.y = 0.55; return m })))
  const g = grup(...gabungBunga, daun, ...tangkai, ...semak, lantai, ...awan, kubah([[0, '#6EB4E8'], [0.48, '#BFE3F5'], [0.55, '#E2F2E0'], [1, '#7AAA58']]))
  return { grup: g, latar: '#BFE3F5', tick: (tt) => { awan.forEach((a, i) => { a.position.x = sin(tt * 0.02 + i) * 3 }) } }
}

/* ======================= KALAJENGKING (kalajengking gurun, mis. Leiurus / Hadrurus) =======================
   Kuning jerami: karapas di depan dengan sepasang mata tengah, tujuh tergit punggung yang lebih gelap, sepasang
   pedipalpus besar dengan capit (tangan gembung dan dua jari), delapan kaki, ekor (metasoma) lima ruas yang
   melengkung ke atas punggung, telson menggembung dengan sengat hitam melengkung. Gerak: berjalan dengan empat kaki
   bergantian (kaki 1 dan 3 satu sisi bersama kaki 2 dan 4 sisi lain), berhenti, mengangkat dan membuka capit, ekor
   bergoyang siaga, lalu berjalan lagi. Panggung: gurun pasir berbatu dengan riak pasir, kerikil, batu pasir merah,
   semak kering, bukit batu di kejauhan dalam udara panas. */
const KALA = { P: 10, vmaks: 0.42, L: 0.2, tapak: 0.6 }
KALA.kec = (c) => Math.max(jendela(c, -1, -0.5, 3.2, 3.7), jendela(c, 6.3, 6.8, 11, 12))
KALA.jarak = tempuh((t) => KALA.kec(t % KALA.P) * KALA.vmaks, KALA.P)
function kalajengking() {
  const mKuning = kilap('#B07E34', { kasar: 0.38, lapis: 0.7, kl: 0.2 })
  const mGelap = kilap('#5E3C18', { kasar: 0.35, lapis: 0.8 })
  const mSengat = kilap('#1E140C', { kasar: 0.2 })
  // karapas (prosoma) dan perut beruas (mesosoma) dengan tergit gelap bergaris tepi terang
  const karapas = loft([[0.12, 0.13, 0], [0.28, 0.14, 0], [0.44, 0.13, 0]], [[0, 0.13, 0.05, 0, 3], [0.5, 0.125, 0.055, 0, 3], [1, 0.08, 0.035, 0, 3]], mKuning, { ring: 16, seg: 20 })
  const mataT = [1, -1].map((s) => bulat(0.016, mSengat, [0.33, 0.19, s * 0.018]))
  const mataS = [1, -1].flatMap((s) => [0, 1, 2].map((k) => bulat(0.007, mSengat, [0.42 - k * 0.012, 0.16, s * (0.07 - k * 0.004)])))
  const meso = loft([[-0.42, 0.13, 0], [-0.2, 0.15, 0], [0.0, 0.15, 0], [0.14, 0.14, 0]], [[0, 0.07, 0.04, 0, 3], [0.25, 0.15, 0.06, 0, 3], [0.7, 0.16, 0.065, 0, 3], [1, 0.13, 0.05, 0, 3]], new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 0.7 }), {
    ring: 42, seg: 20, warna: (u, d) => { const r = (u * 7) % 1; return aduk(aduk('#B08840', '#5A3A18', klem(d.y * 1.2)), '#D8B470', r > 0.86 ? 0.7 : 0) },
  })
  // ekor: lima ruas bersendi + telson dengan sengat; tiap sendi menekuk ke atas-depan
  const ruasEkor = [[0.12, 0.06, 0.056], [0.12, 0.057, 0.054], [0.13, 0.055, 0.052], [0.14, 0.053, 0.05], [0.16, 0.052, 0.046]]
  const ekor = []
  let induk = null
  ruasEkor.forEach(([len, r0, r1], i) => {
    const sd = new THREE.Group(), m = tungkai(len, r0, r1, mKuning, 10); m.scale.z = 0.9; sd.add(m)
    if (i === 4) m.material = mGelap
    if (induk) { sd.position.y = -ruasEkor[i - 1][0]; induk.add(sd) } else sd.position.set(-0.41, 0.14, 0)
    ekor.push(sd); induk = sd
  })
  const telson = new THREE.Group(); telson.position.y = -0.17; ekor[4].add(telson)
  const vesikel = bulat(0.064, mKuning, [0, -0.06, 0], [0.85, 1.25, 0.85])
  const aculeus = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.12, 0], [0.0, -0.17, 0], [0.025, -0.21, 0], [0.06, -0.225, 0]].map((v) => new THREE.Vector3(...v))), 12, 0.011, 6), mSengat)
  telson.add(vesikel, aculeus, mesh(new THREE.ConeGeometry(0.011, 0.03, 6), mSengat, [0.074, -0.226, 0], null))
  telson.children[2].rotation.z = -PI / 2
  // pedipalpus: lengan dua ruas lalu tangan gembung dengan jari tetap dan jari bergerak
  const palpus = [1, -1].map((s) => {
    const akar = new THREE.Group(); akar.position.set(0.42, 0.13, s * 0.07)
    const lengan1 = new THREE.Group(); lengan1.add(tungkai(0.2, 0.045, 0.04, mKuning, 10)); akar.add(lengan1)
    const lengan2 = new THREE.Group(); lengan2.position.y = -0.2; lengan2.add(tungkai(0.17, 0.045, 0.05, mKuning, 10)); lengan1.add(lengan2)
    const tangan = new THREE.Group(); tangan.position.y = -0.17; lengan2.add(tangan)
    tangan.add(bulat(0.08, mKuning, [0, -0.09, 0], [0.8, 1.3, 0.75]))
    const jariT = poros([0.025, -0.18, 0], tungkai(0.15, 0.026, 0.007, mGelap, 8)); jariT.rotation.z = -0.12
    const jariG = poros([-0.03, -0.17, 0], tungkai(0.15, 0.024, 0.007, mGelap, 8))
    tangan.add(jariT, jariG)
    return { akar, lengan1, lengan2, tangan, jariG, s }
  })
  // delapan kaki: empat pasang di sisi karapas
  const kaki = [[0.34, 0.12, 0.08, 0.58, 0.4, 0.75, 0.17, 0.2], [0.27, 0.12, 0.1, 0.36, 0.55, 1.2, 0.19, 0.23], [0.2, 0.12, 0.11, 0.06, 0.6, 1.8, 0.2, 0.25], [0.13, 0.12, 0.11, -0.25, 0.55, 2.4, 0.22, 0.27]]
    .flatMap(([hx, hy, hz, fx, fz, al, a, b], j) => [1, -1].map((s) => kakiSerangga({ a, b, r: [0.028, 0.022, 0.015], tar: 0.12, mat: mKuning, matT: mGelap, h: [hx, hy, s * hz], f: [fx, s * fz], s, alpha: al, f0: (j % 2 === 0) === (s > 0) ? 0 : 0.5, kutub: [0, 1, s * 0.5], angkat: 0.06, rTar: 0.01 })))
  const badan = grup(karapas, ...mataT, ...mataS, meso, ekor[0], ...palpus.map((p) => p.akar))
  const g = grup(badan, ...kaki.map((k) => k.kk.grup), pembatas([-1, 0, -0.7], [1, 0.85, 0.7]))
  return hidup(g, (t) => {
    const c = t % KALA.P, d = KALA.jarak(t), v = KALA.kec(c)
    const siaga = jendela(c, 3.6, 4.2, 5.8, 6.4)
    const fase = (d * KALA.tapak) / KALA.L
    const dy = abs(sin(fase * TAU)) * 0.006 * v
    badan.position.y = dy + siaga * 0.03; badan.rotation.z = siaga * 0.06
    badan.rotation.y = sin(fase * TAU) * 0.025 * v
    // ekor melengkung di atas punggung, bergoyang; saat siaga melengkung lebih tinggi dan bergetar
    arah(ekor[0], -1, 0.55 + siaga * 0.3, 0)
    const goyang = sin(t * 1.6) * 0.05 + sin(t * 9) * 0.03 * siaga
    ekor.forEach((sd, i) => { if (i) { sd.rotation.set(goyang * (i % 2 ? 1 : -0.6), 0, -(0.56 + siaga * 0.08)) } })
    ekor[1].rotation.y = sin(t * 1.1) * 0.1
    telson.rotation.z = -0.6 - siaga * 0.25 + sin(t * 9) * 0.06 * siaga
    // capit: terjulur ke depan saat berjalan, diangkat dan dibuka saat siaga
    for (const { akar, lengan2, tangan, jariG, s } of palpus) {
      arah(akar, 0.35, 0.25 + siaga * 0.4, s * 1)
      lengan2.rotation.set(0, 0, 0); arah(lengan2, 1, 0.05 + siaga * 0.25, -s * 0.55, akar)
      tangan.rotation.set(0, 0, 0); arah(tangan, 1, 0.08 + siaga * 0.2, s * 0.05, lengan2)
      tangan.quaternion.premultiply(_q.copy(lengan2.quaternion).invert()).premultiply(_q.copy(akar.quaternion).invert())
      jariG.rotation.set(0, 0, 0.1 + (0.45 * siaga + 0.12 * Math.max(0, sin(t * 2.2 + s))) )
    }
    atasKaki(kaki, fase, KALA.L, KALA.tapak, v, badan.position.y)
  })
}
// gurun pasir berbatu: riak pasir, kerikil, batu pasir merah, semak kering, bukit batu di kejauhan
function habitatKala(r) {
  const d = (t) => r.geser(t), L = 14, rnd = acak('gurun')
  const t = tanahGeser((x, w, h) => {
    x.fillStyle = '#C89C5E'; x.fillRect(0, 0, w, h)
    const q = acak('riak')
    for (let i = 0; i < 40; i++) { const y0 = (i / 40) * h; x.strokeStyle = i % 2 ? 'rgba(150,110,60,.35)' : 'rgba(255,236,190,.45)'; x.lineWidth = 3 + q() * 3; x.beginPath(); for (let k = 0; k <= 32; k++) { const u = (k / 32) * w, y = y0 + sin((k / 32) * TAU * 2 + i) * 4 + sin((k / 32) * TAU * 5 + i * 3) * 1.5; k ? x.lineTo(u, y) : x.moveTo(u, y) } x.stroke() }
    for (let i = 0; i < 3000; i++) { x.fillStyle = ['#B8925A', '#E8CC96', '#A07A48', '#F2DCAA'][Math.floor(q() * 4)]; x.fillRect(q() * w, q() * h, 1.5, 1.5) }
  }, { ulang: [7, 4.5], timbul: 2.5 })
  const isi = new THREE.Group()
  isi.add(tebar(batuGeo('kerikil-gurun', 1, 0.3), bahan('#FFFFFF', { kasar: 0.85 }), 300, (i, o) => { const s = 0.015 + rnd() ** 2.2 * 0.11; o.position.set((rnd() - 0.5) * L, s * 0.3, -6 + rnd() * 8.5); o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); o.scale.set(s, s * 0.65, s) }, () => ['#A0704A', '#C89060', '#8A5A3A', '#D8B080', '#7A6050'][Math.floor(rnd() * 5)]))
  // batu pasir besar berlapis
  const mBatu = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.95, map: kanvas(256, 256, (x, w, h) => { x.fillStyle = '#B06A40'; x.fillRect(0, 0, w, h); const q = acak('lapisan'); for (let i = 0; i < 30; i++) { x.fillStyle = ['#C8804A', '#9A5634', '#D89A62', '#A86038'][i % 4]; x.fillRect(0, q() * h, w, 2 + q() * 8) } for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(60,30,10,.2)'; x.fillRect(q() * w, q() * h, 2, 2) } }) })
  const gBatu = batuGeo('batu-besar', 2, 0.22)
  ;[[-4.5, -2.6, 1.1], [-1.2, -3.4, 0.8], [2.6, -2.8, 1.2], [5.4, -3.6, 0.9], [0.8, 1.6, 0.3], [-3.2, 1.5, 0.25], [4.2, 1.4, 0.22], [-6, -5, 1.8], [1.5, -5.5, 1.6]].forEach(([x, z, sk]) => { const m = mesh(gBatu, mBatu, [x, sk * 0.35, z], [sk * 1.3, sk * 0.8, sk]); m.rotation.y = rnd() * TAU; isi.add(m) })
  // semak kering bercabang
  const mSemak = new THREE.MeshStandardMaterial({ color: '#7A6448', roughness: 1 })
  for (let i = 0; i < 4; i++) {
    const x0 = (rnd() - 0.5) * L, z0 = -1.6 - rnd() * 3.4, cabang = []
    for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, h = 0.7 + rnd() * 0.9; const pts = [[x0, 0, z0], [x0 + cos(a) * 0.2, h * 0.5, z0 + sin(a) * 0.2], [x0 + cos(a) * 0.55, h, z0 + sin(a) * 0.55]]; cabang.push(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 8, 0.018, 4), mSemak)) }
    isi.add(...cabang)
  }
  const ulang = ulangGeser(isi, L)
  // bukit batu (mesa) di kejauhan, bergeser lebih lambat (paralaks)
  const mBukit = bahan('#C8885A', { kasar: 1 })
  const jauh = grup(...[[-9, -20, 6, 4], [0, -24, 9, 5], [10, -21, 7, 3.5]].map(([x, z, w, h]) => mesh(new THREE.CylinderGeometry(w * 0.8, w, h, 7), mBukit, [x, h / 2, z])))
  const bukit = ulangGeser(jauh, 36, 0.15)
  return {
    grup: grup(t.m, ulang.g, bukit.g, kubah([[0, '#7EB8E8'], [0.42, '#CFE4EE'], [0.5, '#F2DEB4'], [1, '#C8A070']])),
    latar: '#EAD6AC',
    tick: (tt) => { const dd = d(tt); t.tick(dd); ulang.tick(dd); bukit.tick(dd) },
  }
}

export const RESEP_SERANGGA = {
  kumbang: R(kumbang, habitatKumbang, { geser: (t) => KUMBANG.jarak(t), kamera: 'serong', jarak: 0.95, siap: kabut('#A8BE92', 6, 20, { matahari: '#FFF2D8', kuat: 1.9 }) }),
  kepik: R(kepik, habitatKepik, { kamera: 'serong', jarak: 0.9, siap: kabut('#B8D890', 7, 24, { matahari: '#FFF6E0', kuat: 1.8 }) }),
  jangkrik: R(jangkrik, habitatJangkrik, { geser: (t) => (Math.floor(t / JANGKRIK.P) + halus(JANGKRIK.lompat(t % JANGKRIK.P))) * JANGKRIK.jd, kamera: 'serong', jarak: 0.95, siap: kabut('#6A4A62', 6, 22, { env: 0.55, matahari: '#FFA066', kuat: 2.2, posisi: [-2, 3.5, 4], langit: '#8A7AC0', bumi: '#3A2E22', kuatLangit: 0.8 }) }),
  'kupu-kupu': R(kupuKupu, habitatKupu, { kamera: 'serong', jarak: 0.95, siap: kabut('#CFE6EC', 8, 28, { matahari: '#FFF6E2', kuat: 2.0 }) }),
  kalajengking: R(kalajengking, habitatKala, { geser: (t) => KALA.jarak(t), kamera: 'serong', jarak: 0.95, siap: kabut('#E6CFA0', 7, 30, { matahari: '#FFF0D0', kuat: 1.7, posisi: [3, 7, 2], env: 0.8 }) }),
  semut: R(buatSemut, habitatSemut, { geser: (t) => SEMUT.v * t, kamera: 'serong', jarak: 0.95, siap: kabut('#B8AE94', 5, 17) }),
}
