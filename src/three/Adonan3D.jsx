import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { ADONAN, BAHAN } from '../pages/kueData.js'
import { pengatur, rasioPiksel } from './hemat.js'

/* Mangkuk adonan 3D (Three.js) untuk langkah "masukkan bahan" dan "aduk" di Bikin kue.
   - Tiap ketukan bahan memunculkan bahannya masuk ke mangkuk sesuai `jenis` di kueData.js:
     telur jatuh lalu cangkangnya pecah (putih + kuning telur tinggal di permukaan), bubuk ditabur dari gelas takar
     (butiran jatuh lalu menumpuk), cair dituang (aliran lalu genangan), padat jatuh dan memantul (mentega kotak,
     yang lain gumpalan), butir berupa potongan kecil yang tetap terlihat di adonan sampai matang.
   - Permukaan adonan naik sesuai jumlah takaran. Saat diaduk, bahan-bahan berubah jadi pita warna yang berputar
     (pusaran), lalu pelan-pelan rata menjadi warna adonan akhir (warnaAdonan dari kueData) sesuai kemajuan `prog`.
   - Sendok kayu mengaduk berputar selama `stirring` (ketukan/gesekan anak di dapur, diatur Kue.jsx).
   - Kamera diputar dengan menggeser jari/mouse (tanpa tombol): ke samping = memutar keliling mangkuk, atas-bawah =
     melihat dari atas sampai dari bawah mangkuk. Saat mengaduk, geser yang DIMULAI di dalam mangkuk = mengaduk
     (onAduk), geser yang dimulai di luar mangkuk = memutar kamera; ketukan singkat di luar mangkuk tetap mengaduk.
     Setelah adonan rata (atau sebelum sendok muncul), geser di mana saja = memutar. Tombol panah keyboard juga
     memutar. Bila dilepas sekitar 2 detik, kamera kembali pelan ke sudut semula.
   Props: items (daftar kunci bahan sesuai urutan masuk), total (jumlah takaran), prog (0..1), stirring, spoon
   (tampilkan sendok), onAduk(ms) (dipanggil saat anak mengaduk), warna (warna adonan akhir), className,
   fallback (gambar 2D bila WebGL tidak ada). */

const SC = 1.6 // ukuran mangkuk (mangkuk di Panggang3D bentuknya sama, skala 0.72)
const PROF = [[0, 0], [0.3, 0], [0.45, 0.08], [0.53, 0.25], [0.56, 0.45], [0.52, 0.45], [0.49, 0.27], [0.42, 0.13], [0.28, 0.06], [0, 0.06]]
const DINDING = [[0.06, 0.28], [0.13, 0.42], [0.27, 0.49], [0.45, 0.52]] // dinding dalam: [tinggi, jari-jari]
const jari = (y) => { // jari-jari dalam mangkuk di ketinggian y
  const u = y / SC
  for (let i = 1; i < DINDING.length; i++) {
    const [y0, r0] = DINDING[i - 1], [y1, r1] = DINDING[i]
    if (u <= y1) return SC * (r0 + (r1 - r0) * Math.max(0, (u - y0) / (y1 - y0)))
  }
  return SC * 0.52
}
const LV = [0.1 * SC, 0.33 * SC] // tinggi permukaan adonan: kosong → penuh
const HOME = { az: 0.35, el: 0.7 } // sudut kamera semula
const EL = [-1.3, 1.45] // batas naik-turun kamera (sampai ke bawah mangkuk dan hampir tegak dari atas)
const JAUH = 3.3 // jarak kamera (tetap, tidak bisa di-zoom)
const RING = 14, SEG = 48 // kisi permukaan adonan
const D = 1.3 // lama bahan masuk (detik)

const clamp01 = (x) => Math.min(1, Math.max(0, x))
const seg = (t, a, b) => clamp01((t - a) / (b - a))
const ease = (x) => x * x * (3 - 2 * x)
const easeIn = (x) => x * x
const smooth = (a, b, x) => ease(clamp01((x - a) / (b - a)))

