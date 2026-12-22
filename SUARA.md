# Panduan suara

Semua suara di aplikasi diputar dari file MP3 di `public/suara/`. Ada **329 file**, semuanya sudah terpasang (termasuk bagian 15–18: Sortir mainan, Mandi Bito, Bikin kue, Tangram). Selain itu ada **17 trek musik latar** (bagian 20, `public/musik/`) dan **30 efek suara** (bagian 21, `public/sfx/`), semuanya sudah terpasang. Semuanya dibuat dengan ElevenLabs (flow `0mnDkRkk3sJ94fA4PwWC`), satu take per klip dan belum diaudisi telinga manusia; kalau ada yang kurang pas, minta generate ulang. Nama file harus **persis** seperti di tabel (huruf kecil, pakai tanda `-`), karena kode memanggil file berdasarkan namanya.

Pakai **satu suara yang sama untuk semua file**, supaya si kecil tidak bingung mendengar "satu" dan "empat" dengan suara berbeda.

**Status sekarang:** 109 file pertama sudah dibuat dengan **ElevenLabs** memakai suara anak **Lunetta** (bagian A); 47 file bagian 15–18 (Sortir mainan, Mandi Bito, Bikin kue, Tangram) juga sudah dibuat dengan suara yang sama (satu take). 8 suara bahan dan hiasan kue yang baru (`kue-pengembang`, `kue-vanili`, `kue-coklat`, `kue-garam`, `kue-beri`, `kue-kiwi`, `kue-permen`, `kue-urut`) dibuat dengan suara, model, dan pasca-proses yang sama di flow `CAgJT4DPwnZS3F2oAj0w` (satu take). Semua hasil generate juga tersimpan di flow [coding for dummy · suara anak (Lunetta)](https://elevenlabs.io/app/flows/TRteCkGFJytlEwVIp5Z1) di akun ElevenLabs-mu. Tiap kalimat dibuat 2 take; yang terpasang di aplikasi adalah take pertama.

---

## A. ElevenLabs (dipakai sekarang)

| Pengaturan | Nilai |
|---|---|
| Voice | **Lunetta - Friendly, Calm and Breathy** (Voice Library, bahasa Indonesia, terdengar seperti anak kecil). Voice ID `uQyqjJGSy9EJK7ZcWe4B` |
| Model | **Eleven v4** |
| Teks | Tag ElevenLabs kelompoknya + kolom Teks. Contoh: `[excited] Satu!` |
| Pasca-proses | Hening di awal dan akhir dibuang, volume disamakan (perintah ffmpeg di bagian bawah) |

**Mau menukar satu file dengan take kedua?** Buka flow ElevenLabs di atas, dengarkan take kedua kalimat itu, unduh, lalu jalankan perintah ffmpeg di bagian bawah dengan nama file yang sama. Take kedua untuk angka 1–8 juga sudah ada di `suara-cadangan/`.

**Arsip:** versi suara dewasa "Bito" (voice ID `B7NUbXWJ3TWS3nLWGtgW`) untuk angka 1–3 disimpan di `suara-cadangan/bito-dewasa/`.

---

## B. Google AI Studio (alternatif)

1. Buka **https://aistudio.google.com/generate-speech**.
2. Pengaturan:

   | Pengaturan | Nilai |
   |---|---|
   | Model | **Gemini 3.8 Flash TTS** |
   | Mode | Single speaker |
   | Voice | **Leda** (Youthful). Kalau kurang cocok, coba **Achird** (Friendly) atau **Sulafat** (Warm). |

3. Untuk tiap file:
   - **Text:** salin kolom **Teks** dari tabel, persis apa adanya.
   - **Style:** salin style kelompoknya (tertulis di atas tiap tabel). Pakai string yang **sama persis** untuk semua baris dalam satu kelompok, supaya nadanya seragam.
4. Unduh hasilnya (formatnya WAV), lalu **kirim ke sini**. Paling gampang kalau nama filenya sudah sesuai kolom **File** (misalnya `angka-4.wav`). Kalau belum, sebutkan saja itu file yang mana. Nanti aku ubah ke MP3, buang jeda hening di awal dan akhir, samakan volumenya, lalu taruh di `public/suara/`.

**Tips**
- Jangan menulis arahan gaya di kolom Text (misalnya "katakan dengan ceria:"), karena akan ikut dibaca. Arahan gaya cukup di kolom Style.
- Suara tawa dan jeda ditulis di dalam teks dengan kurung sudut berbahasa Inggris, misalnya `<laugh>` atau `<short pause>`. Di naskah ini hanya `hore` yang memakainya.
- Kalau mau suara yang lebih khas, pakai fitur **Voice design** di halaman yang sama, lalu pakai suara hasilnya untuk semua 79 file supaya seragam.

---

## Naskah lengkap

### 1. Angka (10 file)

Dipakai di semua mode: diketuk di beranda, mode bayi, saat menghitung benda satu per satu, dan tombol "Dengar lagi".

- **Style AI Studio:** `cheerful and excited, very clear`
- **Tag ElevenLabs:** `[excited]`

| File | Teks |
|---|---|
| `angka-1` | Satu! |
| `angka-2` | Dua! |
| `angka-3` | Tiga! |
| `angka-4` | Empat! |
| `angka-5` | Lima! |
| `angka-6` | Enam! |
| `angka-7` | Tujuh! |
| `angka-8` | Delapan! |
| `angka-9` | Sembilan! |
| `angka-10` | Sepuluh! |

### 2. Selesai menghitung (10 file)

Diputar setelah benda terakhir diketuk di halaman belajar, tepat sesudah suara angkanya.

- **Style AI Studio:** `happy and proud, warm`
- **Tag ElevenLabs:** `[happy]`

| File | Teks |
|---|---|
| `selesai-1` | Hebat! Ada satu bulan! |
| `selesai-2` | Hebat! Ada dua anak ayam! |
| `selesai-3` | Hebat! Ada tiga apel! |
| `selesai-4` | Hebat! Ada empat mobil! |
| `selesai-5` | Hebat! Ada lima balon! |
| `selesai-6` | Hebat! Ada enam ikan! |
| `selesai-7` | Hebat! Ada tujuh bunga! |
| `selesai-8` | Hebat! Ada delapan kupu-kupu! |
| `selesai-9` | Hebat! Ada sembilan stroberi! |
| `selesai-10` | Hebat! Ada sepuluh bintang! |

### 3. Soal "cari angka" (10 file)

Diputar di kuis tebak angka untuk soal "Mana angka …?".

- **Style AI Studio:** `curious and playful, speaking slowly`
- **Tag ElevenLabs:** `[curious] [slowly]`

| File | Teks |
|---|---|
| `cari-1` | Mana angka satu? |
| `cari-2` | Mana angka dua? |
| `cari-3` | Mana angka tiga? |
| `cari-4` | Mana angka empat? |
| `cari-5` | Mana angka lima? |
| `cari-6` | Mana angka enam? |
| `cari-7` | Mana angka tujuh? |
| `cari-8` | Mana angka delapan? |
| `cari-9` | Mana angka sembilan? |
| `cari-10` | Mana angka sepuluh? |

### 4. Soal "ada berapa" (10 file)

Diputar di kuis untuk soal hitung benda. Nomor file = nomor bendanya, bukan jawabannya.

- **Style AI Studio:** `curious and playful, speaking slowly` (sama dengan kelompok 3)
- **Tag ElevenLabs:** `[curious] [slowly]`

| File | Teks |
|---|---|
| `berapa-1` | Ada berapa bulan? Coba hitung! |
| `berapa-2` | Ada berapa anak ayam? Coba hitung! |
| `berapa-3` | Ada berapa apel? Coba hitung! |
| `berapa-4` | Ada berapa mobil? Coba hitung! |
| `berapa-5` | Ada berapa balon? Coba hitung! |
| `berapa-6` | Ada berapa ikan? Coba hitung! |
| `berapa-7` | Ada berapa bunga? Coba hitung! |
| `berapa-8` | Ada berapa kupu-kupu? Coba hitung! |
| `berapa-9` | Ada berapa stroberi? Coba hitung! |
| `berapa-10` | Ada berapa bintang? Coba hitung! |

### 5. Pujian & sapaan (7 file)

Variasi pujian diputar acak supaya anak tidak bosan mendengar kalimat yang sama. Tiap baris punya gaya sendiri.

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `benar-1` | Hebat! | `excited and proud` | `[excited] Hebat!` | jawaban kuis benar |
| `benar-2` | Pintar sekali! | `excited and proud` | `[excited] Pintar sekali!` | jawaban kuis benar |
| `benar-3` | Betul! Kamu keren! | `excited and proud` | `[happy] Betul! Kamu keren!` | jawaban kuis benar |
| `salah-1` | Hmm... belum tepat. Coba lagi, ya! | `warm and gentle, encouraging` | `[warmly] Hmm... belum tepat. Coba lagi, ya!` | jawaban kuis salah |
| `salah-2` | Nggak apa-apa. Ayo, coba sekali lagi! | `warm and gentle, encouraging` | `[softly] Nggak apa-apa. Ayo, coba sekali lagi!` | jawaban kuis salah |
| `hore` | Hore! `<laugh>` Kamu hebat sekali! Lima bintang buat kamu! | `very excited and joyful` | `[excited] Hore! [laughs] Kamu hebat sekali! Lima bintang buat kamu!` | dapat 5 bintang |
| `halo` | Halo! Aku Bito. Ayo kita hitung bareng! | `happy and friendly` | `[happy] Halo! Aku Bito. [excited] Ayo kita hitung bareng!` | Bito diketuk di beranda |

Kalimat untuk jawaban salah sengaja bernada lembut, bukan kecewa. Anak sekecil ini lebih semangat mencoba lagi kalau tidak merasa dimarahi.

---

### 6. Urutan & pola (2 file)

Diputar di halaman Urutan & pola (`#/pola`) tiap ronde dimulai. Suara lain di halaman itu memakai ulang file yang sudah ada: angka, `benar-*`, `salah-*`, dan `hore`.

- **Style AI Studio:** `curious and playful, speaking slowly`
- **Tag ElevenLabs:** `[curious] [slowly]`

| File | Teks |
|---|---|
| `urutan-mulai` | Ketuk angkanya berurutan, ya. Mulai dari satu! |
| `pola-tanya` | Lihat polanya. Apa yang selanjutnya? |

---

### 7. Robot Bito / perintah sederhana (8 file)

Diputar di halaman Robot Bito (`#/robot`). Kata arah juga diucapkan tiap kali panah diketuk atau dijalankan, supaya si kecil hafal arahnya. Jawaban benar dan layar akhir memakai ulang `benar-*` dan `hore`.

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `robot-gerak` | Ayo bantu Bito! Ketuk panahnya, ya. | `excited, then speaking slowly` | `[excited] Ayo bantu Bito! [slowly] Ketuk panahnya, ya.` | ronde "Gerakkan Bito" dimulai |
| `robot-susun` | Susun panahnya dulu, lalu tekan tombol jalan! | `curious and playful, speaking slowly` | `[curious] [slowly] Susun panahnya dulu, lalu tekan tombol jalan!` | ronde "Susun perintah" dimulai |
| `arah-atas` | Atas! | `cheerful and excited, very clear` | `[excited] Atas!` | panah atas |
| `arah-bawah` | Bawah! | `cheerful and excited, very clear` | `[excited] Bawah!` | panah bawah |
| `arah-kiri` | Kiri! | `cheerful and excited, very clear` | `[excited] Kiri!` | panah kiri |
| `arah-kanan` | Kanan! | `cheerful and excited, very clear` | `[excited] Kanan!` | panah kanan |
| `robot-nabrak` | Ups! Nggak bisa lewat situ. | `surprised, then soft` | `[surprised] Ups! [softly] Nggak bisa lewat situ.` | Bito kena batu atau pinggir papan |
| `robot-belum` | Belum sampai. Coba tambah panahnya, ya! | `warm and gentle, encouraging` | `[warmly] Belum sampai. Coba tambah panahnya, ya!` | program selesai tapi Bito belum sampai |

---

### 8. Kelompokkan (8 file)

Diputar di halaman Kelompokkan (`#/kelompok`). Nama keranjang diucapkan tiap kali benda masuk ke keranjang yang benar, supaya si kecil hafal nama warna dan jenis. Jawaban salah, benar, dan layar akhir memakai ulang `salah-*`, `benar-*`, dan `hore`.

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `kelompok-warna` | Masukkan ke keranjang yang warnanya sama, ya! | `curious and playful, speaking slowly` | `[curious] [slowly] Masukkan ke keranjang yang warnanya sama, ya!` | ronde "Pilah warna" dimulai |
| `kelompok-jenis` | Ini termasuk apa? Masukkan ke keranjang yang cocok, ya! | `curious and playful, speaking slowly` | `[curious] [slowly] Ini termasuk apa? Masukkan ke keranjang yang cocok, ya!` | ronde "Pilah jenis" dimulai |
| `kelompok-merah` | Merah! | `cheerful and excited, very clear` | `[excited] Merah!` | benda masuk keranjang merah |
| `kelompok-kuning` | Kuning! | `cheerful and excited, very clear` | `[excited] Kuning!` | benda masuk keranjang kuning |
| `kelompok-hijau` | Hijau! | `cheerful and excited, very clear` | `[excited] Hijau!` | benda masuk keranjang hijau |
| `kelompok-buah` | Buah! | `cheerful and excited, very clear` | `[excited] Buah!` | benda masuk keranjang buah |
| `kelompok-hewan` | Hewan! | `cheerful and excited, very clear` | `[excited] Hewan!` | benda masuk keranjang hewan |
| `kelompok-kendaraan` | Kendaraan! | `cheerful and excited, very clear` | `[excited] Kendaraan!` | benda masuk keranjang kendaraan |

---

### 9. Kalau… maka… (14 file)

Diputar di halaman Kalau… maka… (`#/kalau`). Kalimatnya sengaja dipotong dua, supaya si kecil yang "melengkapi" aturannya: kondisi diucapkan saat muncul ("Kalau merah…"), aksinya diucapkan setelah ia memilih dengan benar ("Berhenti!"). Kalau salah, kalimat kondisinya diulang. Jawaban benar terakhir dan layar akhir memakai ulang `benar-*` dan `hore`.

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `kalau-lampu` | Kalau lampunya merah, berhenti. Kalau hijau, jalan! | `curious and playful, speaking slowly` | `[curious] [slowly] Kalau lampunya merah, berhenti. Kalau hijau, jalan!` | ronde "Lampu jalan" dimulai. Di ronde 4–5 (ada lampu kuning) disambung `kalau-kuning` + `maka-pelan`, supaya aturan kuning ikut terdengar |
| `kalau-merah` | Kalau merah... | `curious, trailing off` | `[curious] Kalau merah...` | lampu merah menyala |
| `kalau-hijau` | Kalau hijau... | `curious, trailing off` | `[curious] Kalau hijau...` | lampu hijau menyala |
| `kalau-kuning` | Kalau kuning... | `curious, trailing off` | `[curious] Kalau kuning...` | lampu kuning menyala (ronde 4–5), dan saat aturan dibacakan di awal ronde 4–5 |
| `maka-berhenti` | Berhenti! | `cheerful and excited, very clear` | `[excited] Berhenti!` | jawaban benar untuk merah |
| `maka-jalan` | Jalan! | `cheerful and excited, very clear` | `[excited] Jalan!` | jawaban benar untuk hijau |
| `maka-pelan` | Pelan-pelan! | `cheerful and excited, very clear` | `[excited] Pelan-pelan!` | jawaban benar untuk kuning |
| `kalau-cuaca` | Lihat cuacanya, lalu pilih yang cocok, ya! | `curious and playful, speaking slowly` | `[curious] [slowly] Lihat cuacanya, lalu pilih yang cocok, ya!` | ronde "Cuaca" dimulai |
| `kalau-panas` | Kalau panas... | `curious, trailing off` | `[curious] Kalau panas...` | cuaca panas muncul |
| `kalau-hujan` | Kalau hujan... | `curious, trailing off` | `[curious] Kalau hujan...` | cuaca hujan muncul |
| `kalau-malam` | Kalau malam... | `curious, trailing off` | `[curious] Kalau malam...` | malam muncul (ronde 3–5) |
| `maka-topi` | Pakai topi! | `cheerful and excited, very clear` | `[excited] Pakai topi!` | jawaban benar untuk panas |
| `maka-payung` | Pakai payung! | `cheerful and excited, very clear` | `[excited] Pakai payung!` | jawaban benar untuk hujan |
| `maka-tidur` | Waktunya tidur! | `soft and warm` | `[softly] Waktunya tidur!` | jawaban benar untuk malam |

### 10. Pengulangan (7 file)

Angka putaran ("Satu!", "Dua!", …) memakai ulang file `angka-1` sampai `angka-6`, jadi tidak perlu file baru.

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `ulang-joget` | Ayo joget bareng Bito! Ikuti kartunya, ulangi sampai selesai. | `excited, then speaking slowly` | `[excited] Ayo joget bareng Bito! [slowly] Ikuti kartunya, ulangi sampai selesai.` | ronde "Joget Bito" dimulai |
| `ulang-langkah` | Berapa kali Bito harus maju? Pilih angkanya! | `curious and playful, speaking slowly` | `[curious] [slowly] Berapa kali Bito harus maju? Pilih angkanya!` | ronde "Ulangi langkah" dimulai |
| `ulang-kurang` | Belum sampai. Coba angka yang lebih besar, ya! | `warm and gentle, encouraging` | `[warmly] Belum sampai. Coba angka yang lebih besar, ya!` | angka terlalu kecil, Bito berhenti sebelum bendanya |
| `ulang-lebih` | Ups, kelewatan! Coba angka yang lebih kecil, ya. | `surprised, then soft` | `[surprised] Ups, kelewatan! [softly] Coba angka yang lebih kecil, ya.` | angka terlalu besar, Bito melewati bendanya |
| `gerak-tepuk` | Tepuk! | `cheerful and excited, very clear` | `[excited] Tepuk!` | tombol tepuk benar, atau petunjuk saat salah |
| `gerak-hentak` | Hentak! | `cheerful and excited, very clear` | `[excited] Hentak!` | tombol hentak benar, atau petunjuk saat salah |
| `gerak-lompat` | Lompat! | `cheerful and excited, very clear` | `[excited] Lompat!` | tombol lompat benar, atau petunjuk saat salah |

### 11. Perbaiki program (5 file)

Nama arah ("Atas!") dan "Ups! Nggak bisa lewat situ." memakai ulang `arah-*` dan `robot-nabrak`.

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `perbaiki-cari` | Ada satu panah yang salah. Lihat Bito jalan, lalu ketuk panah yang salah! | `curious and playful, speaking slowly` | `[curious] [slowly] Ada satu panah yang salah. Lihat Bito jalan, lalu ketuk panah yang salah!` | ronde "Panah salah" dimulai |
| `perbaiki-hilang` | Ada panah yang hilang. Panah apa yang cocok? | `curious and playful, speaking slowly` | `[curious] [slowly] Ada panah yang hilang. Panah apa yang cocok?` | ronde "Panah hilang" dimulai |
| `perbaiki-ketemu` | Ketemu! Sekarang pilih panah yang benar. | `excited, then speaking slowly` | `[excited] Ketemu! [slowly] Sekarang pilih panah yang benar.` | panah yang salah berhasil ditemukan |
| `perbaiki-bukan` | Bukan yang itu. Bito salah jalan di mana, ya? | `warm and gentle, encouraging` | `[warmly] Bukan yang itu. Bito salah jalan di mana, ya?` | mengetuk panah yang sebenarnya benar |
| `perbaiki-lagi` | Belum sampai. Coba panah yang lain, ya! | `warm and gentle, encouraging` | `[warmly] Belum sampai. Coba panah yang lain, ya!` | panah pengganti salah, Bito tidak sampai |

### 12. Gerakan andalan (2 file)

Nama gerakan memakai ulang `gerak-tepuk`, `gerak-hentak`, `gerak-lompat`.

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `fungsi-ikut` | Ini gerakan andalan Bito! Ikuti programnya, ya. | `excited, then speaking slowly` | `[excited] Ini gerakan andalan Bito! [slowly] Ikuti programnya, ya.` | ronde "Ikuti program" dimulai |
| `fungsi-buat` | Buat gerakan andalanmu sendiri, lalu tekan tombol joget! | `excited, then speaking slowly` | `[excited] Buat gerakan andalanmu sendiri, [slowly] lalu tekan tombol joget!` | ronde "Buat andalanmu" dimulai |

### 13. Kotak ajaib (4 file)

Nilai kotak memakai ulang `angka-1` sampai `angka-9`.

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `kotak-berapa` | Sekarang isi kotaknya ada berapa? | `curious and playful, speaking slowly` | `[curious] [slowly] Sekarang isi kotaknya ada berapa?` | program selesai jalan, anak menebak isinya |
| `kotak-jadikan` | Buat isi kotaknya jadi… | `curious and playful, speaking slowly` | `[curious] [slowly] Buat isi kotaknya jadi...` | ronde "Ubah isinya" dimulai, disusul angka tujuannya |
| `kotak-tambah` | Tambah satu! | `cheerful and excited, very clear` | `[excited] Tambah satu!` | baris program "tambah 1" dijalankan |
| `kotak-ambil` | Ambil satu! | `cheerful and excited, very clear` | `[excited] Ambil satu!` | baris program "ambil 1" dijalankan |

### 14. Urutkan (5 file)

Saat menara diketuk, tingginya dibacakan dengan `angka-*`.

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `urut-tukar` | Urutkan dari yang paling kecil sampai paling besar. Ketuk dua yang mau ditukar! | `curious and playful, speaking slowly` | `[curious] [slowly] Urutkan dari yang paling kecil sampai paling besar. Ketuk dua yang mau ditukar!` | ronde "Tukar sendiri" dimulai |
| `urut-banding` | Bandingkan dua menara ini. Kalau yang kiri lebih besar, tukar! | `curious and playful, speaking slowly` | `[curious] [slowly] Bandingkan dua menara ini. Kalau yang kiri lebih besar, tukar!` | ronde "Bandingkan" dimulai |
| `urut-tukar-ya` | Tukar! | `cheerful and excited, very clear` | `[excited] Tukar!` | jawaban "Tukar" benar |
| `urut-biarkan` | Biarkan! | `happy and bright` | `[happy] Biarkan!` | jawaban "Biarkan" benar |
| `urut-besar-kanan` | Yang besar pindah ke kanan, ya. | `warm and gentle, encouraging` | `[warmly] Yang besar pindah ke kanan, ya.` | jawaban salah di mode Bandingkan |

### 15. Sortir mainan (8 file)

Diputar di halaman Sortir mainan (`#/sortir`). Nama warna memakai ulang `kelompok-merah`, `kelompok-kuning`, `kelompok-hijau`; pujian, jawaban salah, dan layar akhir memakai ulang `benar-*`, `salah-*`, dan `hore`. Urutan suara saat benda masuk kotak: nama kotak (warna atau jenis), lalu `sortir-ganti-*` kalau aturan berganti, lalu nama benda berikutnya. Nama benda juga diucapkan saat benda muncul di ban.

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `sortir-warna` | Masukkan mainannya ke kotak yang warnanya sama, ya! | `curious and playful, speaking slowly` | `[curious] [slowly] Masukkan mainannya ke kotak yang warnanya sama, ya!` | ronde "Sortir warna" dimulai (disambung nama benda pertama) |
| `mainan-masuk-mana` | Mainan ini masuk ke mana? | `curious and playful, speaking slowly` | `[curious] Mainan ini masuk ke mana?` | awal tiap ronde (sesudah penjelasan aturan di ronde pertama), dan diulang kalau anak diam lebih dari 5 detik saat benda baru muncul |
| `sortir-aturan` | Lihat tanda di kotaknya, lalu masukkan mainannya. Hati-hati, aturannya bisa berganti! | `curious and playful, speaking slowly` | `[curious] [slowly] Lihat tanda di kotaknya, lalu masukkan mainannya. [excited] Hati-hati, aturannya bisa berganti!` | ronde "Aturan berubah" dimulai (disambung nama benda pertama) |
| `sortir-ganti-warna` | Aturan baru! Sekarang lihat warnanya. | `excited, then speaking slowly` | `[excited] Aturan baru! [slowly] Sekarang lihat warnanya.` | aturan berganti dari jenis ke warna |
| `sortir-ganti-jenis` | Aturan baru! Sekarang lihat jenis mainannya. | `excited, then speaking slowly` | `[excited] Aturan baru! [slowly] Sekarang lihat jenis mainannya.` | aturan berganti dari warna ke jenis |
| `sortir-bola` | Bola! | `cheerful and excited, very clear` | `[excited] Bola!` | bola muncul di ban, dan saat masuk kotak bola (aturan jenis) |
| `sortir-balok` | Balok! | `cheerful and excited, very clear` | `[excited] Balok!` | balok muncul di ban, dan saat masuk kotak balok (aturan jenis) |
| `sortir-beruang` | Boneka beruang! | `cheerful and excited, very clear` | `[excited] Boneka beruang!` | beruang muncul di ban, dan saat masuk kotak beruang (aturan jenis) |

### 16. Mandi Bito (18 file)

Diputar di halaman Mandi Bito (`#/mandi`). Nama alat diucapkan saat alat itu jadi giliran berikutnya (mode "Ikuti urutan") atau saat alat dipakai dengan benar (mode "Susun sendiri"). Jawaban salah memakai ulang `salah-*`, pujian dan layar akhir memakai ulang `benar-*` dan `hore`. Urutan suara tiap langkah: mode Ikuti, nama alat berikutnya; mode Susun, nama alat yang baru dipakai lalu `benar-*`. Di langkah terakhir: nama alat, lalu `mandi-bersih` saja (tanpa pujian dan tanpa layar perbandingan), lalu langsung lanjut ke level berikutnya. Sejak revisi Desember 21 ada 13 langkah (8 alat baru: buka baju, cuci muka, sampo, gayung, handuk, bedak, baju, sisir) dan 100 urutan acak; di level 4–5 ada satu alat pengecoh, dan kalau alat itu dipilih terdengar `mandi-bukan`. 9 klip baru dibuat 21 Desember 2026 dengan suara Lunetta, model `eleven_v4`, flow `CAgJT4DPwnZS3F2oAj0w` (satu take).

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `mandi-ikuti` | Ayo mandikan Bito! Ikuti alat yang menyala, ya. | `excited, then speaking slowly` | `[excited] Ayo mandikan Bito! [slowly] Ikuti alat yang menyala, ya.` | ronde "Ikuti urutan" dimulai (disambung nama alat pertama) |
| `mandi-susun` | Alat mana yang dipakai duluan? Pilih satu per satu, ya! | `curious and playful, speaking slowly` | `[curious] [slowly] Alat mana yang dipakai duluan? Pilih satu per satu, ya!` | ronde "Susun sendiri" dimulai |
| `mandi-petunjuk` | Lihat Bito dulu. Apa yang belum? | `warm and gentle, encouraging` | `[warmly] Lihat Bito dulu. Apa yang belum?` | salah pilih alat di mode "Susun sendiri" (sesudah `salah-*`) |
| `mandi-sikat` | Sikat gigi! | `cheerful and excited, very clear` | `[excited] Sikat gigi!` | alat sikat gigi (giliran berikutnya atau dipakai) |
| `mandi-kumur` | Berkumur! | `cheerful and excited, very clear` | `[excited] Berkumur!` | alat gelas kumur |
| `mandi-sabun` | Pakai sabun! | `cheerful and excited, very clear` | `[excited] Pakai sabun!` | alat spons sabun |
| `mandi-bilas` | Bilas pakai shower! | `cheerful and excited, very clear` | `[excited] Bilas pakai shower!` | alat shower |
| `mandi-kering` | Keringkan rambut! | `cheerful and excited, very clear` | `[excited] Keringkan rambut!` | alat pengering rambut |
| `mandi-buka` | Buka baju dulu! | `cheerful and excited, very clear` | `[excited] Buka baju dulu!` | alat keranjang baju (buka baju kotor) |
| `mandi-muka` | Cuci muka! | `cheerful and excited, very clear` | `[excited] Cuci muka!` | alat waslap cuci muka |
| `mandi-sampo` | Keramas pakai sampo! | `cheerful and excited, very clear` | `[excited] Keramas pakai sampo!` | alat botol sampo |
| `mandi-gayung` | Bilas rambut pakai gayung! | `cheerful and excited, very clear` | `[excited] Bilas rambut pakai gayung!` | alat gayung |
| `mandi-handuk` | Keringkan badan pakai handuk! | `cheerful and excited, very clear` | `[excited] Keringkan badan pakai handuk!` | alat handuk |
| `mandi-bedak` | Pakai bedak! | `cheerful and excited, very clear` | `[excited] Pakai bedak!` | alat bedak bayi |
| `mandi-baju` | Pakai baju bersih! | `cheerful and excited, very clear` | `[excited] Pakai baju bersih!` | alat kaos bersih |
| `mandi-sisir` | Sisir rambut! | `cheerful and excited, very clear` | `[excited] Sisir rambut!` | alat sisir |
| `mandi-bukan` | Yang itu nggak dipakai sekarang. | `warm and gentle, encouraging` | `[warmly] Yang itu nggak dipakai sekarang.` | alat pengecoh dipilih (level 4–5) |
| `mandi-bersih` | Bito sudah bersih dan wangi! | `happy and proud, warm` | `[happy] Bito sudah bersih dan wangi!` | langkah terakhir selesai, lalu lanjut ke level berikutnya |

### 17. Bikin kue (161 file)

Diputar di halaman Bikin kue (`#/kue`). Hitungan takaran bahan, hitungan ketukan aduk, dan hitungan hiasan memakai ulang `angka-1` sampai `angka-3`. Jawaban salah memakai ulang `salah-*`, pujian dan layar akhir memakai ulang `benar-*` dan `hore`. Urutan suara saat bahan dimasukkan: ketukan pertama untuk satu bahan, nama bahan lalu `angka-1`; ketukan berikutnya, `angka-2`, `angka-3`. Hiasan sama: ketukan pertama nama hiasan lalu `angka-1`. Di akhir resep cukup `kue-jadi` (tanpa `benar-*`).

Revisi Desember: 100 resep kue sungguhan dan 36 bahan baru (data di `src/pages/kueData.js`). 136 klip baru dibuat dengan ElevenLabs suara Lunetta (`eleven_v4`, flow `CAgJT4DPwnZS3F2oAj0w`, satu take, pasca-proses sama): nama tiap bahan baru (`kue-<bahan>`) dan ajakan tiap kue (`kue-resep-<kue>`, "Ayo bikin …!"). Ronde "Ikuti resep" kini dibuka dengan `kue-resep-<kue>` lalu `kue-urut` (menggantikan `kue-resep`). Nama asing ditulis seperti diucapkan: madeleine → "madlen", chiffon → "sifon", klappertaart → "klapertart". Bahan stroberi memakai ulang `kue-stroberi`.

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `kue-resep` | Ayo bikin kue! Ikuti kartu resepnya, ya. | `excited, then speaking slowly` | `[excited] Ayo bikin kue! [slowly] Ikuti kartu resepnya, ya.` | ronde "Ikuti resep" dimulai |
| `kue-hias` | Ayo hias kuenya sesuka hatimu! | `excited` | `[excited] Ayo hias kuenya sesuka hatimu!` (dibuat ulang tanpa `[slowly]`: versi lama tersendat di "sesuka hatimu") | ronde "Hias bebas" dimulai, dan saat tombol "Sudah jadi" diketuk sebelum ada hiasan |
| `kue-tepung` | Tepung! | `cheerful and excited, very clear` | `[excited] Tepung!` | tepung dimasukkan pertama kali ke mangkuk |
| `kue-mentega` | Mentega! | `cheerful and excited, very clear` | `[excited] Mentega!` | mentega dimasukkan pertama kali |
| `kue-susu` | Susu! | `cheerful and excited, very clear` | `[excited] Susu!` | susu dimasukkan pertama kali |
| `kue-gula` | Gula! | `cheerful and excited, very clear` | `[excited] Gula!` | gula dimasukkan pertama kali |
| `kue-telur` | Telur! | `cheerful and excited, very clear` | `[excited] Telur!` | telur dimasukkan pertama kali |
| `kue-cukup` | Sudah cukup! Ambil yang lain, ya. | `warm and gentle, encouraging` | `[warmly] Sudah cukup! Ambil yang lain, ya.` | bahan yang jumlahnya sudah pas diketuk lagi |
| `kue-bukan` | Yang itu nggak ada di resep. | `warm and gentle, encouraging` | `[warmly] Yang itu nggak ada di resep.` | bahan yang tidak ada di kartu diketuk (sesudah `salah-*`) |
| `kue-aduk` | Sekarang diaduk! Ketuk pengaduknya. | `excited, then speaking slowly` | `[excited] Sekarang diaduk! [slowly] Ketuk pengaduknya.` | semua bahan sudah masuk, langkah aduk dimulai |
| `kue-loyang` | Pilih loyang yang sama dengan kartu! | `curious and playful, speaking slowly` | `[curious] [slowly] Pilih loyang yang sama dengan kartu!` | adonan selesai diaduk, dan saat salah pilih loyang (sesudah `salah-*`) |
| `kue-oven` | Masukkan ke oven! Tunggu sampai matang, ya. | `excited, then speaking slowly` | `[excited] Masukkan ke oven! [slowly] Tunggu sampai matang, ya.` | loyang yang benar sudah dipilih |
| `kue-hias-resep` | Beri krim, lalu hias kuenya sesuai kartu! | `curious and playful, speaking slowly` | `[curious] [slowly] Beri krim, lalu hias kuenya sesuai kartu!` | kue matang keluar dari oven, dan saat hiasan diketuk sebelum krim |
| `kue-stroberi` | Stroberi! | `cheerful and excited, very clear` | `[excited] Stroberi!` | stroberi ditaruh pertama kali di kue |
| `kue-ceri` | Ceri! | `cheerful and excited, very clear` | `[excited] Ceri!` | ceri ditaruh pertama kali |
| `kue-bintang` | Bintang! | `cheerful and excited, very clear` | `[excited] Bintang!` | bintang ditaruh pertama kali |
| `kue-jadi` | Kuenya sudah jadi! Selamat makan! | `happy and proud, warm` | `[happy] Kuenya sudah jadi! Selamat makan!` | hiasan terakhir terpasang (atau "Sudah jadi" diketuk), sebelum pujian |
| `kue-pengembang` | Pengembang kue! | `cheerful and excited, very clear` | `[excited] Pengembang kue!` | pengembang kue dimasukkan pertama kali |
| `kue-vanili` | Vanili! | `cheerful and excited, very clear` | `[excited] Vanili!` | vanili dimasukkan pertama kali |
| `kue-coklat` | Coklat bubuk! | `cheerful and excited, very clear` | `[excited] Coklat bubuk!` | coklat bubuk dimasukkan pertama kali |
| `kue-garam` | Garam, sedikit saja! | `cheerful, then speaking slowly` | `[excited] Garam, [slowly] sedikit saja!` | garam dimasukkan pertama kali |
| `kue-beri` | Beri! | `cheerful and excited, very clear` | `[excited] Beri!` | beri ditaruh pertama kali di kue |
| `kue-kiwi` | Kiwi! | `cheerful and excited, very clear` | `[excited] Kiwi!` | kiwi ditaruh pertama kali |
| `kue-permen` | Permen! | `cheerful and excited, very clear` | `[excited] Permen!` | permen ditaruh pertama kali |
| `kue-urut` | Ikuti urutan di kartu, ya. | `warm and gentle, encouraging` | `[warmly] Ikuti urutan di kartu, ya.` | bahan dimasukkan tidak sesuai nomor urut di kartu resep |
| `kue-pandan` | Pandan! | `cheerful and excited, very clear` | `[excited] Pandan!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-pisang` | Pisang! | `cheerful and excited, very clear` | `[excited] Pisang!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-keju` | Keju! | `cheerful and excited, very clear` | `[excited] Keju!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-krimkeju` | Keju krim! | `cheerful and excited, very clear` | `[excited] Keju krim!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-wortel` | Wortel! | `cheerful and excited, very clear` | `[excited] Wortel!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-kayumanis` | Kayu manis! | `cheerful and excited, very clear` | `[excited] Kayu manis!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-jahe` | Jahe! | `cheerful and excited, very clear` | `[excited] Jahe!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-kacang` | Kacang! | `cheerful and excited, very clear` | `[excited] Kacang!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-kismis` | Kismis! | `cheerful and excited, very clear` | `[excited] Kismis!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-bluberi` | Bluberi! | `cheerful and excited, very clear` | `[excited] Bluberi!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-labu` | Labu kuning! | `cheerful and excited, very clear` | `[excited] Labu kuning!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-kelapa` | Kelapa parut! | `cheerful and excited, very clear` | `[excited] Kelapa parut!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-santan` | Santan! | `cheerful and excited, very clear` | `[excited] Santan!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-yogurt` | Yogurt! | `cheerful and excited, very clear` | `[excited] Yogurt!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-madu` | Madu! | `cheerful and excited, very clear` | `[excited] Madu!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-minyak` | Minyak! | `cheerful and excited, very clear` | `[excited] Minyak!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-matcha` | Bubuk matcha! | `cheerful and excited, very clear` | `[excited] Bubuk matcha!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-ubi` | Ubi ungu! | `cheerful and excited, very clear` | `[excited] Ubi ungu!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-nangka` | Nangka! | `cheerful and excited, very clear` | `[excited] Nangka!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-gulamerah` | Gula merah! | `cheerful and excited, very clear` | `[excited] Gula merah!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-lemon` | Lemon! | `cheerful and excited, very clear` | `[excited] Lemon!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-jeruk` | Jeruk! | `cheerful and excited, very clear` | `[excited] Jeruk!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-apel` | Apel! | `cheerful and excited, very clear` | `[excited] Apel!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-nanas` | Nanas! | `cheerful and excited, very clear` | `[excited] Nanas!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-kopi` | Kopi! | `cheerful and excited, very clear` | `[excited] Kopi!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-kurma` | Kurma! | `cheerful and excited, very clear` | `[excited] Kurma!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-pewarna` | Pewarna merah! | `cheerful and excited, very clear` | `[excited] Pewarna merah!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-tapioka` | Tepung tapioka! | `cheerful and excited, very clear` | `[excited] Tepung tapioka!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-ragi` | Ragi! | `cheerful and excited, very clear` | `[excited] Ragi!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-keping` | Keping coklat! | `cheerful and excited, very clear` | `[excited] Keping coklat!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-oat` | Oat! | `cheerful and excited, very clear` | `[excited] Oat!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-kentang` | Kentang! | `cheerful and excited, very clear` | `[excited] Kentang!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-skm` | Susu kental manis! | `cheerful and excited, very clear` | `[excited] Susu kental manis!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-rempah` | Bumbu rempah! | `cheerful and excited, very clear` | `[excited] Bumbu rempah!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-tape` | Tape singkong! | `cheerful and excited, very clear` | `[excited] Tape singkong!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-jagung` | Jagung! | `cheerful and excited, very clear` | `[excited] Jagung!` | bahan ini dimasukkan pertama kali ke mangkuk |
| `kue-resep-kue-mentega-kering` | Ayo bikin kue mentega kering! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue mentega kering!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-kelapa` | Ayo bikin kue kelapa! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue kelapa!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-pisang-oat` | Ayo bikin kue pisang oat! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue pisang oat!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kastengel` | Ayo bikin kastengel! | `cheerful and excited, very clear` | `[excited] Ayo bikin kastengel!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-lidah-kucing` | Ayo bikin lidah kucing! | `cheerful and excited, very clear` | `[excited] Ayo bikin lidah kucing!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-gulung` | Ayo bikin bolu gulung! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu gulung!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-sus` | Ayo bikin kue sus! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue sus!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-oat-madu` | Ayo bikin kue oat madu! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue oat madu!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-sagu-keju` | Ayo bikin kue sagu keju! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue sagu keju!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-lapis-surabaya` | Ayo bikin lapis surabaya! | `cheerful and excited, very clear` | `[excited] Ayo bikin lapis surabaya!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-semprit` | Ayo bikin kue semprit! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue semprit!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-putri-salju` | Ayo bikin putri salju! | `cheerful and excited, very clear` | `[excited] Ayo bikin putri salju!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-nastar` | Ayo bikin nastar! | `cheerful and excited, very clear` | `[excited] Ayo bikin nastar!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-kacang` | Ayo bikin kue kacang! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue kacang!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-pai-apel` | Ayo bikin pai apel! | `cheerful and excited, very clear` | `[excited] Ayo bikin pai apel!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-lapis-legit` | Ayo bikin lapis legit! | `cheerful and excited, very clear` | `[excited] Ayo bikin lapis legit!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-lapis-legit-pandan` | Ayo bikin lapis legit pandan! | `cheerful and excited, very clear` | `[excited] Ayo bikin lapis legit pandan!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bika-ambon` | Ayo bikin bika ambon! | `cheerful and excited, very clear` | `[excited] Ayo bikin bika ambon!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-gula-merah` | Ayo bikin bolu gula merah! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu gula merah!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-labu-kuning` | Ayo bikin bolu labu kuning! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu labu kuning!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-kelapa` | Ayo bikin bolu kelapa! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu kelapa!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-chiffon-kopi` | Ayo bikin sifon kopi! | `cheerful and excited, very clear` | `[excited] Ayo bikin sifon kopi!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-brownies-pisang` | Ayo bikin brownies pisang! | `cheerful and excited, very clear` | `[excited] Ayo bikin brownies pisang!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-brownies-ubi-ungu` | Ayo bikin brownies ubi ungu! | `cheerful and excited, very clear` | `[excited] Ayo bikin brownies ubi ungu!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-madeleine` | Ayo bikin madlen! | `cheerful and excited, very clear` | `[excited] Ayo bikin madlen!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-pai-susu` | Ayo bikin pai susu! | `cheerful and excited, very clear` | `[excited] Ayo bikin pai susu!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-tart-keju` | Ayo bikin tart keju! | `cheerful and excited, very clear` | `[excited] Ayo bikin tart keju!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-tart-coklat` | Ayo bikin tart coklat! | `cheerful and excited, very clear` | `[excited] Ayo bikin tart coklat!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-keju-panggang` | Ayo bikin kue keju panggang! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue keju panggang!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-cheesecake-jepang` | Ayo bikin cheesecake jepang! | `cheerful and excited, very clear` | `[excited] Ayo bikin cheesecake jepang!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-coklat` | Ayo bikin bolu coklat! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu coklat!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-pandan` | Ayo bikin bolu pandan! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu pandan!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-keju` | Ayo bikin bolu keju! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu keju!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-jeruk` | Ayo bikin bolu jeruk! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu jeruk!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-chiffon-jeruk` | Ayo bikin sifon jeruk! | `cheerful and excited, very clear` | `[excited] Ayo bikin sifon jeruk!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-madu` | Ayo bikin bolu madu! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu madu!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-kopi` | Ayo bikin bolu kopi! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu kopi!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-matcha` | Ayo bikin bolu matcha! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu matcha!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-ubi-ungu` | Ayo bikin bolu ubi ungu! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu ubi ungu!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-nangka` | Ayo bikin bolu nangka! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu nangka!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-stroberi` | Ayo bikin bolu stroberi! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu stroberi!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-yogurt` | Ayo bikin bolu yogurt! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu yogurt!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-mentega` | Ayo bikin kue mentega! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue mentega!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-susu` | Ayo bikin bolu susu! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu susu!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-jagung` | Ayo bikin bolu jagung! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu jagung!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-santan` | Ayo bikin bolu santan! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu santan!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-brownies-keju` | Ayo bikin brownies keju! | `cheerful and excited, very clear` | `[excited] Ayo bikin brownies keju!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-brownies-kacang` | Ayo bikin brownies kacang! | `cheerful and excited, very clear` | `[excited] Ayo bikin brownies kacang!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-brownies-matcha` | Ayo bikin brownies matcha! | `cheerful and excited, very clear` | `[excited] Ayo bikin brownies matcha!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-muffin-keju` | Ayo bikin muffin keju! | `cheerful and excited, very clear` | `[excited] Ayo bikin muffin keju!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-muffin-stroberi` | Ayo bikin muffin stroberi! | `cheerful and excited, very clear` | `[excited] Ayo bikin muffin stroberi!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-muffin-labu` | Ayo bikin muffin labu! | `cheerful and excited, very clear` | `[excited] Ayo bikin muffin labu!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-cupcake-vanila` | Ayo bikin cupcake vanila! | `cheerful and excited, very clear` | `[excited] Ayo bikin cupcake vanila!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-cupcake-coklat` | Ayo bikin cupcake coklat! | `cheerful and excited, very clear` | `[excited] Ayo bikin cupcake coklat!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-cupcake-pandan` | Ayo bikin cupcake pandan! | `cheerful and excited, very clear` | `[excited] Ayo bikin cupcake pandan!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-cupcake-pisang` | Ayo bikin cupcake pisang! | `cheerful and excited, very clear` | `[excited] Ayo bikin cupcake pisang!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-cupcake-jeruk` | Ayo bikin cupcake jeruk! | `cheerful and excited, very clear` | `[excited] Ayo bikin cupcake jeruk!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-kayu-manis` | Ayo bikin kue kayu manis! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue kayu manis!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bingka-labu` | Ayo bikin bingka labu! | `cheerful and excited, very clear` | `[excited] Ayo bikin bingka labu!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-zebra` | Ayo bikin bolu zebra! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu zebra!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-chiffon-coklat` | Ayo bikin sifon coklat! | `cheerful and excited, very clear` | `[excited] Ayo bikin sifon coklat!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-vanila` | Ayo bikin bolu vanila! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu vanila!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-chiffon-pandan` | Ayo bikin sifon pandan! | `cheerful and excited, very clear` | `[excited] Ayo bikin sifon pandan!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-pisang` | Ayo bikin bolu pisang! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu pisang!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-marmer` | Ayo bikin bolu marmer! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu marmer!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-tape` | Ayo bikin bolu tape! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu tape!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-prol-tape` | Ayo bikin prol tape! | `cheerful and excited, very clear` | `[excited] Ayo bikin prol tape!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-lemon` | Ayo bikin bolu lemon! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu lemon!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-kurma` | Ayo bikin bolu kurma! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu kurma!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-apel-kayu-manis` | Ayo bikin kue apel kayu manis! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue apel kayu manis!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-nanas` | Ayo bikin bolu nanas! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu nanas!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-cheesecake-bluberi` | Ayo bikin cheesecake bluberi! | `cheerful and excited, very clear` | `[excited] Ayo bikin cheesecake bluberi!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-brownies` | Ayo bikin brownies! | `cheerful and excited, very clear` | `[excited] Ayo bikin brownies!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-muffin-bluberi` | Ayo bikin muffin bluberi! | `cheerful and excited, very clear` | `[excited] Ayo bikin muffin bluberi!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-muffin-coklat` | Ayo bikin muffin coklat! | `cheerful and excited, very clear` | `[excited] Ayo bikin muffin coklat!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-muffin-pisang` | Ayo bikin muffin pisang! | `cheerful and excited, very clear` | `[excited] Ayo bikin muffin pisang!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-muffin-apel` | Ayo bikin muffin apel! | `cheerful and excited, very clear` | `[excited] Ayo bikin muffin apel!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-muffin-oat` | Ayo bikin muffin oat! | `cheerful and excited, very clear` | `[excited] Ayo bikin muffin oat!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-muffin-wortel` | Ayo bikin muffin wortel! | `cheerful and excited, very clear` | `[excited] Ayo bikin muffin wortel!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-muffin-jagung` | Ayo bikin muffin jagung! | `cheerful and excited, very clear` | `[excited] Ayo bikin muffin jagung!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-cupcake-stroberi` | Ayo bikin cupcake stroberi! | `cheerful and excited, very clear` | `[excited] Ayo bikin cupcake stroberi!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-pai-labu` | Ayo bikin pai labu! | `cheerful and excited, very clear` | `[excited] Ayo bikin pai labu!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-tart-stroberi` | Ayo bikin tart stroberi! | `cheerful and excited, very clear` | `[excited] Ayo bikin tart stroberi!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bingka-kentang` | Ayo bikin bingka kentang! | `cheerful and excited, very clear` | `[excited] Ayo bikin bingka kentang!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-lumpur` | Ayo bikin kue lumpur! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue lumpur!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-klappertaart` | Ayo bikin klapertart! | `cheerful and excited, very clear` | `[excited] Ayo bikin klapertart!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-scone-kismis` | Ayo bikin scone kismis! | `cheerful and excited, very clear` | `[excited] Ayo bikin scone kismis!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-donat-panggang` | Ayo bikin donat panggang! | `cheerful and excited, very clear` | `[excited] Ayo bikin donat panggang!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-roti-kayu-manis` | Ayo bikin roti kayu manis! | `cheerful and excited, very clear` | `[excited] Ayo bikin roti kayu manis!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-roti-pisang` | Ayo bikin roti pisang! | `cheerful and excited, very clear` | `[excited] Ayo bikin roti pisang!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-jahe` | Ayo bikin kue jahe! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue jahe!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-jahe` | Ayo bikin bolu jahe! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu jahe!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-coklat-chip` | Ayo bikin kue coklat chip! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue coklat chip!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-oat-kismis` | Ayo bikin kue oat kismis! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue oat kismis!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-pisang-keju` | Ayo bikin bolu pisang keju! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu pisang keju!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-coklat-keju` | Ayo bikin bolu coklat keju! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu coklat keju!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-bolu-marmer-pandan` | Ayo bikin bolu marmer pandan! | `cheerful and excited, very clear` | `[excited] Ayo bikin bolu marmer pandan!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-kue-wortel` | Ayo bikin kue wortel! | `cheerful and excited, very clear` | `[excited] Ayo bikin kue wortel!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-red-velvet` | Ayo bikin red velvet! | `cheerful and excited, very clear` | `[excited] Ayo bikin red velvet!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |
| `kue-resep-cupcake-red-velvet` | Ayo bikin cupcake red velvet! | `cheerful and excited, very clear` | `[excited] Ayo bikin cupcake red velvet!` | ronde "Ikuti resep" dimulai dengan kue ini (lalu `kue-urut`) |

### 18. Tangram (33 file)

Diputar di halaman Tangram (`#/tangram`). Tiap ronde yang selesai: nama hewan/benda (`tangram-kucing`, dst.), lalu `benar-*` (sebelum ronde berikutnya). Ronde pertama tiap mode diawali satu kalimat pembuka (`tangram-hewan` atau `tangram-benda`). Petunjuk `tangram-coba` diputar sekali per ronde bila anak diam sekitar 12 detik (satu potongan berdenyut dan bayangannya menyala). Layar akhir memakai ulang `hore`. Potongan yang menempel hanya berbunyi nada kecil, tanpa rekaman.

Sejak ada 100 gambar per mode, 95 hewan tambahan (`src/pages/tangramHewan.js`) tidak memakai file baru di sini: nama hewannya diputar dari rekaman Kenal kata yang sudah ada (`public/kata/suara/hewan-<nama>.mp3`, "Ini kuda!", suara Lunetta yang sama), ditandai `suara: 'kata:hewan-<nama>'` di datanya. Benda tambahan memakai `tangram-<id>` di tabel ini atau rekaman Kenal kata dengan cara yang sama.

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `tangram-hewan` | Hewan apa ini? Geser potongannya ke bayangan! | `excited, then speaking slowly` | `[excited] Hewan apa ini? [slowly] Geser potongannya ke bayangan!` | ronde pertama mode "Hewan" dimulai |
| `tangram-benda` | Benda apa ini? Geser potongannya ke bayangan! | `excited, then speaking slowly` | `[excited] Benda apa ini? [slowly] Geser potongannya ke bayangan!` | ronde pertama mode "Benda" dimulai |
| `tangram-coba` | Coba geser yang ini ke bayangannya. | `warm and gentle, encouraging` | `[warmly] Coba geser yang ini ke bayangannya.` | anak diam ±12 detik (sekali per ronde) |
| `tangram-kucing` | Kucing! | `cheerful and excited, very clear` | `[excited] Kucing!` | semua potongan hewan menempel, gambar jadi utuh (sebelum pujian) |
| `tangram-ikan` | Ikan! | `cheerful and excited, very clear` | `[excited] Ikan!` | semua potongan hewan menempel, gambar jadi utuh (sebelum pujian) |
| `tangram-bebek` | Bebek! | `cheerful and excited, very clear` | `[excited] Bebek!` | semua potongan hewan menempel, gambar jadi utuh (sebelum pujian) |
| `tangram-kelinci` | Kelinci! | `cheerful and excited, very clear` | `[excited] Kelinci!` | semua potongan hewan menempel, gambar jadi utuh (sebelum pujian) |
| `tangram-unta` | Unta! | `cheerful and excited, very clear` | `[excited] Unta!` | semua potongan hewan menempel, gambar jadi utuh (sebelum pujian) |
| `tangram-rumah` | Rumah! | `cheerful and excited, very clear` | `[excited] Rumah!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian) |
| `tangram-perahu` | Perahu! | `cheerful and excited, very clear` | `[excited] Perahu!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian) |
| `tangram-pesawat` | Pesawat! | `cheerful and excited, very clear` | `[excited] Pesawat!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian) |
| `tangram-roket` | Roket! | `cheerful and excited, very clear` | `[excited] Roket!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian) |
| `tangram-istana` | Istana! | `cheerful and excited, very clear` | `[excited] Istana!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian) |
| `tangram-pohon` | Pohon! | `cheerful and excited, very clear` | `[excited] Pohon!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-gunung` | Gunung! | `cheerful and excited, very clear` | `[excited] Gunung!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-awan` | Awan! | `cheerful and excited, very clear` | `[excited] Awan!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-bintang` | Bintang! | `cheerful and excited, very clear` | `[excited] Bintang!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-es-krim` | Es krim! | `cheerful and excited, very clear` | `[excited] Es krim!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-layang-layang` | Layang-layang! | `cheerful and excited, very clear` | `[excited] Layang-layang!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-tenda` | Tenda! | `cheerful and excited, very clear` | `[excited] Tenda!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-pohon-cemara` | Pohon cemara! | `cheerful and excited, very clear` | `[excited] Pohon cemara!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-piala` | Piala! | `cheerful and excited, very clear` | `[excited] Piala!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-cangkir` | Cangkir! | `cheerful and excited, very clear` | `[excited] Cangkir!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-kincir-angin` | Kincir angin! | `cheerful and excited, very clear` | `[excited] Kincir angin!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-mercusuar` | Mercusuar! | `cheerful and excited, very clear` | `[excited] Mercusuar!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-kue-ulang-tahun` | Kue ulang tahun! | `cheerful and excited, very clear` | `[excited] Kue ulang tahun!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-lampu-lalu-lintas` | Lampu lalu lintas! | `cheerful and excited, very clear` | `[excited] Lampu lalu lintas!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-bendera` | Bendera! | `cheerful and excited, very clear` | `[excited] Bendera!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-monas` | Monas! | `cheerful and excited, very clear` | `[excited] Monas!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-perosotan` | Perosotan! | `cheerful and excited, very clear` | `[excited] Perosotan!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-robot` | Robot! | `cheerful and excited, very clear` | `[excited] Robot!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-manusia-salju` | Manusia salju! | `cheerful and excited, very clear` | `[excited] Manusia salju!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |
| `tangram-bianglala` | Bianglala! | `cheerful and excited, very clear` | `[excited] Bianglala!` | semua potongan benda menempel, gambar jadi utuh (sebelum pujian); flow `CAgJT4DPwnZS3F2oAj0w`, satu take |

