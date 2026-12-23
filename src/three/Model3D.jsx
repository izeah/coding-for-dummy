import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { panggung } from './model/panggung.js'
import { pengatur, rasioPiksel } from './hemat.js'

/* Model 3D beranimasi untuk kartu besar Kenal kata (hewan, kendaraan, benda di rumah).
   Tiap kata punya resep di src/three/model/<kategori>.js: model dari paket (Kenney, CC0, file .glb di public/model)
   atau dibangun dengan kode, ditambah gerakannya (roda berputar, baling-baling, api lilin, kaki melangkah) dan
   panggungnya (jalan raya, rel, air, langit, meja, padang rumput, bawah laut). Bisa diputar dengan jari.
   Kalau WebGL tidak ada, kata itu belum punya resep, atau modelnya gagal dimuat, `fallback` (gambar 2D) yang tampil. */

const MODUL = {
  kendaraan: () => import('./model/kendaraan.js'),
  benda: () => import('./model/benda.js'),
  hewan: () => import('./model/hewan.js'),
  angkasa: () => import('./model/angkasa.js'),
  buah: () => import('./model/buah.js'),
}
export const punya3D = (kat) => !!MODUL[kat]

const loader = new GLTFLoader()
const glbCache = new Map()
function muat(url) {
  if (!glbCache.has(url)) glbCache.set(url, loader.loadAsync(url).catch((e) => { glbCache.delete(url); throw e }))
  // SkeletonUtils.clone supaya model bertulang (hewan Quaternius) tetap bisa digerakkan; klip animasinya ikut dibawa
  return glbCache.get(url).then((g) => { const o = cloneSkinned(g.scene); o.userData.animasi = g.animations; return o })
}

// FBX (paket Quaternius Farm Animals dan Animated Fish): pemuatnya baru diunduh saat dibutuhkan.
// Bahan Phong dari FBX diganti bahan standar dengan warna yang sama supaya pencahayaannya serasi dengan model lain.
const fbxCache = new Map()
function muatFbx(url) {
  if (!fbxCache.has(url)) fbxCache.set(url, import('three/examples/jsm/loaders/FBXLoader.js').then(({ FBXLoader }) => new FBXLoader().loadAsync(url)).catch((e) => { fbxCache.delete(url); throw e }))
  return fbxCache.get(url).then((g) => {
    const o = cloneSkinned(g)
    const standar = (x) => new THREE.MeshStandardMaterial({ name: x.name, color: x.color, roughness: 0.75 })
    o.traverse((m) => { if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map(standar) : standar(m.material) })
    o.userData.animasi = g.animations
    return o
  })
}

// ukuran baku: sisi terpanjang model = 2 satuan, alasnya di y = 0, titik tengahnya di sumbu y
function rapikan(obj, ukuran = 2) {
  const box = new THREE.Box3().setFromObject(obj)
  const size = box.getSize(new THREE.Vector3())
  const k = ukuran / Math.max(size.x, size.y, size.z)
  obj.scale.multiplyScalar(k)
  box.setFromObject(obj)
  const c = box.getCenter(new THREE.Vector3())
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= box.min.y
  const wrap = new THREE.Group(); wrap.add(obj)
  return wrap
}

const batas = (v, a, b) => Math.min(b, Math.max(a, v))

/* besar: dipakai di popup Kenal kata; selain diputar ke samping, model bisa dimiringkan (geser atas-bawah) dan
   didekatkan (cubit dua jari atau roda mouse). bulat: bingkai lingkaran (kartu) atau persegi membulat (popup). */
