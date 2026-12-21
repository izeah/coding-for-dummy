import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { THREE, bahan, TAU } from './alat.js'

/* Alat pembentuk hewan yang lebih mirip aslinya (dipakai hewanLain.js):
   - loft: badan, leher, kepala, ekor sebagai satu permukaan mulus yang mengikuti kurva tulang punggung,
     penampangnya berubah sepanjang badan (lebar, tinggi, bentuk agak kotak/bulat). Bisa dibentuk ulang tiap bingkai
     (ular meliuk, ulat merayap, anjing laut menggelombang) dan diberi warna per titik (punggung gelap, perut terang, bintik).
   - tungkai bersendi, mata mengkilap, tekstur kanvas (sisik, bulu rambut, bulu burung), IK dua ruas untuk tangan/kaki. */

const V = (a) => new THREE.Vector3(...a)
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const halus = (x) => { x = klem(x); return x * x * (3 - 2 * x) }
// angka 0..1 bergantung waktu: naik halus dari a ke b, turun dari c ke d
export const jendela = (t, a, b, c, d) => halus((t - a) / (b - a)) * (1 - halus((t - c) / (d - c)))
export const campur = (a, b, k) => a + (b - a) * k

// profil penampang dari titik kunci [u, lebar, tinggi, geserAtas?, eksponen?, bawah?]; diinterpolasi mulus (Catmull-Rom)
export function profil(kunci) {
  const nilai = (u, k, def) => {
    let i = 0
    while (i < kunci.length - 2 && u > kunci[i + 1][0]) i++
    const a = kunci[i], b = kunci[i + 1] ?? a
    const va = a[k] ?? def, vb = b[k] ?? def
    if (b === a) return va
    const s = klem((u - a[0]) / (b[0] - a[0]))
    const p0 = kunci[i - 1] ?? a, p3 = kunci[i + 2] ?? b
    const d = b[0] - a[0]
    const m1 = p0 === a ? vb - va : (((vb - (p0[k] ?? def)) / (b[0] - p0[0])) * d)
    const m2 = p3 === b ? vb - va : ((((p3[k] ?? def) - va) / (p3[0] - a[0])) * d)
    const s2 = s * s, s3 = s2 * s
    return (2 * s3 - 3 * s2 + 1) * va + (s3 - 2 * s2 + s) * m1 + (-2 * s3 + 3 * s2) * vb + (s3 - s2) * m2
  }
  return (u) => [Math.max(0.0005, nilai(u, 1, 0.1)), Math.max(0.0005, nilai(u, 2, 0.1)), nilai(u, 3, 0), nilai(u, 4, 2), nilai(u, 5, 1)]
}

const _t = new THREE.Vector3(), _s = new THREE.Vector3(), _u = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3()
/* loft(tulang, bentuk, bahan, opsi)
   tulang: titik [x,y,z] dari ujung belakang ke ujung depan.
   bentuk: profil(...) atau fungsi u -> [lebar, tinggi, geserAtas, eksponen (2 elips, 3-4 agak kotak), skala bawah].
   opsi: ring (cincin sepanjang badan), seg (titik per cincin), ref (arah "atas" acuan),
         warna(u, arah) -> warna titik (arah = Vector3 dari poros ke permukaan), geser(u, sudut) -> tonjolan (sisik keras, duri),
         ulang [u, v] untuk tekstur. Hasil: mesh; mesh.userData.bentuk(titikBaru) membentuk ulang. */
