# Sumber aset Kenal kata

| Aset | Folder | Sumber | Lisensi |
|---|---|---|---|
| Gambar 3D kata yang punya emoji (292 file `.webp`) | `public/kata/gambar/` | [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) 3D dari Microsoft, diambil dari paket npm `@lobehub/fluent-emoji-3d@1.1.0`, disalin oleh `scripts/kata-gambar.mjs` | MIT |
| Gambar benda angkasa, warna, buah dan kendaraan tanpa emoji, dan anak untuk anggota tubuh | `src/kata/Angkasa.jsx`, `Warna.jsx`, `Buah.jsx`, `Kendaraan.jsx`, `Tubuh.jsx` | Digambar sendiri sebagai SVG di kode | sama dengan repo ini |
| Rekaman suara 700 kata, 1.400 klip (`<kategori>-<nama>.mp3` untuk kenalan, `<kategori>-<nama>-mana.mp3` untuk soal Cari) | `public/kata/suara/` | ElevenLabs, suara **Lunetta** (voice ID `uQyqjJGSy9EJK7ZcWe4B`), model Eleven v4, dibuat di flow ElevenLabs `CAgJT4DPwnZS3F2oAj0w` milik akun pemilik repo | Hasil generate akun berbayar ElevenLabs (boleh dipakai komersial sesuai syarat ElevenLabs) |
| Rekaman asli hewan (49 hewan) | `public/kata/suara-hewan/` | 25 dari Wikimedia Commons, 24 dari BBC Sound Effects (rincian di bawah). Selalu diputar lebih dulu. | per file, di bawah; BBC = RemArc, bukan untuk komersial |
| Efek suara hewan buatan AI, cadangan (93 file; terpakai untuk 49 hewan yang belum punya rekaman asli: koala dan 48 hewan Tangram/Kenal kata yang ditambahkan 22 Des 2026) | `public/kata/suara-hewan-ai/` | ElevenLabs, rincian di bawah. Hanya diputar kalau rekaman asli hewan itu belum ada di `public/kata/suara-hewan/`. | syarat ElevenLabs |

## Rekaman asli dari Wikimedia Commons (25 file)

