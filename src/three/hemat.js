/* Pengatur hemat baterai untuk semua adegan Three.js (docs/performa.md, "Render 3D tanpa rem").

   Tanpa pengatur, tiap adegan menggambar 60 kali per detik (120 di layar ProMotion), terus-menerus, walau kanvasnya
   sudah digulir keluar layar, dengan resolusi penuh layar Retina (2x2 = 4 kali piksel layar biasa). GPU tidak pernah
   istirahat, jadi kipas dan baterai yang membayar.

   pengatur(el) mengembalikan:
   - boleh(now): true kalau bingkai ini perlu digambar. Batas 30 fps saat diam, 60 fps selama jari/mouse menekan
     kanvas (memutar model harus tetap mulus), dan false selama kanvas tidak terlihat di layar.
   - lepas(): lepaskan pengamat (panggil saat komponen dilepas). */

export const FPS_DIAM = 30
export const FPS_SIBUK = 60

// resolusi kanvas: paling tinggi 1,5x piksel CSS. Layar Retina (2x) jadi menggambar 56% piksel, beda tajamnya hampir
// tidak terlihat untuk model yang bergerak, apalagi dengan antialias.
export const rasioPiksel = () => Math.min(1.5, window.devicePixelRatio || 1)

export function pengatur(el, { fps = FPS_DIAM } = {}) {
  let terlihat = true, sibukSampai = 0, lalu = -1e9
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { terlihat = e.isIntersecting }) : null
  io?.observe(el)
  const sibuk = () => { sibukSampai = performance.now() + 1500 }
  el.addEventListener('pointerdown', sibuk, { capture: true, passive: true })
  el.addEventListener('pointermove', sibuk, { capture: true, passive: true })
  return {
    boleh(now = performance.now()) {
      if (!terlihat || document.hidden) return false
      const jarak = 1000 / (now < sibukSampai ? FPS_SIBUK : fps)
      if (now - lalu < jarak * 0.9) return false // 0,9: toleransi supaya 60 Hz tidak meleset jadi 20 fps
      lalu = now
      return true
    },
    lepas() { io?.disconnect(); el.removeEventListener('pointerdown', sibuk, true); el.removeEventListener('pointermove', sibuk, true) },
  }
}
