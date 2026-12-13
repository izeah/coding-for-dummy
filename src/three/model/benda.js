import { THREE, bahan, unik, kotak, tabung, bola, kerucut, donat, kapsul, putar, tebal, pipa, grup, di, poros, kanvas, pasang, bagian, acak, TAU } from './alat.js'
import { TeapotGeometry } from 'three/examples/jsm/geometries/TeapotGeometry.js'

/* Resep 3D benda di rumah. Tiap benda bergerak seperti sedang dipakai atau dimainkan: lilin menyala dan meleleh,
   kaleng dibuka-tutup, payung mengembang, bola memantul, teko menuang teh, palu memukul paku, dan seterusnya.
   Sebagian memakai potongan Kenney Furniture Kit dan Food Kit (CC0, public/model/kenney); selebihnya dibangun dengan kode.
   Semua resep: buat({ muat }) -> Object3D dengan userData.tick(t). */

const K = (kit, n) => `kenney/${kit}/${n}`
const F = (n) => K('furniture-kit', n), M = (n) => K('food-kit', n)
const KAYU = '#B98352', KAYU2 = '#8A5A33', PUTIH = '#F7F5F0', HITAM = '#24262C', KROM = '#C9CED6', EMAS = '#E9B949'
const krom = () => bahan(KROM, { kasar: 0.2, logam: 0.9 })
const emas = () => bahan(EMAS, { kasar: 0.25, logam: 0.9 })
const kain = (c) => bahan(c, { kasar: 0.95 })
const plastik = (c) => bahan(c, { kasar: 0.35 })
const kaca = (c = '#BFE3F5', o = 0.4) => bahan(c, { kaca: o })
const siklus = (t, d) => (t % d) / d // 0..1 berulang tiap d detik
const halus = (x) => x * x * (3 - 2 * x)
// buka-tutup: 0 tertutup -> 1 terbuka -> diam -> tertutup lagi
const bukaTutup = (t, d = 4) => { const f = siklus(t, d); return f < 0.25 ? halus(f / 0.25) : f < 0.6 ? 1 : f < 0.85 ? 1 - halus((f - 0.6) / 0.25) : 0 }
function hidup(g, tick) { g.userData.tick = tick; return g }

/* ---------- efek kecil ---------- */
// partikel yang naik lalu hilang (gelembung, uap, not musik, zzz); tinggi negatif = jatuh
function naik(buat, n, p0, { tinggi = 1, lebar = 0.3, laju = 0.5 } = {}) {
  const rnd = acak(String(n) + p0.join())
  const g = grup()
  const ps = Array.from({ length: n }, (_, i) => { const o = buat(i); o.userData.f = i / n; o.userData.dx = (rnd() - 0.5) * lebar; g.add(o); o.traverse((m) => { m.castShadow = false }); return o })
  g.userData.tick = (t) => ps.forEach((o) => {
    const f = (t * laju + o.userData.f) % 1
    o.position.set(p0[0] + o.userData.dx + Math.sin(f * 7 + o.userData.f * 9) * 0.05, p0[1] + f * tinggi, p0[2])
    const s = Math.sin(f * Math.PI)
    o.scale.setScalar(0.4 + s * 0.8)
    o.traverse((m) => { if (m.material?.transparent) m.material.opacity = s })
  })
  return g
}
const gel = () => bola(0.06, unik('#E8F7FF', { kaca: 0.5 }), [0, 0, 0])
const uap = () => bola(0.08, unik('#FFFFFF', { kasar: 1, buram: 0.5 }), [0, 0, 0])
function hurufZ(c = '#7A6CF0') { return tebal([[0, 0], [0.2, 0], [0.2, 0.04], [0.06, 0.2], [0.2, 0.2], [0.2, 0.24], [0, 0.24], [0, 0.2], [0.14, 0.04], [0, 0.04]], 0.04, unik(c, { buram: 1 }), [0, 0, 0], null, 0.005) }
function notMusik(c = '#7A6CF0') { const m = unik(c, { buram: 1 }); return grup(bola(0.05, m, [0, 0, 0], [1.2, 0.9, 0.8]), kotak(0.015, 0.2, 0.015, m, [0.05, 0.1, 0], null, 0), kotak(0.08, 0.03, 0.015, m, [0.09, 0.19, 0], [0, 0, -0.4], 0)) }
function kilau(p, c = '#FFF6C9', d = 0) {
  const m = unik(c, { sinar: c, kuat: 2 })
  const s = grup(kotak(0.18, 0.02, 0.02, m, [0, 0, 0], null, 0), kotak(0.02, 0.18, 0.02, m, [0, 0, 0], null, 0))
  s.position.set(...p)
  s.userData.tick = (t) => { const k = Math.max(0.001, Math.sin(t * 3 + d)); s.scale.setScalar(k); s.rotation.z = t }
  return s
}
// jalankan tick semua anak
function semua(g, ...ekstra) {
  const fs = []
  g.traverse((o) => { if (o !== g && o.userData.tick) fs.push(o.userData.tick) })
  const own = g.userData.tick
  g.userData.tick = (t, dt) => { own?.(t, dt); fs.forEach((f) => f(t, dt)); ekstra.forEach((f) => f(t, dt)) }
  return g
}
// layar beranimasi (kanvas digambar ulang tiap bingkai)
function layar(w, h, gambar) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const ctx = cv.getContext('2d')
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace
  const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  return { m, tick: (t) => { gambar(ctx, w, h, t); tex.needsUpdate = true } }
}
function kartun(ctx, w, h, t) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7FD0FF'); g.addColorStop(1, '#DFF4FF'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#6CC25A'; ctx.beginPath(); ctx.ellipse(w * 0.3, h * 1.05, w * 0.6, h * 0.35, 0, 0, TAU); ctx.fill()
  ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.arc(w * 0.82, h * 0.22, h * 0.12, 0, TAU); ctx.fill()
  const x = ((t * 0.25) % 1.3) * w - w * 0.15, y = h * 0.62 - Math.abs(Math.sin(t * 5)) * h * 0.18
  ctx.fillStyle = '#FF8C7A'; ctx.beginPath(); ctx.arc(x, y, h * 0.12, 0, TAU); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + h * 0.04, y - h * 0.03, h * 0.035, 0, TAU); ctx.fill()
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x + h * 0.05, y - h * 0.03, h * 0.017, 0, TAU); ctx.fill()
}

