import * as THREE from 'three'

/* Alat "loft" untuk tubuh hewan yang mulus (dipakai hewanMamalia.js; pekerja lain boleh mengimpor).
   Ide: badan, leher, kepala, kaki dan ekor dibentuk dari deretan penampang elips di sepanjang garis tulang,
   lalu disambung jadi satu permukaan halus (bukan gumpalan bola).

   API:
   - loft(potongan, opsi) -> BufferGeometry
       potongan: [{ p: [x, y, z], w, h, hb?, n? }] berurutan dari pangkal ke ujung.
         w = setengah lebar (ke samping), h = setengah tinggi bagian atas, hb = setengah tinggi bagian bawah (bawaan h),
         n = eksponen superelips (2 = elips, 3-4 = lebih kotak, mis. moncong badak). Ujung pertama dan terakhir ditutup;
         beri w/h kecil di ujung supaya membulat.
       Singkatan: [x, y, w, h, hb, n] (z = 0) juga diterima.
       opsi: { segU = 48 (cincin sepanjang tulang), segV = 24 (titik per cincin), sisi = [0, 0, 1] (arah "samping") }
       UV: u = 0..1 sepanjang tulang (pangkal -> ujung), v = 0 di punggung (atas), 0.5 di perut, 1 kembali ke punggung.
       Di kanvas tekstur: x = u, y = v (baris atas kanvas = punggung). geometry.userData.titik(u, v) -> { p, n } memberi
       titik dan arah normal di permukaan (untuk menaruh duri, bulu jumbai, totol).
   - ruas(panjang, r0, r1, opsi) -> BufferGeometry: ruas tungkai membulat dari y = 0 turun ke y = -panjang
       (r0 di pangkal, r1 di ujung; opsi.depan / opsi.pipih untuk penampang tak bulat).
   - teksturBulu({ dasar, perut, punggung, serat, lukis, ukuran }) -> { map, bump }: tekstur kanvas bulu berserat,
       perut (tengah kanvas) lebih terang, punggung (tepi atas/bawah kanvas) lebih gelap; lukis(ctx, w, h) menambah pola.
   - ik2(a, b, x, y, tekuk) -> [sudutPangkal, sudutSendi]: IK dua ruas di bidang XY. Ruas tegak lurus ke bawah = sudut 0,
       sudut + = ujung ruas maju ke +X. tekuk = +1 sendi menonjol ke depan (lutut belakang), -1 ke belakang (siku depan).
   - rumbai(titikArah, opsi) -> InstancedMesh kerucut kecil (duri, jumbai bulu, rumput) dalam satu panggilan gambar.
       titikArah: [{ p: [x,y,z], d: [dx,dy,dz], s?: skala, c?: warna }] */

const cr = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t)
function interp(arr, u) {
  const n = arr.length
  if (n === 1) return arr[0]
  const f = Math.min(Math.max(u, 0), 1) * (n - 1), i = Math.min(n - 2, Math.floor(f)), t = f - i
  return cr(arr[Math.max(i - 1, 0)], arr[i], arr[i + 1], arr[Math.min(i + 2, n - 1)], t)
}
const normal = (q) => (Array.isArray(q) ? { p: [q[0], q[1], 0], w: q[2], h: q[3], hb: q[4] ?? q[3], n: q[5] ?? 2 } : { hb: q.h, n: 2, ...q })
const spow = (x, e) => Math.sign(x) * Math.abs(x) ** e

