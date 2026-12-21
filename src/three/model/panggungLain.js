import { THREE, acak, bahan, bola, grup, kotak, tabung, kerucut, kanvas, TAU } from './alat.js'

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

export function panggungLain(r) { return (P[r.tempat] ?? P.hutan)(r) }
