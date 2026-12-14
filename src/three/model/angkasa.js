import { THREE, bahan, unik, kotak, tabung, bola, kerucut, donat, putar, pipa, grup, poros, kanvas, acak, TAU } from './alat.js'

/* Adegan 3D untuk benda angkasa di Kenal kata (kartu besar): aurora, bintang jatuh, meteorit, nebula, satelit, Bima Sakti,
   astronot, meteor, komet, parabola, stasiun luar angkasa, observatorium, modul pendarat, piring terbang,
   roket, teleskop, wahana antariksa, planet bercincin, Saturnus, Uranus, penjelajah Mars, Andromeda, lubang hitam, bulan purnama, bulan sabit, galaksi, pesawat ulang-alik, asteroid, bendera di Bulan, sabuk asteroid, Alfa Centauri.
   Semua dibangun dengan kode Three.js. Cahaya (api, ekor komet, sinyal, sinar UFO) memakai sprite dan bahan "additive"
   supaya tampak menyala di langit gelap. Bintang latar ditaruh langsung di scene (bukan di model) supaya tidak ikut
   diukur saat model diperkecil ke ukuran kartu. Semua menghadap kamera serong depan seperti model lain. */

const ADD = THREE.AdditiveBlending
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/* ---------- cahaya ---------- */
const teksturCache = {}
function tekstur(jenis) {
  if (!teksturCache[jenis]) teksturCache[jenis] = kanvas(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    if (jenis === 'titik') { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)') }
    else if (jenis === 'awan') { g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.45, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)') }
    else { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,.9)'); g.addColorStop(0.35, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)') }
    c.fillStyle = g; c.fillRect(0, 0, w, h)
  })
  return teksturCache[jenis]
}
// sprite bercahaya (menghadap kamera)
function sinar(warna, s = 1, jenis = 'sinar', opacity = 1) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tekstur(jenis), color: warna, blending: ADD, depthWrite: false, transparent: true, opacity }))
  sp.scale.setScalar(s)
  return sp
}
// ekor cahaya: bidang panjang dengan gradasi dari terang (kepala) ke pudar (ujung)
const ekorTex = {}
function ekor(warna, panjang, lebar) {
  ekorTex[warna] ??= kanvas(256, 32, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,1)')
    c.fillStyle = g; c.fillRect(0, 0, w, h)
    const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)')
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = v; c.fillRect(0, 0, w, h)
  })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(panjang, lebar), new THREE.MeshBasicMaterial({ map: ekorTex[warna], color: warna, blending: ADD, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
  m.geometry.translate(-panjang / 2, 0, 0) // kepala di x = 0, ekor ke arah -x
  return m
}

/* partikel api / debu: kumpulan sprite yang dipancarkan dari satu titik lalu membesar dan memudar */
function semburan({ n = 50, warna = ['#FFF3B0', '#FFB13B', '#FF5A1F', '#7A2A12'], umur = 0.8, besar = [0.25, 0.9], laju = [0, 0, 0], sebar = 0.15, jenis = 'sinar', opacity = 0.9, tambah = ADD } = {}) {
  const g = grup(), rnd = acak('semburan' + n)
  const warnaC = warna.map((c) => new THREE.Color(c))
  const ps = Array.from({ length: n }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tekstur(jenis), blending: tambah, depthWrite: false, transparent: true, opacity: 0 }))
    s.userData = { umur: 1, v: new THREE.Vector3() }
    g.add(s)
    return s
  })
  let k = 0, sisa = 0
  const asal = new THREE.Vector3()
  g.userData.pancar = (dt, posisi, per = n / umur, arah = laju) => {
    sisa += dt * per
    while (sisa >= 1) {
      sisa -= 1
      const s = ps[k++ % n]
      s.userData.umur = 0
      s.position.copy(posisi ?? asal).add(new THREE.Vector3((rnd() - 0.5) * sebar, (rnd() - 0.5) * sebar, (rnd() - 0.5) * sebar))
      s.userData.v.set(arah[0] + (rnd() - 0.5) * sebar, arah[1] + (rnd() - 0.5) * sebar, arah[2] + (rnd() - 0.5) * sebar)
    }
    for (const s of ps) {
      const u = (s.userData.umur += dt / umur)
      if (u >= 1) { s.material.opacity = 0; continue }
      s.position.addScaledVector(s.userData.v, dt)
      s.scale.setScalar(besar[0] + (besar[1] - besar[0]) * u)
      const f = u * (warnaC.length - 1), i = Math.min(warnaC.length - 2, Math.floor(f))
      s.material.color.copy(warnaC[i]).lerp(warnaC[i + 1], f - i)
      s.material.opacity = opacity * (1 - u) * Math.min(1, u * 8)
    }
  }
  return g
}

/* bintang latar di scene: bola bintang besar; laju > 0 membuat bintang mengalir (kesan bergerak) */
function bintangLatar(scene, { n = 900, r = 30, laju = 0, arah = [-1, 0, 0], warna = '#FFFFFF', size = 0.16 } = {}) {
  const rnd = acak('bintang' + n), pos = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize().multiplyScalar(r * (0.6 + rnd() * 0.4))
    pos.set([v.x, v.y, v.z], i * 3)
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: tekstur('titik'), color: warna, size, sizeAttenuation: true, transparent: true, depthWrite: false, blending: ADD }))
  p.frustumCulled = false
  scene.add(p)
  return (dt) => {
    if (!laju) { p.rotation.y += dt * 0.004; return }
    for (let i = 0; i < n; i++) {
      for (let a = 0; a < 3; a++) pos[i * 3 + a] += arah[a] * laju * dt
      if (Math.abs(pos[i * 3]) > r) pos[i * 3] = -Math.sign(pos[i * 3]) * r
      if (Math.abs(pos[i * 3 + 1]) > r) pos[i * 3 + 1] = -Math.sign(pos[i * 3 + 1]) * r
    }
    geo.attributes.position.needsUpdate = true
  }
}
// malam: cahaya ruangan dan matahari diredupkan, latar langit gelap
function malam(ctx, kuat = 0.35) {
  ctx.scene.environmentIntensity = kuat
  ctx.scene.traverse((o) => { if (o.isLight) o.intensity *= kuat + 0.15 })
}

