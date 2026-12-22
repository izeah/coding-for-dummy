import { THREE, bahan, bola, kerucut, tabung, kotak, grup, poros, kanvas, acak, TAU } from './alat.js'
import { loft, ruas, bahanBulu, ik2, rumbai } from './loft.js'
import {
  berkaki4, duaMata, lubangHidung, telinga, tanduk, kuku, kakiTiang, bintik, sebar, dunia, kameraRendah,
  akasia, cemara, pohonDaun, batu, rumpun, hamparanRumput, jumbaiDi, bercak, cincin, selang, bunga, gunung, lingkar,
  kayuRebah, mDaun, kulit, jaring, resep, halus, lerp, taman,
} from './hewanMamalia.js'

/* Revisi 22 Des: sembilan hewan ternak dan hewan besar dibuat ulang mengikuti bentuk aslinya (hasil riset tiap hewan):
   gajah Afrika (telinga raksasa, punggung cekung, belalai beruas, gading), domba wol tebal, anjing golden retriever,
   keledai abu bertelinga panjang dan bermoncong putih, llama berleher panjang berwol (berjalan pace), rusa besar/moose
   (hidung menggantung, gelambir, tanduk pipih lebar), sapi perah Holstein hitam-putih, babi merah muda bermoncong cakram,
   dan kuda cokelat bersurai hitam yang berganti langkah walk -> trot -> gallop.
   Semua memakai kerangka berkaki4 dari hewanMamalia.js (badan loft mulus, kaki ber-IK, gaya.tapak = telapak tidak tergelincir);
   kuda memakai salinan berkaki4 yang gayanya bisa berganti sambil berjalan. Tiap hewan berdiri di tempat hidupnya:
   sabana Afrika bertanah merah berdebu (gajah meninggalkan jejak kaki dan debu), peternakan, padang domba, taman, desa kering,
   pegunungan Andes, hutan boreal, padang kuda. Resep di sini menimpa resep lama (hewan.js meng-assign file ini paling akhir). */

const sin = Math.sin, cos = Math.cos, PI = Math.PI

/* ---------- alat bersama ---------- */
// gumpal wol: bola-bola kecil di permukaan loft (satu InstancedMesh), untuk wol domba dan llama yang bergelombang
const geoGumpal = new THREE.IcosahedronGeometry(1, 1)
function gumpal(geo, o) {
  const { n = 200, u = [0, 1], v = [0, 1], r = [0.03, 0.05], warna = ['#F2EEE4'], seed = 'g', tanam = 0.45, pipih = 0.7 } = o
  const rnd = acak(seed)
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 })
  const im = new THREE.InstancedMesh(geoGumpal, m, n)
  const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const uu = u[0] + rnd() * (u[1] - u[0]), vv = (v[0] + rnd() * (v[1] - v[0]) + 2) % 1
    const { p, n: nn } = geo.userData.titik(uu, vv)
    const rr = r[0] + rnd() * (r[1] - r[0])
    q.setFromUnitVectors(up, nn)
    mat.compose(p.clone().addScaledVector(nn, rr * (1 - tanam)), q, new THREE.Vector3(rr, rr * pipih, rr))
    im.setMatrixAt(i, mat); im.setColorAt(i, c.set(warna[i % warna.length]))
  }
  im.castShadow = true; im.receiveShadow = true
  return im
}
// telinga terkulai (anjing, babi ujungnya): lembaran pipih menempel pipi, menggantung ke bawah
function telingaJatuh(o, s) {
  const t = telinga(o)
  const dalam = grup(t); dalam.rotation.y = PI / 2 // lembaran sekarang di bidang XY (tipis ke samping)
  const luar = grup(dalam); luar.rotation.z = PI // menggantung ke bawah
  const g = grup(luar); g.rotation.x = -s * (o.buka ?? 0.25)
  return g
}
// ekor tipis menjuntai dengan jumbai rambut di ujung (gajah, sapi, keledai)
function ekorJumbai(titik, r0, m, warna, o = {}) {
  const ujung = titik[titik.length - 1]
  const tuft = rumbai(Array.from({ length: o.n ?? 14 }, (_, i) => ({ p: [ujung[0], ujung[1] + (o.naik ?? 0.04), (i % 3 - 1) * r0 * 0.6], d: [((i % 5) - 2) * 0.12, -1, ((i % 4) - 1.5) * 0.15], s: 0.7 + (i % 4) * 0.12, c: warna[i % warna.length] })), { r: o.rJ ?? r0 * 1.2, panjang: o.pJ ?? 0.12, sisi: 4 })
  return grup(tanduk(titik, r0, m, { pangkat: 0.35 }), tuft)
}
// ganti bahan ruas kaki: b = betis/lengan bawah, c = tulang kering (cannon), k = telapak/kuku
function warnaiKaki(kaki, o) {
  for (const L of kaki) {
    if (o.b) L.s1.children[0].material = o.b
    if (o.c && L.c) L.s2.children[0].material = o.c
  }
}
// pola lukis
const wol = (gelap = 'rgba(120,100,70,0.22)', terang = 'rgba(255,255,255,0.45)', seed = 'wol') => (x, w, h) => {
  const rnd = acak(seed); x.lineWidth = 2
  for (let i = 0; i < 1700; i++) { x.strokeStyle = rnd() > 0.45 ? terang : gelap; x.beginPath(); x.arc(rnd() * w, rnd() * h, 2 + rnd() * 4, rnd() * TAU, rnd() * TAU + 4); x.stroke() }
}
const keriput = (warna = 'rgba(40,34,30,0.22)', n = 420, seed = 'kerut') => (x, w, h) => {
  const rnd = acak(seed); x.strokeStyle = warna
  for (let i = 0; i < n; i++) { const px = rnd() * w, py = rnd() * h, l = 6 + rnd() * 16; x.lineWidth = 0.8 + rnd() * 1.4; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + l * 0.5, py + (rnd() - 0.5) * 8, px + l, py + (rnd() - 0.5) * 4); x.stroke() }
}
const gabung = (...f) => (x, w, h) => f.forEach((g) => g(x, w, h))
// warna di ujung moncong (kanvas kepala: x = sepanjang kepala, ujung kanan = hidung)
const ujungMoncong = (warna, dari = 0.72, lembut = 0.08) => (x, w, h) => {
  const g = x.createLinearGradient((dari - lembut) * w, 0, (dari + lembut) * w, 0)
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, warna); x.fillStyle = g; x.fillRect((dari - lembut) * w, 0, w, h)
}
// pita di punggung (baris atas dan bawah kanvas): garis belut keledai, lis putih wajah kuda dan sapi
const pitaPunggung = (warna, lebar, dari = 0, sampai = 1) => (x, w, h) => { x.fillStyle = warna; x.fillRect(dari * w, 0, (sampai - dari) * w, lebar * h); x.fillRect(dari * w, h - lebar * h, (sampai - dari) * w, lebar * h) }

/* ---------- salinan kaki dan langkah dari hewanMamalia.js (untuk berkaki4 yang gayanya berganti) ---------- */
function tungkai(o, m) {
  const { hip, a, b, c = 0, ra, rb, rc = rb * 0.8, rk = rc * 0.9, kaki: buatKaki, depanAtas = 1.15 } = o
  const pangkal = poros(hip)
  pangkal.add(jaring(ruas(a, ra, rb, { depan: depanAtas, pipih: o.pipih ?? 1 }), m))
  const s1 = poros([0, -a, 0]); pangkal.add(s1)
  s1.add(jaring(ruas(b, rb, c ? rc : rk, { pipih: o.pipih ?? 1 }), m))
  const s2 = poros([0, -b, 0]); s1.add(s2)
  if (c) s2.add(jaring(ruas(c, rc, rk, { pipih: o.pipih ?? 1 }), m))
  const s3 = poros([0, -c, 0]); s2.add(s3)
  const kk = buatKaki()
  s3.add(kk.g)
  return { ...o, pangkal, s1, s2, s3, tinggi: kk.tinggi }
}
function jejak(f, duty, S, angkat) {
  if (f < duty) return { x: S / 2 - S * (f / duty), y: 0, ayun: 0, s: -1 }
  const s = (f - duty) / (1 - duty)
  return { x: -S / 2 + S * halus(s), y: angkat * sin(PI * s), ayun: sin(PI * s), s }
}
/* berkaki4 dengan gaya berganti: o.gayaDi(t) -> { off: [4 fase], duty, langkah, angkat, lipat: [d, b], bob, lambung(f) -> [naik, angguk], angguk }
   dan o.kecepatan(t). Fase maju sebanding kecepatan nyata (kec / skala * duty / langkah) sehingga telapak yang menapak
   selalu bergerak secepat tanah walau langkah dan iramanya berubah. */
function berkaki4Gaya(r, o) {
  const { m, mKaki = m } = o
  const akar = grup(), tubuh = grup(); akar.add(tubuh)
  const badan = jaring(loft(o.badan, { segU: 56, segV: 28 }), m); tubuh.add(badan)
  const ctx = { tubuh, akar, badan, m, mKaki }
  const kepala = poros(o.kepala.pivot)
  kepala.add(jaring(loft(o.kepala.potongan, { segU: 40, segV: 26 }), o.kepala.m ?? m))
  tubuh.add(kepala); ctx.kepala = kepala
  o.kepala.tambah?.(kepala, ctx)
  const ekor = o.ekor ? poros(o.ekor.pivot, o.ekor.buat(ctx)) : null
  if (ekor) tubuh.add(ekor)
  const kaki = []
  for (const [spek, depan] of [[o.kaki.depan, true], [o.kaki.belakang, false]]) for (const s of [1, -1]) {
    const t = tungkai({ ...spek, hip: [spek.hip[0], spek.hip[1], s * spek.hip[2]], depan }, mKaki)
    tubuh.add(t.pangkal); kaki.push(t)
  }
  ctx.kaki = kaki; ctx.ekor = ekor
  o.tambah?.(ctx)
  let fase = 0, kec = 0
  const atur = (t, dt) => {
    const k = akar.scale.x || 1
    const g = o.gayaDi(t)
    kec = dt ? lerp(kec, o.kecepatan(t), Math.min(1, dt * 2)) : o.kecepatan(t)
    r.kecepatan = kec
    fase = (fase + (dt * (kec / k) * g.duty) / g.langkah) % 1
    const lb = g.lambung ? g.lambung(fase) : [0, 0]
    const by = g.bob * cos(fase * TAU * 2) + lb[0]
    const pitch = sin(fase * TAU) * 0.012 + lb[1]
    tubuh.position.y = by; tubuh.rotation.z = pitch
    kaki.forEach((L, i) => {
      const f = (fase + g.off[i] + 4) % 1
      const j = jejak(f, g.duty, g.langkah, g.angkat * (L.depan ? 1 : 0.9))
      const fold = -(L.depan ? g.lipat[0] : g.lipat[1]) * j.ayun + (L.psi0 ?? 0)
      const Fx = L.hip[0] + j.x, Fy = j.y + L.tinggi
      const tx = Fx - L.c * sin(fold), ty = Fy + L.c * cos(fold)
      const cp = cos(pitch), sp = sin(pitch)
      const hx = L.hip[0] * cp - L.hip[1] * sp, hy = L.hip[0] * sp + L.hip[1] * cp + by
      const rx = tx - hx, ry = ty - hy
      const [a1, a2] = ik2(L.a, L.b, rx * cp + ry * sp, -rx * sp + ry * cp, L.depan ? -1 : 1)
      L.pangkal.rotation.z = a1; L.s1.rotation.z = a2
      L.s2.rotation.z = fold - (pitch + a1 + a2)
      L.s3.rotation.z = fold * 0.6 - fold
    })
    kepala.rotation.z = sin(fase * TAU * 2 + 0.6) * g.angguk - lb[1] * 0.8
    o.gerak?.(t, dt, { ...ctx, fase, kec, g })
  }
  akar.userData.tick = atur
  atur(0, 0)
  return akar
}

