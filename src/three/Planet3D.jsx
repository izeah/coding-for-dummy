import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { pengatur, rasioPiksel } from './hemat.js'

/* Planet, bulan, dan bintang 3D (Three.js) untuk kartu Kenal kata angkasa.
   Permukaannya digambar di kanvas dari spesifikasi bola di src/kata/angkasa.js (warna, pita, kawah, bintik, kutub, benua,
   retak, hati, cincin), lalu dibungkus ke bola yang berputar pada porosnya. Bumi memakai garis benua sungguhan
   (disederhanakan, lintang/bujur) dan lapisan awan yang berputar sedikit lebih cepat. Bintang bersinar dengan cahaya di pinggirnya.
   Bisa diputar dengan jari. Kalau WebGL tidak ada, `fallback` (gambar SVG) yang tampil. */

const TAU = Math.PI * 2
const W = 1024, H = 512

// angka acak yang selalu sama untuk nama yang sama
function seeded(str) {
  let h = 2166136261
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296
}

// derau halus (value noise) untuk tekstur permukaan, awan, dan bentuk bulan yang tidak bulat
function noise2(rnd) {
  const N = 256, p = Array.from({ length: N }, () => rnd())
  const v = (i, j) => p[((i * 73856093) ^ (j * 19349663)) & (N - 1)]
  const s = (t) => t * t * (3 - 2 * t)
  const n = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = s(x - i), fy = s(y - j)
    return v(i, j) * (1 - fx) * (1 - fy) + v(i + 1, j) * fx * (1 - fy) + v(i, j + 1) * (1 - fx) * fy + v(i + 1, j + 1) * fx * fy
  }
  return (x, y, oct = 4) => { let a = 0, amp = 0.5, f = 1; for (let k = 0; k < oct; k++) { a += amp * n(x * f, y * f); amp *= 0.5; f *= 2 } return a }
}

/* garis pantai benua, disederhanakan: [bujur, lintang] */
const BENUA = [
  // Amerika Utara
  [[-168, 66], [-162, 70], [-140, 70], [-125, 71], [-95, 72], [-80, 73], [-62, 66], [-56, 52], [-66, 45], [-71, 41], [-76, 35], [-81, 31], [-80, 25], [-84, 30], [-90, 29], [-97, 26], [-97, 21], [-92, 18], [-87, 21], [-88, 16], [-83, 10], [-79, 8], [-85, 12], [-92, 15], [-105, 20], [-110, 24], [-112, 31], [-117, 33], [-124, 40], [-124, 48], [-131, 55], [-140, 60], [-152, 58], [-165, 60]],
  // Greenland
  [[-73, 78], [-60, 82], [-30, 83], [-20, 78], [-22, 70], [-42, 60], [-52, 64], [-58, 72]],
  // Amerika Selatan
  [[-80, 9], [-72, 12], [-62, 10], [-52, 5], [-44, -2], [-35, -6], [-39, -14], [-41, -22], [-48, -27], [-53, -34], [-58, -38], [-65, -42], [-67, -47], [-69, -52], [-74, -53], [-75, -46], [-73, -38], [-71, -28], [-70, -18], [-76, -14], [-81, -6], [-80, 1]],
  // Eropa + Asia
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [10, 57], [5, 62], [14, 68], [25, 71], [40, 68], [60, 69], [70, 73], [80, 73], [100, 77], [115, 74], [140, 72], [160, 70], [180, 68], [180, 64], [170, 60], [160, 58], [156, 51], [142, 54], [140, 48], [130, 42], [126, 37], [122, 40], [118, 38], [121, 31], [120, 24], [110, 20], [108, 12], [104, 9], [100, 13], [99, 7], [103, 1], [98, 8], [98, 16], [94, 19], [90, 22], [86, 20], [80, 15], [77, 8], [72, 20], [67, 25], [57, 25], [52, 27], [48, 30], [50, 25], [56, 25], [58, 22], [52, 16], [44, 13], [39, 22], [34, 28], [34, 31], [36, 36], [28, 37], [26, 40], [23, 38], [20, 40], [16, 38], [13, 44], [9, 44], [3, 43], [-2, 37]],
  // Afrika
  [[-17, 21], [-13, 28], [-9, 33], [-5, 36], [10, 37], [11, 33], [20, 31], [30, 31], [33, 29], [37, 21], [43, 12], [51, 11], [48, 4], [40, -3], [40, -10], [41, -15], [35, -24], [32, -29], [26, -34], [19, -35], [17, -29], [12, -18], [13, -10], [9, -1], [9, 4], [4, 6], [-4, 5], [-8, 4], [-13, 8], [-17, 14]],
  // Madagaskar
  [[44, -16], [50, -14], [50, -18], [47, -25], [44, -24]],
  // Australia
  [[114, -22], [122, -18], [130, -12], [137, -12], [136, -15], [141, -11], [146, -19], [153, -26], [151, -34], [146, -39], [140, -38], [135, -35], [129, -32], [116, -35], [114, -28]],
  // Indonesia dan sekitarnya
  [[95, 5], [98, 4], [104, -2], [106, -6], [102, -5], [97, 1]], // Sumatra
  [[105, -6], [111, -6], [115, -8], [108, -8]], // Jawa
  [[109, 2], [114, 4], [118, 7], [119, 1], [116, -4], [110, -3]], // Kalimantan
  [[119, 1], [125, 1], [121, -1], [123, -5], [120, -5]], // Sulawesi
  [[131, -1], [141, -2], [150, -6], [147, -10], [141, -9], [135, -4]], // Papua
  [[130, 31], [133, 34], [141, 41], [142, 45], [140, 37], [136, 34]], // Jepang
  [[-6, 50], [2, 51], [0, 54], [-3, 58], [-6, 56]], // Inggris
  [[167, -46], [174, -41], [178, -38], [173, -35], [174, -40], [166, -46]], // Selandia Baru
  // Antartika
  [[-180, -72], [-120, -73], [-60, -66], [-40, -78], [0, -70], [60, -67], [120, -66], [180, -72], [180, -90], [-180, -90]],
]

