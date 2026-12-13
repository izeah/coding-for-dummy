import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { efek } from '../ui.jsx'

/* Bito 3D (Three.js): badan bulat krem, antena kuning, mata berkilau, pipi merah muda, tangan dan kaki yang benar-benar bergerak.
   Gerakan dibuat prosedural (tanpa file model): tiap gerakan adalah fungsi waktu 0..1 yang mengatur pose tulang
   (bahu, pinggul, badan, posisi), jadi tepuk tangan = dua telapak bertemu di depan dada, hentak = kaki diangkat lalu
   dihentakkan sampai lantai bergetar dan debu mengepul, lompat = jongkok, melenting, mendarat.

   Props: cue = { k: kunci gerakan, t: penghitung } (gerakan baru diputar tiap t berganti), senang = Bito tersenyum lebar,
   warna = warna panggung. Dipakai lewat <Panggung> di Ulang.jsx (Pengulangan dan Gerakan andalan). */

// Gaya Bito sementara bisa dipilih lewat localStorage 'cfd-bito' = 'baru' untuk perbandingan; bawaan: klasik
const GAYA = (() => { try { return localStorage.getItem('cfd-bito') === 'baru' ? 'baru' : 'klasik' } catch { return 'klasik' } })()

export const DURASI = { tepuk: 0.95, hentak: 1.05, lompat: 1.0, putar: 1.0, lambai: 1.05, goyang: 1.05, jongkok: 0.95, maju: 0.6 }

const C = { badan: 0xfbeab8, tangan: 0xf3dc9e, kaki: 0xff6b57, mata: 0x3a3350, putih: 0xfff3d6, pipi: 0xff8c7a, antena: 0xead08c, bola: 0xffd45c }
const clamp01 = (x) => Math.min(1, Math.max(0, x))
const seg = (p, a, b) => clamp01((p - a) / (b - a)) // bagian 0..1 dari p di antara a..b
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)
const lerp = (a, b, t) => a + (b - a) * t
const bump = (p, a, b) => Math.sin(Math.PI * seg(p, a, b)) // 0 → 1 → 0 di antara a..b

/* Pose = arah lengan (vektor satuan dari bahu ke telapak, di ruang badan; x ke kiri layar = sisi kiri Bito),
   sudut pinggul (x negatif = lutut ke depan), posisi, putaran, dan remasan badan (sq < 1 = gepeng). */
const ARM = {
  diam: [0.36, -0.93, 0.06],
  tepuk: [-0.78, -0.42, 0.47], // telapak bertemu di depan perut
  buka: [0.28, -0.12, 0.95], // tangan ke depan, terbuka
  atas: [0.42, 0.9, 0.05],
  samping: [0.99, -0.1, 0.05],
  depan: [0.1, -0.35, 0.93],
}
const mir = (v) => [-v[0], v[1], v[2]]
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
export const REST = () => ({ y: 0, x: 0, rotY: 0, tilt: 0, lean: 0, sq: 1, aL: ARM.diam, aR: mir(ARM.diam), lL: 0, lR: 0, mulut: 1, kepala: 0 })

