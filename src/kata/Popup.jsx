import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

/* Popup Kenal kata: kotak persegi panjang membulat di tengah layar yang menampilkan objek jauh lebih besar.
   Dirender ke <body> (portal), jadi geser/putar di dalamnya tidak sampai ke kartu di belakangnya.
   Tutup: tombol X, ketuk latar gelap di luar kotak, atau tombol Esc. Fokus keyboard dikunci di dalam popup
   selama terbuka, lalu dikembalikan ke tombol yang membukanya. */

const FOKUS = 'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'

export default function Popup({ buka, onTutup, judul, label, children, bawah }) {
  const panel = useRef(null)
  const tutupBtn = useRef(null)
  const tekanLatar = useRef(false)
  const tutupRef = useRef(onTutup)
  tutupRef.current = onTutup

  useEffect(() => {
    if (!buka) return undefined
    const asal = document.activeElement
    const scroll = document.body.style.overflow
    document.body.style.overflow = 'hidden' // halaman di belakang tidak ikut menggulir
    const t = setTimeout(() => tutupBtn.current?.focus({ preventScroll: true }), 60)
    const key = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); tutupRef.current() }
      if (e.key !== 'Tab' || !panel.current) return
      const el = [...panel.current.querySelectorAll(FOKUS)]
      if (!el.length) return
      const awal = el[0], akhir = el[el.length - 1]
      if (e.shiftKey && document.activeElement === awal) { e.preventDefault(); akhir.focus() }
      else if (!e.shiftKey && document.activeElement === akhir) { e.preventDefault(); awal.focus() }
      else if (!panel.current.contains(document.activeElement)) { e.preventDefault(); awal.focus() }
    }
    document.addEventListener('keydown', key)
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', key)
      document.body.style.overflow = scroll
      asal?.focus?.({ preventScroll: true })
    }
  }, [buka])

  return createPortal(
    <AnimatePresence>
      {buka && (
        <motion.div
          key="latar"
          className="fixed inset-0 z-[80] grid place-items-center bg-[rgba(3,5,18,.62)] p-[3vw] backdrop-blur-[3px]"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }}
          // tutup hanya kalau tekan DAN lepas terjadi di latar (bukan sisa geser dari dalam kotak)
          onPointerDown={(e) => { tekanLatar.current = e.target === e.currentTarget }}
          onClick={(e) => { if (tekanLatar.current && e.target === e.currentTarget) onTutup() }}
        >
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="mf-paper flex h-[min(90dvh,820px)] w-[min(94vw,900px)] flex-col gap-3 !p-[clamp(12px,2.2vw,22px)]"
            initial={{ scale: 0.6, y: 40, opacity: 0, rotate: -3 }}
            animate={{ scale: 1, y: 0, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.7, y: 30, opacity: 0, transition: { duration: 0.2 } }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">{judul}</div>
              <motion.button
                ref={tutupBtn}
                type="button"
                whileTap={{ scale: 0.88 }}
                className="mf-btn mf-btn--md size-14 shrink-0 !p-0 text-[26px] leading-none"
                onClick={onTutup}
                aria-label="Tutup"
              >
                ✕
              </motion.button>
            </div>
            <div className="relative min-h-0 flex-1">{children}</div>
            {bawah}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
