import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { pengatur, rasioPiksel } from './hemat.js'

/* Kue 3D (Three.js) yang baru keluar dari oven: loyang logam berbentuk sesuai resep (bulat, kotak, hati, bintang, bunga),
   bolu dengan kulit atas kecokelatan dan sisi keemasan, uap panas, lalu krim (dengan lelehan di pinggir) dan hiasan 3D
   yang jatuh satu per satu. Kue berputar pelan di atas meja putar dan bisa diputar dengan jari.
   Props: shape, coklat, warna (opsional { kulit, sisi } dari warnaMatang di kueData.js), krim (warna hex atau null), tops (daftar kunci hiasan), panas (tampilkan uap). */

const TAU = Math.PI * 2

// garis luar tiap bentuk (satuan ±1, y ke atas), sama dengan bentuk 2D di Kue.jsx
export function outline(kind, n = 96) {
  const P = (x, y) => new THREE.Vector2(x, y)
  if (kind === 'kotak') {
    const s = new THREE.Shape(), r = 0.32, a = 0.98
    s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a)
    s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a)
    return s.getSpacedPoints(n)
  }
  if (kind === 'hati') {
    // path 2D: M50 92C14 66 8 42 14 30C22 14 44 16 50 36C56 16 78 14 86 30C92 42 86 66 50 92Z (viewBox 100, pusat 50,54)
    const c = (x, y) => [(x - 50) / 40, -(y - 56) / 40]
    const s = new THREE.Shape()
    s.moveTo(...c(50, 92))
    s.bezierCurveTo(...c(14, 66), ...c(8, 42), ...c(14, 30))
    s.bezierCurveTo(...c(22, 14), ...c(44, 16), ...c(50, 36))
    s.bezierCurveTo(...c(56, 16), ...c(78, 14), ...c(86, 30))
    s.bezierCurveTo(...c(92, 42), ...c(86, 66), ...c(50, 92))
    return s.getSpacedPoints(n).reverse()
  }
  if (kind === 'bintang') {
    // bintang 5 sudut dengan ujung sedikit membulat
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * TAU + Math.PI / 2
      const k = Math.cos(5 * (t - Math.PI / 2))
      const r = 0.62 + 0.48 * Math.sign(k) * Math.abs(k) ** 0.6
      return P(r * Math.cos(t), r * Math.sin(t))
    })
  }
  if (kind === 'bunga') {
    // lingkaran tengah + 8 kelopak bulat: jarak terjauh tiap arah dari gabungan lingkaran
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * TAU
      let r = 0.72
      for (let k = 0; k < 8; k++) {
        const d = 0.7, R = 0.37, del = t - (k * Math.PI) / 4
        const h = d * Math.sin(del)
        if (Math.abs(h) <= R) r = Math.max(r, d * Math.cos(del) + Math.sqrt(R * R - h * h))
      }
      return P(r * Math.cos(t), r * Math.sin(t))
    })
  }
  return Array.from({ length: n }, (_, i) => P(Math.cos((i / n) * TAU), Math.sin((i / n) * TAU))) // bulat
}
const scaled = (pts, s) => pts.map((p) => p.clone().multiplyScalar(s))
// ExtrudeGeometry di bidang XY, diputar supaya tebalnya menghadap ke atas (+y)
export function extrude(pts, depth, bevel = 0, hole = null) {
  const sh = new THREE.Shape(pts)
  if (hole) sh.holes.push(new THREE.Path([...hole].reverse()))
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 24, steps: 1 })
  g.rotateX(-Math.PI / 2)
  return g
}

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra })

