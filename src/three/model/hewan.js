import { RESEP_MAMALIA } from './hewanMamalia.js'
import { RESEP_LAIN } from './hewanLain.js'
import { RESEP_MAMALIA3 } from './hewanMamalia3.js'
import { RESEP_BURUNG } from './hewanBurung.js'
import { RESEP_IKAN } from './hewanIkan.js'
import { RESEP_MAMALIA4 } from './hewanMamalia4.js'
import { RESEP_SERANGGA } from './hewanSerangga.js'
import { RESEP_LAIN6 } from './hewanLain6.js'
import { THREE, bahan, unik, kotak, tabung, bola, kerucut, donat, kapsul, putar, tebal, pipa, grup, di, poros, kanvas, TAU } from './alat.js'

/* Resep 3D hewan Kenal kata, dibangun dengan kode (paket Quaternius belum bisa diunduh). Tiap hewan punya kerangka
   sederhana yang bergerak: kaki empat melangkah atau berlari bergantian, burung mengepak sayap, ikan mengibas ekor,
   serangga menggerakkan enam kaki dan sayap, ular meliuk, katak dan kanguru melompat, gurita menggoyang tentakel.
   Panggungnya mengikuti tempat hidupnya: padang rumput yang bergeser (berlari), langit (terbang), bawah laut (berenang),
   air (berenang di permukaan), daun (serangga kecil). Semua menghadap +X. */

const HITAM = '#16171B'
const kulit = (c, kasar = 0.85) => bahan(c, { kasar })
const sin = Math.sin

/* ---------- pola kulit (tekstur kanvas untuk badan) ---------- */
const POLA = {
  loreng: (c2) => (x, w, h) => { x.fillStyle = c2; for (let i = 0; i < 14; i++) { const px = (i / 14) * w; x.beginPath(); x.moveTo(px, 0); x.quadraticCurveTo(px + 18, h * 0.25, px + 4, h * 0.45); x.lineTo(px + 12, h * 0.45); x.quadraticCurveTo(px + 26, h * 0.25, px + 14, 0); x.fill(); x.beginPath(); x.moveTo(px, h); x.quadraticCurveTo(px + 18, h * 0.75, px + 4, h * 0.55); x.lineTo(px + 12, h * 0.55); x.quadraticCurveTo(px + 26, h * 0.75, px + 14, h); x.fill() } },
  zebra: (c2) => (x, w, h) => { x.fillStyle = c2; for (let i = 0; i < 22; i++) { const px = (i / 22) * w; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + 10, 0); x.quadraticCurveTo(px + 22, h / 2, px + 10, h); x.lineTo(px, h); x.quadraticCurveTo(px + 12, h / 2, px, 0); x.fill() } },
  tutul: (c2) => (x, w, h) => { x.fillStyle = c2; for (let i = 0; i < 90; i++) { x.beginPath(); x.arc((i * 97) % w, (i * 53) % h, 7, 0, TAU); x.fill() } },
  jerapah: (c2) => (x, w, h) => { x.fillStyle = c2; for (let i = 0; i < 70; i++) { const px = (i * 71) % w, py = (i * 37) % h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 22, py + 4); x.lineTo(px + 26, py + 22); x.lineTo(px + 4, py + 26); x.closePath(); x.fill() } },
  totol: (c2) => (x, w, h) => { x.fillStyle = c2; for (let i = 0; i < 30; i++) { x.beginPath(); x.ellipse((i * 113) % w, (i * 71) % h, 22, 14, i, 0, TAU); x.fill() } },
  sisik: (c2) => (x, w, h) => { x.strokeStyle = c2; x.lineWidth = 2; for (let y = 0; y < h; y += 12) for (let i = 0; i < w; i += 16) { x.beginPath(); x.arc(i + (y % 24 ? 8 : 0), y, 8, 0, Math.PI); x.stroke() } },
  garis: (c2) => (x, w, h) => { x.fillStyle = c2; for (let i = 0; i < 6; i++) x.fillRect((i / 6) * w + w / 24, 0, w / 14, h) },
}
function kulitPola(c, pola, c2, kasar = 0.85) {
  if (!pola) return kulit(c, kasar)
  const tex = kanvas(512, 256, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); POLA[pola](c2)(x, w, h) })
  return new THREE.MeshStandardMaterial({ map: tex, roughness: kasar })
}
// mata: pupil hitam mengkilap dengan titik cahaya, bisa dengan bola mata putih
function mata(r, p, putih = true) {
  const g = grup(bola(r, bahan(HITAM, { kasar: 0.08 }), [0, 0, 0]), bola(r * 0.32, bahan('#FFFFFF', { sinar: '#FFFFFF', kuat: 0.6 }), [r * 0.55, r * 0.45, r * 0.4]))
  if (putih) g.add(bola(r * 1.18, bahan('#F4EFE6', { kasar: 0.4 }), [-r * 0.25, 0, 0]))
  g.position.set(...p)
  return g
}
const sepasangMata = (r, x, y, z, putih) => [mata(r, [x, y, z], putih), mata(r, [x, y, -z], putih)]
function hidup(g, tick) { g.userData.tick = tick; tick(0); return g }