export default function Model3D({ item, kat, className = '', fallback = null, besar = false, bulat = true }) {
  const ref = useRef(null)
  const [gagal, setGagal] = useState(false)
  const [siap, setSiap] = useState(false)
  useEffect(() => {
    setSiap(false)
    const el = ref.current
    let renderer, hidup = true
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }) } catch { setGagal(true); return undefined }
    renderer.setPixelRatio(rasioPiksel()) // maks 1,5x: lihat hemat.js
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.domElement.className = 'block size-full touch-none'
    renderer.domElement.style.opacity = '0'
    renderer.domElement.style.transition = 'opacity .35s'
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 0.6))
    const sun = new THREE.DirectionalLight(0xffffff, 2.2)
    sun.position.set(3, 6, 4); sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 20 })
    sun.shadow.bias = -0.0015
    scene.add(sun)

    const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 80)
    // bingkai tegak (popup di HP): sudut pandang tegak dilebarkan supaya lebar model tetap muat
    const hemat = pengatur(el) // 30 fps saat diam, 60 saat diputar, berhenti saat tak terlihat (hemat.js)
    const resize = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = cam.aspect < 1 ? (2 * Math.atan(Math.tan(Math.PI / 12) / cam.aspect) * 180) / Math.PI : 30; cam.updateProjectionMatrix() }
    const ro = new ResizeObserver(resize); ro.observe(el); resize()

    const diam = matchMedia('(prefers-reduced-motion: reduce)').matches
    let drag = null, ekstra = 0, lepas = 0, naik = 0, zoom = 1, cubit = null
    const jari = new Map() // pointer yang sedang menekan; dua jari = cubit untuk zoom (mode besar)
    const down = (e) => {
      jari.set(e.pointerId, { x: e.clientX, y: e.clientY })
      renderer.domElement.setPointerCapture(e.pointerId); e.stopPropagation()
      if (besar && jari.size === 2) { const [a, b] = [...jari.values()]; cubit = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: zoom }; drag = null; return }
      drag = { x: e.clientX, y: e.clientY, r: ekstra, n: naik }
    }
    const move = (e) => {
      if (!jari.has(e.pointerId)) return
      jari.set(e.pointerId, { x: e.clientX, y: e.clientY }); e.stopPropagation()
      if (cubit && jari.size >= 2) { const [a, b] = [...jari.values()]; zoom = batas((cubit.z * Math.hypot(a.x - b.x, a.y - b.y)) / cubit.d, 0.8, 2.6); return }
      if (!drag) return
      ekstra = drag.r + (e.clientX - drag.x) * 0.012
      if (besar) naik = batas(drag.n + (e.clientY - drag.y) * 0.008, -0.45, 0.75) // geser ke bawah = lihat dari atas
    }
    const up = (e) => { jari.delete(e.pointerId); if (jari.size < 2) cubit = null; if (!jari.size) { drag = null; lepas = performance.now() } }
    const roda = (e) => { e.preventDefault(); zoom = batas(zoom * Math.exp(-e.deltaY * 0.0015), 0.8, 2.6) }
    if (besar) renderer.domElement.addEventListener('wheel', roda, { passive: false })
    renderer.domElement.addEventListener('pointerdown', down)
    renderer.domElement.addEventListener('pointermove', move)
    renderer.domElement.addEventListener('pointerup', up)
    renderer.domElement.addEventListener('pointercancel', up)

    ;(async () => {
      const mod = await MODUL[kat]()
      const r = mod.resep(item)
      if (!r) throw new Error('tanpa resep')
      let obj
      if (r.glb || r.fbx) {
        obj = r.fbx ? await muatFbx(`/model/${r.fbx}.fbx`) : await muat(`/model/${r.glb}.glb`)
        obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false } })
        if (r.warna) obj.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color = new THREE.Color(r.warna) } })
        if (r.warnaBahan) { // ganti warna sebagian bahan menurut namanya (mis. punggung paus biru)
          const ganti = (m) => { const c = r.warnaBahan[m.name]; if (!c) return m; const k = m.clone(); k.color = new THREE.Color(c); return k }
          obj.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(ganti) : ganti(o.material) })
        }
        if (r.tambah) r.tambah(obj) // bagian tambahan dari kode (mis. corong es krim di atap mobil)
      } else obj = await r.buat({ muat: (p) => muat(`/model/${p}.glb`) }) // resep kode boleh memuat potongan model paket
      if (!hidup) return
      if (r.putar) obj.rotation.y = r.putar
      // klip animasi dari model paket (mis. Walk, Gallop pada hewan Quaternius)
      let mixer = null
      const klip = r.animasi && THREE.AnimationClip.findByName(obj.userData.animasi ?? [], r.animasi)
      if (klip) { mixer = new THREE.AnimationMixer(obj); const a = mixer.clipAction(klip); a.timeScale = r.tempo ?? 1; a.play(); mixer.update(0.01) }
      try { obj.userData.tick?.(0, 0) } catch { /* animasi yang butuh panggung baru jalan di loop */ } // posisi awal bagian bergerak, supaya ukuran model benar
      const model = rapikan(obj, r.ukuran ?? 2)
      const pg = panggung(r.panggung ?? 'meja', r)
      if (r.latar ?? pg.latar) scene.background = new THREE.Color(r.latar ?? pg.latar)
      scene.add(pg.grup)
      const putaran = new THREE.Group() // diputar jari / pelan-pelan; panggung ikut supaya arah jalan tetap cocok
      putaran.add(pg.grup, model)
      scene.add(putaran)
      // kamera: menghadap model dari serong depan, sedikit di atas
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3())
      // mode besar: dunia dimiringkan pada titik tengah model (porosnya di tengah, bukan di lantai)
      const miring = new THREE.Group()
      if (besar) { scene.remove(putaran); miring.position.copy(mid); putaran.position.copy(mid).negate(); miring.add(putaran); scene.add(miring) }
      const rad = size.length() / 2
      const d = (rad / Math.sin((cam.fov * Math.PI) / 360)) * (r.jarak ?? 1.02)
      const arah = { serong: [0.62, 0.34, 0.7], samping: [0.12, 0.22, 1], depan: [1, 0.28, 0.12], atas: [0.45, 0.85, 0.55], bawah: [0.5, -0.15, 0.85] }[r.kamera ?? 'serong']
      const v = new THREE.Vector3(...arah).normalize().multiplyScalar(d)
      cam.position.copy(mid).add(v); cam.lookAt(mid)
      sun.target = model
      const nodes = {}
      model.traverse((o) => { if (o.name) nodes[o.name] = o })
      const ctx = { model: obj, nodes, cam, scene, mid, size }
      r.siap?.(ctx)
      const t0 = performance.now()
      let last = t0
      renderer.setAnimationLoop((now) => {
        if (!hemat.boleh(now)) return
        const t = Math.max(0, (now - t0) / 1000) * (diam ? 0.3 : 1), dt = Math.min(0.05, (now - last) / 1000)
        last = now
        // setelah dilepas, kembali pelan ke sudut semula; kalau resep minta, model berputar pelan di tempat
        if (!drag && now - lepas > (besar ? 2500 : 1200)) { ekstra *= 0.96; naik *= 0.95 }
        putaran.rotation.y = ekstra + (r.pameran ? Math.sin(t * 0.35) * 0.5 : 0)
        if (besar) {
          miring.rotation.x = naik
          if (cam.zoom !== zoom) { cam.zoom = zoom; cam.updateProjectionMatrix() }
        }
        pg.tick(t, dt)
        pg.apung?.(model, t)
        r.gerak?.(t, ctx, dt)
        obj.userData.tick?.(t, dt)
        mixer?.update(dt * (diam ? 0.3 : 1))
        renderer.render(scene, cam)
      })
      renderer.domElement.style.opacity = '1'
      setSiap(true)
    })().catch((e) => { if (hidup) { console.warn('Model3D', item.nama, e.message); setGagal(true) } })

    return () => {
      hidup = false
      renderer.setAnimationLoop(null); ro.disconnect(); hemat.lepas()
      scene.traverse((o) => { o.geometry?.dispose(); const m = o.material; if (m) [m].flat().forEach((x) => { if (x.map?.isCanvasTexture) x.map.dispose(); x.dispose() }) })
      env.dispose(); pmrem.dispose()
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove() // lepaskan konteks WebGL segera, tidak menunggu pembersih memori
    }
  }, [item, kat, besar])
  if (gagal) return fallback
  // gambar 2D tampil selama model dimuat, lalu model 3D muncul perlahan di atasnya
  return (
    <div className={`relative ${className}`} role="img" aria-label={item.nama}>
      {!siap && <div className="absolute inset-0">{fallback}</div>}
      <div ref={ref} className={`absolute inset-0 overflow-hidden ${bulat ? 'rounded-full' : 'rounded-[20px]'}`} />
    </div>
  )
}