function lingkar(ctx, x, y, r) { ctx.beginPath(); for (const dx of [-W, 0, W]) { ctx.moveTo(x + dx + r, y); ctx.arc(x + dx, y, r, 0, TAU) } }

/* tekstur permukaan bola (peta lintang-bujur 1024×512) */
function permukaan(nama, b) {
  const rnd = seeded(nama), nz = noise2(rnd)
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const ctx = cv.getContext('2d')
  const [base, dark, light] = b.c
  ctx.fillStyle = base; ctx.fillRect(0, 0, W, H)
  // pita (gas raksasa): garis mendatar yang sedikit bergelombang
  if (b.band) {
    const n = b.band.length * 3
    for (let k = 0; k < n; k++) {
      ctx.fillStyle = b.band[k % b.band.length]
      const y0 = (k / n) * H, h = H / n
      ctx.beginPath(); ctx.moveTo(0, y0)
      for (let x = 0; x <= W; x += 16) ctx.lineTo(x, y0 + (nz(x / 90, k) - 0.5) * h * 0.9)
      for (let x = W; x >= 0; x -= 16) ctx.lineTo(x, y0 + h + (nz(x / 90, k + 1) - 0.5) * h * 0.9)
      ctx.fill()
    }
  }
  // belang halus supaya permukaan tidak rata
  const img = ctx.getImageData(0, 0, W, H), d = img.data
  const tint = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
  const [dr, dg, db] = tint(dark), [lr, lg, lb] = tint(light)
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const t = nz(x / 64, y / 64, 5) - 0.5, i = (y * W + x) * 4, a = Math.abs(t) * (b.band ? 0.35 : 0.6)
    const [r, g, bb] = t < 0 ? [dr, dg, db] : [lr, lg, lb]
    d[i] += (r - d[i]) * a; d[i + 1] += (g - d[i + 1]) * a; d[i + 2] += (bb - d[i + 2]) * a
  }
  ctx.putImageData(img, 0, 0)
  // benua (Bumi)
  if (b.benua) {
    const px = ([lon, lat]) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H]
    for (const poly of BENUA) {
      ctx.beginPath(); poly.forEach((p, i) => { const [x, y] = px(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }); ctx.closePath()
      const isEs = poly[0][1] < -60
      ctx.fillStyle = isEs ? '#F2F6FA' : b.benua; ctx.fill()
      if (!isEs) { ctx.save(); ctx.clip(); for (let k = 0; k < 140; k++) { ctx.fillStyle = k % 3 ? 'rgba(46,130,60,.35)' : 'rgba(196,170,96,.45)'; lingkar(ctx, rnd() * W, rnd() * H, 6 + rnd() * 26); ctx.fill() } ctx.restore() }
    }
    ctx.fillStyle = '#F2F6FA'; ctx.fillRect(0, 0, W, H * 0.045) // es kutub utara
  }
  // kawah
  for (let k = 0; k < (b.kawah || 0) * 6; k++) {
    const x = rnd() * W, y = H * 0.12 + rnd() * H * 0.76, r = 4 + rnd() ** 2 * 34
    ctx.fillStyle = dark; ctx.globalAlpha = 0.45; lingkar(ctx, x, y, r); ctx.fill()
    ctx.fillStyle = light; ctx.globalAlpha = 0.25; lingkar(ctx, x - r * 0.25, y - r * 0.25, r * 0.7); ctx.fill()
    ctx.globalAlpha = 1
  }
  if (b.kawahBesar) { ctx.fillStyle = dark; ctx.globalAlpha = 0.5; lingkar(ctx, W * 0.6, H * 0.45, 70); ctx.fill(); ctx.fillStyle = light; ctx.globalAlpha = 0.6; lingkar(ctx, W * 0.6, H * 0.45, 14); ctx.fill(); ctx.globalAlpha = 1 }
  if (b.bintik) { ctx.fillStyle = b.bintik; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(W * 0.62, H * 0.62, 56, 30, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1 }
  if (b.retak) { ctx.strokeStyle = b.retak; ctx.lineWidth = 3; ctx.globalAlpha = 0.7; for (let k = 0; k < 40; k++) { let x = rnd() * W, y = H * 0.15 + rnd() * H * 0.7; ctx.beginPath(); ctx.moveTo(x, y); for (let s = 0; s < 6; s++) { x += 10 + rnd() * 30; y += (rnd() - 0.5) * 30; ctx.lineTo(x, y) } ctx.stroke() } ctx.globalAlpha = 1 }
  if (b.hati) { ctx.fillStyle = b.hati; ctx.save(); ctx.translate(W * 0.5, H * 0.55); ctx.scale(2.4, 2.4); ctx.beginPath(); ctx.moveTo(0, 28); ctx.bezierCurveTo(-36, 2, -42, -22, -36, -34); ctx.bezierCurveTo(-28, -50, -6, -48, 0, -28); ctx.bezierCurveTo(6, -48, 28, -50, 36, -34); ctx.bezierCurveTo(42, -22, 36, 2, 0, 28); ctx.fill(); ctx.restore() }
  if (b.duaWarna) { ctx.fillStyle = b.duaWarna; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(W * 0.25, H * 0.5, W * 0.22, H * 0.36, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1 }
  if (b.kutub) { const g1 = ctx.createLinearGradient(0, 0, 0, H * 0.14); g1.addColorStop(0, b.kutub); g1.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H * 0.14); const g2 = ctx.createLinearGradient(0, H, 0, H * 0.88); g2.addColorStop(0, b.kutub); g2.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g2; ctx.fillRect(0, H * 0.86, W, H * 0.14) }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4
  return tex
}

