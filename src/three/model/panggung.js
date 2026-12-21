import * as THREE from 'three'
import { acak, bahan, bola, grup, kotak, tabung, kerucut, TAU } from './alat.js'

/* Panggung tempat model berdiri, ukurannya mengikuti model baku (sisi terpanjang 2, alas di y = 0, menghadap +X).
   Benda yang "berjalan" sebenarnya diam; jalannya yang bergeser ke -X dengan kecepatan r.laju (satuan/detik).
   tick(t, dt) dipanggil tiap bingkai. apung(model, t) dipakai panggung air dan udara untuk mengayun model. */

const PANJANG = 16
// sekumpulan benda yang digeser ke -X terus, lalu muncul lagi di ujung kanan
function arus(items, laju) {
  const g = grup(...items)
  return {
    g,
    tick: (dt) => {
      for (const o of g.children) {
        o.position.x -= laju * dt
        if (o.position.x < -PANJANG / 2) o.position.x += PANJANG
      }
    },
  }
}

function bayangan(r = 2.4) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.ShadowMaterial({ opacity: 0.22 }))
  m.rotation.x = -Math.PI / 2; m.position.y = 0.001; m.receiveShadow = true
  return m
}

function awanBola(rnd, k = 1) {
  const putih = bahan('#FFFFFF', { kasar: 1 })
  const g = grup()
  for (let i = 0; i < 5; i++) g.add(bola(0.32 + rnd() * 0.25, putih, [(i - 2) * 0.32, rnd() * 0.18, (rnd() - 0.5) * 0.3]))
  g.children.forEach((b) => { b.castShadow = false })
  g.scale.setScalar(k)
  return g
}

