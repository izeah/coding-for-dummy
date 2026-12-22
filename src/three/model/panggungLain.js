import { THREE, acak, bahan, bola, grup, kotak, tabung, kerucut, kanvas, pipa, TAU } from './alat.js'

/* Panggung tempat hidup untuk hewan revisi (hewanLain.js). Dipanggil lewat entri `lain` di panggung.js:
   resep memberi `tempat` (nama panggung di bawah) dan `tempatLain: panggungLain`.
   Ukuran mengikuti model baku (sisi terpanjang 2, alas y = 0, menghadap +X). Benda yang bergeser memakai
   r.geser(t) (jarak tempuh hewan pada waktu t, supaya lompatan katak/monyet pas mendarat) atau r.laju * t. */

const PANJANG = 18
const jarak = (r, t) => (r.geser ? r.geser(t) : (r.laju ?? 0) * t)
const bungkus = (x) => ((((x + PANJANG / 2) % PANJANG) + PANJANG) % PANJANG) - PANJANG / 2
// benda yang bergeser ke -X sejauh jarak tempuh hewan (kali faktor paralaks), muncul lagi di kanan
function arus(items, faktor = 1) {
  const g = grup(...items)
  items.forEach((o) => { o.userData.x0 = o.position.x })
  return { g, tick: (d) => { for (const o of items) o.position.x = bungkus(o.userData.x0 - d * faktor) } }
}
function bayangan(r = 2.2, op = 0.25) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.ShadowMaterial({ opacity: op }))
  m.rotation.x = -Math.PI / 2; m.position.y = 0.002; m.receiveShadow = true
  return m
}
// tanah memanjang bertekstur; teksturnya digeser supaya tanah tampak lewat di bawah kaki
function tanah(warna, gambar, { lebar = 4.4, z = 0, ulang = 6, kasar = 1, y = 0 } = {}) {
  const tex = kanvas(256, 256, gambar)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(ulang * (PANJANG / 16), ulang * (lebar / 16) * 4)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(PANJANG, lebar), new THREE.MeshStandardMaterial({ color: warna, map: tex, roughness: kasar }))
  m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); m.receiveShadow = true
  const satuan = PANJANG / tex.repeat.x
  return { m, tick: (d) => { tex.offset.x = d / satuan } }
}
const bintikTanah = (c1, c2, n = 500) => (x, w, h) => {
  x.fillStyle = c1; x.fillRect(0, 0, w, h)
  const rnd = acak(c1 + c2)
  for (let i = 0; i < n; i++) { x.fillStyle = rnd() > 0.5 ? c2 : 'rgba(255,255,255,.18)'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 1 + rnd() * 4, 1 + rnd() * 3, rnd() * 3, 0, TAU); x.fill() }
}
// air beriak (permukaan sungai, laut, kolam)
function air(w, d, warna, pos, { kuat = 0.03, op = 0.9 } = {}) {
  const geo = new THREE.PlaneGeometry(w, d, 48, 24); geo.rotateX(-Math.PI / 2)
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: warna, roughness: 0.15, metalness: 0.1, transparent: true, opacity: op }))
  m.position.set(...pos); m.receiveShadow = true
  const p = geo.attributes.position
  return { m, tick: (t, d) => { for (let i = 0; i < p.count; i++) { const x = p.getX(i) + d, z = p.getZ(i); p.setY(i, Math.sin(x * 2.1 + t * 1.8) * kuat + Math.sin(z * 2.7 - t * 1.3) * kuat * 0.7) } p.needsUpdate = true; geo.computeVertexNormals() } }
}
// tumbuhan kecil
const pakis = (rnd, s = 1, c = '#3F8F3A') => { const m = bahan(c, { kasar: 0.9 }); return grup(...Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * TAU; const d = kerucut(0.05 * s, 0.55 * s, m, [Math.cos(a) * 0.18 * s, 0.2 * s, Math.sin(a) * 0.18 * s], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9], 4); d.scale.z = 0.25; return d })) }
const batu = (rnd, s = 1, c = '#8C8780') => { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 * s, 0), bahan(c, { kasar: 0.95 })); b.scale.set(1.3, 0.6 + rnd() * 0.3, 1); b.position.y = 0.05 * s; b.castShadow = true; b.receiveShadow = true; return grup(b) }
const pohon = (rnd, s = 1, daun = '#3E8A3E') => grup(tabung(0.12 * s, 0.17 * s, 2.4 * s, bahan('#6B4A33', { kasar: 0.95 }), [0, 1.2 * s, 0], null, 10), bola(0.75 * s, bahan(daun, { kasar: 0.95 }), [0, 2.5 * s, 0], [1.1, 0.8, 1.1]), bola(0.55 * s, bahan(daun, { kasar: 0.95 }), [0.4 * s, 2.2 * s, 0.2 * s]), bola(0.5 * s, bahan(daun, { kasar: 0.95 }), [-0.4 * s, 2.25 * s, -0.1 * s]))
const rumputTinggi = (rnd, c = '#5D9B3C') => grup(...Array.from({ length: 6 }, (_, i) => kerucut(0.02, 0.35 + rnd() * 0.35, bahan(c, { kasar: 1 }), [(rnd() - 0.5) * 0.15, 0.2, (rnd() - 0.5) * 0.15], [(rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.4], 4)))
const sebar = (n, buat, { zMin, zMax, hindar = 0.6, rnd, y = 0 }) => Array.from({ length: n }, (_, i) => {
  let z = zMin + rnd() * (zMax - zMin)
  if (Math.abs(z) < hindar) z = Math.sign(z || 1) * (hindar + rnd() * 0.4)
  const o = buat(rnd, i); o.position.set(-PANJANG / 2 + (i + rnd() * 0.6) * (PANJANG / n), y, z); o.rotation.y = rnd() * TAU
  return o
})

const P = {
  // zaman purba: tanah berdebu, pakis, sikas, batu, gunung api berasap di kejauhan
  purba: (r) => {
    const rnd = acak('purba')
    const t = tanah(r.warnaTanah ?? '#B49A62', bintikTanah('#c9b07a', '#9a8050'), { ulang: 5 })
    const a = arus([...sebar(14, (q, i) => (i % 3 ? pakis(q, 0.9 + q() * 0.6, '#5E8E2E') : batu(q, 1 + q())), { zMin: -2.2, zMax: 2, rnd }),
      ...sebar(5, (q) => grup(tabung(0.07, 0.1, 0.7, bahan('#7A5A3A'), [0, 0.35, 0], null, 8), ...Array.from({ length: 8 }, (_, k) => { const ang = (k / 8) * TAU; const d = kerucut(0.06, 0.8, bahan('#4E8A2E', { kasar: 0.9 }), [Math.cos(ang) * 0.3, 0.85, Math.sin(ang) * 0.3], [Math.sin(ang) * 1.6, 0, -Math.cos(ang) * 1.6], 4); d.scale.z = 0.3; return d })), { zMin: -3.5, zMax: -2.2, rnd })])
    const g = grup(t.m, a.g, bayangan(2.4))
    if (!r.tanpaGunung) {
      const asap = Array.from({ length: 6 }, (_, i) => { const b = bola(0.5, bahan('#8A8078', { buram: 0.6 }), [0, 0, 0]); b.castShadow = false; b.userData.f = i / 6; return b })
      const gunung = grup(kerucut(2.6, 3.2, bahan('#6E5A4A', { kasar: 1 }), [0, 1.6, 0], null, 9), kerucut(0.75, 0.3, bahan('#E8502A', { sinar: '#FF5A1A', kuat: 1.2 }), [0, 3.1, 0], [Math.PI, 0, 0], 9), ...asap)
      gunung.position.set(-3, -0.3, -9); gunung.traverse((o) => { o.castShadow = false })
      g.add(gunung)
      return { grup: g, latar: '#F4D3A0', tick: (tt) => { const d = jarak(r, tt); t.tick(d); a.tick(d); asap.forEach((b) => { const f = (tt * 0.12 + b.userData.f) % 1; b.position.set(f * 1.6, 3.3 + f * 3, 0); b.scale.setScalar(0.6 + f * 2) }) } }
    }
    return { grup: g, latar: r.latar ?? '#F2E2C0', tick: (tt) => { const d = jarak(r, tt); t.tick(d); a.tick(d) } }
  },
  // lantai hutan: pohon besar di belakang, pakis dan semak di sekitar
  hutan: (r) => {
    const rnd = acak('hutan')
    const t = tanah(r.warnaTanah ?? '#6F7F3A', bintikTanah('#7d8c45', '#5a4a2a', 700), { ulang: 5 })
    const dekat = arus(sebar(16, (q, i) => (i % 4 === 0 ? batu(q, 0.8, '#7A7A6A') : pakis(q, 0.8 + q() * 0.7, i % 2 ? '#3F8F3A' : '#2F7A35')), { zMin: -2.4, zMax: 2.2, rnd }))
    const jauh = arus(sebar(7, (q, i) => pohon(q, 1 + q() * 0.4, i % 2 ? '#2F7A35' : '#3E8A3E'), { zMin: -5.5, zMax: -3.2, rnd }), 0.6)
    return { grup: grup(t.m, dekat.g, jauh.g, bayangan(2.4)), latar: '#CFE8C4', tick: (tt) => { const d = jarak(r, tt); t.tick(d); dekat.tick(d); jauh.tick(d) } }
  },
  // dahan pohon mendatar (orang utan bergelantungan, monyet melompat, burung hantu bertengger malam hari)
  dahan: (r) => {
    const rnd = acak('dahan')
    const y = r.tinggiDahan ?? -0.07, rad = r.tebalDahan ?? 0.07
    const kulit = kanvas(256, 64, (x, w, h) => { x.fillStyle = '#7a5638'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { x.strokeStyle = i % 2 ? '#5a3c24' : '#93704e'; x.lineWidth = 1 + (i % 3); x.beginPath(); const yy = (i * 37) % h; x.moveTo(0, yy); x.bezierCurveTo(w * 0.3, yy + 6, w * 0.6, yy - 6, w, yy); x.stroke() } })
    kulit.wrapS = kulit.wrapT = THREE.RepeatWrapping; kulit.repeat.set(PANJANG / 2, 1)
    const batang = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, PANJANG, 16), new THREE.MeshStandardMaterial({ map: kulit, roughness: 0.95 }))
    batang.rotation.z = Math.PI / 2; batang.position.y = y; batang.castShadow = true; batang.receiveShadow = true
    const malam = !!r.malam
    const rimbun = arus(sebar(9, (q, i) => {
      const d = bahan(malam ? '#2C4A3A' : i % 2 ? '#3E8A3E' : '#4F9E45', { kasar: 0.9 })
      const daun = grup(...Array.from({ length: 5 }, (_, k) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), d); b.scale.set(1.6, 0.2, 0.8); b.position.set((q() - 0.5) * 0.4, (q() - 0.3) * 0.2, (q() - 0.5) * 0.4); b.rotation.set(q(), q() * 3, q()); return b }))
      const ranting = tabung(0.015, 0.025, 0.4, bahan('#6B4A33'), [0, 0.1, 0], [0.6, 0, 0], 6)
      return grup(ranting, daun)
    }, { zMin: -0.5, zMax: 0.5, hindar: 0.2, rnd, y }))
    rimbun.g.children.forEach((c) => { c.position.z = (rnd() > 0.5 ? 1 : -1) * (0.12 + rnd() * 0.2); c.rotation.y = 0 })
    const jauh = arus(sebar(6, (q) => grup(tabung(0.25, 0.32, 9, bahan(malam ? '#2A2630' : '#5E4632', { kasar: 1 }), [0, 0, 0], null, 10), bola(1.4, bahan(malam ? '#1F3A30' : '#3A7A3A', { kasar: 1 }), [0, 4.2, 0], [1.2, 0.8, 1.2])), { zMin: -7, zMax: -4.5, rnd, y: y - 3 }), 0.5)
    const g = grup(batang, rimbun.g, jauh.g)
    let latar = '#CBE7D4'
    if (malam) {
      latar = '#18233F'
      const bulan = bola(0.7, bahan('#FFF6D8', { sinar: '#FFF1C0', kuat: 1 }), [2.5, 3.2, -9]); bulan.castShadow = false
      const pos = []
      for (let i = 0; i < 150; i++) pos.push((rnd() - 0.5) * 30, rnd() * 10 - 1, -10 - rnd() * 4)
      const bintang = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), new THREE.PointsMaterial({ color: '#FFFFFF', size: 0.06 }))
      g.add(bulan, bintang)
    }
    const satuan = PANJANG / kulit.repeat.x
    return { grup: g, latar, tick: (tt) => { const d = jarak(r, tt); kulit.offset.x = -d / satuan; rimbun.tick(d); jauh.tick(d) } }
  },
  // es kutub: hamparan salju, bongkah es, laut gelap di belakang, salju turun
  es: (r) => {
    const rnd = acak('es')
    const t = tanah('#F2F7FC', bintikTanah('#f4f8fc', '#dbe8f4', 300), { lebar: 4.2, z: -0.2, ulang: 4, kasar: 0.7 })
    const laut = air(PANJANG, 6, '#2F6B9A', [0, -0.12, -5], { kuat: 0.04 })
    const esM = bahan('#D9ECF8', { kasar: 0.25 }), esM2 = bahan('#BFE0F4', { kasar: 0.2 })
    const a = arus(sebar(10, (q, i) => { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + q() * 0.3, 0), i % 2 ? esM : esM2); b.scale.set(1.3, 0.55 + q() * 0.5, 1); b.position.y = 0.06; b.castShadow = true; b.receiveShadow = true; return grup(b) }, { zMin: -2.3, zMax: 1.9, rnd }))
    const floe = arus(sebar(5, (q) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6 + q() * 0.5, 0.7 + q() * 0.5, 0.15, 7), esM); return grup(b) }, { zMin: -6, zMax: -3.5, rnd, y: -0.08 }), 0.7)
    const salju = Array.from({ length: 40 }, () => { const b = bola(0.018, bahan('#FFFFFF', { sinar: '#FFFFFF', kuat: 0.3 }), [(rnd() - 0.5) * 6, rnd() * 3.5, (rnd() - 0.5) * 4]); b.castShadow = false; return b })
    return { grup: grup(t.m, laut.m, a.g, floe.g, ...salju, bayangan(2.2, 0.18)), latar: '#CFE6F5', tick: (tt, dt) => { const d = jarak(r, tt); t.tick(d); laut.tick(tt, d * 0.7); a.tick(d); floe.tick(d); salju.forEach((b, i) => { b.position.y -= dt * (0.25 + (i % 4) * 0.06); b.position.x += Math.sin(tt + i) * 0.002 - dt * 0.2; if (b.position.y < 0) { b.position.y = 3.5; b.position.x = (rnd() - 0.5) * 6 } }) } }
  },
  // pantai berbatu: pasir dan batu di depan, laut berombak di belakang
  pantai: (r) => {
    const rnd = acak('pantai')
    const t = tanah('#E6D2A2', bintikTanah('#e6d2a2', '#c8b282', 600), { lebar: 3.6, z: 0.3, ulang: 5 })
    const laut = air(PANJANG, 7, '#2F86B8', [0, -0.05, -4.8], { kuat: 0.05 })
    const buih = arus(Array.from({ length: 10 }, (_, i) => { const b = bola(0.12, bahan('#FFFFFF', { buram: 0.85 }), [-PANJANG / 2 + i * 1.8, 0.0, -1.45], [3, 0.2, 0.8]); b.castShadow = false; return b }))
    const a = arus(sebar(12, (q, i) => (i % 3 === 0 ? grup(...Array.from({ length: 3 }, (_, k) => bola(0.05, bahan(['#F2E8D8', '#E8C8B0', '#D8D0C8'][k]), [(q() - 0.5) * 0.3, 0.02, (q() - 0.5) * 0.3], [1, 0.5, 1]))) : batu(q, 1.2 + q() * 1.5, i % 2 ? '#7E838A' : '#6A6F76')), { zMin: -1.3, zMax: 2, rnd }))
    return { grup: grup(t.m, laut.m, buih.g, a.g, bayangan(2.4)), latar: '#BFE2F4', tick: (tt) => { const d = jarak(r, tt); t.tick(d); laut.tick(tt, d); buih.tick(d + Math.sin(tt) * 0.2); a.tick(d) } }
  },
  // tepi sungai: tanah berlumpur, alang-alang, air sungai di belakang
  sungai: (r) => {
    const rnd = acak('sungai')
    const t = tanah('#9C8A5E', bintikTanah('#a08c5e', '#7a6844', 700), { lebar: 3.4, z: 0.5, ulang: 5 })
    const sungai = air(PANJANG, 6, '#5E8A6A', [0, -0.06, -4.1], { kuat: 0.025 })
    const a = arus([...sebar(12, (q, i) => (i % 3 === 0 ? batu(q, 1 + q(), '#7A766A') : rumputTinggi(q, i % 2 ? '#6E9E3C' : '#8AA848')), { zMin: -1.2, zMax: 2.1, rnd }),
      ...sebar(10, (q) => rumputTinggi(q, '#5E8E38'), { zMin: -7, zMax: -6.2, rnd })])
    return { grup: grup(t.m, sungai.m, a.g, bayangan(2.4)), latar: '#D2E8CC', tick: (tt) => { const d = jarak(r, tt); t.tick(d); sungai.tick(tt, d * 0.3); a.tick(d) } }
  },
  // kolam teratai: daun teratai mengapung; katak melompat dari daun ke daun (jarakDaun = jarak satu lompatan)
  kolam: (r) => {
    const rnd = acak('kolam')
    const kolam = air(PANJANG, 12, '#3E8E86', [0, -0.05, 0], { kuat: 0.012 })
    const jd = r.jarakDaun ?? 2
    const daunM = bahan('#4E9E3A', { kasar: 0.6 }), urat = bahan('#3E8A2E', { kasar: 0.6 })
    const teratai = (s) => {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.5 * s, 0.04, 32, 1, false, 0.25, TAU - 0.5), daunM)
      d.castShadow = true; d.receiveShadow = true
      return grup(d, ...Array.from({ length: 6 }, (_, k) => kotak(0.45 * s, 0.006, 0.012, urat, [Math.cos(0.6 + k) * 0.22 * s, 0.022, Math.sin(0.6 + k) * 0.22 * s], [0, -(0.6 + k), 0], 0)))
    }
    const n = Math.max(3, Math.round(PANJANG / jd))
    const utama = arus(Array.from({ length: n }, (_, i) => { const d = teratai(i % 2 ? 1.05 : 1.2); d.position.set(-PANJANG / 2 + i * (PANJANG / n), -0.02, 0); d.rotation.y = rnd() * TAU; return d }))
    const lain = arus(sebar(12, (q, i) => (i % 4 === 0 ? grup(teratai(0.6), ...Array.from({ length: 8 }, (_, k) => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), bahan(k % 2 ? '#F7A8C8' : '#FBC8DC')); p.scale.set(0.5, 1.3, 0.5); p.position.set(Math.cos(k) * 0.06, 0.12, Math.sin(k) * 0.06); p.rotation.set(Math.sin(k) * 0.6, 0, -Math.cos(k) * 0.6); return p })) : teratai(0.5 + q() * 0.5)), { zMin: -3, zMax: 2.4, hindar: 0.9, rnd, y: -0.02 }))
    const alang = arus(sebar(10, (q) => rumputTinggi(q, '#5E8E38'), { zMin: -6, zMax: -5, rnd }), 0.8)
    return { grup: grup(kolam.m, utama.g, lain.g, alang.g), latar: '#CBE8D8', tick: (tt) => { const d = jarak(r, tt); kolam.tick(tt, d * 0.2); utama.tick(d); lain.tick(d); alang.tick(d) } }
  },
  // lantai bertekstur yang bergeser: ubin dapur (kecoak) atau permukaan daun (ulat)
  lantai: (r) => {
    const daun = r.jenisLantai === 'daun'
    const gambar = daun
      ? (x, w, h) => { x.fillStyle = '#6DB34E'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8CCB66'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); x.lineWidth = 3; for (let i = -1; i < 5; i++) { x.beginPath(); x.moveTo(i * 64, h / 2); x.quadraticCurveTo(i * 64 + 40, h * 0.3, i * 64 + 70, 0); x.moveTo(i * 64, h / 2); x.quadraticCurveTo(i * 64 + 40, h * 0.7, i * 64 + 70, h); x.stroke() } }
      : (x, w, h) => { x.fillStyle = '#d9cbb3'; x.fillRect(0, 0, w, h); const rnd = acak('ubin'); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#f1e8d8' : '#ece0cb'; x.fillRect(i * 128 + 4, j * 128 + 4, 120, 120); for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(180,160,130,.25)'; x.fillRect(i * 128 + 4 + rnd() * 116, j * 128 + 4 + rnd() * 116, 3, 3) } } }
    const t = tanah('#FFFFFF', gambar, { lebar: 6, ulang: daun ? 2.2 : 3.5, kasar: daun ? 0.6 : 0.35 })
    const g = grup(t.m, bayangan(2.4, 0.3))
    let remah = null
    if (!daun) { const rnd = acak('remah'); remah = arus(sebar(8, (q) => grup(bola(0.02 + q() * 0.025, bahan(q() > 0.5 ? '#C89A5A' : '#E8D0A0'), [0, 0.015, 0], [1.4, 0.6, 1])), { zMin: -1.5, zMax: 1.5, hindar: 0.5, rnd })); g.add(remah.g) }
    return { grup: g, latar: daun ? '#CFEBC2' : '#F2E9DA', tick: (tt) => { const d = jarak(r, tt); t.tick(d); remah?.tick(d) } }
  },
  // langit malam: bulan, bintang, awan gelap lewat (kelelawar terbang)
  malam: (r) => {
    const rnd = acak('malam')
    const awanM = bahan('#3A4670', { kasar: 1, buram: 0.85 })
    const awan = arus(Array.from({ length: 6 }, (_, i) => { const c = grup(...Array.from({ length: 4 }, (_, k) => bola(0.35 + rnd() * 0.25, awanM, [(k - 1.5) * 0.4, rnd() * 0.2, 0]))); c.position.set(-PANJANG / 2 + i * 3, -1.2 + rnd() * 3, -2.5 - rnd() * 2.5); c.traverse((o) => { o.castShadow = false }); return c }), 1)
    const bulan = bola(0.8, bahan('#FFF6D8', { sinar: '#FFF1C0', kuat: 1 }), [-2.2, 2.4, -9]); bulan.castShadow = false
    const pos = []
    for (let i = 0; i < 160; i++) pos.push((rnd() - 0.5) * 34, rnd() * 14 - 4, -11 - rnd() * 3)
    const bintang = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), new THREE.PointsMaterial({ color: '#FFFFFF', size: 0.07 }))
    return {
      grup: grup(awan.g, bulan, bintang),
      latar: '#1A2448',
      tick: (tt) => awan.tick(jarak(r, tt)),
      apung: (m, tt) => { m.position.y = Math.sin(tt * 1.6) * 0.06 },
    }
  },
  // halaman peternakan: tanah berjerami, pagar kayu, tumpukan jerami, lumbung merah di kejauhan (ayam jago, kalkun)
  peternakan: (r) => {
    const rnd = acak('ternak')
    const t = tanah('#B89A62', (x, w, h) => { bintikTanah('#b89a62', '#8a6e42', 500)(x, w, h); for (let i = 0; i < 160; i++) { x.strokeStyle = i % 2 ? '#E8C870' : '#D4AE52'; x.lineWidth = 1.5; const px = Math.random() * w, py = Math.random() * h, a = Math.random() * TAU; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 14, py + Math.sin(a) * 14); x.stroke() } }, { ulang: 4 })
    const kayu = bahan('#A07850', { kasar: 0.95 }), kayu2 = bahan('#8A6440', { kasar: 0.95 })
    const pagar = arus(Array.from({ length: 12 }, (_, i) => grup(kotak(0.12, 1.1, 0.12, kayu2, [0, 0.55, 0]), kotak(1.5, 0.1, 0.05, kayu, [0.75, 0.8, 0.05]), kotak(1.5, 0.1, 0.05, kayu, [0.75, 0.4, 0.05])).translateX(-PANJANG / 2 + i * 1.5).translateZ(-2.6)))
    const jerami = bahan('#E2C064', { kasar: 1 })
    const a = arus([...sebar(5, (q) => grup(kotak(0.9, 0.5, 0.55, jerami, [0, 0.25, 0], null, 0.06)), { zMin: -2.2, zMax: -1.4, rnd }),
      ...sebar(14, (q, i) => (i % 3 === 0 ? batu(q, 0.7) : rumputTinggi(q, i % 2 ? '#7BAA48' : '#94B254')), { zMin: -1.4, zMax: 2.2, rnd })])
    const merah = bahan('#B0392E', { kasar: 0.9 }), putih = bahan('#F2EEE4', { kasar: 0.9 })
    const atap = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 3.2, 3, 1), bahan('#5A4A44', { kasar: 0.9 })); atap.rotation.set(Math.PI / 2, 0, Math.PI / 2); atap.scale.set(1, 1, 0.7); atap.position.y = 2.7
    const lumbung = grup(kotak(3, 2.2, 3, merah, [0, 1.1, 0], null, 0), atap, kotak(1.1, 1.4, 0.05, putih, [0, 0.7, 1.52], null, 0), kotak(0.12, 1.5, 0.06, putih, [0, 0.72, 1.54], [0, 0, 0.7], 0), kotak(0.12, 1.5, 0.06, putih, [0, 0.72, 1.54], [0, 0, -0.7], 0))
    const jauh = arus([lumbung.translateX(-4).translateZ(-11), pohon(rnd, 1.3).translateX(1).translateZ(-7.5), pohon(rnd, 1.1).translateX(5).translateZ(-8.5)], 0.35)
    jauh.g.traverse((o) => { o.castShadow = false })
    return { grup: grup(t.m, pagar.g, a.g, jauh.g, bayangan(2.4)), latar: '#CFE7F4', tick: (tt) => { const d = jarak(r, tt); t.tick(d); pagar.tick(d); a.tick(d); jauh.tick(d) } }
  },
  // kebun berumput: rumput hijau, bunga liar, batu (kadal, kura-kura)
  kebun: (r) => {
    const rnd = acak('kebun')
    const t = tanah('#7FA84A', bintikTanah('#86ad50', '#5f8a36', 900), { ulang: 5 })
    const bunga = (q) => { const c = ['#F4D03F', '#F2F2F2', '#E87AA8', '#B48AE0'][Math.floor(q() * 4)]; return grup(tabung(0.008, 0.008, 0.22, bahan('#4E8A2E'), [0, 0.11, 0], null, 5), ...Array.from({ length: 5 }, (_, k) => bola(0.025, bahan(c, { kasar: 0.7 }), [Math.cos(k * 1.26) * 0.03, 0.23, Math.sin(k * 1.26) * 0.03], [1, 0.4, 1])), bola(0.018, bahan('#E8A020'), [0, 0.235, 0])) }
    const a = arus(sebar(26, (q, i) => (i % 5 === 0 ? batu(q, 1 + q() * 1.2) : i % 2 ? bunga(q) : rumputTinggi(q, i % 4 === 1 ? '#5E9A36' : '#74A842')), { zMin: -2.6, zMax: 2.3, hindar: 0.55, rnd }))
    const jauh = arus(sebar(7, (q, i) => (i % 2 ? pohon(q, 1.1) : grup(bola(0.6, bahan('#4E8E3A', { kasar: 1 }), [0, 0.35, 0], [1.4, 0.8, 1]))), { zMin: -6.5, zMax: -3.6, rnd }), 0.6)
    return { grup: grup(t.m, a.g, jauh.g, bayangan(2.4)), latar: '#D4EBC6', tick: (tt) => { const d = jarak(r, tt); t.tick(d); a.tick(d); jauh.tick(d) } }
  },
  // langit siang tinggi: awan lewat di sekitar, gunung dan lembah hijau jauh di bawah (elang melayang)
  langit: (r) => {
    const rnd = acak('langit')
    const awanM = bahan('#FFFFFF', { kasar: 1 })
    const awan = arus(Array.from({ length: 9 }, (_, i) => { const c = grup(...Array.from({ length: 5 }, (_, k) => bola(0.4 + rnd() * 0.35, awanM, [(k - 2) * 0.45, rnd() * 0.25, (rnd() - 0.5) * 0.4], [1, 0.7, 1]))); c.position.set(-PANJANG / 2 + i * 2, i % 3 === 0 ? -2.4 : -0.5 + rnd() * 2.6, i % 3 === 0 ? 0 : -3 - rnd() * 3); c.traverse((o) => { o.castShadow = false }); return c }), 1)
    const gunungM = [bahan('#5E8E4E', { kasar: 1 }), bahan('#4E7A46', { kasar: 1 }), bahan('#6E9A56', { kasar: 1 })]
    const gunung = arus(Array.from({ length: 10 }, (_, i) => { const h = 3 + rnd() * 3; const g = grup(kerucut(2 + rnd() * 1.5, h, gunungM[i % 3], [0, h / 2, 0], null, 7), kerucut(0.5, 0.6, bahan('#F4F4F4'), [0, h - 0.25, 0], null, 7)); g.position.set(-PANJANG / 2 + i * 1.8, -11, -4 - rnd() * 6); g.traverse((o) => { o.castShadow = false }); return g }), 0.25)
    const lembah = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), bahan('#7FA85A', { kasar: 1 })); lembah.rotation.x = -Math.PI / 2; lembah.position.y = -11
    return {
      grup: grup(lembah, gunung.g, awan.g),
      latar: '#A8D6F2',
      tick: (tt) => { const d = jarak(r, tt); awan.tick(d); gunung.tick(d) },
      apung: (m, tt) => { m.position.y = Math.sin(tt * 0.7) * 0.12 },
    }
  },
}