// fungsi penampang: posisi pusat, arah, dan ukuran di parameter u
function rangka(potongan, sisi = [0, 0, 1]) {
  const P = potongan.map(normal)
  const col = (f) => P.map(f)
  const X = col((q) => q.p[0]), Y = col((q) => q.p[1]), Z = col((q) => q.p[2] ?? 0)
  const W = col((q) => q.w), H = col((q) => q.h), HB = col((q) => q.hb), N = col((q) => q.n)
  const S = new THREE.Vector3(...sisi)
  const pusat = (u) => new THREE.Vector3(interp(X, u), interp(Y, u), interp(Z, u))
  return (u) => {
    const c = pusat(u)
    const e = 1e-3
    const T = pusat(Math.min(1, u + e)).sub(pusat(Math.max(0, u - e))).normalize()
    const s = S.clone().addScaledVector(T, -S.dot(T)).normalize()
    const up = new THREE.Vector3().crossVectors(s, T).normalize()
    return { c, T, s, up, w: Math.max(1e-4, interp(W, u)), h: Math.max(1e-4, interp(H, u)), hb: Math.max(1e-4, interp(HB, u)), n: interp(N, u) }
  }
}
function titikCincin(f, th) {
  const e = 2 / f.n, ct = Math.cos(th), st = Math.sin(th)
  const vy = spow(ct, e) * (ct > 0 ? f.h : f.hb), vx = spow(st, e) * f.w
  const p = f.c.clone().addScaledVector(f.up, vy).addScaledVector(f.s, vx)
  const n = f.up.clone().multiplyScalar(ct / (ct > 0 ? f.h : f.hb)).addScaledVector(f.s, st / f.w).normalize()
  return { p, n }
}

export function loft(potongan, opsi = {}) {
  const { segU = 48, segV = 24, sisi } = opsi
  const fr = rangka(potongan, sisi)
  const pos = [], uv = [], idx = []
  const cincin = []
  for (let i = 0; i <= segU; i++) {
    const u = i / segU, f = fr(u)
    cincin.push(f)
    for (let j = 0; j <= segV; j++) {
      const v = j / segV
      const { p } = titikCincin(f, v * Math.PI * 2)
      pos.push(p.x, p.y, p.z); uv.push(u, 1 - v)
    }
  }
  const R = segV + 1
  for (let i = 0; i < segU; i++) for (let j = 0; j < segV; j++) {
    const a = i * R + j, b = a + R
    idx.push(a, a + 1, b, b, a + 1, b + 1)
  }
  // tutup kedua ujung: titik pusat cincin pertama/terakhir didorong sedikit keluar supaya membulat
  const tutup = (k, arah) => {
    const f = cincin[k], c = f.c.clone().addScaledVector(f.T, arah * Math.min(f.w, f.h) * 0.35)
    const id = pos.length / 3
    pos.push(c.x, c.y, c.z); uv.push(k ? 1 : 0, 0.5)
    for (let j = 0; j < segV; j++) { const a = k * R + j; if (arah < 0) idx.push(id, a + 1, a); else idx.push(id, a, a + 1) }
  }
  tutup(0, -1); tutup(segU, 1)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  // samakan normal di jahitan (j = 0 dan j = segV) supaya tidak ada garis terang
  const nr = g.attributes.normal
  for (let i = 0; i <= segU; i++) {
    const a = i * R, b = a + segV
    const x = nr.getX(a) + nr.getX(b), y = nr.getY(a) + nr.getY(b), z = nr.getZ(a) + nr.getZ(b), l = Math.hypot(x, y, z) || 1
    nr.setXYZ(a, x / l, y / l, z / l); nr.setXYZ(b, x / l, y / l, z / l)
  }
  g.userData.titik = (u, v) => titikCincin(fr(u), v * Math.PI * 2)
  return g
}

// ruas tungkai: membulat di kedua ujung supaya sambungan sendi tertutup
export function ruas(panjang, r0, r1, opsi = {}) {
  const { depan = 1, pipih = 1, tengah = null, seg = 14 } = opsi
  const rm = tengah ?? (r0 + r1) / 2
  const q = (y, r) => ({ p: [0, y, 0], w: r * pipih, h: r * depan, hb: r })
  return loft([q(r0 * 0.95, r0 * 0.25), q(r0 * 0.6, r0 * 0.8), q(0, r0), q(-panjang * 0.5, rm), q(-panjang, r1), q(-panjang - r1 * 0.6, r1 * 0.8), q(-panjang - r1 * 0.95, r1 * 0.25)], { segU: seg, segV: 14 })
}