/* ---------- potongan yang dipakai beberapa adegan ---------- */
const BUMI_TEX = () => kanvas(1024, 512, (c, w, h) => {
  const rnd = acak('bumi-angkasa')
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1C4E9E'); g.addColorStop(0.5, '#2C79D6'); g.addColorStop(1, '#1C4E9E')
  c.fillStyle = g; c.fillRect(0, 0, w, h)
  const benua = [[0.15, 0.32, 0.12, 0.13], [0.22, 0.62, 0.07, 0.17], [0.5, 0.3, 0.09, 0.1], [0.53, 0.58, 0.08, 0.16], [0.72, 0.33, 0.16, 0.12], [0.84, 0.68, 0.06, 0.06], [0.4, 0.9, 0.3, 0.05]]
  for (const [x, y, rx, ry] of benua) for (let k = 0; k < 26; k++) {
    c.fillStyle = k % 4 ? '#3E9E4A' : '#B08A4E'
    c.beginPath(); c.ellipse((x + (rnd() - 0.5) * rx * 1.4) * w, (y + (rnd() - 0.5) * ry * 1.4) * h, rx * w * (0.3 + rnd() * 0.4), ry * h * (0.3 + rnd() * 0.4), rnd() * 3, 0, TAU); c.fill()
  }
  c.fillStyle = '#F4F8FF'; c.fillRect(0, 0, w, h * 0.04); c.fillRect(0, h * 0.96, w, h * 0.04)
})
const AWAN_TEX = () => kanvas(1024, 512, (c, w, h) => {
  const rnd = acak('awan-bumi')
  for (let k = 0; k < 140; k++) { c.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.45})`; c.beginPath(); c.ellipse(rnd() * w, h * (0.1 + rnd() * 0.8), 10 + rnd() * 40, 3 + rnd() * 8, 0, 0, TAU); c.fill() }
})
function bumi(r = 3) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), new THREE.MeshStandardMaterial({ map: BUMI_TEX(), roughness: 0.75 }))
  const awan = new THREE.Mesh(new THREE.SphereGeometry(r * 1.015, 64, 48), new THREE.MeshStandardMaterial({ map: AWAN_TEX(), transparent: true, opacity: 0.55, depthWrite: false, roughness: 1 }))
  const atmos = new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, 64, 48), new THREE.MeshBasicMaterial({ color: '#6FB8FF', transparent: true, opacity: 0.18, blending: ADD, side: THREE.BackSide, depthWrite: false }))
  const g = grup(b, awan, atmos)
  g.rotation.x = 0.9; g.rotation.z = 0.3
  g.userData.tick = (t) => { b.rotation.y = t * 0.06; awan.rotation.y = t * 0.075 }
  return g
}
function marsBola(r = 1) {
  const tex = kanvas(512, 256, (c, w, h) => {
    const rnd = acak('mars'); c.fillStyle = '#C1552B'; c.fillRect(0, 0, w, h)
    for (let k = 0; k < 90; k++) { c.fillStyle = k % 3 ? 'rgba(120,40,20,.35)' : 'rgba(230,140,90,.35)'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 40, 3 + rnd() * 14, rnd() * 3, 0, TAU); c.fill() }
    c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(0, 0, w, h * 0.04)
  })
  return new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }))
}
// batu tak beraturan (meteor, meteorit, batu Mars)
function batu(r = 0.5, warna = '#6B5A4E', seed = 'batu') {
  const geo = new THREE.IcosahedronGeometry(r, 3), rnd = acak(seed), p = geo.attributes.position, v = new THREE.Vector3()
  const lubang = Array.from({ length: 6 }, () => new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize())
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = v.clone().normalize()
    let s = 1 + Math.sin(n.x * 5 + n.y * 3) * 0.08 + Math.sin(n.z * 7) * 0.06
    for (const l of lubang) s -= Math.max(0, n.dot(l) - 0.93) * 1.6
    v.copy(n).multiplyScalar(r * s); p.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, bahan(warna, { kasar: 0.95 })); m.castShadow = true
  return m
}
// tanah malam: bukit bergelombang + pohon cemara siluet
function tanahMalam({ warna = '#1F3A44', salju = false, pohon = 9, lebar = 8 } = {}) {
  const geo = new THREE.PlaneGeometry(lebar, lebar * 0.6, 60, 30); geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.sin(x * 0.9) * 0.12 + Math.sin(x * 2.1 + z) * 0.05 + Math.max(0, -z - 0.6) * 0.25) }
  geo.computeVertexNormals()
  const g = grup(new THREE.Mesh(geo, bahan(salju ? '#CFE0F2' : warna, { kasar: 1 })))
  g.children[0].receiveShadow = true
  const rnd = acak('pohon')
  for (let i = 0; i < pohon; i++) {
    const x = -lebar / 2 + 0.4 + rnd() * (lebar - 0.8), z = -lebar * 0.3 * 0.3 - rnd() * lebar * 0.18, s = 0.5 + rnd() * 0.6
    g.add(poros([x, Math.sin(x * 0.9) * 0.12, z], tabung(0.04 * s, 0.05 * s, 0.25 * s, bahan('#2A1C14'), [0, 0.12 * s, 0]), kerucut(0.32 * s, 0.6 * s, bahan('#0E2A2A', { kasar: 1 }), [0, 0.45 * s, 0]), kerucut(0.25 * s, 0.5 * s, bahan('#123333', { kasar: 1 }), [0, 0.7 * s, 0]), ...(salju ? [kerucut(0.12 * s, 0.2 * s, bahan('#F2F7FF'), [0, 0.88 * s, 0])] : [])))
  }
  return g
}
// gelombang sinyal: cincin yang bergerak dari a ke b sambil membesar dan memudar
function sinyal(a, b, warna = '#7DF9FF', n = 4, laju = 0.45, besar = [0.15, 0.6]) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), arah = B.clone().sub(A).normalize()
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), arah)
  const cincin = Array.from({ length: n }, () => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: warna, blending: ADD, transparent: true, depthWrite: false }))
    m.quaternion.copy(q)
    return m
  })
  const g = grup(...cincin)
  g.userData.tick = (t) => cincin.forEach((c, i) => {
    const u = (t * laju + i / n) % 1
    c.position.lerpVectors(A, B, u)
    c.scale.setScalar(besar[0] + (besar[1] - besar[0]) * u)
    c.material.opacity = Math.sin(u * Math.PI) * 0.9
  })
  return g
}
function semua(g, ...ticks) {
  const fs = []
  g.traverse((o) => { if (o !== g && o.userData.tick) fs.push(o.userData.tick) })
  const own = g.userData.tick
  g.userData.tick = (t, dt = 0) => { own?.(t, dt); fs.forEach((f) => f(t, dt)); ticks.forEach((f) => f(t, dt)) }
  return g
}

/* ---------- adegan ---------- */

// Aurora: tirai cahaya hijau-ungu yang bergelombang di langit kutub, di atas bukit bersalju
const AURORA_VS = `uniform float t; uniform float fase; varying vec2 vUv;
void main(){ vUv = uv; vec3 p = position;
  p.z += sin(p.x * 0.9 + t * 0.6 + fase) * 0.6 + sin(p.x * 2.3 - t * 0.9 + fase * 2.0) * 0.22;
  p.y += sin(p.x * 1.7 + t * 0.4) * 0.15 * uv.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`
const AURORA_FS = `uniform float t; uniform float fase; uniform vec3 bawah; uniform vec3 atas; varying vec2 vUv;
void main(){ float x = vUv.x, y = vUv.y;
  float garis = 0.55 + 0.45 * sin(x * 70.0 + sin(x * 9.0 + t * 1.3 + fase) * 4.0 + t * 0.8);
  float denyut = 0.65 + 0.35 * sin(x * 6.0 - t * 1.1 + fase);
  float a = smoothstep(0.0, 0.08, y) * pow(1.0 - y, 1.6) * garis * denyut * smoothstep(0.0, 0.12, x) * smoothstep(1.0, 0.88, x);
  vec3 c = mix(bawah, atas, smoothstep(0.25, 0.95, y));
  gl_FragColor = vec4(c * (1.2 + (1.0 - y)), a * 0.85); }`
function aurora() {
  const tirai = [['#3CFF9E', '#B36BFF', 0, [0, 1.6, -1.2], 7], ['#35E7FF', '#5CFF8A', 1.7, [0.4, 2.0, -2.2], 8], ['#7CFF6B', '#FF5FD2', 3.1, [-0.6, 1.8, -3.0], 9]].map(([b, a, fase, p, L]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.8, 160, 20), new THREE.ShaderMaterial({
      vertexShader: AURORA_VS, fragmentShader: AURORA_FS, transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide,
      uniforms: { t: { value: 0 }, fase: { value: fase }, bawah: { value: new THREE.Color(b) }, atas: { value: new THREE.Color(a) } },
    }))
    m.position.set(...p); m.rotation.x = 0.25
    return m
  })
  const g = grup(tanahMalam({ salju: true, pohon: 12 }), ...tirai)
  g.userData.tick = (t) => tirai.forEach((m) => { m.material.uniforms.t.value = t })
  return g
}

// bintang jatuh: beberapa garis cahaya melintas di langit malam, dilihat dari bukit
function bintangJatuh() {
  const meteor = Array.from({ length: 4 }, (_, i) => {
    const kepala = sinar('#FFFFFF', 1.3), cahaya = sinar('#9FD8FF', 3.0), jejak = ekor('#DDF2FF', 4.2, 0.5)
    const m = grup(jejak, cahaya, kepala)
    m.userData = { fase: i * 0.27, x0: -1.2 + i * 1.1, y0: 3.0 - (i % 2) * 0.45, z: -0.8 - i * 0.4 }
    return m
  })
  const g = grup(tanahMalam({ pohon: 10 }), ...meteor)
  g.userData.tick = (t) => meteor.forEach((m) => {
    const d = m.userData, u = (t * 0.32 + d.fase) % 1, terbang = smooth(0, 0.35, u)
    const arah = new THREE.Vector3(1, -0.55, 0).normalize()
    m.position.set(d.x0 - 2 + arah.x * terbang * 4.5, d.y0 + arah.y * terbang * 4.5, d.z)
    m.rotation.z = Math.atan2(arah.y, arah.x)
    const nyala = u < 0.35 ? Math.sin((u / 0.35) * Math.PI) : 0
    m.visible = nyala > 0.01
    m.children.forEach((c) => { c.material.opacity = nyala })
    m.children[0].scale.x = 0.3 + terbang * 0.9
  })
  return g
}

// meteorit: bola api jatuh menembus langit, menghantam tanah, lalu batunya tertinggal membara di kawah kecil
function meteorit() {
  const b = batu(0.32, '#4A3B33', 'meteorit')
  const api = semburan({ n: 70, umur: 0.8, besar: [0.6, 1.8] })
  const kilau = sinar('#FFD27A', 3)
  const kawah = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.6, 32), bahan('#2A2A2A', { kasar: 1 })); kawah.rotation.x = -Math.PI / 2; kawah.position.set(1.2, 0.03, 0.4)
  const bara = sinar('#FF7A2A', 0.9)
  const asap = semburan({ n: 30, warna: ['#8A8580', '#4E4A47', '#2A2725'], umur: 1.6, besar: [0.3, 1.2], jenis: 'awan', opacity: 0.7, tambah: THREE.NormalBlending })
  const kilat = sinar('#FFF3C4', 0.1)
  const g = grup(tanahMalam({ pohon: 8 }), kawah, b, kilau, api, bara, asap, kilat)
  const A = new THREE.Vector3(-2.6, 4.2, -1.2), B = new THREE.Vector3(1.2, 0.2, 0.4)
  g.userData.tick = (t, dt) => {
    const u = (t * 0.3) % 1, jatuh = Math.min(1, u / 0.45)
    if (u < 0.45) {
      b.position.lerpVectors(A, B, jatuh * jatuh); b.rotation.x += dt * 6; b.rotation.z += dt * 4
      kilau.position.copy(b.position); kilau.material.opacity = 1; kilau.scale.setScalar(2 + jatuh * 1.5)
      api.userData.pancar(dt, b.position, 90, [-1.4, 1.2, -0.3])
    } else { api.userData.pancar(dt, b.position, 0); kilau.material.opacity = 0; b.position.copy(B).setY(0.16) }
    const sesudah = u >= 0.45 ? (u - 0.45) / 0.55 : 0
    kilat.position.copy(B); kilat.scale.setScalar(u >= 0.45 ? 0.2 + smooth(0, 0.08, sesudah) * 3.5 : 0.01); kilat.material.opacity = u >= 0.45 ? 1 - smooth(0.04, 0.25, sesudah) : 0
    kawah.visible = u >= 0.45
    bara.position.set(B.x, 0.25, B.z); bara.material.opacity = u >= 0.45 ? (1 - sesudah * 0.6) * (0.8 + Math.sin(t * 9) * 0.2) : 0
    asap.userData.pancar(dt, new THREE.Vector3(B.x, 0.35, B.z), u >= 0.45 && sesudah < 0.6 ? 20 : 0, [0.05, 0.5, 0])
  }
  return g
}

// nebula: awan gas berwarna yang berpendar di ruang gelap, dengan bintang muda di dalamnya
function nebula() {
  const rnd = acak('nebula'), warna = ['#FF4FA0', '#B055FF', '#4F7BFF', '#3FE0E8', '#FF8A5C']
  const awan = Array.from({ length: 170 }, (_, i) => {
    const a = rnd() * TAU, r = Math.pow(rnd(), 0.6) * 2.4, lengan = Math.sin(a * 2 + r * 1.5)
    const s = sinar(warna[i % warna.length], 0.8 + rnd() * 1.5, 'awan', 0.1 + rnd() * 0.12)
    s.position.set(Math.cos(a) * r * 1.3, Math.sin(a) * r * 0.75 + lengan * 0.3, (rnd() - 0.5) * 1.4)
    s.userData = { p: s.position.clone(), f: rnd() * TAU, o: s.material.opacity }
    return s
  })
  const bintang = Array.from({ length: 26 }, () => { const s = sinar(rnd() < 0.3 ? '#BFD8FF' : '#FFFFFF', 0.12 + rnd() * 0.3); s.position.set((rnd() - 0.5) * 5, (rnd() - 0.5) * 3, (rnd() - 0.5) * 1.5); s.userData = { f: rnd() * TAU }; return s })
  const inti = sinar('#FFE6F4', 1.2, 'sinar', 0.6)
  const g = grup(...awan, ...bintang, inti)
  g.userData.tick = (t) => {
    g.rotation.z = Math.sin(t * 0.08) * 0.1; g.rotation.y = Math.sin(t * 0.05) * 0.25
    awan.forEach((s) => { s.position.copy(s.userData.p).multiplyScalar(1 + Math.sin(t * 0.4 + s.userData.f) * 0.04); s.material.opacity = s.userData.o * (0.8 + Math.sin(t * 0.7 + s.userData.f) * 0.2) })
    bintang.forEach((s) => { s.material.opacity = 0.6 + Math.sin(t * 3 + s.userData.f) * 0.4 })
  }
  return g
}

// satelit buatan: badan berlapis emas, panel surya biru, antena; mengelilingi Bumi yang terlihat sebagian di bawah
function panelSurya(w = 1.2, h = 0.4) {
  const tex = kanvas(256, 96, (c, W, H) => { c.fillStyle = '#16307A'; c.fillRect(0, 0, W, H); c.strokeStyle = '#7FA3E8'; c.lineWidth = 2; for (let x = 0; x <= W; x += W / 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke() } for (let y = 0; y <= H; y += H / 3) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke() } })
  return new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, h), [bahan('#C9CED6'), bahan('#C9CED6'), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.6 }), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.6 }), bahan('#C9CED6'), bahan('#C9CED6')])
}
function satelitModel(s = 1) {
  const emas = bahan('#D9A93A', { logam: 0.9, kasar: 0.3 })
  const g = grup(kotak(0.36, 0.36, 0.5, emas, [0, 0, 0], null, 0.03), tabung(0.05, 0.05, 0.9, bahan('#9AA3AE', { logam: 0.7 }), [0, 0, 0], [0, 0, Math.PI / 2], 8),
    poros([0.85, 0, 0], panelSurya()), poros([-0.85, 0, 0], panelSurya()),
    putar([[0.001, 0], [0.12, 0.02], [0.2, 0.07], [0.24, 0.12]], bahan('#F2F4F7', { kasar: 0.4 }), [0, 0.18, 0.12], 24), tabung(0.008, 0.008, 0.2, bahan('#555A63'), [0, 0.3, 0.12]),
    sinar('#FF4040', 0.12))
  g.children.at(-1).position.set(0, 0.2, -0.26)
  g.children.at(-3).rotation.x = -0.6
  g.scale.setScalar(s)
  return g
}
function satelit() {
  const b = bumi(3); b.position.set(0, -3.3, 0)
  const sat = satelitModel(0.75), orbit = grup(sat)
  orbit.position.copy(b.position); orbit.rotation.z = 0.2; orbit.rotation.x = -0.95
  const jalur = new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.006, 6, 160), new THREE.MeshBasicMaterial({ color: '#9FD8FF', transparent: true, opacity: 0.35 }))
  jalur.rotation.x = Math.PI / 2; orbit.add(jalur)
  const kedip = sat.children.at(-1)
  const g = grup(b, orbit)
  g.userData.tick = (t) => {
    const a = t * 0.3 + 4.0
    sat.position.set(Math.cos(a) * 3.9, 0, -Math.sin(a) * 3.9); sat.rotation.y = a + Math.PI / 2
    kedip.material.opacity = Math.sin(t * 6) > 0.4 ? 1 : 0.1
  }
  return g
}

// Bima Sakti: galaksi spiral dari ribuan bintang yang berputar; kamera ikut terbang mengelilinginya
function bimaSakti() {
  const n = 14000, rnd = acak('galaksi'), pos = new Float32Array(n * 3), col = new Float32Array(n * 3)
  const inti = new THREE.Color('#FFE2A8'), lengan = [new THREE.Color('#7FB2FF'), new THREE.Color('#C493FF'), new THREE.Color('#FF9FD0')], c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const r = Math.pow(rnd(), 0.75) * 3, l = i % 2, sudut = l * Math.PI + r * 1.65 + (rnd() - 0.5) * (0.5 + r * 0.12)
    const tebalnya = (1 - r / 3) * 0.28 + 0.03
    pos.set([Math.cos(sudut) * r + (rnd() - 0.5) * 0.18, (rnd() - 0.5) * tebalnya, Math.sin(sudut) * r + (rnd() - 0.5) * 0.18], i * 3)
    c.copy(inti).lerp(lengan[i % 3], smooth(0.2, 1.8, r)).multiplyScalar(0.35 + rnd() * 0.45)
    col.set([c.r, c.g, c.b], i * 3)
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const titik = new THREE.Points(geo, new THREE.PointsMaterial({ map: tekstur('titik'), size: 0.035, vertexColors: true, transparent: true, depthWrite: false, blending: ADD }))
  const debu = Array.from({ length: 40 }, (_, i) => { const r = 0.6 + rnd() * 2.2, a = (i % 2) * Math.PI + r * 1.65; const s = sinar(i % 3 ? '#6E8CFF' : '#FF7FC0', 0.8 + rnd() * 0.8, 'awan', 0.05); s.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); return s })
  const pusat = grup(titik, ...debu, sinar('#FFE7B5', 1.6, 'sinar', 0.8), sinar('#FFFFFF', 0.5))
  pusat.rotation.x = 0.35
  const g = grup(pusat)
  g.userData.tick = (t) => { pusat.rotation.y = t * 0.06 }
  return g
}

// meteor: batu yang melesat dengan jejak api; komet: inti es dengan koma bercahaya dan dua ekor
function meteorAdegan() {
  const b = batu(0.45, '#5A4A40', 'meteor')
  const api = semburan({ n: 90, umur: 0.9, besar: [0.4, 1.3], sebar: 0.3, opacity: 0.55 })
  const panas = sinar('#FFB347', 1.8, 'sinar', 0.7), inti = sinar('#FFF1C2', 0.9, 'sinar', 0.7)
  const jejak = ekor('#FF8A3D', 4.5, 0.9); jejak.position.set(-0.1, 0, 0)
  const g = grup(jejak, api, b, panas, inti)
  g.userData.tick = (t, dt) => {
    b.rotation.x += dt * 1.6; b.rotation.y += dt * 0.9
    const goyang = Math.sin(t * 2) * 0.08
    b.position.y = goyang; panas.position.y = goyang; inti.position.y = goyang; jejak.position.y = goyang
    panas.scale.setScalar(1.7 + Math.sin(t * 20) * 0.15)
    api.userData.pancar(dt, new THREE.Vector3(-0.25, goyang, 0), 110, [-3.2, 0, 0])
  }
  return g
}
function komet() {
  const nukleus = batu(0.28, '#B9C6D3', 'komet')
  const koma = sinar('#BFF3FF', 1.8), koma2 = sinar('#FFFFFF', 0.7)
  const ion = ekor('#5FD3FF', 6, 0.7); ion.rotation.z = 0.02
  const debu = ekor('#FFE3A8', 4.5, 1.2); debu.rotation.z = -0.16
  const partikel = semburan({ n: 80, warna: ['#FFFFFF', '#9FE8FF', '#3F7BFF', '#1A2A6A'], umur: 1.6, besar: [0.15, 0.6], sebar: 0.25 })
  const g = grup(debu, ion, partikel, nukleus, koma, koma2)
  g.rotation.z = 0.12
  g.userData.tick = (t, dt) => {
    nukleus.rotation.y += dt * 0.5
    koma.scale.setScalar(1.7 + Math.sin(t * 2.5) * 0.15)
    ion.material.opacity = 0.8 + Math.sin(t * 3) * 0.2
    partikel.userData.pancar(dt, new THREE.Vector3(-0.1, 0, 0), 45, [-2.2, 0.2, 0])
  }
  return g
}

// antena parabola di tanah: piringan menyapu langit, memancarkan sinyal ke satelit dan menerima balasannya
function parabola() {
  const putih = bahan('#F2F4F7', { kasar: 0.35, sisi: true })
  const piring = putar([[0.001, 0], [0.25, 0.02], [0.5, 0.08], [0.75, 0.18], [0.95, 0.3]], putih, [0, 0, 0], 48)
  const lengan = [0, 1, 2].map((i) => { const a = (i / 3) * TAU; return pipa([[Math.cos(a) * 0.9, 0.29, Math.sin(a) * 0.9], [Math.cos(a) * 0.3, 0.7, Math.sin(a) * 0.3], [0, 0.95, 0]], 0.015, bahan('#9AA3AE')) })
  const penerima = grup(tabung(0.05, 0.07, 0.15, bahan('#555A63'), [0, 1.0, 0]), sinar('#7DF9FF', 0.3))
  penerima.children[1].position.y = 1.02
  const kepala = grup(piring, ...lengan, penerima)
  const engsel = poros([0, 1.45, 0], kepala); engsel.rotation.z = -0.55
  const putaran = grup(tabung(0.12, 0.16, 1.4, bahan('#C9CED6', { logam: 0.4 }), [0, 0.7, 0]), kotak(0.4, 0.25, 0.3, bahan('#9AA3AE'), [0, 1.35, 0], null, 0.04), engsel)
  const tanah = tabung(2.4, 2.4, 0.08, bahan('#5C8A4A', { kasar: 1 }), [0, -0.04, 0], null, 48)
  const alas = tabung(0.5, 0.6, 0.12, bahan('#B8BCC4'), [0, 0.06, 0])
  const sat = satelitModel(0.35)
  const sasaran = [2.6, 4.8, -0.6]
  sat.position.set(...sasaran)
  const kirim = sinyal([0.55, 2.1, 0], sasaran, '#7DF9FF', 4, 0.5, [0.2, 0.7])
  const terima = sinyal(sasaran, [0.55, 2.1, 0], '#FFD84D', 3, 0.42, [0.6, 0.2])
  const g = grup(tanah, alas, putaran, sat, kirim, terima)
  g.userData.tick = (t) => {
    putaran.rotation.y = Math.sin(t * 0.25) * 0.12 - 0.02
    penerima.children[1].material.opacity = 0.6 + Math.sin(t * 8) * 0.4
    sat.rotation.y = t * 0.3
  }
  return g
}

// stasiun luar angkasa: modul-modul, rangka, empat sayap panel surya besar; berputar pelan di atas Bumi, bertukar sinyal
function stasiun() {
  const putih = bahan('#E9ECF0', { kasar: 0.4, logam: 0.2 })
  const modul = grup(
    tabung(0.22, 0.22, 1.3, putih, [0, 0, 0], [0, 0, Math.PI / 2], 24), tabung(0.18, 0.18, 0.8, putih, [0, 0, 0.6], [Math.PI / 2, 0, 0], 24),
    tabung(0.2, 0.2, 0.7, bahan('#D9A93A', { logam: 0.8, kasar: 0.3 }), [-0.95, 0, 0], [0, 0, Math.PI / 2], 24), tabung(0.18, 0.18, 0.6, putih, [0.95, 0, 0], [0, 0, Math.PI / 2], 24),
    kotak(3.6, 0.08, 0.1, bahan('#9AA3AE', { logam: 0.6 }), [0, 0.32, 0], null, 0), tabung(0.03, 0.03, 0.32, bahan('#9AA3AE'), [0, 0.16, 0]),
  )
  const sayap = [-1.5, -0.9, 0.9, 1.5].flatMap((x) => [1, -1].map((s) => { const p = panelSurya(0.42, 1.4); p.position.set(x, 0.32, s * 0.85); return p }))
  const radiator = [-0.3, 0.3].map((x) => kotak(0.4, 0.02, 0.6, bahan('#F7F8FA'), [x, 0.32, -0.45], [0.3, 0, 0], 0))
  const antena = putar([[0.001, 0], [0.1, 0.02], [0.18, 0.07]], bahan('#F2F4F7', { sisi: true }), [0.2, -0.32, 0.2], 24)
  antena.rotation.x = Math.PI
  const iss = grup(modul, ...sayap, ...radiator, antena)
  iss.position.y = 1.4
  const b = bumi(3.2); b.position.set(0, -2.9, -0.4)
  const kirim = sinyal([0.2, 1.0, 0.2], [0.6, 0.25, 0.5], '#7DF9FF', 3, 0.55, [0.12, 0.45])
  const terima = sinyal([-0.6, 0.3, 0.6], [-0.2, 1.0, 0.2], '#FFD84D', 3, 0.5, [0.45, 0.12])
  const g = grup(b, iss, kirim, terima)
  g.userData.tick = (t) => { iss.rotation.y = Math.sin(t * 0.18) * 0.5; iss.position.y = 1.4 + Math.sin(t * 0.7) * 0.05 }
  return g
}

// observatorium: gedung berkubah di bukit malam; kubah berputar dan celahnya terbuka, teleskop menengadah ke bintang
function observatorium() {
  const putih = bahan('#EEF1F5', { kasar: 0.45 })
  const kubah = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0.25, TAU - 0.5, 0, Math.PI / 2), bahan('#D7DDE6', { kasar: 0.3, logam: 0.5, sisi: true }))
  kubah.castShadow = true; kubah.rotation.y = Math.PI / 2 // celah kubah menghadap depan (+z)
  const pintuCelah = new THREE.Mesh(new THREE.SphereGeometry(0.97, 24, 12, Math.PI / 2 - 0.27, 0.54, 0, Math.PI / 2), bahan('#141A2A', { sisi: true }))
  const teleskop = poros([0, 0.15, 0], tabung(0.16, 0.2, 2.0, bahan('#3A4252', { logam: 0.5, kasar: 0.35 }), [0, 0.9, 0]), tabung(0.21, 0.21, 0.1, bahan('#D9A93A', { logam: 0.8 }), [0, 1.9, 0]), sinar('#BFE6FF', 0.35))
  teleskop.children[2].position.y = 1.97
  teleskop.rotation.z = 0
  teleskop.rotation.x = 0.55
  const atas = grup(kubah, pintuCelah, teleskop)
  atas.position.y = 1.2
  const gedung = grup(tabung(1.05, 1.1, 1.2, putih, [0, 0.6, 0], null, 48), tabung(1.12, 1.12, 0.06, bahan('#9AA3AE'), [0, 1.2, 0], null, 48), kotak(0.4, 0.7, 0.06, bahan('#3A4252'), [0, 0.35, 1.06], null, 0.02),
    ...[-0.6, 0.6].map((x) => kotak(0.18, 0.18, 0.04, unik('#FFD27A', { sinar: '#FFB347', kuat: 1.2 }), [x, 0.7, Math.sqrt(1.1 - x * x) * 0.99], [0, Math.asin(x / 1.05), 0], 0.02)))
  const bukit = tanahMalam({ pohon: 9, warna: '#21404A' })
  const g = grup(bukit, gedung, atas)
  g.userData.tick = (t) => {
    atas.rotation.y = t * 0.35
    teleskop.rotation.x = 0.6 + Math.sin(t * 0.6) * 0.12
    teleskop.children[2].material.opacity = 0.5 + Math.sin(t * 4) * 0.4
  }
  return g
}

// modul pendarat di Mars: roket turun perlahan dengan semburan api ke landasan di samping modul, debu beterbangan
function modulPendarat() {
  const emas = bahan('#D9A93A', { logam: 0.9, kasar: 0.3 })
  const tanah = new THREE.Mesh((() => { const geo = new THREE.PlaneGeometry(9, 6, 70, 40); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, rnd = acak('mars-tanah'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.sin(x * 1.3) * 0.05 + Math.sin(z * 2 + x) * 0.04 + Math.max(0, -z - 1.6) * 0.35 + rnd() * 0.015) } geo.computeVertexNormals(); return geo })(), bahan('#B5532C', { kasar: 1 }))
  tanah.receiveShadow = true
  const rnd = acak('batu-mars')
  const batuan = Array.from({ length: 14 }, (_, i) => { const b = batu(0.08 + rnd() * 0.14, '#7A3A22', 'bm' + i); b.position.set((rnd() - 0.5) * 7, 0.03, (rnd() - 0.5) * 3); return b })
  const kaki = [0, 1, 2, 3].map((i) => { const a = (i / 4) * TAU + Math.PI / 4; return grup(pipa([[Math.cos(a) * 0.3, 0.55, Math.sin(a) * 0.3], [Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62]], 0.025, bahan('#C9CED6', { logam: 0.6 })), tabung(0.1, 0.12, 0.03, bahan('#C9CED6'), [Math.cos(a) * 0.62, 0.02, Math.sin(a) * 0.62])) })
  const pendarat = grup(tabung(0.42, 0.42, 0.42, emas, [0, 0.72, 0], null, 8), tabung(0.3, 0.42, 0.18, bahan('#E9ECF0'), [0, 1.02, 0], null, 8), ...kaki,
    putar([[0.001, 0], [0.12, 0.02], [0.2, 0.07]], bahan('#F2F4F7', { sisi: true }), [0.1, 1.2, 0], 24), poros([0.55, 0.8, 0], panelSurya(0.5, 0.3)))
  pendarat.position.set(-1.3, 0, 0.1)
  const landasan = grup(new THREE.Mesh(new THREE.CircleGeometry(0.75, 40), bahan('#6E6A66', { kasar: 0.9 })), new THREE.Mesh(new THREE.RingGeometry(0.62, 0.7, 40), bahan('#FFD84D', { sinar: '#FFD84D', kuat: 0.4 })))
  landasan.children.forEach((m) => { m.rotation.x = -Math.PI / 2 }); landasan.position.set(1.1, 0.02, 0.2)
  const merah = bahan('#E8403A', { kasar: 0.35 })
  const roket = grup(putar([[0.001, 0], [0.3, 0.05], [0.34, 0.6], [0.3, 1.3], [0.18, 1.75], [0.001, 2.0]], bahan('#F2F4F7', { kasar: 0.3, logam: 0.15 }), [0, 0.25, 0], 36),
    ...[0, 1, 2].map((i) => { const a = (i / 3) * TAU; return kotak(0.06, 0.5, 0.3, merah, [Math.cos(a) * 0.36, 0.4, Math.sin(a) * 0.36], [0, -a, 0], 0.02) }),
    ...[0, 1, 2].map((i) => { const a = (i / 3) * TAU + 0.5; return pipa([[Math.cos(a) * 0.3, 0.45, Math.sin(a) * 0.3], [Math.cos(a) * 0.5, 0.02, Math.sin(a) * 0.5]], 0.02, bahan('#9AA3AE')) }),
    bola(0.1, bahan('#BFE6FF', { kaca: 0.6 }), [0, 1.45, 0.3]))
  const api = semburan({ n: 50, umur: 0.35, besar: [0.25, 0.7] })
  const nyala = sinar('#FFB347', 1.2)
  const debu = semburan({ n: 60, warna: ['#E9A27A', '#B5653F', '#6E3A24'], umur: 1.2, besar: [0.3, 1.1], sebar: 0.4, jenis: 'awan', opacity: 0.7, tambah: THREE.NormalBlending })
  const g = grup(tanah, ...batuan, pendarat, landasan, roket, api, nyala, debu)
  g.userData.tick = (t, dt) => {
    const u = (t * 0.14) % 1, turun = smooth(0, 0.72, u), di = u > 0.72
    const y = (1 - turun) * 3.2
    roket.position.set(1.1, y, 0.2); roket.rotation.z = (1 - turun) * 0.08 * Math.sin(t * 2)
    const dorong = di ? 0 : 1 - smooth(0.6, 0.72, u) * 0.6
    nyala.position.set(1.1, y + 0.1, 0.2); nyala.material.opacity = dorong; nyala.scale.setScalar(0.9 + Math.sin(t * 28) * 0.15)
    api.userData.pancar(dt, new THREE.Vector3(1.1, y + 0.15, 0.2), dorong ? 90 : 0, [0, -2.2, 0])
    debu.userData.pancar(dt, new THREE.Vector3(1.1, 0.1, 0.2), y < 1.2 && dorong ? 50 : 0, [0, 0.25, 0])
  }
  return g
}

// piring terbang: piringan logam berputar dengan lampu warna-warni, sinar cahaya ke tanah menjemput alien kecil
function piringTerbang() {
  const logam = bahan('#B9C2CC', { logam: 0.85, kasar: 0.25 })
  const badan = putar([[0.001, -0.25], [0.5, -0.22], [1.05, -0.05], [1.2, 0], [1.05, 0.08], [0.6, 0.18], [0.001, 0.2]], logam, [0, 0, 0], 64)
  const kubah = new THREE.Mesh(new THREE.SphereGeometry(0.48, 32, 16, 0, TAU, 0, Math.PI / 2), bahan('#AEE9FF', { kaca: 0.35 }))
  kubah.position.y = 0.16
  const alienPilot = grup(bola(0.17, bahan('#6EDC6A', { kasar: 0.5 }), [0, 0.32, 0], [1, 1.15, 1]), ...[1, -1].map((s) => bola(0.05, bahan('#111111', { kasar: 0.1 }), [0.13, 0.36, s * 0.06], [0.6, 1.3, 1])), ...[1, -1].map((s) => pipa([[0, 0.45, s * 0.05], [0, 0.56, s * 0.1]], 0.012, bahan('#6EDC6A'))))
  const lampu = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU, w = ['#FF4F4F', '#FFD84D', '#4FC3FF', '#7CFF6B'][i % 4]; const l = bola(0.06, unik(w, { sinar: w, kuat: 1.5 }), [Math.cos(a) * 1.12, 0.02, Math.sin(a) * 1.12]); return l })
  const bawah = sinar('#9FFFE0', 0.9); bawah.position.y = -0.3
  const ufo = grup(badan, kubah, alienPilot, ...lampu, bawah)
  ufo.position.y = 2.6
  const tinggi = 2.35
  const berkas = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.0, tinggi, 40, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float t; varying vec2 vUv; void main(){ float a = (0.25 + 0.75 * vUv.y) * (0.55 + 0.25 * sin(vUv.y * 30.0 - t * 6.0)); gl_FragColor = vec4(vec3(0.55, 1.0, 0.85) * a, a * 0.5); }',
  }))
  berkas.position.y = tinggi / 2 + 0.05
  const lingkar = new THREE.Mesh(new THREE.CircleGeometry(1.0, 40), new THREE.MeshBasicMaterial({ color: '#9FFFE0', transparent: true, opacity: 0.35, blending: ADD, depthWrite: false }))
  lingkar.rotation.x = -Math.PI / 2; lingkar.position.y = 0.04
  const percik = semburan({ n: 50, warna: ['#FFFFFF', '#BFFFEF', '#5FE8C0'], umur: 1.6, besar: [0.06, 0.16], sebar: 1.2, jenis: 'titik' })
  const alien = grup(kapsul0(), bola(0.13, bahan('#6EDC6A', { kasar: 0.5 }), [0, 0.42, 0], [1, 1.15, 1]), ...[1, -1].map((s) => bola(0.04, bahan('#111111', { kasar: 0.1 }), [0.1, 0.45, s * 0.05], [0.6, 1.3, 1])))
  const tanah = tabung(2.6, 2.6, 0.08, bahan('#2F5A3A', { kasar: 1 }), [0, -0.04, 0], null, 48)
  const g = grup(tanah, lingkar, berkas, percik, alien, ufo)
  g.userData.tick = (t, dt) => {
    badan.rotation.y = t * 1.6; ufo.position.y = 2.6 + Math.sin(t * 1.3) * 0.08; ufo.rotation.z = Math.sin(t * 0.9) * 0.05
    lampu.forEach((l, i) => { l.material.emissiveIntensity = Math.sin(t * 6 - i * 0.9) > 0 ? 2 : 0.15; l.position.set(Math.cos(i / 14 * TAU + t * 1.6) * 1.12, 0.02, Math.sin(i / 14 * TAU + t * 1.6) * 1.12) })
    berkas.material.uniforms.t.value = t
    percik.userData.pancar(dt, new THREE.Vector3(0, 0.1, 0), 30, [0, 1.2, 0])
    const u = (t * 0.16) % 1
    alien.position.y = 0.02 + smooth(0.15, 0.9, u) * 2.2; alien.rotation.y = t * 1.2
    alien.scale.setScalar(1 - smooth(0.75, 0.92, u))
  }
  return g
}
function kapsul0() { return tabung(0.1, 0.13, 0.32, bahan('#6EDC6A', { kasar: 0.5 }), [0, 0.16, 0]) }

/* ---------- revisi 4: roket, astronot (dalam kabin), wahana antariksa, teleskop ---------- */

// tekstur bola berkawah (Bulan) dan bola bergaris (Jupiter, Saturnus, Uranus, Neptunus)
function bulanBola(r = 1) {
  const tex = kanvas(512, 256, (c, w, h) => {
    const rnd = acak('bulan-tekstur'); c.fillStyle = '#BEBAB3'; c.fillRect(0, 0, w, h)
    for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(110,105,100,.35)'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 50, 12 + rnd() * 30, rnd() * 3, 0, TAU); c.fill() }
    for (let k = 0; k < 70; k++) {
      const x = rnd() * w, y = rnd() * h, s = 3 + rnd() * 12
      c.fillStyle = 'rgba(90,86,80,.55)'; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill()
      c.strokeStyle = 'rgba(240,236,228,.6)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x - 1, y - 1, s, Math.PI * 0.9, Math.PI * 1.8); c.stroke()
    }
  })
  return new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }))
}
function planetGaris(r, garis, { bintik, cincin, miring = 0 } = {}) {
  const tex = kanvas(512, 256, (c, w, h) => {
    const rnd = acak('garis' + garis[0])
    garis.forEach((g, i) => { c.fillStyle = g; c.fillRect(0, (i / garis.length) * h, w, h / garis.length + 1) })
    for (let k = 0; k < 60; k++) { c.fillStyle = `rgba(255,255,255,${0.05 + rnd() * 0.08})`; c.fillRect(0, rnd() * h, w, 1 + rnd() * 3) }
    if (bintik) { c.fillStyle = bintik; c.beginPath(); c.ellipse(w * 0.6, h * 0.62, 34, 16, 0, 0, TAU); c.fill() }
  })
  const bola0 = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }))
  const g = grup(bola0)
  if (cincin) {
    const geo = new THREE.RingGeometry(r * 1.35, r * 2.2, 96)
    const ct = kanvas(256, 8, (c, w) => { for (let x = 0; x < w; x++) { const a = 0.5 + 0.48 * Math.abs(Math.sin(x * 0.09) * Math.sin(x * 0.023)) - (x > 150 && x < 162 ? 0.4 : 0); c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(x, 0, 1, 8) } })
    const uv = geo.attributes.uv, p = geo.attributes.position
    for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (d - r * 1.35) / (r * 0.85), 0.5) }
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: ct, color: cincin, emissive: cincin, emissiveMap: ct, emissiveIntensity: 0.6, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 }))
    m.rotation.x = -Math.PI / 2 + 0.35
    g.add(m)
  }
  g.rotation.z = miring
  g.userData.tick = (t) => { bola0.rotation.y = t * 0.25 }
  return g
}

// badan roket tegak (alas di y = 0): putih, hidung dan sirip merah, jendela bulat, nosel
function badanRoket() {
  const putih = bahan('#F4F5F7', { kasar: 0.3, logam: 0.15 }), merah = bahan('#E8403A', { kasar: 0.35 })
  const badan = putar([[0.001, 0.25], [0.32, 0.27], [0.36, 0.8], [0.36, 2.0], [0.3, 2.45], [0.001, 2.5]], putih, [0, 0, 0], 40)
  const hidung = putar([[0.3, 2.45], [0.2, 2.8], [0.08, 3.05], [0.001, 3.12]], merah, [0, 0, 0], 40)
  const sirip = [0, 1, 2, 3].map((i) => { const a = (i / 4) * TAU + Math.PI / 4; const s = kotak(0.06, 0.75, 0.42, merah, [0, 0, 0], null, 0.02); const p = poros([Math.cos(a) * 0.5, 0.6, Math.sin(a) * 0.5], s); p.rotation.y = -a; return p })
  const jendela = grup(tabung(0.15, 0.15, 0.06, bahan('#9AA3AE', { logam: 0.8 }), [0, 0, 0], [Math.PI / 2, 0, 0]), bola(0.12, bahan('#7FD3FF', { kaca: 0.5 }), [0, 0, 0.02], [1, 1, 0.4]))
  jendela.position.set(0, 1.85, 0.35)
  const garis = tabung(0.365, 0.365, 0.1, merah, [0, 1.35, 0], null, 40)
  const nosel = putar([[0.14, 0.25], [0.2, 0.12], [0.26, 0]], bahan('#5A616C', { logam: 0.8, kasar: 0.3 }), [0, 0, 0], 32)
  return grup(badan, hidung, ...sirip, jendela, garis, nosel)
}
// api roket: lidah api (kerucut bersinar) + bola cahaya; skala diatur dari luar
function lidahApi() {
  const gradasi = (stops) => kanvas(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach(([o, w2]) => g.addColorStop(o, w2)); c.fillStyle = g; c.fillRect(0, 0, w, h) })
  const tLuar = gradasi([[0, 'rgba(255,214,90,1)'], [0.3, 'rgba(255,140,40,.95)'], [0.7, 'rgba(240,70,30,.55)'], [1, 'rgba(200,40,20,0)']])
  const tDalam = gradasi([[0, 'rgba(255,255,240,1)'], [0.4, 'rgba(255,236,150,.9)'], [1, 'rgba(255,190,80,0)']])
  const kerucutApi = (r, h, tex) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 24, 1, true), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = Math.PI; m.position.y = -h / 2; return m }
  const luar = kerucutApi(0.27, 1.3, tLuar), dalam = kerucutApi(0.13, 0.7, tDalam)
  dalam.renderOrder = 2
  const cahaya = sinar('#FFB347', 1.4, 'sinar', 0.8)
  return grup(luar, dalam, cahaya)
}

// Roket dan pesawat ulang-alik: meluncur dari landasan, asap mengepul, lalu terbang menembus awan sampai langit gelap
// dan berbintang. Kamera ikut naik bersama kendaraannya (lihat resepLuncur), jadi tanah menjauh dan awan lewat ke bawah.
// Kendaraan menyimpan daftar nosel di userData.nosel: { pos, skala, pendorong? } (pendorong = roket pendorong yang lepas di udara).
const ROKET_SIKLUS = 12
function roketTegak() {
  const r = badanRoket()
  r.userData.nosel = [{ pos: new THREE.Vector3(0, 0, 0), skala: 1 }]
  return r
}
// pesawat ulang-alik: tangki oranye besar, dua roket pendorong putih di kiri-kanan, pesawat bersayap menempel di sisi tangki
function ulangAlik() {
  const putih = bahan('#F4F5F7', { kasar: 0.35, logam: 0.1 }), hitam = bahan('#22262E', { kasar: 0.6 }), oranye = bahan('#D9772E', { kasar: 0.7 })
  const tangki = grup(putar([[0.001, 0], [0.4, 0.02], [0.42, 0.2], [0.42, 2.6], [0.36, 3.0], [0.2, 3.3], [0.001, 3.42]], oranye, [0, 0.35, 0], 40),
    ...[0.9, 1.7, 2.5].map((y) => tabung(0.425, 0.425, 0.03, bahan('#B85E22'), [0, 0.35 + y, 0], null, 40)))
  const pendorong = [1, -1].map((s) => {
    const b = grup(putar([[0.001, 0.1], [0.17, 0.12], [0.17, 2.6], [0.12, 2.85], [0.001, 2.95]], putih, [0, 0.25, 0], 28),
      ...[0.6, 1.4, 2.2].map((y) => tabung(0.175, 0.175, 0.04, bahan('#C9CED6'), [0, 0.25 + y, 0], null, 28)),
      putar([[0.1, 0.12], [0.15, 0.02], [0.2, -0.1]], bahan('#5A616C', { logam: 0.8 }), [0, 0.25, 0], 24))
    b.position.set(0, 0, s * 0.62)
    return b
  })
  // pesawat (orbiter) di sisi +x tangki: badan memanjang ke atas, hidung hitam, sayap delta, ekor tegak
  const sayap = new THREE.Shape(); sayap.moveTo(0, 0); sayap.lineTo(0, 1.25); sayap.lineTo(0.95, 0.15); sayap.lineTo(0.95, 0); sayap.lineTo(0, 0)
  const sayapGeo = new THREE.ExtrudeGeometry(sayap, { depth: 0.05, bevelEnabled: false })
  const sayapM = [1, -1].map((s) => { const m = new THREE.Mesh(sayapGeo, putih); m.rotation.set(0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0); m.position.set(0.05, 0.4, s * 0.12); m.castShadow = true; return m })
  const ekor = new THREE.Shape(); ekor.moveTo(0, 0); ekor.lineTo(0, 0.55); ekor.lineTo(0.5, 0.05); ekor.lineTo(0.5, 0)
  const ekorM = new THREE.Mesh(new THREE.ExtrudeGeometry(ekor, { depth: 0.04, bevelEnabled: false }), putih); ekorM.rotation.set(Math.PI / 2, -Math.PI / 2, 0); ekorM.position.set(0.3, 0.55, -0.02)
  const orbiter = grup(
    putar([[0.001, 0.25], [0.26, 0.3], [0.28, 2.1], [0.22, 2.45], [0.12, 2.62], [0.001, 2.68]], putih, [0, 0, 0], 32),
    putar([[0.16, 2.48], [0.1, 2.6], [0.001, 2.68]], hitam, [0, 0, 0], 32),
    kotak(0.06, 1.9, 0.36, hitam, [-0.25, 1.3, 0], null, 0.02), // perut hitam menempel ke tangki
    ...sayapM, ekorM,
    ...[[0.08, 0.2], [0.08, -0.2], [-0.05, 0]].map(([z, x]) => putar([[0.05, 0.25], [0.08, 0.15], [0.1, 0.05]], bahan('#5A616C', { logam: 0.8 }), [x * 0.5, 0, z], 16)),
    bola(0.05, bahan('#3A4252', { kaca: 0.6 }), [0.15, 2.35, 0.12]), bola(0.05, bahan('#3A4252', { kaca: 0.6 }), [0.15, 2.35, -0.12]),
  )
  orbiter.position.set(0.7, 0.35, 0)
  // diputar sedikit supaya dari kamera sayap dan tangkinya sama-sama terlihat
  const PUTAR = 0.75, isi = grup(tangki, ...pendorong, orbiter); isi.rotation.y = PUTAR
  const g = grup(isi)
  g.userData.nosel = [
    { pos: new THREE.Vector3(0.7, 0.4, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), PUTAR), skala: 0.7 },
    ...pendorong.map((b, i) => ({ pos: new THREE.Vector3(0, 0.15, (i ? -1 : 1) * 0.62).applyAxisAngle(new THREE.Vector3(0, 1, 0), PUTAR), skala: 0.8, pendorong: b })),
  ]
  return g
}
function luncuran(buatKendaraan) {
  return () => {
    const tanah = tabung(5, 5, 0.1, bahan('#5DA84E', { kasar: 1 }), [0, -0.05, 0], null, 48)
    const landasan = grup(tabung(1.1, 1.2, 0.3, bahan('#9AA3AE', { kasar: 0.8 }), [0, 0.15, 0], null, 32), tabung(0.6, 0.6, 0.32, bahan('#4A515C'), [0, 0.16, 0], null, 24))
    const besi = bahan('#E86A2A', { logam: 0.5, kasar: 0.4 })
    const menara = grup(
      ...[[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].map(([x, z]) => kotak(0.06, 3.6, 0.06, besi, [x, 1.8, z], null, 0)),
      ...Array.from({ length: 9 }, (_, i) => kotak(0.56, 0.05, 0.56, besi, [0, 0.3 + i * 0.4, 0], null, 0)),
      kotak(0.9, 0.08, 0.1, besi, [0.55, 2.6, 0], null, 0),
    )
    menara.position.set(-1.35, 0, -0.2)
    const roket = buatKendaraan()
    const nosel = roket.userData.nosel
    // lidah api menempel di tiap nosel (anak dari kendaraan/pendorongnya, jadi ikut miring dan ikut lepas)
    for (const n of nosel) {
      n.api = lidahApi()
      const induk = n.pendorong ?? roket
      n.api.position.copy(n.pendorong ? new THREE.Vector3(0, n.pos.y, 0) : n.pos)
      induk.add(n.api)
      n.awal = n.pendorong?.position.clone()
    }
    const percik = semburan({ n: 90, umur: 0.5, besar: [0.3, 0.9], sebar: 0.18, tambah: THREE.NormalBlending, opacity: 0.8 })
    const asap = semburan({ n: 90, warna: ['#FFFFFF', '#E6E6E6', '#B9B9B9', '#8A8A8A'], umur: 2.6, besar: [0.5, 2.0], sebar: 0.6, jenis: 'awan', opacity: 0.85, tambah: THREE.NormalBlending })
    const g = grup(tanah, landasan, menara, roket, percik, asap)
    g.userData.roket = roket
    g.userData.tick = (t, dt) => {
      const u = t % ROKET_SIKLUS
      const nyala = smooth(0.2, 1.0, u), s = Math.max(0, u - 1.5)
      const y = 0.32 + 0.55 * s * s
      const getar = u < 2.5 ? Math.sin(t * 60) * 0.015 * nyala : 0
      roket.position.set(getar + Math.sin(s * 0.4) * s * 0.05, y, 0)
      roket.rotation.z = -smooth(3, 10, u) * 0.12
      roket.updateMatrix()
      const kuat = nyala * (0.85 + Math.sin(t * 37) * 0.1 + Math.sin(t * 23) * 0.06)
      const lepas = smooth(8.2, 11.5, u) // roket pendorong lepas dan jatuh menjauh
      for (const n of nosel) {
        const k = n.skala * kuat * (n.pendorong ? 1 - smooth(8.2, 8.6, u) : 1)
        n.api.scale.set(k, k * (1 + smooth(1.5, 4, u) * 0.6), k)
        if (n.pendorong) {
          n.pendorong.position.copy(n.awal).add(new THREE.Vector3(-lepas * 0.8, -lepas * lepas * 3.5, Math.sign(n.awal.z) * lepas * 1.2))
          n.pendorong.rotation.x = Math.sign(n.awal.z) * lepas * 0.6
        }
      }
      menara.children[menara.children.length - 1].position.x = 0.55 - smooth(0.2, 1.2, u) * 0.4 // lengan penyangga membuka
      if (dt) {
        for (const n of nosel) {
          if (n.pendorong && u > 8.4) continue
          const p = n.pos.clone().applyMatrix4(roket.matrix)
          percik.userData.pancar(dt, p.setY(p.y - 0.1), 130 * nyala / nosel.length, [0, -5, 0])
        }
        const dekat = y < 3 ? 1 : 0
        asap.userData.pancar(dt, new THREE.Vector3(0, 0.35, 0), 70 * nyala * dekat, [(Math.sin(t * 13) > 0 ? 1 : -1) * 1.4, 0.15, (Math.sin(t * 7) > 0 ? 0.5 : -0.5)])
      }
    }
    return g
  }
}
const roketAdegan = luncuran(roketTegak)
const ulangAlikAdegan = luncuran(ulangAlik)

// Astronot: roket terbuka sebagian (separuh dinding dipotong) sehingga kabinnya kelihatan; astronot duduk di kursi kemudi,
// tangannya memegang tuas, layar menunjukkan perjalanan dari Bumi ke Bulan. Bulan di depan makin dekat, Bumi menjauh di belakang.
function astronotDuduk() {
  const putih = bahan('#F4F5F7', { kasar: 0.45 }), abu = bahan('#9AA3AE', { kasar: 0.5 })
  const kaca = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24, -Math.PI / 2, Math.PI, 0, Math.PI * 0.8), bahan('#F2B33D', { logam: 0.95, kasar: 0.12 }))
  kaca.position.x = 0.07
  const helm = poros([0, 0.78, 0], bola(0.26, putih, [0, 0, 0]), kaca, tabung(0.18, 0.2, 0.08, abu, [0, -0.25, 0]))
  const badan = kotak(0.42, 0.5, 0.46, putih, [0, 0.38, 0], null, 0.14)
  const ransel = kotak(0.2, 0.5, 0.42, bahan('#DDE1E7'), [-0.29, 0.42, 0], null, 0.06)
  const logo = kotak(0.02, 0.1, 0.14, bahan('#3A7BFF'), [0.215, 0.48, 0.1], null, 0.01)
  const paha = [1, -1].map((s) => kapsulAntara([0, 0.12, s * 0.12], [0.42, 0.14, s * 0.13], 0.1, putih))
  const betis = [1, -1].map((s) => kapsulAntara([0.42, 0.14, s * 0.13], [0.48, -0.25, s * 0.13], 0.09, putih))
  const sepatu = [1, -1].map((s) => kotak(0.22, 0.1, 0.14, bahan('#5A616C'), [0.53, -0.3, s * 0.13], null, 0.04))
  const kiri = kapsulAntara([0.02, 0.55, 0.26], [0.32, 0.36, 0.3], 0.075, putih)
  const tanganKiri = bola(0.08, bahan('#E8403A'), [0.36, 0.34, 0.3])
  const lenganAtas = kapsulAntara([0.02, 0.55, -0.26], [0.26, 0.38, -0.3], 0.075, putih)
  const lenganBawah = poros([0.26, 0.38, -0.3], kapsulAntara([0, 0, 0], [0.26, 0.04, 0.06], 0.07, putih), bola(0.08, bahan('#E8403A'), [0.29, 0.05, 0.07]))
  const g = grup(badan, ransel, logo, helm, ...paha, ...betis, ...sepatu, kiri, tanganKiri, lenganAtas, lenganBawah)
  g.userData = { helm, lenganBawah }
  return g
}
function kapsulAntara(a, b, r, mat) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A)
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, d.length()), 6, 16), mat)
  m.position.copy(A).addScaledVector(d, 0.5)
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
  m.castShadow = true
  return m
}
function astronotKabin() {
  const putih = bahan('#F2F4F7', { kasar: 0.3, logam: 0.15 }), merah = bahan('#E8403A', { kasar: 0.35 })
  // dinding: separuh tabung di sisi belakang (z < 0) supaya bagian dalam terlihat dari kamera di depan
  const R = 1.05, L = 3.6
  const luar = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 48, 1, true, Math.PI / 2 - 0.25, Math.PI + 0.5), putih)
  const dalam = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.04, R - 0.04, L, 48, 1, true, Math.PI / 2 - 0.25, Math.PI + 0.5), bahan('#46505F', { kasar: 0.7, sisi: true }))
  dalam.material = dalam.material.clone(); dalam.material.side = THREE.BackSide
  const tepi = [-L / 2, L / 2].map((y) => new THREE.Mesh(new THREE.TorusGeometry(R, 0.05, 10, 48, Math.PI + 0.5), merah))
  tepi.forEach((m, i) => { m.rotation.x = Math.PI / 2; m.rotation.z = Math.PI / 2 - 0.25 + Math.PI; m.position.y = [-L / 2, L / 2][i] })
  const dinding = grup(luar, dalam, ...tepi); dinding.rotation.z = -Math.PI / 2 // sumbu roket = sumbu x
  // kaca depan (kokpit) dan ekor dengan sirip
  const kubah = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 24, 0, TAU, 0, Math.PI / 2), bahan('#BFE6FF', { kaca: 0.22 }))
  kubah.rotation.z = -Math.PI / 2; kubah.position.x = L / 2
  const bingkai = new THREE.Mesh(new THREE.TorusGeometry(R, 0.06, 10, 48), bahan('#9AA3AE', { logam: 0.7 })); bingkai.rotation.y = Math.PI / 2; bingkai.position.x = L / 2
  const ekor = putar([[R, 0], [0.8, -0.6], [0.45, -0.9], [0.001, -0.95]], putih, [0, 0, 0], 40); ekor.rotation.z = -Math.PI / 2; ekor.position.x = -L / 2
  const sekat = new THREE.Mesh(new THREE.CircleGeometry(R - 0.04, 40), bahan('#3A4350', { sisi: true })); sekat.rotation.y = Math.PI / 2; sekat.position.x = -L / 2 + 0.01
  const sirip = [0, 1, 2].map((i) => { const a = (i / 3) * TAU + Math.PI / 2; const p = poros([-L / 2 - 0.2, 0, 0], kotak(0.8, 0.06, 0.55, merah, [0, 0, 0], null, 0.02)); p.children[0].position.set(0, 0, 1.25); p.rotation.x = a; return p })
  const nosel = putar([[0.2, 0], [0.32, -0.3], [0.42, -0.5]], bahan('#5A616C', { logam: 0.8 }), [0, 0, 0], 32); nosel.rotation.z = -Math.PI / 2; nosel.position.x = -L / 2 - 0.85
  // isi kabin: lantai, kursi, astronot, panel kemudi dengan lampu dan layar, tuas
  const lantai = kotak(L - 0.2, 0.06, 1.3, bahan('#5A6472', { kasar: 0.8 }), [0, -0.62, 0], null, 0)
  const kursi = grup(kotak(0.6, 0.12, 0.62, bahan('#2E6FD8'), [0, -0.18, 0], null, 0.05), kotak(0.12, 0.8, 0.62, bahan('#2E6FD8'), [-0.32, 0.2, 0], [0, 0, 0.18], 0.05), tabung(0.06, 0.06, 0.4, bahan('#9AA3AE'), [0, -0.42, 0]))
  kursi.position.set(-0.2, 0, 0)
  const orang = astronotDuduk(); orang.position.set(-0.22, -0.12, 0)
  const panel = kotak(0.12, 0.62, 1.2, bahan('#2A2F38'), [0.85, -0.25, 0], [0, 0, 0.45], 0.03)
  const meja = kotak(0.5, 0.06, 1.2, bahan('#363C47'), [0.68, -0.02, 0], null, 0.02)
  const lampu = Array.from({ length: 8 }, (_, i) => { const w = ['#3CFF9E', '#FFD84D', '#FF4F4F', '#4FC3FF'][i % 4]; return bola(0.03, unik(w, { sinar: w, kuat: 1 }), [0.58 + (i % 2) * 0.14, 0.02, -0.45 + Math.floor(i / 2) * 0.12]) })
  const layarKanvas = document.createElement('canvas'); layarKanvas.width = 256; layarKanvas.height = 128
  const layarTex = new THREE.CanvasTexture(layarKanvas); layarTex.colorSpace = THREE.SRGBColorSpace
  const layar = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshBasicMaterial({ map: layarTex }))
  layar.position.set(0.95, 0.12, 0.25); layar.rotation.y = -Math.PI / 2; layar.rotation.x = 0; layar.rotateX(-0.25)
  const tuas = poros([0.62, 0.0, -0.3], tabung(0.025, 0.025, 0.25, bahan('#333840'), [0, 0.12, 0]), bola(0.05, bahan('#E8403A'), [0, 0.26, 0]))
  const roket = grup(dinding, kubah, bingkai, ekor, sekat, ...sirip, nosel, lantai, kursi, orang, panel, meja, ...lampu, layar, tuas)
  const api = lidahApi(); api.rotation.z = Math.PI / 2; api.position.x = -L / 2 - 1.3; api.scale.setScalar(1.3)
  const percik = semburan({ n: 60, umur: 0.45, besar: [0.35, 1.0] })
  const bulan = bulanBola(1.3)
  const bumiKecil = bumi(0.7)
  const g = grup(roket, api, percik, bulan, bumiKecil)
  const tulisLayar = (u) => {
    const c = layarKanvas.getContext('2d'), w = 256, h = 128
    c.fillStyle = '#06122A'; c.fillRect(0, 0, w, h)
    c.strokeStyle = 'rgba(120,200,255,.5)'; c.setLineDash([6, 6]); c.lineWidth = 3; c.beginPath(); c.moveTo(40, 80); c.quadraticCurveTo(128, 10, 216, 64); c.stroke(); c.setLineDash([])
    c.fillStyle = '#3D8BF2'; c.beginPath(); c.arc(40, 80, 18, 0, TAU); c.fill(); c.fillStyle = '#5FC46B'; c.beginPath(); c.arc(35, 76, 7, 0, TAU); c.fill()
    c.fillStyle = '#D9D6CF'; c.beginPath(); c.arc(216, 64, 15, 0, TAU); c.fill()
    const a = 1 - u, bx = a * a * 40 + 2 * a * u * 128 + u * u * 216, by = a * a * 80 + 2 * a * u * 10 + u * u * 64
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(bx, by, 7, 0, TAU); c.fill(); c.fillStyle = '#FF6A3D'; c.beginPath(); c.arc(bx, by, 4, 0, TAU); c.fill()
    layarTex.needsUpdate = true
  }
  let terakhir = -1
  g.userData.tick = (t, dt) => {
    const u = (t * 0.05) % 1
    roket.position.y = Math.sin(t * 1.2) * 0.06; roket.rotation.z = Math.sin(t * 0.9) * 0.03
    tuas.rotation.z = Math.sin(t * 1.6) * 0.3; tuas.rotation.x = Math.sin(t * 1.1) * 0.25
    orang.userData.lenganBawah.rotation.z = Math.sin(t * 1.6) * 0.12; orang.userData.lenganBawah.rotation.x = Math.sin(t * 1.1) * 0.08
    orang.userData.helm.rotation.y = Math.sin(t * 0.5) * 0.25
    lampu.forEach((l, i) => { l.material.emissiveIntensity = Math.sin(t * 5 + i * 1.7) > 0 ? 1.6 : 0.1 })
    api.scale.set(1.3 + Math.sin(t * 31) * 0.1, 1.3 + Math.sin(t * 23) * 0.15, 1.3)
    api.position.y = roket.position.y
    if (dt) percik.userData.pancar(dt, new THREE.Vector3(-L / 2 - 1.0, roket.position.y, 0), 90, [-3.5, 0, 0])
    bulan.position.set(4.3 - u * 0.6, 1.1, -3.2); bulan.scale.setScalar(0.5 + u * 0.8); bulan.rotation.y = t * 0.05
    bumiKecil.position.set(-4.4 - u * 1.2, -1.2, -3.5); bumiKecil.scale.setScalar(1.0 - u * 0.55)
    const k = Math.floor(u * 60); if (k !== terakhir) { terakhir = k; tulisLayar(u) }
  }
  return g
}

// Wahana antariksa: wahana berantena parabola besar melaju melewati Jupiter, Saturnus, Uranus, lalu Neptunus (bergantian).
function wahanaModel() {
  const emas = bahan('#D9A93A', { logam: 0.9, kasar: 0.35 }), putih = bahan('#EEF1F5', { kasar: 0.4, sisi: true }), abu = bahan('#7E8794', { logam: 0.6 })
  const bus = tabung(0.32, 0.32, 0.22, emas, [0, 0, 0], [0, 0, Math.PI / 2], 10)
  const piring = putar([[0.001, 0], [0.4, 0.06], [0.75, 0.2], [0.8, 0.24]], putih, [0, 0, 0], 48)
  piring.rotation.z = Math.PI / 2; piring.position.x = -0.15
  const feed = grup(pipa([[-0.4, 0.55, 0], [-0.65, 0, 0]], 0.012, abu), pipa([[-0.4, -0.55, 0], [-0.65, 0, 0]], 0.012, abu), pipa([[-0.4, 0, 0.55], [-0.65, 0, 0]], 0.012, abu), tabung(0.04, 0.04, 0.12, abu, [-0.68, 0, 0], [0, 0, Math.PI / 2]))
  const rtg = grup(pipa([[0.1, -0.1, 0.2], [0.2, -0.5, 1.3]], 0.018, abu), ...[0, 1, 2].map((i) => tabung(0.07, 0.07, 0.18, bahan('#3A4252', { logam: 0.7 }), [0.17 - i * 0.0, -0.33 - i * 0.12, 0.85 + i * 0.16], [0.35, 0, 0], 12)))
  const magnet = pipa([[0.1, 0.1, -0.2], [0.35, 0.3, -2.0]], 0.01, bahan('#C9CED6'))
  const instrumen = grup(pipa([[0.1, 0.15, 0.2], [0.2, 0.25, 1.1]], 0.02, abu), kotak(0.22, 0.16, 0.16, bahan('#2A2F38'), [0.25, 0.3, 1.15], null, 0.02), tabung(0.05, 0.05, 0.1, bahan('#111'), [0.38, 0.3, 1.15], [0, 0, Math.PI / 2]))
  const lampu = bola(0.03, unik('#FF4F4F', { sinar: '#FF4F4F', kuat: 2 }), [0.15, 0.3, 0])
  const g = grup(bus, piring, feed, rtg, magnet, instrumen, lampu)
  g.userData.lampu = lampu
  return g
}
function wahanaAdegan() {
  const wahana = wahanaModel()
  const jejak = semburan({ n: 40, warna: ['#BFE6FF', '#7DB8FF', '#3F5BAF'], umur: 2.2, besar: [0.06, 0.18], sebar: 0.05, jenis: 'titik', opacity: 0.8 })
  const planet = [
    planetGaris(1.5, ['#EFE0C8', '#B9825A', '#E2C49C', '#A86E48', '#F2E3CB', '#C9956A', '#EBD9BD'], { bintik: '#C9553A' }),
    planetGaris(1.1, ['#F2E1B0', '#D9BE7E', '#F6E8C2', '#E2C88E'], { cincin: '#E8D3A0', miring: 0.35 }),
    planetGaris(0.85, ['#A8EAF0', '#94E0E6', '#B9F2F5'], { cincin: '#CFF6F8', miring: 1.4 }),
    planetGaris(0.8, ['#4F7FE8', '#3F72E0', '#5585EA', '#3A69D2'], { bintik: '#1C2F80' }),
  ]
  const posisi = [[0, -0.2, -4.2], [0, 1.2, -4.8], [0, -0.6, -4.0], [0, 1.0, -4.5]]
  const g = grup(wahana, jejak, ...planet)
  const JARAK = 9, LAJU = 1.6
  g.userData.tick = (t, dt) => {
    wahana.position.set(0, Math.sin(t * 0.8) * 0.12, 0)
    wahana.rotation.set(Math.sin(t * 0.5) * 0.08, 0.35 + Math.sin(t * 0.3) * 0.12, Math.sin(t * 0.7) * 0.05)
    wahana.userData.lampu.material.emissiveIntensity = Math.sin(t * 4) > 0.6 ? 3 : 0.2
    planet.forEach((p, i) => {
      const x = 14 - (((t * LAJU) + (3 - i) * JARAK + 6) % (JARAK * 4))
      p.position.set(x, posisi[i][1], posisi[i][2])
      // wahana "berbelok" sedikit ke arah planet yang sedang dilewati (seperti ditarik gravitasinya)
      if (Math.abs(x) < 3) wahana.position.y += (posisi[i][1] - wahana.position.y) * 0.08 * (1 - Math.abs(x) / 3)
    })
    if (dt) jejak.userData.pancar(dt, new THREE.Vector3(wahana.position.x + 0.2, wahana.position.y, 0.05), 14, [-1.6, 0, 0])
  }
  return g
}

// Teleskop: teleskop muncul di bukit malam, seorang anak berjalan mendekat lalu mengintip lewat lensanya;
// kamera mendekat ke matanya, layar menggelap, lalu terlihat langit penuh bintang dari dalam lensa teleskop (lingkaran).
// Isi langit lensa dan tirai bulatnya dipasang di siap() (lihat resep) supaya tidak ikut dihitung saat model diperkecil.
const TELESKOP_SIKLUS = 14
const TELESKOP_ARAH = new THREE.Vector3(Math.cos(0.62), Math.sin(0.62), 0)
function anakModel() {
  const kulit = bahan('#F2C29B', { kasar: 0.6 }), baju = bahan('#FF8A3D', { kasar: 0.6 }), celana = bahan('#2E4FB0', { kasar: 0.7 }), rambut = bahan('#3A2618', { kasar: 0.8 })
  const kakiK = poros([0, 0.5, 0.1], kapsulAntara([0, 0, 0], [0, -0.42, 0], 0.07, celana), kotak(0.18, 0.07, 0.11, bahan('#F4F5F7'), [0.04, -0.5, 0], null, 0.03))
  const kakiKa = poros([0, 0.5, -0.1], kapsulAntara([0, 0, 0], [0, -0.42, 0], 0.07, celana), kotak(0.18, 0.07, 0.11, bahan('#F4F5F7'), [0.04, -0.5, 0], null, 0.03))
  const kepala = grup(bola(0.17, kulit, [0, 0, 0]), bola(0.175, rambut, [-0.03, 0.04, 0], [1, 0.85, 1.02]), bola(0.025, bahan('#1A1A1A'), [0.15, 0.02, 0.06]), bola(0.025, bahan('#1A1A1A'), [0.15, 0.02, -0.06]), bola(0.04, kulit, [0, 0, 0.17]), bola(0.04, kulit, [0, 0, -0.17]))
  kepala.position.y = 0.6
  const lenganD = poros([0, 0.42, 0.2], kapsulAntara([0, 0, 0], [0.12, -0.32, 0], 0.055, baju), bola(0.055, kulit, [0.14, -0.38, 0]))
  const lenganB = poros([0, 0.42, -0.2], kapsulAntara([0, 0, 0], [0.12, -0.32, 0], 0.055, baju), bola(0.055, kulit, [0.14, -0.38, 0]))
  const badan = poros([0, 0.5, 0], kapsulAntara([0, 0.05, 0], [0, 0.32, 0], 0.17, baju), kepala, lenganD, lenganB)
  const g = grup(kakiK, kakiKa, badan)
  g.userData = { kakiK, kakiKa, badan, lenganD, lenganB, kepala }
  return g
}
// teleskop di atas tripod; sumbunya menengadah ke kanan atas (TELESKOP_ARAH), lensa okuler di ujung bawah
function teleskopModel() {
  const hitam = bahan('#2A2F38', { logam: 0.4, kasar: 0.4 })
  const kaki = [0, 1, 2].map((i) => { const a = (i / 3) * TAU + 0.4; return pipa([[0, 1.3, 0], [Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55]], 0.025, bahan('#C9CED6', { logam: 0.6 })) })
  const tabungT = grup(
    tabung(0.11, 0.11, 1.6, bahan('#F4F5F7', { kasar: 0.3, logam: 0.2 }), [0, 0.3, 0]), tabung(0.135, 0.135, 0.32, hitam, [0, 1.02, 0]),
    tabung(0.13, 0.13, 0.05, bahan('#D9A93A', { logam: 0.8 }), [0, 0.55, 0]), tabung(0.05, 0.05, 0.16, hitam, [0, -0.56, 0]), tabung(0.035, 0.035, 0.1, bahan('#111'), [0, -0.67, 0]),
    poros([0.15, 0.45, 0], tabung(0.03, 0.03, 0.4, hitam, [0, 0, 0]), tabung(0.04, 0.04, 0.05, bahan('#7FD3FF', { kaca: 0.5 }), [0, 0.2, 0])),
  )
  const tabungPoros = poros([0, 1.32, 0], tabungT)
  tabungPoros.rotation.z = 0.62 - Math.PI / 2
  const teleskop = grup(...kaki, tabung(0.08, 0.08, 0.1, hitam, [0, 1.3, 0]), tabungPoros)
  teleskop.position.set(0.5, 0, 0)
  return teleskop
}
const OKULER = new THREE.Vector3(0.5, 1.32, 0).addScaledVector(TELESKOP_ARAH, -0.72) // posisi mata di lensa okuler (koordinat model)
function teleskopAdegan() {
  const bukit = tanahMalam({ pohon: 7, warna: '#1E3A42' })
  const teleskop = teleskopModel()
  const anak = anakModel()
  const g = grup(bukit, teleskop, anak)
  const okuler = OKULER
  g.userData.okuler = okuler
  g.userData.teleskop = teleskop
  g.userData.tick = (t) => {
    const u = t % TELESKOP_SIKLUS
    const muncul = smooth(0, 0.9, u)
    teleskop.scale.setScalar(Math.max(0.001, muncul * (1 + Math.sin(muncul * Math.PI) * 0.15)))
    const jalan = smooth(0.9, 3.0, u), bungkuk = smooth(3.0, 3.8, u) * (1 - smooth(12.6, 13.4, u))
    const xAnak = -2.7 + jalan * (okuler.x - 0.42 + 2.7)
    anak.position.set(xAnak, 0, 0)
    const langkah = u > 0.9 && u < 3.0 ? Math.sin(u * 9) * 0.5 : 0
    anak.userData.kakiK.rotation.z = langkah; anak.userData.kakiKa.rotation.z = -langkah
    anak.userData.lenganB.rotation.z = -langkah * 0.6
    anak.userData.badan.rotation.z = -bungkuk * 0.5
    anak.userData.lenganD.rotation.z = langkah * 0.6 - bungkuk * 1.1
    anak.position.y = Math.abs(langkah) * 0.04
  }
  return g
}
// tirai bulat di depan kamera: di luar lingkaran gelap; dipakai untuk "masuk" ke lensa teleskop
function tiraiLensa(scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: { r: { value: 2 }, res: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float r; uniform vec2 res;
      void main(){ vec2 p = (gl_FragCoord.xy - res * 0.5) / min(res.x, res.y); float d = length(p);
        float luar = smoothstep(r - 0.012, r + 0.004, d);
        float bingkai = (1.0 - smoothstep(0.0, 0.025, abs(d - r - 0.03))) * step(0.05, r) * step(r, 0.6);
        float bayangan = smoothstep(r - 0.12, r, d) * 0.55 * step(r, 0.6);
        vec3 warna = mix(vec3(0.0), vec3(0.22, 0.25, 0.3), bingkai);
        gl_FragColor = vec4(warna, max(max(luar, bingkai), bayangan)); }`,
  }))
  m.renderOrder = 999; m.frustumCulled = false
  const v = new THREE.Vector2()
  m.onBeforeRender = (renderer) => { renderer.getDrawingBufferSize(v); m.material.uniforms.res.value.copy(v) }
  scene.add(m)
  return m
}
// langit yang terlihat dari dalam teleskop: bintang rapat berwarna-warni yang berkelip, Saturnus kecil, dan bintang jatuh
function langitLensa() {
  const rnd = acak('langit-lensa'), n = 700, pos = new Float32Array(n * 3), warna = new Float32Array(n * 3), fase = new Float32Array(n)
  const pilihan = ['#FFFFFF', '#CFE3FF', '#FFE9B0', '#FFC4A8', '#B8D0FF'].map((c) => new THREE.Color(c))
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, r = Math.sqrt(rnd()) * 9
    pos.set([Math.cos(a) * r, Math.sin(a) * r, (rnd() - 0.5) * 2], i * 3)
    const c = pilihan[Math.floor(rnd() * pilihan.length)]; warna.set([c.r, c.g, c.b], i * 3); fase[i] = rnd() * TAU
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(warna, 3)); geo.setAttribute('fase', new THREE.BufferAttribute(fase, 1))
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ADD, uniforms: { t: { value: 0 }, peta: { value: tekstur('titik') } },
    vertexShader: `attribute float fase; attribute vec3 color; uniform float t; varying vec3 vC; varying float vA;
      void main(){ vC = color; vA = 0.55 + 0.45 * sin(t * 2.5 + fase * 3.0); vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (1.2 + 3.0 * pow(fract(fase * 7.3), 3.0)) * (16.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'uniform sampler2D peta; varying vec3 vC; varying float vA; void main(){ vec4 c = texture2D(peta, gl_PointCoord); gl_FragColor = vec4(vC * vA, c.a * vA); }',
  })
  const bintang = new THREE.Points(geo, mat); bintang.frustumCulled = false
  const kabut = sinar('#6A5BFF', 9, 'awan', 0.35); kabut.position.set(-2, 1.5, -1)
  const kabut2 = sinar('#FF6FA8', 7, 'awan', 0.25); kabut2.position.set(2.5, -1.5, -1)
  const terang = [[-2.4, 1.2], [1.8, 2.2], [3.0, -0.8], [-1.2, -2.4], [0.6, 3.4]].map(([x, y], i) => { const s = sinar(['#FFFFFF', '#BFE0FF', '#FFE6A8'][i % 3], 0.9); s.position.set(x, y, 0.5); return s })
  const saturnus = planetGaris(1.2, ['#F2E1B0', '#D9BE7E', '#F6E8C2'], { cincin: '#E8D3A0', miring: 0.4 }); saturnus.position.set(2.6, 1.4, 0.3)
  const jatuh = grup(ekor('#FFFFFF', 2.2, 0.12), sinar('#FFFFFF', 0.5)); jatuh.rotation.z = Math.PI + 0.5
  const g = grup(kabut, kabut2, bintang, ...terang, saturnus, jatuh)
  g.userData.tick = (t) => {
    mat.uniforms.t.value = t
    terang.forEach((s, i) => s.scale.setScalar(0.7 + 0.35 * Math.sin(t * 3 + i * 2)))
    saturnus.userData.tick(t)
    const u = (t * 0.35) % 1
    jatuh.position.set(3.5 - u * 7, 3 - u * 4, 0.6); jatuh.visible = u < 0.6
  }
  return g
}

/* ---------- revisi 5: planet bercincin, Saturnus, Uranus, penjelajah Mars, Andromeda, lubang hitam, Bulan purnama dan sabit ---------- */

// planet bercincin yang berputar di angkasa gelap, dengan beberapa bulan kecil mengitarinya
function planetCincin({ r = 1.4, garis, bintik, cincin, miring = 0.35, bulan = [] }) {
  return () => {
    const p = planetGaris(r, garis, { bintik, cincin })
    const sumbu = grup(p); sumbu.rotation.z = miring
    const bs = bulan.map(([rad, jarak, laju, warna], i) => ({ b: batu(rad, warna, 'bulan-cincin' + i), jarak, laju }))
    const g = grup(sumbu, ...bs.map((x) => x.b))
    g.userData.tick = (t) => {
      p.rotation.y = t * 0.12
      bs.forEach(({ b, jarak, laju }, i) => { const a = t * laju + i * 2.1; b.position.set(Math.cos(a) * jarak, Math.sin(a) * jarak * 0.18, Math.sin(a) * jarak); b.rotation.y = t })
    }
    return g
  }
}
const kameraOrbit = (r, y, laju = 0.05, ke = [0, 0, 0]) => (t, ctx) => {
  const a = Math.sin(t * laju) * 0.6
  ctx.cam.position.copy(ctx.model.localToWorld(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)))
  ctx.cam.lookAt(ctx.model.localToWorld(new THREE.Vector3(...ke)))
}

// penjelajah Mars (rover enam roda) yang berjalan di tanah Mars; tanah, batu, dan bukit bergeser ke belakang
function roverModel() {
  const putih = bahan('#EEF1F5', { kasar: 0.45 }), abu = bahan('#8C939E', { logam: 0.6, kasar: 0.4 }), gelap = bahan('#2E333B', { kasar: 0.8 })
  const badan = grup(kotak(1.15, 0.32, 0.78, putih, [0, 0.82, 0], null, 0.05), kotak(1.2, 0.05, 0.84, bahan('#C9A867', { logam: 0.6, kasar: 0.4 }), [0, 1.0, 0], null, 0.01))
  const rtg = grup(tabung(0.13, 0.13, 0.42, gelap, [-0.72, 0.98, 0], [0, 0, 1.0], 16), ...[0, 1, 2, 3].map((i) => kotak(0.02, 0.3, 0.3, gelap, [-0.72, 0.98, 0], [i * 0.78, 0, 1.0], 0)))
  const piring = poros([0.15, 1.08, -0.25], tabung(0.03, 0.03, 0.1, abu, [0, 0.05, 0]), putar([[0.001, 0], [0.12, 0.02], [0.2, 0.06]], bahan('#F4F5F7', { sisi: true }), [0, 0.12, 0], 24))
  piring.children[1].rotation.x = 0.6
  const kepala = poros([0.45, 1.0, 0.25], tabung(0.035, 0.035, 0.7, abu, [0, 0.35, 0]),
    poros([0, 0.72, 0], kotak(0.28, 0.13, 0.12, putih, [0.02, 0, 0], null, 0.03), tabung(0.03, 0.03, 0.05, bahan('#1A1A1A'), [0.16, 0.02, 0.03], [0, 0, Math.PI / 2]), tabung(0.03, 0.03, 0.05, bahan('#1A1A1A'), [0.16, 0.02, -0.03], [0, 0, Math.PI / 2])))
  const lengan = pipa([[0.58, 0.75, -0.15], [0.78, 0.6, -0.2], [0.8, 0.4, -0.05]], 0.025, abu)
  const roda = [-0.52, 0, 0.52].flatMap((x) => [1, -1].map((s) => {
    const w = grup(tabung(0.19, 0.19, 0.16, gelap, [0, 0, 0], [Math.PI / 2, 0, 0], 20), tabung(0.08, 0.08, 0.17, abu, [0, 0, 0], [Math.PI / 2, 0, 0], 12),
      ...[0, 1, 2, 3, 4, 5].map((k) => kotak(0.05, 0.04, 0.17, bahan('#1E2228'), [Math.cos(k * 1.047) * 0.19, Math.sin(k * 1.047) * 0.19, 0], [0, 0, k * 1.047], 0)))
    w.position.set(x, 0.19, s * 0.52)
    return w
  }))
  const kaki = [1, -1].flatMap((s) => [pipa([[0.3, 0.7, s * 0.4], [0.52, 0.32, s * 0.5], [0.52, 0.2, s * 0.52]], 0.025, abu), pipa([[0.3, 0.7, s * 0.4], [0, 0.32, s * 0.5], [-0.52, 0.32, s * 0.5], [-0.52, 0.2, s * 0.52]], 0.025, abu), pipa([[0, 0.32, s * 0.5], [0, 0.2, s * 0.52]], 0.025, abu)])
  const g = grup(badan, rtg, piring, kepala, lengan, ...roda, ...kaki)
  g.userData = { roda, kepala }
  return g
}
const MARS_TANAH = () => kanvas(512, 512, (c, w, h) => {
  const rnd = acak('tanah-mars'); c.fillStyle = '#C2582E'; c.fillRect(0, 0, w, h)
  for (let k = 0; k < 900; k++) { const v = rnd(); c.fillStyle = v < 0.5 ? `rgba(120,45,20,${0.15 + rnd() * 0.25})` : `rgba(235,150,95,${0.12 + rnd() * 0.25})`; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 14, 1 + rnd() * 6, rnd() * 3, 0, TAU); c.fill() }
})
function penjelajahMars() {
  const tex = MARS_TANAH(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 2.5)
  const geo = new THREE.PlaneGeometry(14, 8, 80, 40); geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.sin(x * 0.7 + z) * 0.05 + Math.max(0, -z - 1.2) * 0.22 + Math.sin(x * 0.4) * Math.max(0, -z - 2) * 0.3) }
  geo.computeVertexNormals()
  const tanah = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 1, color: '#FFFFFF' })); tanah.receiveShadow = true
  const jejakBahan = new THREE.MeshBasicMaterial({ color: '#6E2A12', transparent: true, opacity: 0.45, depthWrite: false })
  const jejak = [1, -1].map((s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.16), jejakBahan); m.rotation.x = -Math.PI / 2; m.position.set(-3.6, 0.012, s * 0.52); return m })
  const rnd = acak('batu-jalan')
  const batuan = Array.from({ length: 22 }, (_, i) => { const b = batu(0.06 + rnd() * 0.22, i % 3 ? '#7A3A22' : '#5E2C1A', 'bj' + i); b.userData.z = (rnd() - 0.5) * 5 - (i % 4 === 0 ? 1.5 : 0); b.userData.x0 = rnd() * 14; return b })
  const bukit = Array.from({ length: 5 }, (_, i) => { const b = batu(1.4 + rnd() * 1.2, '#8E3A1C', 'bukit' + i); b.scale.y = 0.45; b.userData.x0 = i * 3.6; return b })
  const rover = roverModel()
  const debu = semburan({ n: 50, warna: ['#E9A27A', '#C27048', '#7A3A22'], umur: 1.3, besar: [0.15, 0.7], sebar: 0.2, jenis: 'awan', opacity: 0.55, tambah: THREE.NormalBlending })
  const phobos = batu(0.35, '#8C7B6B', 'phobos-langit'); phobos.position.set(2.6, 3.4, -4)
  const g = grup(tanah, ...jejak, ...batuan, ...bukit, rover, debu, phobos)
  const LAJU = 0.55
  g.userData.tick = (t, dt) => {
    const jalan = t * LAJU
    tex.offset.x = jalan / 14 * 4
    batuan.forEach((b) => { b.position.set(6.5 - ((b.userData.x0 + jalan) % 13), 0.02, b.userData.z) })
    bukit.forEach((b) => { b.position.set(9 - ((b.userData.x0 + jalan * 0.35) % 18), -0.1, -3.6) })
    rover.userData.roda.forEach((w) => { w.rotation.z = -jalan / 0.19 })
    rover.position.y = Math.abs(Math.sin(t * 3.1)) * 0.02
    rover.rotation.z = Math.sin(t * 1.7) * 0.015
    rover.userData.kepala.children[1].rotation.y = Math.sin(t * 0.6) * 0.7
    phobos.rotation.y = t * 0.2
    if (dt) for (const x of [-0.52, 0.52]) debu.userData.pancar(dt, new THREE.Vector3(x - 0.15, 0.08, 0.52 * (x > 0 ? 1 : -1)), 10, [-0.6, 0.25, 0])
  }
  return g
}

// Andromeda: galaksi spiral tetangga kita, dibuat seperti adegan Bima Sakti; warnanya lebih biru-putih, bersama dua galaksi kecil pendampingnya
function andromeda() {
  const n = 16000, rnd = acak('andromeda'), pos = new Float32Array(n * 3), col = new Float32Array(n * 3)
  const inti = new THREE.Color('#FFE9C4'), lengan = [new THREE.Color('#9CC4FF'), new THREE.Color('#E3EEFF'), new THREE.Color('#B79CFF')], c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    // sebagian bintang di lengan spiral, sisanya tersebar di piringan supaya tampak seperti cakram berkabut
    const r = Math.pow(rnd(), 0.8) * 3.2, l = i % 2, sudut = i % 3 === 0 ? rnd() * TAU : l * Math.PI + r * 1.2 + (rnd() - 0.5) * (1.1 + r * 0.2)
    const tebalnya = (1 - r / 3.2) * 0.35 + 0.03
    pos.set([Math.cos(sudut) * r + (rnd() - 0.5) * 0.22, (rnd() - 0.5) * tebalnya, Math.sin(sudut) * r + (rnd() - 0.5) * 0.22], i * 3)
    c.copy(inti).lerp(lengan[i % 3], smooth(0.15, 1.6, r)).multiplyScalar(0.2 + rnd() * 0.32)
    col.set([c.r, c.g, c.b], i * 3)
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const titik = new THREE.Points(geo, new THREE.PointsMaterial({ map: tekstur('titik'), size: 0.035, vertexColors: true, transparent: true, depthWrite: false, blending: ADD }))
  const debu = Array.from({ length: 36 }, (_, i) => { const r = 0.8 + rnd() * 2.2, a = (i % 2) * Math.PI + r * 1.25; const s = sinar(i % 3 ? '#7FA8FF' : '#C9A0FF', 0.9 + rnd() * 0.8, 'awan', 0.05); s.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); return s })
  const cakram = Array.from({ length: 10 }, (_, i) => { const s = sinar(i % 2 ? '#8FB4FF' : '#FFE2B8', 2.2 + i * 0.45, 'awan', 0.1); return s })
  const pusat = grup(titik, ...debu, ...cakram, sinar('#FFEACC', 2.2, 'sinar', 0.85), sinar('#FFFFFF', 0.6))
  pusat.rotation.x = 1.05 // Andromeda tampak miring dari Bumi, seperti elips panjang
  const m32 = sinar('#FFE6C2', 0.7, 'sinar', 0.8); m32.position.set(0.6, 0.55, 0.6)
  const m110 = grup(sinar('#FFDDB8', 1.2, 'awan', 0.7), sinar('#FFF1DD', 0.4)); m110.position.set(-1.4, -1.1, -0.6)
  const g = grup(pusat, m32, m110)
  g.userData.tick = (t) => { pusat.rotation.y = t * 0.05 }
  return g
}

// lubang hitam: bola hitam dengan cincin cahaya dan piringan gas berpusar; batu, planet kecil, dan debu tersedot berputar ke dalamnya
const PIRINGAN_FS = `uniform float t; varying vec2 vUv; varying vec3 vP;
void main(){ float r = length(vP.xy); float a = atan(vP.y, vP.x);
  float u = (r - 0.75) / 1.95;
  float pusar = 0.55 + 0.45 * sin(a * 5.0 + 7.0 / r - t * 2.4) * sin(a * 3.0 - 4.0 / r - t * 1.3);
  vec3 c = mix(vec3(1.0, 0.97, 0.85), vec3(1.0, 0.55, 0.15), smoothstep(0.0, 0.45, u));
  c = mix(c, vec3(0.75, 0.15, 0.05), smoothstep(0.4, 1.0, u));
  float alpha = (1.0 - smoothstep(0.6, 1.0, u)) * smoothstep(0.0, 0.06, u) * (0.45 + 0.55 * pusar);
  gl_FragColor = vec4(c * alpha * 1.4, alpha); }`
function lubangHitam() {
  const lubang = new THREE.Mesh(new THREE.SphereGeometry(0.62, 48, 32), new THREE.MeshBasicMaterial({ color: '#000000' }))
  const piringan = new THREE.Mesh(new THREE.RingGeometry(0.75, 2.7, 128, 4), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: PIRINGAN_FS,
  }))
  piringan.rotation.x = -Math.PI / 2
  // cincin foton: cahaya tipis tepat di sekeliling bola hitam, selalu menghadap kamera (lihat resep)
  const cincin = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ADD, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float t; varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.2; float k = exp(-pow((d - 0.66) * 18.0, 2.0)) + 0.35 * exp(-pow((d - 0.72) * 6.0, 2.0)); vec3 c = vec3(1.0, 0.8, 0.5) * k * (0.9 + 0.1 * sin(t * 3.0)); gl_FragColor = vec4(c, k); }',
  }))
  const rnd = acak('tersedot')
  const benda = [
    ...Array.from({ length: 6 }, (_, i) => batu(0.08 + rnd() * 0.12, i % 2 ? '#6B5A4E' : '#8C7B6B', 'sedot' + i)),
    planetGaris(0.2, ['#7FD0FF', '#4FA0E8', '#9FE0FF']), sinar('#FFFFFF', 0.45), sinar('#BFE0FF', 0.35),
  ].map((o, i) => { o.userData.sedot = { fase: i / 9, laju: 0.06 + rnd() * 0.03, tinggi: (rnd() - 0.5) * 0.6, sudut: rnd() * TAU }; return o })
  const n = 500, pos = new Float32Array(n * 3), data = Array.from({ length: n }, () => ({ f: rnd(), a: rnd() * TAU, y: (rnd() - 0.5) * 0.25 }))
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const debu = new THREE.Points(geo, new THREE.PointsMaterial({ map: tekstur('titik'), color: '#FFC78A', size: 0.06, transparent: true, depthWrite: false, blending: ADD }))
  debu.frustumCulled = false
  const g = grup(piringan, lubang, cincin, debu, ...benda)
  g.userData.cincin = cincin
  // spiral: jari-jari mengecil, makin dekat makin cepat berputar; dekat lubang benda memanjang lalu hilang
  const spiral = (f) => { const r = 0.62 + (1 - f) * 3.6; return { r, putar: f * 6 + Math.pow(f, 3) * 10 } }
  g.userData.tick = (t) => {
    piringan.material.uniforms.t.value = t; cincin.material.uniforms.t.value = t
    benda.forEach((o) => {
      const s = o.userData.sedot, f = (t * s.laju + s.fase) % 1, { r, putar } = spiral(f), a = s.sudut + putar
      o.position.set(Math.cos(a) * r, s.tinggi * (1 - f), Math.sin(a) * r)
      const kecil = 1 - smooth(0.82, 1, f)
      o.scale.set(kecil * (1 + smooth(0.6, 1, f) * 1.5), kecil * (1 - smooth(0.6, 1, f) * 0.5), kecil)
      o.rotation.y = -a
    })
    for (let i = 0; i < n; i++) {
      const d = data[i], f = (t * 0.08 + d.f) % 1, { r, putar } = spiral(f), a = d.a + putar
      pos.set([Math.cos(a) * r, d.y * (1 - f), Math.sin(a) * r], i * 3)
    }
    geo.attributes.position.needsUpdate = true
  }
  return g
}

// Bulan purnama dan bulan sabit: Bulan di angkasa, lalu seorang anak di bukit menatap Bulan di langit dan menunjuknya,
// berjalan ke teleskop, mengintip, dan pandangan di dalam lensa mendekat (zoom) ke Bulan. Bentuk sabit berasal dari arah cahaya Matahari.
const BULAN_SIKLUS = 20
const BULAN_JARAK = 30
const BULAN_LANGIT = new THREE.Vector3(0.85, 0.3, -0.43).normalize() // arah Bulan saat si anak menatap langit (dari kepalanya)
function bulanCahaya(arahCahaya) {
  // tiap bentuk digambar juga di kiri-kanan tepi supaya sambungan tekstur di bola tidak tampak
  const tex = kanvas(1024, 512, (c, w, h) => {
    const rnd = acak('bulan-realistis'); c.fillStyle = '#C9C5BD'; c.fillRect(0, 0, w, h)
    const tiga = (f) => { for (const dx of [-w, 0, w]) f(dx) }
    for (let k = 0; k < 18; k++) {
      const x = rnd() * w, y = h * (0.2 + rnd() * 0.6), rx = 30 + rnd() * 90, ry = 20 + rnd() * 55, rot = rnd() * 3, a = 0.3 + rnd() * 0.2
      tiga((dx) => { c.fillStyle = `rgba(95,92,88,${a})`; c.beginPath(); c.ellipse(x + dx, y, rx, ry, rot, 0, TAU); c.fill() })
    }
    for (let k = 0; k < 260; k++) {
      const x = rnd() * w, y = rnd() * h, s = 2 + Math.pow(rnd(), 3) * 26
      tiga((dx) => {
        c.fillStyle = 'rgba(80,77,72,.45)'; c.beginPath(); c.arc(x + dx, y, s, 0, TAU); c.fill()
        c.strokeStyle = 'rgba(245,242,235,.55)'; c.lineWidth = Math.max(1, s * 0.18); c.beginPath(); c.arc(x + dx - s * 0.1, y - s * 0.1, s, Math.PI * 0.95, Math.PI * 1.75); c.stroke()
      })
    }
  })
  const bahanB = new THREE.ShaderMaterial({
    uniforms: { peta: { value: tex }, L: { value: arahCahaya.clone() } },
    vertexShader: 'varying vec3 vN; varying vec2 vUv; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D peta; uniform vec3 L; varying vec3 vN; varying vec2 vUv;
      void main(){ float d = dot(normalize(vN), normalize(L)); float terang = smoothstep(-0.02, 0.22, d) * (0.82 + 0.25 * max(d, 0.0));
        gl_FragColor = vec4(texture2D(peta, vUv).rgb * (terang + 0.02), 1.0);
        #include <colorspace_fragment>
      }`,
  })
  const m = new THREE.Mesh(new THREE.SphereGeometry(2, 64, 48), bahanB)
  return m
}
function bulanAdegan(sabit) {
  return () => {
    const bukit = tanahMalam({ pohon: 7, warna: '#1E3A42' })
    const teleskop = teleskopModel()
    const anak = anakModel()
    const g = grup(bukit, teleskop, anak)
    g.userData.teleskop = teleskop
    g.userData.sabit = sabit
    g.userData.tick = (t) => {
      const u = t % BULAN_SIKLUS
      const muncul = smooth(8.6, 9.3, u) * (u < 12.8 ? 1 : 0)
      teleskop.scale.setScalar(Math.max(0.001, muncul * (1 + Math.sin(muncul * Math.PI) * 0.15)))
      const jalan = smooth(9.2, 11, u), bungkuk = smooth(11, 11.8, u)
      anak.position.set(-1.6 + jalan * (OKULER.x - 0.42 + 1.6), 0, 0)
      const langkah = u > 9.2 && u < 11 ? Math.sin(u * 9) * 0.5 : 0
      const lihat = smooth(5.3, 6.0, u) * (1 - smooth(8.8, 9.3, u)), tunjuk = smooth(5.8, 6.5, u) * (1 - smooth(8.4, 9.0, u))
      anak.userData.kakiK.rotation.z = langkah; anak.userData.kakiKa.rotation.z = -langkah
      anak.userData.lenganB.rotation.z = -langkah * 0.6
      anak.userData.kepala.rotation.z = lihat * 0.55
      anak.userData.badan.rotation.z = -bungkuk * 0.5 + lihat * 0.08
      anak.userData.lenganD.rotation.z = langkah * 0.6 - bungkuk * 1.1 + tunjuk * 2.3
      anak.position.y = Math.abs(langkah) * 0.04
    }
    return g
  }
}
function bulanSiap(ctx) {
  const sabit = ctx.model.userData.sabit
  // cahaya Matahari: purnama = dari arah kita (Bulan terang bulat), sabit = dari belakang-samping (hanya tepinya yang terang)
  const L = sabit ? TELESKOP_ARAH.clone().multiplyScalar(0.62).add(new THREE.Vector3(0, 0, 0.78)).normalize() : TELESKOP_ARAH.clone().negate().add(new THREE.Vector3(0, 0.1, 0.15)).normalize()
  const bulan = bulanCahaya(L)
  ctx.bulanPusat = OKULER.clone().addScaledVector(TELESKOP_ARAH, BULAN_JARAK)
  bulan.position.copy(ctx.bulanPusat)
  const pendar = sinar('#FFF4D6', sabit ? 7 : 10, 'sinar', sabit ? 0.18 : 0.4); pendar.position.copy(ctx.bulanPusat)
  ctx.model.add(pendar, bulan)
  ctx.bulan = bulan; ctx.pendar = pendar; ctx.Lmodel = L
  ctx.bulanLangit = new THREE.Vector3(-1.6, 1.15, 0).addScaledVector(BULAN_LANGIT, BULAN_JARAK)
  ctx.tirai = tiraiLensa(ctx.scene)
  ctx.latarWarna = [new THREE.Color(GELAP), new THREE.Color(MALAM)]
}
function bulanGerak(t, ctx) {
  const u = t % BULAN_SIKLUS, L = (v) => ctx.model.localToWorld(v.clone())
  const angkasa = u < 4.5 || u >= 19.2, lensa = u >= 12.8 && u < 19.2
  ctx.bulan.rotation.y = t * 0.03
  ctx.bulan.material.uniforms.L.value.copy(ctx.Lmodel).transformDirection(ctx.model.matrixWorld)
  ctx.model.userData.teleskop.visible = !lensa && !angkasa
  ctx.scene.background.copy(ctx.latarWarna[angkasa || lensa ? 0 : 1])
  const menatap = !angkasa && u < 8.6
  const M = menatap ? ctx.bulanLangit : ctx.bulanPusat
  ctx.bulan.position.copy(M); ctx.pendar.position.copy(M)
  if (angkasa) {
    // Bulan di angkasa gelap, kamera mengitari pelan
    const a = Math.sin(t * 0.15) * 0.25, dari = M.clone().addScaledVector(TELESKOP_ARAH, -14).add(new THREE.Vector3(0, Math.sin(a) * 3, Math.sin(a) * 4))
    ctx.cam.position.copy(L(dari)); ctx.cam.lookAt(L(M))
  } else if (menatap) {
    // dari belakang bahu si anak: anak di kiri bawah, Bulan di langit
    const dari = new THREE.Vector3(-4.4, 0.4, 2.0), ke = dari.clone().lerp(new THREE.Vector3(-1.6, 0.75, 0), 0.5).addScaledVector(BULAN_LANGIT, 1.6)
    ctx.cam.position.copy(L(dari)); ctx.cam.lookAt(L(ke))
  } else if (!lensa) {
    const dekat = smooth(11.6, 12.8, u)
    const dari = new THREE.Vector3(-0.4, 1.5, 6.4).lerp(new THREE.Vector3(OKULER.x - 0.55, OKULER.y + 0.15, 0.9), dekat)
    const ke = new THREE.Vector3(-0.3, 0.95, 0).lerp(new THREE.Vector3(OKULER.x - 0.1, OKULER.y + 0.02, 0), dekat)
    ctx.cam.position.copy(L(dari)); ctx.cam.lookAt(L(ke))
  } else {
    // di dalam teleskop: pandangan mendekat ke Bulan
    const zoom = smooth(13.2, 17.5, u)
    const mata = OKULER.clone().addScaledVector(TELESKOP_ARAH, (BULAN_JARAK - 2) * 0.78 * zoom)
    ctx.cam.position.copy(L(mata)); ctx.cam.lookAt(L(M.clone().add(new THREE.Vector3(0, -0.35 * zoom, 0.25 * zoom))))
  }
  const r = u < 4.0 ? 2 : u < 4.5 ? 0.75 * (1 - smooth(4.0, 4.5, u)) : u < 5.0 ? 2 * smooth(4.5, 5.0, u)
    : u < 12.3 ? 2 : u < 12.8 ? 0.75 * (1 - smooth(12.3, 12.8, u)) : u < 18.6 ? 0.44 * smooth(12.8, 13.4, u) : u < 19.2 ? 0.44 * (1 - smooth(18.6, 19.2, u)) : 2 * smooth(19.2, 19.8, u)
  ctx.tirai.material.uniforms.r.value = r
  const maju = new THREE.Vector3(0, 0, -1).applyQuaternion(ctx.cam.quaternion)
  ctx.tirai.position.copy(ctx.cam.position).addScaledVector(maju, 0.2); ctx.tirai.quaternion.copy(ctx.cam.quaternion)
}