/* ---------- hewan berkaki empat ---------- */
function kaki4(o) {
  const {
    c = '#B07A4A', c2 = null, pola = null, warnaPola = HITAM, L = 1.3, H = 0.6, W = 0.5, kaki = 0.6, tebalKaki = 0.09, leher = 0.3, sudutLeher = 0.9,
    kepala = 0.28, moncong = 0.22, telinga = 'runcing', ekor = 'panjang', gerak = 'jalan', kuku = null, cK = null, extra = null, punggung = null, lebarKepala = 0.85,
  } = o
  const m = kulitPola(c, pola, warnaPola)
  const m2 = c2 ? kulit(c2) : m
  const yB = kaki + H * 0.42
  const badan = grup(bola(1, m, [0, 0, 0], [L / 2, H / 2, W / 2]), bola(1, m, [L * 0.28, H * 0.05, 0], [L * 0.28, H * 0.48, W * 0.48]), bola(1, m2, [0, -H * 0.18, 0], [L * 0.4, H * 0.32, W * 0.42]))
  badan.position.y = yB
  // leher dan kepala
  const ujungLeher = [L * 0.42 + Math.cos(sudutLeher) * leher, yB + H * 0.15 + Math.sin(sudutLeher) * leher, 0]
  const t = kepala
  const kepalaG = poros(ujungLeher, bola(t, m, [0, 0, 0], [1.05, 0.9, lebarKepala]), bola(t * 0.62, m2, [t * 0.75 + moncong * 0.4, -t * 0.25, 0], [1 + moncong * 2.2, 0.75, 0.9]), bola(t * 0.16, bahan('#2A1E1A', { kasar: 0.3 }), [t * 1.1 + moncong * 0.9, -t * 0.15, 0], [0.8, 0.7, 1.2]),
    ...sepasangMata(t * 0.13, t * 0.62, t * 0.25, t * 0.48))
  if (telinga === 'runcing') kepalaG.add(...[1, -1].map((s) => kerucut(t * 0.28, t * 0.6, m, [-t * 0.1, t * 0.85, s * t * 0.45], [s * 0.25, 0, 0], 12)))
  if (telinga === 'bulat') kepalaG.add(...[1, -1].map((s) => bola(t * 0.3, m, [-t * 0.1, t * 0.8, s * t * 0.6], [0.5, 1, 1])))
  if (telinga === 'lipat') kepalaG.add(...[1, -1].map((s) => bola(t * 0.32, kulit(o.cT ?? '#7A4A2A'), [-t * 0.25, t * 0.2, s * t * 0.85], [0.6, 1.4, 0.35])))
  if (telinga === 'panjang') kepalaG.add(...[1, -1].map((s) => kapsul(t * 0.16, t * 1.3, m, [-t * 0.3, t * 1.25, s * t * 0.3], [s * 0.15, 0, 0.25])))
  if (telinga === 'lebar') kepalaG.add(...[1, -1].map((s) => bola(t * 0.95, m, [-t * 0.45, t * 0.1, s * t * 0.75], [0.18, 1.1, 1.0])))
  if (telinga === 'kecil') kepalaG.add(...[1, -1].map((s) => bola(t * 0.16, m, [-t * 0.1, t * 0.75, s * t * 0.55])))
  if (telinga === 'samping') kepalaG.add(...[1, -1].map((s) => bola(t * 0.3, m, [-t * 0.2, t * 0.4, s * t * 0.9], [0.4, 0.5, 1.2])))
  const leherM = pipa([[L * 0.38, yB + H * 0.1, 0], [(L * 0.4 + ujungLeher[0]) / 2, (yB + H * 0.1 + ujungLeher[1]) / 2, 0], ujungLeher], Math.max(t * 0.55, H * 0.22), m)
  // kaki: poros di pangkal paha, berayun maju-mundur
  const Lk = yB - H * 0.1
  const mk = o.cKaki ? kulit(o.cKaki) : m
  const kakis = [[L * 0.3, W * 0.3, 1], [L * 0.3, -W * 0.3, 1], [-L * 0.32, W * 0.3, -1], [-L * 0.32, -W * 0.3, -1]].map(([x, z, d]) => poros([x, Lk, z],
    bola(Math.min(tebalKaki * 1.7, H * 0.28), mk, [0, -tebalKaki * 0.5, 0], [1.2, 1.5, 0.85]),
    pipa([[0, 0, 0], [d * tebalKaki * 0.5, -Lk * 0.45, 0], [-d * tebalKaki * 0.3, -Lk * 0.75, 0], [0, -Lk + tebalKaki * 0.9, 0]], tebalKaki, mk),
    bola(tebalKaki * 1.15, kulit(kuku ?? cK ?? (o.kakiGelap ? HITAM : c), 0.5), [tebalKaki * 0.3, -Lk + tebalKaki * 0.75, 0], [1.3, 0.75, 1])))
  // ekor
  const ekorG = poros([-L * 0.48, yB + H * 0.15, 0])
  if (ekor === 'panjang') ekorG.add(pipa([[0, 0, 0], [-L * 0.2, -H * 0.2, 0], [-L * 0.35, -H * 0.5, 0]], 0.035, m))
  if (ekor === 'naik') ekorG.add(pipa([[0, 0, 0], [-L * 0.12, H * 0.25, 0], [-L * 0.1, H * 0.5, 0]], 0.045, m))
  if (ekor === 'lebat') ekorG.add(bola(1, m, [-L * 0.3, -H * 0.05, 0], [L * 0.3, H * 0.28, W * 0.3]), bola(0.12, kulit('#FFFFFF'), [-L * 0.58, -H * 0.1, 0]))
  if (ekor === 'pendek') ekorG.add(bola(0.06, m, [-0.04, 0, 0]))
  if (ekor === 'bulat') ekorG.add(bola(0.12, kulit('#FFFFFF'), [-0.06, 0, 0]))
  if (ekor === 'kuda') ekorG.add(pipa([[0, 0, 0], [-0.12, -0.15, 0], [-0.18, -0.55, 0]], 0.06, kulit(o.cE ?? '#3A2418')))
  if (ekor === 'jambul') ekorG.add(pipa([[0, 0, 0], [-0.25, -0.2, 0], [-0.35, -0.5, 0]], 0.025, m), bola(0.07, kulit(o.cE ?? '#5A3A1A'), [-0.35, -0.55, 0], [0.8, 1.4, 0.8]))
  if (ekor === 'keriting') ekorG.add(donat(0.06, 0.02, m, [-0.06, 0.04, 0], null, Math.PI * 1.6))
  if (ekor === 'tikus') ekorG.add(pipa([[0, 0, 0], [-L * 0.3, -H * 0.15, 0.05], [-L * 0.6, 0, -0.05], [-L * 0.8, H * 0.1, 0]], 0.02, kulit(o.cE ?? '#E8A8A0')))
  if (ekor === 'besar') ekorG.add(pipa([[0, 0, 0], [-L * 0.3, -H * 0.3, 0], [-L * 0.65, -H * 0.55, 0], [-L * 0.95, -H * 0.6, 0]], H * 0.18, m))
  if (ekor === 'pipih') ekorG.add(bola(1, kulit('#4A3324'), [-L * 0.2, -H * 0.35, 0], [L * 0.25, 0.04, W * 0.35]))
  const g = grup(badan, leherM, kepalaG, ...kakis, ekorG)
  if (punggung) g.add(...punggung({ L, H, W, yB, m, m2 }))
  if (extra) extra({ g, kepalaG, t, m, m2, L, H, W, yB, moncong })
  // gerak: kaki diagonal bergantian (jalan), atau berpasangan cepat (lari)
  const laju = { jalan: 5, lari: 9, lambat: 2.5 }[gerak] ?? 5
  const ayun = { jalan: 0.35, lari: 0.7, lambat: 0.25 }[gerak] ?? 0.35
  const ke = kepalaG.position.y
  return hidup(g, (tt) => {
    const f = tt * laju
    if (gerak === 'lari') { kakis[0].rotation.z = sin(f) * ayun; kakis[1].rotation.z = sin(f + 0.5) * ayun; kakis[2].rotation.z = sin(f + Math.PI) * ayun; kakis[3].rotation.z = sin(f + Math.PI + 0.5) * ayun } else {
      kakis[0].rotation.z = sin(f) * ayun; kakis[3].rotation.z = sin(f) * ayun
      kakis[1].rotation.z = sin(f + Math.PI) * ayun; kakis[2].rotation.z = sin(f + Math.PI) * ayun
    }
    const bob = Math.abs(sin(f)) * (gerak === 'lari' ? 0.06 : 0.025)
    badan.position.y = yB + bob; leherM.position.y = bob; kepalaG.position.y = ke + bob + sin(f * 2) * 0.015
    kepalaG.rotation.z = sin(f) * 0.05; ekorG.rotation.y = sin(tt * 4) * 0.4; ekorG.rotation.z = sin(tt * 3) * 0.1
    ekorG.position.y = yB + H * 0.15 + bob
    if (kepalaG.userData.belalai) kepalaG.userData.belalai.rotation.z = sin(tt * 1.5) * 0.15
  })
}
// tanduk, surai, belalai, punuk, bulu, duri
const tanduk = (jenis, c = '#E8DCC0') => ({ kepalaG, t }) => {
  const m = bahan(c, { kasar: 0.5 })
  if (jenis === 'sapi') kepalaG.add(...[1, -1].map((s) => pipa([[-t * 0.1, t * 0.7, s * t * 0.4], [-t * 0.1, t * 0.95, s * t * 0.75], [t * 0.1, t * 1.2, s * t * 0.75]], t * 0.08, m)))
  if (jenis === 'kambing') kepalaG.add(...[1, -1].map((s) => pipa([[-t * 0.1, t * 0.75, s * t * 0.25], [-t * 0.6, t * 1.2, s * t * 0.3], [-t * 0.95, t * 0.85, s * t * 0.35]], t * 0.08, m)))
  if (jenis === 'rusa' || jenis === 'rusabesar') {
    const besar = jenis === 'rusabesar', mt = bahan(besar ? '#C9A97A' : '#8A6A4A', { kasar: 0.6 })
    kepalaG.add(...[1, -1].map((s) => grup(pipa([[0, t * 0.7, s * t * 0.3], [-t * 0.3, t * 1.5, s * t * 0.8], [-t * 0.6, t * 2.2, s * t * 1.0]], t * 0.06, mt), pipa([[-t * 0.2, t * 1.3, s * t * 0.7], [t * 0.2, t * 1.8, s * t * 0.9]], t * 0.05, mt), ...(besar ? [bola(t * 0.6, mt, [-t * 0.6, t * 1.8, s * t * 1.1], [1.1, 0.25, 0.8])] : []))))
  }
  if (jenis === 'badak') kepalaG.add(kerucut(t * 0.22, t * 0.8, m, [t * 1.2, t * 0.35, 0], [0, 0, -0.5], 16), kerucut(t * 0.14, t * 0.4, m, [t * 0.75, t * 0.55, 0], [0, 0, -0.3], 16))
  if (jenis === 'jerapah') kepalaG.add(...[1, -1].map((s) => grup(tabung(t * 0.06, t * 0.06, t * 0.5, kulit('#8A5A2A'), [-t * 0.15, t * 1.0, s * t * 0.2]), bola(t * 0.1, kulit('#4A2A10'), [-t * 0.15, t * 1.25, s * t * 0.2]))))
  if (jenis === 'bison') kepalaG.add(...[1, -1].map((s) => pipa([[0, t * 0.5, s * t * 0.6], [0, t * 0.6, s * t * 1.0], [t * 0.15, t * 0.9, s * t * 1.0]], t * 0.08, bahan('#2A2420'))))
  if (jenis === 'kerbau') kepalaG.add(...[1, -1].map((s) => pipa([[-t * 0.1, t * 0.6, s * t * 0.4], [-t * 0.5, t * 0.8, s * t * 1.2], [-t * 0.9, t * 0.6, s * t * 1.5]], t * 0.11, bahan('#6A6258', { kasar: 0.5 }))))
}
const surai = (c = '#8A5A2A') => ({ kepalaG, t }) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; kepalaG.add(bola(t * 0.42, kulit(c, 1), [-t * 0.35, Math.cos(a) * t * 0.75, Math.sin(a) * t * 0.75])) } }
const suraiKuda = (c = '#3A2418') => ({ g, kepalaG, L, H, yB }) => { const k = kepalaG.position; for (let i = 0; i < 8; i++) { const u = i / 7; g.add(bola(0.06, kulit(c, 1), [L * 0.38 + (k.x - L * 0.38) * u - 0.04, yB + H * 0.35 + (k.y - yB - H * 0.35) * u + 0.05, 0], [1, 1.6, 0.6])) } }
const belalai = (gading = false, berbulu = false) => ({ kepalaG, t, m }) => {
  const b = poros([t * 0.8, -t * 0.1, 0], pipa([[0, 0, 0], [t * 0.4, -t * 0.5, 0], [t * 0.45, -t * 1.2, 0], [t * 0.65, -t * 1.5, 0]], t * 0.2, m))
  kepalaG.add(b); kepalaG.userData.belalai = b
  if (gading) kepalaG.add(...[1, -1].map((s) => pipa([[t * 0.7, -t * 0.4, s * t * 0.35], [t * 1.2, -t * 0.9, s * t * 0.45], [t * 1.6, -t * 0.6, s * t * 0.35]], t * 0.08, bahan('#F4EDE0', { kasar: 0.4 }))))
  if (berbulu) kepalaG.add(bola(t * 0.5, kulit('#5A3A22', 1), [0, t * 0.7, 0]))
}
const bulu = (c = '#F4F1E8') => ({ g, L, H, W, yB }) => { for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, b = (i * 0.7) % 1; g.add(bola(H * 0.28, kulit(c, 1), [L * (b - 0.5) * 0.85, yB + Math.sin(a) * H * 0.38, Math.cos(a) * W * 0.42])) } }
const duri = (c = '#5A4A3A') => ({ g, L, H, W, yB }) => { for (let i = 0; i < 40; i++) { const a = -0.3 + ((i % 8) / 8) * Math.PI * 1.1, x = (((i * 0.37) % 1) - 0.55) * L * 0.85; g.add(kerucut(0.03, 0.22, kulit(c), [x, yB + Math.sin(a) * H * 0.45 + 0.05, Math.cos(a) * W * 0.45], [Math.cos(a) * 0.8, 0, -0.8 - Math.sin(a) * 0.4], 6)) } }
const punuk = (n = 2) => ({ L, H, m, yB }) => Array.from({ length: n }, (_, i) => bola(H * 0.35, m, [n === 1 ? 0 : i ? -L * 0.18 : L * 0.12, yB + H * 0.42, 0], [1, 0.9, 0.8]))
const tutupMata = ({ kepalaG, t }) => { kepalaG.add(...[1, -1].map((s) => bola(t * 0.22, kulit(HITAM), [t * 0.55, t * 0.22, s * t * 0.45], [1, 1.3, 0.5]))) }
const garisPutih = ({ g, L, H, yB }) => { g.add(kotak(L * 0.9, 0.04, 0.12, kulit('#FFFFFF'), [0, yB + H * 0.5, 0], null, 0.02)) }

/* ---------- burung ---------- */
function burung(o) {
  const { c = '#8A6A4A', c2 = null, cS = null, paruh = '#F2A23A', ukuran = 0.4, kaki = 0.35, leher = 0.12, gerak = 'terbang', ekor = 'pendek', jengger = null, sayapPanjang = 1, cK = '#E8A23A', cEkor = null, extra = null, paruhBesar = 1 } = o
  const u = ukuran
  const m = kulit(c, 0.9), m2 = c2 ? kulit(c2, 0.9) : m, mS = cS ? kulit(cS, 0.9) : m
  const y0 = gerak === 'terbang' ? 0.5 : gerak === 'renang' ? u * 0.5 : kaki + u * 0.8
  const badan = grup(bola(u, m, [0, 0, 0], [1.35, 0.95, 0.9]), bola(u * 0.8, m2, [u * 0.35, -u * 0.25, 0], [1.1, 0.8, 0.85]))
  const kepala = poros([u * 1.05, u * (0.6 + leher * 2), 0], bola(u * 0.55, m, [0, 0, 0]), kerucut(u * 0.16 * paruhBesar, u * 0.55 * paruhBesar, bahan(paruh, { kasar: 0.4 }), [u * 0.65 + u * 0.2 * paruhBesar, -u * 0.05, 0], [0, 0, -Math.PI / 2], 14), ...sepasangMata(u * 0.09, u * 0.3, u * 0.12, u * 0.38, false))
  if (leher > 0.15) badan.add(pipa([[u * 0.8, u * 0.3, 0], [u * 1.0, u * (0.6 + leher), 0], [u * 1.05, u * (0.6 + leher * 2), 0]], u * 0.22, m))
  if (jengger) kepala.add(...[0, 1, 2].map((i) => bola(u * 0.13, bahan(jengger, { kasar: 0.5 }), [-u * 0.1 + i * u * 0.15, u * 0.5 + (i === 1 ? u * 0.08 : 0), 0])), bola(u * 0.1, bahan(jengger), [u * 0.5, -u * 0.3, 0], [0.8, 1.4, 0.6]))
  const sayap = [1, -1].map((s) => { const p = poros([u * 0.2, u * 0.35, s * u * 0.55], bola(u, mS, [-u * 0.25, 0, s * u * 0.75 * sayapPanjang], [0.75, 0.12, 1.05 * sayapPanjang])); p.userData.s = s; return p })
  const ekorG = poros([-u * 1.2, u * 0.1, 0])
  const mE = cEkor ? kulit(cEkor) : mS
  if (ekor === 'pendek') ekorG.add(bola(u * 0.5, mE, [-u * 0.3, 0, 0], [1.2, 0.15, 0.7]))
  if (ekor === 'panjang') ekorG.add(bola(u * 0.5, mE, [-u * 0.8, -u * 0.1, 0], [2.4, 0.12, 0.5]))
  if (ekor === 'kipas') { for (let i = 0; i < 11; i++) { const bl = grup(kapsul(u * 0.06, u * 2.2, kulit(o.cKipas ?? '#2E8A6A'), [0, u * 1.2, 0]), bola(u * 0.2, kulit(o.cMata ?? '#1E4FA8'), [0, u * 2.3, 0], [1, 1.3, 0.3]), bola(u * 0.1, kulit('#E9B949'), [0.01, u * 2.3, 0], [1, 1.3, 0.4])); bl.rotation.x = -1.1 + (i / 10) * 2.2; ekorG.add(bl) } ekorG.rotation.z = 0.35 }
  if (ekor === 'ayam') for (let i = 0; i < 5; i++) ekorG.add(pipa([[0, 0, 0], [-u * 0.4, u * (0.6 + i * 0.1), (i - 2) * 0.05], [-u * 0.8, u * (0.2 + i * 0.12), (i - 2) * 0.08]], u * 0.06, kulit(['#1E5A3A', '#2A2A2A', '#7A2A1A'][i % 3])))
  const kakiG = [1, -1].map((s) => poros([0, -u * 0.6, s * u * 0.3], tabung(u * 0.04, u * 0.04, kaki, bahan(cK), [0, -kaki / 2, 0], null, 8), ...[-0.5, 0, 0.5].map((a) => kotak(u * 0.3, u * 0.03, u * 0.04, bahan(cK), [u * 0.12, -kaki, 0], [0, a, 0], 0.01))))
  const g = grup(badan, kepala, ...sayap, ekorG)
  if (gerak === 'terbang') kakiG.forEach((k) => { k.rotation.z = 1.2; k.scale.setScalar(0.6) })
  if (gerak !== 'renang') g.add(...kakiG)
  if (extra) extra({ g, kepala, badan, ukuran: u, m })
  const akar = grup(g); g.position.y = y0
  return hidup(akar, (t) => {
    if (gerak === 'terbang') {
      sayap.forEach((p) => { p.rotation.x = p.userData.s * sin(t * 9) * 0.9 })
      g.position.y = y0 + sin(t * 9) * 0.04; badan.rotation.z = sin(t * 2) * 0.05
    } else if (gerak === 'renang') {
      sayap.forEach((p) => { p.rotation.x = p.userData.s * (0.1 + Math.max(0, sin(t * 1.3)) * 0.2) })
      kepala.rotation.z = sin(t * 2) * 0.15; g.rotation.z = sin(t * 1.5) * 0.04
    } else {
      const f = t * (gerak === 'goyang' ? 6 : 7)
      kakiG[0].rotation.z = sin(f) * 0.5; kakiG[1].rotation.z = sin(f + Math.PI) * 0.5
      g.position.y = y0 + Math.abs(sin(f)) * 0.03
      g.rotation.x = gerak === 'goyang' ? sin(f) * 0.12 : 0
      kepala.position.x = u * 1.05 + sin(f * 2) * u * 0.08
      sayap.forEach((p) => { p.rotation.x = p.userData.s * Math.max(0, sin(t * 3)) * 0.25 })
    }
  })
}

