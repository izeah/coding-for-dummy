import { THREE, bahan, unik, kotak, tabung, bola, kerucut, donat, putar, pipa, grup, poros, kanvas, acak, TAU } from './alat.js'

/* Adegan 3D untuk benda angkasa di Kenal kata (kartu besar): aurora, bintang jatuh, meteorit, nebula, satelit, Bima Sakti,
   astronot, meteor, komet, parabola, stasiun luar angkasa, observatorium, modul pendarat, piring terbang,
   roket, teleskop, wahana antariksa.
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
    const ct = kanvas(256, 8, (c, w) => { for (let x = 0; x < w; x++) { const a = 0.25 + 0.6 * Math.abs(Math.sin(x * 0.09) * Math.sin(x * 0.023)); c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(x, 0, 1, 8) } })
    const uv = geo.attributes.uv, p = geo.attributes.position
    for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (d - r * 1.35) / (r * 0.85), 0.5) }
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: ct, color: cincin, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 }))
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

// Roket: meluncur dari landasan, asap mengepul, lalu terbang menembus awan sampai langit menjadi gelap dan berbintang.
// Kamera ikut naik bersama roket (lihat resep), jadi tanah tampak menjauh dan awan lewat ke bawah.
const ROKET_SIKLUS = 12
function roketAdegan() {
  const tanah = tabung(5, 5, 0.1, bahan('#5DA84E', { kasar: 1 }), [0, -0.05, 0], null, 48)
  const landasan = grup(tabung(1.1, 1.2, 0.3, bahan('#9AA3AE', { kasar: 0.8 }), [0, 0.15, 0], null, 32), tabung(0.6, 0.6, 0.32, bahan('#4A515C'), [0, 0.16, 0], null, 24))
  const besi = bahan('#E86A2A', { logam: 0.5, kasar: 0.4 })
  const menara = grup(
    ...[[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].map(([x, z]) => kotak(0.06, 3.6, 0.06, besi, [x, 1.8, z], null, 0)),
    ...Array.from({ length: 9 }, (_, i) => kotak(0.56, 0.05, 0.56, besi, [0, 0.3 + i * 0.4, 0], null, 0)),
    kotak(0.9, 0.08, 0.1, besi, [0.55, 2.6, 0], null, 0),
  )
  menara.position.set(-1.35, 0, -0.2)
  const roket = badanRoket()
  const api = lidahApi()
  const percik = semburan({ n: 70, umur: 0.5, besar: [0.3, 0.9], sebar: 0.18, tambah: THREE.NormalBlending, opacity: 0.8 })
  const asap = semburan({ n: 90, warna: ['#FFFFFF', '#E6E6E6', '#B9B9B9', '#8A8A8A'], umur: 2.6, besar: [0.5, 2.0], sebar: 0.6, jenis: 'awan', opacity: 0.85, tambah: THREE.NormalBlending })
  const g = grup(tanah, landasan, menara, roket, api, percik, asap)
  g.userData.roket = roket
  g.userData.tick = (t, dt) => {
    const u = t % ROKET_SIKLUS
    const nyala = smooth(0.2, 1.0, u), s = Math.max(0, u - 1.5)
    const y = 0.32 + 0.55 * s * s
    const getar = u < 2.5 ? Math.sin(t * 60) * 0.015 * nyala : 0
    roket.position.set(getar + Math.sin(s * 0.4) * s * 0.05, y, 0)
    roket.rotation.z = -smooth(3, 10, u) * 0.12
    api.position.copy(roket.position); api.rotation.z = roket.rotation.z
    const kuat = nyala * (0.85 + Math.sin(t * 37) * 0.1 + Math.sin(t * 23) * 0.06)
    api.scale.set(kuat, kuat * (1 + smooth(1.5, 4, u) * 0.6), kuat)
    menara.children[menara.children.length - 1].position.x = 0.55 - smooth(0.2, 1.2, u) * 0.4 // lengan penyangga membuka
    if (dt) {
      percik.userData.pancar(dt, new THREE.Vector3(roket.position.x, y - 0.1, 0), 130 * nyala, [0, -5, 0])
      const dekat = y < 3 ? 1 : 0
      asap.userData.pancar(dt, new THREE.Vector3(0, 0.35, 0), 70 * nyala * dekat, [(Math.sin(t * 13) > 0 ? 1 : -1) * 1.4, 0.15, (Math.sin(t * 7) > 0 ? 0.5 : -0.5)])
    }
  }
  return g
}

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
  g.userData = { kakiK, kakiKa, badan, lenganD, lenganB }
  return g
}
function teleskopAdegan() {
  const bukit = tanahMalam({ pohon: 7, warna: '#1E3A42' })
  const hitam = bahan('#2A2F38', { logam: 0.4, kasar: 0.4 })
  const kaki = [0, 1, 2].map((i) => { const a = (i / 3) * TAU + 0.4; return pipa([[0, 1.3, 0], [Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55]], 0.025, bahan('#C9CED6', { logam: 0.6 })) })
  const tabungT = grup(
    tabung(0.11, 0.11, 1.6, bahan('#F4F5F7', { kasar: 0.3, logam: 0.2 }), [0, 0.3, 0]), tabung(0.135, 0.135, 0.32, hitam, [0, 1.02, 0]),
    tabung(0.13, 0.13, 0.05, bahan('#D9A93A', { logam: 0.8 }), [0, 0.55, 0]), tabung(0.05, 0.05, 0.16, hitam, [0, -0.56, 0]), tabung(0.035, 0.035, 0.1, bahan('#111'), [0, -0.67, 0]),
    poros([0.15, 0.45, 0], tabung(0.03, 0.03, 0.4, hitam, [0, 0, 0]), tabung(0.04, 0.04, 0.05, bahan('#7FD3FF', { kaca: 0.5 }), [0, 0.2, 0])),
  )
  const tabungPoros = poros([0, 1.32, 0], tabungT)
  tabungPoros.rotation.z = 0.62 - Math.PI / 2 // sumbu teleskop menengadah ke kanan atas (TELESKOP_ARAH)
  const teleskop = grup(...kaki, tabung(0.08, 0.08, 0.1, hitam, [0, 1.3, 0]), tabungPoros)
  teleskop.position.set(0.5, 0, 0)
  const anak = anakModel()
  const g = grup(bukit, teleskop, anak)
  // posisi mata di lensa okuler (koordinat model)
  const okuler = new THREE.Vector3(0.5, 1.32, 0).addScaledVector(TELESKOP_ARAH, -0.72)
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
  Roket: adegan(roketAdegan, {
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
      const r = ctx.model.userData.roket
      const y = r ? r.position.y : 0
      // kamera ikut naik; saat melaju roket sedikit di atas tengah, seperti kamera tertinggal
      ctx.camY = y + 1.6 - 0.5 * smooth(1.5, 4, t % ROKET_SIKLUS)
      ctx.cam.position.copy(ctx.model.localToWorld(new THREE.Vector3(1.2, ctx.camY + 0.4, 9.5)))
      ctx.cam.lookAt(ctx.model.localToWorld(new THREE.Vector3(r ? r.position.x * 0.6 : 0, ctx.camY, 0)))
      const gelap = smooth(8, 38, y)
      ctx.scene.background.copy(ctx.langit[0]).lerp(ctx.langit[1], gelap)
      if (ctx.titik) ctx.titik.material.opacity = gelap
    },
  }),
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
  'Modul pendarat': adegan(modulPendarat, { latar: '#6B3326', malam: false, siap: kameraDi([0, 2.6, 9.5], [0, 1.2, 0]), bintang: { n: 200 } }),
  'Piring terbang': adegan(piringTerbang, { latar: MALAM, siap: kameraDi([0, 2.4, 9.8], [0, 1.4, 0]), terang: 0.5 }),
}
export const NAMA_3D = Object.keys(RESEP)
export function resep(item) { return RESEP[item.nama] ?? null }