// Galaksi (umum): galaksi spiral berbatang, empat lengan berwarna ungu, merah muda, dan toska dengan awan gas bercahaya,
// dibuat seperti adegan Bima Sakti dan Andromeda (kamera berkeliling)
function galaksiUmum() {
  const n = 15000, rnd = acak('galaksi-umum'), pos = new Float32Array(n * 3), col = new Float32Array(n * 3)
  const inti = new THREE.Color('#FFF0C8'), lengan = [new THREE.Color('#B48CFF'), new THREE.Color('#FF8CC8'), new THREE.Color('#6FE3D8'), new THREE.Color('#9FB8FF')], c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    let x, z, r
    if (i % 6 === 0) { // batang di tengah
      x = (rnd() - 0.5) * 1.6; z = (rnd() - 0.5) * 0.35 * (1 - Math.abs(x) / 0.9); r = Math.abs(x)
    } else {
      r = 0.75 + Math.pow(rnd(), 0.8) * 2.4
      const l = i % 4, sudut = (l % 2) * Math.PI + (l > 1 ? 0.35 : 0) + (r - 0.75) * 1.5 + (rnd() - 0.5) * (0.8 + r * 0.18)
      x = Math.cos(sudut) * r + (rnd() - 0.5) * 0.15; z = Math.sin(sudut) * r + (rnd() - 0.5) * 0.15
    }
    const tebalnya = (1 - Math.min(r, 3) / 3.2) * 0.3 + 0.03
    pos.set([x, (rnd() - 0.5) * tebalnya, z], i * 3)
    c.copy(inti).lerp(lengan[i % 4], smooth(0.3, 1.8, r)).multiplyScalar(0.28 + rnd() * 0.42)
    col.set([c.r, c.g, c.b], i * 3)
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const titik = new THREE.Points(geo, new THREE.PointsMaterial({ map: tekstur('titik'), size: 0.036, vertexColors: true, transparent: true, depthWrite: false, blending: ADD }))
  const gas = Array.from({ length: 48 }, (_, i) => { const r = 0.9 + rnd() * 2.1, a = (i % 2) * Math.PI + (i % 4 > 1 ? 0.35 : 0) + (r - 0.75) * 1.5; const s = sinar(['#B48CFF', '#FF6FB0', '#5FE0D0'][i % 3], 0.6 + rnd() * 0.9, 'awan', 0.09); s.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); return s })
  const pusat = grup(titik, ...gas, sinar('#FFE9B8', 1.8, 'sinar', 0.85), sinar('#FFFFFF', 0.55))
  pusat.rotation.x = 0.45
  const g = grup(pusat)
  g.userData.tick = (t) => { pusat.rotation.y = t * 0.07 }
  return g
}