/* ---------- 1. GAJAH (gajah Afrika sabana: telinga raksasa seperti peta Afrika, punggung cekung, dahi miring, belalai beruas
   berujung dua jari, gading melengkung, kaki tiang, ekor berjumbai; berjalan pelan, telinga mengepak, debu dan jejak kaki) ---------- */
// telinga gajah: lembaran bentuk benua Afrika dari Shape yang diekstrusi tipis lalu dilengkungkan memeluk bahu
function telingaGajah(m, mDalam, s) {
  const sh = new THREE.Shape()
  sh.moveTo(0, 0.15)
  sh.splineThru([new THREE.Vector2(-0.1, 0.21), new THREE.Vector2(-0.26, 0.2), new THREE.Vector2(-0.38, 0.12), new THREE.Vector2(-0.43, -0.02), new THREE.Vector2(-0.4, -0.17),
    new THREE.Vector2(-0.3, -0.3), new THREE.Vector2(-0.17, -0.44), new THREE.Vector2(-0.1, -0.42), new THREE.Vector2(-0.07, -0.28), new THREE.Vector2(-0.02, -0.16), new THREE.Vector2(0, -0.1)])
  sh.lineTo(0, 0.15)
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.01, bevelSegments: 2, curveSegments: 28 })
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) - s * (0.2 * x * x + 0.06 * y * y)) }
  geo.computeVertexNormals()
  const daun = jaring(geo, m)
  // urat di sisi dalam: garis-garis bercabang dilukis di bahan dalam, ditempel sedikit di dalam
  const dalam = jaring(geo, mDalam); dalam.scale.set(0.86, 0.86, 0.3); dalam.position.set(-0.02, -0.01, -s * 0.012)
  return grup(daun, dalam)
}
// kolam debu: debu mengepul dan jejak kaki di tanah, keduanya bergeser bersama tanah
function debuDanJejak(akar, warnaDebu, warnaJejak, nDebu = 16, nJejak = 14) {
  const mJejak = new THREE.MeshStandardMaterial({ color: warnaJejak, transparent: true, opacity: 0, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const geoJ = new THREE.CircleGeometry(1, 18); geoJ.rotateX(-PI / 2)
  const debu = Array.from({ length: nDebu }, () => { const d = new THREE.Mesh(geoGumpal, new THREE.MeshStandardMaterial({ color: warnaDebu, transparent: true, opacity: 0, roughness: 1, depthWrite: false })); d.position.set(0, 0.5, 0); d.scale.setScalar(0.001); d.userData.umur = 9; akar.add(d); return d })
  const jejakK = Array.from({ length: nJejak }, () => { const j = new THREE.Mesh(geoJ, mJejak.clone()); j.position.set(0, 0.5, 0); j.scale.setScalar(0.001); j.userData.umur = 99; j.renderOrder = 1; akar.add(j); return j })
  let iD = 0, iJ = 0
  return {
    injak(x, z, r) {
      const j = jejakK[iJ++ % nJejak]; j.position.set(x, 0.004, z); j.scale.set(r * 1.1, 1, r); j.userData.umur = 0
      for (let n = 0; n < 2; n++) { const d = debu[iD++ % nDebu]; d.position.set(x + (n - 0.5) * r, r * 0.4, z + (n ? 1 : -1) * r * 0.6); d.userData.umur = 0; d.userData.r = r * (1.1 + n * 0.3); d.userData.v = [0.05 + n * 0.04, 0.12, (n ? 1 : -1) * 0.08] }
    },
    tick(dt, dxl) {
      for (const d of debu) {
        const u = (d.userData.umur += dt)
        if (u > 1.6) { d.material.opacity = 0; continue }
        const v = d.userData.v
        d.position.x += (v[0] - dxl / Math.max(dt, 1e-4)) * dt; d.position.y += v[1] * dt; d.position.z += v[2] * dt
        d.scale.setScalar(d.userData.r * (0.6 + u * 1.4)); d.scale.y *= 0.6
        d.material.opacity = 0.65 * (1 - u / 1.6) * Math.min(1, u * 6)
      }
      for (const j of jejakK) { const u = (j.userData.umur += dt); j.position.x -= dxl; j.material.opacity = u > 8 ? 0 : 0.6 * Math.min(1, u * 4) * (1 - u / 8) }
    },
  }
}
function gajah(r) {
  const lukisKulit = gabung(keriput('rgba(40,34,30,0.28)', 520, 'gajah'), (x, w, h) => { x.strokeStyle = 'rgba(40,34,30,0.35)'; x.lineWidth = 3; for (const u of [0.3, 0.7]) { x.beginPath(); x.moveTo(u * w, 0); x.bezierCurveTo(u * w - 14, h * 0.25, u * w + 8, h * 0.4, u * w - 4, h * 0.5); x.bezierCurveTo(u * w + 8, h * 0.6, u * w - 14, h * 0.75, u * w, h); x.stroke() } })
  // abu kecokelatan, bagian bawah kemerahan tertutup debu tanah sabana
  const m = bahanBulu({ dasar: '#8C8580', punggung: '#7A736D', perut: '#94796A', lebarPerut: 0.28, serat: 0.25, tonjol: 2.2, lukis: lukisKulit })
  const mKaki = bahanBulu({ dasar: '#827870', serat: 0.2, tonjol: 2.4, lukis: gabung(cincin('rgba(40,34,30,0.1)', 10, 0.08), keriput('rgba(40,34,30,0.28)', 320, 'kakiGajah')) })
  const mBelalai = bahanBulu({ dasar: '#857E78', serat: 0.2, tonjol: 2.5, lukis: cincin('rgba(40,34,30,0.4)', 5, 0.1) })
  const mTel = bahanBulu({ dasar: '#857D77', serat: 0.2, tonjol: 1.5, lukis: keriput('rgba(40,34,30,0.25)', 260, 'telGajah') }); mTel.side = THREE.DoubleSide
  const mTelDalam = bahanBulu({ dasar: '#9A8A84', serat: 0.1, lukis: (x, w, h) => { const rnd = acak('urat'); x.strokeStyle = 'rgba(110,60,60,0.45)'; x.lineWidth = 2.5; for (let i = 0; i < 26; i++) { let px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (rnd() - 0.5) * 50; py += 12 + rnd() * 16; x.lineTo(px, py) } x.stroke() } } }); mTelDalam.side = THREE.DoubleSide
  const mGading = bahan('#F0E6D2', { kasar: 0.35 })
  const belalai = [], telingaG = []
  const duty = 0.7, langkah = 0.52, off = [0.25, 0.75, 0, 0.5], fLalu = [0, 0, 0, 0]
  let jejakDebu = null
  return berkaki4(r, {
    m, mKaki,
    // punggung cekung: bahu tinggi, turun di tengah, naik sedikit di pinggul, lalu bokong melandai ke ekor
    badan: [[-0.88, 0.98, 0.03, 0.03], [-0.85, 1.0, 0.2, 0.22, 0.25], [-0.72, 1.02, 0.32, 0.3, 0.36], [-0.5, 1.02, 0.37, 0.3, 0.38], [-0.25, 0.99, 0.39, 0.28, 0.4], [0.0, 1.01, 0.4, 0.3, 0.4],
      [0.2, 1.05, 0.38, 0.34, 0.38], [0.36, 1.06, 0.32, 0.32, 0.35], [0.48, 1.04, 0.24, 0.26, 0.28], [0.55, 1.03, 0.1, 0.1]],
    kepala: {
      pivot: [0.48, 1.12, 0],
      // satu kubah, dahi miring ke pangkal belalai
      potongan: [[-0.13, 0.04, 0.17, 0.21, 0.2], [-0.02, 0.07, 0.2, 0.25, 0.24], [0.1, 0.02, 0.19, 0.23, 0.24], [0.19, -0.08, 0.15, 0.17, 0.19], [0.25, -0.19, 0.11, 0.11, 0.11], [0.275, -0.26, 0.08, 0.075, 0.075], [0.28, -0.29, 0.05, 0.05]],
      tambah: (kg) => {
        // belalai 10 ruas mengecil, ujung dua jari
        let induk = poros([0.275, -0.27, 0]); kg.add(induk)
        const n = 10
        for (let i = 0; i < n; i++) {
          const L = 0.088, r0 = 0.072 * (1 - i / n) + 0.024, r1 = 0.072 * (1 - (i + 1) / n) + 0.024
          induk.add(jaring(ruas(L, r0, r1, { pipih: 1.08 }), mBelalai)); belalai.push(induk)
          const s = poros([0, -L, 0]); induk.add(s); induk = s
        }
        induk.add(bola(0.022, mBelalai, [0.012, -0.01, 0], [0.8, 1.1, 0.8]), bola(0.016, mBelalai, [-0.016, -0.004, 0], [0.8, 1, 0.8]), bola(0.012, kulit('#2E2622', 0.6), [0, -0.022, 0], [1.4, 0.5, 1.2]))
        // gading melengkung ke depan lalu naik
        for (const s of [1, -1]) kg.add(tanduk([[0.2, -0.2, s * 0.1], [0.27, -0.33, s * 0.125], [0.37, -0.43, s * 0.14], [0.49, -0.45, s * 0.14], [0.59, -0.39, s * 0.125]], 0.04, mGading, { pangkat: 0.55 }))
        kg.add(...duaMata(0.017, 0.185, -0.04, 0.165, { kelopak: '#5A524C', serong: 0.95, iris: '#3A2414' }))
        for (const s of [1, -1]) { kg.add(bola(0.03, m, [0.19, -0.01, s * 0.162], [1.6, 0.5, 0.6])) } // alis berkerut
        for (const s of [1, -1]) { const t = poros([-0.05, 0.04, s * 0.2], telingaGajah(mTel, mTelDalam, s)); t.rotation.y = s * 0.75; kg.add(t); telingaG.push(t) }
      },
    },
    ekor: { pivot: [-0.86, 1.1, 0], ayun: 0.35, buat: () => ekorJumbai([[0, 0, 0], [-0.04, -0.12, 0], [-0.05, -0.3, 0], [-0.04, -0.5, 0]], 0.028, m, ['#1E1814', '#3A2E26'], { pJ: 0.13, rJ: 0.014 }) },
    kaki: {
      depan: { hip: [0.26, 0.92, 0.23], a: 0.47, b: 0.4, ra: 0.165, rb: 0.13, rk: 0.125, kaki: () => kakiTiang(0.125, mKaki, '#D8CDBC', 4) },
      belakang: { hip: [-0.56, 0.92, 0.24], a: 0.46, b: 0.41, ra: 0.19, rb: 0.13, rk: 0.125, kaki: () => kakiTiang(0.125, mKaki, '#D8CDBC', 3) },
    },
    gaya: { pola: off, duty, langkah, angkat: 0.09, bob: 0.014, angguk: 0.035, oleng: 0.022, tapak: true },
    tambah: ({ akar }) => { jejakDebu = debuDanJejak(akar, '#C8946A', '#6E4228') },
    gerak: (t, dt, { fase, kec, gerakan, kaki, akar }) => {
      const k = akar.scale.x || 1
      kaki.forEach((L, i) => { const f = (fase + off[i]) % 1; if (f < fLalu[i] && gerakan > 0.3 && dt) jejakDebu.injak(L.hip[0] + (langkah * gerakan) / 2, L.hip[2], 0.12); fLalu[i] = f })
      if (dt) jejakDebu.tick(dt, (kec / k) * dt)
      // belalai berayun pelan seperti bandul, ujungnya melengkung ke depan; sesekali diangkat
      const angkatB = halus((sin(t * 0.35) - 0.75) * 4)
      belalai.forEach((s, i) => { s.rotation.z = (i === 0 ? 0.12 : 0.03) + sin(t * 1.5 - i * 0.4) * 0.05 + sin(fase * TAU) * 0.03 + (i > 6 ? 0.1 : 0) + angkatB * (i < 5 ? 0.18 : 0.3); s.rotation.x = sin(t * 1.1 + i * 0.3) * 0.03 })
      // telinga mengepak untuk mendinginkan badan
      telingaG.forEach((e, i) => { const s = i ? -1 : 1; e.rotation.y = s * (0.72 + 0.35 * Math.max(0, sin(t * 2.2 + i * 0.4)) ** 2) })
    },
  })
}

/* ---------- dunia: sabana Afrika (tanah merah-cokelat berdebu, rumput kering, akasia, sarang rayap, kubangan air, baobab) ---------- */
function sarangRayap(rnd) {
  const m = kulit('#B06A40', 1)
  const g = grup(kerucut(0.35, 1.3, m, [0, 0.62, 0], null, 9), kerucut(0.16, 0.7, m, [0.22, 0.4, 0.08], [0, 0, -0.15], 7), kerucut(0.13, 0.5, m, [-0.2, 0.3, -0.1], [0, 0, 0.2], 7), bola(0.42, m, [0, 0.08, 0], [1, 0.35, 1]))
  g.scale.setScalar(0.7 + rnd() * 0.5)
  return g
}
function kubangan(lebar = 1.6) {
  const lumpur = new THREE.Mesh(new THREE.CircleGeometry(1, 28), kulit('#6E4A30', 0.6)); lumpur.rotation.x = -PI / 2; lumpur.position.y = 0.006; lumpur.scale.set(lebar * 1.25, 0.75, 1)
  const genang = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshStandardMaterial({ color: '#7E9690', roughness: 0.08, metalness: 0.25 })); genang.rotation.x = -PI / 2; genang.position.y = 0.012; genang.scale.set(lebar, 0.58, 1)
  lumpur.receiveShadow = genang.receiveShadow = true
  return grup(lumpur, genang)
}
function baobab(rnd) {
  const kayu = kulit('#9A8070', 1)
  const g = grup(tabung(0.55, 0.85, 3.2, kayu, [0, 1.6, 0], null, 12))
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.add(tabung(0.05, 0.14, 1.4, kayu, [cos(a) * 0.55, 3.6, sin(a) * 0.55], [sin(a) * 0.7, 0, -cos(a) * 0.7], 6), bola(0.45, mDaun('#7A9440'), [cos(a) * 1.0, 4.2, sin(a) * 1.0], [1.3, 0.5, 1.3])) }
  g.scale.setScalar(1 + rnd() * 0.4)
  return g
}
const sabanaGajah = dunia({
  langit: ['#4E8ED0', '#F4DEB0', '#E8C590'],
  tanah: ['#A86A44', gabung(bintik(['#9E6038', '#C88C5C', '#8A5232', '#D6A274', '#A8823C'], 420, 3, 13, 'tanahMerah'), (x, w, h) => {
    const rnd = acak('rumputKering'); x.lineWidth = 1.5
    for (let i = 0; i < 500; i++) { const px = rnd() * w, py = rnd() * h; x.strokeStyle = rnd() > 0.5 ? 'rgba(220,190,110,0.55)' : 'rgba(170,140,70,0.5)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 6, py - 5 - rnd() * 8); x.stroke() }
    x.strokeStyle = 'rgba(90,50,30,0.35)'; x.lineWidth = 1; for (let i = 0; i < 30; i++) { let px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (rnd() - 0.5) * 30; py += (rnd() - 0.5) * 30; x.lineTo(px, py) } x.stroke() } // retak tanah kering
  }), 3],
  dekat: () => {
    const kb = kubangan(1.7); kb.position.set(3.5, 0, -2.9)
    return [...sebar(11, (rnd, i) => (i < 2 ? rumpun(rnd, '#D2B060', 0.3, 9) : i % 4 === 0 ? akasia(rnd) : i % 4 === 1 ? sarangRayap(rnd) : i % 4 === 2 ? batu(rnd, '#A47A5A') : rumpun(rnd, '#C8A450', 0.45, 11)), { zMin: -10, zMax: -2.6, depan: 2 }),
      kb, hamparanRumput(['#D8B862', '#B8964A'], 480, 0.2)]
  },
  jauh: () => {
    const g = grup(...lingkar(7, () => { const s = bola(1, kulit('#C49A72', 1), [0, -1.4, 0], [8, 2.6, 4]); return s }, 18, 24, -PI * 0.05, -PI * 1.2, 'bukitSabana'),
      ...lingkar(10, (rnd) => akasia(rnd), 11, 18, -PI * 0.1, -PI * 1.2, 'akasiaJauh'))
    const b = baobab(acak('baobab')); b.position.set(-6, 0, -14); g.add(b)
    g.traverse((c) => { c.castShadow = false })
    return g
  },
})

