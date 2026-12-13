// Kosakata: kendaraan (100). 55 memakai ilustrasi 3D Fluent Emoji (MIT); 45 lainnya (termasuk kendaraan khas Indonesia
// seperti becak, delman, angkot, bemo, odong-odong, pinisi) digambar sendiri di Kendaraan.jsx.
// [nama, emoji atau gambar (kunci di Kendaraan.jsx), bunyi]
const E = (nama, emoji, bunyi = '') => ({ nama, emoji, bunyi })
const G = (nama, gambar, bunyi = '') => ({ nama, kendaraan: gambar, bunyi })

export default [
  // darat
  E('mobil', '🚗', 'brum brum'), E('mobil dari depan', '🚘'), E('taksi', '🚕', 'tin tin'), E('taksi dari depan', '🚖'),
  E('mobil polisi', '🚓', 'nguing nguing'), E('mobil polisi dari depan', '🚔'), E('ambulans', '🚑', 'nguing nguing'),
  E('mobil pemadam', '🚒', 'nguing nguing'), E('bus', '🚌', 'tin tin'), E('bus dari depan', '🚍'), E('bus listrik', '🚎'),
  E('minibus', '🚐'), E('mobil keluarga', '🚙'), E('mobil bak', '🛻'), E('truk', '🚚', 'tin tin'), E('truk gandeng', '🚛'),
  E('traktor', '🚜', 'dug dug dug'), E('mobil balap', '🏎️', 'ngeeeng'), E('motor balap', '🏍️', 'brum brum'), E('skuter', '🛵', 'brum'),
  E('bajaj', '🛺'), E('sepeda', '🚲', 'kring kring'), E('otopet', '🛴'), E('papan luncur', '🛹'), E('sepatu roda', '🛼'),
  E('kereta salju', '🛷'), E('kursi roda', '🦽'), E('kursi roda listrik', '🦼'),
  G('becak', 'becak', 'kring kring'), G('delman', 'delman', 'tuk tik tak'), G('angkot', 'angkot', 'tin tin'), G('bemo', 'bemo'),
  G('ojek', 'ojek', 'brum'), G('odong-odong', 'odong', 'tralala'), G('gerobak', 'gerobak'), G('mobil derek', 'derek'),
  G('truk sampah', 'sampah'), G('truk molen', 'molen'), G('truk tangki', 'tangki'), G('ekskavator', 'ekskavator'),
  G('buldoser', 'buldoser'), G('forklift', 'forklift'), G('mobil boks', 'boks'), G('mobil es krim', 'eskrim', 'ting ting'),
  G('bus tingkat', 'tingkat'), G('bus sekolah', 'sekolah'), G('bus gandeng', 'gandeng'), G('mobil kemah', 'kemah'),
  G('mobil listrik', 'listrik'), G('gokart', 'gokart', 'ngeeeng'), G('sepeda roda tiga', 'roda3'), G('sepeda tandem', 'tandem'),
  G('kereta bayi', 'stroller'), G('jip safari', 'safari'), G('mobil pos', 'pos'), G('mesin giling jalan', 'giling'),
  G('truk pengangkut mobil', 'carrier'), G('kereta kuda', 'kereta', 'tuk tik tak'), G('mobil penyapu jalan', 'penyapu'),
  // kereta
  E('kereta uap', '🚂', 'tut tut'), E('gerbong kereta', '🚃'), E('kereta cepat', '🚄', 'wuuuss'), E('kereta peluru', '🚅', 'wuuuss'),
  E('kereta api', '🚆', 'tut tut'), E('kereta bawah tanah', '🚇'), E('kereta ringan', '🚈'), E('trem', '🚊', 'ting ting'),
  E('monorel', '🚝'), E('kereta gunung', '🚞'), E('kereta gantung', '🚠'), E('kereta gantung kecil', '🚡'), E('kereta layang', '🚟'),
  // air
  E('kapal', '🚢', 'tuuut'), E('kapal pesiar', '🛳️'), E('kapal feri', '⛴️'), E('perahu layar', '⛵'), E('perahu motor', '🛥️'),
  E('speedboat', '🚤'), E('kano', '🛶'), E('perahu dayung', '🚣'),
  G('kapal selam', 'selam', 'blub blub'), G('kapal pinisi', 'pinisi'), G('perahu nelayan', 'jukung'), G('kapal tanker', 'tanker'),
  G('kapal tunda', 'tunda', 'tuut'), G('jetski', 'jetski', 'ngeeeng'), G('rakit', 'rakit'), G('perahu karet', 'karet'),
  // udara
  E('pesawat', '✈️', 'nguuung'), E('pesawat kecil', '🛩️'), E('pesawat lepas landas', '🛫'), E('pesawat mendarat', '🛬'),
  E('helikopter', '🚁', 'tak tak tak'), E('parasut', '🪂'),
  G('pesawat jet', 'jet', 'nguuung'), G('balon udara', 'balon'), G('kapal udara', 'zeppelin'), G('pesawat layang', 'glider'),
  G('drone', 'drone', 'nging'), G('pesawat kargo', 'kargo'),
]