const P = {
  // jalan aspal dengan marka putus-putus yang bergeser = kendaraan melaju
  jalan: (r) => {
    const lebar = r.lebarJalan ?? 2.6
    const g = grup(
      kotak(PANJANG, 0.04, lebar, bahan('#4A4E57', { kasar: 0.9 }), [0, -0.02, 0], null, 0),
      kotak(PANJANG, 0.03, 2, bahan('#7CC46A', { kasar: 1 }), [0, -0.03, lebar / 2 + 1], null, 0),
      kotak(PANJANG, 0.03, 2, bahan('#7CC46A', { kasar: 1 }), [0, -0.03, -lebar / 2 - 1], null, 0),
      kotak(PANJANG, 0.06, 0.08, bahan('#E8E2D2'), [0, 0, lebar / 2], null, 0),
      kotak(PANJANG, 0.06, 0.08, bahan('#E8E2D2'), [0, 0, -lebar / 2], null, 0),
    )
    const marka = arus(Array.from({ length: 8 }, (_, i) => kotak(0.9, 0.012, 0.09, bahan('#F4F1E6'), [-PANJANG / 2 + i * 2, 0.006, -(r.markaZ ?? 0)], null, 0)), r.laju ?? 2.4)
    const rnd = acak('jalan')
    const hiasan = arus(Array.from({ length: 6 }, (_, i) => {
      const z = (i % 2 ? 1 : -1) * (lebar / 2 + 0.5 + rnd() * 0.6)
      return i % 3 === 0
        ? grup(tabung(0.06, 0.08, 0.5, bahan('#8A5A3B'), [0, 0.25, 0]), bola(0.38, bahan('#4FAE5F', { kasar: 0.9 }), [0, 0.7, 0], [1, 1.1, 1])).translateX(-PANJANG / 2 + i * 2.7).translateZ(z)
        : bola(0.22, bahan('#5DB86A', { kasar: 0.9 }), [-PANJANG / 2 + i * 2.7, 0.1, z], [1.4, 0.7, 1])
    }), r.laju ?? 2.4)
    g.add(marka.g, hiasan.g)
    return { grup: g, tick: (t, dt) => { marka.tick(dt); hiasan.tick(dt) } }
  },
  // rel kereta: bantalan dan kerikil bergeser; kereta cepat ditambah garis angin
  rel: (r) => {
    const laju = r.laju ?? 3
    const g = grup(
      kotak(PANJANG, 0.08, 1.5, bahan('#9C948A', { kasar: 1 }), [0, -0.06, 0], null, 0),
      kotak(PANJANG, 0.03, 3, bahan('#86C472', { kasar: 1 }), [0, -0.1, 2.2], null, 0),
      kotak(PANJANG, 0.03, 3, bahan('#86C472', { kasar: 1 }), [0, -0.1, -2.2], null, 0),
      ...[-0.42, 0.42].map((z) => kotak(PANJANG, 0.07, 0.07, bahan('#B9BEC7', { kasar: 0.3, logam: 0.8 }), [0, 0.03, z * (r.lebarRel ?? 1)], null, 0)),
    )
    const bantal = arus(Array.from({ length: 32 }, (_, i) => kotak(0.16, 0.05, 1.2 * (r.lebarRel ?? 1), bahan('#6E4E36', { kasar: 0.9 }), [-PANJANG / 2 + i * 0.5, -0.01, 0], null, 0)), laju)
    g.add(bantal.g)
    let angin = null
    if (r.angin) {
      const rnd = acak('angin')
      const m = bahan('#FFFFFF', { buram: 0.55 })
      angin = arus(Array.from({ length: 14 }, (_, i) => kotak(0.9 + rnd() * 1.2, 0.015, 0.015, m, [-PANJANG / 2 + i * 1.15, 0.3 + rnd() * 1.1, (rnd() - 0.5) * 2.4], null, 0)), laju * 2.2)
      angin.g.children.forEach((o) => { o.castShadow = false })
      g.add(angin.g)
    }
    return { grup: g, tick: (t, dt) => { bantal.tick(dt); angin?.tick(dt) } }
  },
  // air: permukaan bergelombang; perahu naik-turun dan bergoyang mengikuti ombak
  air: (r) => {
    const geo = new THREE.PlaneGeometry(14, 14, 70, 70)
    geo.rotateX(-Math.PI / 2)
    const air = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: r.warnaAir ?? '#2E8FD6', roughness: 0.18, metalness: 0.15, transparent: true, opacity: 0.92 }))
    air.receiveShadow = true
    const pos = geo.attributes.position
    const laju = r.laju ?? 1.2
    const tinggi = (x, z, t) => Math.sin(x * 1.6 + t * 2.2 + laju * t * 1.6) * 0.05 + Math.sin(z * 2.1 - t * 1.7) * 0.035 + Math.sin((x + z) * 3 + t * 3) * 0.015
    const busa = arus(Array.from({ length: 10 }, (_, i) => {
      const b = bola(0.12, bahan('#FFFFFF', { kasar: 0.6, buram: 0.85 }), [-PANJANG / 2 + i * 1.6, 0.02, (i % 2 ? 1 : -1) * (0.9 + (i % 3) * 0.3)], [2.2, 0.25, 1])
      b.castShadow = false
      return b
    }), laju)
    const celup = r.celup ?? 0.22
    return {
      grup: grup(air, busa.g),
      tick: (t, dt) => {
        for (let i = 0; i < pos.count; i++) pos.setY(i, tinggi(pos.getX(i), pos.getZ(i), t))
        pos.needsUpdate = true; geo.computeVertexNormals()
        busa.tick(dt)
      },
      apung: (m, t) => { m.position.y = tinggi(0, 0, t) - celup; m.rotation.z = Math.sin(t * 1.4) * 0.05; m.rotation.x = Math.sin(t * 1.1 + 1) * 0.04 },
    }
  },
  // langit: awan lewat dari kanan ke kiri, model terbang naik-turun pelan
  udara: (r) => {
    const rnd = acak('awan')
    const awan = arus(Array.from({ length: 7 }, (_, i) => di(awanBola(rnd, 0.6 + rnd() * 0.6), [-PANJANG / 2 + i * 2.3, -0.9 + rnd() * 2.6, -1.6 - rnd() * 2.5])), r.laju ?? 2.2)
    const depan = arus(Array.from({ length: 2 }, (_, i) => di(awanBola(rnd, 0.4), [-PANJANG / 2 + i * 8, -0.9 + rnd() * 0.3, 2.2])), (r.laju ?? 2.2) * 1.4)
    return {
      grup: grup(awan.g, depan.g),
      tick: (t, dt) => { awan.tick(dt); depan.tick(dt) },
      apung: (m, t) => { m.position.y = Math.sin(t * 1.3) * 0.08; m.rotation.x = Math.sin(t * 0.9) * 0.05 + (r.miring ?? 0) },
    }
  },
  // meja kayu bundar untuk benda di rumah
  meja: (r) => {
    const g = grup(
      tabung(1.7, 1.7, 0.1, bahan(r.warnaMeja ?? '#C99A6B', { kasar: 0.55 }), [0, -0.05, 0], null, 64),
      tabung(1.72, 1.72, 0.02, bahan('#A87A4E', { kasar: 0.6 }), [0, -0.1, 0], null, 64),
      bayangan(1.7),
    )
    return { grup: g, tick: () => {} }
  },
  // lantai rumah (benda besar: tempat tidur, sofa, bak mandi)
  lantai: () => {
    const g = grup(tabung(2.1, 2.1, 0.06, bahan('#D9B98F', { kasar: 0.7 }), [0, -0.03, 0], null, 64), tabung(1.5, 1.5, 0.012, bahan('#E86E5E', { kasar: 1 }), [0, 0.006, 0], null, 48), bayangan(2))
    return { grup: g, tick: () => {} }
  },
  // padang rumput; laju > 0 membuat rumput dan bunga bergeser (hewan berlari)
  rumput: (r) => {
    const laju = r.laju ?? 0
    const rnd = acak('rumput')
    const tanah = laju ? kotak(PANJANG, 0.06, 3.2, bahan(r.warnaTanah ?? '#79C267', { kasar: 1 }), [0, -0.03, 0], null, 0) : tabung(2.1, 2.1, 0.06, bahan(r.warnaTanah ?? '#79C267', { kasar: 1 }), [0, -0.03, 0], null, 64)
    const daun = bahan('#4F9E45', { kasar: 1 })
    const bunga = ['#FF8FB1', '#FFD84D', '#FFFFFF', '#B78CFF']
    const item = Array.from({ length: laju ? 26 : 12 }, (_, i) => {
      const x = laju ? -PANJANG / 2 + i * (PANJANG / 26) : Math.cos(i * 2.4) * (1.2 + rnd() * 0.7)
      const z = laju ? (rnd() - 0.5) * 2.8 : Math.sin(i * 2.4) * (1.2 + rnd() * 0.7)
      if (Math.abs(z) < 0.35 && laju) return grup()
      return i % 3 === 0
        ? grup(tabung(0.008, 0.008, 0.16, daun, [0, 0.08, 0]), bola(0.04, bahan(bunga[i % 4]), [0, 0.17, 0])).translateX(x).translateZ(z)
        : grup(...[-0.03, 0, 0.03].map((dx, k) => kerucut(0.02, 0.14 + k * 0.03, daun, [dx, 0.07, 0], [0, 0, dx * 4], 5))).translateX(x).translateZ(z)
    })
    const a = laju ? arus(item, laju) : { g: grup(...item), tick: () => {} }
    if (!laju) a.g.add(bayangan(2))
    return { grup: grup(tanah, a.g, laju ? bayangan(2.4) : null), tick: (t, dt) => a.tick(dt) }
  },
  // dahan / tanah gelap untuk serangga kecil (dilihat dekat)
  daun: () => {
    const d = new THREE.Mesh(new THREE.CircleGeometry(1.9, 48), bahan('#5DAA4A', { kasar: 0.7, sisi: true }))
    d.rotation.x = -Math.PI / 2; d.scale.set(1, 0.62, 1); d.receiveShadow = true
    return { grup: grup(d, kotak(3.4, 0.02, 0.03, bahan('#3F8A35'), [0, 0.012, 0], null, 0)), tick: () => {} }
  },
  // bawah laut: pasir, rumput laut bergoyang, gelembung naik
  laut: () => {
    const rnd = acak('laut')
    const pasir = tabung(2.2, 2.2, 0.08, bahan('#EED29A', { kasar: 1 }), [0, -0.6, 0], null, 64)
    const rumpai = Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * TAU + 0.5, rr = 1.4 + rnd() * 0.4
      const g = grup(...Array.from({ length: 4 }, (_, k) => kotak(0.07, 0.22, 0.02, bahan(i % 2 ? '#3FA66B' : '#2E8B57'), [0, 0.11 + k * 0.2, 0], [0, 0, (k % 2 ? 0.2 : -0.2)], 0.01)))
      g.position.set(Math.cos(a) * rr, -0.56, Math.sin(a) * rr - 0.6)
      return g
    })
    const gel = Array.from({ length: 9 }, () => {
      const b = bola(0.03 + rnd() * 0.04, bahan('#E6F7FF', { kaca: 0.5 }), [(rnd() - 0.5) * 3, -0.5 + rnd() * 3, (rnd() - 0.5) * 2])
      b.castShadow = false
      return b
    })
    return {
      grup: grup(pasir, ...rumpai, ...gel),
      tick: (t, dt) => {
        rumpai.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.3 + i) * 0.18 })
        gel.forEach((b, i) => { b.position.y += dt * (0.4 + (i % 3) * 0.15); b.position.x += Math.sin(t * 3 + i) * 0.002; if (b.position.y > 2.4) b.position.y = -0.5 })
      },
      apung: (m, t) => { m.position.y = 0.4 + Math.sin(t * 1.2) * 0.08 },
      latar: '#3E9BD3',
    }
  },
  // salju: lereng putih yang bergeser (kereta salju)
  salju: (r) => {
    const g = grup(kotak(PANJANG, 0.08, 3.2, bahan('#F4F8FF', { kasar: 0.9 }), [0, -0.04, 0], null, 0))
    const rnd = acak('salju')
    const a = arus(Array.from({ length: 8 }, (_, i) => (i % 2
      ? grup(kerucut(0.35, 0.9, bahan('#2F7D4A'), [0, 0.6, 0]), kerucut(0.28, 0.5, bahan('#FFFFFF'), [0, 0.95, 0]), tabung(0.06, 0.06, 0.2, bahan('#6B4A33'), [0, 0.1, 0])).translateX(-PANJANG / 2 + i * 2).translateZ((rnd() > 0.5 ? 1 : -1) * (1.3 + rnd() * 0.5))
      : bola(0.2, bahan('#FFFFFF', { kasar: 0.9 }), [-PANJANG / 2 + i * 2, 0, (rnd() - 0.5) * 2.6], [1.6, 0.5, 1]))), r.laju ?? 2)
    g.add(a.g)
    return { grup: g, tick: (t, dt) => a.tick(dt) }
  },
  kosong: () => ({ grup: grup(), tick: () => {} }),
  // [panggung-tambahan-mamalia]
  // dunia tempat hidup mamalia (padang pasir, sabana, hutan, sawah, ...): dibangun oleh resepnya sendiri (hewanMamalia.js)
  mamalia: (r) => r.dunia(r),
  // [panggung-tambahan-lain]
  // panggung tempat hidup hewan revisi (hewanLain.js): dibangun panggungLain.js menurut r.tempat (purba, hutan, dahan, es, pantai, sungai, kolam, lantai, malam)
  lain: (r) => r.tempatLain(r),
  // [panggung-tambahan-buah]
  // talenan kayu di meja bertaplak: dibangun resep buah sendiri (buah.js)
  buah: (r) => r.alas(r),
}

function di(o, p) { o.position.set(...p); return o }

export function panggung(nama, r) {
  return (P[nama] ?? P.meja)(r)
}