/* ---------- dunia: peternakan (padang hijau berpagar, jerami, lumbung merah, silo), versi lumpur untuk babi ---------- */
function lumbungMerah() {
  const merah = kulit('#B8382E', 0.8), putih = kulit('#F4F0E8', 0.7)
  const g = grup(kotak(5, 3, 4, merah, [0, 1.5, 0], null, 0.05))
  const atap = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 4.2, 3, 1), kulit('#5A4A44', 0.8)); atap.rotation.set(PI / 2, 0, PI / 2); atap.position.set(0, 3.6, 0); atap.scale.set(1, 1, 0.55); g.add(atap)
  g.add(kotak(1.6, 2, 0.1, putih, [0, 1, 2.02], null, 0.02), kotak(1.4, 1.8, 0.12, merah, [0, 1, 2.04], null, 0.02), tabung(0.9, 0.9, 6, kulit('#C8C8CC', 0.4), [3.6, 3, 0], null, 18), bola(0.9, kulit('#9A9AA0', 0.4), [3.6, 6, 0], [1, 0.6, 1]))
  return g
}
function pagarKayu(warna = '#8A6A48') {
  const kayu = kulit(warna, 0.9)
  return grup(tabung(0.05, 0.06, 1.0, kayu, [-0.9, 0.5, 0], null, 6), tabung(0.05, 0.06, 1.0, kayu, [0.9, 0.5, 0], null, 6), kotak(2.0, 0.09, 0.05, kayu, [0, 0.8, 0], null, 0.01), kotak(2.0, 0.09, 0.05, kayu, [0, 0.45, 0], null, 0.01))
}
const jerami = () => grup(tabung(0.6, 0.6, 0.9, bahanBulu({ dasar: '#E0BE62', serat: 2.5, tonjol: 3 }), [0, 0.6, 0], [PI / 2, 0, 0], 20))
function kolamLumpur(lebar = 1.8) {
  const k = kubangan(lebar)
  k.children[0].material = kulit('#5E4630', 0.9); k.children[1].material = new THREE.MeshStandardMaterial({ color: '#6A4E34', roughness: 0.25, metalness: 0.05 })
  return k
}
const peternakan = (o = {}) => dunia({
  langit: ['#4A9AE8', '#D2EAFA', '#D6EAC4'],
  tanah: ['#76B04C', bintik(['#66A040', '#8CC45C', '#A8C060', '#F2E070'], 240, 3, 10, 'ternak3'), 3],
  dekat: () => {
    const isi = [...sebar(10, (rnd, i) => (i < 2 ? rumpun(rnd, '#5E9E3E', 0.3, 9) : i % 3 === 0 ? jerami() : i % 3 === 1 ? grup(...Array.from({ length: 4 }, (_, j) => { const b = bunga(rnd, 0.5); b.position.set((rnd() - 0.5) * 0.6, 0, (rnd() - 0.5) * 0.4); return b })) : rumpun(rnd, '#5E9E3E', 0.35, 9)), { zMin: -6, zMax: -1.8, depan: 2 }),
      ...Array.from({ length: 12 }, (_, i) => { const p = pagarKayu(); p.position.set(-12 + i * 2, 0, -2.7); return p }), hamparanRumput(['#86BE56', '#68A244'], 520, 0.16)]
    if (o.lumpur) { const k = kolamLumpur(1.9); k.position.set(2, 0, -1.9); isi.push(k); const k2 = kolamLumpur(1.2); k2.position.set(-7, 0, -1.7); isi.push(k2) }
    return isi
  },
  jauh: () => {
    const l = lumbungMerah(); l.position.set(-5, 0, -16); l.rotation.y = 0.4
    const g = grup(l, ...lingkar(7, () => bola(1, kulit('#86BC5E', 1), [0, -1.2, 0], [7, 3, 4]), 15, 21, -PI * 0.1, -PI * 1.2, 'bukitTernak3'), ...lingkar(9, (rnd) => pohonDaun(rnd, '#4E9A44'), 12, 19, -PI * 0.15, -PI * 1.2, 'pohonTernak3'))
    g.traverse((c) => { c.castShadow = false })
    return g
  },
})
// padang domba: bukit hijau bergelombang, pagar batu tersusun, kawanan domba kecil di kejauhan, gunung
function pagarBatu(rnd) {
  const g = grup()
  for (let i = 0; i < 9; i++) { const b = batu(rnd, ['#9A948A', '#8A847A', '#AAA49A'][i % 3]); b.position.set((i - 4) * 0.24, 0.1 + (i % 2) * 0.14, (rnd() - 0.5) * 0.06); b.scale.multiplyScalar(1.6); g.add(b) }
  return g
}
const padangDomba = dunia({
  langit: ['#5A9CE0', '#D8ECF8', '#D6E8C2'],
  tanah: ['#7DB250', bintik(['#6AA244', '#92C464', '#B4C870', '#FFFFFF'], 260, 3, 9, 'padangDomba'), 3],
  dekat: () => [...sebar(10, (rnd, i) => (i < 2 ? rumpun(rnd, '#62A042', 0.25, 9) : i % 3 === 0 ? batu(rnd, '#A09A90') : i % 3 === 1 ? grup(...Array.from({ length: 5 }, () => { const b = bunga(rnd, 0.45); b.position.set((rnd() - 0.5) * 0.8, 0, (rnd() - 0.5) * 0.5); return b })) : rumpun(rnd, '#5A9A3E', 0.32, 9)), { zMin: -6, zMax: -1.8, depan: 2 }),
    ...Array.from({ length: 10 }, (_, i) => { const p = pagarBatu(acak('pb' + i)); p.position.set(-12 + i * 2.4, 0, -3.1); return p }), hamparanRumput(['#88C058', '#6AA446'], 540, 0.14)],
  jauh: () => {
    const mW = kulit('#F2EEE4', 1), mH = kulit('#2E2824', 0.8)
    const kawanan = lingkar(7, (rnd) => grup(bola(0.35, mW, [0, 0.38, 0], [1.3, 0.9, 0.9]), bola(0.13, mH, [0.42, 0.42, 0], [1.2, 1, 0.9])), 9, 13, -PI * 0.25, -PI * 0.85, 'kawanan')
    const g = grup(...kawanan, ...lingkar(8, () => bola(1, kulit('#8CC062', 1), [0, -1.3, 0], [8, 3.4, 5]), 15, 22, -PI * 0.05, -PI * 1.2, 'bukitDomba'), gunung('#8AA2B4', -6, -32, 11, 10, true), gunung('#9AB0C0', 8, -30, 9, 8, false),
      ...lingkar(6, (rnd) => pohonDaun(rnd, '#4E9444'), 12, 18, -PI * 0.15, -PI * 1.1, 'pohonDomba'))
    g.traverse((c) => { c.castShadow = false })
    return g
  },
})