/* ---------- ikan dan hewan laut ---------- */
function ikan(o) {
  const { c = '#F28C28', c2 = '#FFFFFF', pola = null, warnaPola = '#FFFFFF', L = 1.4, H = 0.55, W = 0.3, bentuk = 'ikan', sirip = c } = o
  const m = kulitPola(c, pola, warnaPola, 0.35)
  const ms = bahan(sirip, { kasar: 0.4, buram: bentuk === 'hias' ? 0.85 : 1 })
  const badan = grup(bola(1, m, [0, 0, 0], [L / 2, H / 2, W / 2]), bola(1, kulit(c2, 0.4), [L * 0.05, -H * 0.12, 0], [L * 0.42, H * 0.32, W * 0.45]), ...sepasangMata(H * 0.09, L * 0.36, H * 0.1, W * 0.38, bentuk !== 'hiu'))
  const ekor = poros([-L * 0.45, 0, 0], bentuk === 'paus' || bentuk === 'lumba' ? bola(1, ms, [-L * 0.12, 0, 0], [L * 0.12, 0.04, H * 0.9]) : tebal([[0, 0], [-L * 0.3, H * 0.45], [-L * 0.22, 0], [-L * 0.3, -H * 0.45]], 0.03, ms, [0, 0, 0], null, 0.01))
  const atas = tebal(bentuk === 'hiu' || bentuk === 'lumba' ? [[L * 0.1, 0], [-L * 0.05, H * 0.5], [-L * 0.15, 0]] : [[L * 0.2, 0], [0, H * 0.35], [-L * 0.25, 0]], 0.03, ms, [0, H * 0.4, 0], null, 0.01)
  const samping = [1, -1].map((s) => poros([L * 0.15, -H * 0.15, s * W * 0.45], bola(1, ms, [-L * 0.06, 0, s * H * 0.2], [L * 0.12, 0.03, H * 0.35])))
  const g = grup(badan, ekor, atas, ...samping)
  if (bentuk === 'hiu') for (const z of [1, -1]) g.add(...[0, 1, 2].map((i) => kotak(0.012, H * 0.22, 0.01, bahan('#5A6470'), [L * (0.22 - i * 0.04), 0, z * W * 0.48], null, 0)))
  if (bentuk === 'paus') { const semburan = grup(...[0, 1, 2, 3, 4].map(() => bola(0.06, unik('#DDF3FF', { buram: 0.7 }), [0, 0, 0]))); semburan.position.set(L * 0.15, H * 0.5, 0); g.add(semburan); g.userData.sembur = semburan }
  if (bentuk === 'lumba') badan.add(bola(1, m, [L * 0.52, -H * 0.1, 0], [L * 0.14, H * 0.12, W * 0.18]))
  if (bentuk === 'buntal') {
    badan.scale.set(0.75, 1.3, 1.9)
    for (let i = 0; i < 40; i++) { const a = i * 2.4, b = Math.acos(1 - 2 * ((i + 0.5) / 40)); const v = new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); const d = kerucut(0.025, 0.12, bahan('#D8B060'), [v.x * L * 0.38, v.y * H * 0.62, v.z * W * 0.9], null, 6); d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); g.add(d) }
  }
  return hidup(g, (t) => {
    ekor.rotation.y = sin(t * 6) * 0.45; g.rotation.y = sin(t * 6 + 1) * 0.06; samping.forEach((p, i) => { p.rotation.x = sin(t * 5 + i * Math.PI) * 0.4 })
    if (bentuk === 'lumba' || bentuk === 'paus') { ekor.rotation.y = 0; ekor.rotation.z = sin(t * 3) * 0.4; g.rotation.y = 0; g.rotation.z = sin(t * 3 + 1) * 0.06 }
    const s = g.userData.sembur; if (s) s.children.forEach((b, i) => { const f = (t * 0.8 + i / 5) % 1; b.position.set((i - 2) * f * 0.12, f * 0.9, 0); b.scale.setScalar(0.5 + f * 1.5); b.material.opacity = 0.8 * (1 - f) })
  })
}
function gurita(o) {
  const { c = '#E8604A', n = 8, kepalaPanjang = false, ubur = false } = o
  const m = ubur ? bahan(c, { kaca: 0.55, sinar: c, kuat: 0.3 }) : kulit(c, 0.5)
  const kepala = ubur ? putar([[0.001, 0.6], [0.4, 0.55], [0.55, 0.3], [0.55, 0.1], [0.45, 0.05]], m, [0, 0.55, 0], 40) : bola(0.42, m, [0, 0.95, 0], kepalaPanjang ? [0.8, 1.7, 0.8] : [1, 1.15, 1])
  const sy = kepala.scale.y
  const tent = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU
    const seg = grup(); seg.position.set(Math.cos(a) * 0.22, 0.6, Math.sin(a) * 0.22)
    const titik = Array.from({ length: 12 }, (_, k) => { const b = bola((ubur ? 0.03 : 0.085) * (1 - k * 0.06), m, [0, 0, 0]); seg.add(b); return b })
    seg.userData = { a, titik }
    return seg
  })
  const g = grup(kepala, ...tent)
  if (!ubur) g.add(...sepasangMata(0.07, 0.38, 0.85, 0.16, true))
  return hidup(g, (t) => {
    tent.forEach((s, i) => { const { a, titik } = s.userData; titik.forEach((b, k) => { const r = k * (ubur ? 0.02 : 0.05), w = sin(t * 3 - k * 0.35 + i) * 0.05 * k; b.position.set(Math.cos(a) * r + w * Math.cos(a + 1.5), -k * (ubur ? 0.09 : 0.05), Math.sin(a) * r + w * Math.sin(a + 1.5)) }) })
    g.position.y = sin(t * 1.5) * 0.08; kepala.scale.y = sy * (1 + sin(t * 3) * 0.04)
  })
}
function capit(o) {
  const { c = '#D8452E', jenis = 'kepiting' } = o
  const m = kulit(c, 0.45)
  const kepiting = jenis === 'kepiting'
  const badan = kepiting ? bola(0.45, m, [0, 0.4, 0], [1, 0.45, 1.25]) : grup(...Array.from({ length: 6 }, (_, i) => bola(0.2 - i * 0.02, m, [0.35 - i * 0.18, 0.35 + Math.sin(i * 0.5) * 0.06, 0], [1.1, 0.8, 0.9])))
  const capitG = [1, -1].map((s) => poros([kepiting ? 0.35 : 0.45, 0.4, s * (kepiting ? 0.45 : 0.2)], pipa([[0, 0, 0], [0.25, 0.08, s * 0.15], [0.45, 0.1, s * 0.12]], 0.05, m), bola(0.13, m, [0.58, 0.12, s * 0.12], [1.5, 0.8, 0.7]), poros([0.62, 0.12, s * 0.12], kotak(0.22, 0.04, 0.05, m, [0.1, 0.03, 0], [0, 0, 0.3], 0.02))))
  const kakis = Array.from({ length: 8 }, (_, i) => { const s = i < 4 ? 1 : -1, k = i % 4; return poros([kepiting ? 0.2 - k * 0.15 : 0.2 - k * 0.12, 0.35, s * (kepiting ? 0.45 : 0.12)], pipa([[0, 0, 0], [0, 0.1, s * 0.25], [0, -0.32, s * 0.42]], 0.025, m)) })
  const g = grup(badan, ...capitG, ...kakis, ...sepasangMata(0.05, kepiting ? 0.38 : 0.5, kepiting ? 0.62 : 0.5, 0.1, false))
  if (kepiting) g.add(...[1, -1].map((s) => tabung(0.015, 0.015, 0.18, m, [0.36, 0.55, s * 0.1])))
  else g.add(...[1, -1].map((s) => pipa([[0.5, 0.45, s * 0.05], [0.9, 0.7, s * 0.2], [1.2, 0.5, s * 0.35]], 0.008, m)), tebal([[0, 0], [-0.25, 0.18], [-0.25, -0.18]], 0.04, m, [-0.72, 0.32, 0], [Math.PI / 2, 0, 0], 0.02))
  return hidup(g, (t) => {
    kakis.forEach((k, i) => { k.rotation.x = sin(t * 10 + i * 1.3) * 0.25 })
    capitG.forEach((c2, i) => { c2.rotation.y = sin(t * 2 + i) * 0.2; c2.children[2].rotation.z = Math.max(0, sin(t * 4 + i)) * 0.5 })
    if (kepiting) g.position.z = sin(t * 1.2) * 0.25
    else g.position.x = sin(t * 1.2) * 0.1
  })
}