function awan(nama) {
  const nz = noise2(seeded(nama + 'awan'))
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256
  const ctx = cv.getContext('2d'), img = ctx.createImageData(512, 256), d = img.data
  for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) {
    const v = nz(x / 40, y / 28, 5), a = Math.max(0, (v - 0.5) * 3.2), i = (y * 512 + x) * 4
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.min(230, a * 255)
  }
  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/* cahaya di pinggir bola (atmosfer Bumi, sinar bintang): bola sedikit lebih besar, sisi belakang, makin terang ke tepi */
function sinar(color, besar, kuat = 1) {
  const m = new THREE.ShaderMaterial({
    uniforms: { warna: { value: new THREE.Color(color) }, kuat: { value: kuat } },
    vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position,1.); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 warna; uniform float kuat; varying vec3 n; varying vec3 v; void main(){ float i = pow(clamp(-dot(n, v) * 1.45, 0., 1.), 3.) * kuat; gl_FragColor = vec4(warna, clamp(i,0.,1.)); }',
    side: THREE.BackSide, transparent: true, depthWrite: false,
  })
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), m); o.scale.setScalar(besar)
  return o
}

function cincinTex(color) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 8
  const ctx = cv.getContext('2d'), rnd = seeded(color)
  for (let x = 0; x < 512; x++) { ctx.fillStyle = color; ctx.globalAlpha = 0.25 + rnd() * 0.6 * Math.sin((x / 512) * Math.PI); ctx.fillRect(x, 0, 1, 8) }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function bangun(item) {
  const b = item.bola, nama = item.nama
  const sistem = new THREE.Group() // dimiringkan (poros), isinya berputar
  const putar = new THREE.Group(); sistem.add(putar)
  const extra = []
  const geo = new THREE.SphereGeometry(1, 96, 64)
  if (b.bentuk === 'kentang') { // bulan kecil yang tidak bulat: geser titik-titik permukaan dengan derau
    const nz = noise2(seeded(nama + 'bentuk')), p = geo.attributes.position, v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.78 + nz(v.x * 1.4 + 3, v.y * 1.4 + v.z * 1.1 + 3, 3) * 0.45; v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z) }
    geo.computeVertexNormals()
  }
  const map = permukaan(nama, b)
  const bintang = !!(b.bintang || b.glow) // Matahari juga bersinar sendiri, tidak diterangi
  const mat = bintang
    ? new THREE.MeshBasicMaterial({ map, color: new THREE.Color(b.c[2]).lerp(new THREE.Color(0xffffff), 0.35) })
    : new THREE.MeshStandardMaterial({ map, roughness: b.band ? 0.85 : 0.95, metalness: 0, bumpMap: b.kawah || b.retak ? map : null, bumpScale: 0.03 })
  const bola = new THREE.Mesh(geo, mat)
  if (b.bentuk === 'lonjong') bola.scale.set(1.35, 0.75, 0.9)
  putar.add(bola)
  if (b.awan || b.benua) {
    const a = new THREE.Mesh(new THREE.SphereGeometry(1.015, 72, 48), new THREE.MeshStandardMaterial({ map: awan(nama), transparent: true, depthWrite: false, roughness: 1 }))
    putar.add(a); extra.push((t) => { a.rotation.y = t * 0.05 })
    // atmosfer tipis kebiruan
    sistem.add(sinar('#7FB8FF', 1.09, 0.9))
  }
  if (b.cincin) {
    const g = new THREE.RingGeometry(1.35, 2.25, 128, 1)
    const uv = g.attributes.uv, pos = g.attributes.position, v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - 1.35) / 0.9, 0.5) }
    const r = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: cincinTex(b.cincin), transparent: true, side: THREE.DoubleSide, depthWrite: false }))
    r.rotation.x = -Math.PI / 2; sistem.add(r)
  }
  if (bintang || b.glow) {
    const h = sinar(b.glow || b.c[0], 1.35, 1.1); sistem.add(h)
    extra.push((t) => { h.material.uniforms.kuat.value = 0.95 + Math.sin(t * 2.2) * 0.2 })
  }
  if (b.kembar) { const k = bola.clone(); k.scale.setScalar(0.6); k.position.set(1.9, 0.4, -0.6); putar.add(k); bola.position.x = -0.6 }
  sistem.rotation.z = b.miring ? 1.7 : nama === 'Bumi' ? 0.41 : b.cincin ? 0.45 : 0.15
  sistem.rotation.x = b.cincin ? 0.35 : 0.1
  const skala = bintang ? (b.kecil ? 0.75 : 0.95) : b.kecil ? 0.85 : b.cincin ? 0.78 : 1
  sistem.scale.setScalar(skala)
  const kecepatan = bintang ? 0.05 : 0.18 + seeded(nama)() * 0.12
  return { sistem, putar, extra, kecepatan }
}

