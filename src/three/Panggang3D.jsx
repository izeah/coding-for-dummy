import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { extrude, outline } from './Kue3D.jsx'
import { pengatur, rasioPiksel } from './hemat.js'

/* Dapur 3D (Three.js) antara mengaduk dan menghias:
   1. tuang     : mangkuk datang, miring, adonan mengalir ke loyang dan menyebar mengikuti bentuk loyang yang dipilih
   2. siap      : kamera mundur memperlihatkan oven, pintu oven terbuka
   3. panggang  : loyang diangkat dan didorong masuk ke rak oven, pintu menutup, elemen pemanas menyala,
                  adonan mengembang dan kulitnya menjadi kecokelatan, uap keluar dari lubang atas
   4. matang    : lampu padam, bintang "ting" muncul di atas oven
   Semua gerak dihitung dari satu garis waktu T (detik). Tiap tahap punya rentang di garis waktu; T berjalan sampai
   ujung tahap yang sedang aktif lalu menunggu, jadi gerakan selalu nyambung walau tahapnya berganti cepat.
   Props: shape, coklat, warna (opsional { mentah, kulit, sisi } dari warnaMatang di kueData.js; menggantikan coklat),
   tahap ('tuang' | 'siap' | 'panggang' | 'matang'),
   waktu (opsional: kunci garis waktu di detik tertentu, untuk pratinjau diam). */

export const WAKTU = { tuang: [0, 3.4], siap: [3.4, 4.8], panggang: [4.8, 9.0], matang: [9.0, 10.2] }

const clamp01 = (x) => Math.min(1, Math.max(0, x))
const seg = (t, a, b) => clamp01((t - a) / (b - a))
const ease = (x) => x * x * (3 - 2 * x)
const easeOut = (x) => 1 - (1 - x) ** 3
const easeBack = (x) => { const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2 }
const mix = (a, b, t) => a + (b - a) * t
const scaled = (pts, s) => pts.map((p) => p.clone().multiplyScalar(s))
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra })

const S = 0.5 // ukuran loyang di dapur (loyang di Kue3D = 1)
const ZF = -0.2 // muka depan oven
const PAN_Z = 1.5 // letak loyang di meja, di depan oven
const RAK = 0.5 // tinggi rak di dalam oven
const LIP = new THREE.Vector3(-0.1, 0.95, PAN_Z) // bibir mangkuk saat menuang (titik putar mangkuk)

// persegi panjang membulat (untuk pintu oven)
function kotakBulat(x0, y0, x1, y1, r, path = new THREE.Shape()) {
  path.moveTo(x0 + r, y0); path.lineTo(x1 - r, y0); path.quadraticCurveTo(x1, y0, x1, y0 + r); path.lineTo(x1, y1 - r); path.quadraticCurveTo(x1, y1, x1 - r, y1)
  path.lineTo(x0 + r, y1); path.quadraticCurveTo(x0, y1, x0, y1 - r); path.lineTo(x0, y0 + r); path.quadraticCurveTo(x0, y0, x0 + r, y0)
  return path
}

