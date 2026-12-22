# Performa dan baterai: kenapa coding for dummy terasa berat, dan apa yang diubah

Gejala yang dilaporkan (22 Des 2026): setelah kurang dari 5 menit bermain, RAM, CPU, SSD, dan network melonjak, dan baterai laptop cepat habis.

Dokumen ini menjelaskan apa yang saya ukur, lima penyebab yang ketemu, kenapa tiap penyebab menghabiskan baterai, apa yang diubah, dan apa harga yang dibayar untuk tiap perubahan. Di bagian akhir ada cara memeriksanya sendiri di Mac dan cara mengulang pengukurannya.

## Ringkasan

| Yang diukur (sesi main 9 menit, sama persis) | Sebelum | Sesudah |
|---|---|---|
| Unduhan saat kunjungan pertama | 39,5 MB, 991 permintaan | 4,6 MB, 70 permintaan |
| Tulisan ke disk saat kunjungan pertama | 44 MB | 4,1 MB |
| Isi Cache Storage di akhir sesi | 41 MB (semua media, dibuka atau tidak) | 10,5 MB (hanya yang dibuka) |
| RAM semua proses browser di akhir sesi | 1.039 MB, naik terus | 366 MB, datar di 350 sampai 430 MB |
| Animasi yang berjalan terus di beranda | 507 | 15, lalu 0 setelah 25 detik tanpa sentuhan |
| Animasi yang berjalan terus di halaman lain | sekitar 123 | 0 sampai 6 |
| CPU browser di beranda tanpa sentuhan | 339% | 34% |
| CPU browser di menit terakhir tanpa sentuhan | 353% | 3% |
| Kode JavaScript yang dimuat di awal | 779 KB | 520 KB |
| Piksel kanvas 3D Kenal kata di layar Retina | 530 x 530 | 397 x 397 (56%) |
| Bingkai 3D per detik | 60 (120 di layar ProMotion) | 30, 60 saat diputar, 0 saat tidak terlihat |

Lima penyebabnya, dari yang paling besar pengaruhnya ke baterai:

1. **Animasi hias tanpa henti.** Tiap halaman punya langit dengan 110 bintang, dan tiap bintang punya animasi CSS `infinite` sendiri. Beranda punya 4 langit, jadi 507 animasi yang tidak pernah berhenti.
2. **Render 3D tanpa rem.** Semua adegan Three.js menggambar 60 kali per detik (120 di layar ProMotion), dengan resolusi Retina penuh, termasuk saat kanvasnya sudah digulir keluar layar.
3. **Audio menumpuk di RAM.** Setiap suara yang pernah diputar disimpan selamanya dalam bentuk yang sudah didecode, 10 sampai 20 kali lebih besar dari file MP3-nya.
4. **Service worker terlalu rajin.** Saat kunjungan pertama ia mengunduh dan menulis ke disk 951 file (39 MB) sekaligus, lalu tiap kali suara diputar ulang ia bertanya lagi ke server dan menulis ulang file itu ke disk.
5. **Kode awal yang besar.** Kode Tangram, Bikin kue, dan Mandi Bito ikut dimuat saat beranda dibuka.

## Cara saya mengukur

Semua angka di dokumen ini diukur dengan Chromium tanpa layar (headless) di server Linux, memakai skrip di `scripts/performa/`. Skripnya memainkan satu sesi yang sama persis di versi lama (master) dan versi baru:

1. buka beranda untuk pertama kali, lalu diam 30 detik,
2. Kenal kata hewan: 15 kartu, buka popup dan geser 6 kartu, lalu diam 30 detik dengan model 3D tampil,
3. Kenal kata buah dan kendaraan: 10 kartu,
4. Tangram hewan, Bikin kue, Mandi Bito, Pengulangan, masing-masing sekitar 40 detik dengan beberapa ketukan,
5. kembali ke beranda, lalu tanpa sentuhan sama sekali selama 50 detik.

Yang dicatat per fase: CPU dan RAM semua proses browser, byte yang ditulis browser ke disk, byte dan jumlah permintaan yang sampai ke server, isi Cache Storage, jumlah konteks WebGL, jumlah audio yang didecode, dan jumlah animasi yang sedang berjalan. Servernya meniru header bawaan Vercel (`Cache-Control: public, max-age=0, must-revalidate`).

