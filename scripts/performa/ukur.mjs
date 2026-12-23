// Sesi main ~9 menit di Chromium, diukur per fase (docs/performa.md, "Cara mengukur sendiri").
// Siapkan sekali:  npm i --no-save playwright && npx playwright install chromium
// Jalankan:        npm run build && node scripts/performa/server.mjs dist 4173 &
//                  node scripts/performa/ukur.mjs hasil.json
// CPU, RAM total, dan tulisan disk per proses hanya terbaca di Linux (/proc). Di Mac lihat Activity Monitor.
// Opsi: CHROMIUM=/path/ke/chrome (mis. Chrome sungguhan, supaya GPU asli yang dipakai), CHROMIUM_ARGS="--flag ...",
//       HEADLESS=0 untuk melihat jendelanya.
import { chromium as pw } from 'playwright'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execSync } from 'node:child_process'
const URL0 = process.env.URL0 || 'http://localhost:4173', out = process.argv[2] || 'hasil-performa.json'
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cfd-profil-'))
const linux = fs.existsSync('/proc/self/io')
const ctx = await pw.launchPersistentContext(dir, { executablePath: process.env.CHROMIUM || undefined, headless: process.env.HEADLESS !== '0', viewport: { width: 1366, height: 800 }, serviceWorkers: 'allow', args: ['--autoplay-policy=no-user-gesture-required', ...(process.env.CHROMIUM_ARGS?.split(' ').filter(Boolean) ?? [])] })
// instrumen di halaman: konteks WebGL, rAF/detik, audio yang didecode
await ctx.addInitScript(() => {
  const W = (window.__ukur = { gl: 0, glLive: new Set(), raf: 0, audioBytes: 0, audioN: 0 })
  const gc = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (t, ...a) {
    const r = gc.call(this, t, ...a)
    if (r && /webgl/.test(t) && !this.__u) { this.__u = 1; W.gl++; W.glLive.add(this); this.addEventListener('webglcontextlost', () => W.glLive.delete(this)) }
    return r
  }
  const raf = window.requestAnimationFrame
  window.requestAnimationFrame = function (f) { W.raf++; return raf.call(window, f) }
  const AC = window.AudioContext
  if (AC) { const d = AC.prototype.decodeAudioData; AC.prototype.decodeAudioData = function (buf, ok, fail) {
    const hit = (b) => { W.audioN++; W.audioBytes += b.length * b.numberOfChannels * 4; return b }
    const p = d.call(this, buf, ok && ((b) => ok(hit(b))), fail); return p
  } }
})
const page = await ctx.newPage()
const cdp = await ctx.newCDPSession(page); await cdp.send('Performance.enable')
const errs = []; page.on('pageerror', (e) => errs.push(e.message))
const pids = () => !linux ? [] : execSync(`pgrep -f "user-data-dir=${dir}" || true`).toString().split(/\s+/).filter(Boolean)
const proc = () => { let cpu = 0, rss = 0, wchar = 0, wb = 0; const tick = 100
  for (const pid of pids()) { try {
    const st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' '); cpu += (+st[11] + +st[12]) / tick
    rss += +fs.readFileSync(`/proc/${pid}/statm`, 'utf8').split(' ')[1] * 4096
    const io = fs.readFileSync(`/proc/${pid}/io`, 'utf8'); wchar += +io.match(/wchar: (\d+)/)[1]; wb += +io.match(/write_bytes: (\d+)/)[1]
  } catch {} } return { cpu, rss, wchar, wb } }
