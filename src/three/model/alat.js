import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/* Alat kecil untuk membangun model 3D dari kode (benda, kendaraan, dan hewan yang tidak ada di paket model).
   Satuan: kira-kira meter kecil; Model3D menyetel ukuran akhirnya sendiri (muat di lingkaran kartu).
   Bahan memakai MeshStandardMaterial supaya pantulan cahaya ruangan (RoomEnvironment) terlihat nyata. */

export { THREE }
const cache = new Map()
// bahan: warna + kekasaran/logam; disimpan supaya bahan yang sama dipakai ulang
export function bahan(c, o = {}) {
  const key = `${c}|${JSON.stringify(o)}`
  if (!cache.has(key)) {
    const { kasar = 0.55, logam = 0, kaca, sinar, buram, sisi } = o
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: kasar, metalness: logam })
    if (kaca) { m.transparent = true; m.opacity = kaca; m.roughness = 0.08; m.metalness = 0.1; m.depthWrite = false }
    if (sinar) { m.emissive = new THREE.Color(sinar); m.emissiveIntensity = o.kuat ?? 1 }
    if (buram != null) { m.transparent = true; m.opacity = buram }
    if (sisi) m.side = THREE.DoubleSide
    cache.set(key, m)
  }
  return cache.get(key)
}
export const unik = (c, o) => bahan(c, o).clone() // bahan sendiri, untuk yang warnanya/sinarnya dianimasikan

const bayang = (m) => { m.castShadow = true; m.receiveShadow = true; return m }
const taruh = (m, p = [0, 0, 0], r) => { m.position.set(...p); if (r) m.rotation.set(...r); return m }

export const kotak = (w, h, d, c, p, r, rad = 0.04, o) => taruh(bayang(new THREE.Mesh(rad > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(rad, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? bahan(c, o) : c)), p, r)
export const tabung = (rt, rb, h, c, p, r, seg = 28, o) => taruh(bayang(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === 'string' ? bahan(c, o) : c)), p, r)
export const bola = (rad, c, p, s, o) => { const m = taruh(bayang(new THREE.Mesh(new THREE.SphereGeometry(rad, 32, 20), typeof c === 'string' ? bahan(c, o) : c)), p); if (s) m.scale.set(...s); return m }
export const kerucut = (rad, h, c, p, r, seg = 28, o) => taruh(bayang(new THREE.Mesh(new THREE.ConeGeometry(rad, h, seg), typeof c === 'string' ? bahan(c, o) : c)), p, r)
export const donat = (R, r, c, p, rot, arc = Math.PI * 2, o) => taruh(bayang(new THREE.Mesh(new THREE.TorusGeometry(R, r, 14, 40, arc), typeof c === 'string' ? bahan(c, o) : c)), p, rot)
export const kapsul = (rad, len, c, p, r, o) => taruh(bayang(new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 8, 20), typeof c === 'string' ? bahan(c, o) : c)), p, r)
// benda putar (lathe): titik [jari-jari, tinggi]
export const putar = (pts, c, p, seg = 40, o) => taruh(bayang(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), typeof c === 'string' ? bahan(c, { sisi: true, ...o }) : c)), p)
// bentuk datar yang ditebalkan (extrude): titik [x, y]
export function tebal(pts, d, c, p, r, bevel = 0.02, o) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 16 })
  g.translate(0, 0, -d / 2)
  return taruh(bayang(new THREE.Mesh(g, typeof c === 'string' ? bahan(c, o) : c)), p, r)
}
// pipa mengikuti titik-titik (tali, kabel, belalai, ekor)
export function pipa(pts, rad, c, p, o) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)))
  return taruh(bayang(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, rad, 12, false), typeof c === 'string' ? bahan(c, o) : c)), p)
}
export function grup(...anak) { const g = new THREE.Group(); anak.flat().filter(Boolean).forEach((a) => g.add(a)); return g }
export const di = (o, p = [0, 0, 0], r, s) => { taruh(o, p, r); if (s != null) (typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s)); return o }
// poros: grup kosong di titik p supaya anak berputar di sekitar titik itu (engsel pintu, pangkal kaki)
export function poros(p, ...anak) { const g = grup(...anak); g.position.set(...p); return g }

// roda: ban hitam + velg; berputar di sumbu Z lokal (taruh roda dengan sumbu mengarah ke samping kendaraan)
export function roda(r = 0.3, w = 0.18, velg = '#C9CED6') {
  const g = new THREE.Group()
  g.add(tabung(r, r, w, bahan('#22252B', { kasar: 0.85 }), [0, 0, 0], [Math.PI / 2, 0, 0], 32))
  g.add(tabung(r * 0.58, r * 0.58, w + 0.01, bahan(velg, { kasar: 0.3, logam: 0.6 }), [0, 0, 0], [Math.PI / 2, 0, 0], 20))
  for (let k = 0; k < 5; k++) g.add(kotak(r * 0.1, r * 0.95, w * 0.3, bahan(velg, { kasar: 0.3, logam: 0.6 }), [0, 0, w * 0.4], [0, 0, (k / 5) * Math.PI], 0))
  g.userData.roda = r
  return g
}

// angka acak tetap per nama
export function acak(str) {
  let h = 2166136261
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296
}

// tekstur kanvas sederhana (layar, motif, buku)
export function kanvas(w, h, gambar) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  gambar(cv.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}

export const TAU = Math.PI * 2
export const gel = (t, f = 1, a = 1, fase = 0) => Math.sin(t * f * TAU + fase) * a

// model paket yang sudah dimuat: tingginya disetel h (atau sisi terpanjang = h bila panjang=true), alas di y = 0, di tengah
export function pasang(obj, h = 1, panjang = false) {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3())
  obj.scale.multiplyScalar(h / (panjang ? Math.max(size.x, size.y, size.z) : size.y))
  box.setFromObject(obj)
  const c = box.getCenter(new THREE.Vector3())
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= box.min.y
  return grup(obj)
}
// cari bagian bernama di dalam model paket
export const bagian = (obj, nama) => { let f = null; obj.traverse((o) => { if (!f && o.name === nama) f = o }); return f }
