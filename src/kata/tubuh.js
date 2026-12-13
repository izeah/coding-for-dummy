// Kosakata: anggota tubuh (100). Gambarnya satu anak (tampak depan, tampak belakang, atau "tembus pandang" untuk organ dalam,
// digambar di Tubuh.jsx); tiap kata memperbesar bagian tubuhnya dan menandainya dengan lingkaran berdenyut.
// [nama, x, y, perbesaran, rx, ry] dalam koordinat gambar anak (200 × 360). Kanan/kiri = kanan/kiri si anak.
const D = (nama, x, y, z, rx, ry) => ({ nama, tubuh: { x, y, z, rx, ry, v: 'depan' } })
// sepasang (dua sisi sekaligus): x = sisi kanan si anak, sisi kirinya dicerminkan, kamera di tengah
const P = (nama, x, y, z, rx, ry) => ({ nama, tubuh: { x, y, z, rx, ry, v: 'depan', dua: true } })
const B = (nama, x, y, z, rx, ry) => ({ nama, tubuh: { x, y, z, rx, ry, v: 'belakang' } })
const O = (nama, x, y, z, rx, ry, organ) => ({ nama, tubuh: { x, y, z, rx, ry, v: 'dalam', organ } })

export default [
  // kepala dan wajah
  D('kepala', 100, 72, 1.8, 48, 50), D('rambut', 100, 36, 2.2, 46, 18), D('ubun-ubun', 100, 26, 3, 16, 8), D('poni', 100, 42, 2.8, 26, 8),
  D('dahi', 100, 52, 3, 22, 8), D('pelipis', 62, 64, 3, 8, 9), D('alis', 100, 61, 2.8, 32, 6), D('alis kanan', 83, 61, 3.4, 11, 5),
  D('alis kiri', 117, 61, 3.4, 11, 5), D('mata', 100, 74, 2.8, 32, 10), D('mata kanan', 83, 74, 3.6, 10, 9), D('mata kiri', 117, 74, 3.6, 10, 9),
  D('bulu mata', 83, 67, 4, 9, 4), D('kelopak mata', 117, 69, 4, 9, 5), D('hidung', 100, 87, 3.4, 8, 8), D('lubang hidung', 100, 91, 4.2, 7, 3),
  D('pipi', 100, 93, 2.6, 36, 10), D('pipi kanan', 74, 93, 3.4, 10, 8), D('pipi kiri', 126, 93, 3.4, 10, 8), D('lesung pipi', 76, 102, 4, 4, 4),
  D('telinga', 100, 76, 2, 54, 14), D('telinga kanan', 55, 76, 3.2, 10, 14), D('telinga kiri', 145, 76, 3.2, 10, 14), D('cuping telinga', 56, 86, 4.2, 5, 5),
  D('mulut', 100, 102, 3.2, 14, 8), D('bibir', 100, 102, 3.6, 15, 9), D('gigi', 100, 99, 4, 10, 4), D('lidah', 100, 106, 4.2, 7, 4),
  D('dagu', 100, 115, 3.2, 12, 6), D('rahang', 70, 104, 3, 8, 12), D('wajah', 100, 82, 2.2, 40, 38),
  // leher dan badan
  D('leher', 100, 125, 2.8, 12, 8), D('bahu', 100, 138, 1.8, 44, 10), D('bahu kanan', 66, 137, 2.8, 12, 9),
  D('bahu kiri', 134, 137, 2.8, 12, 9), D('tulang selangka', 100, 136, 2.8, 26, 5), D('ketiak', 61, 156, 3, 6, 8), D('dada', 100, 154, 2.2, 32, 16),
  D('badan', 100, 175, 1.5, 44, 50), D('perut', 100, 188, 2.4, 30, 14), D('pusar', 100, 191, 4, 5, 5), D('pinggang', 100, 203, 2.4, 40, 7),
  D('pinggul', 100, 218, 2.2, 46, 12),
  // lengan dan tangan
  P('lengan', 44, 186, 1.3, 18, 56), D('lengan atas', 52, 164, 2.6, 10, 22), P('siku', 44, 190, 1.4, 8, 8), D('siku kanan', 44, 190, 3.2, 8, 8),
  D('siku kiri', 156, 190, 3.2, 8, 8), D('lengan bawah', 39, 210, 2.8, 8, 18), D('pergelangan tangan', 35, 230, 3.4, 8, 5),
  P('tangan', 32, 250, 1.3, 15, 18), D('tangan kanan', 32, 250, 2.8, 15, 18), D('tangan kiri', 168, 250, 2.8, 15, 18),
  D('telapak tangan', 32, 246, 3.6, 10, 10), D('jari tangan', 31, 262, 3.4, 14, 9), D('ibu jari', 43, 243, 4.4, 4, 6),
  D('jari telunjuk', 37, 263, 4.4, 3.5, 7), D('jari tengah', 31, 265, 4.4, 3.5, 8), D('jari manis', 25, 263, 4.4, 3.5, 7),
  D('jari kelingking', 20, 259, 4.4, 3.5, 6), D('kuku', 31, 271, 5, 3, 3), D('buku jari', 31, 257, 4.4, 12, 3),
  // kaki
  P('kaki', 80, 290, 1.2, 18, 66), D('kaki kanan', 80, 290, 1.6, 18, 66), D('kaki kiri', 120, 290, 1.6, 18, 66), D('paha', 81, 258, 2.6, 13, 18),
  P('lutut', 80, 282, 2.2, 10, 8), D('lutut kanan', 80, 282, 3.2, 10, 8), D('lutut kiri', 120, 282, 3.2, 10, 8), D('tulang kering', 80, 304, 3, 6, 16), D('betis', 76, 300, 3, 9, 14), D('pergelangan kaki', 80, 328, 3.6, 9, 5), D('mata kaki', 87, 330, 4.6, 3, 3),
  D('telapak kaki', 78, 342, 3.4, 13, 8), D('punggung kaki', 78, 338, 3.6, 11, 6), D('jari kaki', 78, 350, 3.8, 14, 5), D('jempol kaki', 87, 350, 5, 4, 4),
  D('kelingking kaki', 68, 349, 5, 3, 3), D('kuku kaki', 87, 352, 5.4, 2.5, 2.5),
  // tampak belakang
  B('punggung', 100, 165, 2, 38, 30), B('tengkuk', 100, 122, 3.2, 12, 8), B('belakang kepala', 100, 70, 2, 42, 40), B('belikat', 100, 152, 2.6, 32, 10),
  B('tulang belakang', 100, 172, 2.2, 5, 40), B('bokong', 100, 226, 2.4, 34, 14), B('tumit', 80, 346, 4.2, 7, 5), B('lipatan lutut', 80, 282, 3.6, 8, 5), B('siku belakang', 44, 190, 3.4, 7, 7),
  // di dalam tubuh
  O('otak', 100, 56, 2.4, 32, 22, 'otak'), O('tengkorak', 100, 70, 2, 44, 46, 'tengkorak'), O('jantung', 108, 156, 3.2, 10, 11, 'jantung'),
  O('paru-paru', 100, 156, 2.4, 30, 18, 'paru'), O('tulang rusuk', 100, 160, 2.2, 32, 22, 'rusuk'), O('lambung', 110, 182, 3, 12, 9, 'lambung'),
  O('usus', 100, 202, 2.8, 22, 14, 'usus'), O('hati', 88, 180, 3, 14, 8, 'hati'), O('ginjal', 100, 192, 2.8, 26, 9, 'ginjal'),
  O('tulang', 100, 186, 0.66, 60, 140, 'kerangka'), O('otot', 52, 164, 2.6, 10, 20, 'otot'), O('darah', 44, 200, 2.4, 12, 40, 'darah'),
]