/* hiasan 3D (ukuran ±0.16), titik dasarnya di y = 0 */
export function hiasan(t) {
  const g = new THREE.Group()
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o }
  if (t === 'stroberi') {
    const pts = Array.from({ length: 12 }, (_, i) => { const a = i / 11; return new THREE.Vector2(Math.sin(Math.PI * a) * 0.14 * (1 - 0.35 * a) + 0.001, a * 0.3) })
    add(new THREE.LatheGeometry(pts, 24), std(0xff3b4e, { roughness: 0.35 }))
    for (let k = 0; k < 5; k++) { const d = add(new THREE.ConeGeometry(0.04, 0.12, 6), std(0x1f9d74), Math.cos((k * TAU) / 5) * 0.06, 0.3, Math.sin((k * TAU) / 5) * 0.06); d.rotation.z = Math.cos((k * TAU) / 5) * 1.2; d.rotation.x = -Math.sin((k * TAU) / 5) * 1.2 }
    for (let k = 0; k < 10; k++) { const a = k * 2.4, y = 0.05 + (k % 5) * 0.045; const r = Math.sin(Math.PI * (y / 0.3)) * 0.14 * (1 - 0.35 * (y / 0.3)); add(new THREE.SphereGeometry(0.012, 6, 4), std(0xffe79a), Math.cos(a) * r, y, Math.sin(a) * r) }
    g.rotation.x = Math.PI // ujung stroberi menghadap atas
    g.position.y = 0.3
    const w = new THREE.Group(); w.add(g); return w
  }
  if (t === 'ceri') {
    add(new THREE.SphereGeometry(0.13, 24, 16), std(0xd6264a, { roughness: 0.25 }), 0, 0.12, 0)
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.24, 0), new THREE.Vector3(0.02, 0.4, 0), new THREE.Vector3(0.1, 0.45, 0))
    add(new THREE.TubeGeometry(curve, 12, 0.012, 6), std(0x1f9d74))
    return g
  }
  if (t === 'bintang') {
    const pts = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.08 : 0.18, a = Math.PI / 2 + (i * Math.PI) / 5; return new THREE.Vector2(r * Math.cos(a), r * Math.sin(a)) })
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 })
    geo.center()
    const o = add(geo, std(0xffd45c, { metalness: 0.3, roughness: 0.3, emissive: 0x6b4a00, emissiveIntensity: 0.3 }), 0, 0.2, 0)
    o.rotation.x = -0.35
    return g
  }
  if (t === 'beri') {
    add(new THREE.SphereGeometry(0.11, 20, 14), std(0x6b4ee6, { roughness: 0.3 }), 0, 0.1, 0)
    add(new THREE.CylinderGeometry(0.035, 0.02, 0.03, 8), std(0x4b36b0), 0, 0.21, 0)
    return g
  }
  if (t === 'kiwi') {
    const o = add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 28), std(0x7bd389), 0, 0.05, 0)
    o.rotation.x = 0.25
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.14, 28), std(0xc8f0a8)); top.rotation.x = -Math.PI / 2; top.position.y = 0.026; o.add(top)
    const mid = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), std(0xffffff)); mid.rotation.x = -Math.PI / 2; mid.position.y = 0.027; o.add(mid)
    for (let k = 0; k < 8; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), std(0x3a3350)); s.position.set(Math.cos((k * TAU) / 8) * 0.07, 0.03, Math.sin((k * TAU) / 8) * 0.07); o.add(s) }
    return g
  }
  // permen
  add(new THREE.SphereGeometry(0.1, 20, 14), std(0xff8c7a, { roughness: 0.25 }), 0, 0.1, 0)
  for (const s of [-1, 1]) { const c = add(new THREE.ConeGeometry(0.07, 0.12, 12), std(0xffd45c), s * 0.15, 0.1, 0); c.rotation.z = (s * Math.PI) / 2 }
  return g
}

// letak hiasan di atas kue (sama dengan SLOT 2D: viewBox 100, pusat 50,54)
const SLOT = [[40, 49], [60, 49], [50, 64], [50, 54], [34, 62], [66, 62], [50, 40]].map(([x, y]) => [(x - 50) / 40, (y - 54) / 40])