export default function Adonan3D({ items = [], total = 1, prog = 0, stirring = false, spoon = false, onAduk = null, warna = ADONAN, className = '', fallback = null }) {
  const box = useRef(null)
  const props = useRef(null)
  props.current = { items, total, prog, stirring, spoon, warna, onAduk }
  const ctl = useRef({ pegang: false, kick: [0, 0], last: 0 })
  const [gagal, setGagal] = useState(false)
  const [diputar, setDiputar] = useState(false) // petunjuk "geser untuk memutar" hilang setelah pertama kali diputar

  useEffect(() => {
    const el = box.current
    let renderer
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }) } catch { setGagal(true); return undefined }
    renderer.setPixelRatio(rasioPiksel()) // maks 1,5x: lihat hemat.js
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.domElement.className = 'block size-full'
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 40)
    const pmrem = new THREE.PMREMGenerator(renderer)
    const ruang = new RoomEnvironment()
    scene.environment = pmrem.fromScene(ruang, 0.04).texture
    scene.environmentIntensity = 0.4
    ruang.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.() })
    pmrem.dispose()
    scene.add(new THREE.HemisphereLight(0xfff6e6, 0x8a6a4a, 1.0))
    const key = new THREE.DirectionalLight(0xfff0d8, 2.2)
    key.position.set(3, 6, 4)
    key.castShadow = true
    key.shadow.mapSize.set(512, 512)
    Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 16 })
    key.shadow.radius = 4
    scene.add(key)
    const fill = new THREE.DirectionalLight(0xbfd8ff, 0.7)
    fill.position.set(-4, 2.5, 2)
    scene.add(fill)
    const bawah = new THREE.DirectionalLight(0xfff0e0, 0.9) // menerangi dasar mangkuk saat dilihat dari bawah
    bawah.position.set(1, -5, 2)
    scene.add(bawah)

    // bahan (material) dipakai ulang per warna
    const mats = new Map()
    const mat = (c, o = {}) => {
      const k = c + JSON.stringify(o)
      if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o }))
      return mats.get(k)
    }
    const add = (geo, m, parent = scene, x = 0, y = 0, z = 0) => {
      const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o
    }

    // geometri dipakai ulang
    const G = {
      telur: new THREE.SphereGeometry(0.1, 20, 14),
      cangkang: new THREE.SphereGeometry(0.102, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      bola: new THREE.SphereGeometry(1, 20, 12),
      kubah: new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      tabung: new THREE.CylinderGeometry(1, 1, 1, 24),
      aliran: new THREE.CylinderGeometry(1, 1, 1, 10, 1, true),
      kotak: new RoundedBoxGeometry(1, 1, 1, 3, 0.2),
      butiran: new THREE.SphereGeometry(1, 6, 4),
      serut: new THREE.BoxGeometry(1, 0.28, 0.28),
      kerucut: new THREE.ConeGeometry(1, 1.5, 10),
      gelas: new THREE.CylinderGeometry(0.085, 0.07, 0.17, 20, 1, true),
    }
    // gumpalan tidak rata (pisang lumat, labu, ubi, keju krim…): bola yang dipenyokkan
    G.gumpal = new THREE.SphereGeometry(1, 16, 10)
    {
      const p = G.gumpal.attributes.position, v = new THREE.Vector3()
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i)
        v.multiplyScalar(1 + 0.14 * Math.sin(v.x * 7 + v.y * 5) * Math.cos(v.z * 6))
        p.setXYZ(i, v.x, v.y * 0.75, v.z)
      }
      G.gumpal.computeVertexNormals()
    }

    /* ---------- meja dan mangkuk ---------- */
    const meja = add(new THREE.CylinderGeometry(1.75, 1.8, 0.08, 56), mat('#F3D2A2', { roughness: 0.75 }), scene, 0, -0.04, 0)
    meja.receiveShadow = true
    const mangkuk = add(new THREE.LatheGeometry(PROF.map(([x, y]) => new THREE.Vector2(x * SC, y * SC)), 64), mat('#8C6BFF', { roughness: 0.4, side: THREE.DoubleSide }))
    mangkuk.castShadow = true
    mangkuk.receiveShadow = true
    const bibir = add(new THREE.TorusGeometry(0.54 * SC, 0.028 * SC, 10, 64), mat('#B9A4FF', { roughness: 0.35 }), scene, 0, 0.45 * SC, 0)
    bibir.rotation.x = Math.PI / 2
    const kaki = add(new THREE.TorusGeometry(0.3 * SC, 0.02 * SC, 8, 40), mat('#7556E0', { roughness: 0.45 }), scene, 0, 0.012, 0)
    kaki.rotation.x = Math.PI / 2

    /* ---------- permukaan adonan: kisi melingkar dengan warna per titik (untuk pita pusaran) ---------- */
    const nV = 1 + RING * SEG
    const posA = new Float32Array(nV * 3), colA = new Float32Array(nV * 3), polar = new Float32Array(nV * 2)
    for (let j = 1, v = 1; j <= RING; j++) {
      for (let s = 0; s < SEG; s++, v++) { polar[v * 2] = j / RING; polar[v * 2 + 1] = (s / SEG) * Math.PI * 2 }
    }
    const idx = []
    const vi = (j, s) => (j === 0 ? 0 : 1 + (j - 1) * SEG + (s % SEG))
    for (let s = 0; s < SEG; s++) idx.push(0, vi(1, s + 1), vi(1, s))
    for (let j = 1; j < RING; j++) {
      for (let s = 0; s < SEG; s++) { const a = vi(j, s), b = vi(j, s + 1), c = vi(j + 1, s), d = vi(j + 1, s + 1); idx.push(a, b, c, b, d, c) }
    }
    const gPerm = new THREE.BufferGeometry()
    gPerm.setAttribute('position', new THREE.BufferAttribute(posA, 3))
    gPerm.setAttribute('color', new THREE.BufferAttribute(colA, 3))
    gPerm.setIndex(idx)
    const permukaan = add(gPerm, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32 }))
    permukaan.receiveShadow = true
    permukaan.visible = false

    // jejak bahan di atas permukaan; `putar` ikut berputar saat diaduk
    const atas = new THREE.Group()
    scene.add(atas)
    const putar = new THREE.Group()
    atas.add(putar)

    /* ---------- sendok kayu ---------- */
    const sendok = new THREE.Group()
    scene.add(sendok)
    const lengan = new THREE.Group()
    sendok.add(lengan)
    const sp = new THREE.Group()
    lengan.add(sp)
    const gagang = add(new THREE.CylinderGeometry(0.024, 0.032, 1.05, 12), mat('#D9A066', { roughness: 0.7 }), sp, 0, 0.5, 0)
    gagang.castShadow = true
    const kepala = add(G.bola, mat('#C98A4B', { roughness: 0.6 }), sp)
    kepala.scale.set(0.09, 0.028, 0.13)
    sp.rotation.z = -0.5
    sendok.visible = false

    /* ---------- warna ---------- */
    const cBase = new THREE.Color(ADONAN), cTuju = new THREE.Color(ADONAN), cAkhir = new THREE.Color(ADONAN)
    const cNow = new THREE.Color(), cPita = new THREE.Color(), cB = new THREE.Color()
    let pita = [new THREE.Color(ADONAN)]

    /* ---------- bahan masuk ---------- */
    const anim = [] // bahan yang sedang masuk
    const jejak = [] // jejak di permukaan
    let n = 0
    const gelas = (isi) => { // gelas takar kecil yang dimiringkan di atas mangkuk
      const g = new THREE.Group()
      add(G.gelas, mat('#EAF6FF', { roughness: 0.25, side: THREE.DoubleSide }), g)
      const dasar = add(G.tabung, mat('#EAF6FF', { roughness: 0.25 }), g, 0, -0.085, 0); dasar.scale.set(0.07, 0.01, 0.07)
      const cair = add(G.tabung, mat(isi, { roughness: 0.3 }), g, 0, -0.02, 0); cair.scale.set(0.078, 0.11, 0.078)
      const tepi = add(new THREE.TorusGeometry(0.085, 0.008, 6, 24), mat('#6EC6FF', { roughness: 0.35 }), g, 0, 0.085, 0); tepi.rotation.x = Math.PI / 2
      return g
    }
    const hapus = (o) => { o.parent?.remove(o); o.traverse((x) => { if (x.geometry && !Object.values(G).includes(x.geometry)) x.geometry.dispose() }) }

    const masuk = (k, i, now) => {
      const b = BAHAN[k] ?? { jenis: 'bubuk', warna: '#FFFFFF' }
      const tr = new THREE.Group()
      // s = ukuran jejak (bahan dibuat sedikit lebih besar dari aslinya supaya jelas terlihat di HP)
      tr.userData = { a: i * 2.39996 + 0.6, f: 0.14 + 0.36 * ((i * 0.618 + 0.3) % 1), f2: 0.15 + 0.5 * Math.random(), tetap: b.jenis === 'butir', s: 1.6 }
      tr.scale.setScalar(1.6)
      putar.add(tr)
      jejak.push(tr)
      const a = { t0: now, tr, buang: [] }
      const X = 0.11 // titik jatuh bahan tuang/tabur (sedikit ke samping dari gelas takar)
      if (b.jenis === 'telur') {
        const utuh = add(G.telur, mat('#FBEAB8', { roughness: 0.55 }), tr); utuh.scale.set(1, 1.3, 1)
        const c1 = add(G.cangkang, mat('#FBEAB8', { roughness: 0.55, side: THREE.DoubleSide }), tr)
        const c2 = add(G.cangkang, mat('#FBEAB8', { roughness: 0.55, side: THREE.DoubleSide }), tr)
        const putih = add(G.bola, mat('#FFFDF4', { roughness: 0.2 }), tr)
        const kuning = add(G.bola, mat('#FFC83A', { roughness: 0.2 }), tr)
        a.buang.push(utuh, c1, c2)
        a.step = (t) => {
          const jatuh = easeIn(seg(t, 0, 0.42)), pecah = seg(t, 0.42, 0.95)
          utuh.visible = t < 0.42
          utuh.position.y = 0.95 - 0.7 * jatuh
          utuh.rotation.z = jatuh * 1.2
          for (const [c, s] of [[c1, -1], [c2, 1]]) {
            c.visible = t >= 0.42 && t < 0.95
            c.position.set(s * 0.18 * pecah, 0.25 + 0.15 * Math.sin(pecah * Math.PI) - 0.1 * pecah, 0)
            c.rotation.z = s * (Math.PI / 2 + 1.2 * pecah) // dua belahan membuka ke kiri dan kanan
            c.scale.setScalar(1 - ease(seg(t, 0.75, 0.95)))
          }
          const turun = easeIn(seg(t, 0.42, 0.62)), lebar = ease(seg(t, 0.55, 0.85))
          putih.visible = kuning.visible = t >= 0.42
          putih.position.y = 0.25 * (1 - turun) + 0.004
          putih.scale.set(0.05 + 0.08 * lebar, 0.03 - 0.016 * lebar, 0.05 + 0.065 * lebar)
          kuning.position.y = 0.25 * (1 - turun) + 0.016
          kuning.scale.set(0.045, 0.032 - 0.008 * lebar, 0.045)
        }
      } else if (b.jenis === 'bubuk' || b.jenis === 'cair') {
        const g = gelas(b.warna)
        g.position.set(X + 0.13, 0.62, 0)
        tr.add(g)
        a.buang.push(g)
        if (b.jenis === 'bubuk') {
          const gunung = add(G.kubah, mat(b.warna, { roughness: 0.95 }), tr, X, 0, 0)
          const tabur = Array.from({ length: 22 }, (_, j) => {
            const o = add(G.butiran, mat(b.warna, { roughness: 0.95 }), tr)
            o.scale.setScalar(0.012 + 0.008 * Math.random())
            o.userData = { d: 0.22 + j * 0.026, dx: (Math.random() - 0.5) * 0.12, dz: (Math.random() - 0.5) * 0.12 }
            a.buang.push(o)
            return o
          })
          a.step = (t) => {
            const miring = ease(seg(t, 0, 0.22)) - ease(seg(t, 0.85, 1))
            g.rotation.z = 1.9 * miring
            g.position.y = 0.62 + 0.4 * ease(seg(t, 0.85, 1))
            for (const o of tabur) {
              const u = seg(t, o.userData.d, o.userData.d + 0.28)
              o.visible = u > 0 && u < 1
              o.position.set(X + o.userData.dx * u, 0.58 * (1 - easeIn(u)), o.userData.dz * u)
            }
            const s = ease(seg(t, 0.3, 1))
            gunung.scale.set(0.11 * s + 0.001, 0.055 * s + 0.001, 0.11 * s + 0.001)
          }
        } else {
          const aliran = add(G.aliran, mat(b.warna, { roughness: 0.15 }), tr, X, 0.29, 0)
          aliran.scale.set(0.016, 0.58, 0.016)
          const genang = add(G.tabung, mat(b.warna, { roughness: 0.15 }), tr, X, 0.004, 0)
          a.buang.push(aliran)
          a.step = (t) => {
            const miring = ease(seg(t, 0, 0.22)) - ease(seg(t, 0.85, 1))
            g.rotation.z = 1.9 * miring
            g.position.y = 0.62 + 0.4 * ease(seg(t, 0.85, 1))
            const mulai = seg(t, 0.2, 0.32), habis = seg(t, 0.72, 0.88)
            aliran.visible = mulai > 0 && habis < 1
            // aliran memanjang dari bibir gelas ke permukaan, lalu ekornya ikut jatuh
            const atasY = 0.58 - 0.58 * habis, bawahY = 0.58 * (1 - mulai)
            aliran.position.y = (atasY + bawahY) / 2
            aliran.scale.y = Math.max(0.001, atasY - bawahY)
            const s = ease(seg(t, 0.3, 1))
            genang.scale.set(0.15 * s + 0.001, 0.008, 0.13 * s + 0.001)
          }
        }
      } else if (b.jenis === 'padat') {
        const kotak = k === 'mentega' || k === 'krimkeju'
        const o = add(kotak ? G.kotak : G.gumpal, mat(b.warna, { roughness: kotak ? 0.45 : 0.6 }), tr)
        const sk = kotak ? [0.16, 0.085, 0.12] : [0.095, 0.08, 0.095]
        o.castShadow = true
        a.step = (t) => {
          const jatuh = easeIn(seg(t, 0, 0.45)), pantul = seg(t, 0.45, 0.8)
          o.position.y = 1.0 * (1 - jatuh) + 0.05 * Math.sin(pantul * Math.PI) * (1 - pantul) + sk[1] * 0.25
          const pipih = t > 0.45 ? 0.3 * Math.sin(pantul * Math.PI * 2) * (1 - pantul) : 0
          o.scale.set(sk[0] * (1 + pipih), sk[1] * (1 - pipih), sk[2] * (1 + pipih))
          o.rotation.y = 0.5 + jatuh * 0.6
        }
      } else { // butir: potongan kecil yang tetap terlihat
        const [bentuk, warna, uk] = b.butir ?? ['bola', b.warna, 1]
        const geo = { serut: G.serut, kotak: G.kotak, bola: G.bola, kerucut: G.kerucut, lonjong: G.bola }[bentuk] ?? G.bola
        const m = mat(warna, { roughness: bentuk === 'bola' ? 0.35 : 0.6 })
        const jumlah = bentuk === 'serut' ? 9 : 6
        const keping = Array.from({ length: jumlah }, (_, j) => {
          const o = add(geo, m, tr)
          const s = 0.024 * uk
          o.scale.set(bentuk === 'serut' ? s * 2.4 : bentuk === 'lonjong' ? s * 1.5 : s, s, s)
          const r = 0.03 + 0.1 * Math.random(), q = Math.random() * Math.PI * 2
          o.userData = { x: Math.cos(q) * r, z: Math.sin(q) * r, d: j * 0.05, rx: Math.random() * 6, ry: Math.random() * 6 }
          o.castShadow = true
          return o
        })
        a.step = (t) => {
          for (const o of keping) {
            const u = easeIn(seg(t, o.userData.d, o.userData.d + 0.45))
            o.position.set(o.userData.x, 0.9 * (1 - u) + 0.008, o.userData.z)
            o.rotation.set(o.userData.rx + u * 4, o.userData.ry + u * 3, 0)
          }
        }
      }
      a.step(0)
      anim.push(a)
    }

    /* ---------- kamera ---------- */
    let az = HOME.az, elv = HOME.el, tAz = az, tEl = elv
    let perlu = true, prLalu = -1, warnaLalu = null // perlu = adegan harus digambar ulang
    const tgt = new THREE.Vector3(0, 0.32, 0)
    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1
      renderer.setSize(w, h, false)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      perlu = true
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    // tombol panah keyboard (laptop) juga memutar kamera
    const onKey = (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
      if (!d || e.target?.closest?.('input,textarea,select')) return
      e.preventDefault()
      ctl.current.kick = [d[0] * 0.45, d[1] * 0.35]
    }
    window.addEventListener('keydown', onKey)

    /* ---------- geser: di dalam mangkuk = mengaduk, di luar = memutar kamera ---------- */
    // selubung tak terlihat seukuran mangkuk (bibir sedikit dilebihkan), untuk menguji apakah jari mulai di dalam mangkuk
    const selubung = new THREE.Mesh(new THREE.CylinderGeometry(SC * 0.58, SC * 0.34, SC * 0.47, 20), new THREE.MeshBasicMaterial())
    selubung.position.y = SC * 0.235
    selubung.updateMatrixWorld()
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
    const diMangkuk = (e) => {
      const b = el.getBoundingClientRect()
      ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1)
      ray.setFromCamera(ndc, cam)
      return ray.intersectObject(selubung).length > 0
    }
    const bisaAduk = () => { const P = props.current; return P.spoon && P.prog < 1 && !!P.onAduk }
    let geser = null, putarPertama = false
    // semua gerakan di adegan ditangani di sini (tidak diteruskan ke dapur di belakangnya)
    const down = (e) => {
      e.stopPropagation()
      if (geser) return // jari kedua diabaikan
      el.setPointerCapture?.(e.pointerId)
      const aduk = bisaAduk() && diMangkuk(e)
      geser = { id: e.pointerId, x: e.clientX, y: e.clientY, aduk, jarak: 0 }
      if (aduk) props.current.onAduk(300)
    }
    const move = (e) => {
      e.stopPropagation()
      if (!geser || e.pointerId !== geser.id) return
      const dx = e.clientX - geser.x, dy = e.clientY - geser.y
      geser.x = e.clientX; geser.y = e.clientY; geser.jarak += Math.abs(dx) + Math.abs(dy)
      if (geser.aduk) { if (bisaAduk()) props.current.onAduk(300); return }
      if (geser.jarak < 6) return // getaran kecil saat mengetuk bukan memutar
      tAz -= dx * 0.011; tEl += dy * 0.009 // geser ke bawah = melihat dari atas
      ctl.current.pegang = true; ctl.current.last = performance.now()
      if (!putarPertama) { putarPertama = true; setDiputar(true) }
    }
    const up = (e) => {
      e.stopPropagation()
      if (!geser || e.pointerId !== geser.id) return
      // ketukan singkat di luar mangkuk saat mengaduk tetap dihitung mengaduk (balita sering mengetuk di mana saja)
      if (!geser.aduk && geser.jarak < 8 && bisaAduk()) props.current.onAduk(500)
      geser = null
      ctl.current.pegang = false; ctl.current.last = performance.now()
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)

    let raf, last = performance.now(), spd = 0, ang = 0, pusar = 0, yNow = LV[0], drop = 1, mulaiSendok = false
    const hemat = pengatur(el) // 30 fps saat diam, berhenti saat tak terlihat (hemat.js)
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      if (!hemat.boleh(now)) return
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const P = props.current

      // bahan baru masuk; daftar kosong lagi = ronde baru
      if (P.items.length < n) { jejak.splice(0).forEach(hapus); anim.splice(0).forEach((a) => a.buang.forEach(hapus)); n = 0 }
      while (n < P.items.length) {
        masuk(P.items[n], n, now)
        n++
        const kunci = P.items.slice(0, n)
        cTuju.setRGB(0, 0, 0)
        for (const k of kunci) { cB.set(BAHAN[k]?.warna ?? '#FFFFFF'); cTuju.r += cB.r / n; cTuju.g += cB.g / n; cTuju.b += cB.b / n }
        cTuju.lerp(cAkhir.set(ADONAN), 0.25) // bahan yang baru masuk belum tercampur: warnanya pucat ke arah adonan
        if (n === 1) cBase.copy(cTuju)
        pita = [...new Set(kunci)].map((k) => new THREE.Color(BAHAN[k]?.warna ?? '#FFFFFF'))
        if (pita.length < 2) pita.push(new THREE.Color(ADONAN))
      }
      for (let i = anim.length - 1; i >= 0; i--) {
        const a = anim[i], t = (now - a.t0) / 1000 / D
        a.step(clamp01(t))
        if (t >= 1) { a.buang.forEach(hapus); anim.splice(i, 1) }
      }
      cBase.lerp(cTuju, Math.min(1, dt * 2.5))
      cAkhir.set(P.warna || ADONAN)

      // tinggi dan lebar permukaan adonan
      const yT = LV[0] + (LV[1] - LV[0]) * Math.min(1, n / Math.max(1, P.total))
      yNow += (yT - yNow) * Math.min(1, dt * 3)
      const R = jari(yNow) * 0.985
      permukaan.visible = n > 0
      atas.position.y = yNow

      // mengaduk: kecepatan naik-turun halus, pusaran memutar jejak bahan
      spd += ((P.stirring ? 1 : 0) - spd) * Math.min(1, dt * 6)
      ang += dt * 4.4 * spd
      pusar += dt * 2.4 * spd
      putar.rotation.y = -pusar
      const pr = P.prog
      for (const tr of jejak) {
        const u = tr.userData
        const f = u.tetap ? u.f + (u.f2 - u.f) * ease(pr) : u.f
        tr.position.set(Math.cos(u.a) * f * R, u.tetap ? -0.012 * pr : -0.03 * pr, Math.sin(u.a) * f * R)
        tr.scale.setScalar(u.s * (u.tetap ? 1 : Math.max(0.001, 1 - smooth(0, 0.55, pr))))
      }

      // warna dan bentuk permukaan: pita warna bahan yang memudar menjadi warna akhir
      // (dihitung ulang hanya bila ada yang berubah, supaya ringan di HP)
      const berubah = spd > 0.002 || anim.length > 0 || Math.abs(yT - yNow) > 1e-4 || pr !== prLalu || Math.abs(cBase.r - cTuju.r) + Math.abs(cBase.g - cTuju.g) + Math.abs(cBase.b - cTuju.b) > 0.002 || P.warna !== warnaLalu
      prLalu = pr; warnaLalu = P.warna
      if (berubah) {
        perlu = true
        cNow.copy(cBase).lerp(cAkhir, ease(pr))
        const kuat = pr > 0 ? (1 - ease(pr)) : 0
        const np = pita.length, dip = 0.04 * spd, jam = now / 1000
        for (let v = 0; v < nV; v++) {
          const r = polar[v * 2], th = polar[v * 2 + 1]
          let y = -dip * (1 - r * r) + 0.006 * spd * r * Math.sin(th * 3 + jam * 7 + r * 8)
          if (pr <= 0) y += 0.008 * (1 - r * r) // sebelum diaduk sedikit menggembung
          posA[v * 3] = Math.cos(th) * r * R
          posA[v * 3 + 1] = yNow + y
          posA[v * 3 + 2] = Math.sin(th) * r * R
          cPita.copy(cNow)
          if (kuat > 0) {
            const uu = ((th + r * 4.2 + pusar) / (Math.PI * 2)) * np
            const i0 = ((Math.floor(uu) % np) + np) % np, fr = uu - Math.floor(uu)
            cB.copy(pita[i0]).lerp(pita[(i0 + 1) % np], smooth(0.35, 0.65, fr))
            cB.multiplyScalar(i0 % 2 ? 0.9 : 1.05) // lengan pusaran selang-seling sedikit gelap-terang, supaya pusarannya terlihat walau warnanya mirip
            cPita.lerp(cB, kuat * (0.35 + 0.65 * r))
          }
          colA[v * 3] = cPita.r; colA[v * 3 + 1] = cPita.g; colA[v * 3 + 2] = cPita.b
        }
        gPerm.attributes.position.needsUpdate = true
        gPerm.attributes.color.needsUpdate = true
        gPerm.computeVertexNormals()
      }

      // sendok: turun ke mangkuk saat langkah aduk dimulai, lalu berputar selama diaduk
      if (P.spoon && !mulaiSendok) { mulaiSendok = true; drop = 1 }
      if (!P.spoon) mulaiSendok = false
      sendok.visible = P.spoon
      drop = Math.max(0, drop - dt * 2.2)
      sendok.position.y = yNow - 0.01 + 1.2 * easeIn(drop)
      lengan.rotation.y = -ang
      sp.position.x = 0.45 * R

      // kamera: mengikuti geseran jari (atau tombol panah keyboard), dilepas ~2 dtk = kembali ke sudut semula
      const c = ctl.current
      const tahan = c.pegang
      if (tahan) c.last = now
      if (c.kick[0] || c.kick[1]) { tAz += c.kick[0]; tEl += c.kick[1]; c.kick = [0, 0]; c.last = now }
      tEl = Math.min(EL[1], Math.max(EL[0], tEl))
      let laju = 7
      if (!tahan && now - c.last > 1900) {
        tAz = HOME.az + Math.PI * 2 * Math.round((az - HOME.az) / (Math.PI * 2))
        tEl = HOME.el
        laju = 1.6
      }
      az += (tAz - az) * Math.min(1, dt * laju)
      elv += (tEl - elv) * Math.min(1, dt * laju)
      const jauh = JAUH * Math.max(1, 1.15 / cam.aspect)
      cam.position.set(tgt.x + jauh * Math.cos(elv) * Math.sin(az), tgt.y + jauh * Math.sin(elv), tgt.z + jauh * Math.cos(elv) * Math.cos(az))
      cam.lookAt(tgt)
      meja.visible = elv > 0.02 // dari bawah, meja disembunyikan supaya dasar mangkuk terlihat

      // gambar ulang hanya bila ada gerak (bahan masuk, mengaduk, sendok turun, kamera berputar)
      if (perlu || drop > 0 || Math.abs(tAz - az) + Math.abs(tEl - elv) > 1e-4) renderer.render(scene, cam)
      perlu = false
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf); hemat.lepas()
      ro.disconnect()
      window.removeEventListener('keydown', onKey)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      selubung.geometry.dispose(); selubung.material.dispose()
      scene.environment?.dispose()
      scene.traverse((o) => { o.geometry?.dispose() })
      Object.values(G).forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
      permukaan.material.dispose()
      renderer.dispose()
      renderer.forceContextLoss() // lepaskan konteks WebGL segera (tiap ronde membuat adegan baru; HP membatasi jumlahnya)
      renderer.domElement.remove()
    }
  }, [])

  if (gagal) return fallback
  const aduk = spoon && prog < 1
  return (
    <div className={className}>
      <div ref={box} className="absolute inset-0 touch-none select-none" />
      {/* petunjuk singkat, tidak menghalangi geseran */}
      {(!diputar || aduk) && (
        <span className="pointer-events-none absolute left-1/2 top-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--mf-ink)]/75 px-3 py-1 font-display text-[clamp(11px,3vw,14px)] font-semibold text-[var(--mf-cream)]">
          {aduk ? 'gosok di dalam mangkuk · geser di luar untuk memutar' : '↻ geser untuk memutar'}
        </span>
      )}
    </div>
  )
}