/* ---------- serangga, laba-laba ---------- */
function serangga(o) {
  const { c = '#2A2A2A', c2 = null, pola = null, warnaPola = HITAM, sayap = null, cSayap = '#DFF3FF', L = 1, terbang = false, kaki = 0.35, antena = true, perut = 1, extra = null } = o
  const m = kulitPola(c, pola, warnaPola, 0.35)
  const m2 = c2 ? kulit(c2, 0.4) : m
  const s = L / 1.2
  const badan = grup(bola(0.2 * s, m2, [0.35 * s, 0, 0], [1, 0.9, 0.9]), bola(0.2 * s, m2, [0.05 * s, 0, 0], [1.1, 0.9, 0.9]), bola(0.32 * s, m, [-0.42 * s * perut, 0, 0], [1.5 * perut, 0.95, 1.0]), ...sepasangMata(0.07 * s, 0.48 * s, 0.06 * s, 0.1 * s, false))
  if (antena) badan.add(...[1, -1].map((z) => pipa([[0.45 * s, 0.1 * s, z * 0.06 * s], [0.65 * s, 0.4 * s, z * 0.15 * s], [0.75 * s, 0.45 * s, z * 0.22 * s]], 0.012 * s, bahan(HITAM))))
  const kakis = Array.from({ length: 6 }, (_, i) => { const z = i < 3 ? 1 : -1, k = i % 3; return poros([(0.15 - k * 0.12) * s, -0.05 * s, z * 0.1 * s], pipa([[0, 0, 0], [(0.1 - k * 0.1) * s, 0.12 * s, z * kaki * 0.6 * s], [(0.15 - k * 0.2) * s, -kaki * 0.6 * s, z * kaki * s]], 0.018 * s, bahan(HITAM))) })
  const sayapG = []
  if (sayap === 'kupu') {
    const mm = (c3) => bahan(c3, { kasar: 0.6, sisi: true })
    for (const z of [1, -1]) {
      const p = poros([0.05 * s, 0.05 * s, z * 0.05 * s], ...[tebal([[0, 0], [0.3 * s, z * 0.4 * s], [0.55 * s, z * 0.85 * s], [0.45 * s, z * 1.05 * s], [0.15 * s, z * 1.1 * s], [-0.15 * s, z * 0.85 * s], [-0.2 * s, z * 0.4 * s]], 0.01, mm(o.cSayap ?? '#F28C28'), [0, 0, 0], [Math.PI / 2, 0, 0], 0), tebal([[0, 0], [-0.2 * s, z * 0.45 * s], [-0.4 * s, z * 0.7 * s], [-0.6 * s, z * 0.6 * s], [-0.62 * s, z * 0.3 * s], [-0.35 * s, z * 0.05 * s]], 0.01, mm(o.cSayap2 ?? '#F2B530'), [0, 0, 0], [Math.PI / 2, 0, 0], 0), ...[[0.25, 0.7], [-0.35, 0.45]].map(([x, y]) => tabung(0.08 * s, 0.08 * s, 0.015, bahan('#FFFFFF'), [x * s, 0.012, z * y * s], null, 16))].map((w) => { w.scale.multiplyScalar(1.5); w.position.multiplyScalar(1.5); return w }))
      p.userData.z = z; sayapG.push(p)
    }
  } else if (sayap === 'tipis') {
    for (const z of [1, -1]) { const p = poros([0.05 * s, 0.12 * s, z * 0.05 * s], bola(0.3 * s, bahan(cSayap, { kaca: 0.45 }), [-0.15 * s, 0, z * 0.3 * s], [1.1, 0.05, 0.6])); p.userData.z = z; sayapG.push(p) }
  } else if (sayap === 'kumbang') {
    for (const z of [1, -1]) { const p = poros([0.1 * s, 0.12 * s, 0], bola(0.32 * s, m, [-0.42 * s, 0, z * 0.15 * s], [1.4, 0.7, 0.55])); p.userData.z = z; sayapG.push(p) }
  }
  const g = grup(badan, ...kakis, ...sayapG)
  if (extra) extra({ g, badan, s, m })
  const y0 = terbang ? 0.6 : kaki * s * 0.62
  g.position.y = y0
  const akar = grup(g)
  return hidup(akar, (t) => {
    kakis.forEach((k, i) => { k.rotation.y = sin(t * 12 + (i % 2) * Math.PI) * 0.3 })
    if (sayap === 'kupu') sayapG.forEach((p) => { p.rotation.x = -p.userData.z * (0.15 + Math.abs(sin(t * 5)) * 1.0) })
    else if (sayap === 'tipis') sayapG.forEach((p) => { p.rotation.x = p.userData.z * sin(t * 40) * 0.5 })
    else if (sayap === 'kumbang') sayapG.forEach((p) => { p.rotation.x = -p.userData.z * Math.max(0, sin(t * 1.2)) * 0.6 })
    if (terbang) { g.position.y = y0 + sin(t * 3) * 0.08; g.position.z = sin(t * 1.3) * 0.15 } else g.position.x = sin(t * 1.4) * 0.08
  })
}
function laba(o) {
  const { c = '#2A2420', kalajengking = false } = o
  const m = kulit(c, 0.4)
  const perut = bola(0.32, m, [-0.25, 0.42, 0], [1.2, 0.95, 1])
  const badan = grup(bola(0.22, m, [0.2, 0.35, 0], [1, 0.8, 0.9]), perut, ...sepasangMata(0.04, 0.38, 0.42, 0.06, false), ...sepasangMata(0.03, 0.4, 0.38, 0.11, false))
  const kakis = Array.from({ length: 8 }, (_, i) => { const z = i < 4 ? 1 : -1, k = i % 4; return poros([0.25 - k * 0.12, 0.38, z * 0.12], pipa([[0, 0, 0], [0.1 - k * 0.08, 0.3, z * 0.35], [0.15 - k * 0.15, -0.38, z * 0.65]], 0.03, m)) })
  const g = grup(badan, ...kakis)
  let ekor = null
  if (kalajengking) {
    perut.scale.set(2.0, 0.55, 0.9); perut.position.set(-0.35, 0.3, 0)
    ekor = poros([-0.75, 0.35, 0], ...Array.from({ length: 5 }, (_, i) => bola(0.09 - i * 0.008, m, [-0.12 - i * 0.04 + Math.sin(i * 0.7) * 0.05, i * 0.16, 0])), kerucut(0.05, 0.16, kulit('#C8302A'), [0.12, 0.8, 0], [0, 0, -2.2]))
    g.add(ekor, ...[1, -1].map((s) => grup(pipa([[0.3, 0.35, s * 0.1], [0.55, 0.38, s * 0.3], [0.75, 0.38, s * 0.3]], 0.04, m), bola(0.1, m, [0.82, 0.38, s * 0.3], [1.4, 0.7, 0.8]))))
  }
  return hidup(g, (t) => { kakis.forEach((k, i) => { k.rotation.y = sin(t * 9 + i * 1.7) * 0.25; k.rotation.x = Math.max(0, sin(t * 9 + i * 1.7)) * 0.15 }); g.position.x = sin(t) * 0.1; if (ekor) ekor.rotation.z = sin(t * 2) * 0.15 })
}