/* ---------- perabot ---------- */
async function kursi({ muat }) {
  const k = pasang(await muat(F('chairDesk')), 1.2)
  const putaran = bagian(k, 'chair')
  return hidup(k, (t) => { if (putaran) putaran.rotation.y = Math.sin(t * 0.9) * 1.6 })
}
async function sofa({ muat }) {
  const s = pasang(await muat(F('loungeSofa')), 0.9)
  const b = new THREE.Box3().setFromObject(s)
  const lebar = b.max.x - b.min.x
  const bantal = [-1, 1].map((x) => kotak(0.42, 0.32, 0.12, kain(x < 0 ? '#FFB13B' : '#7FCBA4'), [x * lebar * 0.22, b.max.y * 0.7, b.min.z + (b.max.z - b.min.z) * 0.3], [-0.3, 0, 0], 0.06))
  s.add(...bantal)
  return hidup(s, (t) => bantal.forEach((p, i) => { const f = Math.max(0, Math.sin(t * 3 + i * 1.6)); p.position.y = b.max.y * 0.7 + f * 0.18; p.rotation.z = f * 0.2 * (i ? 1 : -1) }))
}
async function tempatTidur({ muat }) {
  const b = pasang(await muat(F('bedSingle')), 0.8)
  const selimut = bagian(b, 'cover')
  const box = new THREE.Box3().setFromObject(b)
  b.add(naik(() => hurufZ(), 3, [0, box.max.y + 0.05, 0], { tinggi: 0.9, laju: 0.35 }))
  return semua(b, (t) => { if (selimut) selimut.scale.y = 1 + Math.sin(t * 1.6) * 0.06 })
}
function pintu() {
  const daun = poros([-0.45, 0, 0], kotak(0.9, 1.9, 0.08, bahan('#B06A3A', { kasar: 0.6 }), [0.45, 0.95, 0], null, 0.02),
    ...[[0.45, 1.4], [0.45, 0.6]].map(([x, y]) => kotak(0.6, 0.55, 0.02, bahan('#9A5A30'), [x, y, 0.05], null, 0.02)), bola(0.05, emas(), [0.8, 0.95, 0.08]), bola(0.05, emas(), [0.8, 0.95, -0.08]))
  const g = grup(kotak(1.1, 0.1, 0.2, bahan(PUTIH), [0, 1.95, 0], null, 0.02), kotak(0.1, 2, 0.2, bahan(PUTIH), [-0.5, 1, 0], null, 0.02), kotak(0.1, 2, 0.2, bahan(PUTIH), [0.5, 1, 0], null, 0.02),
    kotak(0.88, 1.88, 0.02, bahan('#FFE7A8', { sinar: '#FFD36B', kuat: 0.5 }), [0, 0.95, -0.12], null, 0), daun)
  return hidup(g, (t) => { daun.rotation.y = -bukaTutup(t, 4) * 1.4 })
}
function jendela() {
  const kusen = bahan(PUTIH)
  const daun = (s) => poros([0.5 * s, 0, 0], kotak(0.5, 1.0, 0.05, kusen, [-0.25 * s, 0.6, 0], null, 0.02), kotak(0.42, 0.92, 0.01, kaca('#CFEFFF', 0.5), [-0.25 * s, 0.6, 0.03], null, 0), kotak(0.02, 0.92, 0.06, kusen, [-0.25 * s, 0.6, 0], null, 0))
  const kiri = daun(-1), kanan = daun(1)
  const tirai = [-1, 1].map((s) => kotak(0.22, 1.2, 0.03, kain('#FF9AB0'), [0.65 * s, 0.6, -0.15], null, 0.01))
  const g = grup(kotak(1.2, 0.08, 0.2, kusen, [0, 1.12, 0], null, 0.02), kotak(1.3, 0.08, 0.3, kusen, [0, 0.06, 0.04], null, 0.02), kotak(1.0, 1.0, 0.01, bahan('#9FD8FF', { sinar: '#9FD8FF', kuat: 0.3 }), [0, 0.6, -0.08], null, 0), kiri, kanan, ...tirai)
  return hidup(g, (t) => { const f = bukaTutup(t, 4.5); kiri.rotation.y = -f * 1.3; kanan.rotation.y = f * 1.3; tirai.forEach((c, i) => { c.rotation.z = Math.sin(t * 2 + i) * 0.05 * f }) })
}
async function cermin({ muat }) {
  const c = pasang(await muat(F('bathroomMirror')), 1.2)
  const b = new THREE.Box3().setFromObject(c)
  const kilap = kotak(0.08, 1.4, 0.01, unik('#FFFFFF', { buram: 0.6 }), [0, (b.max.y + b.min.y) / 2, b.max.z + 0.01], [0, 0, 0.5], 0)
  kilap.castShadow = false
  c.add(kilap, kilau([0.2, b.max.y * 0.75, b.max.z + 0.05]))
  return semua(c, (t) => { const f = siklus(t, 2.6); kilap.position.x = (b.min.x - 0.2) + f * (b.max.x - b.min.x + 0.4); kilap.visible = f < 0.6 })
}
async function tangga({ muat }) {
  const s = pasang(await muat(F('stairs')), 1.2)
  const b = new THREE.Box3().setFromObject(s)
  const bl = bola(0.12, plastik('#E8403A'), [0, 0, 0])
  s.add(bl)
  const n = 4, h = b.max.y - b.min.y
  return hidup(s, (t) => {
    const f = siklus(t, 2.4) * n, k = Math.floor(f), u = f - k
    const y = h - (k + u) * (h / n) + Math.sin(u * Math.PI) * 0.15
    bl.position.set(0, Math.max(0.12, y + 0.12), b.min.z + ((k + u) / n) * (b.max.z - b.min.z))
    bl.rotation.x = t * 6
  })
}
async function lampu({ muat }) {
  const l = pasang(await muat(F('lampRoundTable')), 1.1)
  const cahaya = new THREE.PointLight('#FFD58A', 0, 3)
  cahaya.position.set(0, 0.85, 0)
  const pijar = bola(0.12, unik('#FFF4C2', { sinar: '#FFD36B', kuat: 0 }), [0, 0.8, 0])
  const tali = grup(pipa([[0.15, 0.7, 0.05], [0.17, 0.45, 0.06]], 0.006, bahan('#888888')), bola(0.025, emas(), [0.17, 0.44, 0.06]))
  l.add(cahaya, pijar, tali)
  return hidup(l, (t) => { const f = siklus(t, 3), on = f > 0.3; cahaya.intensity = on ? 2.5 : 0; pijar.material.emissiveIntensity = on ? 3 : 0; tali.position.y = f < 0.35 && f > 0.25 ? -0.04 : 0 })
}
function lilin() {
  const tinggi0 = 0.9
  const badan = tabung(0.18, 0.2, 1, bahan('#FFF1D6', { kasar: 0.6 }), [0, 0.5, 0], null, 32)
  const atasLeleh = putar([[0.001, 0], [0.16, -0.01], [0.19, -0.04], [0.2, -0.06]], bahan('#FFE9C4', { kasar: 0.4 }), [0, 0, 0], 32)
  const sumbu = tabung(0.012, 0.012, 0.1, bahan('#2A2018'), [0, 0, 0], null, 8)
  const api = grup(bola(0.06, unik('#FFB13B', { sinar: '#FF8A00', kuat: 2.5 }), [0, 0.1, 0], [1, 2.2, 1]), bola(0.035, unik('#FFF6C9', { sinar: '#FFF1A0', kuat: 3 }), [0, 0.07, 0], [1, 1.8, 1]))
  api.children.forEach((b) => { b.castShadow = false })
  const cahaya = new THREE.PointLight('#FFB04A', 2, 3)
  const tetes = [0, 1, 2].map((i) => kapsul(0.025, 0.06, bahan('#FFF1D6'), [Math.cos(i * 2.1) * 0.19, 0, Math.sin(i * 2.1) * 0.19]))
  const g = grup(tabung(0.32, 0.36, 0.06, emas(), [0, 0.03, 0], null, 32), donat(0.33, 0.025, emas(), [0, 0.06, 0], [Math.PI / 2, 0, 0]), badan, atasLeleh, sumbu, api, cahaya, ...tetes)
  return hidup(g, (t) => {
    const leleh = siklus(t, 8) // lilin memendek pelan, lalu diganti lilin baru
    const h = tinggi0 * (1 - leleh * 0.45)
    badan.scale.y = h; badan.position.y = 0.06 + h / 2
    atasLeleh.position.y = 0.06 + h; sumbu.position.y = 0.06 + h + 0.04
    api.position.y = 0.06 + h + 0.02; cahaya.position.y = 0.06 + h + 0.2
    const k = 1 + Math.sin(t * 17) * 0.08 + Math.sin(t * 29) * 0.05
    api.scale.set(1 / k, k, 1 / k); api.rotation.z = Math.sin(t * 5) * 0.1; cahaya.intensity = 1.8 + Math.sin(t * 23) * 0.3
    tetes.forEach((d, i) => { const f = (leleh * 3 + i * 0.33) % 1; d.position.y = 0.06 + h - f * h * 0.6; d.scale.setScalar(0.6 + f * 0.6) })
  })
}
function jam() {
  const muka = kanvas(256, 256, (c, w) => { c.fillStyle = '#FFF8E8'; c.fillRect(0, 0, w, w); c.fillStyle = '#3A3350'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = (i / 12) * TAU - Math.PI / 2; c.fillText(i, w / 2 + Math.cos(a) * 96, w / 2 + Math.sin(a) * 96) } })
  const wajah = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshStandardMaterial({ map: muka, roughness: 0.5 }))
  wajah.position.set(0, 1.3, 0.16)
  const jarum = (l, w, c) => poros([0, 1.3, 0.18], kotak(w, l, 0.015, bahan(c), [0, l / 2 - 0.04, 0], null, 0.005))
  const jamJ = jarum(0.24, 0.04, HITAM), menit = jarum(0.34, 0.025, HITAM), detik = jarum(0.36, 0.01, '#E8403A')
  const bandul = poros([0, 0.88, 0.08], kotak(0.015, 0.45, 0.01, emas(), [0, -0.22, 0], null, 0), tabung(0.08, 0.08, 0.02, emas(), [0, -0.47, 0], [Math.PI / 2, 0, 0], 24))
  const g = grup(
    tebal([[-0.5, 0], [0.5, 0], [0.5, 1.2], [0.3, 1.55], [0, 1.85], [-0.3, 1.55], [-0.5, 1.2]], 0.3, bahan('#8A4E2B', { kasar: 0.45 }), [0, 0, 0], null, 0.03),
    donat(0.43, 0.03, emas(), [0, 1.3, 0.16]), wajah, jamJ, menit, detik,
    kotak(0.6, 0.6, 0.02, kaca('#E8F4FF', 0.3), [0, 0.6, 0.16], null, 0), bandul,
  )
  return hidup(g, (t) => { detik.rotation.z = -Math.floor(t) * (TAU / 60); menit.rotation.z = -t * 0.05; jamJ.rotation.z = -t * 0.004 - 1; bandul.rotation.z = Math.sin(t * Math.PI) * 0.35 })
}
function bingkaiFoto() {
  const foto = kanvas(256, 200, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8FD3FF'); g.addColorStop(1, '#E4F6FF'); c.fillStyle = g; c.fillRect(0, 0, w, h)
    c.fillStyle = '#FFD84D'; c.beginPath(); c.arc(200, 50, 26, 0, TAU); c.fill()
    c.fillStyle = '#6CBF5A'; c.beginPath(); c.moveTo(0, h); c.quadraticCurveTo(70, 90, 150, h); c.fill(); c.fillStyle = '#4FAE5F'; c.beginPath(); c.moveTo(90, h); c.quadraticCurveTo(180, 110, w, h); c.fill()
    c.fillStyle = '#F2C29B'; c.beginPath(); c.arc(110, 120, 22, 0, TAU); c.fill(); c.fillStyle = '#3A7BE8'; c.fillRect(92, 142, 36, 40)
  })
  const g = grup(kotak(1.2, 1.0, 0.1, bahan('#C9933F', { kasar: 0.4, logam: 0.3 }), [0, 0.55, 0], null, 0.04), kotak(1.0, 0.8, 0.02, new THREE.MeshStandardMaterial({ map: foto, roughness: 0.6 }), [0, 0.55, 0.05], null, 0), kotak(0.08, 0.5, 0.06, bahan(KAYU2), [0, 0.3, -0.2], [-0.4, 0, 0], 0.01), kilau([0.4, 0.85, 0.1]))
  return semua(g, (t) => { g.rotation.y = Math.sin(t * 0.8) * 0.3 })
}
async function tanamanPot({ muat }) {
  const p = pasang(await muat(F('pottedPlant')), 1.3)
  const daun = bagian(p, 'plant')
  p.add(naik(() => bola(0.04, unik('#7FCBF0', { buram: 0.9 }), [0, 0, 0], [1, 1.4, 1]), 4, [0.1, 1.5, 0], { tinggi: -0.6, laju: 0.8, lebar: 0.2 }))
  return semua(p, (t) => { if (daun) { daun.rotation.z = Math.sin(t * 1.4) * 0.06; daun.scale.y = 1 + Math.sin(t * 0.7) * 0.03 } })
}
async function televisi({ muat }) {
  const tv = pasang(await muat(F('televisionModern')), 1)
  const b = new THREE.Box3().setFromObject(tv)
  const s = layar(320, 180, kartun)
  const m = new THREE.Mesh(new THREE.PlaneGeometry((b.max.x - b.min.x) * 0.86, (b.max.y - b.min.y) * 0.62), s.m)
  m.position.set(0, b.min.y + (b.max.y - b.min.y) * 0.6, b.max.z + 0.002)
  tv.add(m)
  return hidup(tv, s.tick)
}
async function radio({ muat }) {
  const r = pasang(await muat(F('radio')), 0.8, true)
  const b = new THREE.Box3().setFromObject(r)
  const isi = r.children[0]
  r.add(naik((i) => notMusik(['#7A6CF0', '#E8403A', '#2E9E5B'][i % 3]), 4, [0, b.max.y, 0], { tinggi: 0.9, lebar: 1, laju: 0.4 }))
  return semua(r, (t) => { const k = 1 + Math.max(0, Math.sin(t * 8)) * 0.03; isi.scale.set(k, k, 1).multiplyScalar(1) })
}
function telepon() {
  const gagang = grup(kapsul(0.08, 0.6, plastik('#E8403A'), [0, 0, 0], [0, 0, Math.PI / 2]), bola(0.12, plastik('#E8403A'), [0.36, -0.03, 0], [1, 0.8, 1]), bola(0.12, plastik('#E8403A'), [-0.36, -0.03, 0], [1, 0.8, 1]))
  gagang.position.set(0, 0.55, 0)
  const tombol = kanvas(128, 128, (c) => { c.fillStyle = '#FFF8E8'; c.beginPath(); c.arc(64, 64, 60, 0, TAU); c.fill(); c.fillStyle = '#3A3350'; c.font = 'bold 16px sans-serif'; c.textAlign = 'center'; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU * 0.8 + 1; c.fillText((i + 1) % 10, 64 + Math.cos(a) * 42, 70 + Math.sin(a) * 42) } })
  const putaran = new THREE.Mesh(new THREE.CircleGeometry(0.22, 40), new THREE.MeshStandardMaterial({ map: tombol }))
  putaran.rotation.x = -0.5; putaran.position.set(0, 0.36, 0.2)
  const g = grup(tebal([[-0.45, 0], [0.45, 0], [0.32, 0.45], [-0.32, 0.45]], 0.55, plastik('#E8403A'), [0, 0, 0], null, 0.04), putaran, gagang, pipa([[-0.45, 0.1, 0], [-0.7, 0.2, 0.1], [-0.6, 0.5, 0.05], [-0.4, 0.5, 0]], 0.015, bahan('#333333')))
  return hidup(g, (t) => { const f = siklus(t, 3), dering = f < 0.5; g.rotation.z = dering ? Math.sin(t * 40) * 0.03 : 0; gagang.position.y = 0.55 + (dering ? Math.abs(Math.sin(t * 20)) * 0.06 : 0); putaran.rotation.z = f > 0.6 ? (f - 0.6) * 4 : 0 })
}
function ponsel() {
  const s = layar(180, 360, (c, w, h, t) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#5B6CFF'); g.addColorStop(1, '#C77DFF'); c.fillStyle = g; c.fillRect(0, 0, w, h)
    const warna = ['#FF8C7A', '#FFD84D', '#7FE0A8', '#7FCBFF', '#FFB0D0', '#FFFFFF']
    for (let i = 0; i < 12; i++) { const x = 20 + (i % 3) * 55, y = 60 + Math.floor(i / 3) * 60, k = 1 + Math.max(0, Math.sin(t * 3 - i * 0.5)) * 0.15; c.fillStyle = warna[i % 6]; c.fillRect(x, y, 40 * k, 40 * k) }
    c.fillStyle = '#fff'; c.font = 'bold 28px sans-serif'; c.textAlign = 'center'; c.fillText('09:41', w / 2, 40)
  })
  const g = grup(kotak(0.62, 1.2, 0.08, bahan('#2A2C33', { kasar: 0.2, logam: 0.6 }), [0, 0.6, 0], null, 0.08))
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.1), s.m); m.position.set(0, 0.6, 0.041); g.add(m)
  return hidup(g, (t) => { s.tick(t); const f = siklus(t, 2.5); g.position.x = f < 0.25 ? Math.sin(t * 60) * 0.015 : 0 })
}
function laptop() {
  const s = layar(320, 200, kartun)
  const tutup = poros([0, 0.06, -0.45], kotak(1.4, 0.04, 0.9, bahan('#B8BEC8', { logam: 0.7, kasar: 0.3 }), [0, 0, 0.45], null, 0.02))
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.78), s.m); m.position.set(0, -0.022, 0.45); m.rotation.x = Math.PI / 2; tutup.add(m)
  const papan = kanvas(256, 128, (c) => { c.fillStyle = '#2A2C33'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#4A4E57'; for (let y = 0; y < 4; y++) for (let x = 0; x < 12; x++) c.fillRect(6 + x * 20.5, 8 + y * 22, 17, 18); c.fillRect(60, 98, 136, 18) })
  const kunciPapan = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.45), new THREE.MeshStandardMaterial({ map: papan }))
  const g = grup(kotak(1.4, 0.06, 0.9, bahan('#B8BEC8', { logam: 0.7, kasar: 0.3 }), [0, 0.03, 0], null, 0.03), di(kunciPapan, [0, 0.062, -0.12], [-Math.PI / 2, 0, 0]), kotak(0.4, 0.005, 0.22, bahan('#A0A6B0'), [0, 0.062, 0.28], null, 0), tutup)
  return hidup(g, (t) => { s.tick(t); tutup.rotation.x = -bukaTutup(t, 5) * 1.85 })
}
async function komputer({ muat }) {
  const layarK = pasang(await muat(F('computerScreen')), 1)
  const b = new THREE.Box3().setFromObject(layarK)
  const s = layar(320, 200, (c, w, h, t) => { c.fillStyle = '#1E2A44'; c.fillRect(0, 0, w, h); c.font = '20px monospace'; const baris = ['halo!', 'x = 1', 'ulangi 3 kali', '  lompat()', 'selesai']; baris.slice(0, 1 + (Math.floor(t * 1.5) % 6)).forEach((s2, i) => { c.fillStyle = ['#7FE0A8', '#FFD84D', '#7FCBFF', '#FF8C7A', '#FFFFFF'][i]; c.fillText(s2, 20, 34 + i * 32) }) })
  const m = new THREE.Mesh(new THREE.PlaneGeometry((b.max.x - b.min.x) * 0.88, (b.max.y - b.min.y) * 0.55), s.m)
  m.position.set(0, b.min.y + (b.max.y - b.min.y) * 0.62, b.max.z * 0.6 + 0.003)
  layarK.add(m)
  const kb = pasang(await muat(F('computerKeyboard')), 0.08, false)
  kb.position.set(0, 0, 0.55)
  const tikus = pasang(await muat(F('computerMouse')), 0.06); tikus.position.set(0.6, 0, 0.55)
  return hidup(grup(layarK, kb, tikus), (t) => { s.tick(t); tikus.position.x = 0.6 + Math.sin(t * 2) * 0.05; tikus.position.z = 0.55 + Math.cos(t * 2.6) * 0.04 })
}
function kamera() {
  const kilat = unik('#FFFFFF', { sinar: '#FFFFFF', kuat: 0 })
  const lensa = grup(tabung(0.25, 0.28, 0.25, bahan('#2A2C33', { kasar: 0.3 }), [0, 0, 0], [Math.PI / 2, 0, 0], 32), tabung(0.18, 0.18, 0.02, bahan('#3A5A9A', { kasar: 0.05, logam: 0.5 }), [0, 0, 0.13], [Math.PI / 2, 0, 0], 32))
  lensa.position.set(0, 0.45, 0.32)
  const cahaya = new THREE.PointLight('#FFFFFF', 0, 4); cahaya.position.set(0.35, 0.8, 0.5)
  const g = grup(kotak(1.1, 0.65, 0.4, bahan('#3A3D44', { kasar: 0.4 }), [0, 0.45, 0], null, 0.08), kotak(1.12, 0.2, 0.42, bahan('#8A5A33', { kasar: 0.8 }), [0, 0.3, 0], null, 0.05), kotak(0.3, 0.15, 0.3, bahan('#3A3D44'), [-0.3, 0.83, 0], null, 0.04), kotak(0.18, 0.1, 0.02, kilat, [0.35, 0.68, 0.21], null, 0.01), tabung(0.06, 0.06, 0.06, bahan('#E8403A'), [0.35, 0.8, 0], null, 16), lensa, cahaya)
  return hidup(g, (t) => { const f = siklus(t, 2.5), on = f > 0.5 && f < 0.56; kilat.emissiveIntensity = on ? 4 : 0; cahaya.intensity = on ? 6 : 0; lensa.position.z = 0.32 + Math.sin(t * 1.5) * 0.06 })
}
function senter() {
  const sinarM = unik('#FFF3B0', { buram: 0.35, sinar: '#FFE680', kuat: 1, sisi: true })
  const sorot = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 32, 1, true), sinarM)
  sorot.rotation.z = Math.PI / 2; sorot.position.set(1.42, 0.25, 0)
  const kaca = unik('#FFF4C2', { sinar: '#FFE680', kuat: 0 })
  const g = grup(tabung(0.16, 0.16, 0.8, bahan('#2E6BD8', { kasar: 0.3, logam: 0.3 }), [0, 0.25, 0], [0, 0, Math.PI / 2], 24), tabung(0.24, 0.17, 0.25, bahan('#2E6BD8', { kasar: 0.3, logam: 0.3 }), [0.5, 0.25, 0], [0, 0, Math.PI / 2], 24), tabung(0.2, 0.2, 0.02, kaca, [0.63, 0.25, 0], [0, 0, Math.PI / 2], 24), kotak(0.12, 0.06, 0.1, bahan('#E8403A'), [0, 0.42, 0], null, 0.02), sorot)
  return hidup(g, (t) => { const on = siklus(t, 3) > 0.25; sorot.visible = on; kaca.emissiveIntensity = on ? 3 : 0; g.rotation.y = Math.sin(t * 0.8) * 0.3 })
}
function baterai() {
  const isi = unik('#5DDB7A', { sinar: '#3FBF5F', kuat: 0.4 })
  const level = kotak(0.42, 1, 0.42, isi, [0, 0, 0], null, 0.04)
  const g = grup(tabung(0.3, 0.3, 1.2, bahan('#E8E2D2', { kaca: 0.35 }), [0, 0.6, 0], null, 32), tabung(0.31, 0.31, 0.15, bahan(HITAM), [0, 0.08, 0], null, 32), tabung(0.12, 0.12, 0.1, krom(), [0, 1.25, 0], null, 20), level,
    tebal([[0, 0.12], [0.07, 0.12], [0.02, 0.02], [0.08, 0.02], [-0.03, -0.12], [0, -0.02], [-0.06, -0.02]], 0.03, bahan('#FFD84D', { sinar: '#FFB800', kuat: 0.6 }), [0, 0.65, 0.32], null, 0.005))
  return hidup(g, (t) => { const f = siklus(t, 3), h = 0.1 + f * 0.85; level.scale.y = h; level.position.y = 0.2 + h / 2; isi.color.set(f < 0.3 ? '#FF6B5A' : f < 0.6 ? '#FFD84D' : '#5DDB7A') })
}
function colokan() {
  const steker = grup(kotak(0.4, 0.3, 0.25, plastik('#F4F1E6'), [0, 0, 0], null, 0.06), kotak(0.2, 0.03, 0.03, krom(), [0.28, 0, 0.06], null, 0), kotak(0.2, 0.03, 0.03, krom(), [0.28, 0, -0.06], null, 0), pipa([[-0.2, 0, 0], [-0.6, -0.05, 0.1], [-0.9, -0.3, 0]], 0.04, bahan('#F4F1E6')))
  const percik = kilau([0.85, 0.5, 0.15], '#FFE680')
  const g = grup(kotak(0.12, 0.8, 0.8, plastik('#F4F1E6'), [1.0, 0.5, 0], null, 0.06), tabung(0.22, 0.22, 0.05, plastik('#E8E2D2'), [0.94, 0.5, 0], [0, 0, Math.PI / 2], 32), tabung(0.025, 0.025, 0.06, bahan(HITAM), [0.93, 0.5, 0.06], [0, 0, Math.PI / 2], 8), tabung(0.025, 0.025, 0.06, bahan(HITAM), [0.93, 0.5, -0.06], [0, 0, Math.PI / 2], 8), steker, percik)
  steker.position.set(0.3, 0.5, 0)
  return semua(g, (t) => { const f = bukaTutup(t, 3.5); steker.position.x = 0.15 + f * 0.47; percik.visible = f > 0.95 })
}
function kunci() {
  const k = grup(donat(0.18, 0.06, emas(), [0, 0, 0]), kotak(0.7, 0.08, 0.05, emas(), [0.5, 0, 0], null, 0.02), kotak(0.07, 0.14, 0.05, emas(), [0.75, -0.08, 0], null, 0.01), kotak(0.06, 0.1, 0.05, emas(), [0.6, -0.07, 0], null, 0.01))
  k.position.set(-0.15, 0.7, 0)
  const lubang = grup(kotak(0.18, 0.9, 0.9, bahan('#B06A3A'), [0.95, 0.6, 0], null, 0.03), tabung(0.08, 0.08, 0.02, emas(), [0.85, 0.7, 0], [0, 0, Math.PI / 2], 20), kotak(0.02, 0.12, 0.04, bahan(HITAM), [0.85, 0.66, 0], null, 0))
  return semua(grup(lubang, k, kilau([-0.3, 0.95, 0.1])), (t) => { const f = siklus(t, 4); k.position.x = -0.15 + halus(Math.min(1, f / 0.3)) * 0.12; k.rotation.x = f > 0.35 && f < 0.75 ? halus((f - 0.35) / 0.4) * Math.PI / 2 : f >= 0.75 ? (1 - halus(Math.min(1, (f - 0.75) / 0.2))) * Math.PI / 2 : 0 })
}
function gembok() {
  const lengkung = poros([0.22, 0.75, 0], donat(0.22, 0.05, krom(), [-0.22, 0.05, 0], null, Math.PI), tabung(0.05, 0.05, 0.12, krom(), [0, -0.02, 0], null, 12))
  const g = grup(kotak(0.7, 0.6, 0.3, emas(), [0, 0.45, 0], null, 0.08), tabung(0.06, 0.06, 0.02, bahan(HITAM), [0, 0.45, 0.16], [Math.PI / 2, 0, 0], 16), kotak(0.03, 0.1, 0.02, bahan(HITAM), [0, 0.38, 0.16], null, 0), tabung(0.05, 0.05, 0.12, krom(), [-0.22, 0.79, 0], null, 12), lengkung)
  return hidup(g, (t) => { const f = bukaTutup(t, 3.5); lengkung.position.y = 0.75 + f * 0.18; lengkung.rotation.y = f * 1.6 })
}
function kotakSurat() {
  const bendera = poros([0.42, 0.95, 0.3], kotak(0.04, 0.4, 0.03, bahan('#E8403A'), [0, 0.2, 0], null, 0.01), kotak(0.18, 0.12, 0.02, bahan('#E8403A'), [0.09, 0.34, 0], null, 0.01))
  const surat = kotak(0.4, 0.02, 0.28, bahan('#FFF8E8'), [0, 0, 0], null, 0.01)
  const biru = bahan('#3A7BE8', { kasar: 0.35, logam: 0.3 })
  const g = grup(tabung(0.06, 0.06, 0.9, bahan(KAYU2), [0, 0.45, 0], null, 12), kotak(0.95, 0.45, 0.5, biru, [0, 1.1, 0], null, 0.08), tabung(0.25, 0.25, 0.95, biru, [0, 1.32, 0], [0, 0, Math.PI / 2], 32), kotak(0.02, 0.5, 0.48, bahan('#2E5FB8'), [0.48, 1.18, 0], null, 0.02), bendera, surat)
  return hidup(g, (t) => { const f = siklus(t, 3.5), u = Math.min(1, f / 0.4); surat.position.set(1.2 - halus(u) * 0.75, 1.25 + Math.sin(u * Math.PI) * 0.25, 0); surat.visible = f < 0.45; bendera.rotation.z = f > 0.45 ? -Math.min(1, (f - 0.45) / 0.15) * 1.5 : 0 })
}
function kardus() {
  const coklat = bahan('#C9945A', { kasar: 0.9 })
  const tutup = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([x, z]) => {
    const w = x ? 0.5 : 1, d = x ? 1 : 0.5
    const p = poros([x * 0.5, 0.9, z * 0.5], kotak(w, 0.02, d, coklat, [x * w / 2, 0, z * d / 2], null, 0))
    p.userData.sb = x ? 'z' : 'x'; p.userData.s = x ? -x : z
    return p
  })
  const kucing = grup(bola(0.25, plastik('#FFB13B'), [0, 0, 0]), kerucut(0.08, 0.15, plastik('#FFB13B'), [0.15, 0.22, 0]), kerucut(0.08, 0.15, plastik('#FFB13B'), [-0.15, 0.22, 0]), bola(0.04, bahan(HITAM), [0.09, 0.03, 0.22]), bola(0.04, bahan(HITAM), [-0.09, 0.03, 0.22]))
  const g = grup(kotak(1, 0.9, 1, coklat, [0, 0.45, 0], null, 0.01), kotak(1.01, 0.12, 0.2, bahan('#E8D2A8', { kasar: 0.6 }), [0, 0.6, 0], null, 0), kucing, ...tutup)
  return hidup(g, (t) => { const f = bukaTutup(t, 4); tutup.forEach((p) => { p.rotation[p.userData.sb] = f * 2.2 * p.userData.s }); kucing.position.y = 0.55 + f * 0.45 })
}
function tempatSampah() {
  const tutup = poros([0, 1.1, -0.42], tabung(0.42, 0.42, 0.06, krom(), [0, 0, 0.42], null, 32), bola(0.05, bahan(HITAM), [0, 0.05, 0.42]))
  const kertas = bola(0.1, bahan('#F4F1E6', { kasar: 1 }), [0, 0, 0])
  const g = grup(putar([[0.001, 0], [0.32, 0], [0.4, 1.08], [0.42, 1.08]], krom(), [0, 0, 0], 32), tutup, kertas)
  return hidup(g, (t) => { const f = siklus(t, 3); tutup.rotation.x = -Math.min(1, f / 0.15) * (f < 0.7 ? 1.3 : (1 - (f - 0.7) / 0.3) * 1.3); kertas.visible = f > 0.2 && f < 0.6; const u = (f - 0.2) / 0.4; kertas.position.set(0.9 - u * 0.9, 1.6 + Math.sin(u * Math.PI) * 0.4 - u * 0.9, 0); kertas.rotation.z = t * 5 })
}