export default function Panggang3D({ shape = 'bulat', coklat = false, warna = null, tahap = 'tuang', waktu, className = '', fallback = null }) {
  const box = useRef(null)
  const tahapRef = useRef(tahap)
  tahapRef.current = tahap
  const waktuRef = useRef(waktu)
  waktuRef.current = waktu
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
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60)
    // pantulan ruangan sederhana supaya loyang dan rak terlihat seperti logam mengilap
    const pmrem = new THREE.PMREMGenerator(renderer)
    const ruang = new RoomEnvironment()
    scene.environment = pmrem.fromScene(ruang, 0.04).texture
    scene.environmentIntensity = 0.45
    ruang.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.() })
    pmrem.dispose()
    scene.add(new THREE.HemisphereLight(0xfff6e6, 0x8a6a4a, 1.0))
    const key = new THREE.DirectionalLight(0xfff0d8, 2.3)
    key.position.set(3, 6, 4)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 })
    key.shadow.radius = 4
    scene.add(key)
    const fill = new THREE.DirectionalLight(0xbfd8ff, 0.7)
    fill.position.set(-4, 2.5, 2)
    scene.add(fill)

    const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => {
      const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o
    }
    const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01))

    // meja dapur
    add(rbox(7.5, 0.3, 5, 0.12), std(0xf3d2a2, { roughness: 0.7 }), 0, -0.15, 0.3)

    /* ---------- oven: badan berongga, rak, elemen pemanas, panel kenop, pintu berengsel bawah ---------- */
    const oven = new THREE.Group()
    scene.add(oven)
    const badan = std(0x9aa5d6, { roughness: 0.42, metalness: 0.1 })
    const strip = std(0x7c88c4, { roughness: 0.45 })
    const gelap = std(0x1b2346, { roughness: 0.5 })
    const dalam = std(0x3a4478, { roughness: 0.85 })
    const logam = std(0xc9d0e0, { metalness: 0.85, roughness: 0.32 })
    const krem = std(0xfff3d6, { roughness: 0.4 })
    add(rbox(2.7, 0.22, 1.9), badan, 0, 0.19, -1.15, oven) // alas (y 0.08–0.30)
    add(rbox(2.7, 0.5, 1.9, 0.12), badan, 0, 1.73, -1.15, oven) // atap (y 1.48–1.98)
    add(rbox(0.3, 1.3, 1.9), badan, -1.2, 0.88, -1.15, oven)
    add(rbox(0.3, 1.3, 1.9), badan, 1.2, 0.88, -1.15, oven)
    add(rbox(2.4, 1.3, 0.3), badan, 0, 0.88, -1.95, oven)
    add(rbox(2.74, 0.36, 0.1, 0.04), strip, 0, 1.73, ZF + 0.02, oven) // panel depan
    for (const [x, z] of [[-1.1, -0.4], [1.1, -0.4], [-1.1, -1.9], [1.1, -1.9]]) add(new THREE.CylinderGeometry(0.09, 0.1, 0.08, 16), gelap, x, 0.04, z, oven)
    // lapisan dalam rongga
    add(new THREE.BoxGeometry(2.08, 0.02, 1.58), dalam, 0, 0.31, -1.0, oven)
    add(new THREE.BoxGeometry(2.08, 0.02, 1.58), dalam, 0, 1.465, -1.0, oven)
    add(new THREE.BoxGeometry(2.08, 1.16, 0.02), dalam, 0, 0.88, -1.79, oven)
    add(new THREE.BoxGeometry(0.02, 1.16, 1.58), dalam, -1.04, 0.88, -1.0, oven)
    add(new THREE.BoxGeometry(0.02, 1.16, 1.58), dalam, 1.04, 0.88, -1.0, oven)
    // elemen pemanas berkelok di bawah dan atas
    const panas = std(0x4a2a2a, { emissive: 0xff5a1f, emissiveIntensity: 0, roughness: 0.5 })
    for (const y of [0.37, 1.41]) {
      const pts = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(-0.88 + (i * 1.76) / 7, y, i % 2 ? -1.6 : -0.42))
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05), 80, 0.028, 8), panas, 0, 0, 0, oven)
    }
    // rak kawat
    const rak = std(0xd8dde8, { metalness: 0.8, roughness: 0.3 })
    for (let i = 0; i < 11; i++) { const b = add(new THREE.CylinderGeometry(0.014, 0.014, 1.5, 6), rak, -0.95 + i * 0.19, RAK - 0.015, -1.0, oven); b.rotation.x = Math.PI / 2 }
    for (const z of [-0.3, -1.7]) { const b = add(new THREE.CylinderGeometry(0.018, 0.018, 2.04, 6), rak, 0, RAK - 0.015, z, oven); b.rotation.z = Math.PI / 2 }
    // kenop, lampu, lubang uap
    const kenop = []
    for (const x of [-0.95, -0.55]) {
      const k = new THREE.Group(); k.position.set(x, 1.73, ZF + 0.08); oven.add(k)
      const c = add(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 24), krem, 0, 0, 0, k); c.rotation.x = Math.PI / 2
      add(new THREE.BoxGeometry(0.03, 0.12, 0.03), gelap, 0, 0.04, 0.05, k)
      kenop.push(k)
    }
    const lampu = std(0xffb347, { emissive: 0xff8a1f, emissiveIntensity: 0.25 })
    add(new THREE.SphereGeometry(0.07, 16, 12), lampu, 0.95, 1.73, ZF + 0.08, oven)
    add(rbox(0.5, 0.1, 0.06, 0.03), gelap, 0.35, 1.73, ZF + 0.08, oven) // jendela jam kecil
    for (let i = 0; i < 4; i++) add(rbox(0.5, 0.02, 0.06, 0.01), gelap, 0, 1.985, -1.35 + i * 0.12, oven)
    const cahaya = new THREE.PointLight(0xff8a3d, 0, 3.2, 1.6)
    cahaya.position.set(0, 0.95, -1.0)
    oven.add(cahaya)

    // pintu: engsel di tepi bawah depan, membuka ke depan
    const pintu = new THREE.Group()
    pintu.position.set(0, 0.24, ZF)
    oven.add(pintu)
    const daun = kotakBulat(-1.35, 0, 1.35, 1.3, 0.14)
    daun.holes.push(kotakBulat(-1.05, 0.22, 1.05, 1.06, 0.1, new THREE.Path()))
    add(new THREE.ExtrudeGeometry(daun, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 12 }), gelap, 0, 0, 0, pintu)
    const kaca = new THREE.MeshStandardMaterial({ color: 0x9fb8ff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, emissive: 0xff8a3d, emissiveIntensity: 0, depthWrite: false })
    const kacaM = add(new THREE.PlaneGeometry(2.12, 0.86), kaca, 0, 0.64, 0.045, pintu)
    kacaM.castShadow = false
    const gagang = add(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 16), logam, 0, 1.16, 0.22, pintu)
    gagang.rotation.z = Math.PI / 2
    for (const x of [-0.65, 0.65]) { const t = add(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10), logam, x, 1.16, 0.15, pintu); t.rotation.x = Math.PI / 2 }

    /* ---------- loyang dengan adonan (bentuk sesuai pilihan) ---------- */
    const garis = outline(shape)
    const loyang = new THREE.Group()
    loyang.position.set(0, 0, PAN_Z)
    loyang.scale.setScalar(S)
    scene.add(loyang)
    add(extrude(scaled(garis, 1.12), 0.05), logam, 0, 0, 0, loyang)
    add(extrude(scaled(garis, 1.14), 0.42, 0.02, scaled(garis, 1.04)), logam, 0, 0, 0, loyang)
    // warna adonan resep (pandan hijau, red velvet merah, ...) bila ada; tanpa itu: polos atau coklat
    const mentah = new THREE.Color(warna?.mentah ?? (coklat ? 0x8a5a3c : 0xf0cc6a))
    const kulitC = new THREE.Color(warna?.kulit ?? (coklat ? 0x4a2614 : 0xb8742e))
    const sisiC = new THREE.Color(warna?.sisi ?? (coklat ? 0x6b3e22 : 0xe8b05b))
    const atasM = std(mentah.clone(), { roughness: 0.28 })
    const sisiM = std(mentah.clone(), { roughness: 0.3 })
    const adonanG = new THREE.Group()
    adonanG.position.y = 0.05
    loyang.add(adonanG)
    // tanpa bevel: bevel menambah tebal tetap yang menembus dinding loyang di lekukan sempit (bintang, bunga)
    add(extrude(scaled(garis, 1.0), 0.22), [atasM, sisiM], 0, 0, 0, adonanG)
    adonanG.visible = false
    const atasLokal = (sy) => 0.05 + 0.22 * sy // tinggi permukaan adonan di koordinat loyang

    // riak di tempat adonan jatuh
    const riakMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })
    const riak = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 32), riakMat.clone()); m.rotation.x = -Math.PI / 2; scene.add(m); return m })

    /* ---------- mangkuk: diputar di bibirnya supaya adonan mengalir dari bibir ---------- */
    const mangkukP = new THREE.Group()
    scene.add(mangkukP)
    const mangkuk = new THREE.Group()
    mangkuk.position.set(-0.56 * 0.72, -0.45 * 0.72, 0)
    mangkuk.scale.setScalar(0.72)
    mangkukP.add(mangkuk)
    const prof = [[0, 0], [0.3, 0], [0.45, 0.08], [0.53, 0.25], [0.56, 0.45], [0.52, 0.45], [0.49, 0.27], [0.42, 0.13], [0.28, 0.06], [0, 0.06]].map(([x, y]) => new THREE.Vector2(x, y))
    add(new THREE.LatheGeometry(prof, 48), std(0x8c6bff, { roughness: 0.4, side: THREE.DoubleSide }), 0, 0, 0, mangkuk)
    const bibir = add(new THREE.TorusGeometry(0.54, 0.028, 8, 48), std(0xb9a4ff, { roughness: 0.35 }), 0, 0.45, 0, mangkuk)
    bibir.rotation.x = Math.PI / 2
    const isiMat = std(mentah.clone(), { roughness: 0.28 })
    const isi = add(new THREE.SphereGeometry(0.47, 32, 16), isiMat, 0, 0.3, 0, mangkuk)
    isi.scale.set(1, 0.22, 1)
    // aliran adonan: silinder dari bibir mangkuk ke permukaan adonan di loyang
    const aliran = add(new THREE.CylinderGeometry(1, 1, 1, 14, 1, true), isiMat, 0, 0, 0)
    aliran.castShadow = false
    aliran.visible = false

    // uap dari lubang atas oven
    const uapMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })
    const uap = Array.from({ length: 9 }, (_, k) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), uapMat.clone()); scene.add(m)
      return { m, t: k / 9, x: (Math.random() - 0.5) * 0.6, z: -1.2 + (Math.random() - 0.5) * 0.4 }
    })

    // bintang "ting" di atas oven
    const bintang = new THREE.Group()
    bintang.position.set(0.95, 2.3, ZF + 0.1)
    scene.add(bintang)
    const bpts = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.13 : 0.3, a = Math.PI / 2 + (i * Math.PI) / 5; return new THREE.Vector2(r * Math.cos(a), r * Math.sin(a)) })
    const bgeo = new THREE.ExtrudeGeometry(new THREE.Shape(bpts), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 })
    bgeo.center()
    add(bgeo, std(0xffd45c, { metalness: 0.3, roughness: 0.3, emissive: 0x8a5a00, emissiveIntensity: 0.5 }), 0, 0, 0, bintang)
    bintang.visible = false

    /* ---------- kamera: dekat loyang saat menuang, lalu mundur memperlihatkan oven ---------- */
    const camA = { t: new THREE.Vector3(-0.15, 0.6, PAN_Z), o: new THREE.Vector3(0.3, 2.1, 3.4) }
    const camB = { t: new THREE.Vector3(0.05, 0.85, 0.35), o: new THREE.Vector3(1.4, 2.1, 6.0) }
    const tgt = new THREE.Vector3(), off = new THREE.Vector3()
    // geser jari / kursor: sudut pandang bisa digeser keliling (ke samping) dan naik-turun; dilepas ~2 dtk kembali ke semula
    const bola = new THREE.Spherical()
    let drag = null, gAz = 0, gEl = 0, lepas = 0
    const down = (e) => { drag = { x: e.clientX, y: e.clientY, a: gAz, n: gEl }; renderer.domElement.setPointerCapture(e.pointerId) }
    const move = (e) => {
      if (!drag) return
      gAz = Math.min(1.1, Math.max(-1.1, drag.a - (e.clientX - drag.x) * 0.01))
      gEl = Math.min(0.55, Math.max(-0.3, drag.n + (e.clientY - drag.y) * 0.008))
    }
    const lepasJari = () => { drag = null; lepas = performance.now() }
    renderer.domElement.addEventListener('pointerdown', down)
    renderer.domElement.addEventListener('pointermove', move)
    renderer.domElement.addEventListener('pointerup', lepasJari)
    renderer.domElement.addEventListener('pointercancel', lepasJari)
    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1
      renderer.setSize(w, h, false)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)

    const top = new THREE.Vector3(), bot = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
    let T = 0, raf, last = performance.now()
    const hemat = pengatur(el) // 30 fps saat diam, berhenti saat tak terlihat (hemat.js)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      if (!hemat.boleh(now)) return
      // garis waktu memakai waktu sungguhan (supaya pas dengan suara dan pergantian langkah di Kue.jsx walau layarnya patah-patah)
      const dt = Math.min(1, (now - last) / 1000)
      last = now
      const [mulai, akhir] = WAKTU[tahapRef.current] ?? WAKTU.tuang
      // berjalan sampai ujung tahap ini; bila tahapnya sudah di depan, sisa tahap sebelumnya dipercepat
      T = Math.min(akhir, T + dt * (T < mulai ? 3 : 1))
      if (typeof waktuRef.current === 'number') T = waktuRef.current
      const jam = now / 1000

      // kamera
      const c = ease(seg(T, 3.4, 4.4))
      const jauh = Math.max(1, 1.25 / cam.aspect)
      tgt.lerpVectors(camA.t, camB.t, c)
      off.lerpVectors(camA.o, camB.o, c).multiplyScalar(jauh)
      if (!drag && now - lepas > 2000) { gAz *= 0.95; gEl *= 0.95 }
      if (gAz || gEl) { bola.setFromVector3(off); bola.theta += gAz; bola.phi = Math.min(1.5, Math.max(0.25, bola.phi - gEl)); off.setFromSpherical(bola) }
      cam.position.copy(tgt).add(off)
      cam.lookAt(tgt)

      // mangkuk: datang dari kiri (0–0.6), miring (0.6–1.0), menuang (1.0–2.6), tegak lagi dan pergi (2.6–3.4)
      const datang = easeOut(seg(T, 0, 0.6)), pergi = ease(seg(T, 3.0, 3.4))
      const miring = ease(seg(T, 0.6, 1.05)) - ease(seg(T, 2.6, 3.0))
      mangkukP.position.set(mix(-3.4, LIP.x, datang) - 3.2 * pergi, LIP.y + 0.6 * pergi, LIP.z)
      mangkukP.rotation.z = -1.75 * miring + Math.sin(jam * 7) * 0.02 * miring
      mangkukP.visible = T < 3.4
      const habis = seg(T, 1.0, 2.55)
      isi.scale.set(1 - 0.6 * habis, 0.22 * (1 - 0.85 * habis), 1 - 0.6 * habis)
      isi.visible = habis < 0.99

      // adonan di loyang: menyebar dari tengah sampai memenuhi bentuk loyang, lalu mengembang saat dipanggang
      const f = ease(seg(T, 1.12, 2.55))
      const naik = ease(seg(T, 6.6, 9.0))
      const sx = 0.15 + 0.85 * easeOut(f)
      const sy = (0.1 + 0.9 * f) * (1 + 0.8 * naik)
      adonanG.visible = T > 1.12
      adonanG.scale.set(sx, sy, sx)
      atasM.color.copy(mentah).lerp(kulitC, naik)
      sisiM.color.copy(mentah).lerp(sisiC, naik)
      atasM.roughness = sisiM.roughness = mix(0.28, 0.85, naik)

      // loyang: diangkat, didorong masuk ke rak, lalu turun ke rak
      loyang.position.y = 0.64 * easeOut(seg(T, 4.8, 5.3)) - (0.64 - RAK) * ease(seg(T, 5.85, 6.05))
      loyang.position.z = mix(PAN_Z, -1.0, ease(seg(T, 5.0, 5.9)))

      // aliran adonan dari bibir mangkuk ke permukaan adonan
      const ujungBawah = loyang.position.y + S * atasLokal(sy)
      const tebal = 0.05 * seg(T, 1.0, 1.12) * (1 - seg(T, 2.45, 2.6))
      if (tebal > 0.002) {
        top.set(LIP.x + 0.02, mix(LIP.y - 0.02, ujungBawah, seg(T, 2.45, 2.6)), LIP.z)
        bot.set(LIP.x + 0.02, mix(LIP.y - 0.02, ujungBawah, seg(T, 1.0, 1.12)), LIP.z)
        const len = Math.max(0.001, top.y - bot.y)
        const goyang = 1 + Math.sin(jam * 31) * 0.12
        aliran.visible = true
        aliran.position.set(top.x, (top.y + bot.y) / 2, top.z)
        aliran.scale.set(tebal * goyang, len, tebal * goyang)
        aliran.quaternion.setFromUnitVectors(up, up)
      } else aliran.visible = false
      riak.forEach((m, i) => {
        const p = (jam * 1.4 + i * 0.5) % 1
        const on = seg(T, 1.15, 1.3) * (1 - seg(T, 2.4, 2.6))
        m.position.set(LIP.x + 0.02, ujungBawah + 0.004, LIP.z)
        m.scale.setScalar(0.2 + p * 0.9 * Math.max(0.3, sx))
        m.material.opacity = 0.7 * on * (1 - p)
        m.visible = on > 0
      })

      // pintu oven: terbuka (3.8–4.6), menutup setelah loyang masuk (6.0–6.6)
      const buka = ease(seg(T, 3.8, 4.6)) - ease(seg(T, 6.05, 6.6))
      pintu.rotation.x = 1.35 * buka

      // menyala: elemen pemanas, cahaya dalam, kaca hangat, lampu berkedip
      const nyala = seg(T, 6.4, 6.9) * (1 - seg(T, 9.0, 9.5))
      const denyut = 0.85 + 0.15 * Math.sin(jam * 6)
      panas.emissiveIntensity = 2.4 * nyala * denyut
      cahaya.intensity = 7 * nyala * denyut
      kaca.emissiveIntensity = 0.55 * nyala * denyut
      kaca.opacity = 0.28 + 0.2 * nyala
      lampu.emissiveIntensity = 0.25 + 1.6 * nyala * (0.6 + 0.4 * Math.sin(jam * 9))
      const putar = 2.2 * seg(T, 6.05, 6.5) * (1 - seg(T, 9.0, 9.4))
      kenop[0].rotation.z = -putar
      kenop[1].rotation.z = -putar * 0.7

      // uap keluar saat memanggang, memudar setelah matang
      const kuat = seg(T, 7.0, 7.8) * (1 - seg(T, 9.4, 10.2))
      for (const u of uap) {
        u.t = (u.t + dt * 0.5) % 1
        u.m.position.set(u.x + Math.sin(u.t * 6 + u.x * 5) * 0.1, 2.0 + u.t * 1.2, u.z)
        u.m.scale.setScalar(0.5 + u.t * 1.6)
        u.m.material.opacity = 0.45 * kuat * Math.sin(Math.PI * u.t)
        u.m.visible = kuat > 0
      }

      // ting!
      const b = seg(T, 9.0, 9.4)
      bintang.visible = b > 0
      bintang.scale.setScalar(Math.max(0.001, easeBack(b)))
      bintang.rotation.y = (1 - b) * 3 + Math.sin(jam * 3) * 0.3
      bintang.position.y = 2.3 + Math.sin(jam * 4) * 0.04

      renderer.render(scene, cam)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf); hemat.lepas()
      ro.disconnect()
      scene.environment?.dispose()
      scene.traverse((o) => { o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((x) => x?.dispose?.()) })
      renderer.dispose()
      renderer.forceContextLoss() // lepaskan konteks WebGL segera (tiap ronde membuat adegan baru; HP membatasi jumlahnya)
      renderer.domElement.remove()
    }
  }, [shape, coklat, warna?.mentah]) // eslint-disable-line react-hooks/exhaustive-deps

  if (gagal) return fallback
  return <div ref={box} className={className} />
}