/* ---------- 2. SAPI PERAH (Holstein: badan baji panjang, punggung lurus, tulang pinggul menonjol, belang hitam-putih tegas,
   ambing merah muda, wajah hitam berlis putih, moncong lebar merah muda; berjalan 4 ketukan yang looping mulus, merumput) ---------- */
const belangSapi = (seed, n = 9) => (x, w, h) => {
  const rnd = acak(seed); x.fillStyle = '#1C1A1A'
  for (let i = 0; i < n; i++) {
    const cx = (0.04 + (0.92 * (i + rnd() * 0.6)) / n) * w, cy = rnd() * h
    for (let k = 0; k < 7; k++) {
      const ex = cx + (rnd() - 0.5) * 70, ey = cy + (rnd() - 0.5) * 60, rx = 16 + rnd() * 30, ry = 14 + rnd() * 24, rot = rnd() * PI
      for (const oy of [0, h, -h]) { x.beginPath(); x.ellipse(ex, ey + oy, rx, ry, rot, 0, TAU); x.fill() }
    }
  }
}
function sapi(r) {
  const m = bahanBulu({ dasar: '#F4F2EE', serat: 0.5, lukis: belangSapi('holstein') })
  const mKepala = bahanBulu({ dasar: '#1E1C1C', serat: 0.5, lukis: gabung(pitaPunggung('#F4F2EE', 0.17, 0.18, 0.86), ujungMoncong('#E2A4A0', 0.84, 0.05)) })
  const mKaki = bahanBulu({ dasar: '#F2F0EC', serat: 0.4 })
  const mMerah = kulit('#E8A8A4', 0.6)
  const ekorT = [[0, 0, 0], [-0.04, -0.12, 0], [-0.05, -0.32, 0], [-0.05, -0.55, 0]]
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.72, 1.02, 0.03, 0.03], [-0.7, 1.04, 0.15, 0.13, 0.18], [-0.62, 1.05, 0.22, 0.17, 0.25], [-0.45, 1.04, 0.25, 0.18, 0.3], [-0.2, 1.02, 0.27, 0.2, 0.34], [0.05, 1.02, 0.26, 0.2, 0.33],
      [0.22, 1.03, 0.22, 0.19, 0.3], [0.34, 1.05, 0.15, 0.15, 0.22], [0.42, 1.09, 0.1, 0.11, 0.13], [0.48, 1.13, 0.08, 0.08, 0.08], [0.51, 1.15, 0.03, 0.03]],
    kepala: {
      pivot: [0.5, 1.14, 0], m: mKepala,
      potongan: [[-0.07, 0.02, 0.095, 0.1, 0.09], [0.02, 0.02, 0.1, 0.1, 0.09], [0.1, -0.03, 0.086, 0.086, 0.085], [0.18, -0.09, 0.072, 0.07, 0.072], [0.25, -0.14, 0.077, 0.064, 0.068, 2.5], [0.3, -0.168, 0.082, 0.06, 0.064, 2.8], [0.33, -0.18, 0.056, 0.045, 0.046], [0.342, -0.185, 0.015, 0.015]],
      tambah: (kg) => {
        kg.add(...duaMata(0.02, 0.08, 0.0, 0.088, { kelopak: '#1A1616', serong: 1.1, iris: '#2A1A10' }))
        kg.add(...lubangHidung(0.013, 0.335, -0.168, 0.04))
        for (const s of [1, -1]) {
          const t = telinga({ panjang: 0.13, lebar: 0.06, tebal: 0.012, m: mKepala, mDalam: kulit('#E8B4AC') }); t.position.set(-0.04, 0.05, s * 0.085); t.rotation.set(s * 1.5, 0, -0.35); kg.add(t)
          kg.add(tanduk([[-0.06, 0.09, s * 0.06], [-0.06, 0.13, s * 0.085], [-0.04, 0.15, s * 0.1]], 0.016, bahan('#E8DCC4', { kasar: 0.4 })))
        }
        kg.add(rumbai(Array.from({ length: 14 }, (_, i) => ({ p: [-0.07 + (i % 4) * 0.02, 0.1, ((i % 5) - 2) * 0.02], d: [0.2, 1, ((i % 5) - 2) * 0.3], c: i % 2 ? '#F4F2EE' : '#1E1C1C' })), { r: 0.012, panjang: 0.05 })) // jambul
      },
    },
    ekor: { pivot: [-0.71, 1.12, 0], ayun: 0.25, buat: () => ekorJumbai(ekorT, 0.022, m, ['#F4F2EE', '#E8E4DC'], { pJ: 0.13, rJ: 0.014 }) },
    kaki: {
      depan: { hip: [0.22, 0.845, 0.14], a: 0.3, b: 0.28, c: 0.22, ra: 0.12, rb: 0.066, rc: 0.048, rk: 0.044, kaki: () => kuku(0.046, '#2A2420', true) },
      belakang: { hip: [-0.52, 0.905, 0.15], a: 0.32, b: 0.3, c: 0.24, ra: 0.17, rb: 0.066, rc: 0.048, rk: 0.044, kaki: () => kuku(0.046, '#2A2420', true) },
    },
    gaya: { pola: 'jalan', duty: 0.65, langkah: 0.42, angkat: 0.07, bob: 0.012, angguk: 0.05, oleng: 0.02, lipat: [1.0, 0.6], tapak: true },
    kecepatan: selang(r.laju, 6, 3.5),
    tambah: ({ tubuh }) => {
      // ambing dengan empat puting, tulang pinggul menonjol
      tubuh.add(bola(0.12, mMerah, [-0.4, 0.66, 0], [1.25, 0.75, 1.1]))
      for (const [dx, dz] of [[0.06, 0.06], [0.06, -0.06], [-0.06, 0.06], [-0.06, -0.06]]) tubuh.add(tabung(0.014, 0.012, 0.07, mMerah, [-0.4 + dx, 0.58, dz], null, 8))
      for (const s of [1, -1]) tubuh.add(bola(0.06, m, [-0.5, 1.18, s * 0.17], [1.2, 0.7, 1]))
    },
    gerak: (t, dt, { kepala, ekor, gerakan }) => {
      const d = 1 - gerakan
      kepala.rotation.z += -0.95 * d + sin(t * 9) * 0.03 * d // menunduk merumput sambil mengunyah
      ekor.rotation.y += sin(t * 2.3) * 0.25 * (0.4 + d) // ekor mengibas lalat
    },
  })
}

/* ---------- 3. BABI (babi ternak merah muda: badan tong, kaki pendek, moncong cakram datar, telinga segitiga condong ke depan,
   ekor keriting; berjalan langkah pendek cepat, berhenti mengendus tanah) ---------- */
function babi(r) {
  const m = bahanBulu({ dasar: '#F2A2A4', punggung: '#EA9496', perut: '#F6B8B8', serat: 0.3, tonjol: 0.8, lukis: bercak('rgba(120,80,50,0.25)', 4, 'lumpurBabi') })
  const mKepala = bahanBulu({ dasar: '#E8908F', serat: 0.3, tonjol: 0.8 })
  const mKaki = bahanBulu({ dasar: '#EE9C9E', serat: 0.3, lukis: (x, w, h) => { x.fillStyle = 'rgba(110,74,48,0.35)'; x.fillRect(0.7 * w, 0, 0.3 * w, h) } })
  const mMoncong = kulit('#E99CA4', 0.55)
  const ekorT = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU * 1.4; return [-0.03 - 0.03 * (1 - cos(a)) - i * 0.002, 0.035 * sin(a) + i * 0.002, i * 0.003] })
  let moncong = null
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.55, 0.52, 0.03, 0.03], [-0.53, 0.53, 0.16, 0.17, 0.18], [-0.44, 0.55, 0.22, 0.22, 0.24], [-0.25, 0.56, 0.24, 0.23, 0.26], [0.0, 0.56, 0.24, 0.23, 0.26], [0.2, 0.55, 0.22, 0.21, 0.24], [0.32, 0.53, 0.18, 0.18, 0.2], [0.4, 0.52, 0.14, 0.15, 0.15], [0.44, 0.52, 0.05, 0.05]],
    kepala: {
      pivot: [0.4, 0.53, 0], m: mKepala,
      potongan: [[-0.06, 0.02, 0.13, 0.14, 0.13], [0.04, 0.0, 0.13, 0.13, 0.12], [0.12, -0.03, 0.1, 0.1, 0.1], [0.2, -0.06, 0.075, 0.07, 0.07], [0.26, -0.075, 0.06, 0.056, 0.056], [0.29, -0.08, 0.058, 0.053, 0.053], [0.295, -0.08, 0.03, 0.03]],
      tambah: (kg) => {
        moncong = grup(tabung(0.058, 0.06, 0.03, mMoncong, [0, 0, 0], [0, 0, PI / 2], 24), ...[1, -1].map((s) => bola(0.012, kulit('#7A3E44', 0.5), [0.016, 0, s * 0.02], [0.3, 1.2, 0.7])))
        moncong.position.set(0.295, -0.08, 0); kg.add(moncong)
        kg.add(...duaMata(0.014, 0.13, 0.03, 0.09, { kelopak: '#D89A94', serong: 1, iris: '#3A2418' }))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.15, lebar: 0.085, tebal: 0.013, runcing: 1.4, m: mKepala, mDalam: kulit('#D9737E') }); t.position.set(0.0, 0.1, s * 0.075); t.rotation.set(s * 0.45, 0, -0.6); kg.add(t) }
      },
    },
    ekor: { pivot: [-0.54, 0.6, 0], ayun: 0.5, buat: () => tanduk(ekorT, 0.014, m, { pangkat: 0.2 }) },
    kaki: {
      depan: { hip: [0.22, 0.3, 0.12], a: 0.12, b: 0.1, c: 0.06, ra: 0.07, rb: 0.04, rc: 0.03, rk: 0.027, kaki: () => kuku(0.024, '#B8847A', true) },
      belakang: { hip: [-0.38, 0.33, 0.13], a: 0.14, b: 0.11, c: 0.07, ra: 0.09, rb: 0.04, rc: 0.03, rk: 0.027, kaki: () => kuku(0.024, '#B8847A', true) },
    },
    gaya: { pola: 'jalan', duty: 0.6, langkah: 0.19, angkat: 0.05, bob: 0.01, angguk: 0.04, oleng: 0.03, lipat: [1.1, 0.7], tapak: true },
    kecepatan: selang(r.laju, 3.5, 2.6),
    gerak: (t, dt, { kepala, ekor, gerakan }) => {
      const d = 1 - gerakan
      kepala.rotation.z += -0.45 * d + sin(t * 7) * 0.05 * d // mengendus tanah
      moncong.scale.set(1, 1 + sin(t * 18) * 0.05 * d, 1)
      ekor.rotation.x = sin(t * 5) * 0.4
    },
  })
}

/* ---------- 4. DOMBA (domba wol tebal: badan bulat tertutup gumpalan wol krem, wajah dan kaki hitam tanpa wol, telinga menyamping,
   hidung agak cembung; berjalan lalu merumput) ---------- */