/* ---------- revisi 7: asteroid dan bendera di Bulan ---------- */

// Asteroid: batu besar tak beraturan penuh kawah yang berputar pelan di angkasa gelap, ditemani batu-batu kecil
function batuKawah(r, seed, warna = '#7A6D62') {
  const geo = new THREE.IcosahedronGeometry(r, 5), rnd = acak(seed), p = geo.attributes.position, v = new THREE.Vector3()
  const kawah = Array.from({ length: 16 }, () => ({ arah: new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize(), besar: 0.08 + rnd() * 0.22, dalam: 0.04 + rnd() * 0.06 }))
  const bentuk = [new THREE.Vector3(1.35, 0.85, 1.0), new THREE.Vector3(rnd(), rnd(), rnd()).normalize()]
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = v.clone().normalize()
    let s = 1 + Math.sin(n.x * 4 + n.y * 2) * 0.1 + Math.sin(n.z * 5 + n.x) * 0.07 + Math.sin(n.y * 9) * 0.025 + n.dot(bentuk[1]) * 0.12
    for (const k of kawah) {
      const d = 1 - n.dot(k.arah) // 0 di tengah kawah
      const rr = k.besar * k.besar
      if (d < rr) s -= k.dalam * (1 - d / rr) // cekungan
      else if (d < rr * 1.6) s += k.dalam * 0.35 * (1 - (d - rr) / (rr * 0.6)) // bibir kawah
    }
    v.copy(n).multiplyScalar(r * s).multiply(bentuk[0]); p.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  const tex = kanvas(512, 256, (c, w, h) => {
    const rr = acak(seed + 'tex'); c.fillStyle = warna; c.fillRect(0, 0, w, h)
    for (let k = 0; k < 700; k++) { c.fillStyle = rr() < 0.5 ? `rgba(40,32,28,${0.1 + rr() * 0.2})` : `rgba(200,185,170,${0.08 + rr() * 0.15})`; c.beginPath(); c.arc(rr() * w, rr() * h, 1 + rr() * 6, 0, TAU); c.fill() }
  })
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0.05 }))
  m.castShadow = true
  return m
}
function asteroidAdegan() {
  const besar = batuKawah(1.25, 'asteroid-besar')
  const rnd = acak('serpih')
  const kecil = Array.from({ length: 9 }, (_, i) => {
    const b = batu(0.06 + rnd() * 0.14, i % 2 ? '#6B5A4E' : '#8C7B6B', 'serpih' + i)
    b.userData = { jarak: 2.2 + rnd() * 1.4, laju: 0.12 + rnd() * 0.15, fase: rnd() * TAU, y: (rnd() - 0.5) * 1.2, putar: 0.5 + rnd() }
    return b
  })
  const matahari = sinar('#FFE9B0', 3.2, 'sinar', 0.5); matahari.position.set(-4.5, 2.6, -5)
  const g = grup(besar, ...kecil, matahari)
  g.userData.tick = (t) => {
    besar.rotation.set(t * 0.18, t * 0.31, t * 0.07)
    besar.position.y = Math.sin(t * 0.5) * 0.08
    kecil.forEach((b) => { const d = b.userData, a = d.fase + t * d.laju; b.position.set(Math.cos(a) * d.jarak, d.y + Math.sin(a * 2) * 0.1, Math.sin(a) * d.jarak * 0.6); b.rotation.set(t * d.putar, t * d.putar * 0.7, 0) })
  }
  return g
}