/* Tiap gerakan: (p, pose, ev) → ubah pose. ev(nama, t) memicu efek sekali pada waktu t (debu, bintang, getar, bunyi). */
export const MOVES = {
  tepuk(p, q, ev) {
    const up = ease(seg(p, 0, 0.16)) * (1 - ease(seg(p, 0.8, 1)))
    // buka → tepuk (0.4) → buka → tepuk (0.64)
    const rapat = Math.max(seg(p, 0.26, 0.4) * (1 - seg(p, 0.42, 0.52)), seg(p, 0.52, 0.64) * (1 - seg(p, 0.68, 0.8)))
    const arah = mix(mix(ARM.diam, ARM.buka, up), ARM.tepuk, ease(rapat) * up)
    q.aL = arah; q.aR = mir(arah)
    q.y = 0.05 * (bump(p, 0.36, 0.5) + bump(p, 0.6, 0.74))
    q.sq = 1 - 0.05 * (bump(p, 0.38, 0.46) + bump(p, 0.62, 0.7))
    q.mulut = 1 + 0.3 * up
    ev('tepuk', 0.4); ev('tepuk', 0.64)
  },
  hentak(p, q, ev) {
    // kaki kiri naik lalu dihentak (0.32), kaki kanan (0.78)
    const kiri = p < 0.32 ? Math.sin((Math.PI / 2) * seg(p, 0.02, 0.2)) * (1 - seg(p, 0.25, 0.32) ** 2) : 0
    const kanan = p > 0.46 && p < 0.78 ? Math.sin((Math.PI / 2) * seg(p, 0.46, 0.64)) * (1 - seg(p, 0.71, 0.78) ** 2) : 0
    q.lL = -1.2 * kiri; q.lR = -1.2 * kanan
    q.tilt = -0.13 * kiri + 0.13 * kanan // badan condong ke kaki yang menapak
    q.aL = mix(ARM.diam, ARM.samping, 0.5 * kanan + 0.2 * kiri); q.aR = mir(mix(ARM.diam, ARM.samping, 0.5 * kiri + 0.2 * kanan))
    const tumbuk = bump(p, 0.32, 0.44) + bump(p, 0.78, 0.9)
    q.sq = 1 - 0.16 * tumbuk
    q.y = 0.1 * (kiri + kanan)
    q.mulut = 1 + 0.5 * tumbuk
    ev('hentak-L', 0.32); ev('hentak-R', 0.78)
  },
  lompat(p, q, ev) {
    const jongkok = bump(p, 0, 0.26)
    const udara = seg(p, 0.24, 0.72)
    q.sq = 1 - 0.24 * jongkok + 0.16 * bump(p, 0.22, 0.42) - 0.22 * bump(p, 0.7, 0.86)
    q.y = udara > 0 && udara < 1 ? 1.4 * Math.sin(Math.PI * udara) : 0
    const tangan = ease(seg(p, 0.2, 0.32)) * (1 - ease(seg(p, 0.72, 0.95)))
    const ayun = mix(ARM.diam, [0.3, -0.6, -0.74], jongkok) // tangan ke belakang saat jongkok
    q.aL = mix(ayun, ARM.atas, tangan); q.aR = mir(q.aL)
    const tekuk = bump(p, 0.3, 0.68)
    q.lL = -0.75 * tekuk; q.lR = -0.75 * tekuk
    q.mulut = 1 + 0.6 * bump(p, 0.25, 0.8)
    ev('lompat', 0.24); ev('mendarat', 0.72)
  },
  putar(p, q, ev) {
    q.rotY = Math.PI * 2 * ease(seg(p, 0.08, 0.9))
    const t = bump(p, 0.02, 0.98)
    q.aL = mix(ARM.diam, ARM.samping, t); q.aR = mir(q.aL)
    q.y = 0.2 * bump(p, 0.3, 0.7)
    q.mulut = 1 + 0.4 * t
    ev('putar', 0.1)
  },
  lambai(p, q) {
    const naik = ease(seg(p, 0, 0.16)) * (1 - ease(seg(p, 0.86, 1)))
    const goyang = 0.45 * Math.sin(p * Math.PI * 8)
    q.aR = mix(mir(ARM.diam), [-0.42 + goyang, 0.88, 0.2], naik)
    q.kepala = -0.1 * naik
    q.mulut = 1 + 0.4 * naik
  },
  goyang(p, q) {
    const w = Math.sin(p * Math.PI * 4) * bump(p, 0, 1)
    q.x = 0.25 * w
    q.tilt = -0.18 * w
    q.aL = mix(ARM.diam, ARM.atas, 0.5 + 0.5 * w); q.aR = mir(mix(ARM.diam, ARM.atas, 0.5 - 0.5 * w))
    q.lL = -0.3 * Math.max(0, w); q.lR = -0.3 * Math.max(0, -w)
    q.y = 0.05 * Math.abs(w)
  },
  jongkok(p, q, ev) {
    const t = ease(bump(p, 0.04, 0.96))
    q.sq = 1 - 0.3 * t
    q.aL = mix(ARM.diam, ARM.depan, t); q.aR = mir(q.aL)
    q.lL = -0.55 * t; q.lR = -0.55 * t
    q.mulut = 1 + 0.3 * t
    ev('mendarat', 0.5)
  },
  maju(p, q, ev) {
    const s = Math.sin(p * Math.PI * 2)
    q.lL = -0.6 * s; q.lR = 0.6 * s
    q.aL = mix(ARM.diam, [0.3, -0.88, 0.37 * s], 1); q.aR = mir(mix(ARM.diam, [0.3, -0.88, -0.37 * s], 1))
    q.y = 0.12 * bump(p, 0, 1)
    ev('mendarat', 0.95)
  },
}