function domba(r) {
  const m = bahanBulu({ dasar: '#ECE5D4', punggung: '#E2D9C4', perut: '#E6DECA', serat: 0.6, tonjol: 3, lukis: wol() })
  const mWajah = bahanBulu({ dasar: '#2E2824', serat: 0.5 })
  const mKaki = bahanBulu({ dasar: '#2A2420', serat: 0.4 })
  const warnaWol = ['#F2ECE0', '#E8E0CC', '#F6F2EA', '#E2D8C2']
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.5, 0.62, 0.03, 0.03], [-0.48, 0.63, 0.17, 0.17, 0.19], [-0.38, 0.64, 0.24, 0.23, 0.26], [-0.18, 0.64, 0.26, 0.24, 0.27], [0.02, 0.65, 0.26, 0.24, 0.27], [0.18, 0.67, 0.24, 0.23, 0.25], [0.3, 0.7, 0.18, 0.19, 0.19], [0.37, 0.76, 0.11, 0.12, 0.12], [0.41, 0.82, 0.08, 0.085, 0.08], [0.43, 0.85, 0.03, 0.03]],
    kepala: {
      pivot: [0.41, 0.85, 0], m: mWajah,
      potongan: [[-0.06, 0.02, 0.06, 0.068, 0.062], [0.02, 0.02, 0.064, 0.07, 0.062], [0.09, -0.02, 0.052, 0.06, 0.054], [0.15, -0.06, 0.044, 0.05, 0.045], [0.2, -0.088, 0.038, 0.04, 0.035], [0.222, -0.098, 0.015, 0.015]],
      tambah: (kg) => {
        kg.add(gumpal(kg.children[0].geometry, { n: 30, u: [0, 0.32], v: [-0.18, 0.18], r: [0.022, 0.034], warna: warnaWol, seed: 'jambulDomba' }))
        kg.add(...duaMata(0.016, 0.07, 0.025, 0.055, { iris: '#B8903A', datar: true, kelopak: '#1E1A18', serong: 1.05 }))
        kg.add(...lubangHidung(0.008, 0.215, -0.085, 0.016))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.095, lebar: 0.034, tebal: 0.01, m: mWajah, mDalam: kulit('#6A4A44'), runcing: 1.2 }); t.position.set(-0.005, 0.035, s * 0.055); t.rotation.set(s * 1.5, 0, -0.15); kg.add(t) }
      },
    },
    ekor: { pivot: [-0.49, 0.66, 0], ayun: 0.4, buat: () => grup(bola(0.06, m, [-0.03, -0.05, 0], [0.9, 1.3, 1])) },
    kaki: {
      depan: { hip: [0.18, 0.49, 0.1], a: 0.2, b: 0.17, c: 0.1, ra: 0.06, rb: 0.026, rc: 0.019, rk: 0.017, kaki: () => kuku(0.019, '#1E1A18', true) },
      belakang: { hip: [-0.33, 0.52, 0.11], a: 0.22, b: 0.18, c: 0.11, ra: 0.08, rb: 0.026, rc: 0.019, rk: 0.017, kaki: () => kuku(0.019, '#1E1A18', true) },
    },
    gaya: { pola: 'jalan', duty: 0.62, langkah: 0.24, angkat: 0.06, bob: 0.01, angguk: 0.045, oleng: 0.025, lipat: [1.1, 0.6], tapak: true },
    kecepatan: selang(r.laju, 4, 3),
    tambah: ({ tubuh, badan }) => tubuh.add(gumpal(badan.geometry, { n: 380, u: [0.02, 0.93], v: [0, 1], r: [0.04, 0.065], warna: warnaWol, seed: 'wolDomba' })),
    gerak: (t, dt, { kepala, ekor, gerakan }) => { const d = 1 - gerakan; kepala.rotation.z += -0.85 * d + sin(t * 10) * 0.04 * d; ekor.rotation.y += sin(t * 9) * 0.2 },
  })
}

/* ---------- 5. ANJING (golden retriever: badan sedikit lebih panjang dari tinggi, dada dalam, kepala lebar dengan stop jelas,
   moncong lurus berhidung hitam, telinga terkulai, bulu emas berjumbai di dada, kaki belakang dan ekor; trot ringan, ekor mengibas) ---------- */
function anjing(r) {
  const m = bahanBulu({ dasar: '#D9A458', punggung: '#C68C40', perut: '#ECCB90', serat: 1.4, garisSerat: 1.6 })
  const mKepala = bahanBulu({ dasar: '#D9A458', perut: '#E8C080', serat: 0.9, lukis: ujungMoncong('rgba(236,203,144,0.8)', 0.75, 0.1) })
  const mTel = bahanBulu({ dasar: '#C88A42', serat: 1.4 })
  const mKaki = bahanBulu({ dasar: '#DCAA60', serat: 0.9 })
  const warnaBulu = ['#E2B46A', '#D09A50', '#ECC88A', '#C88A42']
  const ekorT = [[0, 0, 0], [-0.06, 0.0, 0], [-0.12, -0.03, 0], [-0.18, -0.07, 0], [-0.23, -0.1, 0], [-0.27, -0.11, 0]]
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.32, 0.43, 0.02, 0.02], [-0.3, 0.44, 0.1, 0.1, 0.11], [-0.24, 0.44, 0.125, 0.115, 0.12], [-0.12, 0.445, 0.125, 0.11, 0.11], [0.0, 0.45, 0.13, 0.115, 0.14], [0.1, 0.46, 0.135, 0.12, 0.165], [0.17, 0.48, 0.125, 0.12, 0.155],
      [0.22, 0.51, 0.1, 0.1, 0.11], [0.26, 0.56, 0.078, 0.078, 0.078], [0.285, 0.6, 0.064, 0.064, 0.064], [0.295, 0.62, 0.02, 0.02]],
    kepala: {
      pivot: [0.29, 0.62, 0], m: mKepala,
      potongan: [[-0.065, 0.0, 0.058, 0.062, 0.058], [0.0, 0.012, 0.068, 0.07, 0.06], [0.05, 0.006, 0.062, 0.06, 0.055], [0.085, -0.02, 0.046, 0.042, 0.046], [0.13, -0.03, 0.037, 0.033, 0.037], [0.165, -0.035, 0.031, 0.027, 0.031], [0.18, -0.036, 0.012, 0.012]],
      tambah: (kg) => {
        kg.add(bola(0.02, kulit('#1C1614', 0.3), [0.176, -0.018, 0], [0.75, 0.75, 1.1])) // hidung hitam
        kg.add(bola(0.034, mKepala, [0.12, -0.058, 0], [1.6, 0.6, 1])) // rahang bawah
        kg.add(...duaMata(0.016, 0.078, 0.022, 0.048, { iris: '#4A2A14', kelopak: '#5A3418', serong: 0.55 }))
        for (const s of [1, -1]) kg.add(telingaJatuh({ panjang: 0.105, lebar: 0.05, tebal: 0.012, bulat: true, m: mTel, buka: 0.2 }, s).translateX(-0.015).translateY(0.055).translateZ(s * 0.062))
      },
    },
    ekor: { pivot: [-0.31, 0.47, 0], ayun: 0.3, buat: () => grup(tanduk(ekorT, 0.024, m, { pangkat: 0.5 }), rumbai(ekorT.slice(1).flatMap((p, i) => [-1, 0, 1].map((k) => ({ p: [p[0], p[1] - 0.01, k * 0.01], d: [-0.4, -1, k * 0.4], s: 0.8 + (i % 3) * 0.15, c: warnaBulu[(i + k + 3) % 4] }))), { r: 0.016, panjang: 0.085, sisi: 4 })) },
    kaki: {
      depan: { hip: [0.15, 0.37, 0.07], a: 0.15, b: 0.15, c: 0.06, ra: 0.06, rb: 0.032, rc: 0.026, rk: 0.024, psi0: 0.1, kaki: () => ({ g: grup(bola(0.026, mKaki, [0.012, -0.008, 0], [1.3, 0.62, 1.05])), tinggi: 0.016 }) },
      belakang: { hip: [-0.23, 0.4, 0.075], a: 0.16, b: 0.15, c: 0.09, ra: 0.08, rb: 0.036, rc: 0.026, rk: 0.024, psi0: 0.3, kaki: () => ({ g: grup(bola(0.026, mKaki, [0.012, -0.008, 0], [1.3, 0.62, 1.05])), tinggi: 0.016 }) },
    },
    gaya: { pola: 'trot', duty: 0.5, langkah: 0.25, angkat: 0.05, bob: 0.008, angguk: 0.02, oleng: 0.012, angguk0: 0.05, lipat: [1.2, 0.9], tapak: true },
    kecepatan: selang(r.laju, 5, 2.5),
    tambah: ({ tubuh, badan }) => {
      // jumbai bulu panjang di dada, perut dan belakang paha
      tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 150, u: [0.62, 0.95], v: [0.32, 0.68], condong: [0.2, -1.6, 0], kuat: 0.6, warna: warnaBulu, seed: 'dadaAnjing', s: [0.6, 1.1] })
        .concat(jumbaiDi(badan.geometry, { n: 90, u: [0.06, 0.3], v: [0.25, 0.75], condong: [-0.8, -1.2, 0], kuat: 0.6, warna: warnaBulu, seed: 'pahaAnjing', s: [0.6, 1] })), { r: 0.014, panjang: 0.07, sisi: 4 }))
    },
    gerak: (t, dt, { kepala, ekor, gerakan }) => {
      const d = 1 - gerakan
      ekor.rotation.y += sin(t * 11) * (0.25 + 0.3 * d) // ekor mengibas, lebih semangat saat berhenti
      ekor.rotation.z = 0.25 + 0.2 * d
      kepala.rotation.z += -0.35 * d * halus((sin(t * 1.3) + 1) / 2) // berhenti mengendus tanah
    },
  })
}

/* ---------- 6. KELEDAI (keledai abu: telinga sangat panjang berujung gelap, kepala besar, moncong dan lingkar mata putih,
   perut putih, garis punggung dan salib bahu gelap, surai pendek tegak, ekor berjumbai; jalan santai, telinga bergerak) ---------- */