/* ---------- panggung tambahan (hewanLain5.js: gagak, merpati, soang, bebek, flamingo, beo) ---------- */
const bungkusN = (x, n) => ((((x + n / 2) % n) + n) % n) - n / 2
Object.assign(P, {
  // taman kota: jalan paving blok (merpati) atau lapangan rumput (gagak, r.rumputTaman), bangku, lampu taman, pohon
  taman: (r) => {
    const rnd = acak('taman')
    const rumput = !!r.rumputTaman
    const paving = (x, w, h) => {
      x.fillStyle = '#a49c90'; x.fillRect(0, 0, w, h)
      const q = acak('paving')
      for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) {
        const v = 190 + Math.floor(q() * 30), bx = i * 64 + (j % 2) * 32
        x.fillStyle = `rgb(${v},${v - 6},${v - 14})`; x.fillRect(bx + 2, j * 32 + 2, 60, 28)
      }
    }
    const t = rumput ? tanah('#7FAE52', bintikTanah('#86b257', '#5f8f3a', 900), { ulang: 5 }) : tanah('#FFFFFF', paving, { ulang: 2.2, kasar: 0.9 })
    const kayu = bahan('#9A6A3E', { kasar: 0.8 }), besi = bahan('#3A4048', { kasar: 0.4, logam: 0.6 })
    const bangku = () => grup(...[0, 1, 2].map((k) => kotak(2.6, 0.08, 0.2, kayu, [0, 0.9, -0.25 + k * 0.24], null, 0.02)), ...[0, 1].map((k) => kotak(2.6, 0.2, 0.06, kayu, [0, 1.3 + k * 0.3, -0.42], null, 0.02)),
      ...[-1.1, 1.1].flatMap((x) => [kotak(0.08, 0.9, 0.6, besi, [x, 0.45, -0.1], null, 0.02), kotak(0.08, 0.75, 0.06, besi, [x, 1.3, -0.45], null, 0.01)]))
    const lampu = () => grup(tabung(0.07, 0.11, 4.2, besi, [0, 2.1, 0], null, 12), bola(0.26, bahan('#FFF4D0', { sinar: '#FFE8A8', kuat: 0.6 }), [0, 4.4, 0]), kerucut(0.32, 0.25, besi, [0, 4.72, 0], null, 12))
    const semak = (q) => grup(...Array.from({ length: 4 }, (_, k) => bola(0.45 + q() * 0.25, bahan(k % 2 ? '#4E8E3A' : '#5E9E44', { kasar: 1 }), [(k - 1.5) * 0.5, 0.35, (q() - 0.5) * 0.4], [1, 0.8, 1])))
    const belakang = arus(sebar(9, (q, i) => (i % 3 === 0 ? bangku() : i % 3 === 1 ? lampu() : semak(q)), { zMin: -4.2, zMax: -3.4, rnd }))
    belakang.g.children.forEach((c) => { c.rotation.y = 0 })
    const remah = arus(sebar(14, (q, i) => (rumput ? (i % 3 ? rumputTinggi(q, '#6E9E3C') : grup(bola(0.05, bahan('#C8A060'), [0, 0.02, 0], [1.4, 0.5, 1]))) : grup(bola(0.025 + q() * 0.02, bahan(q() > 0.5 ? '#D8B070' : '#C89850'), [0, 0.012, 0], [1.4, 0.6, 1]), bola(0.1, bahan(['#C8762A', '#D89A2A', '#9A7A3A'][i % 3], { kasar: 0.9 }), [0.6, 0.01, 0.3], [1.2, 0.1, 0.7]))), { zMin: -2.2, zMax: 2.2, hindar: 0.5, rnd }))
    const jauh = arus(sebar(7, (q) => pohon(q, 1.6 + q() * 0.4, q() > 0.5 ? '#3E8A3E' : '#4E9A3E'), { zMin: -9, zMax: -6.5, rnd }), 0.5)
    const g = grup(t.m, belakang.g, remah.g, jauh.g, bayangan(2.4))
    if (!rumput) { const r2 = tanah('#7FAE52', bintikTanah('#86b257', '#5f8f3a', 600), { lebar: 6, z: -5.6, ulang: 5, y: -0.005 }); g.add(r2.m); return { grup: g, latar: '#CFE6F2', tick: (tt) => { const d = jarak(r, tt); t.tick(d); r2.tick(d); belakang.tick(d); remah.tick(d); jauh.tick(d) } } }
    return { grup: g, latar: '#D2E8F2', tick: (tt) => { const d = jarak(r, tt); t.tick(d); belakang.tick(d); remah.tick(d); jauh.tick(d) } }
  },
  // telaga: pulau berumput selebar T.Ld berselang air sepanjang T.Lp; hewan berjalan di pulau lalu berenang (soang, bebek)
  telaga: (r) => {
    const rnd = acak('telaga')
    const T = r.telaga ?? { Lp: 6, Ld: 2.8, a: -1.2 }
    const kolam = air(PANJANG + 6, 16, '#4A9AA0', [0, -0.06, -1], { kuat: 0.012 })
    const pasir = bahan('#D2C08A', { kasar: 0.95 }), rumputM = bahan('#7CB04E', { kasar: 1 })
    const pulau = () => {
      const tepi = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.08, 0.1, 40), pasir); tepi.scale.set(T.Ld / 2 + 0.2, 1, 2.3); tepi.position.y = -0.06; tepi.receiveShadow = true
      const atas = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.06, 40), rumputM); atas.scale.set(T.Ld / 2, 1, 2.1); atas.position.y = -0.03; atas.receiveShadow = true
      const hias = sebar(6, (q, i) => (i % 3 === 0 ? batu(q, 0.9) : rumputTinggi(q, i % 2 ? '#5E9A36' : '#74A842')), { zMin: -1.8, zMax: 1.8, hindar: 0.7, rnd })
      hias.forEach((o) => { o.position.x = (rnd() - 0.5) * T.Ld * 0.7 })
      return grup(tepi, atas, ...hias)
    }
    const pulauG = [-1, 0, 1].map((i) => { const p = pulau(); p.userData.x0 = T.a + T.Ld / 2 + i * T.Lp; return p })
    const daunM = bahan('#4E9E3A', { kasar: 0.6 })
    const teratai = arus([...sebar(8, (q) => grup(new THREE.Mesh(new THREE.CylinderGeometry(0.4 + q() * 0.2, 0.4, 0.03, 24, 1, false, 0.3, TAU - 0.6), daunM)), { zMin: 2.5, zMax: 3.2, rnd, y: -0.05 }), ...sebar(8, (q) => grup(new THREE.Mesh(new THREE.CylinderGeometry(0.4 + q() * 0.2, 0.4, 0.03, 24, 1, false, 0.3, TAU - 0.6), daunM)), { zMin: -3.4, zMax: -2.6, rnd, y: -0.05 })])
    const alang = arus([...sebar(12, (q) => rumputTinggi(q, '#5E8E38'), { zMin: -7.5, zMax: -6.5, rnd }), ...sebar(6, (q) => pohon(q, 1.3, '#3E8A3E'), { zMin: -10, zMax: -8.5, rnd })], 0.7)
    return { grup: grup(kolam.m, ...pulauG, teratai.g, alang.g), latar: '#CDE8DE', tick: (tt) => { const d = jarak(r, tt); kolam.tick(tt, d * 0.3); pulauG.forEach((p) => { p.position.x = bungkusN(p.userData.x0 - d, T.Lp * 3) }); teratai.tick(d); alang.tick(d) } }
  },
  // laguna dangkal: dasar pasir terlihat di bawah air jernih setinggi r.tinggiAir, gundukan lumpur, bakau jauh (flamingo)
  laguna: (r) => {
    const rnd = acak('laguna')
    const t = tanah('#E2CFA0', bintikTanah('#e2cfa0', '#c4ae80', 500), { lebar: 16, ulang: 5 })
    const a = air(PANJANG, 16, '#3E9EC0', [0, r.tinggiAir ?? 0.1, 0], { kuat: 0.008, op: 0.62 })
    const lumpur = bahan('#9A8462', { kasar: 1 })
    const dekat = arus(sebar(10, (q, i) => (i % 2 ? grup(tabung(0.25, 0.42, 0.25 + q() * 0.1, lumpur, [0, 0.1, 0], null, 14)) : batu(q, 1 + q(), '#8A847A')), { zMin: -2.6, zMax: 2.4, hindar: 0.7, rnd }))
    const bakau = arus(sebar(10, (q) => grup(...Array.from({ length: 3 }, (_, k) => bola(0.5 + q() * 0.25, bahan(k % 2 ? '#3E7A3A' : '#4E8A40', { kasar: 1 }), [(k - 1) * 0.6, 0.35 + q() * 0.15, 0], [1.3, 0.7, 1]))), { zMin: -11, zMax: -9.5, rnd }), 0.5)
    return { grup: grup(t.m, a.m, dekat.g, bakau.g, bayangan(2.4, 0.2)), latar: '#F8DCCB', tick: (tt) => { const d = jarak(r, tt); t.tick(d); a.tick(tt, d); dekat.tick(d); bakau.tick(d) } }
  },
  // dahan hutan tropis: dahan + sulur bergantungan, daun lebar, bunga heliconia (burung beo)
  tropis: (r) => {
    const dasar = P.dahan(r)
    const rnd = acak('tropis')
    const y = r.tinggiDahan ?? -0.07
    const sulurM = bahan('#5A6A2A', { kasar: 0.9 }), daunM = bahan('#3E9A3A', { kasar: 0.7, sisi: true }), daunM2 = bahan('#2E7E34', { kasar: 0.7, sisi: true })
    const hias = Array.from({ length: 9 }, (_, i) => {
      const x = -5 + i * 1.25 + (rnd() - 0.5) * 0.4, z = -1.2 - rnd() * 2.2
      const pj = 2 + rnd() * 2
      const s = pipa([[0, 0, 0], [0.15, -pj * 0.4, 0.05], [-0.1, -pj * 0.75, 0], [0.05, -pj, 0.05]], 0.02, sulurM)
      const daun = Array.from({ length: 4 }, (_, k) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), k % 2 ? daunM : daunM2); d.scale.set(1.4, 0.12, 0.7); d.position.set((k % 2 ? 0.15 : -0.15), -pj * (0.2 + k * 0.2), 0); d.rotation.set(0.3, 0, k % 2 ? -0.5 : 0.5); return d })
      const g = grup(s, ...daun); g.position.set(x, y + 2.6, z)
      return g
    })
    const heli = Array.from({ length: 4 }, (_, i) => grup(...Array.from({ length: 4 }, (_, k) => kerucut(0.05, 0.22, bahan(k % 2 ? '#F2C41A' : '#E8302A'), [0, -k * 0.2, 0], [0, 0, k % 2 ? 1.1 : -1.1], 6))).translateX(-3 + i * 2).translateY(y + 0.9).translateZ(-1.4 - i * 0.3))
    return { ...dasar, grup: grup(dasar.grup, ...hias, ...heli), latar: '#C4E8CE' }
  },
})

