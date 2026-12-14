/* Kerangka (skeleton) yang tampil selama halaman Kenal kata dimuat: bentuknya mengikuti tata letak halaman aslinya
   (daftar kategori atau kartu Kenalan), jadi anak dan orang tua sudah tahu di mana gambar, nama, dan tombol akan muncul. */
const Blok = ({ className = '', terang = false }) => <span className={`mf-sk ${terang ? 'mf-sk--terang' : ''} block ${className}`} aria-hidden="true" />

function DaftarKategori() {
  return (
    <div className="mf-wrap max-w-[960px] py-6 md:py-12">
      <header className="relative mb-8 grid justify-items-center gap-3">
        <div className="flex w-full items-center justify-between md:absolute md:top-0">
          <Blok className="h-10 w-28 rounded-full" />
          <Blok className="size-11 rounded-full" />
        </div>
        <Blok className="h-7 w-52 rounded-full md:mt-14" />
        <Blok className="h-[clamp(34px,5vw,56px)] w-[min(86vw,560px)] rounded-2xl" />
        <Blok className="h-6 w-44 rounded-full" />
      </header>
      <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="mf-card grid justify-items-center gap-3 p-4" style={{ animationDelay: `${i * 0.08}s` }}>
            <Blok className="size-[clamp(84px,22vw,120px)] rounded-[28px]" />
            <Blok className="h-6 w-3/4 rounded-full" />
            <Blok className="h-5 w-16 rounded-full" />
          </li>
        ))}
      </ul>
    </div>
  )
}

function KartuKenalan() {
  return (
    <div className="mf-wrap max-w-[860px] py-5 md:py-10">
      <header className="relative mb-5 grid justify-items-center gap-3">
        <div className="flex w-full items-center justify-between md:absolute md:top-0">
          <Blok className="h-10 w-32 rounded-full" />
          <Blok className="size-11 rounded-full" />
        </div>
        <Blok className="h-7 w-56 rounded-full md:mt-2" />
        <Blok className="h-12 w-64 rounded-full" />
      </header>
      <div className="mx-auto grid max-w-[560px] gap-4">
        <div className="mf-paper relative grid justify-items-center gap-3 px-4 pb-5 pt-4">
          <span className="mf-tape" aria-hidden="true" />
          <Blok terang className="aspect-square w-[min(72vw,340px)] rounded-full" />
          <Blok terang className="h-[clamp(34px,9vw,56px)] w-[min(60vw,260px)] rounded-2xl" />
          <Blok terang className="h-5 w-40 rounded-full" />
        </div>
        <div className="flex items-center justify-center gap-3">
          <Blok className="size-14 rounded-2xl" />
          <Blok className="size-14 rounded-2xl" />
          <Blok className="h-14 w-24 rounded-2xl" />
        </div>
        <Blok className="mx-auto h-6 w-60 rounded-full" />
      </div>
    </div>
  )
}

export function KataKerangka({ route }) {
  return (
    <div role="status" aria-label="Memuat Kenal kata">
      {route.split('/')[2] ? <KartuKenalan /> : <DaftarKategori />}
    </div>
  )
}