// Bendera di Bulan: astronot berjalan di permukaan Bulan sambil membawa bendera, menancapkannya (debu Bulan terangkat),
// lalu mundur dan melambai. Bumi tampak di langit hitam. Benderanya Merah Putih dengan batang mendatar di atas
// (di Bulan tidak ada angin, jadi bendera dipasang dengan batang supaya terbentang).
const BENDERA_SIKLUS = 11
function astronotBerdiri() {
  const putih = bahan('#F4F5F7', { kasar: 0.5 }), abu = bahan('#9AA3AE', { kasar: 0.5 }), sarung = bahan('#DDE1E7', { kasar: 0.6 })
  const kaca = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24, -Math.PI / 2, Math.PI, 0, Math.PI * 0.8), bahan('#F2B33D', { logam: 0.95, kasar: 0.12 }))
  kaca.position.x = 0.07
  const helm = poros([0, 1.42, 0], bola(0.26, putih, [0, 0, 0]), kaca, tabung(0.18, 0.2, 0.08, abu, [0, -0.25, 0]))
  const badan = grup(kotak(0.34, 0.5, 0.46, putih, [0, 0.98, 0], null, 0.14), kotak(0.2, 0.55, 0.42, bahan('#E3E6EB'), [-0.26, 1.02, 0], null, 0.06),
    kotak(0.04, 0.14, 0.22, bahan('#3A4252'), [0.18, 1.0, 0], null, 0.02), ...['#3CFF9E', '#FF4F4F'].map((w, i) => bola(0.02, unik(w, { sinar: w, kuat: 1 }), [0.205, 1.03, -0.05 + i * 0.08])),
    kotak(0.05, 0.1, 0.12, bahan('#E8403A'), [0.16, 1.17, 0.16], null, 0.01))
  const kaki = (s) => poros([0, 0.72, s * 0.13], kapsulAntara([0, 0, 0], [0, -0.55, 0], 0.1, putih), kotak(0.26, 0.12, 0.17, bahan('#6E747E'), [0.04, -0.64, 0], null, 0.04))
  const lengan = (s) => poros([0, 1.18, s * 0.29], kapsulAntara([0, 0, 0], [0, -0.46, 0], 0.075, putih), bola(0.085, sarung, [0, -0.52, 0]))
  const kakiK = kaki(1), kakiKa = kaki(-1), lenganD = lengan(1), lenganB = lengan(-1)
  const g = grup(badan, helm, kakiK, kakiKa, lenganD, lenganB)
  g.userData = { kakiK, kakiKa, lenganD, lenganB, helm }
  return g
}
function benderaModel() {
  const tex = kanvas(128, 86, (c, w, h) => { c.fillStyle = '#E3262E'; c.fillRect(0, 0, w, h / 2); c.fillStyle = '#FFFFFF'; c.fillRect(0, h / 2, w, h / 2) })
  // kain sedikit bergelombang (tetap, karena tanpa angin)
  const geo = new THREE.PlaneGeometry(0.75, 0.5, 16, 4)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin((x + 0.375) * 9) * 0.025 * (x + 0.375)) }
  geo.computeVertexNormals(); geo.translate(0.375, -0.25, 0)
  const kain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 }))
  kain.position.set(0.02, 1.7, 0)
  const tiang = tabung(0.018, 0.018, 1.85, bahan('#D7DCE3', { logam: 0.7, kasar: 0.3 }), [0, 0.92, 0], null, 12)
  const batang = tabung(0.012, 0.012, 0.78, bahan('#D7DCE3', { logam: 0.7 }), [0.39, 1.71, 0], [0, 0, Math.PI / 2], 8)
  const g = grup(tiang, batang, kain)
  g.userData.kain = kain
  return g
}
function permukaanBulan() {
  const tex = kanvas(512, 512, (c, w, h) => {
    const rnd = acak('debu-bulan'); c.fillStyle = '#8F8C86'; c.fillRect(0, 0, w, h)
    for (let k = 0; k < 1400; k++) { c.fillStyle = rnd() < 0.5 ? `rgba(80,78,74,${0.08 + rnd() * 0.16})` : `rgba(215,212,205,${0.08 + rnd() * 0.16})`; c.beginPath(); c.arc(rnd() * w, rnd() * h, 1 + rnd() * 5, 0, TAU); c.fill() }
  })
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 2)
  const geo = new THREE.PlaneGeometry(12, 7, 120, 70); geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position, rnd = acak('kawah-bulan')
  const kawah = Array.from({ length: 12 }, () => [(rnd() - 0.5) * 11, (rnd() - 0.5) * 5.5 - 0.8, 0.25 + rnd() * 0.7])
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    let y = Math.sin(x * 0.6 + z * 0.4) * 0.06 + Math.max(0, -z - 1.5) * 0.18
    for (const [kx, kz, kr] of kawah) { const d = Math.hypot(x - kx, z - kz) / kr; if (d < 1) y -= (1 - d * d) * kr * 0.18; else if (d < 1.4) y += (1 - (d - 1) / 0.4) * kr * 0.06 }
    p.setY(i, y)
  }
  geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }))
  m.receiveShadow = true
  return m
}
function benderaBulan() {
  const tanah = permukaanBulan()
  const orang = astronotBerdiri()
  const bendera = benderaModel()
  const debu = semburan({ n: 50, warna: ['#E8E5DF', '#BDB9B2', '#8E8A84'], umur: 1.4, besar: [0.1, 0.45], sebar: 0.25, jenis: 'awan', opacity: 0.7, tambah: THREE.NormalBlending })
  const jejak = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.11), new THREE.MeshBasicMaterial({ color: '#77736D', transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(-2.6 + i * 0.3, 0.012, i % 2 ? -0.13 : 0.13); return m })
  const bumiLangit = bumi(0.5); bumiLangit.position.set(0.9, 2.0, -3.2)
  const g = grup(tanah, ...jejak, orang, bendera, debu, bumiLangit)
  const TANCAP_X = 0.35
  g.userData.tick = (t, dt) => {
    const u = t % BENDERA_SIKLUS
    const jalan = smooth(0, 3, u), mundur = smooth(5.6, 6.6, u)
    const x = -2.7 + jalan * (TANCAP_X - 0.45 + 2.7) - mundur * 0.55
    const melangkah = (u < 3 || (u > 5.6 && u < 6.6)) ? Math.sin(u * 7) : 0
    orang.position.set(x, Math.abs(melangkah) * 0.06, 0) // langkah melompat-lompat ringan seperti di Bulan
    orang.userData.kakiK.rotation.z = melangkah * 0.45; orang.userData.kakiKa.rotation.z = -melangkah * 0.45
    // bendera: dibawa di tangan kanan, diangkat, lalu ditancapkan ke tanah (tiang masuk 0,25 ke dalam tanah)
    const angkat = smooth(3.0, 3.6, u), tancap = smooth(3.7, 4.3, u)
    const by = u < 3 ? 0.05 + Math.abs(melangkah) * 0.06 : u < 4.3 ? 0.05 + angkat * 0.25 - tancap * 0.55 : -0.25
    bendera.position.set(u < 3 ? x + 0.45 : TANCAP_X, by, 0.3)
    bendera.rotation.z = -0.25 * (1 - smooth(3.0, 3.6, u))
    orang.userData.lenganD.rotation.z = u < 4.6 ? 0.55 + angkat * 0.5 - tancap * 0.25 : (u > 6.6 ? 2.6 + Math.sin(u * 8) * 0.35 : 0.2) // melambai setelah bendera berdiri
    orang.userData.lenganB.rotation.z = -melangkah * 0.4
    orang.userData.helm.rotation.y = u > 6.6 ? -0.5 : 0
    jejak.forEach((j) => { j.material.opacity = j.position.x < x - 0.1 && u < 9.5 ? 0.55 : 0 })
    if (dt && u > 4.0 && u < 4.5) debu.userData.pancar(dt, new THREE.Vector3(TANCAP_X, 0.05, 0.3), 70, [0, 0.4, 0])
  }
  return g
}