**Batasnya, dan ini penting:** server pengukur tidak punya GPU. Chromium memakai SwiftShader, yaitu GPU tiruan yang berjalan di CPU. Akibatnya semua pekerjaan menggambar (yang di Mac dikerjakan GPU) terhitung sebagai CPU, jadi angka CPU di sini jauh lebih besar dari yang akan terlihat di Mac. Yang bisa dipercaya adalah **perbandingannya**: sesuatu yang membuat SwiftShader sibuk juga membuat GPU Mac sibuk. Untuk adegan 3D, SwiftShader terlalu lambat untuk mencapai 60 bingkai per detik, jadi penghematan 3D tidak bisa saya ukur di sini dan saya tulis sebagai hitungan. Cara memeriksanya di Mac ada di bagian [Memeriksa di Mac](#memeriksa-di-mac).

## 1. Animasi hias tanpa henti

### Bukti

Beranda dalam keadaan diam, tanpa disentuh sama sekali:

| Kondisi | CPU browser |
|---|---|
| Halaman kosong (`about:blank`) | 0% |
| Beranda apa adanya | 345% |
| Beranda dengan "kurangi gerak" di sistem operasi | 0% |
| Beranda dengan bintang, Bito mengapung, dan bintang jatuh dimatikan | 2% |

Jadi hampir semua biaya beranda yang diam datang dari animasi hias. `document.getAnimations()` di beranda mencatat 507 animasi yang berjalan, 480 di antaranya bintang berkelip.

### Kenapa ini menghabiskan baterai

Browser menggambar layar dalam satuan bingkai (frame). Kalau tidak ada yang berubah, browser tidak menggambar apa-apa, dan CPU serta GPU bisa tidur. Begitu ada satu animasi `infinite`, browser harus menghasilkan bingkai baru 60 kali per detik (120 di layar ProMotion), selamanya, karena setiap bingkai nilainya sedikit berbeda.

Analogi backend: ini seperti worker yang melakukan polling ke database setiap 16 milidetik, padahal datanya hanya berubah beberapa kali per detik. Tiap poll murah, tapi karena tidak pernah berhenti, mesinnya tidak pernah idle.

Ada dua hal yang memperparah:

- **Satu animasi per bintang.** Browser memberi tiap elemen yang dianimasikan lapisannya sendiri (compositor layer). 480 bintang berarti ratusan lapisan kecil yang harus disusun ulang setiap bingkai.
- **Animasi kecil tetap mahal.** Kedipan mata Bito di menu atas hanya sepersekian detik setiap 4 detik, tetapi animasinya berjalan sepanjang 4 detik itu, jadi browser tetap menggambar 60 kali per detik walau matanya terbuka diam. Di pengukuran, kedipan itu saja memakan sekitar 70% CPU.

### Perbaikan

Di `src/mf.js` dan `src/mf.css`:

- **Bintangnya diam, yang berkelip kelompoknya.** 110 bintang dibagi ke 3 kelompok. Tidak ada animasi per bintang lagi. Opasitas tiap kelompok diganti oleh satu pengatur waktu bersama (`gerakHias`) sekitar 3 kali per detik. Browser jadi menggambar ulang 3 kali per detik, bukan 60.
- **Kedip, bintang jatuh, dan kilau hanya hidup saat terjadi.** Kelas `mf-kedip` dipasang 0,25 detik tiap 3,5 sampai 5,5 detik. Satu bintang jatuh meluncur 1,2 detik tiap 7 sampai 14 detik, hanya di langit yang terlihat. Di antara kejadian itu tidak ada animasi yang berjalan.
- **Diam setelah 25 detik tanpa sentuhan.** Kelas `mf-diam` dipasang di `<html>` dan menjeda gerak hias yang berulang (Bito mengapung, ikon bergoyang, titik berdenyut). Sentuhan, klik, roda mouse, atau tombol keyboard membangunkannya lagi seketika.
- Semua berhenti saat tab tersembunyi, dan tidak berjalan sama sekali bila pengguna memilih "kurangi gerak".

### Harga yang dibayar

- Kelip bintang sedikit patah-patah (berganti 3 kali per detik), dan kilau bintang empat sudut tidak lagi membesar dan mengecil, hanya meredup dan menerang.
- Semua Bito di layar berkedip bersamaan.
- Setelah 25 detik tanpa sentuhan, hiasan berhenti bergerak sampai layar disentuh lagi. Animasi permainan (umpan balik jawaban, adegan 3D) tidak ikut dijeda.

### Yang belum disentuh

Ada sekitar 76 animasi `repeat: Infinity` dari framer-motion di dalam permainan (Mandi Bito 15, Tangram 14, Kendaraan 12, dan lain-lain). Itu bagian dari permainan, bukan hiasan, jadi saya biarkan. Kalau nanti masih terasa berat di halaman tertentu, cara yang sama berlaku: hentikan saat tidak ada yang perlu ditunjukkan.

## 2. Render 3D tanpa rem

### Bukti

Ada enam adegan Three.js: `Model3D` (kartu dan popup Kenal kata), `Planet3D`, `Bito3D` (Pengulangan), `Adonan3D`, `Panggang3D`, dan `Kue3D` (Bikin kue). Lima di antaranya menggambar setiap bingkai tanpa syarat. Hanya `Adonan3D` yang sudah menggambar saat ada yang berubah saja.

Semua memakai `setPixelRatio(Math.min(2, devicePixelRatio))`, antialias, dan bayangan (shadow map) yang dihitung ulang setiap bingkai. `Model3D`, `Planet3D`, dan `Bito3D` juga tidak memanggil `forceContextLoss()` saat ditutup, jadi konteks WebGL-nya baru dilepas saat pembersih memori (garbage collector) sempat lewat.

### Kenapa ini menghabiskan baterai

Biaya GPU kira-kira sebanding dengan **jumlah piksel yang digambar per detik**. Layar Retina punya rasio piksel 2, jadi kanvas 400 x 400 titik sebenarnya 800 x 800 piksel, 4 kali lipat. Bayangan menambah satu kali gambar lagi dari sudut matahari setiap bingkai.

Hitungannya untuk satu kanvas Kenal kata:

| | Rasio piksel | Bingkai per detik | Piksel per detik (relatif) |
|---|---|---|---|
| Sebelum, layar 60 Hz | 2 | 60 | 240 |
| Sebelum, layar ProMotion 120 Hz | 2 | 120 | 480 |
| Sesudah | 1,5 | 30 | 67,5 |

Jadi GPU sekarang mengerjakan sekitar 28% dari sebelumnya di layar 60 Hz, dan 14% di layar 120 Hz. Saat kanvas tidak terlihat (digulir keluar layar), sebelumnya tetap 100%, sekarang 0%.

### Perbaikan

Satu modul baru, `src/three/hemat.js`, dipakai keenam adegan:

- `pengatur(el).boleh(now)` menjawab apakah bingkai ini perlu digambar: paling banyak 30 bingkai per detik, naik ke 60 selama jari atau mouse sedang menekan kanvas (memutar model harus tetap mulus), dan berhenti sama sekali saat kanvas tidak terlihat di layar (`IntersectionObserver`) atau tab tersembunyi.
- `rasioPiksel()` membatasi resolusi kanvas ke 1,5 kali piksel CSS.
- `Model3D`, `Planet3D`, dan `Bito3D` sekarang memanggil `renderer.forceContextLoss()` saat ditutup, seperti tiga adegan lainnya.

Polanya di tiap adegan sama:

```js
const hemat = pengatur(el)
const loop = (now) => {
  raf = requestAnimationFrame(loop)
  if (!hemat.boleh(now)) return // lewati bingkai ini
  // ... hitung gerak, lalu renderer.render(scene, cam)
}
// saat ditutup: cancelAnimationFrame(raf); hemat.lepas()
```

Gerak di semua adegan sudah dihitung dari waktu sungguhan (`dt`), jadi melewati bingkai tidak membuat hewan berjalan lebih lambat. Gerakannya hanya diperbarui 30 kali per detik, bukan 60.

### Harga yang dibayar

- Hewan dan benda yang bergerak sendiri tampil 30 bingkai per detik. Saat diputar dengan jari tetap 60.
- Gambar 3D sedikit kurang tajam di layar Retina (1,5x, bukan 2x). Dengan antialias dan model yang bergerak, bedanya hampir tidak terlihat. Kalau ternyata terasa, naikkan angka di `rasioPiksel()`.

### Yang belum disentuh

- Setiap ganti kartu di Kenal kata, `Model3D` membuat renderer WebGL baru, menyiapkan pencahayaan (`PMREMGenerator`), dan mengompilasi ulang shader. Ini lonjakan CPU sesaat di tiap kartu, bukan beban terus-menerus. Perbaikannya adalah memakai ulang satu renderer untuk semua kartu, tapi itu perubahan yang lebih besar dan lebih berisiko, jadi saya tinggalkan untuk langkah berikutnya.
- Bayangan bisa dihitung hanya saat model bergerak, dan model `.glb`/`.fbx` (13 MB) bisa dikompresi (Draco atau meshopt untuk bentuk, KTX2 untuk tekstur).

## 3. Audio menumpuk di RAM

### Bukti

Selama sesi 9 menit, aplikasi mendecode 130 MB audio, dan tidak ada satu pun yang dilepas. RAM browser naik terus dari 622 MB ke 1.039 MB.

### Kenapa ini terjadi

Supaya suara di iOS bisa diputar tanpa ketukan baru, aplikasi memakai Web Audio API: file MP3 diunduh, lalu didecode menjadi `AudioBuffer`, yaitu deretan angka mentah. Ukurannya:

```
48.000 sampel per detik x 4 byte per sampel x jumlah kanal x durasi
```

| File | Di jaringan (MP3) | Setelah didecode |
|---|---|---|
| Klip bicara, 2 detik, mono | sekitar 20 KB | sekitar 0,4 MB |
| Musik latar, 45 detik, stereo | 530 KB | 17 MB |

`src/ui.jsx` menyimpan setiap `AudioBuffer` yang pernah dibuat di objek `buffers` dan `quiet`, tanpa batas. Musik sudah benar (hanya trek yang sedang dipakai yang disimpan), tapi klip bicara dan efek suara terus bertambah. Kenal kata saja punya 1.400 klip.

Catatan untuk belajar: `AudioBuffer` tidak tercatat di JS heap. Di DevTools Memory, heap hanya terlihat 15 sampai 20 MB, padahal proses browser memakai ratusan MB. Kalau mencari kebocoran memori, lihat juga angka "Memory footprint" di Chrome Task Manager, bukan hanya heap snapshot.

### Perbaikan

Cache LRU (least recently used) dengan batas 40 MB di `src/ui.jsx` (fungsi `pakai`). Setiap kali sebuah klip dipakai, ia pindah ke belakang antrean. Kalau total melewati 40 MB, klip yang paling lama tidak dipakai dibuang dari depan antrean. Klip yang sedang berbunyi tetap selesai, karena pemutarnya masih memegang datanya.

Ini pola yang sama dengan cache LRU di Redis (`maxmemory-policy allkeys-lru`) atau di depan database: memori dibatasi, yang jarang dipakai dikorbankan.

### Harga yang dibayar

Klip yang sudah dibuang lalu diputar lagi harus didecode ulang (beberapa milidetik CPU). File-nya diambil dari cache service worker, jadi tanpa internet dan tanpa menunggu jaringan.

### Yang dipertimbangkan tapi tidak dilakukan

Menidurkan `AudioContext` (`suspend()`) saat tidak ada suara akan menghemat sedikit CPU. Tapi di Safari iOS, `resume()` di luar ketukan bisa ditolak, dan suara soal berikutnya yang diputar otomatis bisa jadi diam. Risikonya lebih besar dari hematnya, apalagi musik latar menyala secara bawaan.

## 4. Service worker terlalu rajin

### Bukti

- Saat kunjungan pertama, service worker mengunduh 951 file (39,5 MB: semua suara, musik, efek, cuplikan, dan gambar kata) sekaligus, dan menulis 44 MB ke disk. Ini lonjakan network dan SSD di menit pertama.
- Setelah itu, setiap file yang diputar ulang (strategi stale-while-revalidate) tetap ditanyakan lagi ke server, lalu hasilnya ditulis ulang ke Cache Storage. Selama bermain (setelah kunjungan pertama), 60 permintaan adalah tanya-ulang semacam ini, dan setiap jawabannya ditulis ulang ke disk walau isinya sama. Di versi baru angkanya 15, semuanya gambar cuplikan beranda yang dimuat sebelum service worker aktif, dan masing-masing hanya sekali.

### Kenapa ini menghabiskan baterai

Kartu jaringan (Wi-Fi) dan SSD punya mode hemat daya yang baru aktif setelah beberapa saat tidak dipakai. Permintaan kecil yang terus-menerus membuat keduanya tidak pernah masuk mode itu, mirip efek animasi tanpa henti pada GPU.

Stale-while-revalidate cocok untuk data yang sering berubah (misalnya daftar berita). Untuk file audio yang tidak pernah berubah, strategi itu hanya menambah kerja.

### Perbaikan

`public/sw.js` versi `cfd-v7` dan `vite.config.js`:

- **Pemasangan hanya kerangka aplikasi**: 29 file (2,7 MB), yaitu kode hasil build dan ikon.
- **Media memakai cache dulu (cache-first)**: suara, musik, gambar, dan model 3D diunduh sekali saat pertama dipakai, lalu selalu diambil dari cache tanpa bertanya ke server dan tanpa menulis ulang ke disk.
- Halaman dan `audio-ada.json` tetap jaringan dulu, supaya versi baru cepat muncul.
- Versi cache naik ke `cfd-v7`, jadi cache lama 40 MB di perangkat pengguna dihapus otomatis saat versi baru aktif.
- `vercel.json` baru: file di `/assets/` (namanya mengandung hash, jadi isinya tidak pernah berubah) diberi `Cache-Control: immutable` selama setahun, sehingga browser tidak perlu bertanya ulang ke Vercel.

### Harga yang dibayar

- Tanpa internet, aplikasi hanya bisa memutar suara, gambar, dan model yang sudah pernah dibuka. Sebelumnya semua suara dan musik (tapi bukan rekaman Kenal kata dan model 3D) sudah tersimpan sejak kunjungan pertama.
- Kalau mengganti file media dengan nama yang sama, perangkat yang sudah menyimpannya akan terus memakai versi lama sampai `CACHE` di `sw.js` dinaikkan. Aturan ini sudah berlaku sebelumnya (lihat README dan SUARA.md, yang memakai nama file baru untuk rekaman pengganti).
- File kode lama dari deploy sebelumnya tetap tersimpan sampai `CACHE` dinaikkan, sama seperti sebelumnya (tiap deploy sekitar 2 MB).

## 5. Kode awal yang besar

`index.js` berisi semua halaman, termasuk Tangram, Bikin kue, dan Mandi Bito beserta datanya. Browser harus mengunduh, membaca, dan mengompilasi semuanya sebelum beranda tampil.

Perbaikan di `src/App.jsx`: ketiga permainan itu dimuat dengan `React.lazy` saat dibuka. `index.js` turun dari 779 KB ke 520 KB. Harganya: saat permainan itu dibuka pertama kali, ada jeda sesaat untuk mengunduh kodenya (setelah itu tersimpan di cache service worker).

## Angka lengkap per fase

CPU di tabel ini termasuk pekerjaan GPU tiruan (lihat [Cara saya mengukur](#cara-saya-mengukur)), jadi fase 3D mentok di batas mesin pengukur (sekitar 360%) baik sebelum maupun sesudah. Yang terlihat jelas adalah fase tanpa 3D dan fase tanpa sentuhan.

| Fase | CPU sebelum | CPU sesudah | RAM sebelum | RAM sesudah | Unduhan sebelum | Unduhan sesudah |
|---|---|---|---|---|---|---|
| Buka beranda (kunjungan pertama) | 292% | 335% | 622 MB | 352 MB | 39,5 MB | 4,6 MB |
| Beranda diam 30 detik | 353% | 192% | 629 MB | 401 MB | 0 | 0 |
| Kenal kata hewan, 15 kartu | 367% | 361% | 632 MB | 411 MB | 0 | 0,7 MB |
| Kenal kata, popup 6 kartu | 374% | 370% | 764 MB | 431 MB | 0 | 0 |
| Kenal kata diam, model 3D tampil | 365% | 367% | 763 MB | 417 MB | 0 | 0 |
| Kenal kata buah dan kendaraan, 10 kartu | 365% | 367% | 853 MB | 401 MB | 0 | 0,3 MB |
| Tangram hewan | 355% | 231% | 932 MB | 368 MB | 0 | 0,7 MB |
| Bikin kue | 361% | 176% | 985 MB | 387 MB | 0 | 1,0 MB |
| Mandi Bito | 363% | 100% | 1.024 MB | 381 MB | 0 | 1,3 MB |
| Pengulangan (Bito 3D) | 374% | 348% | 950 MB | 397 MB | 0 | 0,6 MB |
| Kembali ke beranda, tanpa sentuhan | 339% | 34% | 1.035 MB | 374 MB | 0 | 0 |
| Tanpa sentuhan, 20 detik lagi | 353% | 3% | 1.039 MB | 366 MB | 0 | 0 |

Kunjungan pertama memakai CPU sedikit lebih banyak sesudahnya karena 15 detik pertama itu sama-sama sibuk memuat halaman, dan sebelumnya browser lebih banyak menunggu unduhan 39 MB. Unduhan selama bermain sekarang muncul di tiap fase karena media diunduh saat pertama dipakai, bukan semuanya di depan. Totalnya untuk sesi yang sama: 39,5 MB sebelum, 9,0 MB sesudah.

## Memeriksa di Mac

Bandingkan versi yang sekarang (master) dengan pratinjau Vercel dari PR ini, dengan langkah yang sama di keduanya. Tutup tab lain dan cabut charger dulu supaya angka energinya muncul.

1. **Activity Monitor, tab Energy.** Buka aplikasi, mainkan 2 menit, lalu biarkan diam 1 menit. Lihat kolom "Energy Impact" untuk Google Chrome. Klik panah di sebelahnya untuk melihat "Google Chrome Helper (GPU)" dan "(Renderer)". Yang diharapkan: angka saat diam turun drastis di versi baru.
2. **Chrome Task Manager** (menu Window > Task Manager, atau Search Tabs > Task Manager). Lihat baris tab aplikasi: "Memory footprint", "CPU", dan "Network". Mainkan Kenal kata 5 menit. Di versi lama memory footprint naik terus. Di versi baru naik lalu datar.
3. **DevTools > Rendering** (menu tiga titik > More tools > Rendering). Nyalakan "Frame Rendering Stats". Di beranda yang diam, versi lama terus menggambar bingkai. Versi baru hanya sesekali, lalu berhenti setelah 25 detik.
4. **DevTools > Performance.** Rekam 10 detik saat beranda diam. Versi lama penuh bingkai dan "Recalculate Style". Versi baru hampir kosong.
5. **DevTools > Application > Storage.** Lihat ukuran Cache Storage setelah kunjungan pertama: sekitar 40 MB di versi lama, sekitar 3 MB di versi baru.
6. **Adegan 3D.** Buka Kenal kata hewan, nyalakan "Frame Rendering Stats", dan lihat angka FPS kanvas. Versi baru sekitar 30 saat diam dan 60 saat model diputar. Lalu gulir sampai kartu keluar layar: GPU di Activity Monitor harus turun.

Catatan: pratinjau Vercel memakai domain berbeda dari situs utama, jadi service worker-nya terpisah dan langkah 5 mulai dari nol di keduanya.

## Cara mengukur sendiri

Skripnya ada di `scripts/performa/`:

```bash
npm i --no-save playwright && npx playwright install chromium   # sekali saja
npm run build
node scripts/performa/server.mjs dist 4173 &                     # server statis ala Vercel
node scripts/performa/ukur.mjs hasil.json                        # sesi main 9 menit, hasil per fase
```

Untuk membandingkan dua versi, jalankan `npm run build` di tiap versi, salin `dist`, dan ulangi dengan server yang menunjuk ke salinan itu. Angka CPU, RAM total, dan tulisan disk per proses hanya terbaca di Linux. Di Mac, skripnya tetap mencatat unduhan, Cache Storage, JS heap, jumlah konteks WebGL, dan audio yang didecode. Untuk memakai Chrome sungguhan (dengan GPU asli), tambahkan `CHROMIUM="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" HEADLESS=0`.

## Aturan praktis untuk ke depan

- Jangan pakai animasi CSS atau framer-motion `infinite` untuk hiasan. Kalau perlu gerak berulang, picu sesekali dari satu pengatur waktu, dan hentikan saat tidak ada yang melihat.
- Setiap adegan 3D baru memakai `pengatur()` dan `rasioPiksel()` dari `src/three/hemat.js`, dan memanggil `renderer.dispose()` lalu `renderer.forceContextLoss()` saat ditutup.
- Setiap cache di memori harus punya batas. Pertanyaan yang perlu dijawab: kapan isinya dibuang?
- File yang tidak pernah berubah: cache dulu. File yang sering berubah: jaringan dulu. Stale-while-revalidate hanya untuk yang di tengah-tengah.
- Ukur sebelum dan sesudah. Beberapa perkiraan awal saya ternyata salah: saya mengira 3D penyebab utamanya, padahal di halaman tanpa 3D pun CPU sudah tinggi karena bintang berkelip.