/* ---------- dapur ---------- */
async function garpuPisau({ muat }) {
  const piringM = pasang(await muat(M('plate')), 0.1)
  piringM.scale.multiplyScalar(2.2)
  const makan = pasang(await muat(M('egg-cooked')), 0.25, true); makan.position.y = 0.08
  const garpu = pasang(await muat(M('utensil-fork')), 0.9, true), pisau = pasang(await muat(M('utensil-knife')), 0.9, true)
  const pg = grup(garpu), pp = grup(pisau)
  pg.position.set(-0.3, 0.45, 0); pp.position.set(0.3, 0.45, 0)
  garpu.rotation.z = 0.6; pisau.rotation.z = -0.6
  return hidup(grup(piringM, makan, pg, pp), (t) => { pg.position.y = 0.3 + Math.max(0, Math.sin(t * 4)) * 0.2; pp.position.x = 0.3 + Math.sin(t * 8) * 0.05; pp.position.y = 0.3 + Math.max(0, Math.sin(t * 4 + Math.PI)) * 0.15 })
}
async function piring({ muat }) {
  const p = pasang(await muat(M('plate')), 0.1); p.scale.multiplyScalar(2.5)
  const isi = await Promise.all(['rice-ball', 'egg-cooked', 'tomato-slice', 'broccoli'].map((n) => muat(M(n))))
  const g = grup(p)
  isi.forEach((o, i) => { const q = pasang(o, 0.3, true); const a = (i / 4) * TAU; q.position.set(Math.cos(a) * 0.3, 0.07, Math.sin(a) * 0.3); g.add(q) })
  return hidup(g, (t) => { g.rotation.y = t * 0.5 })
}
async function sumpit({ muat }) {
  const mangkukM = pasang(await muat(M('bowl')), 0.45, false)
  const nasi = pasang(await muat(M('rice-ball')), 0.22, true)
  const s1 = pasang(await muat(M('chopstick')), 1.2, true), s2 = pasang(await muat(M('chopstick')), 1.2, true)
  const a = grup(s1), b = grup(s2)
  const tangan = grup(a, b)
  a.position.z = 0.04; b.position.z = -0.04
  tangan.rotation.z = -0.7
  return hidup(grup(mangkukM, nasi, tangan), (t) => {
    const f = siklus(t, 3), angkat = Math.sin(Math.min(1, f / 0.8) * Math.PI)
    tangan.position.set(0.45, 0.6 + angkat * 0.4, 0); a.rotation.y = 0.06 * (1 - angkat); b.rotation.y = -0.06 * (1 - angkat)
    nasi.position.set(0.0 + angkat * 0.1, 0.3 + angkat * 0.4, 0)
  })
}
async function mangkuk({ muat }) {
  const m = pasang(await muat(M('bowl-soup')), 0.6, true)
  const sendok = pasang(await muat(M('utensil-spoon')), 0.9, true)
  const ps = grup(sendok); ps.position.set(0, 0.45, 0); sendok.rotation.set(0, 0, -1.0); sendok.position.x = 0.15
  const asap = naik(uap, 5, [0, 0.55, 0], { tinggi: 0.9, laju: 0.35, lebar: 0.5 })
  return semua(grup(m, ps, asap), (t) => { ps.rotation.y = t * 1.6 })
}
function teko() {
  const tekoM = new THREE.Mesh(new TeapotGeometry(0.4, 10), bahan('#4FB7A8', { kasar: 0.25 })); tekoM.castShadow = true
  const t0 = poros([0.5, 0.4, 0], di(tekoM, [-0.5, 0, 0]))
  const cangkir = grup(putar([[0.001, 0], [0.2, 0], [0.25, 0.3], [0.26, 0.3]], bahan(PUTIH, { kasar: 0.2 }), [0, 0, 0], 32), donat(0.08, 0.025, bahan(PUTIH), [0.27, 0.15, 0], null, Math.PI * 1.2), tabung(0.32, 0.36, 0.03, bahan(PUTIH), [0, 0.01, 0], null, 32))
  cangkir.position.set(1.15, 0, 0)
  const teh = tabung(0.22, 0.22, 0.01, bahan('#B5651D', { kasar: 0.1 }), [1.15, 0.05, 0], null, 24)
  const aliran = tabung(0.025, 0.025, 0.4, bahan('#C07A2E', { buram: 0.9 }), [1.12, 0.45, 0], null, 10)
  return semua(grup(t0, cangkir, teh, aliran, naik(uap, 4, [1.15, 0.35, 0], { tinggi: 0.6, laju: 0.4 })), (t) => {
    const f = bukaTutup(t, 5)
    t0.rotation.z = -f * 0.75
    aliran.visible = f > 0.9
    const isi = Math.min(1, siklus(t, 5) * 2)
    teh.position.y = 0.04 + isi * 0.2; teh.scale.setScalar(0.85 + isi * 0.18)
  })
}
function toples() {
  const tutup = grup(tabung(0.36, 0.36, 0.14, bahan('#E8403A', { kasar: 0.3 }), [0, 0, 0], null, 32), tabung(0.33, 0.33, 0.01, bahan(PUTIH), [0, 0.075, 0], null, 32))
  const kue = Array.from({ length: 7 }, (_, i) => tabung(0.14, 0.14, 0.05, bahan('#C98A4A', { kasar: 0.8 }), [Math.cos(i) * 0.14, 0.1 + i * 0.1, Math.sin(i * 1.7) * 0.12], [Math.sin(i) * 0.5, 0, Math.cos(i) * 0.5], 20))
  const g = grup(putar([[0.001, 0], [0.34, 0], [0.38, 0.1], [0.38, 0.8], [0.32, 0.9], [0.32, 0.95]], bahan('#DFF3FF', { kaca: 0.35 }), [0, 0, 0], 40), ...kue, tutup)
  return hidup(g, (t) => { const f = bukaTutup(t, 4); tutup.position.y = 1.0 + f * 0.35; tutup.rotation.y = f * 6; tutup.position.x = f * 0.3 })
}
function kaleng() {
  const label = kanvas(512, 128, (c, w) => { c.fillStyle = '#E8403A'; c.fillRect(0, 0, w, 128); c.fillStyle = '#FFF4E6'; c.fillRect(0, 40, w, 48); c.fillStyle = '#E8403A'; c.font = 'bold 34px sans-serif'; c.fillText('SUP TOMAT  •  SUP TOMAT', 14, 76); for (let i = 0; i < 8; i++) { c.fillStyle = '#FFB13B'; c.beginPath(); c.arc(30 + i * 64, 20, 8, 0, TAU); c.fill() } })
  const badan = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.9, 40, 1, true), new THREE.MeshStandardMaterial({ map: label, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }))
  badan.position.y = 0.5; badan.castShadow = true
  const tutup = poros([-0.4, 0.96, 0], tabung(0.4, 0.4, 0.02, krom(), [0.4, 0, 0], null, 40), donat(0.12, 0.02, krom(), [0.65, 0.02, 0], [Math.PI / 2, 0, 0]))
  const asap = naik(uap, 3, [0, 1.0, 0], { tinggi: 0.6, laju: 0.5, lebar: 0.4 })
  const g = grup(badan, tabung(0.41, 0.41, 0.06, krom(), [0, 0.04, 0], null, 40), tabung(0.41, 0.41, 0.04, krom(), [0, 0.95, 0], null, 40), tabung(0.38, 0.38, 0.02, bahan('#D8452E', { kasar: 0.2 }), [0, 0.9, 0], null, 32), tutup, asap)
  return semua(g, (t) => { const f = bukaTutup(t, 4); tutup.rotation.z = f * 2.1; asap.visible = f > 0.5 })
}
function jamWeker() {
  const muka = kanvas(128, 128, (c) => { c.fillStyle = '#FFF8E8'; c.beginPath(); c.arc(64, 64, 64, 0, TAU); c.fill(); c.fillStyle = '#3A3350'; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.fillRect(62 + Math.cos(a) * 50, 62 + Math.sin(a) * 50, 4, 4) } })
  const wajah = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), new THREE.MeshStandardMaterial({ map: muka })); wajah.position.set(0, 0.6, 0.16)
  const lonceng = [-1, 1].map((s) => bola(0.18, krom(), [s * 0.26, 1.05, 0], [1, 0.7, 1]))
  const palu = poros([0, 1.0, 0], kotak(0.03, 0.15, 0.03, krom(), [0, 0.07, 0], null, 0), bola(0.04, krom(), [0, 0.15, 0]))
  const jarum = poros([0, 0.6, 0.18], kotak(0.025, 0.28, 0.01, bahan(HITAM), [0, 0.12, 0], null, 0))
  const g = grup(tabung(0.42, 0.42, 0.3, bahan('#E8403A', { kasar: 0.3, logam: 0.3 }), [0, 0.6, 0], [Math.PI / 2, 0, 0], 40), wajah, jarum, ...lonceng, palu, kotak(0.04, 0.25, 0.04, krom(), [-0.25, 0.12, 0], [0, 0, 0.4], 0), kotak(0.04, 0.25, 0.04, krom(), [0.25, 0.12, 0], [0, 0, -0.4], 0))
  return hidup(g, (t) => { const dering = siklus(t, 3) < 0.55; palu.rotation.z = dering ? Math.sin(t * 50) * 0.6 : 0; g.rotation.z = dering ? Math.sin(t * 45) * 0.06 : 0; g.position.y = dering ? Math.abs(Math.sin(t * 45)) * 0.02 : 0; jarum.rotation.z = -t })
}
function pemadam() {
  const busa = grup(...Array.from({ length: 10 }, () => { const b = bola(0.08, unik('#FFFFFF', { buram: 0.9 }), [0, 0, 0]); b.castShadow = false; return b }))
  busa.userData.tick = (t) => busa.children.forEach((b, i) => { const f = (t * 1.2 + i / 10) % 1; b.position.set(0.7 + f * 1.1, 1.05 - f * f * 0.6, Math.sin(i * 3.1) * f * 0.25); b.scale.setScalar(0.5 + f * 1.4); b.material.opacity = 1 - f })
  return semua(grup(kapsul(0.28, 0.8, bahan('#E8302A', { kasar: 0.25, logam: 0.2 }), [0, 0.68, 0]), kotak(0.3, 0.4, 0.02, bahan(PUTIH), [0, 0.65, 0.28], null, 0.01), tabung(0.08, 0.1, 0.2, bahan(HITAM), [0, 1.42, 0], null, 16), kotak(0.4, 0.05, 0.08, bahan(HITAM), [0.1, 1.55, 0], [0, 0, -0.2], 0.02), pipa([[0.05, 1.45, 0], [0.4, 1.5, 0], [0.6, 1.15, 0], [0.7, 1.05, 0]], 0.04, bahan(HITAM)), busa))
}