export default function Kue3D({ shape = 'bulat', coklat = false, warna = null, krim = null, tops = [], panas = true, className = '', fallback = null }) {
  const box = useRef(null)
  const api = useRef(null)
  const [gagal, setGagal] = useState(false)

  useEffect(() => {
    const el = box.current
    let renderer
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }) } catch { setGagal(true); return undefined }
    renderer.setPixelRatio(rasioPiksel()) // maks 1,5x: lihat hemat.js
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.domElement.className = 'block size-full touch-none'
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
    const target = new THREE.Vector3(0, 0.3, 0)
    scene.add(new THREE.HemisphereLight(0xfff6e6, 0x8a6a4a, 1.3))
    const key = new THREE.DirectionalLight(0xfff0d8, 2.4)
    key.position.set(2.5, 5, 3)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    Object.assign(key.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 1, far: 15 })
    key.shadow.radius = 5
    scene.add(key)
    const fill = new THREE.DirectionalLight(0xbfd8ff, 0.8)
    fill.position.set(-3, 2, -1)
    scene.add(fill)

    // meja putar: piring putih tempat loyang
    const putar = new THREE.Group()
    scene.add(putar)
    const piring = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.6, 0.08, 64), std(0xffffff, { roughness: 0.3 }))
    piring.position.y = -0.04
    piring.receiveShadow = true
    putar.add(piring)

    const kue = new THREE.Group() // naik dari bawah saat muncul
    putar.add(kue)
    const garis = outline(shape)

    // loyang logam: dasar + dinding (cincin dengan lubang)
    // pantulan ruangan hanya untuk loyang, supaya warnanya perak seperti di oven (Panggang3D), bukan abu-abu gelap
    const pmrem = new THREE.PMREMGenerator(renderer)
    const ruang = new RoomEnvironment()
    const pantul = pmrem.fromScene(ruang, 0.04).texture
    ruang.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.() })
    pmrem.dispose()
    const logam = std(0xc9d0e0, { metalness: 0.85, roughness: 0.32, envMap: pantul, envMapIntensity: 0.45 })
    const dasar = new THREE.Mesh(extrude(scaled(garis, 1.12), 0.05), logam)
    dasar.receiveShadow = true; dasar.castShadow = true
    kue.add(dasar)
    const dinding = new THREE.Mesh(extrude(scaled(garis, 1.14), 0.42, 0.02, scaled(garis, 1.04)), logam)
    dinding.castShadow = true; dinding.receiveShadow = true
    kue.add(dinding)

    // bolu: grup material 0 = permukaan atas/bawah (kulit kecokelatan), 1 = sisi (keemasan)
    const kulit = std(warna?.kulit ?? (coklat ? 0x4a2614 : 0xb8742e), { roughness: 0.85 })
    const sisi = std(warna?.sisi ?? (coklat ? 0x6b3e22 : 0xe8b05b), { roughness: 0.9 })
    const bolu = new THREE.Mesh(extrude(scaled(garis, 0.92), 0.5, 0.1), [kulit, sisi])
    bolu.position.y = 0.05
    bolu.castShadow = true; bolu.receiveShadow = true
    kue.add(bolu)
    const atas = 0.05 + 0.5 + 0.1 // tinggi permukaan atas bolu

    // uap panas
    const uap = []
    const uapMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })
    for (let k = 0; k < 10; k++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), uapMat.clone())
      scene.add(m)
      uap.push({ m, t: k / 10, x: (Math.random() - 0.5) * 1.2, z: (Math.random() - 0.5) * 1.2 })
    }

    const lapisan = new THREE.Group() // krim + hiasan, dibangun ulang saat props berubah
    kue.add(lapisan)
    let krimMesh = null
    const jatuh = [] // hiasan yang sedang jatuh { o, t }
    let krimT = 1

    api.current = {
      krim(c) {
        if (krimMesh) { lapisan.remove(krimMesh); krimMesh.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.() }) }
        krimMesh = null
        if (!c) return
        const m = std(c, { roughness: 0.45 })
        krimMesh = new THREE.Group()
        const lap = new THREE.Mesh(extrude(scaled(garis, 0.88), 0.06, 0.07), m)
        lap.position.y = atas - 0.02
        lap.castShadow = true
        krimMesh.add(lap)
        // lelehan krim di pinggir bolu
        for (let k = 0; k < 14; k++) {
          const p = garis[Math.floor((k / 14) * garis.length)]
          const panjang = 0.12 + ((k * 37) % 10) / 40
          const d = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, panjang, 4, 8), m)
          d.position.set(p.x * 0.97, atas - panjang / 2 - 0.02, -p.y * 0.97)
          krimMesh.add(d)
        }
        krimMesh.scale.set(0.3, 1, 0.3)
        krimT = 0
        lapisan.add(krimMesh)
      },
      tops(list) {
        // tambah hiasan baru saja (yang lama tetap di tempatnya)
        const ada = lapisan.children.filter((o) => o.userData.hias).length
        if (list.length < ada) lapisan.children.filter((o) => o.userData.hias).forEach((o) => lapisan.remove(o))
        const mulai = list.length < ada ? 0 : ada
        list.slice(mulai).forEach((t, j) => {
          const i = mulai + j
          const o = hiasan(t)
          o.userData.hias = true
          const [x, z] = SLOT[i % SLOT.length]
          o.position.set(x * 0.9, atas + 0.1, z * 0.9)
          o.rotation.y = i * 1.3
          lapisan.add(o)
          jatuh.push({ o, t: 0, y: atas + (krimMesh ? 0.12 : 0.06) })
        })
      },
    }
    api.current.krim(krim)
    api.current.tops(tops)

    // putar dengan menggeser jari / kursor: ke samping memutar kue, atas-bawah melihat dari atas sampai sedikit dari bawah;
    // dilepas ~2 dtk, sudut pandangnya kembali pelan ke semula
    const EL0 = Math.atan2(3.2, 4.6)
    let drag = null, spin = 0.35, rot = -0.4, naik = 0, lepas = 0, jauh = 1
    const down = (e) => { drag = { x: e.clientX, y: e.clientY, r: rot, n: naik }; renderer.domElement.setPointerCapture(e.pointerId) }
    const move = (e) => {
      if (!drag) return
      rot = drag.r + (e.clientX - drag.x) * 0.012
      naik = Math.min(1.45 - EL0, Math.max(-0.35 - EL0, drag.n + (e.clientY - drag.y) * 0.008))
    }
    const up = () => { drag = null; lepas = performance.now() }
    renderer.domElement.addEventListener('pointerdown', down)
    renderer.domElement.addEventListener('pointermove', move)
    renderer.domElement.addEventListener('pointerup', up)
    renderer.domElement.addEventListener('pointercancel', up)

    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1
      renderer.setSize(w, h, false)
      cam.aspect = w / h
      jauh = Math.max(1, 1.05 / cam.aspect)
      cam.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)

    const t0 = performance.now()
    let raf, last = t0
    const hemat = pengatur(el) // 30 fps saat diam, berhenti saat tak terlihat (hemat.js)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      if (!hemat.boleh(now)) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const age = (now - t0) / 1000
      // muncul: kue naik dari bawah dengan sedikit membal
      const m = Math.min(1, age / 0.9)
      const bal = 1 - Math.cos(m * Math.PI * 2.5) * (1 - m) ** 2
      kue.position.y = -0.6 * (1 - bal)
      kue.scale.setScalar(0.85 + 0.15 * bal)
      if (!drag) rot += spin * dt
      putar.rotation.y = rot
      if (!drag && now - lepas > 2000) naik *= 0.95
      const elv = EL0 + naik, r = Math.hypot(3.2, 4.6) * jauh
      cam.position.set(0, target.y + r * Math.sin(elv) - 0.3, r * Math.cos(elv))
      cam.lookAt(target)
      // uap: naik dan memudar selama 6 detik pertama
      const kuat = panas ? Math.max(0, 1 - age / 6) : 0
      for (const u of uap) {
        u.t = (u.t + dt * 0.45) % 1
        u.m.position.set(u.x + Math.sin(u.t * 6 + u.x * 5) * 0.08, atas + 0.1 + u.t * 1.4, u.z)
        u.m.scale.setScalar(0.6 + u.t * 1.6)
        u.m.material.opacity = 0.45 * kuat * Math.sin(Math.PI * u.t)
      }
      // krim mengembang dari tengah
      if (krimMesh && krimT < 1) { krimT = Math.min(1, krimT + dt * 2.5); const s = 0.3 + 0.7 * (1 - (1 - krimT) ** 3) + Math.sin(krimT * Math.PI) * 0.06; krimMesh.scale.set(s, 1, s) }
      // hiasan jatuh lalu membal
      for (let i = jatuh.length - 1; i >= 0; i--) {
        const j = jatuh[i]
        j.t += dt / 0.55
        const p = Math.min(1, j.t)
        const b = p < 0.7 ? (p / 0.7) ** 2 : 1 - Math.sin(((p - 0.7) / 0.3) * Math.PI) * 0.12
        j.o.position.y = j.y + 1.6 * (1 - b)
        if (p >= 1) { j.o.position.y = j.y; jatuh.splice(i, 1) }
      }
      renderer.render(scene, cam)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf); hemat.lepas()
      ro.disconnect()
      api.current = null
      pantul.dispose()
      scene.traverse((o) => { o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((x) => x?.dispose?.()) })
      renderer.dispose()
      renderer.forceContextLoss() // lepaskan konteks WebGL segera (tiap ronde membuat adegan baru; HP membatasi jumlahnya)
      renderer.domElement.remove()
    }
  }, [shape, coklat, warna?.kulit]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { api.current?.krim(krim) }, [krim])
  useEffect(() => { api.current?.tops(tops) }, [tops])

  if (gagal) return fallback
  return <div ref={box} className={className} />
}