/* ---------- revisi 8: sabuk asteroid dan Alfa Centauri ---------- */

// permukaan bintang: tekstur bintik (granulasi) dengan tepi lebih gelap (limb darkening), menyala sendiri
function bolaBintang(r, warna, seed) {
  const [dasar, gelap, terang] = warna
  const tex = kanvas(512, 256, (c, w, h) => {
    const rnd = acak(seed); c.fillStyle = dasar; c.fillRect(0, 0, w, h)
    for (let k = 0; k < 2600; k++) { const x = rnd() * w, y = rnd() * h, s = 1 + rnd() * 4; for (const dx of [-w, 0, w]) { c.fillStyle = rnd() < 0.5 ? gelap : terang; c.globalAlpha = 0.18 + rnd() * 0.2; c.beginPath(); c.arc(x + dx, y, s, 0, TAU); c.fill() } }
    c.globalAlpha = 1
  })
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.ShaderMaterial({
    uniforms: { peta: { value: tex } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform sampler2D peta; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main(){ float mu = max(dot(normalize(vN), normalize(vV)), 0.0); vec3 c = texture2D(peta, vUv).rgb * (0.55 + 0.6 * pow(mu, 0.5));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }))
  return m
}
// pendar bintang yang tenang (tidak berkerlip): dua sprite lembut
function pendarBintang(warna, besar) {
  return grup(sinar(warna, besar, 'sinar', 0.55), sinar(warna, besar * 2.2, 'awan', 0.25))
}

// Sabuk asteroid: Matahari di tengah, ratusan batu beragam bentuk dan ukuran mengitarinya di antara orbit Mars dan Jupiter.
// Batu yang lebih dekat Matahari bergerak lebih cepat (seperti hukum Kepler), dan tiap batu berputar sendiri.
function sabukAsteroid() {
  const matahari = grup(bolaBintang(0.55, ['#FFC23A', '#F07A1A', '#FFF2A0'], 'matahari-sabuk'), pendarBintang('#FFC861', 2.6))
  const cahaya = new THREE.PointLight('#FFF1D6', 14, 0, 1.2)
  const rnd = acak('sabuk-asteroid')
  const bentuk = [0, 1, 2].map((k) => { const b = batu(1, '#8C7B6B', 'sabuk-bentuk' + k); return b.geometry })
  const bahanBatu = new THREE.MeshStandardMaterial({ color: '#7E7064', roughness: 0.95, metalness: 0.05 })
  const N = 260
  const data = Array.from({ length: N * 3 }, () => {
    const r = 2.3 + Math.pow(rnd(), 1.3) * 1.2 * (rnd() < 0.5 ? 1 : 0.85)
    return { r, a: rnd() * TAU, y: (rnd() - 0.5) * 0.28, s: 0.014 + Math.pow(rnd(), 4) * 0.075, sumbu: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), putar: 0.5 + rnd() * 2, warna: 0.55 + rnd() * 0.35 }
  })
  const grupBatu = bentuk.map((geo, k) => {
    const m = new THREE.InstancedMesh(geo, bahanBatu, N)
    const c = new THREE.Color()
    for (let i = 0; i < N; i++) { const d = data[k * N + i]; m.setColorAt(i, c.setRGB(d.warna, d.warna * 0.95, d.warna * 0.9)) }
    m.frustumCulled = false
    return m
  })
  const orbitGaris = (r, warna) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.006, r + 0.006, 160), new THREE.MeshBasicMaterial({ color: warna, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m }
  const mars = marsBola(0.16), jupiter = planetGaris(0.38, ['#EFE0C8', '#B9825A', '#E2C49C', '#A86E48', '#F2E3CB'], { bintik: '#C9553A' })
  const g = grup(matahari, cahaya, ...grupBatu, orbitGaris(1.6, '#FF8A5C'), orbitGaris(4.4, '#E8C49C'), mars, jupiter)
  const o = new THREE.Object3D()
  g.userData.tick = (t) => {
    matahari.children[0].rotation.y = t * 0.05
    grupBatu.forEach((m, k) => {
      for (let i = 0; i < N; i++) {
        const d = data[k * N + i], a = d.a + t * 0.9 * Math.pow(d.r / 2.3, -1.5) * 0.35
        o.position.set(Math.cos(a) * d.r, d.y, Math.sin(a) * d.r)
        o.quaternion.setFromAxisAngle(d.sumbu, t * d.putar)
        o.scale.set(d.s * 1.3, d.s, d.s * 0.9)
        o.updateMatrix(); m.setMatrixAt(i, o.matrix)
      }
      m.instanceMatrix.needsUpdate = true
    })
    const am = t * 0.45, aj = t * 0.08 + 2
    mars.position.set(Math.cos(am) * 1.6, 0, Math.sin(am) * 1.6); mars.rotation.y = t * 0.5
    jupiter.position.set(Math.cos(aj) * 4.4, 0, Math.sin(aj) * 4.4)
  }
  return g
}

