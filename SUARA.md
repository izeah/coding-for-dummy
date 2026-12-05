# Panduan suara

Semua suara di aplikasi diputar dari file MP3 di `public/suara/`. Ada **109 file**. Nama file harus **persis** seperti di tabel (huruf kecil, pakai tanda `-`), karena kode memanggil file berdasarkan namanya.

Pakai **satu suara yang sama untuk semua file**, supaya si kecil tidak bingung mendengar "satu" dan "empat" dengan suara berbeda.

**Status sekarang:** ke-109 file sudah dibuat dengan **ElevenLabs** memakai suara anak **Lunetta** (bagian A). Semua hasil generate juga tersimpan di flow [coding for dummy · suara anak (Lunetta)](https://elevenlabs.io/app/flows/TRteCkGFJytlEwVIp5Z1) di akun ElevenLabs-mu. Tiap kalimat dibuat 2 take; yang terpasang di aplikasi adalah take pertama.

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

### 15. Mode bayi: Ketuk (7 file)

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

## Pasang & cek

- **Paling gampang:** kirim file WAV dari AI Studio ke sini, nanti aku yang memasang.
- **Kalau mau memasang sendiri:** ubah WAV ke MP3 dengan perintah di bawah. Ganti `angka-4` dengan nama filenya. Perintah ini juga membuang jeda hening di awal dan akhir, serta menyamakan volume.
  ```bash
  ffmpeg -y -i angka-4.wav -af "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.1,areverse,loudnorm=I=-16:TP=-1.5:LRA=11" -ar 44100 -ac 1 -b:a 128k public/suara/angka-4.mp3
  ```
- Cek jumlah file (harus 109 kalau sudah lengkap):
  ```bash
  ls public/suara/*.mp3 | wc -l
  ```
- Muat ulang halaman setelah menambah file. File yang belum ada tidak bikin aplikasi error, hanya tidak bersuara. Console browser akan menyebut nama file yang hilang.