/* ---------- melata, merayap ---------- */
function ular(o) {
  const { c = '#5DA64A', pola = 'sisik', warnaPola = '#3E7A32', n = 22, r = 0.09, cacing = false, ulat = false } = o
  const m = kulitPola(c, pola, warnaPola, cacing ? 0.3 : 0.45)
  const seg = Array.from({ length: n }, (_, i) => bola(r * (cacing || ulat ? 1 : i < 3 ? 1.1 : 1 - (i / n) * 0.6), ulat && i % 2 ? kulit(o.c2 ?? '#FFD84D') : m, [0, 0, 0]))
  const kepala = grup(bola(r * 1.35, m, [0, 0, 0], [1.4, 0.8, 1]), ...(cacing ? [] : sepasangMata(r * 0.22, r * 0.9, r * 0.45, r * 0.6, false)))
  if (!cacing && !ulat) { const lidah = pipa([[r * 1.6, -r * 0.1, 0], [r * 2.3, -r * 0.1, 0], [r * 2.6, -r * 0.05, 0.03]], r * 0.07, bahan('#D8303A')); kepala.add(lidah); kepala.userData.lidah = lidah }
  if (ulat) kepala.add(...[1, -1].map((s) => pipa([[r * 0.4, r * 0.8, s * r * 0.3], [r * 0.6, r * 1.5, s * r * 0.5]], r * 0.1, bahan(HITAM))))
  const g = grup(kepala, ...seg)
  const p = (i, t) => { const u = i / n; if (ulat) return [0.9 - u * 1.8, r + Math.max(0, sin(u * 9 - t * 4)) * r * 2, 0]; return [0.9 - u * 1.8, r, sin(u * 7 - t * 4) * 0.25 * (cacing ? 0.5 : 1)] }
  return hidup(g, (t) => {
    seg.forEach((b, i) => b.position.set(...p(i, t)))
    const [x, y, z] = p(-1, t), q = p(0, t); kepala.position.set(x + 0.04, y + (cacing ? 0 : r * 0.3), z)
    kepala.rotation.y = -Math.atan2(z - q[2], x - q[0])
    if (kepala.userData.lidah) kepala.userData.lidah.visible = sin(t * 6) > 0.3
  })
}
function siput() {
  const cangkang = grup(...Array.from({ length: 4 }, (_, i) => donat(0.32 - i * 0.07, 0.12 - i * 0.025, kulit(['#C98A4A', '#A86A2A'][i % 2], 0.4), [0, 0.5 + i * 0.02, i * 0.07])))
  const ck = grup(cangkang); ck.position.x = -0.1
  const badan = grup(kapsul(0.13, 0.9, kulit('#B9A58A', 0.3), [0.05, 0.14, 0], [0, 0, Math.PI / 2]), ...[1, -1].map((s) => grup(pipa([[0.5, 0.22, s * 0.04], [0.6, 0.5, s * 0.1]], 0.02, kulit('#B9A58A', 0.3)), mata(0.04, [0.6, 0.52, s * 0.1], false))))
  const g = grup(badan, ck)
  return hidup(g, (t) => { badan.scale.x = 1 + sin(t * 2) * 0.05; ck.position.y = sin(t * 2) * 0.01 })
}
function kuraKura(o) {
  const { c = '#5A8A3A', cTempurung = '#6B5A2A', kadal = false, buaya = false, katak = false } = o
  if (katak) {
    const m = kulit(c, 0.4)
    const kakiB = [1, -1].map((s) => poros([-0.25, 0.3, s * 0.3], kapsul(0.08, 0.3, m, [0.05, -0.12, 0], [0, 0, 1.2]), kapsul(0.06, 0.3, m, [0.18, -0.25, 0], [0, 0, -0.3]), bola(0.1, m, [0.3, -0.33, 0], [1.6, 0.3, 1])))
    const badan = grup(bola(0.4, m, [0, 0.35, 0], [1.1, 0.75, 0.95]), bola(0.3, kulit('#E8F0C0', 0.5), [0.12, 0.22, 0], [1, 0.6, 0.85]), ...[1, -1].map((s) => mata(0.1, [0.22, 0.65, s * 0.2], true)), ...[1, -1].map((s) => kapsul(0.05, 0.25, m, [0.25, 0.12, s * 0.28], [0, 0, 0.3])), ...kakiB)
    const leher = bola(0.12, kulit('#E8F0C0', 0.3), [0.35, 0.22, 0], [1, 0.8, 1.2])
    return hidup(grup(badan, leher), (t) => { const f = (t * 0.9) % 1, h = f < 0.45 ? Math.sin((f / 0.45) * Math.PI) : 0; badan.position.y = h * 0.5; badan.rotation.z = h * 0.25; kakiB.forEach((k) => { k.rotation.z = -h * 0.9 }); leher.position.y = 0.22 + h * 0.5; leher.scale.setScalar(1 + (h ? 0 : Math.max(0, sin(t * 6)) * 0.5)) })
  }
  const m = kulitPola(c, kadal || buaya ? 'sisik' : null, kadal ? '#3E7A32' : '#2E4A22', 0.5)
  const L = buaya ? 1.9 : kadal ? 1.2 : 0.9
  const leherK = bola(0.16, m, [0.62, 0.22, 0], [1.3, 0.9, 1])
  const badan = buaya || kadal
    ? grup(bola(1, m, [0, 0.2, 0], [L * 0.32, buaya ? 0.15 : 0.12, buaya ? 0.22 : 0.16]), bola(0.15, m, [L * 0.3, 0.2, 0], buaya ? [2.8, 0.7, 1.1] : [1.6, 0.8, 1]), ...sepasangMata(buaya ? 0.04 : 0.035, L * 0.3, buaya ? 0.3 : 0.27, buaya ? 0.1 : 0.08, false))
    : grup(putar([[0.001, 0.45], [0.25, 0.42], [0.45, 0.3], [0.55, 0.15], [0.56, 0.12]], kulitPola(cTempurung, 'totol', '#4A3A1A', 0.5), [0, 0, 0], 32), tabung(0.56, 0.56, 0.06, kulit('#C9B47A'), [0, 0.12, 0], null, 32), leherK, ...sepasangMata(0.035, 0.72, 0.28, 0.08, false))
  if (buaya) badan.add(...Array.from({ length: 8 }, (_, i) => kerucut(0.04, 0.1, m, [L * 0.25 - i * 0.12, 0.33, 0], null, 4)), ...Array.from({ length: 6 }, (_, i) => kerucut(0.015, 0.05, bahan('#FFFFFF'), [L * 0.45 + i * 0.04, 0.17, 0.12], [Math.PI, 0, 0], 4)))
  const kx = buaya || kadal ? L * 0.18 : 0.3, kz = buaya ? 0.22 : kadal ? 0.16 : 0.35
  const kakis = [[kx, kz], [kx, -kz], [-kx, kz], [-kx, -kz]].map(([x, z]) => poros([x, 0.18, z], kapsul(0.05, 0.16, m, [0, -0.06, Math.sign(z) * 0.08], [Math.sign(z) * 1.0, 0, 0])))
  const ekor = poros([buaya || kadal ? -L * 0.3 : -0.5, 0.18, 0], pipa([[0, 0, 0], [-L * 0.25, -0.05, 0.05], [-L * 0.5, -0.1, -0.05], [-L * 0.7, -0.12, 0]], buaya ? 0.1 : kadal ? 0.06 : 0.05, m))
  const g = grup(badan, ...kakis, ekor)
  return hidup(g, (t) => { kakis.forEach((k, i) => { k.rotation.y = sin(t * 5 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.4 }); ekor.rotation.y = sin(t * 5) * 0.3; badan.rotation.y = sin(t * 5) * 0.04; if (!buaya && !kadal) leherK.position.x = 0.62 + sin(t * 1.5) * 0.04 })
}

/* ---------- kera, kanguru, dino, lain-lain ---------- */
function kera(o) {
  const { c = '#6A4A32', c2 = '#D9B48A', besar = 1, ekor = true } = o
  const m = kulit(c, 1), m2 = kulit(c2, 0.7)
  const badan = grup(bola(0.38, m, [0, 0.95, 0], [1, 1.25, 0.9]), bola(0.22, m2, [0.12, 0.88, 0], [0.8, 1.2, 0.9]))
  const kepala = poros([0.12, 1.55, 0], bola(0.28, m, [0, 0, 0]), bola(0.2, m2, [0.15, -0.04, 0], [0.9, 0.9, 1.1]), ...sepasangMata(0.04, 0.25, 0.06, 0.09, false), bola(0.03, bahan('#2A1E1A'), [0.36, -0.05, 0]), ...[1, -1].map((s) => bola(0.09, m2, [0, 0.02, s * 0.28], [0.5, 1, 1])))
  const lengan = [1, -1].map((s) => poros([0.05, 1.3, s * 0.36], kapsul(0.09, 0.6 * besar, m, [0, -0.38, 0]), bola(0.1, m2, [0, -0.8 * besar, 0])))
  const kakis = [1, -1].map((s) => poros([0, 0.6, s * 0.18], kapsul(0.11, 0.35, m, [0, -0.25, 0]), bola(0.1, m2, [0.06, -0.52, 0], [1.4, 0.6, 1])))
  const g = grup(badan, kepala, ...lengan, ...kakis)
  if (ekor) g.add(pipa([[-0.3, 0.7, 0], [-0.7, 0.6, 0], [-0.8, 1.0, 0], [-0.6, 1.2, 0]], 0.04, m))
  return hidup(g, (t) => { lengan.forEach((l, i) => { l.rotation.z = sin(t * 4 + i * Math.PI) * 0.6; l.rotation.x = (i ? -1 : 1) * (0.2 + Math.max(0, sin(t * 2)) * 0.6) }); kakis.forEach((k, i) => { k.rotation.z = sin(t * 4 + i * Math.PI) * 0.3 }); kepala.rotation.z = sin(t * 2) * 0.1; badan.position.y = Math.abs(sin(t * 4)) * 0.03 })
}
function kanguru() {
  const m = kulit('#C08A5A', 0.9)
  const kakiB = [1, -1].map((s) => poros([-0.15, 0.6, s * 0.2], kapsul(0.12, 0.35, m, [0.05, -0.2, 0], [0, 0, 0.6]), kapsul(0.06, 0.4, m, [0.3, -0.5, 0], [0, 0, Math.PI / 2])))
  const g = grup(bola(0.35, m, [0, 0.85, 0], [1, 1.3, 0.85]), bola(0.2, kulit('#E8C8A0'), [0.15, 0.7, 0], [0.8, 1.2, 0.8]), pipa([[0.15, 1.2, 0], [0.25, 1.45, 0]], 0.13, m), bola(0.17, m, [0.3, 1.5, 0], [1.4, 0.9, 0.9]), ...[1, -1].map((s) => kerucut(0.06, 0.25, m, [0.2, 1.72, s * 0.08], [s * 0.2, 0, 0])), ...sepasangMata(0.03, 0.42, 1.55, 0.1, false), bola(0.03, bahan(HITAM), [0.53, 1.48, 0]), ...[1, -1].map((s) => kapsul(0.04, 0.25, m, [0.3, 0.95, s * 0.15], [0, 0, -0.8])), pipa([[-0.3, 0.6, 0], [-0.7, 0.3, 0], [-1.0, 0.1, 0]], 0.08, m), ...kakiB)
  const akar = grup(g)
  return hidup(akar, (t) => { const f = (t * 1.2) % 1, h = Math.sin(f * Math.PI); g.position.y = h * 0.45; g.rotation.z = (0.5 - f) * 0.3; kakiB.forEach((k) => { k.rotation.z = -h * 0.6 }) })
}
function dino(brontosaurus = false) {
  if (brontosaurus) return kaki4({ c: '#7AA86A', c2: '#A8C890', L: 1.4, H: 0.7, W: 0.6, kaki: 0.6, tebalKaki: 0.13, leher: 1.0, sudutLeher: 1.0, kepala: 0.16, moncong: 0.15, telinga: null, ekor: 'besar', gerak: 'lambat' })
  const m = kulitPola('#5A8A4A', 'sisik', '#3E6A32', 0.5)
  const rahang = poros([0.55, 1.35, 0], kotak(0.45, 0.08, 0.26, m, [0.2, -0.06, 0], null, 0.04), ...Array.from({ length: 5 }, (_, i) => kerucut(0.015, 0.05, bahan('#FFFFFF'), [0.05 + i * 0.08, 0.0, 0.1], null, 4)))
  const kakis = [1, -1].map((s) => poros([-0.1, 0.75, s * 0.25], kapsul(0.15, 0.35, m, [0, -0.25, 0]), kapsul(0.08, 0.3, m, [0.08, -0.58, 0], [0, 0, 0.2]), bola(0.1, m, [0.15, -0.72, 0], [1.5, 0.5, 1])))
  const g = grup(bola(0.45, m, [0, 1.0, 0], [1.2, 0.85, 0.75]), pipa([[0.3, 1.1, 0], [0.5, 1.35, 0]], 0.2, m), bola(0.25, m, [0.65, 1.42, 0], [1.7, 0.85, 0.9]), ...[0, 1, 2, 3].map((i) => kerucut(0.015, 0.05, bahan('#FFFFFF'), [0.6 + i * 0.08, 1.31, 0.12], [Math.PI, 0, 0], 4)), rahang, ...sepasangMata(0.04, 0.72, 1.52, 0.14, true), ...[1, -1].map((s) => kapsul(0.035, 0.15, m, [0.4, 0.95, s * 0.25], [0, 0, -1.2])), pipa([[-0.4, 1.0, 0], [-0.9, 0.9, 0], [-1.4, 0.7, 0]], 0.13, m), ...kakis)
  const akar = grup(g)
  return hidup(akar, (t) => { kakis.forEach((k, i) => { k.rotation.z = sin(t * 4 + i * Math.PI) * 0.5 }); g.position.y = Math.abs(sin(t * 4)) * 0.04; rahang.rotation.z = -Math.max(0, sin(t * 1.5)) * 0.4 })
}
function kelelawar() {
  const m = kulit('#3A3040', 0.8)
  const sayap = [1, -1].map((s) => { const p = poros([0, 0.6, s * 0.12], tebal([[0, 0], [0.3, s * 0.9], [0.05, s * 1.1], [-0.2, s * 0.85], [-0.3, s * 0.5]], 0.01, bahan('#4A3A4A', { kasar: 0.7, sisi: true }), [0, 0, 0], [Math.PI / 2, 0, 0], 0)); p.userData.s = s; return p })
  const g = grup(bola(0.18, m, [0, 0.6, 0], [1.4, 1, 1]), bola(0.13, m, [0.25, 0.65, 0]), ...[1, -1].map((s) => kerucut(0.06, 0.15, m, [0.22, 0.8, s * 0.07])), ...sepasangMata(0.025, 0.34, 0.68, 0.06, false), ...sayap)
  return hidup(g, (t) => { sayap.forEach((p) => { p.rotation.x = p.userData.s * sin(t * 10) * 0.8 }) })
}
function anjingLaut() {
  const m = kulit('#8A8E96', 0.35)
  const g = grup(bola(0.5, m, [0, 0.35, 0], [1.4, 0.65, 0.75]), bola(0.25, m, [0.65, 0.55, 0], [1.2, 1, 1]), ...sepasangMata(0.05, 0.82, 0.62, 0.11, false), bola(0.05, bahan(HITAM), [0.92, 0.55, 0]), ...[1, -1].map((s) => bola(0.12, m, [0.3, 0.15, s * 0.32], [1.4, 0.2, 0.8])), tebal([[0, 0], [-0.3, 0.2], [-0.3, -0.2]], 0.05, m, [-0.68, 0.25, 0], [Math.PI / 2, 0, 0], 0.02))
  const akar = grup(g)
  return hidup(akar, (t) => { g.rotation.z = sin(t * 3) * 0.08; g.position.y = Math.abs(sin(t * 3)) * 0.05 })
}
function kungkang() {
  const m = kulit('#8A7058', 1)
  const dahan = tabung(0.07, 0.07, 1.7, bahan('#6B4A33', { kasar: 0.9 }), [0, 1.5, 0], [0, 0, Math.PI / 2], 12)
  const badan = grup(bola(0.32, m, [0, 1.12, 0], [1.4, 0.8, 0.9]), bola(0.18, m, [0.5, 1.05, 0]), bola(0.13, kulit('#D9C8A8'), [0.6, 1.02, 0], [0.6, 0.9, 0.9]), ...sepasangMata(0.025, 0.67, 1.06, 0.06, false), ...[1, -1].map((s) => bola(0.06, kulit('#3A2A20'), [0.64, 1.06, s * 0.06], [0.5, 0.6, 0.9])), ...[[0.3, 1], [0.3, -1], [-0.3, 1], [-0.3, -1]].map(([x, s]) => pipa([[x, 1.15, s * 0.15], [x, 1.35, s * 0.1], [x, 1.5, 0]], 0.05, m)))
  return hidup(grup(dahan, badan), (t) => { badan.rotation.x = sin(t * 0.8) * 0.12; badan.position.x = sin(t * 0.3) * 0.1 })
}
function kelinciLompat() {
  const k = kaki4({ c: '#D8D0C8', c2: '#FFFFFF', L: 0.9, H: 0.5, W: 0.42, kaki: 0.2, tebalKaki: 0.06, leher: 0.15, sudutLeher: 1.0, kepala: 0.22, moncong: 0.08, telinga: 'panjang', ekor: 'bulat', gerak: 'jalan' })
  const asli = k.userData.tick
  const akar = grup(k)
  return hidup(akar, (t) => { asli(t * 0.2); const f = (t * 1.3) % 1, h = f < 0.55 ? Math.sin((f / 0.55) * Math.PI) : 0; k.position.y = h * 0.35; k.rotation.z = h > 0 ? (0.25 - f * 0.5) * 0.5 : 0 })
}

/* ---------- daftar resep ---------- */
const darat = (o, p = {}) => ({ buat: () => kaki4(o), panggung: 'rumput', laju: o.gerak === 'lari' ? 3.5 : o.gerak === 'lambat' ? 0.6 : 1.2, ...p })
const terbang = (o, p = {}) => ({ buat: () => burung({ gerak: 'terbang', ...o }), panggung: 'udara', laju: 1.6, ...p })
const unggas = (o, p = {}) => ({ buat: () => burung({ gerak: 'jalan', ...o }), panggung: 'rumput', laju: 0.8, ...p })
const berenang = (o, p = {}) => ({ buat: () => ikan(o), panggung: 'laut', ...p })
const kecil = (buat, p = {}) => ({ buat, panggung: 'daun', ...p })
const diAir = (o) => ({ buat: () => burung({ gerak: 'renang', ...o }), panggung: 'air', celup: 0.06, laju: 0.6 })

const RESEP = {
  anjing: darat({ c: '#C68A4E', c2: '#F2DEC0', L: 1.1, H: 0.5, W: 0.42, kaki: 0.5, leher: 0.3, kepala: 0.24, moncong: 0.28, telinga: 'lipat', cT: '#8A5A2A', ekor: 'naik', gerak: 'lari' }),
  kucing: darat({ c: '#F2A24A', c2: '#FFF1DC', pola: 'loreng', warnaPola: '#D9822A', L: 1.0, H: 0.42, W: 0.34, kaki: 0.42, tebalKaki: 0.06, leher: 0.22, kepala: 0.22, moncong: 0.08, telinga: 'runcing', ekor: 'naik', gerak: 'jalan' }),
  tikus: darat({ c: '#9A9AA2', c2: '#E8D8D8', L: 0.8, H: 0.35, W: 0.3, kaki: 0.15, tebalKaki: 0.04, leher: 0.1, sudutLeher: 0.3, kepala: 0.16, moncong: 0.25, telinga: 'bulat', ekor: 'tikus', gerak: 'lari' }),
  hamster: darat({ c: '#E0A060', c2: '#FFF4E0', L: 0.75, H: 0.55, W: 0.55, kaki: 0.1, tebalKaki: 0.05, leher: 0.05, sudutLeher: 0.4, kepala: 0.25, moncong: 0.08, telinga: 'bulat', ekor: 'pendek', gerak: 'jalan' }),
  kelinci: { buat: kelinciLompat, panggung: 'rumput', laju: 1.2 },
  rubah: darat({ c: '#E0702A', c2: '#FFF6EA', L: 1.1, H: 0.42, W: 0.36, kaki: 0.45, tebalKaki: 0.06, leher: 0.25, kepala: 0.22, moncong: 0.3, telinga: 'runcing', ekor: 'lebat', gerak: 'lari', kakiGelap: true }),
  beruang: darat({ c: '#6A4A32', L: 1.4, H: 0.8, W: 0.7, kaki: 0.45, tebalKaki: 0.16, leher: 0.25, sudutLeher: 0.5, kepala: 0.32, moncong: 0.18, telinga: 'bulat', ekor: 'pendek', gerak: 'lambat' }),
  panda: darat({ c: '#F4F2EE', L: 1.3, H: 0.75, W: 0.7, kaki: 0.4, tebalKaki: 0.15, leher: 0.2, sudutLeher: 0.5, kepala: 0.33, moncong: 0.12, telinga: 'bulat', ekor: 'pendek', gerak: 'lambat', kakiGelap: true, cKaki: HITAM, extra: (x) => { tutupMata(x); x.g.add(bola(1, kulit(HITAM, 0.9), [x.L * 0.2, x.yB + x.H * 0.05, 0], [x.L * 0.14, x.H * 0.52, x.W * 0.52])); x.kepalaG.children.slice(-4, -2).forEach((e) => { e.material = kulit(HITAM) }) } }),
  koala: darat({ c: '#9A9AA6', c2: '#E8E8EE', L: 0.9, H: 0.6, W: 0.55, kaki: 0.3, tebalKaki: 0.1, leher: 0.15, sudutLeher: 0.6, kepala: 0.3, moncong: 0.05, telinga: 'samping', ekor: 'pendek', gerak: 'lambat', extra: ({ kepalaG, t }) => kepalaG.add(bola(t * 0.25, kulit('#2A2A30', 0.3), [t * 0.95, -t * 0.05, 0], [0.8, 1.2, 0.9])) }),
  harimau: darat({ c: '#E8832A', c2: '#FFF4E4', pola: 'loreng', warnaPola: '#1E1A16', L: 1.6, H: 0.6, W: 0.5, kaki: 0.6, tebalKaki: 0.1, leher: 0.3, sudutLeher: 0.6, kepala: 0.3, moncong: 0.14, telinga: 'bulat', ekor: 'panjang', gerak: 'lari' }),
  singa: darat({ c: '#D9A65A', c2: '#F2D6A2', L: 1.6, H: 0.6, W: 0.5, kaki: 0.6, tebalKaki: 0.1, leher: 0.3, sudutLeher: 0.6, kepala: 0.3, moncong: 0.14, telinga: 'bulat', ekor: 'jambul', gerak: 'jalan', extra: surai('#8A5228') }),
  sapi: darat({ c: '#F4F2EE', pola: 'totol', warnaPola: '#2A2420', L: 1.6, H: 0.75, W: 0.65, kaki: 0.6, tebalKaki: 0.1, leher: 0.25, sudutLeher: 0.4, kepala: 0.3, moncong: 0.18, telinga: 'samping', ekor: 'jambul', gerak: 'lambat', kuku: '#2A2420', extra: tanduk('sapi') }),
  babi: darat({ c: '#F2B0B0', L: 1.2, H: 0.6, W: 0.55, kaki: 0.3, tebalKaki: 0.08, leher: 0.15, sudutLeher: 0.3, kepala: 0.28, moncong: 0.12, telinga: 'runcing', ekor: 'keriting', gerak: 'jalan', extra: ({ kepalaG, t }) => kepalaG.add(tabung(t * 0.28, t * 0.28, t * 0.2, kulit('#E890A0'), [t * 1.15, -t * 0.15, 0], [0, 0, Math.PI / 2], 20)) }),
  katak: { buat: () => kuraKura({ c: '#5DB84A', katak: true }), panggung: 'daun' },
  monyet: { buat: () => kera({ c: '#8A5A32', c2: '#E8C49A' }), panggung: 'rumput' },
  ayam: unggas({ c: '#F4F0E8', ukuran: 0.42, kaki: 0.3, jengger: '#E8302A', ekor: 'ayam', paruh: '#F2B030' }),
  penguin: unggas({ c: '#1E2228', c2: '#FFFFFF', ukuran: 0.45, kaki: 0.08, leher: 0.05, paruh: '#F2A23A', gerak: 'goyang', sayapPanjang: 0.7 }, { warnaTanah: '#EEF4FA' }),
  burung: terbang({ c: '#3A8AE8', c2: '#F2E8D8', ukuran: 0.3, paruh: '#F2B030' }),
  'anak ayam': unggas({ c: '#FFD84D', ukuran: 0.35, kaki: 0.18, paruh: '#F28C28' }),
  bebek: diAir({ c: '#F4F0E8', ukuran: 0.42, paruh: '#F2A23A', leher: 0.12, extra: ({ kepala }) => kepala.children[1].scale.set(1.4, 0.6, 1.6) }),
  elang: terbang({ c: '#6A4A2A', c2: '#5A3A1A', ukuran: 0.38, paruh: '#F2C030', sayapPanjang: 1.6, extra: ({ kepala }) => { kepala.children[0].material = kulit('#FFFFFF') } }, { laju: 1.2 }),
  'burung hantu': unggas({ c: '#A87A4A', c2: '#E8D0A8', ukuran: 0.48, kaki: 0.12, leher: 0.02, paruh: '#5A4A3A', extra: ({ kepala, ukuran: u }) => kepala.add(...[1, -1].map((s) => grup(bola(u * 0.2, kulit('#F4E8C8'), [u * 0.38, u * 0.05, s * u * 0.2], [0.3, 1, 1]), mata(u * 0.11, [u * 0.45, u * 0.05, s * u * 0.2], false), kerucut(u * 0.08, u * 0.25, kulit('#A87A4A'), [0, u * 0.55, s * u * 0.28])))) }, { laju: 0 }),
  kelelawar: { buat: kelelawar, panggung: 'udara', laju: 1.5 },
  serigala: darat({ c: '#8A8E96', c2: '#E8E8EE', L: 1.3, H: 0.5, W: 0.42, kaki: 0.55, tebalKaki: 0.07, leher: 0.3, kepala: 0.25, moncong: 0.3, telinga: 'runcing', ekor: 'lebat', gerak: 'lari' }),
  'babi hutan': darat({ c: '#5A4232', L: 1.3, H: 0.65, W: 0.5, kaki: 0.35, tebalKaki: 0.08, leher: 0.15, sudutLeher: 0.3, kepala: 0.3, moncong: 0.15, telinga: 'runcing', ekor: 'pendek', gerak: 'lari', extra: ({ kepalaG, t }) => kepalaG.add(tabung(t * 0.25, t * 0.25, t * 0.2, kulit('#3A2A22'), [t * 1.15, -t * 0.15, 0], [0, 0, Math.PI / 2], 20), ...[1, -1].map((s) => pipa([[t * 0.9, -t * 0.25, s * t * 0.25], [t * 1.1, t * 0.1, s * t * 0.35]], t * 0.05, bahan('#F4EDE0')))) }),
  kuda: darat({ c: '#8A5530', L: 1.6, H: 0.65, W: 0.5, kaki: 0.95, tebalKaki: 0.08, leher: 0.55, sudutLeher: 1.0, kepala: 0.24, moncong: 0.4, telinga: 'runcing', ekor: 'kuda', gerak: 'lari', kuku: '#2A1E18', extra: suraiKuda('#2A1A10') }),
  lebah: { buat: () => serangga({ c: '#F2B530', pola: 'garis', warnaPola: '#1E1A16', c2: '#2A2420', sayap: 'tipis', terbang: true, L: 0.9 }), panggung: 'udara', laju: 0.6 },
  ulat: kecil(() => ular({ c: '#7CC44A', pola: null, ulat: true, c2: '#A8E06A', n: 12, r: 0.12 })),
  'kupu-kupu': { buat: () => serangga({ c: '#2A2420', sayap: 'kupu', cSayap: '#F28C28', cSayap2: '#F2B530', terbang: true }), panggung: 'udara', laju: 0.5 },
  siput: kecil(siput),
  kepik: kecil(() => serangga({ c: '#E8302A', pola: 'tutul', warnaPola: '#1E1A16', c2: '#1E1A16', sayap: 'kumbang', L: 0.9, perut: 0.85 })),
  semut: kecil(() => serangga({ c: '#3A2018', L: 1.2, kaki: 0.45, perut: 0.9 })),
  kumbang: kecil(() => serangga({ c: '#2A4A3A', c2: '#1E2A22', sayap: 'kumbang', L: 1.0, extra: ({ badan, s }) => badan.add(pipa([[0.5 * s, 0.05 * s, 0], [0.75 * s, 0.25 * s, 0], [0.8 * s, 0.4 * s, 0]], 0.04 * s, bahan('#1E2A22'))) })),
  nyamuk: { buat: () => serangga({ c: '#5A5048', sayap: 'tipis', terbang: true, L: 0.9, kaki: 0.6, perut: 1.3, extra: ({ badan, s }) => badan.add(pipa([[0.5 * s, -0.02 * s, 0], [0.85 * s, -0.15 * s, 0]], 0.01 * s, bahan(HITAM))) }), panggung: 'udara', laju: 0.4 },
  jangkrik: kecil(() => serangga({ c: '#6A4A2A', c2: '#5A3A1A', sayap: 'kumbang', L: 1.1, kaki: 0.5, extra: ({ g, s }) => g.add(...[1, -1].map((z) => pipa([[-0.1 * s, 0, z * 0.12 * s], [-0.3 * s, 0.45 * s, z * 0.25 * s], [-0.6 * s, -0.15 * s, z * 0.3 * s]], 0.03 * s, bahan('#5A3A1A')))) })),
  'laba-laba': kecil(() => laba({ c: '#2A2420' })),
  kalajengking: { buat: () => laba({ c: '#3A2A1A', kalajengking: true }), panggung: 'rumput', warnaTanah: '#D8B070' },
  'kura-kura': { buat: () => kuraKura({ c: '#7A9A4A', cTempurung: '#6B5A2A' }), panggung: 'rumput' },
  ular: { buat: () => ular({}), panggung: 'rumput' },
  kadal: kecil(() => kuraKura({ c: '#6AB84A', kadal: true })),
  dinosaurus: { buat: () => dino(false), panggung: 'rumput', laju: 1.2 },
  brontosaurus: { buat: () => dino(true), panggung: 'rumput', laju: 0.6 },
  gurita: { buat: () => gurita({ c: '#E8604A' }), panggung: 'laut' }, 'cumi-cumi': { buat: () => gurita({ c: '#F2C0B0', n: 10, kepalaPanjang: true }), panggung: 'laut' },
  udang: { buat: () => capit({ c: '#F28C6A', jenis: 'udang' }), panggung: 'laut' }, lobster: { buat: () => capit({ c: '#C8302A', jenis: 'lobster' }), panggung: 'laut' },
  kepiting: { buat: () => capit({ c: '#E8502A' }), panggung: 'rumput', warnaTanah: '#EED29A' },
  'ikan buntal': berenang({ c: '#E8C878', c2: '#FFF4D8', bentuk: 'buntal', L: 0.9, H: 0.6, W: 0.5 }),
  'ikan hias': berenang({ c: '#F28C28', c2: '#FFFFFF', pola: 'garis', warnaPola: '#FFFFFF', bentuk: 'hias', sirip: '#F28C28', L: 1.0, H: 0.6, W: 0.25 }),
  ikan: berenang({ c: '#6A9AC8', c2: '#E8F0F8', pola: 'sisik', warnaPola: '#5A8AB8', L: 1.4, H: 0.5, W: 0.3 }),
  'lumba-lumba': berenang({ c: '#7A8EA8', c2: '#E8EEF4', bentuk: 'lumba', L: 1.8, H: 0.5, W: 0.45 }), paus: berenang({ c: '#4A6A9A', c2: '#D8E4F0', bentuk: 'paus', L: 2, H: 0.8, W: 0.7 }),
  'paus biru': berenang({ c: '#3A5A8A', c2: '#A8C0D8', bentuk: 'paus', L: 2.4, H: 0.7, W: 0.65 }), hiu: berenang({ c: '#7A8A9A', c2: '#F0F2F4', bentuk: 'hiu', L: 2, H: 0.55, W: 0.5 }),
  buaya: { buat: () => kuraKura({ c: '#4A6A3A', buaya: true }), panggung: 'rumput', warnaTanah: '#8AA868' },
  'macan tutul': darat({ c: '#E8B060', c2: '#FFF4E0', pola: 'tutul', warnaPola: '#2A1E16', L: 1.6, H: 0.55, W: 0.45, kaki: 0.6, tebalKaki: 0.08, leher: 0.3, sudutLeher: 0.6, kepala: 0.26, moncong: 0.12, telinga: 'bulat', ekor: 'panjang', gerak: 'lari' }),
  zebra: darat({ c: '#F4F2EE', pola: 'zebra', warnaPola: '#1E1A16', L: 1.5, H: 0.65, W: 0.5, kaki: 0.85, tebalKaki: 0.08, leher: 0.5, sudutLeher: 1.0, kepala: 0.24, moncong: 0.38, telinga: 'runcing', ekor: 'jambul', cE: '#1E1A16', gerak: 'lari', kuku: '#1E1A16', extra: suraiKuda('#1E1A16') }),
  gorila: { buat: () => kera({ c: '#2A2A2E', c2: '#4A4A52', besar: 1.2, ekor: false }), panggung: 'rumput' },
  'orang utan': { buat: () => kera({ c: '#B0582A', c2: '#D8945A', besar: 1.05, ekor: false }), panggung: 'rumput' },
  mamut: darat({ c: '#6A4A32', L: 1.6, H: 1.0, W: 0.85, kaki: 0.6, tebalKaki: 0.18, leher: 0.15, sudutLeher: 0.4, kepala: 0.42, moncong: 0.05, telinga: 'kecil', ekor: 'pendek', gerak: 'lambat', extra: (x) => { belalai(true, true)(x); bulu('#5A3A22')(x) } }),
  gajah: darat({ c: '#9A9AA2', L: 1.7, H: 1.0, W: 0.85, kaki: 0.65, tebalKaki: 0.18, leher: 0.15, sudutLeher: 0.4, kepala: 0.42, moncong: 0.05, telinga: 'lebar', ekor: 'jambul', gerak: 'lambat', extra: belalai(false) }),
  'kuda nil': darat({ c: '#8A7A8A', c2: '#C8A8B0', L: 1.7, H: 0.85, W: 0.8, kaki: 0.3, tebalKaki: 0.16, leher: 0.15, sudutLeher: 0.3, kepala: 0.4, moncong: 0.25, telinga: 'kecil', ekor: 'pendek', gerak: 'lambat' }),
  badak: darat({ c: '#8A8E96', L: 1.7, H: 0.8, W: 0.75, kaki: 0.5, tebalKaki: 0.16, leher: 0.15, sudutLeher: 0.2, kepala: 0.36, moncong: 0.3, telinga: 'runcing', ekor: 'pendek', gerak: 'jalan', extra: tanduk('badak') }),
  unta: darat({ c: '#C9A06A', L: 1.5, H: 0.6, W: 0.5, kaki: 0.95, tebalKaki: 0.08, leher: 0.65, sudutLeher: 0.8, kepala: 0.2, moncong: 0.35, telinga: 'kecil', ekor: 'jambul', gerak: 'jalan', punggung: punuk(2) }, { warnaTanah: '#E8C080' }),
  jerapah: darat({ c: '#F2C060', pola: 'jerapah', warnaPola: '#9A5A2A', L: 1.3, H: 0.6, W: 0.45, kaki: 1.1, tebalKaki: 0.07, leher: 1.3, sudutLeher: 1.25, kepala: 0.2, moncong: 0.35, telinga: 'runcing', ekor: 'jambul', gerak: 'jalan', extra: tanduk('jerapah') }),
  kanguru: { buat: kanguru, panggung: 'rumput', laju: 2.4, warnaTanah: '#D8A860' },
  bison: darat({ c: '#5A3A22', L: 1.6, H: 0.85, W: 0.7, kaki: 0.5, tebalKaki: 0.13, leher: 0.15, sudutLeher: 0.1, kepala: 0.36, moncong: 0.1, telinga: 'kecil', ekor: 'jambul', gerak: 'lari', extra: (x) => { tanduk('bison')(x); x.g.add(bola(x.H * 0.6, kulit('#3A2416', 1), [x.L * 0.25, x.yB + x.H * 0.3, 0], [1.3, 1, 0.9])) } }),
  kerbau: darat({ c: '#4A4A50', L: 1.6, H: 0.75, W: 0.65, kaki: 0.55, tebalKaki: 0.12, leher: 0.2, sudutLeher: 0.3, kepala: 0.32, moncong: 0.15, telinga: 'samping', ekor: 'jambul', gerak: 'lambat', extra: tanduk('kerbau') }),
  banteng: darat({ c: '#3A2A22', c2: '#F2EEE8', L: 1.6, H: 0.75, W: 0.6, kaki: 0.6, tebalKaki: 0.12, leher: 0.2, sudutLeher: 0.3, kepala: 0.32, moncong: 0.15, telinga: 'samping', ekor: 'jambul', gerak: 'lari', extra: tanduk('sapi', '#3A3020') }),
  domba: darat({ c: '#F4F1E8', L: 1.1, H: 0.65, W: 0.6, kaki: 0.4, tebalKaki: 0.06, leher: 0.15, sudutLeher: 0.6, kepala: 0.22, moncong: 0.15, telinga: 'samping', ekor: 'pendek', gerak: 'jalan', kakiGelap: true, extra: (x) => { bulu('#F4F1E8')(x); x.kepalaG.children[0].material = kulit('#3A3430') } }),
  kambing: darat({ c: '#E8E0D0', L: 1.1, H: 0.5, W: 0.42, kaki: 0.55, tebalKaki: 0.06, leher: 0.25, sudutLeher: 0.9, kepala: 0.22, moncong: 0.25, telinga: 'samping', ekor: 'naik', gerak: 'jalan', extra: (x) => { tanduk('kambing')(x); x.kepalaG.add(kerucut(x.t * 0.15, x.t * 0.5, kulit('#D8D0C0'), [x.t * 0.8, -x.t * 0.65, 0], [Math.PI, 0, 0])) } }),
  llama: darat({ c: '#F2E8D8', L: 1.2, H: 0.6, W: 0.48, kaki: 0.8, tebalKaki: 0.08, leher: 0.75, sudutLeher: 1.35, kepala: 0.2, moncong: 0.22, telinga: 'runcing', ekor: 'pendek', gerak: 'jalan', extra: bulu('#F2E8D8') }),
  rusa: darat({ c: '#B07A4A', c2: '#F2E4D0', L: 1.3, H: 0.5, W: 0.42, kaki: 0.85, tebalKaki: 0.06, leher: 0.45, sudutLeher: 1.0, kepala: 0.22, moncong: 0.25, telinga: 'runcing', ekor: 'pendek', gerak: 'lari', extra: tanduk('rusa') }),
  'anjing pudel': darat({ c: '#F4ECE4', L: 0.9, H: 0.45, W: 0.38, kaki: 0.5, tebalKaki: 0.05, leher: 0.3, sudutLeher: 1.0, kepala: 0.2, moncong: 0.22, telinga: 'lipat', cT: '#F4ECE4', ekor: 'naik', gerak: 'jalan', extra: ({ g, kepalaG, t, L, yB, H }) => { kepalaG.add(bola(t * 0.7, kulit('#F4ECE4', 1), [-t * 0.1, t * 0.6, 0])); g.add(bola(H * 0.45, kulit('#F4ECE4', 1), [L * 0.25, yB, 0])) } }),
  'ayam jago': unggas({ c: '#C8501A', c2: '#2A2A2A', cS: '#8A3A1A', ukuran: 0.45, kaki: 0.35, jengger: '#E8302A', ekor: 'ayam', paruh: '#F2B030' }),
  kalkun: unggas({ c: '#5A3A2A', ukuran: 0.5, kaki: 0.35, paruh: '#D8A060', ekor: 'kipas', cKipas: '#6A4A32', cMata: '#3A2418', extra: ({ kepala, ukuran: u }) => { kepala.children[0].material = kulit('#8AA0C8'); kepala.add(bola(u * 0.12, kulit('#E8302A'), [u * 0.5, -u * 0.3, 0], [0.6, 1.6, 0.6])) } }),
  'burung dodo': unggas({ c: '#8A8E96', c2: '#B8BEC8', ukuran: 0.55, kaki: 0.25, paruh: '#D8C060', paruhBesar: 1.8, ekor: 'pendek', cEkor: '#F4F1E8', sayapPanjang: 0.5 }),
  merak: unggas({ c: '#1E4FA8', c2: '#1E6A8A', cS: '#2E6A5A', ukuran: 0.42, kaki: 0.4, leher: 0.3, paruh: '#5A5A5A', ekor: 'kipas', extra: ({ kepala, ukuran: u }) => kepala.add(...[0, 1, 2].map((i) => grup(tabung(0.006, 0.006, u * 0.3, kulit('#1E4FA8'), [-u * 0.1 + i * 0.03, u * 0.6, 0]), bola(u * 0.05, kulit('#2E8A6A'), [-u * 0.1 + i * 0.03, u * 0.76, 0])))) }, { laju: 0 }),
  'burung beo': terbang({ c: '#2EA84A', c2: '#FFD84D', cS: '#2E6BD8', ukuran: 0.32, paruh: '#F4EDE0', ekor: 'panjang', cEkor: '#E8302A', paruhBesar: 1.3, extra: ({ kepala }) => { kepala.children[0].material = kulit('#E8302A') } }),
  angsa: diAir({ c: '#FAFAF6', ukuran: 0.45, leher: 0.5, paruh: '#F28C28' }),
  flamingo: unggas({ c: '#FF9AB0', c2: '#FFB8C8', ukuran: 0.38, kaki: 0.95, leher: 0.55, paruh: '#2A2A2A', cK: '#FF8AA0' }, { laju: 0.6 }),
  merpati: terbang({ c: '#9AA0AE', c2: '#B8BEC8', cS: '#7A808E', ukuran: 0.3, paruh: '#5A5048', extra: ({ kepala }) => { kepala.children[0].material = kulit('#6A7A8A') } }),
  rakun: darat({ c: '#8A8A90', c2: '#D8D8DC', L: 0.9, H: 0.45, W: 0.4, kaki: 0.3, tebalKaki: 0.06, leher: 0.15, sudutLeher: 0.5, kepala: 0.22, moncong: 0.2, telinga: 'runcing', ekor: 'lebat', gerak: 'jalan', kakiGelap: true, extra: tutupMata }),
  sigung: darat({ c: '#1E1E22', L: 0.9, H: 0.45, W: 0.4, kaki: 0.25, tebalKaki: 0.06, leher: 0.15, sudutLeher: 0.5, kepala: 0.2, moncong: 0.2, telinga: 'kecil', ekor: 'lebat', gerak: 'jalan', extra: garisPutih }),
  luak: darat({ c: '#6A6A70', c2: '#2A2A2E', L: 1.0, H: 0.4, W: 0.45, kaki: 0.2, tebalKaki: 0.07, leher: 0.1, sudutLeher: 0.2, kepala: 0.22, moncong: 0.25, telinga: 'kecil', ekor: 'pendek', gerak: 'jalan', kakiGelap: true, extra: ({ kepalaG, t }) => kepalaG.add(kotak(t * 1.6, t * 0.2, t * 0.3, kulit('#FFFFFF'), [t * 0.3, t * 0.75, 0], null, 0.05)) }),
  'berang-berang': darat({ c: '#6A4A32', c2: '#A88A6A', L: 1.1, H: 0.35, W: 0.35, kaki: 0.15, tebalKaki: 0.06, leher: 0.15, sudutLeher: 0.5, kepala: 0.2, moncong: 0.12, telinga: 'kecil', ekor: 'besar', gerak: 'jalan' }),
  kungkang: { buat: kungkang, panggung: 'kosong', kamera: 'samping' },
  tupai: darat({ c: '#B0602A', c2: '#F2DEC0', L: 0.7, H: 0.38, W: 0.3, kaki: 0.2, tebalKaki: 0.05, leher: 0.1, sudutLeher: 0.8, kepala: 0.17, moncong: 0.15, telinga: 'runcing', ekor: 'lebat', gerak: 'lari' }),
  landak: darat({ c: '#8A6A4A', c2: '#D9B48A', L: 0.8, H: 0.45, W: 0.45, kaki: 0.12, tebalKaki: 0.05, leher: 0.05, sudutLeher: 0.2, kepala: 0.17, moncong: 0.25, telinga: 'kecil', ekor: 'pendek', gerak: 'jalan', extra: duri('#5A4A3A') }, { laju: 0.5 }),
  'ubur-ubur': { buat: () => gurita({ c: '#C8A0FF', n: 10, ubur: true }), panggung: 'laut' },
  soang: diAir({ c: '#F2F0EA', c2: '#E8E0D0', ukuran: 0.45, leher: 0.4, paruh: '#F28C28', extra: ({ kepala, ukuran: u }) => kepala.add(bola(u * 0.12, bahan('#F28C28'), [u * 0.4, u * 0.25, 0])) }),
  keledai: darat({ c: '#8A8A90', c2: '#E8E8EE', L: 1.3, H: 0.6, W: 0.48, kaki: 0.7, tebalKaki: 0.08, leher: 0.4, sudutLeher: 0.9, kepala: 0.24, moncong: 0.35, telinga: 'panjang', ekor: 'jambul', gerak: 'jalan', kuku: '#2A2420', extra: suraiKuda('#3A3A40') }),
  'rusa besar': darat({ c: '#5A3A22', L: 1.7, H: 0.8, W: 0.6, kaki: 1.0, tebalKaki: 0.09, leher: 0.35, sudutLeher: 0.6, kepala: 0.3, moncong: 0.4, telinga: 'runcing', ekor: 'pendek', gerak: 'jalan', extra: tanduk('rusabesar') }),
  'anjing laut': { buat: anjingLaut, panggung: 'rumput', warnaTanah: '#E8E4DC' },
  cacing: kecil(() => ular({ c: '#E8908A', pola: null, cacing: true, n: 16, r: 0.08 }), { panggung: 'rumput', warnaTanah: '#8A6A4A' }),
  lalat: { buat: () => serangga({ c: '#2A3A3A', sayap: 'tipis', cSayap: '#C8D8E8', terbang: true, L: 0.8, extra: ({ badan, s }) => badan.add(...[1, -1].map((z) => bola(0.12 * s, bahan('#8A2A2A', { kasar: 0.2 }), [0.45 * s, 0.05 * s, z * 0.12 * s]))) }), panggung: 'udara', laju: 0.5 },
  kecoak: kecil(() => serangga({ c: '#6A3A1A', c2: '#5A2E14', sayap: 'kumbang', L: 1.2, kaki: 0.45, perut: 1.2 })),
  'burung gagak': terbang({ c: '#1E1E24', c2: '#2A2A32', ukuran: 0.34, paruh: '#2A2A2A', sayapPanjang: 1.3 }),
  'beruang kutub': darat({ c: '#F4F2EA', L: 1.5, H: 0.8, W: 0.7, kaki: 0.5, tebalKaki: 0.16, leher: 0.35, sudutLeher: 0.4, kepala: 0.3, moncong: 0.25, telinga: 'bulat', ekor: 'pendek', gerak: 'lambat' }, { warnaTanah: '#EEF4FA' }),
  bever: darat({ c: '#7A5030', c2: '#A87A50', L: 1.0, H: 0.45, W: 0.45, kaki: 0.15, tebalKaki: 0.06, leher: 0.1, sudutLeher: 0.4, kepala: 0.24, moncong: 0.12, telinga: 'kecil', ekor: 'pipih', gerak: 'jalan', extra: ({ kepalaG, t }) => kepalaG.add(kotak(t * 0.2, t * 0.25, t * 0.25, bahan('#F2E4B0'), [t * 1.05, -t * 0.5, 0], null, 0.02)) }),
}

/* Hewan dari paket Quaternius (CC0): model bertulang dengan klip gerak aslinya (jalan, lari, berenang).
   Ultimate Animated Animals: GLB di public/model/quaternius/ (diubah dari glTF paketnya, hanya klip jalan dan lari disimpan).
   Farm Animals dan Animated Fish: file FBX asli paketnya di folder yang sama.
   Hewan lain tetap memakai resep kode di atas. */
const Q = (file, animasi, p = {}) => ({ glb: `quaternius/${file}`, animasi, putar: Math.PI / 2, panggung: 'rumput', laju: animasi === 'Gallop' ? 3.2 : 1.1, ...p })
const F = (file, animasi, p = {}) => { const { glb, ...r } = Q(file, animasi, p); return { ...r, fbx: glb } }
Object.assign(RESEP, {
  anjing: Q('ShibaInu', 'Gallop', { laju: 2.6 }),
  serigala: Q('Wolf', 'Gallop'),
  rubah: Q('Fox', 'Gallop', { laju: 2.6 }),
  sapi: F('CowFarm', 'Armature|Walk'),
  banteng: Q('Bull', 'Gallop'),
  kuda: Q('Horse', 'Gallop', { laju: 3.6 }),
  keledai: Q('Donkey', 'Walk'),
  llama: Q('Alpaca', 'Walk'),
  rusa: Q('Deer', 'Gallop'),
  'rusa besar': Q('Stag', 'Walk'),
  // Farm Animals dan Animated Fish (CC0): file FBX asli paketnya, dimuat dengan FBXLoader
  zebra: F('Zebra', 'Armature|Run', { laju: 3.6 }),
  babi: F('Pig', 'Armature|Idle', { laju: 0 }),
  domba: F('Sheep', 'Armature|Idle', { laju: 0 }),
  'lumba-lumba': F('Dolphin', 'Armature|Swim', { panggung: 'laut' }),
  hiu: F('Shark', 'Armature|Swim', { panggung: 'laut' }),
  paus: F('Whale', 'Armature|Swim', { panggung: 'laut', tempo: 0.8 }),
  'paus biru': F('Whale', 'Armature|Swim', { panggung: 'laut', tempo: 0.7, warnaBahan: { Top: '#3F6FA8', Bottom: '#B9C8D8' } }),
  ikan: F('Fish1', 'Armature|Swim', { panggung: 'laut' }),
  'ikan hias': F('Fish3', 'Armature|Swim', { panggung: 'laut' }),
})

// Revisi Desember 2026: 39 hewan dibuat ulang mengikuti bentuk dan gerak hewan aslinya (hewanMamalia.js, hewanLain.js)
Object.assign(RESEP, RESEP_MAMALIA, RESEP_LAIN, RESEP_MAMALIA3, RESEP_BURUNG, RESEP_IKAN, RESEP_MAMALIA4, RESEP_SERANGGA, RESEP_LAIN6) // 22 Des: tiga file terakhir menimpa resep sebelumnya

export function resep(item) { return RESEP[item.nama] ?? null }