### 19. Mode bayi: Ketuk (7 file)

Urutannya: suara ini dulu, lalu suara asli hewan atau kendaraannya (`public/kata/suara-hewan/`, `public/kata/suara-kendaraan/`). Lampu hanya memutar `bayi-nyala` atau `bayi-mati`, tanpa bunyi sakelar.

| File | Teks | Style AI Studio | Teks ElevenLabs | Kapan diputar |
|---|---|---|---|---|
| `bayi-nyala` | Nyala! | `cheerful and excited, very clear` | `[excited] Nyala!` | lampu diketuk lalu menyala |
| `bayi-mati` | Mati. | `soft and warm` | `[softly] Mati.` | lampu diketuk lalu mati |
| `bayi-guk` | Guk guk! | `playful and funny, very clear` | `[playful] Guk guk!` | anjing diketuk |
| `bayi-meong` | Meong! | `playful and funny, very clear` | `[playful] Meong!` | kucing diketuk |
| `bayi-cicit` | Cit cit cit! | `playful and funny, very clear` | `[playful] Cit cit cit!` | burung diketuk |
| `bayi-tutut` | Tut tut! | `cheerful and excited, very clear` | `[excited] Tut tut!` | mobil diketuk |
| `bayi-kwek` | Kwek kwek! | `playful and funny, very clear` | `[playful] Kwek kwek!` | bebek diketuk |

