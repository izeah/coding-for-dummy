# Adaptasi 4 game dari video Lingokids

Sumber: `.claude/BEST GAMES FOR KIDS … Lingokids Games.mp4` (21 menit, 1920×1080, AV1). Dipakai sebagai **referensi konsep dan alur saja**: jangan menyalin karakter, ilustrasi, atau suara Lingokids. Semua visual digambar ulang dengan Bito dan palet app ini.

Lihat frame video: `ffmpeg -ss <detik> -t <durasi> -i "<file>" -vf "fps=1/3,crop=1000:1080:460:0,scale=300:-1,tile=5x5" -frames:v 1 out.jpg`
Letak game di video: Bathroom routines 0–100 dtk · Sort the toys/blocks ≈ 470–540 dtk · Cakemaker ≈ 725–870 dtk · Tangram ≈ 1090–1240 dtk.

## Keputusan yang sudah dikunci

| Hal | Keputusan |
|---|---|
| Posisi | Masuk Hub 2–5 tahun dengan tag KONSEP coding seperti game lain, plus catatan "Buat ayah & bunda" di tiap game |
| Maskot | Bito saja (variasi warna/aksesori boleh: topi koki, handuk). Tanpa karakter baru |
| Gaya visual | SVG buatan sendiri bergaya Bito (warna datar, bulat, palet `--mf-*`). Emoji hanya pelengkap kecil |
| Suara | Sesi game menulis **naskah di SUARA.md** (teks, tag ElevenLabs, nama file, kapan diputar). Faiz yang meng-generate MP3 (suara Lunetta) ke `public/suara/`. Game wajib tetap jalan (diam) bila file belum ada |
| Pecah sesi | Satu game per sesi, **berurutan** (semua menyentuh `App.jsx`, `Hub.jsx`, `Home.jsx`, `SUARA.md`): 1 Sortir → 2 Mandi → 3 Kue → 4 Tangram |
| Sortir | Beda dari Kelompokkan: ban berjalan + aturan "kalau–maka" yang berganti di tengah ronde |
| Tangram | Tanpa putar, potongan menempel otomatis bila dekat siluet |

## Game 1 · Sortir mainan (`#/sortir`, `src/pages/Sortir.jsx`) · konsep: kondisi/aturan
Video: benda mainan (bola, beruang, kereta, boneka, balok) datang satu per satu dalam 3 warna (biru, pink, kuning); anak melempar/menyeret ke kotak berwarna yang sama; kata benda tertulis dengan ikon speaker; konfeti saat masuk.
- Mode tab (pakai `GameShell`): **Sortir warna** (ban berjalan, kotak = warna) dan **Aturan berubah** (di tengah ronde aturan berganti, mis. "sekarang yang bola masuk kotak ini": kotak berganti penanda warna ↔ jenis).
- 5 ronde per mode: 2 kotak → 3 kotak → ban lebih cepat → aturan berganti.
- Tetap bisa ketuk kotak (seperti Kelompokkan), bukan hanya seret. Contoh seret + `z-index` aman ada di `Kelompok.jsx` (kertas dinaikkan saat drag).
- Suara: sebut nama benda saat muncul, nama warna/jenis saat masuk, aturan baru saat berganti, pujian memakai `benar-*` yang sudah ada.

## Game 2 · Mandi Bito (`#/mandi`, `Mandi.jsx`) · konsep: urutan langkah (algoritma)
Video: tokoh di wastafel; bilah alat di atas berurutan: sikat gigi → gelas (kumur) → spons (sabun) → shower (bilas) → pengering rambut. Tiap alat dipakai, tokoh bereaksi (gigi berkilau, berbusa, basah, rambut mengembang).
- Mode: **Ikuti urutan** (alat berikutnya menyala, ketuk/seret ke Bito) dan **Susun sendiri** (alat teracak, anak memilih mana yang duluan; salah → Bito geleng, petunjuk).
- Ronde menambah panjang urutan (3 → 5 langkah). Reaksi Bito tiap langkah (animasi SVG), akhir: Bito bersih dan senang.
- Suara: nama tiap langkah ("Sikat gigi!"), petunjuk urutan, pujian.

## Game 3 · Bikin kue (`#/kue`, `Kue.jsx`) · konsep: resep (langkah + masukan)
Video: bahan (tepung, mentega, susu, gula, telur) dimasukkan ke mangkuk → diaduk → pilih loyang → oven → hias dengan krim dan topping → parade kue.
- Mode: **Ikuti resep** (kartu resep bergambar: "2 telur, 1 gula" → anak memasukkan sesuai jumlah = masukan/variabel) dan **Hias bebas** (topping dibebaskan).
- 5 ronde: resep makin banyak bahan, loyang/bentuk berbeda. Bito memakai topi koki.
- Suara: nama bahan, hitungan jumlah (pakai ulang `angka-*`), "aduk", "masuk oven", pujian.

## Game 4 · Tangram (`#/tangram`, `Tangram.jsx`) · konsep: dekomposisi & pola
Video: potongan tangram berwarna digeser ke siluet hewan; jadi utuh, hewan muncul dan namanya diucapkan.
- Mode tab: **Hewan** dan **Benda**. 5 ronde: 3, 4, 5, 6, 7 potong (mis. kucing, rumah, perahu, kelinci, unta).
- Potongan tidak bisa diputar, menempel otomatis dalam radius dekat siluet. Hit-area besar untuk jari kecil.
- Suara: nama hewan/benda saat selesai, petunjuk, pujian.

## Aturan umum tiap sesi
1. Pakai `GameShell`, `say`, `Burst`, `Stars`, `SHAKE`, `Bito` dari `src/ui.jsx`. Panggil `say(...)` **sebelum** `onWin()` supaya level berikutnya menunggu suara selesai. Gunakan `alive` ref pada loop async (lihat `Robot.jsx`).
2. Tombol "← keluar" sudah ada di `GameShell`. Semua target ketuk ≥ 44 px, tidak ada scroll horizontal di 360–1920 px, jangan menambah zoom (viewport dikunci).
3. Daftarkan game: route di `src/App.jsx` (+ `GAME_ROUTES`), kartu di `src/pages/Hub.jsx` (ikon, warna, penjelasan, konsep), langkah baru di `PETA` pada `src/pages/Home.jsx`, dan ambil screenshot cuplikan `public/preview/NN.jpg` (lanjut dari 11; lihat caranya di README).
4. Tulis bagian baru di `SUARA.md` (tabel naskah + jumlah file total di judul) dan perbarui README bila perlu.
5. Uji dengan Playwright di build produksi (`npm run build && npm run preview`): tanpa error console, tanpa overflow di 360/390/768/1024/1280 px, alur 5 ronde selesai, dan offline tetap jalan (daftar cache dibuat otomatis oleh `vite.config.js`).
6. Beri 2–3 kalimat catatan "Buat ayah & bunda" tentang konsep coding yang diajarkan.