| File | Sumber (Wikimedia Commons) | Pembuat | Lisensi |
|---|---|---|---|
| `anjing.mp3` | [Dog barking.webm](https://commons.wikimedia.org/wiki/File:Dog_barking.webm) | User:Dr. Nono YesMaybe | CC BY-SA 4.0 |
| `kucing.mp3` | [Meow of a Siamese cat - freemaster2.wav](https://commons.wikimedia.org/wiki/File:Meow_of_a_Siamese_cat_-_freemaster2.wav) | freemaster2 | CC0 |
| `tikus.mp3` | [Mouse voice.flac](https://commons.wikimedia.org/wiki/File:Mouse_voice.flac) | Yosef Ben Melamed | CC BY-SA 4.0 |
| `rubah.mp3` | [Vulpes vulpes, at Henclová, Slovakia XC108315.mp3](https://commons.wikimedia.org/wiki/File:Vulpes_vulpes,_at_Henclov%C3%A1,_Slovakia_XC108315.mp3) | Alexander Kurthy | CC BY-SA 4.0 |
| `beruang.mp3` | [Yellowstone sound library - Grizzly Bears Roar - 001.mp3](https://commons.wikimedia.org/wiki/File:Yellowstone_sound_library_-_Grizzly_Bears_Roar_-_001.mp3) | NPS & MSU Acoustic Atlas / Jennifer Jerrett | Public domain |
| `harimau.mp3` | [439280 schots angry-tiger.wav](https://commons.wikimedia.org/wiki/File:439280_schots_angry-tiger.wav) | schots | CC0 |
| `katak.mp3` | [Chant de grenouilles - Sound of frog.flac](https://commons.wikimedia.org/wiki/File:Chant_de_grenouilles_-_Sound_of_frog.flac) | Filo gèn' | CC BY-SA 4.0 |
| `monyet.mp3` | [Brown woolly monkey alarm call.wav](https://commons.wikimedia.org/wiki/File:Brown_woolly_monkey_alarm_call.wav) | Kai Medina (Mk170101) | CC BY-SA 4.0 |
| `burung.mp3` | [Bourne woods 2020-05-31 0823.mp3](https://commons.wikimedia.org/wiki/File:Bourne_woods_2020-05-31_0823.mp3) | Robert EA Harvey | CC BY-SA 4.0 |
| `bebek.mp3` | [Domestic duck sound 01.wav](https://commons.wikimedia.org/wiki/File:Domestic_duck_sound_01.wav) | Ganesh Mohan T | CC BY-SA 4.0 |
| `elang.mp3` | [Yellowstone sound library - Bald Eagle - 003.mp3](https://commons.wikimedia.org/wiki/File:Yellowstone_sound_library_-_Bald_Eagle_-_003.mp3) | NPS &amp; MSU Acoustic Atlas/Jennifer Jerrett | Public domain |
| `burung-hantu.mp3` | [Strix aluco - Tawny Owl XC563348.mp3](https://commons.wikimedia.org/wiki/File:Strix_aluco_-_Tawny_Owl_XC563348.mp3) | Alvaro Ortiz Troncoso | CC BY-SA 4.0 |
| `lebah.mp3` | [Community orchard behive 2020-05-08 1412.mp3](https://commons.wikimedia.org/wiki/File:Community_orchard_behive_2020-05-08_1412.mp3) | Robert EA Harvey | CC BY-SA 4.0 |
| `jangkrik.mp3` | [BioAcoustica 566 21 Gryllus campestris 638r19.flac](https://commons.wikimedia.org/wiki/File:BioAcoustica_566_21_Gryllus_campestris_638r19.flac) | - | CC BY 3.0 |
| `lumba-lumba.mp3` | [161691 felixblume dolphin-screaming-underwater-in-caribbean-sea-mexico.wav](https://commons.wikimedia.org/wiki/File:161691_felixblume_dolphin-screaming-underwater-in-caribbean-sea-mexico.wav) | The user Felix.Blume

https://freesound.org/people/felix.blume/ | CC0 |
| `kerbau.mp3` | [Buffalo and bison sound effect.wav](https://commons.wikimedia.org/wiki/File:Buffalo_and_bison_sound_effect.wav) | Zagzav12 | CC0 |
| `domba.mp3` | [Lamb bleating and its mother's response.flac](https://commons.wikimedia.org/wiki/File:Lamb_bleating_and_its_mother%27s_response.flac) | Yosef Ben Melamed | CC BY-SA 4.0 |
| `rusa.mp3` | [Barking Deer Alarm Call 20240209 214224.wav](https://commons.wikimedia.org/wiki/File:Barking_Deer_Alarm_Call_20240209_214224.wav) | PJeganathan | CC BY-SA 4.0 |
| `ayam-jago.mp3` | [Kukuriku.flac](https://commons.wikimedia.org/wiki/File:Kukuriku.flac) | Yosef Ben Melamed | CC BY-SA 4.0 |
| `merak.mp3` | [Indian peafowl call recorded in August 1999 at Sagareshwar Sanctuary, Sangli.wav](https://commons.wikimedia.org/wiki/File:Indian_peafowl_call_recorded_in_August_1999_at_Sagareshwar_Sanctuary,_Sangli.wav) | Sharadapte | CC BY-SA 4.0 |
| `burung-beo.mp3` | [African grey parrot sound.wav](https://commons.wikimedia.org/wiki/File:African_grey_parrot_sound.wav) | Ganesh Mohan T | CC BY-SA 4.0 |
| `angsa.mp3` | [Cygnus cygnus - Whooper Swan XC561008.mp3](https://commons.wikimedia.org/wiki/File:Cygnus_cygnus_-_Whooper_Swan_XC561008.mp3) | Olivier Grimm | CC BY-SA 4.0 |
| `soang.mp3` | [Anser anser - Greylag Goose XC518305.mp3](https://commons.wikimedia.org/wiki/File:Anser_anser_-_Greylag_Goose_XC518305.mp3) | Jens Loose | CC BY-SA 4.0 |
| `keledai.mp3` | [157763 felix-blume a-donkey-is-braying-in-his-enclosure-in-south-of-france.wav](https://commons.wikimedia.org/wiki/File:157763_felix-blume_a-donkey-is-braying-in-his-enclosure-in-south-of-france.wav) | felix-blume | CC0 |
| `gagak.mp3` | [Corvus corone - Carrion Crow XC533768.mp3](https://commons.wikimedia.org/wiki/File:Corvus_corone_-_Carrion_Crow_XC533768.mp3) | Marie-Lan Taÿ Pamart | CC BY-SA 4.0 |

File berlisensi CC BY-SA tetap berlisensi CC BY-SA setelah dipotong; atribusinya ada di tabel ini.

## Rekaman asli dari BBC Sound Effects (24 file, lisensi RemArc, BUKAN untuk komersial)

**Perhatian lisensi:** rekaman BBC Sound Effects memakai lisensi RemArc. Lisensi ini hanya mengizinkan pemakaian pribadi, pendidikan, dan riset, **tidak untuk pemakaian komersial**. Kalau aplikasi ini dipakai untuk tujuan komersial (dijual, berbayar, beriklan, dsb.), ke-24 file ini harus diganti atau izinnya diurus ke BBC. Syarat lengkapnya ada di https://sound-effects.bbcrewind.co.uk/licensing. Sumber: arsip BBC Sound Effects (sebagian besar dari BBC Natural History Unit), © BBC. Diunduh dari situs BBC Sound Effects, diambil potongan 3 detik terbaik, volume disamakan.

| File | ID BBC | Deskripsi asli | Perekam |
|---|---|---|---|
| `anak-ayam.mp3` | [07013020](https://sound-effects.bbcrewind.co.uk/search?q=07013020) | Day-old chicks. (Close perspective) | BBC |
| `anjing-laut.mp3` | [NHU05103110](https://sound-effects.bbcrewind.co.uk/search?q=NHU05103110) | Mainly females calling with cub | Donaldo MacIver |
| `ayam.mp3` | [07042116](https://sound-effects.bbcrewind.co.uk/search?q=07042116) | Hen cackling. | BBC |
| `babi.mp3` | [07068059](https://sound-effects.bbcrewind.co.uk/search?q=07068059) | Exterior - peasant farm, pig in pigpen grunting and eating in close perspective (rec. in Romania). | BBC |
| `babi-hutan.mp3` | [NHU05095004](https://sound-effects.bbcrewind.co.uk/search?q=NHU05095004) | Adult boar snorting | John Burton |
| `buaya.mp3` | [NHU05098060](https://sound-effects.bbcrewind.co.uk/search?q=NHU05098060) | Roaring, purring and hissing. | Ludwig Koch |
| `gajah.mp3` | [07062089](https://sound-effects.bbcrewind.co.uk/search?q=07062089) | Indian elephant trumpeting, no background | BBC |
| `gorila.mp3` | [NHU05102097](https://sound-effects.bbcrewind.co.uk/search?q=NHU05102097) | Excited adult male chest beating. | Lyndon Bird |
| `kalkun.mp3` | [07062031](https://sound-effects.bbcrewind.co.uk/search?q=07062031) | Turkeys, interior, six month old turkeys, mostly stags (males), startled at 0m17s. | BBC |
| `kambing.mp3` | [07012175](https://sound-effects.bbcrewind.co.uk/search?q=07012175) | One goat bleating. (Distant bird song) | BBC |
| `kuda.mp3` | [NHU05078167](https://sound-effects.bbcrewind.co.uk/search?q=NHU05078167) | Threatening neigh | Lyndon Bird |
| `kuda-nil.mp3` | [NHU05071128](https://sound-effects.bbcrewind.co.uk/search?q=NHU05071128) | Roaring and snorting with cicadas and occasional bird calls in b/g NB: Exact date in 1982 unknown | Keith Rodgerson |
| `lalat.mp3` | [NHU05085169](https://sound-effects.bbcrewind.co.uk/search?q=NHU05085169) | Buzzing | Eric Simms |
| `macan-tutul.mp3` | [NHU05098011](https://sound-effects.bbcrewind.co.uk/search?q=NHU05098011) | Growls and snarls in captivity. | John Burton |
| `merpati.mp3` | [07037496](https://sound-effects.bbcrewind.co.uk/search?q=07037496) | Pigeons cooing. (Close perspective recording.) | BBC |
| `nyamuk.mp3` | [NHU05038084](https://sound-effects.bbcrewind.co.uk/search?q=NHU05038084) | Mcu hum from males and females. | NHU |
| `paus.mp3` | [NHU10219973](https://sound-effects.bbcrewind.co.uk/search?q=NHU10219973) | song of male | Dave Ruddick |
| `penguin.mp3` | [NHU05079170](https://sound-effects.bbcrewind.co.uk/search?q=NHU05079170) | Call | BBC |
| `sapi.mp3` | [07062048](https://sound-effects.bbcrewind.co.uk/search?q=07062048) | Cattle, cows mooing in yard with some birdsong, loud moo (close perspective), others move round yard. | BBC |
| `serigala.mp3` | [NHU05102193](https://sound-effects.bbcrewind.co.uk/search?q=NHU05102193) | Wolves howling | Ludwig Koch |
| `singa.mp3` | [07062014](https://sound-effects.bbcrewind.co.uk/search?q=07062014) | Male lion roaring (with clean background). | BBC |
| `ular.mp3` | [NHU05078132](https://sound-effects.bbcrewind.co.uk/search?q=NHU05078132) | Two rattling. | BBC |
| `unta.mp3` | [NHU9321523](https://sound-effects.bbcrewind.co.uk/search?q=NHU9321523) | CU camel calls; echoing in a canyon | Chris Boyes |
| `zebra.mp3` | [NHU05038011](https://sound-effects.bbcrewind.co.uk/search?q=NHU05038011) | Cu braying; mcu wildebeest calls in background. | Nigel Tucker |

## Suara asli untuk game Bayi, Ketuk gambar (BBC Sound Effects, lisensi RemArc, bukan untuk komersial)

Game Ketuk memutar suara asli dulu, lalu kata yang diucapkan. Anjing, kucing, burung, dan bebek memakai file di `public/kata/suara-hewan/` (rinciannya di atas).

| File | ID BBC | Deskripsi asli |
|---|---|---|
| `public/kata/suara-kendaraan/mobil.mp3` | [07063159](https://sound-effects.bbcrewind.co.uk/search?q=07063159) | Renault 5 - car horn. |
| `public/kata/suara-benda/sakelar.mp3` | [07027125](https://sound-effects.bbcrewind.co.uk/search?q=07027125) | Household: Light Switch, wall mounted, electric operated. |

## Efek suara hewan buatan AI, cadangan (93 file di `public/kata/suara-hewan-ai/`)

**Bukan rekaman hewan sungguhan.** 45 file ini dibuat dengan AI di ElevenLabs, model efek suara `eleven_text_to_sound_v3`, flow ElevenLabs `CAgJT4DPwnZS3F2oAj0w` milik akun pemilik repo, satu generasi per hewan dari deskripsi teks pendek berbahasa Inggris (mis. "Domestic cow mooing once, long low moo, close-mic, farm"). Dipakai sebagai cadangan karena Wikimedia Commons menolak unduhan (HTTP 429, terlalu banyak permintaan) dari alamat cloud tempat fitur ini dibuat. Lisensi: hasil generate akun berbayar ElevenLabs (boleh dipakai komersial sesuai syarat ElevenLabs).

File: `sapi`, `babi`, `koala`, `harimau`, `singa`, `katak`, `monyet`, `ayam`, `penguin`, `burung`, `anak-ayam`, `bebek`, `elang`, `burung-hantu`, `serigala`, `babi-hutan`, `kuda`, `lebah`, `nyamuk`, `jangkrik`, `ular`, `lumba-lumba`, `paus`, `buaya`, `macan-tutul`, `zebra`, `gorila`, `gajah`, `kuda-nil`, `unta`, `kerbau`, `domba`, `kambing`, `rusa`, `ayam-jago`, `kalkun`, `merak`, `burung-beo`, `angsa`, `merpati`, `soang`, `keledai`, `anjing-laut`, `lalat`, `gagak` (semua `.mp3`).

Tambahan 22 Des 2026 (48 file, flow dan model yang sama, `prompt_influence` 0,6, `loudnorm=I=-18:TP=-2:LRA=7`; prompt lengkap di SUARA.md bagian 18c): `ikan`, `kelinci`, `kupu-kupu`, `siput`, `cacing`, `ulat`, `kepik`, `panda`, `ubur-ubur`, `hiu`, `semut`, `ikan-hias`, `ikan-buntal`, `paus-biru`, `cumi-cumi`, `kura-kura`, `kumbang`, `kecoak`, `udang`, `kelelawar`, `gurita`, `kepiting`, `kalajengking`, `kadal`, `tupai`, `landak`, `flamingo`, `burung-dodo`, `rakun`, `sigung`, `luak`, `berang-berang`, `bever`, `laba-laba`, `mamut`, `jerapah`, `dinosaurus`, `brontosaurus`, `badak`, `kanguru`, `bison`, `banteng`, `llama`, `rusa-besar`, `orang-utan`, `beruang-kutub`, `kungkang`, `lobster`. Hewan yang hampir diam diberi bunyi gerak alaminya (kepak, gemerisik, gelembung); hewan punah (dinosaurus, brontosaurus, mamut, burung dodo) memakai bunyi perkiraan. `hamster` memakai ulang rekaman `tikus` dan `anjing pudel` memakai ulang `anjing`.

Untuk memakai rekaman asli, taruh file bernama sama di `public/kata/suara-hewan/` (cadangannya boleh dibiarkan) lalu tambahkan barisnya ke tabel rekaman asli di atas.

## Mengganti suara hewan

Nama file mengikuti kunci `suara` di `src/kata/hewan.js` (semua 100 hewan, mis. `kucing.mp3`, `ayam-jago.mp3`). Setelah nama hewan disebut, game memutar `public/kata/suara-hewan/<kunci>.mp3` (rekaman asli); kalau belum ada, `public/kata/suara-hewan-ai/<kunci>.mp3` (cadangan AI). Tambah file lalu build ulang, dan catat sumber serta lisensinya di sini. Potongan 3 detik terbaik dan penyamaan volume: jendela 3 detik dengan energi terbesar, fade masuk 0,05 dtk dan keluar 0,3 dtk, `loudnorm=I=-18:TP=-2:LRA=11`, mono 44,1 kHz, 64 kbps.

## Membuat ulang rekaman kata

Teks tiap klip berasal dari `kalimat()`, `bunyi()` dan `tanya()` di `src/kata/index.js`. Klip dibuat per 50 kalimat dengan pemisah `[long pause]` dan awalan `[excited]`, lalu dipotong per kalimat (titik potong dipilih dari jeda hening yang paling cocok dengan panjang teks), hening di awal dan akhir dibuang, dan volumenya disamakan:

```bash
ffmpeg -ss <mulai> -to <selesai> -i potongan.mp3 -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,loudnorm=I=-16:TP=-1.5:LRA=11" -ar 44100 -ac 1 -b:a 48k public/kata/suara/<nama>.mp3
```

Nama file = nama kata huruf kecil, tanda baca jadi `-` (`slug()` di `src/kata/util.js`). Kata yang belum punya rekaman tetap bersuara lewat suara bawaan perangkat.

## Model 3D di Kenal kata (hewan, kendaraan, benda di rumah)

Gambar besar di Kenal kata untuk kategori hewan, kendaraan, dan benda di rumah adalah objek 3D Three.js yang bergerak (`src/three/Model3D.jsx`, resep per kata di `src/three/model/`). Gambar Fluent Emoji tetap tampil sebentar selama model dimuat, dan dipakai kalau perangkat tidak mendukung WebGL.

| Paket | Sumber | Lisensi | Dipakai untuk |
|---|---|---|---|
| Car Kit | [kenney.nl/assets/car-kit](https://kenney.nl/assets/car-kit) | CC0 1.0 (domain publik) | mobil, taksi, polisi, ambulans, pemadam, truk sampah, traktor, gokart, dll. |
| Train Kit | [kenney.nl/assets/train-kit](https://kenney.nl/assets/train-kit) | CC0 1.0 | lokomotif, kereta cepat, kereta listrik, trem, gerbong kayu |
| Watercraft Kit | [kenney.nl/assets/watercraft-kit](https://kenney.nl/assets/watercraft-kit) | CC0 1.0 | kapal, kapal pesiar, perahu layar, perahu dayung, speedboat, kapal tunda |
| Furniture Kit | [kenney.nl/assets/furniture-kit](https://kenney.nl/assets/furniture-kit) | CC0 1.0 | bak mandi, tempat tidur, kursi, sofa, toilet, pancuran, TV, lampu meja, tanaman pot, dll. |
| Food Kit | [kenney.nl/assets/food-kit](https://kenney.nl/assets/food-kit) | CC0 1.0 | mangkuk, piring, sendok, garpu, pisau, sumpit |
| Holiday Kit | [kenney.nl/assets/holiday-kit](https://kenney.nl/assets/holiday-kit) | CC0 1.0 | kereta luncur salju |

File GLB yang dipakai saja disalin ke `public/model/kenney/<paket>/`, lengkap dengan `License.txt` tiap paket. Kenney tidak mewajibkan atribusi, tapi dicatat di sini.

### Hewan dari Quaternius (CC0)

Paket dari [quaternius.com](https://quaternius.com), lisensi CC0 1.0 (domain publik, tanpa kewajiban atribusi). File diterima dari pemilik repo karena unduhan Google Drive dari server ditolak ("Quota exceeded"). Semua di `public/model/quaternius/`, beserta klip gerak aslinya.

| Paket | File | Hewan di Kenal kata | Klip |
|---|---|---|---|
| Ultimate Animated Animals (glTF, diubah ke GLB; hanya klip jalan dan lari yang disimpan) | `ShibaInu`, `Wolf`, `Fox`, `Bull`, `Horse`, `Donkey`, `Alpaca`, `Deer`, `Stag` (`.glb`) | anjing, serigala, rubah, banteng, kuda, keledai, llama, rusa, rusa besar | Gallop / Walk |
| Farm Animals (FBX asli) | `CowFarm` (Cow), `Zebra`, `Pig`, `Sheep` (`.fbx`) | sapi, zebra, babi, domba | Walk / Run / Idle |
| Animated Fish (FBX asli) | `Dolphin`, `Shark`, `Whale`, `Fish1`, `Fish3` (`.fbx`) | lumba-lumba, hiu, paus, paus biru (paus diwarnai biru), ikan, ikan hias | Swim |

Tidak dipakai: Husky, Horse_White, Pug, Llama (Farm), Horse (Farm), Fish2, Manta ray.

Hewan lain (81 dari 100) dibuat langsung dengan kode Three.js (bentuk dasar + animasi berjalan, berlari, terbang, berenang, melompat), di `src/three/model/hewan.js`. Kendaraan dan benda yang tidak ada di paket Kenney juga dibuat dengan kode. Untuk mengganti hewan kode dengan model paket, taruh filenya di `public/model/quaternius/` lalu tambahkan barisnya di bagian Quaternius di `src/three/model/hewan.js`.