---

### 20. Musik latar (17 file)

Satu trek per halaman, diputar berulang lewat Web Audio, dengan crossfade 0,6 detik saat pindah halaman. File ditaruh di **`public/musik/`** (bukan `public/suara/`), format MP3. Volume otomatis rendah (0,25) dan turun jadi 0,1 selama ada suara bicara, jadi trek tidak perlu dibuat pelan sendiri. Musik berhenti saat tab disembunyikan, dan bisa dimatikan dengan tombol 🎵 (terpisah dari tombol suara bicara).

**Cara membuat di ElevenLabs:** buka **Music**, tempel prompt di bawah, atur durasi **45 detik** (boleh 30–60 detik), generate, dengarkan, ambil take yang paling mulus. Awal dan akhir trek akan disambung otomatis oleh pemutar (loop), jadi minta ElevenLabs membuat akhir yang kembali ke suasana awal. Tambahkan di akhir tiap prompt kalimat baku ini supaya hasilnya seragam: `Instrumental only, no vocals, seamless loop, steady volume with no sudden peaks, gentle and cheerful for kids aged 2 to 5.`

Pasang dengan menyamakan volume dan mengubah ke MP3 (ganti `musik-beranda`):

```bash
ffmpeg -y -i musik-beranda.wav -af "loudnorm=I=-20:TP=-2:LRA=7" -ar 44100 -ac 2 -b:a 96k public/musik/musik-beranda.mp3
```