/* ---------- panggung bawah air (hewanIkan.js: ikan mas, ikan badut, hiu, paus, paus biru, lumba-lumba) ---------- */
const LUAS = 60
// dasar air luas bertekstur (tepinya hilang di kabut); teksturnya digeser sejauh jarak tempuh hewan
function dasarAir(warna, gambar, y, ulang = 14) {
  const tex = kanvas(256, 256, gambar)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(ulang, ulang)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(LUAS, LUAS), new THREE.MeshStandardMaterial({ color: warna, map: tex, roughness: 1 }))
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true
  return { m, tick: (d) => { tex.offset.x = (d * ulang) / LUAS } }
}
// pantulan cahaya bergoyang di dasar (kaustik): garis terang aditif yang bergeser
function kaustik(y, kuat = 0.35, ulang = 10) {
  const tex = kanvas(256, 256, (x, w, h) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h)
    x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 2
    const rnd = acak('kaustik')
    for (let i = 0; i < 26; i++) { const cx = rnd() * w, cy = rnd() * h, rr = 18 + rnd() * 26; x.beginPath(); for (let k = 0; k <= 7; k++) { const a = (k / 7) * TAU, q = rr * (0.75 + 0.25 * Math.sin(a * 3 + i)); x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q) } x.stroke() }
  })
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(ulang, ulang)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(LUAS / 2, LUAS / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: kuat, blending: THREE.AdditiveBlending, depthWrite: false }))
  m.rotation.x = -Math.PI / 2; m.position.y = y + 0.01
  return { m, tick: (t, d) => { tex.offset.set((d * ulang) / (LUAS / 2) + Math.sin(t * 0.5) * 0.02, t * 0.015) } }
}
// berkas cahaya matahari miring dari permukaan
function berkasCahaya(n, warna, zMin, zMax) {
  const tex = kanvas(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); const g2 = x.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g2; x.fillRect(0, 0, w, h) })
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: warna, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })
  const rnd = acak('berkas')
  const b = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9 + rnd() * 0.9, 9), mat); m.position.set(-6 + (i / n) * 12 + rnd(), 2.5, zMin + rnd() * (zMax - zMin)); m.rotation.z = 0.32; m.userData.f = rnd() * 6; return m })
  return { g: grup(...b), tick: (t) => b.forEach((m) => { m.material.opacity = 0.22; m.rotation.z = 0.32 + Math.sin(t * 0.3 + m.userData.f) * 0.04 }) }
}
// gelembung kecil naik
function gelembung(n, yBawah, yAtas) {
  const rnd = acak('gelembung'), mat = bahan('#E8F8FF', { kaca: 0.45 })
  const b = Array.from({ length: n }, () => { const m = bola(0.025 + rnd() * 0.035, mat, [(rnd() - 0.5) * 5, yBawah + rnd() * (yAtas - yBawah), -0.8 - rnd() * 2]); m.castShadow = false; return m })
  return { g: grup(...b), tick: (t, dt) => b.forEach((m, i) => { m.position.y += dt * (0.35 + (i % 3) * 0.12); m.position.x += Math.sin(t * 2.5 + i) * 0.002; if (m.position.y > yAtas) m.position.y = yBawah }) }
}
// rumput air / lamun: pita tegak bergoyang (pangkal di dasar)
function rumpunAir(rnd, warna, tinggi = 1.4, n = 5) {
  const mat = bahan(warna, { kasar: 0.8, sisi: true })
  const helai = Array.from({ length: n }, (_, k) => {
    const h = tinggi * (0.6 + rnd() * 0.5), lb = 0.06 + rnd() * 0.04
    const geo = new THREE.PlaneGeometry(lb, h, 1, 8); geo.translate(0, h / 2, 0)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h; p.setX(i, p.getX(i) * (1 - y * 0.6) + Math.sin(y * 2.5 + k) * 0.08 * y) }
    geo.computeVertexNormals()
    const m = new THREE.Mesh(geo, mat); m.position.set((rnd() - 0.5) * 0.3, 0, (rnd() - 0.5) * 0.3); m.rotation.y = rnd() * TAU; m.userData.f = rnd() * 6
    return m
  })
  const g = grup(...helai); g.userData.helai = helai
  return g
}
const goyangRumpun = (gs, t) => gs.forEach((g) => g.userData.helai?.forEach((m) => { m.rotation.z = Math.sin(t * 1.1 + m.userData.f) * 0.18; m.rotation.x = Math.sin(t * 0.8 + m.userData.f) * 0.1 }))
// batu dasar air bulat-bulat
const batuAir = (rnd, s = 1, c = '#7E7A72') => { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 * s, 1), bahan(c, { kasar: 0.9 })); b.scale.set(1.3, 0.55 + rnd() * 0.3, 1); b.position.y = 0.04 * s; b.castShadow = true; b.receiveShadow = true; return grup(b) }
// ikan kecil sekawanan di kejauhan (siluet sederhana) yang berputar pelan
function kawanan(n, warna, pusat, rr, ukuran = 0.12) {
  const mat = bahan(warna, { kasar: 0.4, logam: 0.3 })
  const ikan = Array.from({ length: n }, (_, i) => { const g = grup(bola(ukuran, mat, [0, 0, 0], [1, 0.38, 0.22]), kerucut(ukuran * 0.4, ukuran * 0.6, mat, [-ukuran * 1.1, 0, 0], [0, 0, Math.PI / 2], 6)); g.userData.f = i / n; g.userData.dy = Math.sin(i * 7.3) * 0.25; g.userData.dr = Math.cos(i * 3.1) * 0.3; return g })
  return { g: grup(...ikan), tick: (t) => ikan.forEach((f) => { const a = t * 0.25 + f.userData.f * TAU * 0.35, r0 = rr + f.userData.dr; f.position.set(pusat[0] + Math.cos(a) * r0, pusat[1] + f.userData.dy + Math.sin(t + f.userData.f * 9) * 0.05, pusat[2] + Math.sin(a) * r0 * 0.4); f.rotation.y = -a - Math.PI / 2 }) }
}
// tekstur pasir beriak dan kerikil
const pasirRiak = (c1, c2) => (x, w, h) => { x.fillStyle = c1; x.fillRect(0, 0, w, h); x.strokeStyle = c2; x.lineWidth = 3; for (let i = 0; i < 10; i++) { x.beginPath(); for (let k = 0; k <= 16; k++) x.lineTo((k / 16) * w, (i / 10) * h + Math.sin(k * 0.9 + i) * 5); x.stroke() } const rnd = acak(c1); x.fillStyle = c2; for (let i = 0; i < 300; i++) x.fillRect(rnd() * w, rnd() * h, 2, 2) }
const kerikil = (c1) => (x, w, h) => { x.fillStyle = c1; x.fillRect(0, 0, w, h); const rnd = acak('kerikil'); for (let i = 0; i < 260; i++) { const v = 90 + Math.floor(rnd() * 120); x.fillStyle = `rgb(${v},${v - 10},${v - 25})`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 6, 2 + rnd() * 4, rnd() * 3, 0, TAU); x.fill() } }