export function loft(tulang, bentuk, mat, o = {}) {
  const R = o.ring ?? 48, S = o.seg ?? 20
  const ref = V(o.ref ?? [0, 1, 0]), ref2 = V(o.ref2 ?? [1, 0, 0])
  const f = Array.isArray(bentuk) ? profil(bentuk) : bentuk
  const n = R * (S + 1) + 2
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2)
  const sudut = (j) => -Math.PI / 2 + (j / S) * TAU // jahitan di bawah perut, tidak kelihatan
  const prof = Array.from({ length: R }, (_, i) => f(i / (R - 1)))
  for (let i = 0; i < R; i++) for (let j = 0; j <= S; j++) { const k = i * (S + 1) + j; uv[k * 2] = (i / (R - 1)) * (o.ulang?.[0] ?? 1); uv[k * 2 + 1] = (j / S) * (o.ulang?.[1] ?? 1) }
  uv[(n - 2) * 2] = 0; uv[(n - 1) * 2] = o.ulang?.[0] ?? 1
  const idx = []
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < S; j++) {
    const a = i * (S + 1) + j, b = a + S + 1
    idx.push(a, a + 1, b, a + 1, b + 1, b)
  }
  if (o.tutup !== false) for (let j = 0; j < S; j++) { idx.push(n - 2, j + 1, j); const a = (R - 1) * (S + 1) + j; idx.push(n - 1, a, a + 1) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setIndex(idx)
  const arah = new Float32Array(n * 3)
  const geser = o.geser
  const hitung = (titik) => {
    const kurva = new THREE.CatmullRomCurve3(titik.map(V), false, 'centripetal')
    for (let i = 0; i < R; i++) {
      const u = i / (R - 1)
      kurva.getPointAt(u, _p); kurva.getTangentAt(u, _t)
      _s.crossVectors(_t, ref)
      if (_s.lengthSq() < 1e-4) _s.crossVectors(_t, ref2)
      _s.normalize(); _u.crossVectors(_s, _t).normalize()
      const [w, h, dy, ex, bawah] = prof[i]
      for (let j = 0; j <= S; j++) {
        const a = sudut(j), c = Math.cos(a), s = Math.sin(a)
        let x = Math.sign(c) * Math.abs(c) ** (2 / ex) * w, y = Math.sign(s) * Math.abs(s) ** (2 / ex) * h
        if (y < 0) y *= bawah
        if (geser) { const g = 1 + geser(u, a); x *= g; y *= g }
        const k = (i * (S + 1) + j) * 3
        pos[k] = _p.x + _u.x * (y + dy) + _s.x * x
        pos[k + 1] = _p.y + _u.y * (y + dy) + _s.y * x
        pos[k + 2] = _p.z + _u.z * (y + dy) + _s.z * x
        _d.copy(_u).multiplyScalar(s).addScaledVector(_s, c)
        arah[k] = _d.x; arah[k + 1] = _d.y; arah[k + 2] = _d.z
      }
      if (i === 0 || i === R - 1) {
        const k = (i === 0 ? n - 2 : n - 1) * 3
        const m = i === 0 ? -1 : 1
        pos[k] = _p.x + _u.x * dy + _t.x * m * Math.min(w, h) * 0.3
        pos[k + 1] = _p.y + _u.y * dy + _t.y * m * Math.min(w, h) * 0.3
        pos[k + 2] = _p.z + _u.z * dy + _t.z * m * Math.min(w, h) * 0.3
      }
    }
    geo.attributes.position.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
  }
  hitung(tulang)
  if (o.warna) {
    const col = new Float32Array(n * 3), c = new THREE.Color(), d = new THREE.Vector3()
    for (let i = 0; i < R; i++) for (let j = 0; j <= S; j++) {
      const k = i * (S + 1) + j
      d.set(arah[k * 3], arah[k * 3 + 1], arah[k * 3 + 2])
      c.set(o.warna(i / (R - 1), d, (j / S)))
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b
    }
    c.set(o.warna(0, d.set(-1, 0, 0), 0)); col.set([c.r, c.g, c.b], (n - 2) * 3)
    c.set(o.warna(1, d.set(1, 0, 0), 0)); col.set([c.r, c.g, c.b], (n - 1) * 3)
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  }
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = true; m.receiveShadow = true
  m.userData.bentuk = hitung
  return m
}

// warna titik: campuran beberapa warna (hex) dengan bobot
const _c1 = new THREE.Color(), _c2 = new THREE.Color()
export function aduk(a, b, k) { return _c1.set(a).lerp(_c2.set(b), klem(k)).getHex() }

// bahan untuk mesh loft yang berwarna per titik; peta tekstur (abu-abu) memberi detail sisik/bulu
export function bahanTitik(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.kasar ?? 0.8, metalness: o.logam ?? 0 })
  if (o.peta) m.map = o.peta
  if (o.timbul) { m.bumpMap = o.timbul; m.bumpScale = o.kuatTimbul ?? 1.5 }
  if (o.sisi) m.side = THREE.DoubleSide
  return m
}

