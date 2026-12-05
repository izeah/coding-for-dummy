# coding for dummy

Aplikasi web untuk mengenalkan angka dan dasar-dasar coding ke anak usia 0–5 tahun. Semua permainan bersuara (rekaman ElevenLabs), tidak perlu bisa baca, dan bisa dipasang di HP sebagai aplikasi (PWA) yang jalan tanpa internet.

## Isi

| Bagian | Usia | Keterangan |
|---|---|---|
| Mode bayi (`#/bayi`) | di bawah 2 tahun | Ketuk angka dan benda, tidak ada salah atau benar |
| Belajar angka (`#/belajar`) | 2–5 tahun | Kenalan angka 1–10 sambil menghitung benda |
| Permainan (`#/main`) | 2–5 tahun | 10 permainan, tiap satu mengenalkan satu konsep coding |

Permainan: Tebak angka, Kelompokkan (data), Urutan & pola, Robot Bito (perintah), Kalau… maka… (kondisi), Pengulangan (loop), Perbaiki program (debugging), Gerakan andalan (fungsi), Kotak ajaib (variabel), Urutkan (sorting).

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # hasil di dist/
npm run preview    # coba build produksi di http://localhost:4173
```

Stack: React 19, Vite, Tailwind CSS 4, framer-motion. Routing memakai hash (`#/kelompok`), jadi bisa di-host statis di mana saja.

## Struktur

```
src/
  App.jsx        router hash + navigasi
  ui.jsx         bagian bersama: suara (say, sound), GameShell, bintang, Bito
  mf.css, mf.js  design system dan langit berbintang
  pages/         satu file per halaman / permainan
public/
  suara/         109 rekaman MP3 (daftar dan naskah: SUARA.md)
  preview/       cuplikan layar tiap game untuk Peta belajar di beranda
  sw.js          service worker (cache offline)
  manifest.webmanifest, icon-*.png, apple-touch-icon.png
suara-cadangan/  take cadangan dan arsip suara lama
```

## Cara kerja yang perlu diketahui

- **Suara.** `say('a', 'b')` memutar rekaman berurutan lewat Web Audio; panggilan baru memotong yang lama. Pindah halaman otomatis menghentikan suara. `GameShell` menunggu pujian selesai diucapkan (`idle()`, maksimal 6 detik) sebelum masuk level berikutnya, jadi suara tidak terpotong. File suara yang belum ada tidak membuat error, hanya tidak bersuara. Cara membuat atau mengganti rekaman ada di [SUARA.md](SUARA.md).
- **Permainan baru.** Pakai `GameShell` dari `ui.jsx` (dua mode, 5 bintang, layar selesai, tombol keluar). Panggil `say(...)` sebelum `onWin()` supaya level berikutnya menunggu suaranya.
- **Peta belajar di beranda** (`Peta` di `pages/Home.jsx`). Di layar lebar, cuplikan menempel di kiri dan item aktif dihitung dari progres scroll. Di layar sempit tiap item membawa cuplikannya sendiri. Cuplikan di `public/preview/01.jpg`–`10.jpg` adalah screenshot game asli, jadi ambil ulang kalau tampilan game berubah.
- **PWA.** Service worker hanya didaftarkan di build produksi. Daftar file yang di-cache (kode, suara, cuplikan) dibuat saat build oleh plugin `sw-assets` di `vite.config.js`. Kalau mengubah `public/sw.js` secara berarti, naikkan `CACHE` (`cfd-v1`) di dalamnya. Pemasangan butuh HTTPS saat di-deploy.
  - Android Chrome: tombol Install.
  - iOS Safari: Bagikan, lalu Tambah ke Layar Utama.