Object.assign(P, {
  // sungai/kolam air tawar dari dalam: dasar kerikil, batu, rumput air bergoyang, berkas cahaya kehijauan (ikan mas)
  tawar: (r) => {
    const rnd = acak('tawar'), y0 = -0.45
    const dasar = dasarAir('#B8A58A', kerikil('#9C8A6E'), y0, 12), ks = kaustik(y0, 0.1)
    const rumpun = Array.from({ length: 14 }, (_, i) => rumpunAir(rnd, i % 3 ? '#4E8A3A' : '#6A9A3E', 1.6 + rnd()))
    const dekat = arus([...rumpun.map((g, i) => { g.position.set(-PANJANG / 2 + i * (PANJANG / 14), y0, -1.2 - rnd() * 2.5); return g }),
      ...sebar(14, (q, i) => batuAir(q, 1 + q() * 1.5, i % 2 ? '#857E70' : '#6E6A60'), { zMin: -3.2, zMax: -0.9, hindar: 0.9, rnd, y: y0 })])
    const kayu = tabung(0.12, 0.16, 3, bahan('#5A4632', { kasar: 1 }), [0, y0 + 0.12, -2.6], [0, 0.4, Math.PI / 2 - 0.12], 10)
    const kayuA = arus([kayu], 1)
    const cahaya = berkasCahaya(6, '#D8F0C0', -4, -1.5), bub = gelembung(8, y0, 2.6)
    return { grup: grup(dasar.m, ks.m, dekat.g, kayuA.g, cahaya.g, bub.g), latar: '#4E8E86', tick: (t, dt) => { const d = jarak(r, t); dasar.tick(d); ks.tick(t, d); dekat.tick(d); kayuA.tick(d); cahaya.tick(t); bub.tick(t, dt); goyangRumpun(rumpun, t) } }
  },
  // terumbu karang: anemon bergoyang di bawah ikan, karang otak, karang bercabang, kipas laut, spons tabung, bintang laut (ikan badut)
  karang: () => {
    const rnd = acak('karang'), y0 = -0.5
    const dasar = dasarAir('#E8D6A8', pasirRiak('#E8D6A8', '#D2BE8C'), y0, 16), ks = kaustik(y0, 0.2)
    // anemon: kaki ungu + banyak tentakel (instanced) yang melambai
    const kakiA = tabung(0.75, 0.6, 0.3, bahan('#7A3A86', { kasar: 0.6 }), [0.1, y0 + 0.15, -0.75], undefined, 32)
    const tGeo = new THREE.CapsuleGeometry(0.035, 0.3, 4, 8); tGeo.translate(0, 0.18, 0)
    const tp = tGeo.attributes.position, tc = new Float32Array(tp.count * 3), ca = new THREE.Color('#DCCB8E'), cb = new THREE.Color('#B4CE6A')
    for (let i = 0; i < tp.count; i++) { const k = THREE.MathUtils.clamp(tp.getY(i) / 0.36, 0, 1), c = ca.clone().lerp(cb, k); tc.set([c.r, c.g, c.b], i * 3) }
    tGeo.setAttribute('color', new THREE.BufferAttribute(tc, 3))
    const NT = 150, tent = new THREE.InstancedMesh(tGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), NT)
    tent.castShadow = true
    const akar = Array.from({ length: NT }, (_, i) => { const a = i * 2.39996, rr = 0.72 * Math.sqrt((i + 0.5) / NT); return { x: 0.1 + Math.cos(a) * rr, z: -0.75 + Math.sin(a) * rr, a, rr, f: rnd() * 6 } })
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1)
    const anemon = (t) => { akar.forEach((k, i) => { E.set(Math.sin(t * 1.2 + k.f + k.x * 2) * 0.35 + Math.sin(k.a) * k.rr * 0.7, 0, Math.sin(t * 0.9 + k.f) * 0.3 - Math.cos(k.a) * k.rr * 0.7); Q.setFromEuler(E); V.set(k.x, y0 + 0.28, k.z); M.compose(V, Q, S); tent.setMatrixAt(i, M) }); tent.instanceMatrix.needsUpdate = true }
    // karang otak berlekuk
    const otakT = kanvas(256, 256, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#6a6a6a'; x.lineWidth = 5; for (let i = 0; i < 18; i++) { x.beginPath(); for (let k = 0; k <= 20; k++) x.lineTo((k / 20) * w, (i / 18) * h + Math.sin(k * 1.3 + i * 2) * 9); x.stroke() } })
    const otak = (c, s, p) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5 * s, 28, 14, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, map: otakT, bumpMap: otakT, bumpScale: 2, roughness: 0.85 })); m.scale.y = 0.7; m.position.set(p[0], y0, p[1]); m.castShadow = true; m.receiveShadow = true; return m }
    // karang bercabang (tanduk rusa)
    const cabang = (c, s, p) => { const mat = bahan(c, { kasar: 0.7 }), g = grup(); const tumbuh = (o, arah, pj, d) => { const m = kerucut(0.06 * s * (1 - d * 0.25), pj, mat, undefined, undefined, 8); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), arah); m.quaternion.copy(q); m.position.copy(o).addScaledVector(arah, pj / 2); g.add(m); if (d < 2) for (let k = 0; k < 2; k++) { const a2 = arah.clone().applyAxisAngle(new THREE.Vector3(Math.cos(k * 2 + d), 0, Math.sin(k * 2 + d)), (k ? 0.5 : -0.5)).normalize(); tumbuh(o.clone().addScaledVector(arah, pj * 0.9), a2, pj * 0.75, d + 1) } }; for (let k = 0; k < 3; k++) tumbuh(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(k * 2.1) * 0.4, 1, Math.sin(k * 2.1) * 0.4).normalize(), 0.45 * s, 0); g.position.set(p[0], y0, p[1]); return g }
    // kipas laut berlubang-lubang
    const kipasT = kanvas(128, 128, (x, w, h) => { x.strokeStyle = '#fff'; x.lineWidth = 3; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(w / 2, h); x.quadraticCurveTo(w / 2 + (i - 7) * 6, h * 0.5, (i / 13) * w, 0); x.stroke() } for (let j = 0; j < 12; j++) { x.beginPath(); x.moveTo(0, (j / 12) * h); x.lineTo(w, (j / 12) * h + 4); x.stroke() } })
    const kipas = (c, s, p, ry) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.7 * s, 24, 0, Math.PI), new THREE.MeshStandardMaterial({ color: c, alphaMap: kipasT, map: kipasT, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.7 })); m.position.set(p[0], y0, p[1]); m.rotation.y = ry; m.castShadow = true; return m }
    const spons = (c, p) => grup(...Array.from({ length: 4 }, (_, k) => { const hh = 0.4 + rnd() * 0.5; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, hh, 14, 1, true), bahan(c, { kasar: 0.9, sisi: true })); m.position.set(p[0] + (k % 2) * 0.17 - 0.08, y0 + hh / 2, p[1] + (k > 1 ? 0.15 : 0)); m.castShadow = true; return m }))
    const bintang = (c, p, ry) => { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU, q = k % 2 ? 0.05 : 0.14; s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q) } const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), bahan(c, { kasar: 0.8 })); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(p[0], y0 + 0.02, p[1]); return m }
    const hias = [
      otak('#C9A15A', 1.2, [-2.2, -1.6]), otak('#9BB86A', 0.8, [2.4, -1.1]), otak('#D7B07A', 0.9, [-3.4, 0.6]), otak('#B58A5A', 1.4, [3.6, -2.8]),
      cabang('#E58A5A', 1.2, [-1.2, -2.4]), cabang('#B97AC8', 1, [1.6, -2.2]), cabang('#F2B24A', 0.9, [3.2, 0.9]), cabang('#E86A8A', 1.1, [-3.4, -2.8]),
      kipas('#9A4AB0', 1.4, [-0.6, -3.4], 0.2), kipas('#E2603A', 1.1, [2.6, -3.6], -0.3), kipas('#C84A9A', 0.9, [-2.8, -0.8], 0.9),
      spons('#E8743A', [1.3, -1.2]), spons('#8A5AC8', [-1.9, -0.6]), spons('#3AA8A0', [4.2, -1.6]),
      bintang('#E8502A', [1.4, 0.9], 0.4), bintang('#F2A030', [-1.6, 1.2], 1.2),
      ...Array.from({ length: 10 }, (_, i) => { const b = batuAir(rnd, 0.8 + rnd() * 1.4, i % 2 ? '#A89A84' : '#8E8676'); b.position.set((rnd() - 0.5) * 9, y0, -0.5 - rnd() * 4); return b }),
    ]
    const ikanKecil = kawanan(9, '#3A8AE0', [0.5, 1.2, -3.5], 2.2, 0.09), ikanKuning = kawanan(6, '#F2D23A', [-1.5, 0.6, -2.8], 1.2, 0.08)
    const cahaya = berkasCahaya(5, '#E0FAFF', -5, -2), bub = gelembung(8, y0, 2.6)
    return { grup: grup(dasar.m, ks.m, kakiA, tent, ...hias, ikanKecil.g, ikanKuning.g, cahaya.g, bub.g), latar: '#2C9CC0', tick: (t, dt) => { ks.tick(t, 0); anemon(t); ikanKecil.tick(t); ikanKuning.tick(t); cahaya.tick(t); bub.tick(t, dt) } }
  },
  // laut dalam biru: dasar pasir jauh di bawah, batu dan lamun, kawanan ikan perak di kejauhan, berkas cahaya (hiu)
  lautDalam: (r) => {
    const rnd = acak('lautDalam'), y0 = -1.1
    const dasar = dasarAir('#C9B990', pasirRiak('#C9B990', '#AE9E76'), y0, 14), ks = kaustik(y0, 0.1)
    const lamun = Array.from({ length: 10 }, () => rumpunAir(rnd, '#3E7A4A', 1.0, 6))
    const dekat = arus([...lamun.map((g, i) => { g.position.set(-PANJANG / 2 + i * (PANJANG / 10) + rnd(), y0, -1.5 - rnd() * 3); return g }),
      ...sebar(12, (q, i) => batuAir(q, 1.2 + q() * 1.6, i % 2 ? '#6E7270' : '#5A5E60'), { zMin: -6, zMax: -2.2, hindar: 1.5, rnd, y: y0 })], 1)
    const perak = kawanan(16, '#B8C8D8', [0, 1.4, -6], 3.2, 0.12)
    const cahaya = berkasCahaya(7, '#BFE6FF', -6, -2), bub = gelembung(6, y0, 2.8)
    return { grup: grup(dasar.m, ks.m, dekat.g, perak.g, cahaya.g, bub.g), latar: '#1E5C8E', tick: (t, dt) => { const d = jarak(r, t); dasar.tick(d); ks.tick(t, d); dekat.tick(d); perak.tick(t); cahaya.tick(t); bub.tick(t, dt); goyangRumpun(lamun, t) } }
  },
  // laut lepas dilihat dari atas permukaan: langit, awan jauh, permukaan beriak tembus pandang setinggi r.airY, dasar biru gelap
  samudra: (r) => {
    const yA = r.airY ?? 0.6
    const langitT = kanvas(16, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5FA8DE'); g.addColorStop(0.5, '#A8D6F2'); g.addColorStop(0.62, '#CDE7F3'); g.addColorStop(1, '#CDE7F3'); x.fillStyle = g; x.fillRect(0, 0, w, h) })
    const langit = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({ map: langitT, side: THREE.BackSide, fog: false, depthWrite: false }))
    const awanM = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.9, fog: false })
    const rnd = acak('samudra')
    const awan = grup(...Array.from({ length: 7 }, (_, i) => { const a = -2.2 + i * 0.55 + rnd() * 0.2, d = 34; return grup(...Array.from({ length: 4 }, (_, k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.6 + rnd(), 12, 8), awanM); m.position.set(Math.cos(a) * d + k * 1.4, yA + 4 + rnd() * 3 + (k % 2) * 0.6, Math.sin(a) * d); m.scale.y = 0.45; return m })) }))
    // potongan laut dilihat dari samping: permukaan beriak sampai garis depan zF, lalu dinding air tembus pandang di depan,
    // jadi bagian hewan di bawah air tampak kebiruan dan yang di atas air (punggung, semburan, lompatan) tampak jelas
    const zF = r.depanAir ?? 1.0, DALAM = 31
    const gelombang = (x, z, t) => Math.sin(x * 1.7 + t * 1.6) * 0.035 + Math.sin(z * 2.3 - t * 1.1 + x * 0.4) * 0.025 + Math.sin((x + z) * 4.1 + t * 2.4) * 0.008
    const geo = new THREE.PlaneGeometry(LUAS, DALAM, 64, 36); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, zF - DALAM / 2)
    const mAir = new THREE.MeshStandardMaterial({ color: '#2A80B4', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })
    const air = new THREE.Mesh(geo, mAir); air.position.y = yA; air.receiveShadow = true; air.renderOrder = 2
    const geoD = new THREE.PlaneGeometry(LUAS, 4, 64, 1)
    const dinding = new THREE.Mesh(geoD, new THREE.MeshStandardMaterial({ color: '#1C6A9E', roughness: 0.2, transparent: true, opacity: 0.5, depthWrite: false }))
    dinding.position.set(0, yA - 2, zF); dinding.renderOrder = 3
    const dalam = new THREE.Mesh(new THREE.PlaneGeometry(LUAS, DALAM), new THREE.MeshBasicMaterial({ color: '#16507A', fog: false }))
    dalam.rotation.x = -Math.PI / 2; dalam.position.set(0, yA - 2.4, zF - DALAM / 2)
    const p = geo.attributes.position, q = geoD.attributes.position
    return {
      grup: grup(langit, awan, dalam, air, dinding), latar: '#CDE7F3',
      tick: (t) => {
        const d = jarak(r, t)
        for (let i = 0; i < p.count; i++) p.setY(i, gelombang(p.getX(i) + d, p.getZ(i), t))
        for (let i = 0; i < q.count; i++) if (q.getY(i) > 0) q.setY(i, 2 + gelombang(q.getX(i) + d, zF, t))
        p.needsUpdate = true; q.needsUpdate = true; geo.computeVertexNormals()
      },
    }
  },
})

