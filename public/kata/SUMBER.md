# Sumber aset Kenal kata

| Aset | Folder | Sumber | Lisensi |
|---|---|---|---|
| Gambar 3D kata yang punya emoji (292 file `.webp`) | `public/kata/gambar/` | [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) 3D dari Microsoft, diambil dari paket npm `@lobehub/fluent-emoji-3d@1.1.0`, disalin oleh `scripts/kata-gambar.mjs` | MIT |
| Gambar benda angkasa, warna, buah dan kendaraan tanpa emoji, dan anak untuk anggota tubuh | `src/kata/Angkasa.jsx`, `Warna.jsx`, `Buah.jsx`, `Kendaraan.jsx`, `Tubuh.jsx` | Digambar sendiri sebagai SVG di kode | sama dengan repo ini |
| Rekaman suara 700 kata, 1.400 klip (`<kategori>-<nama>.mp3` untuk kenalan, `<kategori>-<nama>-mana.mp3` untuk soal Cari) | `public/kata/suara/` | ElevenLabs, suara **Lunetta** (voice ID `uQyqjJGSy9EJK7ZcWe4B`), model Eleven v4, dibuat di flow ElevenLabs `CAgJT4DPwnZS3F2oAj0w` milik akun pemilik repo | Hasil generate akun berbayar ElevenLabs (boleh dipakai komersial sesuai syarat ElevenLabs) |
| Suara asli hewan | `public/kata/suara-hewan/` | **Belum ada.** Rencananya dari Wikimedia Commons (lisensi bebas), tapi aksesnya diblokir di lingkungan tempat fitur ini dibuat. Sampai file ada, game mengucapkan tiruan bunyinya ("Kucing bunyinya, meong!") dengan suara Lunetta. | – |

## Menambah suara asli hewan

Taruh file MP3 bernama sesuai kunci `suara` di `src/kata/hewan.js` (50 hewan, mis. `kucing.mp3`, `ayam-jago.mp3`) di `public/kata/suara-hewan/`, lalu build ulang. Game otomatis memutarnya setelah nama hewan disebut. Catat sumber dan lisensi tiap file di tabel ini.

## Membuat ulang rekaman kata

Teks tiap klip berasal dari `kalimat()`, `bunyi()` dan `tanya()` di `src/kata/index.js`. Klip dibuat per 50 kalimat dengan pemisah `[long pause]` dan awalan `[excited]`, lalu dipotong per kalimat (titik potong dipilih dari jeda hening yang paling cocok dengan panjang teks), hening di awal dan akhir dibuang, dan volumenya disamakan:

```bash
ffmpeg -ss <mulai> -to <selesai> -i potongan.mp3 -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,loudnorm=I=-16:TP=-1.5:LRA=11" -ar 44100 -ac 1 -b:a 48k public/kata/suara/<nama>.mp3
```

Nama file = nama kata huruf kecil, tanda baca jadi `-` (`slug()` di `src/kata/util.js`). Kata yang belum punya rekaman tetap bersuara lewat suara bawaan perangkat.