/* ---------- kamar mandi ---------- */
async function bakMandi({ muat }) {
  const b = pasang(await muat(F('bathtub')), 0.7)
  const box = new THREE.Box3().setFromObject(b)
  const air = kotak((box.max.x - box.min.x) * 0.8, 0.02, (box.max.z - box.min.z) * 0.7, bahan('#8FD6F5', { kaca: 0.7 }), [0, box.max.y * 0.8, 0], null, 0)
  const bebek = grup(bola(0.1, plastik('#FFD84D'), [0, 0, 0], [1.2, 0.9, 1]), bola(0.07, plastik('#FFD84D'), [0.08, 0.1, 0]), kerucut(0.03, 0.06, plastik('#FF8A3B'), [0.16, 0.1, 0], [0, 0, -Math.PI / 2]))
  b.add(air, bebek, naik(gel, 8, [0, box.max.y * 0.85, 0], { tinggi: 0.8, lebar: 1.2, laju: 0.4 }))
  return semua(b, (t) => { bebek.position.set(Math.sin(t * 0.8) * 0.4, box.max.y * 0.82 + Math.sin(t * 3) * 0.02, Math.cos(t * 0.8) * 0.1); bebek.rotation.y = -t * 0.8 + Math.PI / 2 })
}
async function pancuran({ muat }) {
  const s = pasang(await muat(F('shower')), 1.8)
  const box = new THREE.Box3().setFromObject(s)
  const tetes = grup(...Array.from({ length: 24 }, (_, i) => { const d = kapsul(0.012, 0.06, bahan('#8FD6F5', { kaca: 0.8 }), [0, 0, 0]); d.castShadow = false; d.userData.f = (i * 0.37) % 1; d.userData.a = i * 2.4; d.userData.r = (i % 4) * 0.04; return d }))
  s.add(tetes)
  const atas = box.max.y * 0.85
  return hidup(s, (t) => tetes.children.forEach((d) => { const f = (t * 1.3 + d.userData.f) % 1; d.position.set(Math.cos(d.userData.a) * (0.05 + d.userData.r + f * 0.1), atas - f * atas, Math.sin(d.userData.a) * (0.05 + d.userData.r + f * 0.1)) }))
}
async function toilet({ muat }) {
  const tl = pasang(await muat(F('toilet')), 1)
  const tutup = bagian(tl, 'cover')
  const pusaran = grup(...Array.from({ length: 6 }, (_, i) => { const b = bola(0.03, bahan('#8FD6F5', { kaca: 0.8 }), [Math.cos(i) * 0.12, 0, Math.sin(i) * 0.12]); b.castShadow = false; return b }))
  const box = new THREE.Box3().setFromObject(tl)
  pusaran.position.set(0, box.max.y * 0.45, box.max.z * 0.25)
  tl.add(pusaran)
  return hidup(tl, (t) => { const f = bukaTutup(t, 4.5); if (tutup) tutup.rotation.x = -f * 1.5; pusaran.rotation.y = t * 8; pusaran.visible = f > 0.8 })
}
function sabun() {
  const sab = kotak(0.7, 0.22, 0.42, bahan('#FFB7D0', { kasar: 0.25 }), [0, 0.17, 0], null, 0.1)
  return semua(grup(kotak(1.0, 0.06, 0.65, bahan('#BFE3F5', { kasar: 0.2 }), [0, 0.03, 0], null, 0.03), sab, naik(gel, 10, [0, 0.3, 0], { tinggi: 1.0, lebar: 0.9, laju: 0.35 })), (t) => { sab.position.x = Math.sin(t * 2) * 0.1; sab.rotation.y = Math.sin(t * 2) * 0.15 })
}
function spons() {
  const isi = grup(kotak(0.8, 0.35, 0.5, bahan('#FFD84D', { kasar: 1 }), [0, 0.18, 0], null, 0.08), kotak(0.8, 0.1, 0.5, bahan('#3FAF5A', { kasar: 1 }), [0, 0.4, 0], null, 0.03), ...Array.from({ length: 10 }, (_, i) => bola(0.03, bahan('#D9A92A'), [-0.3 + (i % 5) * 0.15, 0.12 + Math.floor(i / 5) * 0.12, 0.25], [1, 1, 0.3])))
  return semua(grup(isi, naik(gel, 10, [0, 0.4, 0], { tinggi: 0.9, lebar: 1, laju: 0.5 })), (t) => { const p = Math.max(0, Math.sin(t * 3)); isi.scale.set(1 + p * 0.08, 1 - p * 0.3, 1 + p * 0.08) })
}
function sikatGigi() {
  const sikat = grup(kotak(1.2, 0.08, 0.1, plastik('#3AA0E8'), [0, 0, 0], null, 0.04), kotak(0.25, 0.05, 0.12, plastik(PUTIH), [0.48, -0.06, 0], null, 0.02), ...Array.from({ length: 12 }, (_, i) => kotak(0.025, 0.1, 0.025, bahan('#FFFFFF'), [0.38 + (i % 6) * 0.04, -0.12, (Math.floor(i / 6) - 0.5) * 0.05], null, 0)))
  const gigi = grup(...Array.from({ length: 5 }, (_, i) => kotak(0.16, 0.22, 0.14, bahan('#FFFFFF', { kasar: 0.2 }), [-0.3 + i * 0.17, 0.11, 0], null, 0.05)), kotak(0.95, 0.1, 0.2, bahan('#FF9AB0', { kasar: 0.6 }), [0.04, 0.03, 0], null, 0.05))
  return semua(grup(gigi, sikat, naik(gel, 6, [0, 0.4, 0.1], { tinggi: 0.5, lebar: 0.8, laju: 0.6 })), (t) => { sikat.position.set(-0.4 + Math.sin(t * 9) * 0.12, 0.42, 0) })
}
function tisu() {
  const gulung = grup(tabung(0.3, 0.3, 0.45, bahan('#FFFFFF', { kasar: 0.95 }), [0, 0, 0], [Math.PI / 2, 0, 0], 40), tabung(0.1, 0.1, 0.46, bahan('#C9945A'), [0, 0, 0], [Math.PI / 2, 0, 0], 20))
  gulung.position.set(0, 0.9, 0)
  const lembar = kotak(0.02, 1, 0.44, bahan('#FFFFFF', { kasar: 0.95 }), [0.3, 0, 0], null, 0)
  const g = grup(kotak(0.06, 1.2, 0.6, krom(), [-0.45, 0.8, 0], null, 0.02), kotak(0.5, 0.04, 0.04, krom(), [-0.2, 0.9, 0.25], null, 0), kotak(0.5, 0.04, 0.04, krom(), [-0.2, 0.9, -0.25], null, 0), gulung, lembar)
  return hidup(g, (t) => { const f = siklus(t, 3), p = 0.2 + halus(Math.min(1, f / 0.6)) * 0.55; lembar.scale.y = p; lembar.position.set(0.3, 0.9 - p / 2, 0); gulung.rotation.z = -f * 4 })
}
function botolLosion() {
  const pompa = grup(tabung(0.05, 0.05, 0.3, plastik(PUTIH), [0, 0.15, 0], null, 16), kotak(0.3, 0.08, 0.1, plastik(PUTIH), [0.1, 0.32, 0], null, 0.03))
  pompa.position.y = 1.05
  const tetes = bola(0.05, bahan('#FFF4E6', { kasar: 0.2 }), [0.25, 1.3, 0], [1, 1.3, 1])
  const g = grup(putar([[0.001, 0], [0.33, 0], [0.35, 0.8], [0.2, 0.98], [0.08, 1.05]], bahan('#7FD3C8', { kasar: 0.25 }), [0, 0, 0], 40), kotak(0.4, 0.35, 0.02, bahan(PUTIH), [0, 0.45, 0.34], null, 0.01), pompa, tetes)
  return hidup(g, (t) => { const f = siklus(t, 2), tekan = f < 0.2 ? Math.sin((f / 0.2) * Math.PI) : 0; pompa.position.y = 1.05 - tekan * 0.08; tetes.visible = f > 0.15 && f < 0.7; tetes.position.y = 1.32 - Math.max(0, f - 0.25) * 2.2 })
}
function ember() {
  const air = tabung(0.4, 0.4, 0.02, bahan('#6FC3EC', { kaca: 0.75 }), [0, 0.6, 0], null, 32)
  const pegangan = poros([0, 0.75, 0], donat(0.45, 0.02, krom(), [0, 0, 0], null, Math.PI))
  const g = grup(putar([[0.001, 0], [0.34, 0], [0.45, 0.75], [0.47, 0.76]], bahan('#3AA0E8', { kasar: 0.35, sisi: true }), [0, 0, 0], 40), air, pegangan)
  return hidup(g, (t) => { pegangan.rotation.x = Math.sin(t * 2) * 0.6; air.rotation.x = Math.sin(t * 2.6) * 0.08; air.rotation.z = Math.cos(t * 2.2) * 0.06 })
}
function sapu() {
  const s = grup(tabung(0.04, 0.04, 1.6, bahan(KAYU, { kasar: 0.6 }), [0, 1.0, 0], null, 12), kotak(0.5, 0.12, 0.12, bahan('#E8403A'), [0, 0.22, 0], null, 0.04), ...Array.from({ length: 14 }, (_, i) => kotak(0.02, 0.25, 0.02, bahan('#D9B45A', { kasar: 1 }), [-0.24 + i * 0.037, 0.06, (i % 2) * 0.04 - 0.02], null, 0)))
  const sp = grup(s)
  const debu = naik(() => bola(0.04, unik('#C9B49A', { buram: 0.7 }), [0, 0, 0]), 6, [0, 0.02, 0.1], { tinggi: 0.3, lebar: 0.8, laju: 0.9 })
  return semua(grup(sp, debu, ...Array.from({ length: 6 }, (_, i) => bola(0.04, bahan('#B89A78'), [0.3 + i * 0.08, 0.03, 0.2 - i * 0.05]))), (t) => { sp.rotation.z = Math.sin(t * 3) * 0.3; sp.position.x = Math.sin(t * 3) * 0.25 })
}
function keranjang() {
  const anyam = kanvas(256, 128, (c) => { c.fillStyle = '#C9945A'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#9A6B3A'; c.lineWidth = 6; for (let x = 0; x < 256; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 128); c.stroke() } for (let y = 0; y < 128; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke() } })
  const k = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.75, 32, 1, true), new THREE.MeshStandardMaterial({ map: anyam, roughness: 0.9, side: THREE.DoubleSide }))
  k.position.y = 0.38; k.castShadow = true
  const baju = [['#E8403A', 0.15], ['#3AA0E8', -0.2], ['#FFD84D', 0.05]].map(([c, x], i) => kotak(0.45, 0.06, 0.4, kain(c), [x, 0.6 + i * 0.07, (i - 1) * 0.1], [0.2 * i, i, 0.2], 0.03))
  const g = grup(k, tabung(0.45, 0.45, 0.04, bahan('#9A6B3A'), [0, 0.02, 0], null, 32), ...baju, donat(0.15, 0.03, bahan('#9A6B3A'), [0.55, 0.65, 0], [0, Math.PI / 2, 0], Math.PI), donat(0.15, 0.03, bahan('#9A6B3A'), [-0.55, 0.65, 0], [0, Math.PI / 2, 0], Math.PI))
  return hidup(g, (t) => baju.forEach((b, i) => { const f = Math.max(0, Math.sin(t * 2.5 + i * 2)); b.position.y = 0.6 + i * 0.07 + f * 0.35; b.rotation.y = i + f }))
}