| File | Dipakai di | Prompt ElevenLabs Music |
|---|---|---|
| `musik-beranda` | Beranda dan menu Permainan | Warm and welcoming children's theme, around 100 BPM, glockenspiel melody over soft ukulele strums and a light bouncy bass, a few shimmering chimes like twinkling stars, friendly and curious mood, major key. |
| `musik-bayi` | Mode bayi | Very soft lullaby-like music box and celesta, slow around 70 BPM, simple repeating four-note melody, warm pad underneath, dreamy and calm, extremely gentle dynamics, nothing sudden. |
| `musik-belajar` | Belajar angka | Light playful learning music, around 105 BPM, marimba and pizzicato strings playing a walking counting-style melody that rises step by step, soft hand claps, cheerful and focused, major key. |
| `musik-tebak` | Tebak angka | Bouncy quiz-show style for toddlers, around 110 BPM, xylophone and plucked bass, question-and-answer phrases, upbeat and curious, a hint of suspense that resolves happily. |
| `musik-kelompok` | Kelompokkan | Tidy and cheerful sorting-day music, around 100 BPM, acoustic guitar plucks and wood blocks, short matching phrases that repeat in groups, friendly and orderly mood. |
| `musik-pola` | Urutan dan pola | Rhythmic pattern music, around 95 BPM, alternating marimba and bell notes in clear repeating A-B-A-B patterns, soft shaker, calm playful mood like beads on a string. |
| `musik-robot` | Robot Bito | Friendly toy-robot music, around 108 BPM, soft analog synth blips and square-wave bass, bright bell accents, mechanical but cute and warm, steady marching feel, never harsh. |
| `musik-kalau` | Kalau… maka… | Thoughtful "if this then that" music, around 98 BPM, call-and-response between a flute and a pizzicato bass, light finger snaps, curious and cheerful, little questions answered by happy phrases. |
| `musik-ulang` | Pengulangan | Hypnotic playful loop music, around 112 BPM, a short bright melody that repeats and slowly layers in kalimba, shaker and soft drum, spinning carousel feel, joyful and steady. |
| `musik-perbaiki` | Perbaiki program | Gentle detective-and-fixer music, around 92 BPM, plucked strings and soft clarinet, a tiptoeing curious melody with a small "aha" lift, calm and encouraging, never tense. |
| `musik-fungsi` | Gerakan andalan | Dance-move music, around 118 BPM, funky but soft, rubbery bass, light claps and bongos, bright brass stabs played softly, a catchy short phrase that repeats like a signature move, playful. |
| `musik-kotak` | Kotak ajaib | Magical mystery-box music, around 90 BPM, harp glissandi, celesta and warm pad, soft sparkles when the melody opens up, wonder and gentle surprise, slow and floating. |
| `musik-urutkan` | Urutkan | Step-by-step climbing music, around 100 BPM, xylophone and vibraphone phrases that go from low to high in small ordered steps, light drums, tidy and satisfying, cheerful. |
| `musik-sortir` | Sortir mainan | Toy-factory conveyor belt music, around 115 BPM, steady wood-block and brush-drum tick like a moving belt, toy piano and bells on top, busy but friendly, bright major key. |
| `musik-mandi` | Mandi Bito | Splashy bath-time music, around 96 BPM, bubbly pizzicato, soft ukulele, water-drop plucks and gentle glissando bubbles, relaxed and happy, warm and soapy mood. |
| `musik-kue` | Bikin kue | Cozy bakery kitchen music, around 104 BPM, upright piano and accordion with brushed snare, warm waltz-like swing, playful whisk-and-stir rhythm, sweet and homey. |
| `musik-tangram` | Tangram | Calm puzzle-solving music, around 88 BPM, soft piano and clean acoustic guitar, clear simple melody with small pieces fitting into place, soft music-box sparkle, peaceful and focused. |