function keledai(r) {
  const salib = (x, w, h) => { x.fillStyle = 'rgba(52,48,46,0.85)'; x.fillRect(0.76 * w, 0, 0.022 * w, 0.24 * h); x.fillRect(0.76 * w, h - 0.24 * h, 0.022 * w, 0.24 * h) }
  const m = bahanBulu({ dasar: '#8E8A86', punggung: '#7E7A76', perut: '#E6E2DC', lebarPerut: 0.17, serat: 1, lukis: gabung(pitaPunggung('rgba(52,48,46,0.85)', 0.028, 0.04, 0.98), salib) })
  const mKepala = bahanBulu({ dasar: '#8E8A86', perut: '#D8D4CE', serat: 0.8, lukis: ujungMoncong('#E8E4DE', 0.66, 0.09) })
  const mTel = bahanBulu({ dasar: '#8A8682', serat: 0.8, lukis: (x, w, h) => { const g = x.createLinearGradient(0.7 * w, 0, 0.9 * w, 0); g.addColorStop(0, 'rgba(40,36,34,0)'); g.addColorStop(1, 'rgba(40,36,34,0.95)'); x.fillStyle = g; x.fillRect(0.7 * w, 0, 0.3 * w, h) } })
  const mKaki = bahanBulu({ dasar: '#8E8A86', serat: 0.8, lukis: cincin('rgba(70,66,62,0.25)', 5, 0.15) })
  const telG = []
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.5, 0.74, 0.03, 0.03], [-0.48, 0.76, 0.13, 0.14, 0.15], [-0.4, 0.78, 0.17, 0.17, 0.19], [-0.22, 0.76, 0.18, 0.16, 0.2], [0.0, 0.76, 0.18, 0.16, 0.2], [0.15, 0.78, 0.16, 0.17, 0.19], [0.26, 0.82, 0.12, 0.14, 0.13],
      [0.33, 0.9, 0.085, 0.1, 0.09], [0.38, 0.98, 0.07, 0.08, 0.075], [0.41, 1.03, 0.03, 0.03]],
    kepala: {
      pivot: [0.4, 1.01, 0], m: mKepala,
      potongan: [[-0.07, 0, 0.064, 0.08, 0.07], [0.02, -0.01, 0.07, 0.085, 0.072], [0.1, -0.05, 0.06, 0.07, 0.066], [0.2, -0.1, 0.05, 0.056, 0.056], [0.27, -0.13, 0.048, 0.05, 0.052], [0.31, -0.15, 0.043, 0.043, 0.045], [0.33, -0.156, 0.015, 0.015]],
      tambah: (kg) => {
        kg.add(...duaMata(0.019, 0.07, 0.015, 0.068, { iris: '#2A1A12', kelopak: '#E8E4DE', serong: 1.0 }))
        kg.add(...lubangHidung(0.011, 0.32, -0.135, 0.03))
        kg.add(bola(0.04, kulit('#E2DED8', 0.8), [0.29, -0.18, 0], [1.1, 0.5, 1])) // bibir bawah lembut
        for (const s of [1, -1]) {
          const t = telinga({ panjang: 0.21, lebar: 0.056, tebal: 0.012, runcing: 1.1, m: mTel, mDalam: kulit('#E4E0DA') })
          const p = poros([-0.035, 0.07, s * 0.04], t); t.rotation.set(s * 0.32, 0, 0.18); kg.add(p); telG.push(p)
        }
        kg.add(rumbai(Array.from({ length: 10 }, (_, i) => ({ p: [-0.02 + (i % 3) * 0.012, 0.08, ((i % 4) - 1.5) * 0.012], d: [0.4, 1, ((i % 4) - 1.5) * 0.2], c: '#3A3634' })), { r: 0.01, panjang: 0.05 })) // jambul
      },
    },
    ekor: { pivot: [-0.49, 0.84, 0], ayun: 0.3, buat: () => ekorJumbai([[0, 0, 0], [-0.04, -0.1, 0], [-0.05, -0.26, 0], [-0.045, -0.42, 0]], 0.02, m, ['#2E2A28', '#4A4440'], { pJ: 0.12, rJ: 0.013 }) },
    kaki: {
      depan: { hip: [0.18, 0.62, 0.09], a: 0.24, b: 0.2, c: 0.16, ra: 0.07, rb: 0.034, rc: 0.026, rk: 0.024, kaki: () => kuku(0.026, '#3A3430', false, 0.042) },
      belakang: { hip: [-0.36, 0.66, 0.1], a: 0.25, b: 0.22, c: 0.17, ra: 0.09, rb: 0.034, rc: 0.026, rk: 0.024, kaki: () => kuku(0.026, '#3A3430', false, 0.042) },
    },
    gaya: { pola: 'jalan', duty: 0.64, langkah: 0.3, angkat: 0.06, bob: 0.01, angguk: 0.05, oleng: 0.02, lipat: [1.1, 0.6], tapak: true },
    kecepatan: selang(r.laju, 5, 2.5),
    tambah: ({ tubuh, badan }) => tubuh.add(rumbai(jumbaiDi(badan.geometry, { n: 80, u: [0.8, 0.99], v: [-0.035, 0.035], condong: [0.15, 1.2, 0], warna: ['#3A3634', '#4E4A46'], seed: 'suraiKeledai', s: [0.8, 1.1] }), { r: 0.012, panjang: 0.07, sisi: 4 })),
    gerak: (t, dt, { kepala, ekor, gerakan }) => {
      const d = 1 - gerakan
      kepala.rotation.z += -0.4 * d + sin(t * 8) * 0.02 * d
      telG.forEach((e, i) => { e.rotation.z = sin(t * 1.7 + i * 2) * 0.15 + (sin(t * 0.6 + i) > 0.8 ? -0.3 : 0); e.rotation.x = (i ? -1 : 1) * sin(t * 1.1 + i) * 0.12 }) // telinga berputar mendengar
      ekor.rotation.y += sin(t * 2.6) * 0.2
    },
  })
}

/* ---------- 7. LLAMA (llama Andes: leher sangat panjang tegak, kepala kecil, telinga panjang melengkung ke dalam seperti pisang,
   moncong pendek berbibir belah, wol tebal putih-cokelat di badan dan leher, kaki ramping berkuku dua; berjalan pace) ---------- */
function llama(r) {
  const m = bahanBulu({ dasar: '#F0E6D6', punggung: '#E6DAC6', serat: 0.8, tonjol: 2.5, lukis: gabung(wol('rgba(120,90,60,0.2)', 'rgba(255,255,255,0.4)', 'wolLlama'), bercak('#9A6A42', 4, 'llama')) })
  const mKepala = bahanBulu({ dasar: '#F2EADC', serat: 0.6, lukis: gabung(bercak('#8A5A36', 2, 'kepalaLlama'), ujungMoncong('#E6DCCC', 0.8)) })
  const mKaki = bahanBulu({ dasar: '#EDE2D0', serat: 0.8, lukis: bercak('rgba(154,106,66,0.6)', 3, 'kakiLlama') })
  const warnaWol = ['#F4ECDE', '#EADFCC', '#F8F2E8']
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.45, 0.8, 0.03, 0.03], [-0.43, 0.82, 0.12, 0.13, 0.14], [-0.35, 0.83, 0.16, 0.16, 0.18], [-0.18, 0.82, 0.17, 0.15, 0.18], [0.0, 0.82, 0.17, 0.15, 0.19], [0.15, 0.84, 0.15, 0.15, 0.17], [0.24, 0.89, 0.11, 0.12, 0.12],
      [0.29, 0.99, 0.075, 0.08, 0.08], [0.315, 1.12, 0.065, 0.068, 0.068], [0.33, 1.26, 0.06, 0.062, 0.062], [0.335, 1.38, 0.055, 0.055, 0.055], [0.34, 1.44, 0.03, 0.03]],
    kepala: {
      pivot: [0.335, 1.44, 0], m: mKepala,
      potongan: [[-0.06, 0.0, 0.05, 0.055, 0.05], [0.0, 0.0, 0.055, 0.058, 0.05], [0.06, -0.015, 0.045, 0.045, 0.045], [0.11, -0.03, 0.035, 0.035, 0.036], [0.14, -0.036, 0.029, 0.027, 0.028], [0.155, -0.037, 0.01, 0.01]],
      tambah: (kg) => {
        kg.add(gumpal(kg.children[0].geometry, { n: 18, u: [0, 0.25], v: [-0.15, 0.15], r: [0.018, 0.026], warna: warnaWol, seed: 'jambulLlama' }))
        kg.add(...duaMata(0.016, 0.05, 0.02, 0.046, { iris: '#1E140E', kelopak: '#4A3424', serong: 0.95 }))
        kg.add(...lubangHidung(0.007, 0.15, -0.026, 0.014))
        kg.add(kotak(0.004, 0.022, 0.003, kulit('#4A3424'), [0.156, -0.048, 0], null, 0)) // bibir belah
        // telinga panjang melengkung ke dalam seperti pisang
        for (const s of [1, -1]) kg.add(tanduk([[-0.025, 0.035, s * 0.03], [-0.025, 0.085, s * 0.048], [-0.03, 0.135, s * 0.044], [-0.04, 0.17, s * 0.022]], 0.022, mKepala, { pangkat: 0.45, pipih: 0.45, sisi: [1, 0, 0] }))
      },
    },
    ekor: { pivot: [-0.44, 0.88, 0], ayun: 0.2, buat: () => grup(bola(0.045, m, [-0.05, 0.015, 0], [1.4, 0.9, 0.9])) },
    kaki: {
      depan: { hip: [0.17, 0.69, 0.09], a: 0.27, b: 0.25, c: 0.16, ra: 0.065, rb: 0.03, rc: 0.024, rk: 0.022, kaki: () => kuku(0.024, '#3A3028', true) },
      belakang: { hip: [-0.32, 0.72, 0.1], a: 0.28, b: 0.26, c: 0.17, ra: 0.085, rb: 0.03, rc: 0.024, rk: 0.022, kaki: () => kuku(0.024, '#3A3028', true) },
    },
    gaya: { pola: 'pace', duty: 0.6, langkah: 0.32, angkat: 0.06, bob: 0.008, angguk: 0.02, oleng: 0.035, lipat: [1.1, 0.6], tapak: true },
    kecepatan: selang(r.laju, 5, 2.5),
    tambah: ({ tubuh, badan }) => tubuh.add(gumpal(badan.geometry, { n: 300, u: [0.03, 0.93], v: [0, 1], r: [0.03, 0.048], warna: warnaWol, seed: 'wolLlama' }), gumpal(badan.geometry, { n: 60, u: [0.2, 0.5], v: [-0.12, 0.12], r: [0.03, 0.045], warna: ['#9A6A42', '#8A5A36'], seed: 'pelanaLlama', tanam: 0.35 })),
    gerak: (t, dt, { kepala, gerakan }) => { const d = 1 - gerakan; kepala.rotation.z += sin(t * 0.8) * 0.12 * d; kepala.rotation.y = sin(t * 0.5) * 0.35 * d }, // berhenti, menoleh waspada
  })
}

/* ---------- dunia: desa kering (keledai), pegunungan Andes (llama) ---------- */
function rumahDesa(rnd) {
  const g = grup(kotak(2.2, 1.5, 1.8, kulit('#EDE4D2', 0.9), [0, 0.75, 0], null, 0.03))
  const atap = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 2.4, 3, 1), kulit('#B85A36', 0.8)); atap.rotation.set(PI / 2, 0, PI / 2); atap.position.set(0, 1.85, 0); atap.scale.set(1, 1, 0.5); g.add(atap)
  g.add(kotak(0.5, 0.9, 0.06, kulit('#7A5234'), [0.3, 0.45, 0.91], null, 0.01), kotak(0.4, 0.35, 0.06, kulit('#5A7A8A'), [-0.5, 0.9, 0.91], null, 0.01))
  g.scale.setScalar(0.9 + rnd() * 0.3)
  return g
}
const desaKering = dunia({
  langit: ['#5296DA', '#EAE4C8', '#E4D2A8'],
  tanah: ['#C8A676', gabung(bintik(['#B49060', '#D8BC8E', '#A88458', '#9AA060'], 320, 3, 12, 'desa'), (x, w, h) => { x.fillStyle = 'rgba(150,110,70,0.25)'; x.fillRect(0, h * 0.42, w, h * 0.16) }), 3],
  dekat: () => [...sebar(10, (rnd, i) => (i < 2 ? rumpun(rnd, '#A8A058', 0.28, 9) : i % 3 === 0 ? pohonDaun(rnd, '#7A9A48') : i % 3 === 1 ? batu(rnd, '#B0A08A') : rumpun(rnd, '#B4A45A', 0.4, 10)), { zMin: -7, zMax: -1.8, depan: 2 }),
    ...Array.from({ length: 8 }, (_, i) => { const p = pagarKayu('#9A7A54'); p.position.set(-12 + i * 3, 0, -2.4); p.rotation.y = 0.05 * (i % 3); return p }), hamparanRumput(['#B8AC60', '#9A9648'], 380, 0.14)],
  jauh: () => {
    const g = grup(...lingkar(6, (rnd) => rumahDesa(rnd), 11, 15, -PI * 0.2, -PI * 0.9, 'rumahDesa'), ...lingkar(7, () => bola(1, kulit('#B8A878', 1), [0, -1.4, 0], [8, 3, 4]), 17, 23, -PI * 0.05, -PI * 1.2, 'bukitDesa'),
      ...lingkar(8, (rnd) => pohonDaun(rnd, '#6E8E42'), 12, 18, -PI * 0.05, -PI * 1.2, 'pohonDesa'))
    g.traverse((c) => { c.castShadow = false })
    return g
  },
})
const andes = dunia({
  langit: ['#2E78D8', '#BCD8F2', '#D8D4B8'],
  tanah: ['#A49A5C', bintik(['#8E8850', '#BAB070', '#9A8A6A', '#7A7A4E'], 300, 3, 12, 'puna'), 3],
  dekat: () => [...sebar(12, (rnd, i) => (i < 2 ? rumpun(rnd, '#C8B462', 0.3, 10) : i % 3 === 0 ? batu(rnd, '#8A8278') : rumpun(rnd, '#D2BC66', 0.5, 13)), { zMin: -8, zMax: -1.8, depan: 2 }),
    ...Array.from({ length: 10 }, (_, i) => { const p = pagarBatu(acak('andes' + i)); p.position.set(-12 + i * 2.4, 0, -3.3); return p }), hamparanRumput(['#C4B064', '#A49A54'], 460, 0.2)],
  jauh: () => {
    const g = grup(gunung('#7A7E88', -8, -30, 18, 11, true), gunung('#8A8E98', 6, -32, 22, 12, true), gunung('#6E7480', 18, -26, 14, 9, true), gunung('#9098A2', -20, -26, 13, 9, true),
      ...lingkar(7, () => bola(1, kulit('#9A9460', 1), [0, -1.3, 0], [8, 3.2, 4]), 15, 21, -PI * 0.05, -PI * 1.2, 'bukitAndes'))
    g.traverse((c) => { c.castShadow = false })
    return g
  },
})