/* ---------- pakaian: digantung di jemuran dan berayun ditiup angin ---------- */
function gantung(baju, tinggi = 1.6) {
  const kait = grup(donat(0.07, 0.015, krom(), [0, tinggi + 0.08, 0], null, Math.PI * 1.5), pipa([[-0.42, tinggi - 0.12, 0], [0, tinggi, 0], [0.42, tinggi - 0.12, 0]], 0.02, bahan(KAYU2)), kotak(0.86, 0.02, 0.02, bahan(KAYU2), [0, tinggi - 0.12, 0], null, 0))
  const p = poros([0, tinggi + 0.1, 0], di(grup(kait, baju), [0, -tinggi - 0.1, 0]))
  const g = grup(kotak(1.8, 0.04, 0.04, bahan('#888888'), [0, tinggi + 0.15, 0], null, 0), p)
  return hidup(g, (t) => { p.rotation.z = Math.sin(t * 1.5) * 0.12; p.rotation.y = Math.sin(t * 1.1) * 0.25 })
}
const datar = (pts, c, y = 0, d = 0.08) => tebal(pts, d, kain(c), [0, y, 0], null, 0.03)
function kaos(c = '#E8403A') { return gantung(grup(datar([[-0.35, 0], [0.35, 0], [0.35, 0.75], [0.62, 0.62], [0.72, 0.85], [0.35, 1.08], [0.15, 1.08], [0, 1.0], [-0.15, 1.08], [-0.35, 1.08], [-0.72, 0.85], [-0.62, 0.62], [-0.35, 0.75]], c, 0.4), tebal([[-0.1, 0], [0.1, 0], [0.08, 0.1], [-0.08, 0.1]], 0.1, bahan('#FFFFFF'), [0, 1.35, 0.01], null, 0.01))) }
function celana(pendek = false) { const h = pendek ? 0.6 : 1.1; return gantung(grup(datar([[-0.4, 1.5 - h], [-0.1, 1.5 - h], [0, 1.5 - h * 0.6], [0.1, 1.5 - h], [0.4, 1.5 - h], [0.36, 1.5], [-0.36, 1.5]], pendek ? '#F2B530' : '#2E5FA8'), kotak(0.74, 0.08, 0.1, kain(pendek ? '#D99A20' : '#24497F'), [0, 1.48, 0], null, 0.02)), 1.55) }
function gaun() { return gantung(grup(datar([[-0.7, 0.1], [0.7, 0.1], [0.25, 0.85], [0.3, 1.25], [0.15, 1.42], [-0.15, 1.42], [-0.3, 1.25], [-0.25, 0.85]], '#FF8FB1', 0), kotak(0.55, 0.06, 0.1, kain('#FFFFFF'), [0, 0.86, 0], null, 0.02), ...[0.35, 0.55].map((y) => bola(0.04, bahan('#FFFFFF'), [0, y, 0.05])))) }
function jaket() { return gantung(grup(datar([[-0.4, 0.3], [0.4, 0.3], [0.4, 1.0], [0.72, 0.4], [0.85, 0.48], [0.5, 1.4], [0.12, 1.42], [0, 1.3], [-0.12, 1.42], [-0.5, 1.4], [-0.85, 0.48], [-0.72, 0.4], [-0.4, 1.0]], '#2E9E5B', 0, 0.12), kotak(0.03, 1.0, 0.14, krom(), [0, 0.8, 0], null, 0), kotak(0.2, 0.15, 0.14, kain('#24803F'), [0.22, 0.5, 0], null, 0.02), kotak(0.2, 0.15, 0.14, kain('#24803F'), [-0.22, 0.5, 0], null, 0.02))) }
function dasi() { return gantung(grup(datar([[-0.05, 1.45], [0.05, 1.45], [0.1, 1.38], [0.18, 0.4], [0, 0.22], [-0.18, 0.4], [-0.1, 1.38]], '#C8302A', 0), ...[0.6, 0.9, 1.15].map((y) => kotak(0.24, 0.04, 0.1, kain('#FFD84D'), [0, y, 0], [0, 0, 0.6], 0)))) }
function kaosKaki() { const kk = (x, c) => datar([[x - 0.14, 1.45], [x + 0.14, 1.45], [x + 0.14, 0.55], [x + 0.35, 0.3], [x + 0.3, 0.15], [x - 0.05, 0.15], [x - 0.14, 0.35]], c, 0); return gantung(grup(kk(-0.25, '#FF8FB1'), kk(0.2, '#7FCBFF'), ...[1.2, 0.95].flatMap((y) => [kotak(0.28, 0.06, 0.1, kain('#FFFFFF'), [-0.25, y, 0], null, 0), kotak(0.28, 0.06, 0.1, kain('#FFFFFF'), [0.2, y, 0], null, 0)]))) }
function sarungTangan() {
  const merah = kain('#E8403A')
  const jari = [-0.2, -0.07, 0.07, 0.2].map((x, i) => poros([x, 0.95, 0], kapsul(0.065, 0.28 - Math.abs(i - 1.5) * 0.04, merah, [0, 0.17, 0])))
  const jempol = poros([-0.32, 0.6, 0], kapsul(0.07, 0.22, merah, [0, 0.14, 0], [0, 0, 0.6]))
  const tangan = grup(kotak(0.55, 0.55, 0.16, merah, [0, 0.7, 0], null, 0.08), kotak(0.6, 0.3, 0.18, kain('#FFFFFF'), [0, 0.3, 0], null, 0.06), ...jari, jempol)
  return hidup(grup(tangan), (t) => { tangan.rotation.z = Math.sin(t * 4) * 0.25; jari.forEach((j, i) => { j.rotation.x = Math.max(0, Math.sin(t * 3 + i * 0.4)) * 0.8 }) })
}
function syal() { return gantung(grup(datar([[-0.18, 0.1], [0.18, 0.1], [0.18, 1.45], [-0.18, 1.45]], '#7A6CF0', 0), ...[0.3, 0.6, 0.9, 1.2].map((y) => kotak(0.38, 0.08, 0.1, kain('#FFD84D'), [0, y, 0], null, 0)), ...Array.from({ length: 5 }, (_, i) => kotak(0.025, 0.14, 0.025, kain('#7A6CF0'), [-0.14 + i * 0.07, 0.04, 0], null, 0)))) }
// pajangan berputar (topi, mahkota)
function pajang(isi, y0 = 0.55) {
  const tiang = grup(tabung(0.35, 0.4, 0.06, bahan(KAYU2), [0, 0.03, 0], null, 32), tabung(0.04, 0.04, y0, bahan(KAYU2), [0, y0 / 2, 0], null, 12))
  const p = grup(isi); p.position.y = y0
  return hidup(grup(tiang, p), (t) => { p.rotation.y = t * 0.9; p.position.y = y0 + Math.abs(Math.sin(t * 2.5)) * 0.08 })
}
function topi() { return pajang(grup(bola(0.38, kain('#E8403A'), [0, 0, 0], [1, 0.75, 1]), tebal([[0, 0], [0.55, -0.15], [0.55, 0.15]], 0.02, kain('#E8403A'), [0.3, -0.02, 0], [Math.PI / 2, 0, 0], 0.03), bola(0.05, kain('#FFFFFF'), [0, 0.28, 0]))) }
function topiPantai() { return pajang(grup(tabung(0.7, 0.7, 0.03, bahan('#F2D49A', { kasar: 0.9 }), [0, 0, 0], null, 48), bola(0.32, bahan('#F2D49A', { kasar: 0.9 }), [0, 0.02, 0], [1, 0.8, 1]), tabung(0.33, 0.33, 0.08, kain('#FF8FB1'), [0, 0.06, 0], null, 40), bola(0.08, kain('#FF8FB1'), [0.3, 0.1, 0.12]))) }
function topiTinggi() { return pajang(grup(tabung(0.62, 0.62, 0.03, bahan(HITAM, { kasar: 0.5 }), [0, 0, 0], null, 48), tabung(0.36, 0.38, 0.75, bahan(HITAM, { kasar: 0.5 }), [0, 0.38, 0], null, 40), tabung(0.385, 0.385, 0.1, kain('#C8302A'), [0, 0.1, 0], null, 40))) }
function mahkota() {
  const g = grup(tabung(0.5, 0.5, 0.3, emas(), [0, 0.15, 0], null, 48), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU; return grup(kerucut(0.1, 0.3, emas(), [Math.cos(a) * 0.48, 0.42, Math.sin(a) * 0.48]), bola(0.05, emas(), [Math.cos(a) * 0.48, 0.6, Math.sin(a) * 0.48])) }), ...Array.from({ length: 4 }, (_, i) => { const a = (i / 4) * TAU + 0.4; return bola(0.07, bahan(['#E8403A', '#3AA0E8', '#2E9E5B', '#7A6CF0'][i], { kasar: 0.05, logam: 0.2 }), [Math.cos(a) * 0.51, 0.15, Math.sin(a) * 0.51]) }),
    kilau([0.4, 0.75, 0.3]), kilau([-0.3, 0.6, 0.4], '#FFF6C9', 2))
  return semua(pajang(g, 0.5))
}
function sepatu(gaya = 'sneaker') {
  const warna = { sneaker: '#3AA0E8', kulit: '#5A3420', sandal: '#F2B530', bot: '#8A4E2B', balet: '#FFB7D0' }[gaya]
  const satu = (z) => {
    const s = grup()
    if (gaya === 'sandal') s.add(kotak(0.8, 0.08, 0.32, plastik(warna), [0, 0.04, 0], null, 0.04), pipa([[0.1, 0.08, 0.15], [0.22, 0.2, 0], [0.1, 0.08, -0.15]], 0.025, plastik('#E8403A')))
    else if (gaya === 'balet') s.add(bola(0.18, kain(warna), [0, 0.12, 0], [2.2, 0.7, 0.9]), pipa([[-0.05, 0.2, 0.15], [-0.1, 0.45, 0.05], [-0.05, 0.6, 0]], 0.012, kain(warna)), pipa([[-0.05, 0.2, -0.15], [-0.1, 0.45, -0.05], [-0.05, 0.6, 0]], 0.012, kain(warna)))
    else {
      const tinggi = gaya === 'bot' ? 0.75 : 0.3
      const kulit = bahan(warna, { kasar: gaya === 'kulit' ? 0.25 : 0.7 })
      s.add(kotak(0.85, 0.08, 0.34, bahan(gaya === 'sneaker' ? '#FFFFFF' : '#2A1A10', { kasar: 0.8 }), [0, 0.04, 0], null, 0.04), bola(0.2, kulit, [0.18, 0.16, 0], [1.6, 0.8, 0.85]), kotak(0.4, tinggi, 0.32, kulit, [-0.2, 0.08 + tinggi / 2, 0], null, 0.1))
      if (gaya === 'sneaker') s.add(...[0.05, 0.15, 0.25].map((x) => kotak(0.03, 0.02, 0.3, bahan('#FFFFFF'), [x, 0.3, 0], null, 0)))
    }
    s.position.z = z; return s
  }
  const kiri = satu(0.22), kanan = satu(-0.22)
  return hidup(grup(kiri, kanan), (t) => { [kiri, kanan].forEach((s, i) => { const f = Math.sin(t * 4 + i * Math.PI); s.position.y = Math.max(0, f) * 0.25; s.position.x = f * 0.25; s.rotation.z = Math.max(0, f) * 0.3 }) })
}
function kacamata(hitam = false) {
  const lensa = hitam ? bahan('#1A1C22', { kasar: 0.05, logam: 0.4 }) : bahan('#CFEFFF', { kaca: 0.35 })
  const bingkai = hitam ? bahan(HITAM, { kasar: 0.3 }) : bahan('#7A4A2A', { kasar: 0.3 })
  const g = grup(donat(0.22, 0.03, bingkai, [0.27, 0.5, 0]), donat(0.22, 0.03, bingkai, [-0.27, 0.5, 0]), tabung(0.21, 0.21, 0.01, lensa, [0.27, 0.5, 0], [Math.PI / 2, 0, 0], 32), tabung(0.21, 0.21, 0.01, lensa, [-0.27, 0.5, 0], [Math.PI / 2, 0, 0], 32), pipa([[-0.06, 0.55, 0], [0, 0.6, 0], [0.06, 0.55, 0]], 0.02, bingkai),
    poros([0.49, 0.5, 0], kotak(0.03, 0.04, 0.7, bingkai, [0, 0, -0.35], null, 0.01)), poros([-0.49, 0.5, 0], kotak(0.03, 0.04, 0.7, bingkai, [0, 0, -0.35], null, 0.01)), kilau([0.35, 0.62, 0.05]))
  return semua(g, (t) => { g.rotation.y = Math.sin(t * 0.9) * 0.6; g.position.y = Math.sin(t * 1.8) * 0.05 })
}
function tasSekolah() {
  const tutup = poros([0, 1.15, -0.22], kotak(0.8, 0.06, 0.5, kain('#E8403A'), [0, 0, 0.25], [0.1, 0, 0], 0.04))
  const g = grup(kotak(0.8, 1.1, 0.45, kain('#3A7BE8'), [0, 0.6, 0], null, 0.15), kotak(0.55, 0.4, 0.15, kain('#2E5FA8'), [0, 0.45, 0.27], null, 0.08), ...[0.25, -0.25].map((x) => kotak(0.1, 0.9, 0.04, kain('#24497F'), [x, 0.6, -0.25], null, 0.02)), kotak(0.3, 0.38, 0.06, bahan('#FFD84D', { kasar: 0.7 }), [0.05, 1.05, 0], [0.1, 0.2, 0], 0.02), kotak(0.26, 0.34, 0.05, bahan('#7FE0A8', { kasar: 0.7 }), [-0.15, 1.02, -0.03], [-0.1, -0.2, 0], 0.02), tutup)
  return hidup(g, (t) => { tutup.rotation.x = -bukaTutup(t, 4) * 2.2; g.position.y = Math.abs(Math.sin(t * 3)) * 0.05 })
}
function tasTangan() {
  const g = grup(tebal([[-0.55, 0], [0.55, 0], [0.42, 0.8], [-0.42, 0.8]], 0.35, bahan('#C8487A', { kasar: 0.3 }), [0, 0, 0], null, 0.05), kotak(0.2, 0.1, 0.05, emas(), [0, 0.6, 0.2], null, 0.02), pipa([[-0.3, 0.75, 0], [-0.25, 1.15, 0], [0.25, 1.15, 0], [0.3, 0.75, 0]], 0.03, bahan('#8A3A6A', { kasar: 0.3 })))
  const p = poros([0, 1.15, 0], di(g, [0, -1.15, 0]))
  return hidup(grup(p), (t) => { p.rotation.z = Math.sin(t * 2) * 0.15 })
}
function dompet() {
  const tutup = poros([0, 0.42, -0.08], kotak(0.9, 0.04, 0.55, bahan('#8A5A33', { kasar: 0.4 }), [0, 0, 0.28], null, 0.03))
  const koin = [0, 1, 2].map(() => tabung(0.1, 0.1, 0.02, emas(), [0, 0, 0], [Math.PI / 2, 0, 0], 24))
  const g = grup(kotak(0.9, 0.42, 0.18, bahan('#8A5A33', { kasar: 0.4 }), [0, 0.21, 0], null, 0.04), kotak(0.6, 0.3, 0.02, bahan('#6FBF6A', { kasar: 0.8 }), [0, 0.35, 0.02], null, 0), tutup, ...koin)
  return hidup(g, (t) => { const f = bukaTutup(t, 4); tutup.rotation.x = -f * 2.4; koin.forEach((k, i) => { const u = Math.max(0, f - 0.3 - i * 0.15); k.position.set(-0.2 + i * 0.2, 0.4 + u * 0.8, 0); k.rotation.y = t * 4 + i; k.visible = f > 0.3 + i * 0.15 }) })
}
function payung() {
  const n = 8
  const rangka = grup()
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.85, 4, 8, (i / n) * TAU, TAU / n, 0, Math.PI / 2.3), bahan(i % 2 ? '#E8403A' : '#FFFFFF', { kasar: 0.6, sisi: true })); m.castShadow = true; rangka.add(m) }
  rangka.position.y = 1.15
  const g = grup(tabung(0.025, 0.025, 1.5, bahan('#444444'), [0, 0.95, 0], null, 10), pipa([[0, 0.25, 0], [0, 0.12, 0], [0.12, 0.08, 0], [0.18, 0.18, 0]], 0.035, bahan('#8A4E2B')), rangka, bola(0.04, bahan('#444444'), [0, 1.98, 0]))
  return hidup(g, (t) => { const f = bukaTutup(t, 4.5); rangka.scale.set(0.15 + f * 0.85, 1.6 - f * 0.6, 0.15 + f * 0.85); rangka.position.y = 1.15 - (1 - f) * 0.6; rangka.rotation.y = t * 0.3 })
}
function cincin() {
  const c = grup(donat(0.38, 0.07, emas(), [0, 0, 0]), bola(0.13, bahan('#DFF6FF', { kasar: 0.02, logam: 0.1 }), [0, 0.45, 0], [1, 1.2, 1]), kerucut(0.1, 0.1, emas(), [0, 0.38, 0]))
  c.position.y = 0.6
  return semua(grup(c, kilau([0.1, 1.2, 0.1]), kilau([0.3, 0.8, 0.2], '#FFF6C9', 1.5)), (t) => { c.rotation.y = t * 1.2; c.position.y = 0.6 + Math.sin(t * 1.6) * 0.05 })
}
function pita() {
  const merah = kain('#FF4F7A')
  const lingkar = [-1, 1].map((s) => poros([0, 0.6, 0], bola(0.3, merah, [s * 0.32, 0.02, 0], [1.2, 0.75, 0.3])))
  const g = grup(...lingkar, bola(0.12, merah, [0, 0.6, 0], [1, 1, 0.6]), tebal([[0, 0], [0.12, -0.55], [0.22, -0.5], [0.06, 0]], 0.04, merah, [0.02, 0.58, 0], null, 0.02), tebal([[0, 0], [-0.12, -0.55], [-0.22, -0.5], [-0.06, 0]], 0.04, merah, [-0.02, 0.58, 0], null, 0.02))
  return hidup(g, (t) => { lingkar.forEach((l, i) => { l.rotation.z = Math.sin(t * 3 + i) * 0.12; l.scale.y = 1 + Math.sin(t * 3 + i) * 0.08 }); g.rotation.y = Math.sin(t) * 0.4 })
}