const batas = (v, a, b) => Math.min(b, Math.max(a, v))

// besar: di popup Kenal kata planet juga bisa dimiringkan (geser atas-bawah) dan didekatkan (cubit atau roda mouse)
export default function Planet3D({ item, className = '', fallback = null, besar = false }) {
  const ref = useRef(null)
  const [gagal, setGagal] = useState(false)
  useEffect(() => {
    const el = ref.current
    let renderer
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }) } catch { setGagal(true); return undefined }
    renderer.setPixelRatio(rasioPiksel()) // maks 1,5x: lihat hemat.js
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.className = 'block size-full touch-none'
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const b = item.bola
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50); cam.position.set(0, 0, b.cincin ? 6.1 : b.bintang || b.glow || b.kembar ? 6.2 : 5.0)
    scene.add(new THREE.AmbientLight(0xffffff, 0.35))
    const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.position.set(-4, 2, 4); scene.add(sun)
    const { sistem, putar, extra, kecepatan } = bangun(item)
    scene.add(sistem)
    const diam = matchMedia('(prefers-reduced-motion: reduce)').matches
    // geser dengan jari untuk memutar planet
    let drag = null, ekstra = 0, naik = 0, zoom = 1, cubit = null
    const miring0 = sistem.rotation.x
    const jari = new Map()
    const down = (e) => {
      jari.set(e.pointerId, { x: e.clientX, y: e.clientY })
      renderer.domElement.setPointerCapture(e.pointerId)
      if (!besar) { drag = { x: e.clientX, y: e.clientY, r: ekstra, n: naik }; return }
      e.stopPropagation()
      if (jari.size === 2) { const [a, b] = [...jari.values()]; cubit = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: zoom }; drag = null; return }
      drag = { x: e.clientX, y: e.clientY, r: ekstra, n: naik }
    }
    const move = (e) => {
      if (!jari.has(e.pointerId)) return
      jari.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (besar) e.stopPropagation()
      if (cubit && jari.size >= 2) { const [a, b] = [...jari.values()]; zoom = batas((cubit.z * Math.hypot(a.x - b.x, a.y - b.y)) / cubit.d, 0.8, 2.4); return }
      if (!drag) return
      ekstra = drag.r + (e.clientX - drag.x) * 0.012
      if (besar) naik = batas(drag.n + (e.clientY - drag.y) * 0.008, -0.9, 0.9)
    }
    const up = (e) => { jari.delete(e.pointerId); if (jari.size < 2) cubit = null; if (!jari.size) drag = null }
    const roda = (e) => { e.preventDefault(); zoom = batas(zoom * Math.exp(-e.deltaY * 0.0015), 0.8, 2.4) }
    if (besar) renderer.domElement.addEventListener('wheel', roda, { passive: false })
    renderer.domElement.addEventListener('pointerdown', down)
    renderer.domElement.addEventListener('pointermove', move)
    renderer.domElement.addEventListener('pointerup', up)
    renderer.domElement.addEventListener('pointercancel', up)
    const resize = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = cam.aspect < 1 ? (2 * Math.atan(Math.tan((16 * Math.PI) / 180) / cam.aspect) * 180) / Math.PI : 32; cam.updateProjectionMatrix() }
    const ro = new ResizeObserver(resize); ro.observe(el); resize()
    const t0 = performance.now()
    const hemat = pengatur(el) // 30 fps saat diam, berhenti saat tak terlihat (hemat.js)
    renderer.setAnimationLoop((now) => {
      if (!hemat.boleh(now)) return
      const t = (performance.now() - t0) / 1000
      putar.rotation.y = t * kecepatan * (diam ? 0.3 : 1) + ekstra
      extra.forEach((f) => f(t))
      if (besar) {
        if (!drag) naik *= 0.97
        sistem.rotation.x = miring0 + naik
        if (cam.zoom !== zoom) { cam.zoom = zoom; cam.updateProjectionMatrix() }
      }
      renderer.render(scene, cam)
    })
    return () => {
      renderer.setAnimationLoop(null); ro.disconnect(); hemat.lepas()
      scene.traverse((o) => { o.geometry?.dispose(); const m = o.material; if (m) { m.map?.dispose(); m.dispose() } })
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove() // forceContextLoss: lepaskan konteks WebGL segera
    }
  }, [item, besar])
  if (gagal) return fallback
  return <div ref={ref} className={className} role="img" aria-label={item.nama} />
}