/* ---------- 8. RUSA BESAR (moose: rusa terbesar, punuk bahu tinggi, pinggul lebih rendah, kaki sangat panjang abu-krem,
   kepala panjang dengan hidung besar menggantung, gelambir di tenggorokan, tanduk pipih lebar bercabang; jalan melangkah tinggi) ---------- */
// tanduk pipih (palmate): telapak lebar dari Shape, tepi luarnya bergerigi cabang-cabang, diekstrusi tipis lalu dimiringkan
function tandukMoose(m, s) {
  const sh = new THREE.Shape(), c = [0.13, 0.0], R = 0.13
  sh.moveTo(0, -0.02); sh.lineTo(0.06, -0.05); sh.lineTo(0.08, -0.1)
  const n = 7
  for (let i = 0; i <= n * 2; i++) { const a = -1.1 + (2.2 * i) / (n * 2), rr = i % 2 ? R + 0.07 : R; sh.lineTo(c[0] + cos(a) * rr * 1.05, c[1] + sin(a) * rr) }
  sh.lineTo(0.12, 0.15); sh.lineTo(0.07, 0.2); sh.lineTo(0.07, 0.12); sh.lineTo(0.04, 0.05); sh.lineTo(0, 0.02); sh.lineTo(0, -0.02)
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 6 })
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, y, z + 0.25 * x * x, s * x) } // X bentuk -> samping, Y bentuk -> depan, cekung ke atas
  geo.computeVertexNormals()
  const g = grup(jaring(geo, m)); g.rotation.x = -s * 0.45
  return g
}
function rusaBesar(r) {
  const m = bahanBulu({ dasar: '#4E3626', punggung: '#3E2A1E', perut: '#3A281C', serat: 1.3, garisSerat: 1.4 })
  const mKepala = bahanBulu({ dasar: '#4A3324', serat: 0.9, lukis: ujungMoncong('#3A2A20', 0.7) })
  const mKaki = bahanBulu({ dasar: '#4A3424', serat: 1.0 })
  const mPucat = bahanBulu({ dasar: '#AE9E88', serat: 0.8 })
  const mTanduk = bahanBulu({ dasar: '#CDBE9E', serat: 0.3, tonjol: 3, lukis: keriput('rgba(90,70,50,0.35)', 260, 'tandukMoose') })
  let gelambir = null
  return berkaki4(r, {
    m, mKaki,
    badan: [[-0.68, 1.15, 0.03, 0.03], [-0.66, 1.17, 0.16, 0.17, 0.19], [-0.56, 1.18, 0.22, 0.22, 0.25], [-0.35, 1.18, 0.24, 0.22, 0.26], [-0.1, 1.2, 0.25, 0.25, 0.27], [0.1, 1.25, 0.24, 0.3, 0.27],
      [0.25, 1.27, 0.2, 0.29, 0.25], [0.36, 1.26, 0.14, 0.21, 0.16], [0.44, 1.3, 0.1, 0.13, 0.11], [0.5, 1.36, 0.085, 0.1, 0.09], [0.54, 1.4, 0.03, 0.03]],
    kepala: {
      pivot: [0.52, 1.39, 0], m: mKepala,
      potongan: [[-0.1, 0.0, 0.08, 0.1, 0.09], [0.0, 0.0, 0.085, 0.1, 0.09], [0.1, -0.04, 0.074, 0.084, 0.08], [0.2, -0.09, 0.068, 0.074, 0.074], [0.3, -0.14, 0.072, 0.076, 0.078], [0.38, -0.18, 0.078, 0.076, 0.082, 2.5], [0.43, -0.21, 0.07, 0.064, 0.072, 2.5], [0.46, -0.24, 0.04, 0.035, 0.04], [0.47, -0.25, 0.01, 0.01]],
      tambah: (kg) => {
        kg.add(bola(0.05, mKepala, [0.43, -0.275, 0], [1.1, 0.7, 1.15])) // bibir atas menggantung
        kg.add(...lubangHidung(0.018, 0.455, -0.2, 0.04))
        kg.add(...duaMata(0.017, 0.12, -0.01, 0.075, { iris: '#1E120C', kelopak: '#2E2018', serong: 1.05 }))
        for (const s of [1, -1]) {
          const t = telinga({ panjang: 0.15, lebar: 0.06, tebal: 0.014, runcing: 1.2, m: mKepala, mDalam: kulit('#6A5040') }); t.position.set(-0.07, 0.07, s * 0.07); t.rotation.set(s * 1.05, 0, -0.35); kg.add(t)
          kg.add(tanduk([[-0.02, 0.07, s * 0.05], [-0.025, 0.1, s * 0.09], [-0.03, 0.12, s * 0.13]], 0.026, mTanduk, { pangkat: 0.2 }))
          const tk = tandukMoose(mTanduk, s); tk.position.set(-0.03, 0.12, s * 0.12); tk.scale.setScalar(1.05); kg.add(tk)
        }
        // gelambir (bell) menggantung di tenggorokan, berjumbai rambut di ujung
        gelambir = poros([0.02, -0.08, 0], tanduk([[0, 0, 0], [-0.01, -0.1, 0], [-0.025, -0.2, 0]], 0.045, m, { pipih: 0.35, pangkat: 0.6 }), rumbai(Array.from({ length: 8 }, (_, i) => ({ p: [-0.024, -0.19, (i % 3 - 1) * 0.006], d: [(i % 3 - 1) * 0.2, -1, 0], c: '#2E2018' })), { r: 0.012, panjang: 0.07 }))
        kg.add(gelambir)
      },
    },
    ekor: { pivot: [-0.66, 1.25, 0], ayun: 0.3, buat: () => tanduk([[0, 0, 0], [-0.03, -0.04, 0], [-0.04, -0.09, 0]], 0.03, m) },
    kaki: {
      depan: { hip: [0.22, 1.02, 0.14], a: 0.36, b: 0.36, c: 0.28, ra: 0.1, rb: 0.048, rc: 0.034, rk: 0.03, kaki: () => kuku(0.045, '#2A2420', true) },
      belakang: { hip: [-0.5, 1.07, 0.15], a: 0.38, b: 0.38, c: 0.3, ra: 0.13, rb: 0.05, rc: 0.034, rk: 0.03, kaki: () => kuku(0.045, '#2A2420', true) },
    },
    gaya: { pola: 'jalan', duty: 0.62, langkah: 0.5, angkat: 0.16, bob: 0.014, angguk: 0.05, oleng: 0.02, lipat: [1.35, 0.9], tapak: true },
    kecepatan: selang(r.laju, 6, 3),
    tambah: ({ kaki }) => warnaiKaki(kaki, { c: mPucat, b: bahanBulu({ dasar: '#7A6450', serat: 0.9, lukis: (x, w, h) => { const g = x.createLinearGradient(0.2 * w, 0, 0.8 * w, 0); g.addColorStop(0, 'rgba(78,54,38,1)'); g.addColorStop(1, 'rgba(168,152,130,1)'); x.fillStyle = g; x.fillRect(0, 0, w, h) } }) }),
    gerak: (t, dt, { kepala, gerakan, fase }) => {
      const d = 1 - gerakan
      kepala.rotation.z += -0.55 * d * halus((sin(t * 0.9) + 1) / 2) + sin(t * 7) * 0.02 * d // menjangkau ranting rendah sambil mengunyah
      gelambir.rotation.z = sin(fase * TAU * 2) * 0.15 * gerakan + sin(t * 1.3) * 0.05
    },
  })
}

/* ---------- 9. KUDA (kuda cokelat bay: leher panjang melengkung, kepala panjang berprofil lurus, moncong gelap, bintang putih di dahi,
   surai dan ekor hitam panjang, kaki bawah hitam, kuku tunggal; berganti langkah walk -> trot -> gallop -> trot -> walk) ---------- */
