# coding for dummy

Aplikasi web untuk mengenalkan angka dan dasar-dasar coding ke anak usia 0–5 tahun. Semua permainan bersuara (rekaman ElevenLabs) dan punya musik latar, tidak perlu bisa baca, dan bisa dipasang di HP sebagai aplikasi (PWA) yang jalan tanpa internet.

## Isi

| Bagian | Usia | Keterangan |
|---|---|---|
| Mode bayi (`#/bayi`) | di bawah 2 tahun | Ketuk angka dan benda, tidak ada salah atau benar |
| Belajar angka (`#/belajar`) | 2–5 tahun | Kenalan angka 1–10 sambil menghitung benda |
| Kenal kata (`#/kata`) | 1–3 tahun | 700 kata bergambar dan bersuara dalam 7 kategori: hewan, luar angkasa, buah, kendaraan, benda di rumah, anggota tubuh, warna |
| Permainan (`#/main`) | 2–5 tahun | 14 permainan, tiap satu mengenalkan satu konsep coding |

Permainan: Tebak angka, Kelompokkan (data), Urutan & pola, Robot Bito (perintah), Kalau… maka… (kondisi), Pengulangan (loop), Perbaiki program (debugging), Gerakan andalan (fungsi), Kotak ajaib (variabel), Urutkan (sorting), Sortir mainan (kondisi dan aturan yang berganti), Mandi Bito (urutan langkah), Bikin kue (resep: langkah dan masukan), Tangram (dekomposisi dan pola).

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # hasil di dist/
npm run preview    # coba build produksi di http://localhost:4173
```

Stack: React 19, Vite, Tailwind CSS 4, framer-motion, Three.js (Bito 3D dan kue 3D, dimuat terpisah hanya saat dipakai). Routing memakai hash (`#/kelompok`), jadi bisa di-host statis di mana saja.

## Struktur

```
src/
  App.jsx        router hash + navigasi
  ui.jsx         bagian bersama: audio (say, sfx, music), GameShell, bintang, Bito
  mf.css, mf.js  design system dan langit berbintang
  pages/         satu file per halaman / permainan (Tangram.jsx memakai tangramData.js)
  kata/          data 700 kata Kenal kata (satu file per kategori) dan gambar SVG buatan sendiri
  three/         Bito3D.jsx (Bito 3D untuk Gerakan andalan dan Pengulangan) dan Kue3D.jsx (kue setelah keluar oven)
public/
  suara/         156 rekaman MP3 terpasang (daftar dan naskah: SUARA.md)
  musik/         17 trek musik latar loop (musik-<halaman>.mp3), terpasang; prompt di SUARA.md bagian 20
  sfx/           23 efek suara (pilih, benar, salah, selesai-level, bintang, klik-tombol, 6 milik Mandi Bito: mandi-sikat, -kumur, -sabun, -shower, -pengering, -berkilau, dan 11 milik Bikin kue: kue-telur-pecah, -tepung, -tuang, -mentega, -gula, -aduk, -oven-nyala, -oven-ting, -krim, -topping, -tarik-loyang), belum dibuat; prompt di SUARA.md bagian 21
  kata/          gambar/ (Fluent Emoji 3D), suara/ (1.400 rekaman kata), SUMBER.md (sumber dan lisensi)
  preview/       cuplikan layar tiap game untuk Peta belajar di beranda
  sw.js          service worker (cache offline)
  manifest.webmanifest, icon-*.png, apple-touch-icon.png
suara-cadangan/  take cadangan dan arsip suara lama
```

## Cara kerja yang perlu diketahui