/* ---------- mainan dan sekolah ---------- */
async function bonekaBeruang({ muat }) {
  const b = pasang(await muat(F('bear')), 1.2)
  const hati = naik(() => tebal([[0, -0.1], [0.12, 0.03], [0.07, 0.1], [0, 0.05], [-0.07, 0.1], [-0.12, 0.03]], 0.04, unik('#FF6B8A', { buram: 1 }), [0, 0, 0], null, 0.02), 3, [0, 1.2, 0.2], { tinggi: 0.7, laju: 0.4 })
  return semua(grup(b, hati), (t) => { b.rotation.z = Math.sin(t * 2) * 0.12; b.position.y = Math.abs(Math.sin(t * 2)) * 0.06 })
}
// kotak tak terlihat: ikut dihitung saat mengukur model, supaya benda yang melompat tetap di dalam bingkai kamera
function ruang(w, h, d, y = h / 2) { const m = kotak(w, h, d, bahan('#FFFFFF'), [0, y, 0], null, 0); m.visible = false; m.castShadow = false; return m }
function bolaPantul(b, r = 0.4) {
  const bayang = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.2 }))
  bayang.rotation.x = -Math.PI / 2; bayang.position.y = 0.005
  return hidup(grup(b, bayang, ruang(r * 2.4, r * 2 + 1.0, r * 2.4)), (t) => { const f = siklus(t, 1.1), y = 4 * f * (1 - f); b.position.y = r + y * 1.0; const tekan = f < 0.06 || f > 0.94 ? 0.82 : 1; b.scale.set(1 / Math.sqrt(tekan), tekan, 1 / Math.sqrt(tekan)); b.rotation.z = -t * 3; bayang.scale.setScalar(1 - y * 0.5) })
}
function bolaTekstur(gambar, kasar) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.4, 48, 32), new THREE.MeshStandardMaterial({ map: kanvas(512, 256, gambar), roughness: kasar })); m.castShadow = true
  return m
}
const bolaSepak = () => bolaPantul(bolaTekstur((c, w, h) => { c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h); c.fillStyle = '#1E1F24'; for (let i = 0; i < 12; i++) { const x = (i % 6) * (w / 6) + (Math.floor(i / 6) ? w / 12 : 0), y = Math.floor(i / 6) ? h * 0.7 : h * 0.3; c.beginPath(); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU - Math.PI / 2; c.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 30) } c.fill() } }, 0.45))
const bolaBasket = () => bolaPantul(bolaTekstur((c, w, h) => { c.fillStyle = '#E8792A'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2A1A10'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); for (const x of [w / 4, (3 * w) / 4]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke() } c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.12, h * 0.6, 0, 0, TAU); c.stroke() }, 0.7))
function yoyo() {
  const y = grup(tabung(0.3, 0.3, 0.12, plastik('#E8403A'), [0, 0, 0.09], [Math.PI / 2, 0, 0], 32), tabung(0.3, 0.3, 0.12, plastik('#E8403A'), [0, 0, -0.09], [Math.PI / 2, 0, 0], 32), tabung(0.06, 0.06, 0.08, bahan('#FFFFFF'), [0, 0, 0], [Math.PI / 2, 0, 0], 12), tabung(0.2, 0.2, 0.01, plastik('#FFD84D'), [0, 0, 0.155], [Math.PI / 2, 0, 0], 32), tabung(0.2, 0.2, 0.01, plastik('#FFD84D'), [0, 0, -0.155], [Math.PI / 2, 0, 0], 32))
  const tali = tabung(0.008, 0.008, 1, bahan('#FFFFFF'), [0, 0, 0], null, 6)
  const jari = grup(kapsul(0.07, 0.18, bahan('#F2C29B'), [0, 2.1, 0]), donat(0.05, 0.015, bahan('#FFFFFF'), [0, 2.03, 0], [Math.PI / 2, 0, 0]))
  return hidup(grup(y, tali, jari), (t) => { const f = (Math.sin(t * 2.4) + 1) / 2, yy = 0.4 + (1 - f) * 1.3; y.position.y = yy; y.rotation.z = -t * 14 * (Math.cos(t * 2.4) > 0 ? 1 : -1); tali.scale.y = 2.0 - yy; tali.position.y = (2.0 + yy) / 2 })
}
function puzzle() {
  const keping = ['#E8403A', '#3AA0E8', '#FFD84D', '#2E9E5B'].map((c, i) => {
    const x = (i % 2) - 0.5, z = Math.floor(i / 2) - 0.5
    const k = grup(kotak(0.48, 0.08, 0.48, plastik(c), [0, 0, 0], null, 0.02), tabung(0.09, 0.09, 0.08, plastik(c), [x > 0 ? -0.26 : 0.26, 0, 0], null, 20), tabung(0.09, 0.09, 0.08, plastik(c), [0, 0, z > 0 ? -0.26 : 0.26], null, 20))
    k.userData.p = [x * 0.5, 0.06, z * 0.5]; k.userData.dari = [x * 1.6, 0.6 + i * 0.1, z * 1.4]
    return k
  })
  return hidup(grup(kotak(1.2, 0.04, 1.2, bahan(KAYU), [0, 0.0, 0], null, 0.02), ...keping), (t) => keping.forEach((k, i) => { const f = bukaTutup(t + i * 0.25, 5); k.position.set(...k.userData.p.map((v, j) => v + (k.userData.dari[j] - v) * (1 - f))); k.rotation.y = (1 - f) * (i + 1) }))
}
function dadu() {
  const muka = (n) => kanvas(128, 128, (c) => { c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, 128, 128); c.fillStyle = n === 1 ? '#E8403A' : '#1E1F24'; const P = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[30, 30], [98, 30], [64, 64], [30, 98], [98, 98]], 6: [[34, 28], [94, 28], [34, 64], [94, 64], [34, 100], [94, 100]] }[n]; P.forEach(([x, y]) => { c.beginPath(); c.arc(x, y, n === 1 ? 20 : 12, 0, TAU); c.fill() }) })
  const d = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), [1, 6, 2, 5, 3, 4].map((n) => new THREE.MeshStandardMaterial({ map: muka(n), roughness: 0.3 })))
  d.castShadow = true
  return hidup(grup(d, ruang(2.2, 1.2, 0.8)), (t) => { const u = Math.min(1, siklus(t, 2.4) / 0.6); d.position.set(-0.8 + u * 1.6, 0.3 + Math.abs(Math.sin(u * Math.PI * 3)) * 0.5 * (1 - u), 0); d.rotation.set(u * Math.PI * 2, u * Math.PI, -u * Math.PI * 2) })
}
function balon() {
  const b = grup(bola(0.42, bahan('#E8403A', { kasar: 0.15 }), [0, 0, 0], [1, 1.2, 1]), kerucut(0.06, 0.08, bahan('#E8403A'), [0, -0.52, 0]), pipa([[0, -0.55, 0], [0.08, -1.0, 0], [-0.05, -1.5, 0]], 0.006, bahan('#FFFFFF')))
  const b2 = grup(bola(0.32, bahan('#3AA0E8', { kasar: 0.15 }), [0, 0, 0], [1, 1.2, 1]), pipa([[0, -0.4, 0], [-0.05, -0.9, 0], [0.05, -1.2, 0]], 0.006, bahan('#FFFFFF')))
  b2.position.set(0.55, 1.3, -0.2)
  return hidup(grup(b, b2), (t) => { b.position.set(Math.sin(t * 0.9) * 0.15, 1.55 + Math.sin(t * 1.4) * 0.12, 0); b.rotation.z = Math.sin(t * 1.1) * 0.12; b2.position.y = 1.3 + Math.sin(t * 1.4 + 1) * 0.1; b2.rotation.z = Math.sin(t * 1.2 + 2) * 0.15 })
}
function kado() {
  const merah = plastik('#E8403A'), pitaM = plastik('#FFD84D')
  const tutup = grup(kotak(0.92, 0.18, 0.92, merah, [0, 0.09, 0], null, 0.03), kotak(0.94, 0.19, 0.15, pitaM, [0, 0.09, 0], null, 0.01), kotak(0.15, 0.19, 0.94, pitaM, [0, 0.09, 0], null, 0.01), bola(0.12, pitaM, [0.1, 0.25, 0], [1.3, 0.8, 0.6]), bola(0.12, pitaM, [-0.1, 0.25, 0], [1.3, 0.8, 0.6]))
  const konfeti = grup(...Array.from({ length: 18 }, (_, i) => { const k = kotak(0.05, 0.05, 0.01, bahan(['#E8403A', '#3AA0E8', '#FFD84D', '#2E9E5B', '#FF8FB1'][i % 5]), [0, 0, 0], null, 0); k.castShadow = false; k.userData.a = i * 2.4; k.userData.v = 0.6 + (i % 4) * 0.2; return k }))
  const g = grup(kotak(0.85, 0.8, 0.85, merah, [0, 0.4, 0], null, 0.02), kotak(0.87, 0.81, 0.15, pitaM, [0, 0.4, 0], null, 0.01), kotak(0.15, 0.81, 0.87, pitaM, [0, 0.4, 0], null, 0.01), tutup, konfeti)
  return hidup(g, (t) => { const f = bukaTutup(t, 4); tutup.position.set(f * 0.35, 0.8 + f * 0.5, 0); tutup.rotation.z = -f * 0.6; konfeti.visible = f > 0.3; const u = siklus(t, 4) * 3; konfeti.children.forEach((k) => { k.position.set(Math.cos(k.userData.a) * u * 0.3, 0.8 + u * k.userData.v - u * u * 0.18, Math.sin(k.userData.a) * u * 0.3); k.rotation.set(t * 5, t * 3 + k.userData.a, 0) }) })
}
function bonekaSusun() {
  const lapis = (s, c) => {
    const bawah = putar([[0.001, 0], [0.3, 0.02], [0.36, 0.25], [0.32, 0.45]].map(([x, y]) => [x * s, y * s]), bahan(c, { kasar: 0.3 }), [0, 0, 0], 32)
    const atas = grup(putar([[0.32, 0], [0.28, 0.2], [0.24, 0.5], [0.15, 0.72], [0.001, 0.78]].map(([x, y]) => [x * s, y * s]), bahan(c, { kasar: 0.3 }), [0, 0, 0], 32), tabung(0.16 * s, 0.16 * s, 0.005, bahan('#F2C29B'), [0, 0.4 * s, 0.215 * s], [Math.PI / 2, 0, 0], 24), bola(0.025 * s, bahan(HITAM), [0.06 * s, 0.43 * s, 0.22 * s]), bola(0.025 * s, bahan(HITAM), [-0.06 * s, 0.43 * s, 0.22 * s]), bola(0.03 * s, bahan('#FF8FB1'), [0.09 * s, 0.37 * s, 0.22 * s]), bola(0.03 * s, bahan('#FF8FB1'), [-0.09 * s, 0.37 * s, 0.22 * s]))
    atas.position.y = 0.45 * s
    return { g: grup(bawah, atas), atas, s }
  }
  const besar = lapis(1.6, '#E8403A'), sedang = lapis(1.15, '#3AA0E8'), kecil = lapis(0.75, '#FFD84D')
  return hidup(grup(besar.g, sedang.g, kecil.g), (t) => {
    const f = bukaTutup(t, 5)
    besar.atas.position.y = 0.72 + f * 0.7; besar.atas.position.x = -f * 0.25
    sedang.g.position.x = 0.85 * f; sedang.atas.position.y = 0.52 + Math.max(0, f - 0.5) * 0.9
    kecil.g.position.x = 1.5 * Math.max(0, (f - 0.4) / 0.6)
  })
}
function stikGame() {
  const tombol = ['#E8403A', '#3AA0E8', '#2E9E5B', '#FFD84D'].map((c, i) => { const a = (i / 4) * TAU; return tabung(0.06, 0.06, 0.06, plastik(c), [0.42 + Math.cos(a) * 0.12, 0.3, Math.sin(a) * 0.12], null, 16) })
  const tuas = grup(tabung(0.05, 0.05, 0.12, bahan(HITAM), [0, 0.06, 0], null, 12), tabung(0.1, 0.1, 0.04, bahan('#333333'), [0, 0.13, 0], null, 16))
  tuas.position.set(-0.4, 0.27, 0.05)
  const abu = plastik('#5A5E6B')
  const g = grup(kapsul(0.22, 0.7, abu, [0, 0.2, 0], [0, 0, Math.PI / 2]), bola(0.26, abu, [0.45, 0.16, 0.1], [1, 0.8, 1]), bola(0.26, abu, [-0.45, 0.16, 0.1], [1, 0.8, 1]), ...tombol, tuas)
  return hidup(g, (t) => { tombol.forEach((b, i) => { b.position.y = 0.3 - (Math.sin(t * 5 + i * 1.7) > 0.7 ? 0.03 : 0) }); tuas.rotation.x = Math.sin(t * 2.3) * 0.4; tuas.rotation.z = Math.cos(t * 1.7) * 0.4 })
}
function gendang() {
  const pemukul = [-1, 1].map((s) => poros([s * 0.55, 1.2, 0.3], kapsul(0.025, 0.6, bahan(KAYU), [-s * 0.25, -0.15, 0], [0, 0, s * 1.0]), bola(0.05, bahan(KAYU2), [-s * 0.52, -0.3, 0])))
  const kulit = tabung(0.48, 0.48, 0.02, bahan('#F4E6C8', { kasar: 0.8 }), [0, 0.86, 0], null, 40)
  const g = grup(putar([[0.001, 0], [0.38, 0], [0.48, 0.5], [0.5, 0.85]], bahan('#B04A2A', { kasar: 0.4, sisi: true }), [0, 0, 0], 40), kulit, donat(0.5, 0.03, emas(), [0, 0.85, 0], [Math.PI / 2, 0, 0]), ...Array.from({ length: 8 }, (_, i) => pipa([[Math.cos(i * 0.785) * 0.49, 0.84, Math.sin(i * 0.785) * 0.49], [Math.cos(i * 0.785 + 0.4) * 0.4, 0.1, Math.sin(i * 0.785 + 0.4) * 0.4]], 0.008, bahan('#F4E6C8'))), ...pemukul)
  return hidup(g, (t) => { pemukul.forEach((p, i) => { p.rotation.z = (i ? -1 : 1) * Math.max(0, Math.sin(t * 7 + i * Math.PI)) * 0.5 }); kulit.scale.y = 1 + Math.max(0, Math.sin(t * 14)) * 3 })
}
function gitar() {
  const senar = Array.from({ length: 6 }, (_, i) => kotak(1.55, 0.006, 0.006, bahan('#E8E2D2', { logam: 0.8 }), [0.35, 0.14, -0.1 + i * 0.04], null, 0))
  const coklat = bahan('#D98A3A', { kasar: 0.35 })
  const g = grup(bola(0.42, coklat, [-0.45, 0.0, 0], [1, 0.25, 1.0]), bola(0.32, coklat, [0.0, 0.0, 0], [1, 0.25, 0.9]), tabung(0.13, 0.13, 0.01, bahan('#1E1208'), [-0.25, 0.11, 0], null, 32), kotak(1.3, 0.06, 0.16, bahan('#5A3420'), [0.75, 0.1, 0], null, 0.02), kotak(0.3, 0.05, 0.22, bahan('#3A2010'), [1.5, 0.1, 0], null, 0.03), ...senar)
  g.position.y = 0.15; g.rotation.x = -0.25
  return semua(grup(g, naik((i) => notMusik(['#7A6CF0', '#E8403A', '#2E9E5B'][i % 3]), 4, [-0.2, 0.3, 0], { tinggi: 1.2, lebar: 0.8, laju: 0.45 })), (t) => { senar.forEach((s, i) => { s.position.y = 0.14 + Math.sin(t * 60 + i) * 0.004 * Math.max(0, Math.sin(t * 3 - i * 0.3)) }) })
}
function terompet() {
  const g = grup(putar([[0.04, 0], [0.05, 0.6], [0.09, 0.85], [0.2, 1.0], [0.32, 1.08]], emas(), [0, 0, 0], 40), tabung(0.04, 0.04, 0.12, emas(), [0, -0.05, 0], null, 16), ...[0.25, 0.35, 0.45].map((y) => tabung(0.035, 0.035, 0.2, emas(), [0.1, y, 0], [0, 0, Math.PI / 2], 12)), pipa([[0, 0.15, 0], [0.18, 0.2, 0], [0.18, 0.55, 0], [0, 0.6, 0]], 0.025, emas()))
  g.rotation.z = -Math.PI / 2; g.position.set(-0.5, 0.35, 0)
  return semua(grup(g, naik((i) => notMusik(['#E8403A', '#FFB13B', '#3AA0E8'][i % 3]), 5, [0.7, 0.4, 0], { tinggi: 1.1, lebar: 0.6, laju: 0.5 })), (t) => { g.rotation.x = Math.sin(t * 6) * 0.04 })
}
function piano() {
  const putihT = Array.from({ length: 10 }, (_, i) => poros([-0.9 + i * 0.2, 0.62, 0.3], kotak(0.18, 0.06, 0.55, bahan('#FFFFFF', { kasar: 0.3 }), [0, 0, -0.27], null, 0.01)))
  const hitamT = [0, 1, 3, 4, 5, 7, 8].map((i) => poros([-0.8 + i * 0.2, 0.68, 0.18], kotak(0.11, 0.06, 0.32, bahan('#1E1F24', { kasar: 0.2 }), [0, 0, -0.16], null, 0.01)))
  const badan = bahan('#1E1F24', { kasar: 0.15, logam: 0.1 })
  const g = grup(kotak(2.2, 0.6, 0.9, badan, [0, 0.3, -0.25], null, 0.04), kotak(2.2, 0.9, 0.2, badan, [0, 0.95, -0.6], null, 0.04), kotak(2.0, 0.04, 0.05, emas(), [0, 0.66, 0.31], null, 0), ...putihT, ...hitamT, naik((i) => notMusik(['#7A6CF0', '#E8403A', '#2E9E5B'][i % 3]), 4, [0, 1.3, 0], { tinggi: 0.8, lebar: 1.6, laju: 0.4 }))
  return semua(g, (t) => { putihT.forEach((k, i) => { k.rotation.x = Math.sin(t * 6 - i * 0.7) > 0.85 ? 0.1 : 0 }); hitamT.forEach((k, i) => { k.rotation.x = Math.sin(t * 5 - i * 1.3) > 0.9 ? 0.12 : 0 }) })
}
function buku() {
  const kertas = bahan('#FFF8E8', { kasar: 0.9, sisi: true })
  const halaman = Array.from({ length: 3 }, (_, i) => poros([0, 0.13 + i * 0.005, 0], kotak(0.7, 0.01, 0.95, kertas, [0.35, 0, 0], null, 0)))
  const tulisan = kanvas(256, 256, (c) => { c.fillStyle = '#FFF8E8'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#FF8C7A'; c.beginPath(); c.arc(128, 90, 50, 0, TAU); c.fill(); c.fillStyle = '#7A6CF0'; for (let i = 0; i < 4; i++) c.fillRect(30, 170 + i * 18, 196 - (i % 2) * 40, 8) })
  const kiri = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.95), new THREE.MeshStandardMaterial({ map: tulisan, roughness: 0.9 }))
  const g = grup(kotak(1.5, 0.08, 1.05, bahan('#C8302A', { kasar: 0.5 }), [0, 0.04, 0], null, 0.02), kotak(0.72, 0.05, 0.97, kertas, [-0.37, 0.1, 0], null, 0.01), kotak(0.72, 0.05, 0.97, kertas, [0.37, 0.1, 0], null, 0.01), di(kiri, [-0.37, 0.126, 0], [-Math.PI / 2, 0, 0]), ...halaman)
  return hidup(g, (t) => halaman.forEach((h, i) => { const f = siklus(t + i * 0.8, 2.4); h.rotation.z = halus(Math.min(1, f / 0.5)) * Math.PI * 0.98 }))
}
// alat tulis: ujungnya bergerak dan meninggalkan garis di kertas
function alatGambar(ujung, warna) {
  const garis = grup()
  const kertas = kotak(1.6, 0.02, 1.1, bahan('#FFFFFF', { kasar: 0.9 }), [0, 0.01, 0], null, 0)
  const titik = Array.from({ length: 40 }, () => { const d = kotak(0.06, 0.005, 0.06, bahan(warna), [0, 0.025, 0], null, 0); d.castShadow = false; garis.add(d); return d })
  const jalur = (u) => [-0.6 + u * 1.2, Math.sin(u * TAU * 1.5) * 0.3]
  const pena = grup(ujung)
  return hidup(grup(kertas, garis, pena), (t) => {
    const f = siklus(t, 4)
    const [x, z] = jalur(Math.min(1, f / 0.85))
    pena.position.set(x, 0.02 + (f > 0.85 ? (f - 0.85) * 2 : 0), z)
    titik.forEach((d, i) => { const u = i / 39; d.visible = u <= f / 0.85; const [a, b] = jalur(u); d.position.x = a; d.position.z = b })
  })
}
function pensil() {
  const p = grup(tabung(0.07, 0.07, 1.2, bahan('#FFD84D', { kasar: 0.4 }), [0, 0.76, 0], null, 6), kerucut(0.07, 0.18, bahan('#E8C39A'), [0, 0.08, 0], [Math.PI, 0, 0], 6), tabung(0.072, 0.072, 0.08, krom(), [0, 1.39, 0], null, 16), tabung(0.07, 0.07, 0.12, bahan('#FF8FB1'), [0, 1.48, 0], null, 16))
  p.rotation.z = 0.35
  return alatGambar(p, '#3A3350')
}
function krayon() {
  const p = grup(tabung(0.08, 0.08, 0.9, bahan('#E8403A', { kasar: 0.6 }), [0, 0.6, 0], null, 20), kerucut(0.08, 0.15, bahan('#E8403A', { kasar: 0.6 }), [0, 0.08, 0], [Math.PI, 0, 0], 20), tabung(0.082, 0.082, 0.5, bahan('#FFF4E6'), [0, 0.65, 0], null, 20))
  p.rotation.z = 0.35
  return alatGambar(p, '#E8403A')
}
function kuas() {
  const p = grup(tabung(0.04, 0.05, 1.0, bahan(KAYU, { kasar: 0.4 }), [0, 0.8, 0], null, 12), tabung(0.06, 0.05, 0.18, krom(), [0, 0.22, 0], null, 12), kerucut(0.06, 0.18, bahan('#3AA0E8', { kasar: 0.9 }), [0, 0.06, 0], [Math.PI, 0, 0], 12))
  p.rotation.z = 0.35
  return alatGambar(p, '#3AA0E8')
}
function gunting() {
  const bilah = (s) => grup(kotak(0.9, 0.02, 0.1, krom(), [0.45, s * 0.012, 0], null, 0.01), donat(0.14, 0.035, plastik('#E8403A'), [-0.2, s * 0.012, s * 0.1], [Math.PI / 2, 0, 0]))
  const a = bilah(1), b = bilah(-1)
  a.position.y = b.position.y = 0.1
  const kertas = kotak(0.6, 0.01, 0.5, bahan('#7FCBFF', { sisi: true }), [1.15, 0.1, 0], null, 0)
  return hidup(grup(a, b, kertas, bola(0.03, krom(), [0, 0.1, 0])), (t) => { const f = Math.abs(Math.sin(t * 3)); a.rotation.y = f * 0.4; b.rotation.y = -f * 0.4; kertas.position.x = 1.1 - siklus(t, 3) * 0.4 })
}
function penggaris() {
  const tex = kanvas(512, 64, (c, w) => { c.fillStyle = '#FFE680'; c.fillRect(0, 0, w, 64); c.fillStyle = '#3A3350'; for (let i = 0; i <= 30; i++) { const x = 10 + i * 16.4; c.fillRect(x, 0, 2, i % 5 ? 14 : 26); if (i % 5 === 0) { c.font = 'bold 14px sans-serif'; c.fillText(i, x - 3, 44) } } })
  const kuning = bahan('#F2C94A')
  const pg = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 0.3), [kuning, kuning, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }), kuning, kuning, kuning])
  pg.castShadow = true; pg.position.y = 0.02
  const pensilP = grup(tabung(0.04, 0.04, 0.7, bahan('#3AA0E8'), [0, 0.4, 0], null, 6), kerucut(0.04, 0.1, bahan('#E8C39A'), [0, 0.0, 0], [Math.PI, 0, 0], 6))
  pensilP.rotation.x = -0.3
  const garis = kotak(1, 0.005, 0.03, bahan('#3A3350'), [0, 0.012, 0.2], null, 0)
  return hidup(grup(kotak(2, 0.01, 1, bahan('#FFFFFF', { kasar: 0.9 }), [0, 0, 0.2], null, 0), pg, pensilP, garis), (t) => { const f = siklus(t, 3), x = -0.8 + Math.min(1, f / 0.8) * 1.6; pensilP.position.set(x, 0.05, 0.22); garis.scale.x = Math.max(0.001, x + 0.8); garis.position.x = -0.8 + (x + 0.8) / 2 })
}
function paletCat() {
  const palet = tebal([[-0.7, -0.4], [0.5, -0.5], [0.75, 0], [0.5, 0.45], [-0.4, 0.5], [-0.75, 0.1]], 0.05, bahan(KAYU, { kasar: 0.5 }), [0, 0.04, 0], [-Math.PI / 2, 0, 0], 0.02)
  const cat = ['#E8403A', '#FFD84D', '#3AA0E8', '#2E9E5B', '#7A6CF0'].map((c, i) => { const a = (i / 5) * Math.PI * 1.4 + 0.3; return bola(0.11, bahan(c, { kasar: 0.2 }), [Math.cos(a) * 0.45, 0.1, -Math.sin(a) * 0.32], [1, 0.4, 1]) })
  const ujung = unik('#E8403A', { kasar: 0.9 })
  const kuasP = grup(tabung(0.03, 0.04, 0.9, bahan(KAYU), [0, 0.55, 0], null, 12), kerucut(0.05, 0.14, ujung, [0, 0.07, 0], [Math.PI, 0, 0], 12))
  kuasP.rotation.z = 0.5
  return hidup(grup(palet, ...cat, kuasP), (t) => { const i = Math.floor(t / 1.2) % 5, f = siklus(t, 1.2), c = cat[i]; kuasP.position.set(c.position.x, 0.08 + Math.sin(f * Math.PI) * 0.35, c.position.z); ujung.color.copy(c.material.color) })
}