const GAYA_KUDA = {
  walk: { off: [0.25, 0.75, 0, 0.5], duty: 0.62, langkah: 0.4, angkat: 0.08, lipat: [1.0, 0.6], bob: 0.01, angguk: 0.06, laju: 0.8, lambung: 0 },
  trot: { off: [0.5, 1.0, 0, 0.5], duty: 0.45, langkah: 0.5, angkat: 0.12, lipat: [1.5, 1.0], bob: 0.02, angguk: 0.01, laju: 1.7, lambung: 0 },
  gallop: { off: [0.42, 0.52, 0, 0.1], duty: 0.32, langkah: 0.8, angkat: 0.16, lipat: [1.8, 1.25], bob: 0, angguk: 0.02, laju: 4.2, lambung: 1 },
}
// urutan 16 detik: walk 4 dtk, trot 4, gallop 4, trot 2, walk 2; peralihan 1 detik dicampur halus
const URUT_KUDA = [[0, 'walk'], [4, 'trot'], [8, 'gallop'], [12, 'trot'], [14, 'walk'], [16, 'walk']]
function gayaKuda(t) {
  const s = t % 16
  let i = 0; while (i < URUT_KUDA.length - 2 && s >= URUT_KUDA[i + 1][0]) i++
  const a = GAYA_KUDA[URUT_KUDA[i][1]], b = GAYA_KUDA[URUT_KUDA[i + 1][1]]
  const w = halus((s - (URUT_KUDA[i + 1][0] - 1)) / 1)
  const c = (k) => lerp(a[k], b[k], w)
  const lb = c('lambung')
  return { off: a.off.map((x, j) => lerp(x, b.off[j], w)), duty: c('duty'), langkah: c('langkah'), angkat: c('angkat'), lipat: [lerp(a.lipat[0], b.lipat[0], w), lerp(a.lipat[1], b.lipat[1], w)], bob: c('bob'), angguk: c('angguk'), laju: c('laju'),
    galop: lb, lambung: lb > 0.01 ? (f) => [0.035 * lb * sin(f * TAU + 1.2), 0.06 * lb * sin(f * TAU)] : null }
}
function kuda(r) {
  const m = bahanBulu({ dasar: '#8C4E2A', punggung: '#76401F', perut: '#9A5C36', serat: 0.7, tonjol: 0.9 })
  const mKepala = bahanBulu({ dasar: '#8C4E2A', serat: 0.6, lukis: gabung(pitaPunggung('#F2EEE8', 0.07, 0.33, 0.5), ujungMoncong('#3A241A', 0.78, 0.07)) })
  const mKaki = bahanBulu({ dasar: '#84482A', serat: 0.6 })
  const mHitam = bahanBulu({ dasar: '#1E1612', serat: 0.6 })
  const mBetis = bahanBulu({ dasar: '#84482A', serat: 0.6, lukis: (x, w, h) => { const g = x.createLinearGradient(0.45 * w, 0, 0.75 * w, 0); g.addColorStop(0, 'rgba(30,22,18,0)'); g.addColorStop(1, 'rgba(30,22,18,1)'); x.fillStyle = g; x.fillRect(0.45 * w, 0, w, h) } })
  const hitam = ['#1A1210', '#2A1E18', '#120C0A']
  let surai = null
  return berkaki4Gaya(r, {
    m, mKaki,
    badan: [[-0.68, 1.16, 0.03, 0.03], [-0.66, 1.18, 0.17, 0.17, 0.2], [-0.56, 1.2, 0.235, 0.23, 0.27], [-0.35, 1.16, 0.245, 0.23, 0.3], [-0.1, 1.14, 0.245, 0.23, 0.31], [0.1, 1.16, 0.235, 0.24, 0.31], [0.24, 1.2, 0.2, 0.23, 0.27],
      [0.34, 1.3, 0.13, 0.17, 0.15], [0.42, 1.43, 0.1, 0.13, 0.11], [0.48, 1.55, 0.08, 0.095, 0.08], [0.52, 1.62, 0.03, 0.03]],
    kepala: {
      pivot: [0.5, 1.6, 0], m: mKepala,
      potongan: [[-0.08, 0.0, 0.06, 0.075, 0.07], [0.0, -0.01, 0.066, 0.08, 0.072], [0.1, -0.07, 0.054, 0.064, 0.06], [0.2, -0.14, 0.045, 0.05, 0.05], [0.28, -0.19, 0.043, 0.046, 0.046], [0.33, -0.22, 0.041, 0.039, 0.041], [0.355, -0.235, 0.015, 0.015]],
      tambah: (kg) => {
        kg.add(...duaMata(0.021, 0.06, 0.005, 0.064, { iris: '#1E120C', kelopak: '#3A2214', serong: 1.05 }))
        kg.add(...lubangHidung(0.012, 0.345, -0.215, 0.03))
        for (const s of [1, -1]) { const t = telinga({ panjang: 0.1, lebar: 0.04, tebal: 0.01, runcing: 1.3, m: mKepala, mDalam: kulit('#4A2E20') }); t.position.set(-0.05, 0.07, s * 0.04); t.rotation.set(s * 0.2, 0, 0.12); kg.add(t) }
        kg.add(rumbai(Array.from({ length: 16 }, (_, i) => ({ p: [-0.04 + (i % 4) * 0.012, 0.075, ((i % 5) - 2) * 0.01], d: [1, 0.3 - (i % 3) * 0.2, ((i % 5) - 2) * 0.2], s: 0.8 + (i % 3) * 0.15, c: hitam[i % 3] })), { r: 0.012, panjang: 0.1, sisi: 4 })) // jambul dahi
      },
    },
    ekor: { pivot: [-0.67, 1.24, 0], buat: () => grup(tanduk([[0, 0, 0], [-0.05, -0.03, 0], [-0.09, -0.09, 0]], 0.035, mHitam), rumbai(Array.from({ length: 46 }, (_, i) => ({ p: [-0.07 - (i % 4) * 0.008, -0.07, ((i % 7) - 3) * 0.008], d: [-0.12 - (i % 5) * 0.05, -1, ((i % 7) - 3) * 0.06], s: 0.75 + (i % 6) * 0.07, c: hitam[i % 3] })), { r: 0.018, panjang: 0.55, sisi: 4 })) },
    kaki: {
      depan: { hip: [0.2, 0.97, 0.13], a: 0.32, b: 0.32, c: 0.3, ra: 0.11, rb: 0.05, rc: 0.03, rk: 0.028, kaki: () => kuku(0.042, '#2A1E18', false, 0.055) },
      belakang: { hip: [-0.5, 1.03, 0.14], a: 0.36, b: 0.34, c: 0.32, ra: 0.15, rb: 0.05, rc: 0.03, rk: 0.028, kaki: () => kuku(0.042, '#2A1E18', false, 0.055) },
    },
    gayaDi: gayaKuda,
    kecepatan: (t) => gayaKuda(t).laju,
    tambah: ({ tubuh, badan, kaki }) => {
      warnaiKaki(kaki, { b: mBetis, c: mHitam })
      // surai hitam panjang jatuh ke satu sisi leher
      surai = rumbai(jumbaiDi(badan.geometry, { n: 170, u: [0.76, 1.0], v: [-0.05, 0.03], condong: [-0.25, -0.5, 1], kuat: 0.6, warna: hitam, seed: 'suraiKuda', s: [0.7, 1.15] }), { r: 0.016, panjang: 0.15, sisi: 4 })
      tubuh.add(surai)
    },
    gerak: (t, dt, { ekor, g, fase }) => {
      ekor.rotation.z = 0.15 + 0.5 * g.galop + sin(fase * TAU) * 0.06 // ekor terangkat saat gallop
      ekor.rotation.y = sin(t * 1.6) * 0.18 + sin(fase * TAU) * 0.08
      surai.rotation.x = sin(fase * TAU * 2) * 0.02 * (1 + g.galop)
    },
  })
}

/* ---------- dunia: hutan boreal (rusa besar), padang kuda ---------- */
function birch(rnd) {
  const tex = kanvas(64, 256, (x, w, h) => { x.fillStyle = '#EDEAE2'; x.fillRect(0, 0, w, h); const r2 = acak('birch'); x.fillStyle = '#2A2622'; for (let i = 0; i < 30; i++) x.fillRect(r2() * w, r2() * h, 4 + r2() * 20, 2 + r2() * 4) })
  const g = grup(tabung(0.06, 0.09, 2.6, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), [0, 1.3, 0], null, 8))
  for (let i = 0; i < 4; i++) g.add(bola(0.42 + rnd() * 0.15, mDaun(['#8AAE3E', '#C8B23A', '#9ABE48'][i % 3]), [(rnd() - 0.5) * 0.5, 2.4 + rnd() * 0.6, (rnd() - 0.5) * 0.5]))
  g.scale.setScalar(1 + rnd() * 0.6)
  return g
}
const hutanBoreal = dunia({
  langit: ['#6A9AC8', '#D6E4EE', '#C8D4C4'],
  tanah: ['#6A7444', bintik(['#5A6438', '#8A9258', '#B8B890', '#7A5A3A', '#4E5A34'], 340, 3, 12, 'boreal'), 3],
  dekat: () => [...sebar(13, (rnd, i) => (i < 2 ? rumpun(rnd, '#6E8A3E', 0.3, 9) : i % 4 === 0 ? cemara(rnd) : i % 4 === 1 ? birch(rnd) : i % 4 === 2 ? kayuRebah(rnd, 1) : batu(rnd, '#7E8478')), { zMin: -9, zMax: -2.4, depan: 2 }), hamparanRumput(['#7A9A48', '#5E7E3A'], 420, 0.16)],
  jauh: () => {
    const danau = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshStandardMaterial({ color: '#5E86A0', roughness: 0.06, metalness: 0.3 })); danau.rotation.x = -PI / 2; danau.position.set(2, 0.01, -10); danau.scale.set(7, 2.4, 1)
    const g = grup(danau, ...lingkar(18, (rnd, i) => (i % 4 === 3 ? birch(rnd) : cemara(rnd)), 12, 18, -PI * 0.05, -PI * 1.25, 'borealJauh'), gunung('#6E7E8E', -10, -32, 14, 11, true), gunung('#7E8E9C', 8, -31, 11, 9, true))
    g.traverse((c) => { c.castShadow = false })
    return g
  },
})
const padangKuda = dunia({
  langit: ['#4E98E4', '#D4EAF8', '#D4E8C0'],
  tanah: ['#7CB24E', bintik(['#6AA242', '#94C460', '#B8C46A', '#F2E070', '#FFFFFF'], 260, 3, 9, 'padangKuda'), 3],
  dekat: () => [...sebar(10, (rnd, i) => (i < 2 ? rumpun(rnd, '#62A042', 0.3, 9) : i % 3 === 0 ? pohonDaun(rnd, '#4E9444') : i % 3 === 1 ? grup(...Array.from({ length: 5 }, () => { const b = bunga(rnd, 0.5); b.position.set((rnd() - 0.5) * 0.8, 0, (rnd() - 0.5) * 0.5); return b })) : rumpun(rnd, '#5A9A3E', 0.35, 9)), { zMin: -8, zMax: -3.2, depan: 2 }),
    ...Array.from({ length: 12 }, (_, i) => { const p = pagarKayu('#F2EFE8'); p.position.set(-12 + i * 2, 0, -2.6); return p }), hamparanRumput(['#88C058', '#6AA446'], 520, 0.16)],
  jauh: () => {
    const l = lumbungMerah(); l.position.set(6, 0, -18); l.rotation.y = -0.5
    const g = grup(l, ...lingkar(8, () => bola(1, kulit('#88BE5C', 1), [0, -1.3, 0], [8, 3.2, 5]), 15, 22, -PI * 0.05, -PI * 1.2, 'bukitKuda'), ...lingkar(9, (rnd) => pohonDaun(rnd, '#4A9040'), 12, 18, -PI * 0.1, -PI * 1.2, 'pohonKuda'))
    g.traverse((c) => { c.castShadow = false })
    return g
  },
})

/* ---------- daftar resep ---------- */
export const RESEP_MAMALIA3 = {
  gajah: resep(gajah, { dunia: sabanaGajah, laju: 0.5, siap: kameraRendah({ kabut: ['#EED6AC', 10, 38] }) }),
  sapi: resep(sapi, { dunia: peternakan(), laju: 0.5, siap: kameraRendah({ kabut: ['#D6EAC4', 10, 40] }) }),
  babi: resep(babi, { dunia: peternakan({ lumpur: true }), laju: 0.45, siap: kameraRendah({ kabut: ['#D6EAC4', 10, 38], naik: 0.1 }) }),
  anjing: resep(anjing, { dunia: taman, laju: 0.85, siap: kameraRendah({ kabut: ['#D8ECC8', 10, 38], naik: 0.08 }) }),
  keledai: resep(keledai, { dunia: desaKering, laju: 0.45, siap: kameraRendah({ kabut: ['#E8DCBC', 10, 38] }) }),
  llama: resep(llama, { dunia: andes, laju: 0.5, siap: kameraRendah({ kabut: ['#DCE2E6', 18, 60], naik: 0.02 }) }),
  'rusa besar': resep(rusaBesar, { dunia: hutanBoreal, laju: 0.5, siap: kameraRendah({ kabut: ['#C8D4C4', 10, 40] }) }),
  kuda: resep(kuda, { dunia: padangKuda, laju: 0.8, siap: kameraRendah({ kabut: ['#D4E8C0', 10, 42] }) }),
  domba: resep(domba, { dunia: padangDomba, laju: 0.45, siap: kameraRendah({ kabut: ['#D6E8C2', 10, 40], naik: 0.1 }) }),
}