### 21. Efek suara (30 file)

Efek pendek di **`public/sfx/`** (MP3). Boleh tumpang tindih. Kalau file belum ada, aplikasi memakai nada synth lama. Untuk `pilih` dan `benar`, nadanya otomatis naik-turun mengikuti langkah (playbackRate pentatonik), jadi satu nada dasar saja sudah cukup. Buat di ElevenLabs **Sound Effects**, atur durasi sesuai tabel, **loop mati** (kecuali baris yang tertulis **loop nyala**: dua ujungnya harus menyambung mulus tanpa jeda, tanpa klik, tanpa awal atau akhir yang menonjol), lalu pasang dengan `ffmpeg -y -i x.wav -af "loudnorm=I=-18:TP=-2:LRA=7" -ar 44100 -ac 1 -b:a 128k public/sfx/x.mp3`.

| File | Prompt ElevenLabs Sound Effects | Durasi | Kapan diputar |
|---|---|---|---|
| `pilih` | A cheerful soft "pop-bloop" tap sound with a tiny bright bell on top, rounded and friendly, like tapping a bubble toy, single hit, no echo. | 0,3 dtk | ketuk angka atau benda di beranda, Belajar, mode bayi |
| `benar` | A short happy two-note chime going up (xylophone and glockenspiel), clean and sparkly, rewarding but gentle, single phrase. | 0,5 dtk | jawaban atau langkah benar (nadanya naik tiap langkah) |
| `salah` | A soft, gentle "boing-wobble" or low marimba "bum-bum" that sounds playful and forgiving, not a buzzer, not harsh, no sharp attack. | 0,5 dtk | jawaban salah |
| `selesai-level` | A joyful celebration jingle for kids: ascending xylophone run, sparkling chimes, a small crowd cheer and confetti pop at the end, ends on a bright major chord, no vocals, no words. | 2 dtk | ronde selesai, diputar setelah pujian selesai diucapkan |
| `bintang` | A magical sparkle "ting-a-ling" with a rising twinkle and a soft whoosh, like a star appearing. | 0,8 dtk | bintang baru muncul di atas permainan |
| `klik-tombol` | A very soft, short wooden "tok" click with a tiny pop, quiet and pleasant, suitable for pressing a button many times. | 0,15 dtk | tombol menu, tab, keluar, Main lagi |
| `mandi-sikat` | Toothbrush scrubbing teeth: a steady, rhythmic bristly "shh-shh-shh" back and forth, with tiny soft foamy squeaks, close up, cozy bathroom, no voice. | 3 dtk, **loop nyala** | Mandi Bito: sikat gigi sedang digosokkan (±2,8 dtk) |
| `mandi-kumur` | A person gargling water: bubbly "glug-glug-glug" with watery gurgles and a few small splashes, playful and cartoonish, close up, no voice. | 3 dtk, **loop nyala** | Mandi Bito: Bito berkumur (±2,6 dtk) |
| `mandi-sabun` | Rubbing a soapy sponge on skin: wet, squishy lather, soft foam crackle and little bubble pops, gentle scrubbing rhythm, cozy and clean. | 3 dtk, **loop nyala** | Mandi Bito: spons sabun menggosok badan (±2,8 dtk) |
| `mandi-shower` | A shower running: steady stream of water falling and splashing on a tiled floor, soft hiss, full and warm, no music, no voice. | 4 dtk, **loop nyala** | Mandi Bito: shower mengguyur (±2,8 dtk) |
| `mandi-pengering` | A hair dryer blowing warm air: smooth steady whirring motor hum with a soft airy whoosh, close up, constant volume, no clicks. | 3 dtk, **loop nyala** | Mandi Bito: pengering rambut menghembus (±3 dtk) |
| `mandi-berkilau` | A cheerful "squeaky clean" sparkle: a bright glissando of tiny chimes with a soft bubble pop and a little shiny "ting", rewarding, single phrase. | 1,2 dtk | Mandi Bito: langkah terakhir selesai, Bito bersih |
| `mandi-baju` | Putting on and pulling off a soft cotton T-shirt: a quick fabric swish and rustle, gentle and cozy, no voice. | 3 dtk, **loop nyala** | Mandi Bito: buka baju kotor dan pakai baju bersih (±2,4 dtk) |
| `mandi-muka` | Splashing water on the face with cupped hands: small wet splashes and a soft cloth rubbing, playful, close up, no voice. | 3 dtk, **loop nyala** | Mandi Bito: cuci muka pakai waslap (±2,8 dtk) |
| `mandi-sampo` | Shampoo lathered into hair: soft squishy foamy scrubbing with tiny bubble pops, gentle rhythm, close up, no voice. | 3 dtk, **loop nyala** | Mandi Bito: sampo dituang dan rambut digosok (±3 dtk) |
| `mandi-gayung` | Water poured from a plastic scoop over a head: a full splashy "byur" pour onto skin and a tiled floor, repeated gently, no voice. | 3 dtk, **loop nyala** | Mandi Bito: rambut dibilas pakai gayung (±2,8 dtk) |
| `mandi-handuk` | A fluffy towel rubbing a body dry: soft thick terry-cloth rubbing, warm and cozy, steady rhythm, no voice. | 3 dtk, **loop nyala** | Mandi Bito: badan dihanduki (±2,8 dtk) |
| `mandi-sisir` | A plastic comb sliding through hair: light quick "srek srek" strokes, clean and tidy, close up, no voice. | 3 dtk, **loop nyala** | Mandi Bito: rambut disisir (±2,6 dtk) |
| `mandi-bedak` | Baby powder puffed with a soft powder puff: gentle airy "puff puff" pats with a faint powdery whoosh, delicate, no voice. | 3 dtk, **loop nyala** | Mandi Bito: bedak ditepuk-tepuk (±2,6 dtk) |
| `kue-telur-pecah` | An egg tapped and cracked open on the rim of a bowl: a sharp little "tok-crack", then the yolk and white slide out with a wet slippery "sploosh-plop" into the bowl, cartoonish, close up, no voice. | 1,4 dtk | Bikin kue: telur dipecah (bunyi mulai saat cangkang retak, ±0,55 dtk sesudah diketuk) |
| `kue-tepung` | Flour poured from a paper bag into a bowl: a soft airy "fshhhh" pour with a gentle powdery "poof" puff of dust at the end, cozy kitchen, no voice. | 1,2 dtk | Bikin kue: tepung ditaburkan |
| `kue-tuang` | Milk poured from a carton into a bowl: a smooth glugging liquid stream "glug-glug-glooosh" with a small rising watery splash at the end, clean and soft, no voice. | 1,4 dtk | Bikin kue: susu dituang |
| `kue-mentega` | A cold block of butter dropped into a bowl: a soft heavy "plop" with a tiny wet squish, then a quiet warm sizzly "tsss" of melting, short, cartoonish. | 1 dtk | Bikin kue: mentega jatuh dan meleleh |
| `kue-gula` | Sugar sprinkled into a bowl: a fine crisp granular "shhh-tsss-tsss" with tiny crunchy grains pattering down, light and sparkly, no voice. | 1,2 dtk | Bikin kue: gula ditabur |
| `kue-aduk` | A wooden spoon stirring thick cake batter in a ceramic bowl: a steady, rhythmic round-and-round "sploosh-squelch-sploosh", soft clinks of the spoon on the bowl, wet and creamy, constant volume. | 2 dtk, **loop nyala** | Bikin kue: selama anak mengaduk (berhenti begitu anak berhenti) |
| `kue-oven-nyala` | A small kitchen oven switching on: a soft "click-thunk" knob turn, then a warm low steady electric hum with a faint crackle of the heating element, constant volume, no clicks. | 2,5 dtk, **loop nyala** | Bikin kue: oven memanggang (±2,3 dtk) |
| `kue-oven-ting` | A classic kitchen oven timer bell "ting!": one bright clear metal bell ring with a short natural decay, cheerful, single hit. | 1 dtk | Bikin kue: kue matang |
| `kue-krim` | Whipped cream squeezed from a piping bag onto a cake: a soft squishy "pfffrt-squelch" with a gentle fluffy finish, short, playful. | 0,8 dtk | Bikin kue: krim diberikan ke kue |
| `kue-topping` | A small topping dropped onto a cake: a cute light "pop-plip" with a tiny bright sparkle on top, rounded and friendly, single hit. Pitch is raised automatically for each topping. | 0,4 dtk | Bikin kue: hiasan diletakkan |
| `kue-tarik-loyang` | A metal baking tray slid out of an oven: a smooth metallic "shhhrrk" slide with a soft clank at the end, quick, cozy kitchen. | 0,8 dtk | Bikin kue: kue keluar dari oven |