const du = () => { try { return +execSync(`du -sk ${dir} | cut -f1`).toString() * 1024 } catch { return 0 } }
const srv = async () => (await fetch(URL0 + '/__stats')).json()
const snap = async () => {
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]))
  const u = await page.evaluate(async () => { const W = window.__ukur; const e = await navigator.storage.estimate(); return { gl: W.gl, glLive: [...W.glLive].filter((c) => c.isConnected || true).length, glConn: [...W.glLive].filter((c) => c.isConnected).length, raf: W.raf, audioMB: W.audioBytes / 1e6, audioN: W.audioN, storage: e.usage, sw: !!navigator.serviceWorker?.controller } }).catch(() => ({}))
  return { t: Date.now(), heap: m.JSHeapUsedSize, task: m.TaskDuration, script: m.ScriptDuration, layout: m.LayoutDuration, ...u, ...proc(), du: du(), srv: await srv() }
}
const fase = []; let prevPage
let prev = await snap()
async function phase(nama, fn) {
  const a = prev; await fn(); const z = await snap(); prev = z
  const dt = (z.t - a.t) / 1000
  const r = { fase: nama, detik: +dt.toFixed(1), cpuBrowserPct: +(100 * (z.cpu - a.cpu) / dt).toFixed(1), mainThreadPct: +(100 * (z.task - a.task) / dt).toFixed(1),
    rafPerDetik: +((z.raf - a.raf) / dt).toFixed(1), netMB: +((z.srv.bytes - a.srv.bytes) / 1e6).toFixed(2), req: z.srv.req - a.srv.req, r304: z.srv.r304 - a.srv.r304,
    tulisDiskMB: +((z.wchar - a.wchar) / 1e6).toFixed(1), heapMB: +(z.heap / 1e6).toFixed(1), rssMB: +(z.rss / 1e6).toFixed(0), audioDidecodeTotalMB: +(z.audioMB ?? 0).toFixed(1),
    webglDibuat: z.gl, webglTerpasang: z.glConn, cacheStorageMB: +((z.storage ?? 0) / 1e6).toFixed(1), profilMB: +(z.du / 1e6).toFixed(1) }
  fase.push(r); console.log(JSON.stringify(r))
}
const klik = async (re, n = 1) => { for (let i = 0; i < n; i++) { const b = page.getByRole('button', { name: re }).first(); if (await b.count()) await b.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(400) } }
const klikSemua = async (names, jeda = 1500) => { for (const nm of names) { await klik(new RegExp('^' + nm)); await page.waitForTimeout(jeda) } }
const tunggu = (s) => page.waitForTimeout(s * 1000)
const ke = async (r) => { await page.evaluate((r) => { location.hash = r }, r); await tunggu(1.5) }

await phase('buka beranda (kunjungan pertama)', async () => { await page.goto(URL0 + '/#/'); await page.mouse.click(5, 5); await tunggu(15) })
await phase('beranda diam 30 dtk', () => tunggu(30))
await phase('Kenal kata hewan: 15 kartu', async () => { await ke('/kata/hewan'); for (let i = 0; i < 15; i++) { await klik(/^Kata berikutnya/); await tunggu(3.5) } })
await phase('Kenal kata hewan: popup 6 kartu', async () => { await page.locator('button[aria-haspopup="dialog"]').first().click().catch(() => {}); await tunggu(3); for (let i = 0; i < 6; i++) { await page.keyboard.press('ArrowRight'); await tunggu(3) } await page.keyboard.press('Escape'); await tunggu(2) })
await phase('Kenal kata diam 30 dtk (model 3D tampil)', () => tunggu(30))
await phase('Kenal kata buah + kendaraan: 10 kartu', async () => { for (const k of ['/kata/buah', '/kata/kendaraan']) { await ke(k); for (let i = 0; i < 5; i++) { await klik(/^Kata berikutnya/); await tunggu(3) } } })
await phase('Tangram hewan 40 dtk', async () => { await ke('/tangram'); await klik(/^Hewan/); await tunggu(38) })
await phase('Bikin kue 45 dtk', async () => { await ke('/kue'); await klik(/^Ikuti resep/); await tunggu(2); await klikSemua(['Gula', 'Telur', 'Tepung', 'Minyak', 'Susu', 'Mentega', 'Lemon', 'Kelapa', 'Aduk', 'Tuang', 'Panggang'], 2500); await tunggu(10) })
await phase('Mandi Bito 40 dtk', async () => { await ke('/mandi'); await klik(/^Ikuti urutan/); await tunggu(2); await klikSemua(['Sikat gigi', 'Kumur', 'Sabun', 'Shampo', 'Bilas', 'Handuk', 'Baju'], 3000); await tunggu(10) })
await phase('Pengulangan 25 dtk', async () => { await ke('/ulang'); await tunggu(23) })
await phase('balik beranda, diam 30 dtk', async () => { await ke('/'); await tunggu(30) })
await phase('tanpa sentuhan 20 dtk lagi (tab kedua di depan)', async () => { const p2 = await ctx.newPage(); await p2.bringToFront(); await tunggu(20); prevPage = p2 })
fs.writeFileSync(out, JSON.stringify({ fase, errs: errs.slice(0, 20) }, null, 1))
await ctx.close(); fs.rmSync(dir, { recursive: true, force: true })
