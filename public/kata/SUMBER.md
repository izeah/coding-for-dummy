# Sumber aset Kenal kata

| Aset | Folder | Sumber | Lisensi |
|---|---|---|---|
| Gambar 3D kata yang punya emoji (292 file `.webp`) | `public/kata/gambar/` | [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) 3D dari Microsoft, diambil dari paket npm `@lobehub/fluent-emoji-3d@1.1.0`, disalin oleh `scripts/kata-gambar.mjs` | MIT |
| Gambar benda angkasa, warna, buah dan kendaraan tanpa emoji, dan anak untuk anggota tubuh | `src/kata/Angkasa.jsx`, `Warna.jsx`, `Buah.jsx`, `Kendaraan.jsx`, `Tubuh.jsx` | Digambar sendiri sebagai SVG di kode | sama dengan repo ini |
| Rekaman suara 700 kata, 1.400 klip (`<kategori>-<nama>.mp3` untuk kenalan, `<kategori>-<nama>-mana.mp3` untuk soal Cari) | `public/kata/suara/` | ElevenLabs, suara **Lunetta** (voice ID `uQyqjJGSy9EJK7ZcWe4B`), model Eleven v4, dibuat di flow ElevenLabs `CAgJT4DPwnZS3F2oAj0w` milik akun pemilik repo | Hasil generate akun berbayar ElevenLabs (boleh dipakai komersial sesuai syarat ElevenLabs) |
| Rekaman asli hewan (5 hewan) | `public/kata/suara-hewan/` | Wikimedia Commons, rincian di bawah. Selalu diputar lebih dulu. | per file, di bawah |
| Efek suara hewan buatan AI, cadangan (45 hewan) | `public/kata/suara-hewan-ai/` | ElevenLabs, rincian di bawah. Hanya diputar kalau rekaman asli hewan itu belum ada di `public/kata/suara-hewan/`. | syarat ElevenLabs |

## Suara asli hewan yang terpasang (5 file, rekaman sungguhan)

| File | Sumber (Wikimedia Commons) | Pembuat | Lisensi |
|---|---|---|---|
| `anjing.mp3` | [Dog barking.webm](https://commons.wikimedia.org/wiki/File:Dog_barking.webm) | User:Dr. Nono YesMaybe | CC BY-SA 4.0 |
| `kucing.mp3` | [Meow of a Siamese cat - freemaster2.wav](https://commons.wikimedia.org/wiki/File:Meow_of_a_Siamese_cat_-_freemaster2.wav) | freemaster2 | CC0 |
| `tikus.mp3` | [Mouse voice.flac](https://commons.wikimedia.org/wiki/File:Mouse_voice.flac) | Yosef Ben Melamed | CC BY-SA 4.0 |
| `rubah.mp3` | [Vulpes vulpes, at Henclová, Slovakia XC108315.mp3](https://commons.wikimedia.org/wiki/File:Vulpes_vulpes,_at_Henclov%C3%A1,_Slovakia_XC108315.mp3) | Alexander Kurthy | CC BY-SA 4.0 |
| `beruang.mp3` | [Yellowstone sound library - Grizzly Bears Roar - 001.mp3](https://commons.wikimedia.org/wiki/File:Yellowstone_sound_library_-_Grizzly_Bears_Roar_-_001.mp3) | NPS & MSU Acoustic Atlas / Jennifer Jerrett | Public domain |

File berlisensi CC BY-SA tetap berlisensi CC BY-SA setelah dipotong; atribusinya ada di tabel ini.

## Efek suara hewan buatan AI, cadangan (45 file di `public/kata/suara-hewan-ai/`)

**Bukan rekaman hewan sungguhan.** 45 file ini dibuat dengan AI di ElevenLabs, model efek suara `eleven_text_to_sound_v3`, flow ElevenLabs `CAgJT4DPwnZS3F2oAj0w` milik akun pemilik repo, satu generasi per hewan dari deskripsi teks pendek berbahasa Inggris (mis. "Domestic cow mooing once, long low moo, close-mic, farm"). Dipakai sebagai cadangan karena Wikimedia Commons menolak unduhan (HTTP 429, terlalu banyak permintaan) dari alamat cloud tempat fitur ini dibuat. Lisensi: hasil generate akun berbayar ElevenLabs (boleh dipakai komersial sesuai syarat ElevenLabs).

File: `sapi`, `babi`, `koala`, `harimau`, `singa`, `katak`, `monyet`, `ayam`, `penguin`, `burung`, `anak-ayam`, `bebek`, `elang`, `burung-hantu`, `serigala`, `babi-hutan`, `kuda`, `lebah`, `nyamuk`, `jangkrik`, `ular`, `lumba-lumba`, `paus`, `buaya`, `macan-tutul`, `zebra`, `gorila`, `gajah`, `kuda-nil`, `unta`, `kerbau`, `domba`, `kambing`, `rusa`, `ayam-jago`, `kalkun`, `merak`, `burung-beo`, `angsa`, `merpati`, `soang`, `keledai`, `anjing-laut`, `lalat`, `gagak` (semua `.mp3`).

Untuk memakai rekaman asli, taruh file bernama sama di `public/kata/suara-hewan/` (cadangannya boleh dibiarkan) lalu tambahkan barisnya ke tabel "Suara asli hewan yang terpasang".

## Mengganti suara hewan

Nama file mengikuti kunci `suara` di `src/kata/hewan.js` (50 hewan, mis. `kucing.mp3`, `ayam-jago.mp3`). Setelah nama hewan disebut, game memutar `public/kata/suara-hewan/<kunci>.mp3` (rekaman asli); kalau belum ada, `public/kata/suara-hewan-ai/<kunci>.mp3` (cadangan AI). Tambah file lalu build ulang, dan catat sumber serta lisensinya di sini. Potongan 3 detik terbaik dan penyamaan volume: jendela 3 detik dengan energi terbesar, fade masuk 0,05 dtk dan keluar 0,3 dtk, `loudnorm=I=-18:TP=-2:LRA=11`, mono 44,1 kHz, 64 kbps.

## Membuat ulang rekaman kata

Teks tiap klip berasal dari `kalimat()`, `bunyi()` dan `tanya()` di `src/kata/index.js`. Klip dibuat per 50 kalimat dengan pemisah `[long pause]` dan awalan `[excited]`, lalu dipotong per kalimat (titik potong dipilih dari jeda hening yang paling cocok dengan panjang teks), hening di awal dan akhir dibuang, dan volumenya disamakan:

```bash
ffmpeg -ss <mulai> -to <selesai> -i potongan.mp3 -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,loudnorm=I=-16:TP=-1.5:LRA=11" -ar 44100 -ac 1 -b:a 48k public/kata/suara/<nama>.mp3
```

Nama file = nama kata huruf kecil, tanda baca jadi `-` (`slug()` di `src/kata/util.js`). Kata yang belum punya rekaman tetap bersuara lewat suara bawaan perangkat.