/* ---------- alat ---------- */
function palu() {
  const p = poros([-0.7, 0.55, 0], tabung(0.05, 0.05, 1.0, bahan(KAYU, { kasar: 0.5 }), [0.5, 0, 0], [0, 0, Math.PI / 2], 12), kotak(0.18, 0.4, 0.18, bahan('#555A63', { logam: 0.8, kasar: 0.3 }), [1.0, 0.05, 0], null, 0.03))
  const paku = grup(tabung(0.02, 0.02, 0.4, krom(), [0, 0.2, 0], null, 8), tabung(0.06, 0.06, 0.02, krom(), [0, 0.4, 0], null, 12))
  paku.position.x = 0.3
  const percik = kilau([0.3, 0.6, 0.1], '#FFE680')
  return semua(grup(kotak(1.2, 0.2, 0.6, bahan(KAYU, { kasar: 0.7 }), [0.3, 0.1, 0], null, 0.02), paku, p, percik), (t) => { const f = siklus(t, 0.9); p.rotation.z = f < 0.6 ? halus(f / 0.6) * 0.9 : 0.9 - ((f - 0.6) / 0.4) * 0.9; const k = siklus(t, 0.9 * 6); paku.position.y = 0.15 - Math.floor(k * 6) * 0.04; percik.visible = f > 0.9 || f < 0.05 })
}
function obeng() {
  const o = grup(kapsul(0.09, 0.35, plastik('#E8403A'), [0, 0.75, 0]), tabung(0.025, 0.025, 0.6, krom(), [0, 0.3, 0], null, 12), kotak(0.06, 0.08, 0.015, krom(), [0, 0.0, 0], null, 0))
  const sekrup = grup(tabung(0.08, 0.08, 0.03, krom(), [0, 0, 0], null, 20), kotak(0.14, 0.02, 0.02, bahan('#555555'), [0, 0.02, 0], null, 0))
  return hidup(grup(kotak(1.2, 0.15, 0.8, bahan(KAYU, { kasar: 0.7 }), [0, 0.075, 0], null, 0.02), sekrup, o), (t) => { const f = siklus(t, 4); o.rotation.y = t * 4; sekrup.rotation.y = t * 4; sekrup.position.y = 0.17 - f * 0.05; o.position.y = 0.2 - f * 0.05 })
}
function kunciPas() {
  const k = grup(kotak(1.1, 0.05, 0.12, krom(), [0.55, 0, 0], null, 0.02), donat(0.11, 0.035, krom(), [1.15, 0, 0], [Math.PI / 2, 0, 0]), tebal([[0, -0.15], [0.25, -0.15], [0.3, -0.05], [0.12, -0.05], [0.12, 0.05], [0.3, 0.05], [0.25, 0.15], [0, 0.15]], 0.05, krom(), [-0.08, 0, 0], [Math.PI / 2, 0, 0], 0.01))
  const baut = grup(tabung(0.08, 0.08, 0.1, bahan('#888888', { logam: 0.8 }), [0, 0, 0], null, 6), tabung(0.03, 0.03, 0.3, krom(), [0, -0.15, 0], null, 12))
  baut.position.set(0, 0.35, 0)
  const p = poros([0, 0.35, 0], di(k, [0.05, 0, 0]))
  return hidup(grup(kotak(1.0, 0.3, 0.8, bahan('#6B7280', { logam: 0.6, kasar: 0.4 }), [0, 0.15, 0], null, 0.03), baut, p), (t) => { const a = Math.sin(t * 2) * 0.8 + t * 0.2; p.rotation.y = a; baut.rotation.y = a })
}
function gergaji() {
  const g = grup(tebal([[0, 0], [1.2, 0.12], [1.2, 0.3], [0, 0.3]], 0.015, krom(), [0, 0, 0], null, 0), ...Array.from({ length: 16 }, (_, i) => kerucut(0.03, 0.06, krom(), [0.05 + i * 0.075, -0.02, 0], [Math.PI, 0, 0], 3)), tebal([[-0.1, 0.0], [0.15, 0.0], [0.15, 0.4], [-0.25, 0.45], [-0.3, 0.1]], 0.08, bahan('#C8302A'), [-0.15, 0.05, 0], null, 0.03))
  const s = grup(g)
  const serbuk = naik(() => bola(0.025, unik('#E8C39A', { buram: 0.9 }), [0, 0, 0]), 8, [0.4, 0.3, 0.25], { tinggi: -0.3, lebar: 0.4, laju: 1.2 })
  return semua(grup(kotak(1.6, 0.3, 0.4, bahan(KAYU, { kasar: 0.7 }), [0.4, 0.15, 0], null, 0.02), s, serbuk), (t) => { s.position.set(Math.sin(t * 5) * 0.35 - 0.2, 0.32 + Math.cos(t * 5) * 0.02, 0); s.rotation.z = 0.15 })
}
function kotakPerkakas() {
  const merah = bahan('#C8302A', { kasar: 0.35, logam: 0.3 })
  const tutup = poros([0, 0.6, -0.35], kotak(1.2, 0.12, 0.7, merah, [0, 0.06, 0.35], null, 0.03), pipa([[-0.25, 0.12, 0.35], [-0.2, 0.3, 0.35], [0.2, 0.3, 0.35], [0.25, 0.12, 0.35]], 0.03, bahan(HITAM)))
  const isi = grup(kotak(0.6, 0.06, 0.06, bahan('#555555', { logam: 0.7 }), [-0.1, 0.58, 0.05], [0, 0.3, 0], 0.02), kapsul(0.05, 0.25, plastik('#FFD84D'), [0.3, 0.6, -0.05], [0, 0, Math.PI / 2]), kotak(0.4, 0.04, 0.08, krom(), [0.1, 0.6, 0.15], [0, -0.4, 0], 0.01))
  return hidup(grup(kotak(1.2, 0.6, 0.7, merah, [0, 0.3, 0], null, 0.04), isi, tutup), (t) => { const f = bukaTutup(t, 4); tutup.rotation.x = -f * 1.9; isi.position.y = f * 0.2 })
}
function magnet() {
  const merah = bahan('#D8302A', { kasar: 0.3, logam: 0.3 })
  const m = grup(donat(0.35, 0.12, merah, [0, 0, 0], null, Math.PI), kotak(0.24, 0.3, 0.24, merah, [0.35, -0.15, 0], null, 0.02), kotak(0.24, 0.3, 0.24, merah, [-0.35, -0.15, 0], null, 0.02), kotak(0.25, 0.12, 0.25, krom(), [0.35, -0.36, 0], null, 0.01), kotak(0.25, 0.12, 0.25, krom(), [-0.35, -0.36, 0], null, 0.01))
  m.position.y = 1.2
  const klip = Array.from({ length: 6 }, (_, i) => { const k = grup(donat(0.06, 0.012, krom(), [0, 0, 0], [Math.PI / 2, 0, 0]), donat(0.06, 0.012, krom(), [0.08, 0, 0], [Math.PI / 2, 0, 0])); k.userData.x = -0.6 + i * 0.24; return k })
  return hidup(grup(m, ...klip), (t) => { const f = bukaTutup(t, 4); m.position.y = 1.2 - f * 0.3; klip.forEach((k, i) => { const u = halus(Math.min(1, Math.max(0, f * 1.6 - i * 0.1))); k.position.set(k.userData.x * (1 - u) + (i % 2 ? 0.35 : -0.35) * u, 0.02 + u * (0.5 - (i % 3) * 0.08), (i % 3 - 1) * 0.08 * u); k.rotation.z = u * 1.2 }) })
}