// Alfa Centauri: dua bintang mirip Matahari (A kuning lebih besar, B jingga) saling mengitari titik tengahnya,
// dan Proxima Centauri, bintang katai merah kecil, jauh di luar dan bergerak pelan. Pendarnya tenang, tanpa kerlip.
function alfaCentauri() {
  const A = grup(bolaBintang(0.5, ['#FFE48A', '#E0A92E', '#FFF8D6'], 'alfa-a'), pendarBintang('#FFE08A', 2.2))
  const B = grup(bolaBintang(0.38, ['#FFB45A', '#D9731E', '#FFE0B0'], 'alfa-b'), pendarBintang('#FFAE5C', 1.7))
  const P = grup(bolaBintang(0.13, ['#FF5A40', '#A82A18', '#FF9A80'], 'proxima'), pendarBintang('#FF5A40', 0.75))
  const lintas = (rx, rz, warna, op = 0.22) => {
    const pts = Array.from({ length: 129 }, (_, i) => { const a = (i / 128) * TAU; return new THREE.Vector3(Math.cos(a) * rx, 0, Math.sin(a) * rz) })
    return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: warna, transparent: true, opacity: op }))
  }
  const orbitA = lintas(0.75, 0.6, '#FFE08A'), orbitB = lintas(1.05, 0.84, '#FFAE5C'), orbitP = lintas(2.7, 2.2, '#FF7A60', 0.15)
  const pasangan = grup(A, B, orbitA, orbitB)
  const g = grup(pasangan, P, orbitP)
  g.rotation.x = 0.25
  g.userData.tick = (t) => {
    const a = t * 0.5
    // keduanya mengitari titik tengah bersama; B lebih ringan jadi lintasannya lebih besar dan selalu di seberang A
    A.position.set(Math.cos(a) * 0.75, 0, Math.sin(a) * 0.6)
    B.position.set(-Math.cos(a) * 1.05, 0, -Math.sin(a) * 0.84)
    A.children[0].rotation.y = t * 0.15; B.children[0].rotation.y = t * 0.2; P.children[0].rotation.y = t * 0.3
    const ap = t * 0.06 + 0.8
    P.position.set(Math.cos(ap) * 2.7, 0, Math.sin(ap) * 2.2)
  }
  return g
}