/* ---------- tekstur kanvas (abu-abu terang, dikalikan warna titik) ---------- */
const cacheTeks = new Map()
function teks(key, w, h, gambar, ulang = [1, 1]) {
  if (!cacheTeks.has(key)) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h
    gambar(cv.getContext('2d'), w, h)
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    cacheTeks.set(key, t)
  }
  const t = cacheTeks.get(key).clone(); t.repeat.set(...ulang); t.needsUpdate = true
  return t
}
function acakTetap(seed) { let h = seed * 9301 + 49297; return () => ((h = (h * 9301 + 49297) % 233280) / 233280) }
// sisik reptil: deretan sisik lonjong berbayang
export const teksSisik = (ulang, besar = 1) => teks(`sisik${besar}`, 256, 256, (x, w, h) => {
  x.fillStyle = '#c9c9c9'; x.fillRect(0, 0, w, h)
  const r = 9 * besar, dy = r * 1.5
  for (let y = -dy; y < h + dy; y += dy) for (let i = -r * 2; i < w + r * 2; i += r * 2) {
    const cx = i + ((y / dy) % 2 ? r : 0)
    const g = x.createRadialGradient(cx - r * 0.3, y - r * 0.3, 1, cx, y, r * 1.1)
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.75, '#e6e6e6'); g.addColorStop(1, '#8c8c8c')
    x.fillStyle = g; x.beginPath(); x.ellipse(cx, y, r * 0.95, r * 0.8, 0, 0, TAU); x.fill()
  }
}, ulang)
// bulu mamalia: helai-helai pendek searah badan
export const teksRambut = (ulang, panjang = 1) => teks(`rambut${panjang}`, 256, 256, (x, w, h) => {
  x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, w, h)
  const rnd = acakTetap(7)
  for (let i = 0; i < 2600; i++) {
    const px = rnd() * w, py = rnd() * h, l = (6 + rnd() * 10) * panjang, v = 150 + rnd() * 105
    x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 0.8 + rnd() * 1.2
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px - l * 0.5, py + (rnd() - 0.5) * 4, px - l, py + (rnd() - 0.5) * 6); x.stroke()
  }
}, ulang)
// bulu burung: sisik bulu bertumpuk dengan tulang bulu
export const teksBulu = (ulang, garis = false) => teks(`bulu${garis}`, 256, 256, (x, w, h) => {
  x.fillStyle = '#bdbdbd'; x.fillRect(0, 0, w, h)
  const r = 16
  for (let y = -r; y < h + r; y += r * 0.9) for (let i = -r; i < w + r; i += r * 1.4) {
    const cx = i + ((Math.round(y / (r * 0.9)) % 2) ? r * 0.7 : 0)
    const g = x.createLinearGradient(cx + r, y, cx - r, y)
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#ececec'); g.addColorStop(1, '#9a9a9a')
    x.fillStyle = g; x.beginPath(); x.ellipse(cx, y, r, r * 0.62, 0, -Math.PI / 2, Math.PI / 2); x.lineTo(cx - r, y + r * 0.62); x.lineTo(cx - r, y - r * 0.62); x.fill()
    x.strokeStyle = 'rgba(120,120,120,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx - r, y); x.lineTo(cx + r * 0.8, y); x.stroke()
    if (garis) { x.fillStyle = 'rgba(70,70,70,.55)'; x.fillRect(cx + r * 0.2, y - r * 0.6, 3, r * 1.2) }
  }
}, ulang)
// bintik halus acak (kulit katak, anjing laut, ikan buntal)
export const teksBintik = (ulang, n = 160, gelap = 0.55) => teks(`bintik${n}${gelap}`, 256, 256, (x, w, h) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h)
  const rnd = acakTetap(n)
  for (let i = 0; i < n; i++) { const v = Math.round(255 * (gelap + rnd() * 0.2)); x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 7, 2 + rnd() * 5, rnd() * 3, 0, TAU); x.fill() }
}, ulang)
// kilap kitin / kulit licin: gradasi halus tanpa pola
export const teksHalus = (ulang) => teks('halus', 64, 64, (x, w, h) => {
  const rnd = acakTetap(3)
  x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, w, h)
  for (let i = 0; i < 400; i++) { const v = 220 + Math.round(rnd() * 35); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(rnd() * w, rnd() * h, 2, 2) }
}, ulang)