---

### 22. Kenal kata (1.400 file, terpasang)

Rekaman kata ada di **`public/kata/suara/`**, bukan di `public/suara/`, dan tidak ikut di-cache saat aplikasi dipasang (service worker menyimpannya saat pertama diputar). Suara **Lunetta** (`uQyqjJGSy9EJK7ZcWe4B`), Eleven v4, flow ElevenLabs `CAgJT4DPwnZS3F2oAj0w`, satu take. Tiap kata punya dua klip (kata yang rekamannya pernah diganti memakai nama file sendiri lewat `rekaman` di data katanya, mis. `angkasa-modul-pendarat-mars.mp3`, supaya rekaman lama yang tersimpan di HP tidak terputar lagi): `<kategori>-<nama>.mp3` ("Ini kucing! Kucing bunyinya, meong!") dan `<kategori>-<nama>-mana.mp3` ("Mana kucing?"). Naskahnya dibuat dari `src/kata/index.js`; cara memotong dan sumbernya ada di [public/kata/SUMBER.md](public/kata/SUMBER.md). Suara hewan: rekaman asli di `public/kata/suara-hewan/<kunci>.mp3` diputar lebih dulu (49 hewan: 25 dari Wikimedia Commons, 24 dari BBC Sound Effects dengan lisensi RemArc yang tidak untuk komersial). Kalau belum ada, game memutar cadangan di `public/kata/suara-hewan-ai/<kunci>.mp3`, efek suara buatan AI dari ElevenLabs (`eleven_text_to_sound_v3`). Daftar lengkapnya ada di SUMBER.md.

## Pasang & cek

- **Paling gampang:** kirim file WAV dari AI Studio ke sini, nanti aku yang memasang.
- **Kalau mau memasang sendiri:** ubah WAV ke MP3 dengan perintah di bawah. Ganti `angka-4` dengan nama filenya. Perintah ini juga membuang jeda hening di awal dan akhir, serta menyamakan volume.
  ```bash
  ffmpeg -y -i angka-4.wav -af "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.1,areverse,loudnorm=I=-16:TP=-1.5:LRA=11" -ar 44100 -ac 1 -b:a 128k public/suara/angka-4.mp3
  ```
- Cek jumlah file (harus 156 kalau sudah lengkap):
  ```bash
  ls public/suara/*.mp3 | wc -l
  ```
- Muat ulang halaman setelah menambah file. File yang belum ada tidak bikin aplikasi error, hanya tidak bersuara. Console browser akan menyebut nama file yang hilang.
