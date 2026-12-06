// Bentuk-bentuk Tangram. Koordinat dalam petak (y ke bawah); potongan tidak boleh saling menimpa
// dan semuanya harus bersambung membentuk satu siluet (dicek dengan skrip, lihat README bagian Tangram).
// c = warna potongan (kunci palet --mf-*), p = titik sudut.
const P = (c, ...p) => ({ c, p })

export const FIGS = {
  hewan: [
    { id: 'kucing', nama: 'Kucing', pieces: [
      P('sun', [2, 3], [6, 3], [6, 7], [2, 7]),
      P('coral', [2, 1], [4, 3], [2, 3]),
      P('coral', [6, 1], [6, 3], [4, 3]),
    ] },
    { id: 'ikan', nama: 'Ikan', pieces: [
      P('coral', [0, 4], [5, 1], [5, 7]),
      P('sun', [5, 3], [7, 3], [7, 5], [5, 5]),
      P('ungu', [5, 1], [7, 3], [5, 3]),
      P('mint', [7, 3], [9, 1], [9, 3], [7, 5]),
    ] },
    { id: 'bebek', nama: 'Bebek', pieces: [
      P('sun', [1, 3], [4, 3], [4, 6], [1, 6]),
      P('sun', [4, 3], [7, 3], [7, 6], [4, 6]),
      P('blush', [1, 1], [3, 3], [1, 3]),
      P('mint', [5, 1], [7, 1], [7, 3], [5, 3]),
      P('coral', [7, 1], [9, 3], [7, 3]),
    ] },
    { id: 'kelinci', nama: 'Kelinci', pieces: [
      P('blush', [4, 0], [5, 3], [4, 3]),
      P('blush', [7, 0], [7, 3], [6, 3]),
      P('ungu', [4, 3], [7, 3], [7, 6], [4, 6]),
      P('mint', [2, 6], [6, 6], [6, 10], [2, 10]),
      P('sun', [0, 8], [2, 8], [2, 10], [0, 10]),
      P('coral', [6, 8], [6, 10], [8, 10]),
    ] },
    { id: 'unta', nama: 'Unta', pieces: [
      P('sun', [1, 4], [7, 4], [7, 7], [1, 7]),
      P('blush', [1, 4], [4, 4], [2.5, 2]),
      P('blush', [4, 4], [7, 4], [5.5, 2]),
      P('mint', [7, 4], [9, 2], [9, 5], [7, 7]),
      P('ungu', [9, 2], [11, 2], [11, 4], [9, 4]),
      P('coral', [1, 7], [3, 7], [3, 9], [1, 9]),
      P('coral', [5, 7], [7, 7], [7, 9], [5, 9]),
    ] },
  ],
  benda: [
    { id: 'rumah', nama: 'Rumah', pieces: [
      P('coral', [1, 4], [4, 1], [7, 4]),
      P('sun', [2, 4], [6, 4], [6, 8], [2, 8]),
      P('mint', [6, 6], [8, 6], [8, 8], [6, 8]),
    ] },
    { id: 'perahu', nama: 'Perahu', pieces: [
      P('coral', [4, 0], [4, 5], [1, 5]),
      P('ungu', [0, 5], [2, 5], [2, 7]),
      P('sun', [2, 5], [6, 5], [6, 7], [2, 7]),
      P('ungu', [6, 5], [8, 5], [6, 7]),
    ] },
    { id: 'pesawat', nama: 'Pesawat', pieces: [
      P('sun', [1, 3], [7, 3], [7, 5], [1, 5]),
      P('coral', [7, 3], [9, 4], [7, 5]),
      P('ungu', [1, 1], [3, 3], [1, 3]),
      P('mint', [3, 5], [6, 5], [4, 8], [1, 8]),
      P('blush', [3, 3], [6, 3], [5, 1], [2, 1]),
    ] },
    { id: 'roket', nama: 'Roket', pieces: [
      P('coral', [2, 2], [4, 0], [6, 2]),
      P('ungu', [2, 2], [6, 2], [6, 6], [2, 6]),
      P('blush', [2, 3], [2, 6], [0, 6]),
      P('blush', [6, 3], [8, 6], [6, 6]),
      P('mint', [3, 6], [5, 6], [5, 8], [3, 8]),
      P('sun', [3, 8], [5, 8], [4, 10]),
    ] },
    { id: 'istana', nama: 'Istana', pieces: [
      P('ungu', [0, 4], [3, 4], [3, 7], [0, 7]),
      P('coral', [0, 4], [1.5, 1], [3, 4]),
      P('ungu', [7, 4], [10, 4], [10, 7], [7, 7]),
      P('coral', [7, 4], [8.5, 1], [10, 4]),
      P('sun', [3, 5], [5, 5], [5, 7], [3, 7]),
      P('sun', [5, 5], [7, 5], [7, 7], [5, 7]),
      P('mint', [4, 5], [5, 3], [6, 5]),
    ] },
  ],
}