/* gaya: 'klasik' = Bito yang sekarang dijadikan 3D; 'baru' = Bito robot mungil dengan layar wajah, telinga, dan panel perut
   (dua versi untuk dibandingkan Faiz). */
export function bangun(scene, gaya = 'klasik') {
  const baru = gaya === 'baru'
  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0, ...extra })
  const mesh = (geo, m, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; return o }

  const root = new THREE.Group() // posisi, lompat, putar
  scene.add(root)
  const tubuh = new THREE.Group() // badan + kepala, diremas (squash) dari pinggul
  tubuh.position.y = 0.42
  root.add(tubuh)

  const badan = mesh(new THREE.SphereGeometry(1, 64, 48), baru ? new THREE.MeshPhysicalMaterial({ color: 0xfff3d6, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 }) : mat(C.badan))
  badan.scale.set(1, 0.92, 0.9)
  badan.position.y = 0.95
  tubuh.add(badan)

  // wajah di permukaan depan elipsoid badan
  const wajah = new THREE.Group()
  wajah.position.y = 0.95
  tubuh.add(wajah)
  const permukaan = (x, y) => 0.9 * Math.sqrt(Math.max(0, 1 - x * x - (y / 0.92) ** 2))
  const mataMat = mat(C.mata, { roughness: 0.15 })
  const mata = []
  if (baru) {
    // layar wajah gelap mengilap; mata, pipi, dan mulut berupa cahaya di layar
    const layar = mesh(new THREE.SphereGeometry(1, 48, 32), mat(0x26356e, { roughness: 0.12, metalness: 0.2 }), false)
    layar.scale.set(0.62, 0.42, 0.2)
    layar.position.set(0, 0.06, permukaan(0, 0.06) - 0.08)
    wajah.add(layar)
  }
  const nyala = (c) => mat(c, { emissive: c, emissiveIntensity: 1.1, roughness: 0.3 })
  for (const s of [-1, 1]) {
    const x = 0.3 * s, y = 0.1
    const m = new THREE.Group()
    if (baru) {
      m.position.set(0.25 * s, 0.1, permukaan(0.25, 0.1) + 0.13)
      const led = mesh(new THREE.CapsuleGeometry(0.06, 0.1, 6, 12), nyala(0x8fe3c8), false)
      m.add(led)
      wajah.add(m)
      mata.push(m)
      const pipi = mesh(new THREE.CircleGeometry(0.06, 16), nyala(0xff8c7a), false)
      pipi.position.set(0.46 * s, -0.04, permukaan(0.46, -0.04) + 0.11)
      wajah.add(pipi)
      // telinga bundar di sisi kepala
      const telinga = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 32), mat(0xff6b57, { roughness: 0.35 }))
      telinga.rotation.z = Math.PI / 2
      telinga.position.set(0.98 * s, 0.15, 0)
      const tutup = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 24), mat(0xffd45c, { roughness: 0.3 }))
      tutup.rotation.z = Math.PI / 2
      tutup.position.set(1.0 * s, 0.15, 0)
      wajah.add(telinga, tutup)
      continue
    }
    m.position.set(x, y, permukaan(x, y) - 0.03)
    const bola = mesh(new THREE.SphereGeometry(0.12, 24, 16), mataMat, false)
    bola.scale.set(1, 1.4, 0.55)
    const kilau = mesh(new THREE.SphereGeometry(0.04, 12, 8), mat(C.putih, { emissive: 0xffffff, emissiveIntensity: 0.6 }), false)
    kilau.position.set(0.035, 0.07, 0.06)
    m.add(bola, kilau)
    wajah.add(m)
    mata.push(m)
    const pipi = mesh(new THREE.SphereGeometry(0.11, 16, 12), mat(C.pipi, { transparent: true, opacity: 0.75 }), false)
    pipi.scale.set(1, 0.7, 0.3)
    const px = 0.55 * s, py = -0.15
    pipi.position.set(px, py, permukaan(px, py) - 0.01)
    wajah.add(pipi)
  }
  const mulut = mesh(new THREE.TorusGeometry(0.1, 0.028, 10, 24, Math.PI), baru ? nyala(0x8fe3c8) : mataMat, false)
  mulut.rotation.z = Math.PI // setengah lingkaran menghadap bawah = senyum
  mulut.position.set(0, -0.06, permukaan(0, -0.06) + (baru ? 0.13 : 0.005))
  wajah.add(mulut)
  if (baru) {
    // panel perut ungu dengan hati menyala
    const panel = mesh(new THREE.SphereGeometry(1, 32, 24), mat(0x6b4ee6, { roughness: 0.35 }), false)
    panel.scale.set(0.3, 0.2, 0.1)
    panel.position.set(0, -0.5, permukaan(0, -0.5) - 0.02)
    const hati = mesh(new THREE.SphereGeometry(0.06, 16, 12), nyala(0xff6b9a), false)
    hati.position.set(0, -0.5, permukaan(0, -0.5) + 0.07)
    wajah.add(panel, hati)
  }

  // antena: bergoyang terlambat mengikuti badan (seperti per)
  const antena = new THREE.Group()
  antena.position.y = 0.95 + 0.9
  tubuh.add(antena)
  const batang = mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.42, 12), mat(C.antena))
  batang.position.y = 0.2
  const kepala = mesh(baru ? new THREE.OctahedronGeometry(0.16) : new THREE.SphereGeometry(0.13, 24, 16), mat(C.bola, { emissive: C.bola, emissiveIntensity: baru ? 0.8 : 0.25 }))
  kepala.position.y = 0.46
  antena.add(batang, kepala)

  // lengan: poros di bahu, lengan menggantung ke bawah
  const lengan = (s) => {
    const bahu = new THREE.Group()
    bahu.position.set(0.78 * s, 1.0, 0.36)
    const atas = mesh(new THREE.CapsuleGeometry(0.11, 0.5, 8, 16), mat(baru ? 0x8fe3c8 : C.tangan))
    atas.position.y = -0.38
    const telapak = mesh(new THREE.SphereGeometry(0.155, 20, 14), mat(baru ? 0x8fe3c8 : C.tangan))
    telapak.position.y = -0.84
    telapak.scale.set(1, 0.9, 0.8)
    bahu.add(atas, telapak)
    tubuh.add(bahu)
    return { bahu, telapak }
  }
  const L = lengan(1), R = lengan(-1)

  // kaki: poros di pinggul, ikut root (tidak diremas)
  const kaki = (s) => {
    const pinggul = new THREE.Group()
    pinggul.position.set(0.36 * s, 0.46, 0)
    const paha = mesh(new THREE.CapsuleGeometry(0.12, 0.16, 8, 16), mat(baru ? 0x8fe3c8 : C.tangan))
    paha.position.y = -0.17
    const sepatu = mesh(new THREE.SphereGeometry(0.17, 20, 14), mat(baru ? 0x6b4ee6 : C.kaki, { roughness: 0.4 }))
    sepatu.scale.set(1.05, 0.62, 1.45)
    sepatu.position.set(0, -0.36, 0.07)
    pinggul.add(paha, sepatu)
    root.add(pinggul)
    return { pinggul, sepatu }
  }
  const KL = kaki(1), KR = kaki(-1)
  return { root, tubuh, mata, mulut, antena, L, R, KL, KR }
}