// tekstur bulu: serat pendek searah tulang (sumbu x kanvas), pita perut di tengah, punggung lebih gelap
export function teksturBulu(o = {}) {
  const { dasar = '#8A6A4A', perut = null, punggung = null, serat = 0.5, lukis = null, ukuran = [512, 256], lebarPerut = 0.22, garisSerat = 1 } = o
  const [w, h] = ukuran
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const x = cv.getContext('2d')
  const bc = document.createElement('canvas'); bc.width = w; bc.height = h
  const b = bc.getContext('2d')
  x.fillStyle = dasar; x.fillRect(0, 0, w, h)
  if (punggung) {
    for (const [y0, y1] of [[0, 0.3], [1, 0.7]]) {
      const gr = x.createLinearGradient(0, y0 * h, 0, y1 * h)
      gr.addColorStop(0, punggung); gr.addColorStop(1, 'rgba(0,0,0,0)')
      x.fillStyle = gr; x.fillRect(0, Math.min(y0, y1) * h, w, Math.abs(y1 - y0) * h)
    }
  }
  if (perut) {
    const gr = x.createLinearGradient(0, (0.5 - lebarPerut - 0.08) * h, 0, (0.5 + lebarPerut + 0.08) * h)
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.3, perut); gr.addColorStop(0.7, perut); gr.addColorStop(1, 'rgba(0,0,0,0)')
    x.fillStyle = gr; x.fillRect(0, (0.5 - lebarPerut - 0.08) * h, w, (lebarPerut + 0.08) * 2 * h)
  }
  if (lukis) lukis(x, w, h)
  // serat bulu: garis pendek terang/gelap, juga digambar ke peta tonjolan
  b.fillStyle = '#808080'; b.fillRect(0, 0, w, h)
  let s = 12345
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const n = Math.round(w * h * 0.012 * serat)
  for (let i = 0; i < n; i++) {
    const px = r() * w, py = r() * h, len = (4 + r() * 10) * garisSerat, terang = r() > 0.5, sud = (r() - 0.5) * 0.5
    x.strokeStyle = terang ? `rgba(255,255,255,${0.05 + r() * 0.08})` : `rgba(0,0,0,${0.06 + r() * 0.1})`
    b.strokeStyle = terang ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.35)'
    x.lineWidth = b.lineWidth = 1 + r()
    for (const c of [x, b]) { c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(sud) * len, py + Math.sin(sud) * len); c.stroke() }
  }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4
  const bump = new THREE.CanvasTexture(bc)
  map.wrapS = map.wrapT = bump.wrapS = bump.wrapT = THREE.RepeatWrapping
  return { map, bump }
}
// bahan bulu siap pakai
export function bahanBulu(o = {}) {
  const { map, bump } = teksturBulu(o)
  return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: o.tonjol ?? 1.2, roughness: o.kasar ?? 0.92, metalness: 0 })
}

// IK dua ruas (paha + betis) ke titik (x, y) relatif pangkal
export function ik2(a, b, x, y, tekuk = 1) {
  let d = Math.hypot(x, y)
  d = Math.min(Math.max(d, Math.abs(a - b) + 1e-3), a + b - 1e-4)
  const al = Math.atan2(x, -y)
  const be = Math.acos(Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))))
  const ga = Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - d * d) / (2 * a * b))))
  return tekuk > 0 ? [al + be, -(Math.PI - ga)] : [al - be, Math.PI - ga]
}

// banyak kerucut kecil sekaligus (duri landak, jumbai bulu): satu InstancedMesh
const geoKerucut = new Map()
export function rumbai(titikArah, opsi = {}) {
  const { r = 0.02, panjang = 0.15, sisi = 5, warna = '#5A4A3A', kasar = 0.8 } = opsi
  const key = `${sisi}`
  if (!geoKerucut.has(key)) { const g = new THREE.ConeGeometry(1, 1, sisi, 1); g.translate(0, 0.5, 0); geoKerucut.set(key, g) }
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: kasar })
  const im = new THREE.InstancedMesh(geoKerucut.get(key).clone(), m, titikArah.length)
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), mat = new THREE.Matrix4(), c = new THREE.Color()
  titikArah.forEach((t, i) => {
    d.set(...t.d).normalize(); q.setFromUnitVectors(up, d)
    const s = t.s ?? 1
    mat.compose(new THREE.Vector3(...t.p), q, new THREE.Vector3(r * s * (t.lebar ?? 1), panjang * s, r * s * (t.lebar ?? 1)))
    im.setMatrixAt(i, mat)
    im.setColorAt(i, c.set(t.c ?? warna))
  })
  im.castShadow = true; im.receiveShadow = true
  return im
}