/* ---------- resep ---------- */
const GELAP = '#03040C', MALAM = '#0A1430'
const adegan = (buat, o = {}) => ({
  buat: () => semua(buat()),
  panggung: 'kosong',
  latar: o.latar ?? GELAP,
  ukuran: o.ukuran ?? 2,
  kamera: o.kamera ?? 'depan',
  jarak: o.jarak ?? 1,
  siap: (ctx) => {
    if (o.malam !== false) malam(ctx, o.terang ?? 0.45)
    ctx.bintang = bintangLatar(ctx.scene, o.bintang ?? {})
    o.siap?.(ctx)
  },
  gerak: (t, ctx, dt) => { ctx.bintang?.(dt); o.gerak?.(t, ctx, dt) },
})
// kamera ditaruh di titik tertentu dari model (koordinat model sebelum diperkecil)
const kameraDi = (dari, ke) => (ctx) => {
  ctx.cam.position.copy(ctx.model.localToWorld(new THREE.Vector3(...dari)))
  ctx.cam.lookAt(ctx.model.localToWorld(new THREE.Vector3(...ke)))
}

const resepLuncur = (buat, { jarak = 9.5, tengah = 1.6 } = {}) => adegan(buat, {
    latar: '#8FD0F5', malam: false, bintang: { n: 900 },
    siap: (ctx) => {
      // awan di sepanjang jalur terbang (dipasang setelah model diperkecil, jadi tidak memengaruhi ukurannya)
      const rnd = acak('awan-roket')
      for (let i = 0; i < 26; i++) { const a = sinar('#FFFFFF', 2.5 + rnd() * 3, 'awan', 0.9); a.material.blending = THREE.NormalBlending; a.position.set((rnd() - 0.5) * 9, 5 + rnd() * 28, -2.5 - rnd() * 3 + (i % 3 === 0 ? 4 : 0)); ctx.model.add(a) }
      ctx.titik = ctx.scene.children.find((o) => o.isPoints)
      ctx.langit = [new THREE.Color('#8FD0F5'), new THREE.Color('#03040C')]
      ctx.camY = 1.6
    },
    gerak: (t, ctx) => {
      const r = ctx.model.userData.roket, u = t % ROKET_SIKLUS, s = Math.max(0, u - 1.5)
      const y = 0.32 + 0.55 * s * s // sama dengan rumus di luncuran(); dihitung di sini karena gerak() jalan sebelum tick()
      // kamera ikut naik; saat melaju kendaraan sedikit di atas tengah, seperti kamera tertinggal
      ctx.camY = y + tengah - 0.5 * smooth(1.5, 4, u)
      ctx.cam.position.copy(ctx.model.localToWorld(new THREE.Vector3(1.2, ctx.camY + 0.4, jarak)))
      ctx.cam.lookAt(ctx.model.localToWorld(new THREE.Vector3(r ? r.position.x * 0.6 : 0, ctx.camY, 0)))
      const gelap = smooth(8, 38, y)
      ctx.scene.background.copy(ctx.langit[0]).lerp(ctx.langit[1], gelap)
      if (ctx.titik) ctx.titik.material.opacity = gelap
    },
  })

const RESEP = {
  Aurora: adegan(aurora, { latar: MALAM, siap: kameraDi([0, 1.0, 5.2], [0, 1.5, -1]) }),
  'Bintang jatuh': adegan(bintangJatuh, { latar: MALAM, siap: kameraDi([0, 1.0, 5.4], [0, 1.9, -1]) }),
  Meteorit: adegan(meteorit, { latar: MALAM, siap: kameraDi([0, 1.5, 5.4], [0, 1.4, -0.5]) }),
  Nebula: adegan(nebula, { siap: kameraDi([0, 0, 7.5], [0, 0, 0]) }),
  Satelit: adegan(satelit, { siap: kameraDi([0.3, 1.6, 7.4], [0, 0.6, 0]), terang: 0.7 }),
  'Bima Sakti': adegan(bimaSakti, {
    siap: kameraDi([0, 2.2, 5], [0, 0, 0]),
    gerak: (t, ctx) => {
      const a = t * 0.12, r = 5.6 + Math.sin(t * 0.2) * 0.6, y = 2.2 + Math.sin(t * 0.15) * 1.4
      ctx.cam.position.copy(ctx.model.localToWorld(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)))
      ctx.cam.lookAt(ctx.model.localToWorld(new THREE.Vector3(0, 0, 0)))
    },
  }),
  Roket: resepLuncur(roketAdegan),
  'Pesawat ulang-alik': resepLuncur(ulangAlikAdegan, { jarak: 11.5, tengah: 2.1 }),
  Astronot: adegan(astronotKabin, {
    bintang: { laju: 6, arah: [-1, 0, 0] }, terang: 0.75,
    // kamera bergantian: jauh (roket utuh, Bulan di depan, Bumi di belakang) lalu mendekat ke kabin melihat astronot mengemudi
    gerak: (t, ctx) => {
      const d = 0.5 - 0.5 * Math.cos((t / 16) * TAU), dekat = smooth(0.15, 0.85, d)
      const dari = new THREE.Vector3(0.7, 2.0, 16).lerp(new THREE.Vector3(0.6, 1.0, 5.4), dekat)
      const ke = new THREE.Vector3(0.7, 0.2, -0.8).lerp(new THREE.Vector3(0.25, -0.05, 0), dekat)
      ctx.cam.position.copy(ctx.model.localToWorld(dari)); ctx.cam.lookAt(ctx.model.localToWorld(ke))
    },
  }),
  'Wahana antariksa': adegan(wahanaAdegan, { siap: kameraDi([0.6, 1.4, 9.5], [0, 0.2, -1.5]), bintang: { laju: 1.5, arah: [-1, 0, 0] }, terang: 0.75 }),
  Teleskop: adegan(teleskopAdegan, {
    latar: MALAM, terang: 0.55,
    siap: (ctx) => {
      const okuler = ctx.model.userData.okuler
      const langit = langitLensa()
      const pusat = okuler.clone().addScaledVector(TELESKOP_ARAH, 30)
      langit.position.copy(pusat); langit.lookAt(okuler); langit.visible = false
      ctx.model.add(langit)
      ctx.langitLensa = langit
      ctx.tirai = tiraiLensa(ctx.scene)
      ctx.okuler = okuler
    },
    gerak: (t, ctx) => {
      const u = t % TELESKOP_SIKLUS, L = (x, y, z) => ctx.model.localToWorld(new THREE.Vector3(x, y, z))
      const lensa = u > 5.3 && u < 12.5
      ctx.langitLensa.visible = lensa
      ctx.model.userData.teleskop.visible = !lensa // kamera ada di dalam tabung teleskop
      ctx.langitLensa.userData.tick(t)
      // jari-jari tirai: terbuka penuh, menutup saat kamera sampai di mata, membuka jadi lingkaran lensa, menutup, lalu terbuka lagi
      const r = u < 4.6 ? 2 : u < 5.3 ? 0.75 * (1 - smooth(4.6, 5.3, u)) : u < 12.5 ? 0.44 * smooth(5.3, 6.0, u) * (1 - smooth(11.9, 12.5, u)) : 2 * smooth(12.5, 13.3, u)
      ctx.tirai.material.uniforms.r.value = r
      if (lensa) {
        const ok = ctx.okuler, a = (u - 5.3) * 0.05
        const arah = TELESKOP_ARAH.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(a * 3) * 0.06).add(new THREE.Vector3(0, Math.sin(a * 2) * 0.03, 0))
        ctx.cam.position.copy(L(ok.x, ok.y, ok.z))
        ctx.cam.lookAt(L(ok.x + arah.x * 30, ok.y + arah.y * 30, ok.z + arah.z * 30))
      } else {
        // kamera pihak ketiga; menjelang mengintip, kamera mendekat ke kepala anak
        const dekat = smooth(3.6, 5.2, u) * (u < 12.5 ? 1 : 0)
        const ok = ctx.okuler
        const dari = new THREE.Vector3(-0.4, 1.5, 6.4).lerp(new THREE.Vector3(ok.x - 0.55, ok.y + 0.15, 0.9), dekat)
        const ke = new THREE.Vector3(-0.3, 0.95, 0).lerp(new THREE.Vector3(ok.x - 0.1, ok.y + 0.02, 0), dekat)
        ctx.cam.position.copy(L(dari.x, dari.y, dari.z)); ctx.cam.lookAt(L(ke.x, ke.y, ke.z))
      }
      const maju = new THREE.Vector3(0, 0, -1).applyQuaternion(ctx.cam.quaternion)
      ctx.tirai.position.copy(ctx.cam.position).addScaledVector(maju, 0.2); ctx.tirai.quaternion.copy(ctx.cam.quaternion)
    },
  }),
  Meteor: adegan(meteorAdegan, { siap: kameraDi([-1.0, 0.9, 7.8], [-1.3, 0, 0]), bintang: { laju: 7, arah: [-1, 0, 0] } }),
  Komet: adegan(komet, { siap: kameraDi([-1.8, 0.9, 8.5], [-1.7, 0, 0]), bintang: { laju: 3, arah: [-1, -0.1, 0] } }),
  Parabola: adegan(parabola, { latar: MALAM, siap: kameraDi([1.6, 3.6, 11.5], [1.4, 2.7, 0]), terang: 0.7 }),
  'Stasiun luar angkasa': adegan(stasiun, { siap: kameraDi([0.6, 2.9, 8.2], [0, 0.9, 0]), terang: 0.7 }),
  Observatorium: adegan(observatorium, {
    latar: MALAM, terang: 0.55,
    gerak: (t, ctx) => {
      const a = t * 0.25
      ctx.cam.position.copy(ctx.model.localToWorld(new THREE.Vector3(Math.sin(a) * 8.5, 3.6, Math.cos(a) * 8.5)))
      ctx.cam.lookAt(ctx.model.localToWorld(new THREE.Vector3(0, 1.3, 0)))
    },
  }),
  'Modul pendarat': adegan(modulPendarat, { malam: false, siap: kameraDi([0, 2.6, 9.5], [0, 1.2, 0]), bintang: { n: 900 } }),
  'Piring terbang': adegan(piringTerbang, { latar: MALAM, siap: kameraDi([0, 2.4, 9.8], [0, 1.4, 0]), terang: 0.5 }),
  'Planet bercincin': adegan(planetCincin({ r: 1.3, garis: ['#F6B77A', '#E8925A', '#F9CFA0', '#D9784A', '#F3BE8C'], bintik: '#C8603A', cincin: '#F2C9E8', miring: 0.45, bulan: [[0.12, 2.9, 0.5, '#B9B2C8'], [0.08, 3.4, 0.32, '#C9C0B2']] }), {
    terang: 0.95, gerak: kameraOrbit(10.5, 1.8, 0.12),
  }),
  Saturnus: adegan(planetCincin({ r: 1.3, garis: ['#F2E1B0', '#D9BE7E', '#F6E8C2', '#C9A867', '#EEDCAA', '#D4B77A'], bintik: '#FFF6DA', cincin: '#E8D3A0', miring: 0.47, bulan: [[0.16, 3.1, 0.35, '#E3A24A'], [0.08, 2.6, 0.55, '#DEDCD9']] }), {
    terang: 0.95, gerak: kameraOrbit(10.5, 1.7, 0.12),
  }),
  Uranus: adegan(planetCincin({ r: 1.2, garis: ['#A8EAF0', '#94E0E6', '#B9F2F5', '#9CE4EA'], bintik: '#C9F7FA', cincin: '#CFF6F8', miring: 1.7, bulan: [[0.1, 2.7, 0.4, '#B3A79C'], [0.09, 3.2, 0.28, '#9C9086']] }), {
    terang: 0.95, gerak: kameraOrbit(10, 1.3, 0.12),
  }),
  'Penjelajah Mars': adegan(penjelajahMars, { malam: false, siap: kameraDi([1.9, 1.5, 5.6], [-0.1, 0.55, 0]), bintang: { n: 700 } }),
  Andromeda: adegan(andromeda, {
    gerak: (t, ctx) => {
      const a = t * 0.1, r = 7.8 + Math.sin(t * 0.2) * 0.6, y = 2.2 + Math.sin(t * 0.15) * 1.2
      ctx.cam.position.copy(ctx.model.localToWorld(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)))
      ctx.cam.lookAt(ctx.model.localToWorld(new THREE.Vector3(0, 0, 0)))
    },
  }),
  Galaksi: adegan(galaksiUmum, {
    gerak: (t, ctx) => {
      const a = t * 0.11, r = 6.4 + Math.sin(t * 0.2) * 0.6, y = 2.4 + Math.sin(t * 0.15) * 1.3
      ctx.cam.position.copy(ctx.model.localToWorld(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)))
      ctx.cam.lookAt(ctx.model.localToWorld(new THREE.Vector3(0, 0, 0)))
    },
  }),
  Asteroid: adegan(asteroidAdegan, { terang: 0.9, gerak: kameraOrbit(7.5, 1.0, 0.1) }),
  'Bendera di Bulan': adegan(benderaBulan, { malam: false, siap: kameraDi([0.5, 1.5, 5.6], [-0.1, 1.0, 0]), bintang: { n: 900 } }),
  'Sabuk asteroid': adegan(sabukAsteroid, { terang: 0.35, gerak: kameraOrbit(12.5, 5.0, 0.08) }),
  'Alfa Centauri': adegan(alfaCentauri, { gerak: kameraOrbit(9.5, 2.6, 0.1) }),
  'Lubang hitam': adegan(lubangHitam, {
    gerak: (t, ctx) => {
      const a = t * 0.08
      ctx.cam.position.copy(ctx.model.localToWorld(new THREE.Vector3(Math.sin(a) * 8, 2.2 + Math.sin(t * 0.2) * 0.6, Math.cos(a) * 8)))
      ctx.cam.lookAt(ctx.model.localToWorld(new THREE.Vector3(0, 0, 0)))
      // cincin cahaya selalu menghadap kamera
      const c = ctx.model.userData.cincin, q = new THREE.Quaternion()
      c.parent.getWorldQuaternion(q); c.quaternion.copy(q.invert().multiply(ctx.cam.quaternion))
    },
  }),
  'Bulan purnama': adegan(bulanAdegan(false), { latar: GELAP, terang: 0.55, siap: bulanSiap, gerak: bulanGerak }),
  'Bulan sabit': adegan(bulanAdegan(true), { latar: GELAP, terang: 0.55, siap: bulanSiap, gerak: bulanGerak }),
}
export const NAMA_3D = Object.keys(RESEP)
export function resep(item) { return RESEP[item.nama] ?? null }