/* ---------- resep ---------- */
const meja = (buat, o = {}) => ({ buat: async (x) => semua(await buat(x)), panggung: 'meja', ...o })
const lantai = (buat, o = {}) => meja(buat, { panggung: 'lantai', ...o })
const jemur = (buat) => meja(buat, { panggung: 'kosong', kamera: 'samping' })

const RESEP = {
  kursi: lantai(kursi), sofa: lantai(sofa), 'tempat tidur': lantai(tempatTidur), pintu: lantai(pintu), jendela: meja(jendela, { kamera: 'samping' }),
  cermin: meja(cermin), tangga: lantai(tangga), lampu: meja(lampu), lilin: meja(lilin), jam: meja(jam, { kamera: 'samping' }), 'bingkai foto': meja(bingkaiFoto, { kamera: 'samping' }),
  'tanaman pot': meja(tanamanPot), televisi: meja(televisi, { kamera: 'samping' }), radio: meja(radio), telepon: meja(telepon), ponsel: meja(ponsel, { kamera: 'samping' }),
  laptop: meja(laptop), komputer: meja(komputer, { kamera: 'samping' }), kamera: meja(kamera), senter: meja(senter), baterai: meja(baterai), colokan: meja(colokan),
  kunci: meja(kunci), gembok: meja(gembok), 'kotak surat': lantai(kotakSurat), kardus: lantai(kardus), 'tempat sampah': lantai(tempatSampah),
  'garpu dan pisau': meja(garpuPisau), piring: meja(piring, { kamera: 'atas' }), sumpit: meja(sumpit), mangkuk: meja(mangkuk), teko: meja(teko), toples: meja(toples),
  kaleng: meja(kaleng), 'jam weker': meja(jamWeker), 'pemadam api': lantai(pemadam),
  'bak mandi': lantai(bakMandi), pancuran: lantai(pancuran), toilet: lantai(toilet), sabun: meja(sabun), spons: meja(spons), 'sikat gigi': meja(sikatGigi),
  tisu: meja(tisu), 'botol losion': meja(botolLosion), ember: lantai(ember), sapu: lantai(sapu), keranjang: lantai(keranjang),
  kaos: jemur(() => kaos()), celana: jemur(() => celana(false)), 'celana pendek': jemur(() => celana(true)), gaun: jemur(gaun), jaket: jemur(jaket), dasi: jemur(dasi),
  'kaos kaki': jemur(kaosKaki), 'sarung tangan': jemur(sarungTangan), syal: jemur(syal),
  topi: meja(topi), 'topi pantai': meja(topiPantai), 'topi tinggi': meja(topiTinggi), mahkota: meja(mahkota),
  sepatu: lantai(() => sepatu('sneaker')), 'sepatu kulit': lantai(() => sepatu('kulit')), sandal: lantai(() => sepatu('sandal')), 'sepatu bot': lantai(() => sepatu('bot')), 'sepatu balet': lantai(() => sepatu('balet')),
  kacamata: meja(() => kacamata(false)), 'kacamata hitam': meja(() => kacamata(true)), 'tas sekolah': lantai(tasSekolah), 'tas tangan': meja(tasTangan), dompet: meja(dompet),
  payung: lantai(payung), cincin: meja(cincin), pita: meja(pita, { kamera: 'samping' }),
  'boneka beruang': lantai(bonekaBeruang), bola: lantai(bolaSepak), 'bola basket': lantai(bolaBasket), yoyo: jemur(yoyo), puzzle: meja(puzzle, { kamera: 'atas' }),
  dadu: meja(dadu), balon: jemur(balon), kado: meja(kado), 'boneka susun': meja(bonekaSusun), 'stik game': meja(stikGame),
  gendang: lantai(gendang), gitar: meja(gitar), terompet: meja(terompet), piano: lantai(piano), buku: meja(buku), pensil: meja(pensil, { kamera: 'atas' }),
  krayon: meja(krayon, { kamera: 'atas' }), kuas: meja(kuas, { kamera: 'atas' }), gunting: meja(gunting, { kamera: 'atas' }), penggaris: meja(penggaris, { kamera: 'atas' }), 'palet cat': meja(paletCat, { kamera: 'atas' }),
  palu: meja(palu), obeng: meja(obeng), 'kunci pas': meja(kunciPas, { kamera: 'atas' }), gergaji: meja(gergaji), 'kotak perkakas': meja(kotakPerkakas), magnet: meja(magnet),
}

export function resep(item) { return RESEP[item.nama] ?? null }
export const GLB = ['furniture-kit/chairDesk', 'furniture-kit/loungeSofa', 'furniture-kit/bedSingle', 'furniture-kit/bathroomMirror', 'furniture-kit/stairs', 'furniture-kit/lampRoundTable', 'furniture-kit/pottedPlant', 'furniture-kit/televisionModern', 'furniture-kit/radio', 'furniture-kit/computerScreen', 'furniture-kit/computerKeyboard', 'furniture-kit/computerMouse', 'furniture-kit/bathtub', 'furniture-kit/shower', 'furniture-kit/toilet', 'furniture-kit/bear', 'food-kit/plate', 'food-kit/egg-cooked', 'food-kit/utensil-fork', 'food-kit/utensil-knife', 'food-kit/rice-ball', 'food-kit/tomato-slice', 'food-kit/broccoli', 'food-kit/bowl', 'food-kit/chopstick', 'food-kit/bowl-soup', 'food-kit/utensil-spoon'].map((p) => `kenney/${p}`)