- **Suara.** `say('a', 'b')` memutar rekaman berurutan lewat Web Audio; panggilan baru memotong yang lama. Pindah halaman otomatis menghentikan suara. `GameShell` menunggu pujian selesai diucapkan (`idle()`, maksimal 6 detik) sebelum masuk level berikutnya, jadi suara tidak terpotong. File suara yang belum ada tidak membuat error, hanya tidak bersuara. Cara membuat atau mengganti rekaman ada di [SUARA.md](SUARA.md).
- **Musik latar.** `App.jsx` memetakan rute ke trek (`trackOf`): beranda dan menu Permainan `musik-beranda`, `/bayi` `musik-bayi`, `/belajar` `musik-belajar`, tiap permainan `musik-<rute>` (mis. `#/sortir` memutar `musik-sortir`). `music.go(nama)` di `ui.jsx` memutar `public/musik/<nama>.mp3` berulang lewat Web Audio yang sama dengan suara bicara: mulai setelah sentuhan pertama, crossfade 0,6 detik, volume 0,25 dan turun ke 0,1 selama `say()` berbunyi, berhenti saat tab disembunyikan. Hanya trek yang sedang dipakai disimpan di memori. Tombol 🎵/🔇 (`MusicButton`, di menu atas, header permainan, dan mode bayi) menyimpan pilihan di `localStorage` (`cfd-musik`) dan terpisah dari tombol suara bicara.
- **Efek suara.** `sfx('pilih' | 'benar' | 'salah' | 'selesai-level' | 'bintang' | 'klik-tombol', langkah?)` memutar `public/sfx/<nama>.mp3` (boleh tumpang tindih; `langkah` menaikkan nada). File belum ada: dipakai nada synth lama (`ding`, `buzz`, `cheer` di `ui.jsx`, kini hanya cadangan). `GameShell` memutar `selesai-level` (±2 detik) setelah pujian suara bicara selesai, baru masuk ronde berikutnya, dan `bintang` saat bintang bertambah. `klik-tombol` otomatis untuk tombol `.mf-btn`, tab, dan menu. Musik dan sfx yang belum ada tidak membuat error atau permintaan 404: plugin `sw-assets` menulis `audio-ada.json` (daftar file yang ada) dan aplikasi hanya meminta yang terdaftar. Selesai membuat file, cukup taruh di folder dan build ulang. `sfx(nama, langkah, { loop: true })` mengembalikan `{ stop(detik) }` untuk efek panjang (air, pengering): diulang sampai `stop()`, otomatis berhenti saat pindah halaman atau suara dimatikan (`sound.stop()`), dan `preload([...])` menyiapkannya lebih dulu.
- **Mandi Bito** (`pages/Mandi.jsx`). Tiap alat benar-benar dipakai: terbang ke bagian tubuh Bito, bekerja 2,6–3 detik dengan efek suara loop (`mandi-*`), baru langkahnya dihitung. Keadaan Bito diturunkan dari `seq` (langkah ronde), `used` (sudah selesai), dan `act` (sedang dipakai), jadi tiap bagian hanya "kotor" kalau ronde itu punya langkahnya: gigi kuning bernoda dan napas bau sampai disikat dan dikumur, badan berlumpur sampai disabun, rambut kusut lalu basah lalu mengembang. Daftar langkah di sisi memakai centang, dan layar akhir ronde menampilkan Bito sebelum (`used = []`) dan sesudah berdampingan. Efek loop dihentikan lewat `useIsPresent` saat mode atau ronde berganti.
- **Permainan baru.** Pakai `GameShell` dari `ui.jsx` (dua mode, 5 bintang, layar selesai, tombol keluar). Panggil `say(...)` sebelum `onWin()` supaya level berikutnya menunggu suaranya. Daftarkan rutenya di `GAME_ROUTES` (`App.jsx`) supaya otomatis memakai trek `musik-<rute>`, lalu tambahkan prompt trek itu di SUARA.md.
- **Peta belajar di beranda** (`Peta` di `pages/Home.jsx`). Di layar lebar, cuplikan menempel di kiri dan item aktif dihitung dari progres scroll. Di layar sempit tiap item membawa cuplikannya sendiri. Cuplikan di `public/preview/01.jpg`–`15.jpg` adalah screenshot game asli, jadi ambil ulang kalau tampilan game berubah.
- **Tangram** (`pages/Tangram.jsx`, bentuknya di `pages/tangramData.js`). Seluruh papan satu SVG berukuran tetap (100 × 142), jadi tata letaknya sama di semua layar dan hanya diskalakan. Potongan diseret dengan pointer events (tanpa putar), menempel otomatis dalam radius ±9–12 satuan, dan potongan sebentuk (mis. dua atap menara) boleh bertukar tempat. Menambah bentuk baru: tulis titik sudut tiap potongan (petak bilangan bulat atau setengah) di `tangramData.js`, lalu cek tidak ada potongan yang saling menimpa dan semuanya bersambung jadi satu siluet. Skrip cek sederhana: ambil sampel titik di tiap petak, hitung berapa potongan yang memuatnya (harus ≤ 1), lalu hitung komponen terhubung dari seluruh sampel (harus 1). Hiasan wajah saat jadi ada di `DECO` pada `Tangram.jsx`; setelah tersusun gambarnya hidup (`ALIVE` per bentuk, partikel di `HIDUP`).
- **Bikin kue** (`pages/Kue.jsx`). Tiap bahan punya efek masuk (`Pour`: telur retak lalu putih dan kuning mengalir, tepung berdebu, susu dituang, mentega jatuh lalu meleleh, gula bertebaran) dan jejak di permukaan adonan (`Trace`); tinggi permukaan naik sesuai jumlah takaran. Mengaduk = ketukan atau gesekan jari/kursor di dapur: selama ada gerakan (jeda lebih dari 0,3 dtk dianggap berhenti) pengaduk berputar, jejak ikut berputar, riak dan gelembung muncul, `kue-aduk` (loop) bunyi, dan kemajuan naik 3,2 detik sampai adonan rata; berhenti menggerakkan = semua berhenti. Oven: kenop berputar, kumparan menyala, kue mengembang, lalu `kue-oven-ting`. Semua file sfx `kue-*` boleh belum ada: `ui.jsx` punya nada cadangan pendek (efek loop diam). Tiap ronde resepnya diacak (`buatResep()`: jenis kue, takaran, urutan bahan dalam kelompoknya, loyang, krim, hiasan) dan bahan harus dimasukkan sesuai nomor di kartu resep. Kue yang keluar dari oven tampil 3D di loyangnya (`three/Kue3D.jsx`, bisa diputar), lengkap dengan krim dan hiasan yang jatuh ke atasnya.
- **Kenal kata** (`pages/Kata.jsx`, data di `src/kata/`). Mode *Kenalan*: satu kartu besar, nama diucapkan (rekaman di `public/kata/suara/`, kalau belum ada memakai suara bawaan perangkat), ketuk gambar untuk dengar lagi, geser atau panah untuk kata berikutnya. Mode *Cari gambar*: dengar "Mana …?", ketuk gambar yang benar dari 2–4 pilihan, kata yang salah dipilih tetap disebut. Acakannya: kata dikocok seperti tumpukan kartu (`tumpukan()`, 100 kata keluar dulu sebelum ada yang terulang, posisinya disimpan di `localStorage`), gaya muncul, gerak saat diketuk, dan warna latar juga diacak. Gambar: Fluent Emoji 3D (`scripts/kata-gambar.mjs` menyalinnya dari paket npm; jalankan ulang setiap menambah kata ber-emoji), selain itu SVG di `Angkasa.jsx`, `Warna.jsx`, `Buah.jsx`, `Kendaraan.jsx`, `Tubuh.jsx` (gambar anak yang diperbesar ke bagian tubuh yang disebut). Halamannya dimuat terpisah (`lazy`) supaya beranda tidak bertambah berat; selama dimuat tampil kerangka (skeleton) yang bentuknya sama dengan halamannya (`src/Kerangka.jsx`). Kartu besar kategori hewan, kendaraan, dan benda di rumah memakai model 3D yang bergerak (`src/three/Model3D.jsx`, resep tiap kata di `src/three/model/`, model paket Kenney dan Quaternius di `public/model/`; sumbernya di `public/kata/SUMBER.md`). Planet, bulan, dan bintang memakai `src/three/Planet3D.jsx`; 31 benda angkasa (asteroid, sabuk asteroid, Alfa Centauri, bendera di Bulan, aurora, bintang jatuh, meteorit, meteor, komet, nebula, galaksi, Bima Sakti, Andromeda, lubang hitam, satelit, stasiun luar angkasa, parabola, observatorium, astronot, modul pendarat, piring terbang, roket, pesawat ulang-alik, teleskop, wahana antariksa, penjelajah Mars, planet bercincin, Saturnus, Uranus, bulan purnama, bulan sabit) punya adegan 3D sendiri di `src/three/model/angkasa.js`, semuanya dibuat dengan kode. Semua gambar kategori luar angkasa (kartu Kenalan dan pilihan Cari) memakai latar langit gelap berbintang (`.mf-angkasa` di `mf.css`), bukan warna acak.
- **Bito 3D** (`three/Bito3D.jsx`). Dipakai Gerakan andalan dan Pengulangan; gerakan di `MOVES` (tepuk, hentak, lompat, putar, lambai, goyang, jongkok, maju) dengan debu, bintang tepuk, dan guncangan kamera. Kalau WebGL tidak ada, kembali ke Bito 2D.
- **PWA.** Service worker hanya didaftarkan di build produksi. Daftar file yang di-cache (kode, suara, musik, sfx, cuplikan) dibuat saat build oleh plugin `sw-assets` di `vite.config.js`. Kalau mengubah `public/sw.js` secara berarti, naikkan `CACHE` (`cfd-v2`) di dalamnya. Pemasangan butuh HTTPS saat di-deploy.
  - Android Chrome: tombol Install.
  - iOS Safari: Bagikan, lalu Tambah ke Layar Utama.