/* ---------- bagian tubuh ---------- */
// ruas tungkai berbentuk kapsul meruncing, dari poros (y = 0) ke bawah sepanjang len
export function tungkai(len, r0, r1, mat, seg = 14) {
  const pts = []
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.cos(a) * r1, -len + Math.sin(a) * r1)) }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.cos(a) * r0, Math.sin(a) * r0)) }
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, seg), typeof mat === 'string' ? bahan(mat) : mat)
  m.castShadow = true; m.receiveShadow = true
  return m
}
// rantai ruas bersendi: [{len, r0, r1, mat, rot}] -> { akar, sendi[] }; tiap sendi berputar di pangkal ruasnya
export function rantai(ruas) {
  const sendi = []
  let induk = null, akar = null
  for (const r of ruas) {
    const p = new THREE.Group()
    if (r.rot) p.rotation.set(...r.rot)
    p.add(tungkai(r.len, r.r0, r.r1, r.mat, r.seg))
    if (induk) { p.position.y = -induk.len; sendi[sendi.length - 1].add(p) } else akar = p
    sendi.push(p); induk = r
  }
  return { akar, sendi }
}
// mata mengkilap menghadap +Z lokal: bola mata berwarna (iris), pupil, titik cahaya
export function mataNyata(r, iris = '#6A3A12', o = {}) {
  const g = new THREE.Group()
  const bolaMata = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshPhysicalMaterial({ color: iris, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }))
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * (o.besarPupil ?? 0.55), 18, 12), bahan('#050505', { kasar: 0.1 }))
  pupil.position.z = r * 0.82
  pupil.scale.set(...({ celah: [0.22, 1, 0.35], datar: [1, 0.45, 0.35], bulat: [1, 1, 0.35] }[o.pupil ?? 'bulat']))
  const kilau = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 10, 8), bahan('#FFFFFF', { sinar: '#FFFFFF', kuat: 1 }))
  kilau.position.set(r * 0.32, r * 0.38, r * 0.9)
  g.add(bolaMata, pupil, kilau)
  if (o.kelopak) { const k = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, r * 0.16, 8, 24), typeof o.kelopak === 'string' ? bahan(o.kelopak) : o.kelopak); k.position.z = r * 0.25; g.add(k) }
  return g
}
// sepasang mata di (x, y, ±z), melirik ke depan sebesar `maju` radian
export function pasangMata(r, iris, [x, y, z], maju = 0.3, o) {
  return [1, -1].map((s) => { const m = mataNyata(r, iris, o); m.position.set(x, y, s * z); m.rotation.y = s > 0 ? maju : Math.PI - maju; return m })
}
// gabung banyak mesh kecil berbahan sama jadi satu (hemat untuk HP)
export function gabung(meshes, mat) {
  const geos = meshes.map((m) => { m.updateMatrix(); const g = m.geometry.clone(); g.applyMatrix4(m.matrix); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g })
  const m = new THREE.Mesh(mergeGeometries(geos), mat ?? meshes[0].material)
  m.castShadow = true; m.receiveShadow = true
  return m
}
// kotak tak terlihat yang menetapkan ukuran model (Model3D menyetel skala dari bounding box)
export function pembatas(min, max) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]), new THREE.MeshBasicMaterial())
  b.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2)
  b.visible = false
  return b
}
// IK dua ruas di bidang XY: pangkal S, sasaran T, panjang a dan b; tekuk +1/-1 memilih arah lutut/siku.
// Menghasilkan sudut rotasi Z untuk ruas atas (relatif arah -Y) dan ruas bawah (relatif ruas atas).
export function ik2(S, T, a, b, tekuk = 1) {
  const dx = T[0] - S[0], dy = T[1] - S[1]
  const d = Math.min(Math.hypot(dx, dy), a + b - 1e-4)
  const dasar = Math.atan2(dx, -dy)
  const cosA = klem((a * a + d * d - b * b) / (2 * a * d), -1, 1)
  const t1 = dasar + tekuk * Math.acos(cosA)
  const cosB = klem((a * a + b * b - d * d) / (2 * a * b), -1, 1)
  const t2 = -tekuk * (Math.PI - Math.acos(cosB))
  return [t1, t2]
}
// helai rambut / bulu menggantung: kerucut tipis digabung
export function helai(titik, mat, o = {}) {
  const rnd = acakTetap(o.seed ?? 5)
  const list = titik.map(([x, y, z, rx = 0, rz = 0, l = o.panjang ?? 0.2]) => {
    const p = l * (0.75 + rnd() * 0.5)
    const k = new THREE.Mesh(new THREE.ConeGeometry(o.tebal ?? 0.02, p, 5))
    k.geometry.rotateX(Math.PI); k.geometry.translate(0, -p / 2, 0) // pangkal tebal di titik tempel, ujung runcing menggantung
    k.position.set(x, y, z); k.rotation.set(rx + (rnd() - 0.5) * 0.3, 0, rz + (rnd() - 0.5) * 0.3)
    return k
  })
  return gabung(list, mat)
}
