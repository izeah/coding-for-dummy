/* MF helpers — perilaku kecil ala motionformat.com, tanpa pustaka.
   Tempel di akhir <body> (atau import sebagai modul lalu panggil MF.init()).
   Semua fungsi aman dipanggil berulang dan menghormati prefers-reduced-motion. */
(function (G) {
  'use strict';
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPARK = 'M10 0C11 7 13 9 20 10 13 11 11 13 10 20 9 13 7 11 0 10 7 9 9 7 10 0Z';

  /* Langit berbintang: titik berkelip + kilau 4 sudut + bintang jatuh.
     el = elemen .mf-sky (position absolute/fixed). Isi dibuat sekali.
     Hemat baterai: bintangnya sendiri diam. Yang berkelip adalah 3 kelompok bintang (3 animasi, bukan 1 animasi per
     bintang = 120 animasi per langit), dan kelipnya patah-patah (steps) supaya browser cukup menggambar ulang
     sekitar 3 kali per detik lewat satu pengatur waktu bersama (gerakHias di bawah), tidak 60 kali.
     Lihat docs/performa.md bagian "Animasi hias tanpa henti". */
  function sky(el, o = {}) {
    if (!el || el.dataset.mfSky) return;
    el.dataset.mfSky = '1';
    const n = o.stars ?? (innerWidth < 600 ? 55 : 110);
    const grup = [[], [], []];
    for (let i = 0; i < n; i++) {
      const z = Math.random() < .85 ? 1 + Math.random() * 1.6 : 2.6 + Math.random();
      grup[i % 3].push(`<i class="mf-star" style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${z}px;height:${z}px;--o:${(.35 + Math.random() * .6).toFixed(2)}"></i>`);
    }
    for (let i = 0; i < (o.sparks ?? 9); i++) {
      const z = 10 + Math.random() * 12;
      grup[i % 3].push(`<svg class="mf-spark" viewBox="0 0 20 20" aria-hidden="true" style="left:${Math.random() * 96}%;top:${Math.random() * 96}%;--s:${z.toFixed(1)}px;--o:.85"><path d="${SPARK}"/></svg>`);
    }
    let html = grup.map((g, i) => `<div class="mf-stars mf-stars--${i}">${g.join('')}</div>`).join('');
    for (let i = 0; i < (o.shoots ?? 2); i++) {
      html += `<i class="mf-shoot" style="--y:${Math.round(Math.random() * 40)}%;--dl:${(4 + Math.random() * 10).toFixed(1)}s;--dur:${(10 + Math.random() * 6).toFixed(1)}s;--a:${Math.round(23 + Math.random() * 10)}deg;--k:${(.36 + Math.random() * .24).toFixed(2)}"></i>`;
    }
    el.insertAdjacentHTML('beforeend', html);
  }

  /* Toast krem/navy di bawah tengah. Butuh <div class="mf-toast" role="status" aria-live="polite"><span class="e"></span><span class="t"></span></div> */
  let tt;
  function toast(text, emoji = '✨', ms = 3400) {
    let t = document.querySelector('.mf-toast');
    if (!t) {
      t = document.createElement('div'); t.className = 'mf-toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      t.innerHTML = '<span class="e"></span><span class="t"></span>'; (document.querySelector('.mf') || document.body).appendChild(t);
    }
    t.querySelector('.e').textContent = emoji; t.querySelector('.t').textContent = text;
    t.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('is-on'), ms);
  }

  /* Tabs aksesibel: [role=tablist] > [role=tab][aria-controls] + panel [role=tabpanel] */
  function tabs(root = document) {
    root.querySelectorAll('[role="tablist"]').forEach(list => {
      if (list.dataset.mfTabs) return; list.dataset.mfTabs = '1';
      const all = [...list.querySelectorAll('[role="tab"]')];
      const pick = (tab, focus) => all.forEach(x => {
        const on = x === tab; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
        const p = document.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !on;
        if (on && focus) x.focus();
      });
      all.forEach((x, i) => {
        x.addEventListener('click', () => pick(x));
        x.addEventListener('keydown', e => {
          const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (d) { e.preventDefault(); pick(all[(i + d + all.length) % all.length], true); }
        });
      });
    });
  }

  /* Ketikan bergantian di gelembung chat: el berisi teks, words = array topik.
     onWord(i) dipanggil saat satu kata selesai diketik (mis. ganti thumbnail balasan). */
  function typer(el, words, o = {}) {
    if (!el || !words?.length) return;
    if (reduce()) { el.textContent = words[0]; return; }
    let w = 0, c = words[0].length, del = true;
    const speed = o.speed ?? 55, hold = o.hold ?? 2200;
    el.textContent = words[0];
    function step() {
      const word = words[w];
      if (del) { c--; if (c <= 0) { del = false; w = (w + 1) % words.length; } }
      else { c++; if (c >= words[w].length) { del = true; o.onWord?.(w); el.textContent = words[w]; return setTimeout(step, hold); } }
      el.textContent = (del ? word : words[w]).slice(0, Math.max(0, c));
      setTimeout(step, del ? speed * .5 : speed);
    }
    setTimeout(step, hold);
  }

  /* Bilah bawah: tampil setelah elemen `after` lewat dari layar */
  function sticky(bar, after) {
    if (!bar || !after || !('IntersectionObserver' in G)) return;
    new IntersectionObserver(([e]) => bar.classList.toggle('is-on', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(after);
  }

  /* Goyang elemen (mis. form yang belum lengkap) */
  function shake(el) { if (!el || reduce()) return; el.classList.remove('mf-shake'); void el.offsetWidth; el.classList.add('mf-shake'); }

  /* Gerak hias hemat baterai (docs/performa.md, "Animasi hias tanpa henti").
     Animasi CSS `infinite` membuat browser menggambar ulang layar 60 kali per detik selamanya, walau yang bergerak
     hanya titik kecil. Di sini gerak hias dijalankan oleh SATU pengatur waktu yang berdetak pelan:
     - kelip bintang: opasitas 3 kelompok bintang diganti tiap ~330 ms (bukan animasi berjalan terus),
     - kedip mata Bito: kelas `mf-kedip` dipasang 0,25 dtk tiap ~4 dtk (animasi hanya hidup saat berkedip),
     - bintang jatuh: satu bintang meluncur 1,2 dtk tiap 7-14 dtk.
     Semua berhenti saat tab tersembunyi, saat pengguna memilih kurangi gerak, dan saat tidak ada sentuhan selama
     DIAM_MS (kelas `mf-diam` di <html> juga menjeda animasi hias CSS lain, mis. Bito yang mengapung). */
  const DIAM_MS = 25000;
  let terakhirSentuh = performance.now(), detak = 0, jedaKedip = 3, jedaMeluncur = 8;
  const root = document.documentElement;
  const diam = () => document.hidden || reduce() || performance.now() - terakhirSentuh > DIAM_MS;
  const bangun = () => { terakhirSentuh = performance.now(); root.classList.remove('mf-diam'); };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, bangun, { capture: true, passive: true }));
  function gerakHias() {
    detak++;
    if (diam()) { if (!document.hidden) root.classList.add('mf-diam'); return; }
    // kelip: tiap kelompok mengikuti gelombang sinus sendiri, di-"cuplik" 3 kali per detik
    const t = detak * 0.33;
    document.querySelectorAll('.mf-stars').forEach((g, i) => { const k = i % 3; g.style.opacity = (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * (0.9 + k * 0.23) + k * 2.1))).toFixed(2); });
    if ((jedaKedip -= 0.33) <= 0) { // kedip mata semua Bito
      jedaKedip = 3.5 + Math.random() * 2;
      root.classList.add('mf-kedip'); setTimeout(() => root.classList.remove('mf-kedip'), 260);
    }
    if ((jedaMeluncur -= 0.33) <= 0) { // satu bintang jatuh di langit yang terlihat
      jedaMeluncur = 7 + Math.random() * 7;
      const ada = [...document.querySelectorAll('.mf-shoot')].filter(e => e.getClientRects().length && e.closest('.mf-sky').getBoundingClientRect().bottom > 0);
      const e = ada[Math.floor(Math.random() * ada.length)];
      if (e) { e.classList.remove('is-on'); void e.offsetWidth; e.classList.add('is-on'); setTimeout(() => e.classList.remove('is-on'), 1400); }
    }
  }
  setInterval(gerakHias, 330);

  function init() {
    document.querySelectorAll('.mf-sky').forEach(el => sky(el));
    tabs();
  }

  G.MF = { sky, toast, tabs, typer, sticky, shake, init };
  if (document.readyState !== 'loading') init(); else document.addEventListener('DOMContentLoaded', init);
})(window);