/* ---------- danau (hewanBurung.js: angsa) ---------- */
Object.assign(P, {
  // danau tenang: air dalam hijau kebiruan setinggi r.tinggiAir, teratai di kiri-kanan jalur, gelagah dan pohon di tepi belakang
  danau: (r) => {
    const rnd = acak('danau')
    const y = r.tinggiAir ?? 0.15
    const a = air(PANJANG + 6, 18, '#3E8AA0', [0, y, -1], { kuat: 0.01, op: 0.93 })
    const dasar = new THREE.Mesh(new THREE.PlaneGeometry(PANJANG + 6, 18), bahan('#24464E', { kasar: 1 }))
    dasar.rotation.x = -Math.PI / 2; dasar.position.set(0, y - 0.3, -1)
    const tepi = tanah('#7CB04E', bintikTanah('#7cb04e', '#5e9a36', 600), { lebar: 7, z: -9, ulang: 5, y: y + 0.04 })
    const daunM = bahan('#4E9E3A', { kasar: 0.6 }), bungaM = bahan('#F7B0CC', { kasar: 0.7 }), coklat = bahan('#6A4026', { kasar: 0.9 })
    const teratai = arus(sebar(12, (q, i) => grup(new THREE.Mesh(new THREE.CylinderGeometry(0.28 + q() * 0.14, 0.28, 0.02, 20, 1, false, 0.3, TAU - 0.6), daunM), ...(i % 3 === 0 ? [bola(0.08, bungaM, [0, 0.05, 0], [1, 0.7, 1])] : [])), { zMin: -3.2, zMax: 3.2, hindar: 1.4, rnd, y: y + 0.01 }))
    const gelagah = arus([...sebar(16, (q) => grup(rumputTinggi(q, '#5E8E38'), tabung(0.03, 0.03, 0.2, coklat, [0, 0.72, 0], null, 8)), { zMin: -6.4, zMax: -5.5, rnd, y }), ...sebar(7, (q) => pohon(q, 1.4, q() > 0.5 ? '#3E8A3E' : '#4E9A3E'), { zMin: -11, zMax: -8.5, rnd, y })], 0.7)
    return { grup: grup(a.m, dasar, tepi.m, teratai.g, gelagah.g), latar: '#CFE6EA', tick: (tt) => { const d = jarak(r, tt); a.tick(tt, d * 0.3); teratai.tick(d); gelagah.tick(d); tepi.tick(d * 0.7) } }
  },
})

export function panggungLain(r) { return (P[r.tempat] ?? P.hutan)(r) }