/* jalur = { n, pos, target, gambar }: mode "Ulangi langkah". Bito berjalan di deretan petak (pos = petak sekarang),
   benda yang dituju (gambar = url) melayang di petak target, petak yang sudah dilewati berubah warna. */
export default function Bito3D({ cue, senang = false, warna = 0x26356e, className = '', fallback = null, jalur = null, gaya = GAYA }) {
  const box = useRef(null)
  const api = useRef(null)
  const [gagal, setGagal] = useState(false)

  useEffect(() => {
    const el = box.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
    } catch { setGagal(true); return undefined } // WebGL tidak ada: tampilkan Bito 2D (fallback)
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.45
    renderer.domElement.className = 'block size-full'
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50)
    const camBase = new THREE.Vector3(0, 1.9, 8.2)
    cam.position.copy(camBase)
    const target = new THREE.Vector3(0, 1.45, 0)
    cam.lookAt(target)

    scene.add(new THREE.HemisphereLight(0xdde8ff, 0x1e2c5e, 1.5))
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.6)
    sun.position.set(3, 6, 4)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: 1, far: 20 })
    sun.shadow.radius = 4
    scene.add(sun)
    const rim = new THREE.DirectionalLight(0x8c6bff, 1.6)
    rim.position.set(-4, 3, -3)
    scene.add(rim)

    const b = bangun(scene, gaya)
    const D = 1.7 // jarak antar petak (mode jalur)
    const petakX = (i) => (i - (jalur.n - 1) / 2) * D
    const wadah = new THREE.Group() // mode jalur: Bito dikecilkan, menghadap ke kanan, digeser antar petak
    const petak = []
    let benda = null
    if (!jalur) {
      // lantai panggung bulat + bayangan
      const lantai = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.45, 0.22, 64), new THREE.MeshStandardMaterial({ color: warna, roughness: 0.8 }))
      lantai.position.y = -0.11
      lantai.receiveShadow = true
      scene.add(lantai)
      const tepi = new THREE.Mesh(new THREE.TorusGeometry(2.36, 0.05, 8, 64), new THREE.MeshStandardMaterial({ color: 0xffd45c, emissive: 0xffd45c, emissiveIntensity: 0.35 }))
      tepi.rotation.x = Math.PI / 2
      scene.add(tepi)
    } else {
      scene.add(wadah)
      wadah.add(b.root)
      wadah.scale.setScalar(0.62)
      wadah.rotation.y = Math.PI / 2.6 // menghadap ke kanan, sedikit ke kamera supaya wajahnya terlihat
      wadah.position.x = petakX(jalur.pos)
      for (let i = 0; i < jalur.n; i++) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(D - 0.16, 0.18, 1.7), new THREE.MeshStandardMaterial({ color: warna, roughness: 0.7 }))
        t.position.set(petakX(i), -0.09, 0)
        t.receiveShadow = true
        scene.add(t)
        petak.push(t)
      }
      if (jalur.gambar) {
        const tex = new THREE.TextureLoader().load(jalur.gambar)
        tex.colorSpace = THREE.SRGBColorSpace
        benda = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }))
        benda.scale.setScalar(1.15)
        benda.position.set(petakX(jalur.target), 1.0, 0)
        scene.add(benda)
      }
    }
    let jalan = null // { dari, ke, t0 }

    // partikel: debu (cincin melebar), bintang tepuk, gelombang lantai
    const fx = []
    const debuMat = new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0.8, depthWrite: false })
    const bintangGeo = new THREE.OctahedronGeometry(0.08)
    const debu = (x, z, besar = 1) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.32, 32), debuMat.clone())
      ring.rotation.x = -Math.PI / 2
      ring.position.set(x, 0.02, z)
      scene.add(ring)
      fx.push({ o: ring, life: 0, max: 0.55, upd: (o, t) => { o.scale.setScalar(1 + 5 * besar * t); o.material.opacity = 0.8 * (1 - t) } })
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.07 + Math.random() * 0.05, 8, 6), debuMat.clone())
        p.position.set(x, 0.08, z)
        scene.add(p)
        const v = new THREE.Vector3(Math.cos(a) * 1.6 * besar, 0.8 + Math.random() * 0.8, Math.sin(a) * 1.6 * besar)
        fx.push({ o: p, life: 0, max: 0.6, upd: (o, t, dt) => { o.position.addScaledVector(v, dt); v.y -= 3 * dt; o.material.opacity = 0.85 * (1 - t); o.scale.setScalar(1 + t) } })
      }
    }
    const bintang = (pos) => {
      const warna = [0xffd45c, 0x8fe3c8, 0xff6b57, 0x8c6bff]
      for (let k = 0; k < 9; k++) {
        const s = new THREE.Mesh(bintangGeo, new THREE.MeshBasicMaterial({ color: warna[k % 4], transparent: true }))
        s.position.copy(pos)
        scene.add(s)
        const v = new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 2.2 + 0.4, Math.random() * 1.5 + 0.3)
        fx.push({ o: s, life: 0, max: 0.7, upd: (o, t, dt) => { o.position.addScaledVector(v, dt); v.y -= 4 * dt; o.rotation.x += dt * 8; o.rotation.y += dt * 6; o.material.opacity = 1 - t; o.scale.setScalar(1.4 - t) } })
      }
    }
    let shake = 0
    const tmp = new THREE.Vector3()
    const BAWAH = new THREE.Vector3(0, -1, 0), v1 = new THREE.Vector3()
    const fire = {
      tepuk: () => { b.L.telapak.getWorldPosition(tmp); const p = tmp.clone(); b.R.telapak.getWorldPosition(tmp); p.add(tmp).multiplyScalar(0.5); bintang(p); efek('tepuk') },
      'hentak-L': () => { b.KL.sepatu.getWorldPosition(tmp); debu(tmp.x, tmp.z, 1); shake = 0.12; efek('hentak') },
      'hentak-R': () => { b.KR.sepatu.getWorldPosition(tmp); debu(tmp.x, tmp.z, 1); shake = 0.12; efek('hentak') },
      lompat: () => efek('lompat'),
      mendarat: () => { b.root.getWorldPosition(tmp); debu(tmp.x, tmp.z + 0.1, jalur ? 0.4 : 0.7); shake = jalur ? 0.02 : 0.05; efek('mendarat') },
      putar: () => efek('putar'),
    }

    let move = null // { k, t0, fired: Set }
    let senangNow = senang
    api.current = {
      play(k) { if (MOVES[k]) move = { k, t0: performance.now(), fired: new Set() } },
      senang(v) { senangNow = v },
      pos(i) {
        if (!jalur) return
        const ke = petakX(i)
        if (Math.abs(ke - wadah.position.x) < 0.01) return
        jalan = { dari: wadah.position.x, ke, t0: performance.now() }
        move = { k: 'maju', t0: performance.now(), fired: new Set() }
        petak.forEach((t, j) => t.material.color.set(j > 0 && j <= i ? 0x8fe3c8 : warna))
      },
    }

    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1
      renderer.setSize(w, h, false)
      cam.aspect = w / h
      if (jalur) {
        // seluruh deretan petak harus muat selebar layar
        const lebar = jalur.n * D + 0.8
        const d = lebar / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / cam.aspect
        camBase.set(0, d * 0.42, d)
        target.set(0, 0.6, 0)
      } else {
        // layar sempit: mundurkan kamera supaya Bito + tangan yang diangkat tetap masuk
        const jauh = Math.max(1, 0.9 / cam.aspect)
        camBase.set(0, 1.9, 8.2 * jauh)
      }
      cam.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)

    let raf, last = performance.now(), blink = 2 + Math.random() * 2, antV = 0, antA = 0, prevRootX = 0, prevTilt = 0
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const time = now / 1000
      const q = REST()
      // diam: bernapas pelan, sedikit bergoyang
      q.sq = 1 + 0.018 * Math.sin(time * 2.4)
      q.tilt = 0.03 * Math.sin(time * 1.3)
      if (senangNow) { q.y = 0.06 * Math.abs(Math.sin(time * 4)); q.mulut = 1.5 }
      if (move) {
        const p = (now - move.t0) / 1000 / DURASI[move.k]
        if (p >= 1) move = null
        else {
          const ev = (name, at) => { if (p >= at && !move.fired.has(`${name}@${at}`)) { move.fired.add(`${name}@${at}`); fire[name]?.() } }
          MOVES[move.k](p, q, ev)
        }
      }
      b.root.position.set(q.x, Math.max(0, q.y), 0)
      if (jalan) {
        const p = Math.min(1, (now - jalan.t0) / 1000 / DURASI.maju)
        wadah.position.x = lerp(jalan.dari, jalan.ke, ease(p))
        if (p >= 1) jalan = null
      }
      if (benda) { benda.position.y = 1.0 + 0.12 * Math.sin(time * 2.5); benda.visible = !senangNow }
      b.root.rotation.y = q.rotY
      b.root.rotation.z = q.tilt
      b.tubuh.scale.set(1 + (1 - q.sq) * 0.6, q.sq, 1 + (1 - q.sq) * 0.6)
      b.tubuh.rotation.x = q.lean
      b.tubuh.rotation.z = q.kepala
      b.L.bahu.quaternion.setFromUnitVectors(BAWAH, v1.set(...q.aL).normalize())
      b.R.bahu.quaternion.setFromUnitVectors(BAWAH, v1.set(...q.aR).normalize())
      b.KL.pinggul.rotation.x = q.lL
      b.KR.pinggul.rotation.x = q.lR
      b.mulut.scale.set(q.mulut, q.mulut, 1)
      // kedip
      blink -= dt
      const kedip = blink < 0 ? 0.12 : 1
      if (blink < -0.12) blink = 2.5 + Math.random() * 3
      b.mata.forEach((m) => { m.scale.y = kedip })
      // antena seperti per: tertinggal saat badan bergerak
      const gerak = (b.root.position.x - prevRootX) * 40 + (q.tilt - prevTilt) * 30 + (q.y > 0.05 ? -0.4 : 0) * (1 - q.sq) * 4
      prevRootX = b.root.position.x; prevTilt = q.tilt
      antA += (-antA * 60 - antV * 7 - gerak * 30) * dt
      antV += antA * dt
      antA = 0
      antV = Math.max(-6, Math.min(6, antV))
      b.antena.rotation.z = Math.max(-0.6, Math.min(0.6, b.antena.rotation.z + antV * dt))
      b.antena.rotation.z *= 1 - 3 * dt
      // efek partikel
      for (let i = fx.length - 1; i >= 0; i--) {
        const f = fx[i]
        f.life += dt
        const t = f.life / f.max
        if (t >= 1) { scene.remove(f.o); f.o.geometry !== bintangGeo && f.o.geometry.dispose(); f.o.material.dispose(); fx.splice(i, 1); continue }
        f.upd(f.o, t, dt)
      }
      // getar kamera saat hentak
      shake = Math.max(0, shake - dt * 0.5)
      cam.position.set(camBase.x + (Math.random() - 0.5) * shake, camBase.y + (Math.random() - 0.5) * shake, camBase.z)
      cam.lookAt(target)
      renderer.render(scene, cam)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      api.current = null
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.() })
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (cue?.k && cue.t) api.current?.play(cue.k) }, [cue?.t]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api.current?.senang(senang) }, [senang])
  useEffect(() => { if (jalur) api.current?.pos(jalur.pos) }, [jalur?.pos]) // eslint-disable-line react-hooks/exhaustive-deps

  if (gagal) return fallback
  return <div ref={box} className={className} aria-hidden="true" />
}
