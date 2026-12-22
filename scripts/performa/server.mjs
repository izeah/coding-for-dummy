// Server statis untuk mengukur performa: meniru header bawaan Vercel (public, max-age=0, must-revalidate) + ETag (304).
// Pakai: node scripts/performa/server.mjs dist 4173   ·   GET /__stats = jumlah permintaan dan byte yang dikirim.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'
const root = process.argv[2], port = +process.argv[3] || 4173, immutableAssets = process.argv[4] === 'immutable'
const types = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.mp3':'audio/mpeg','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.glb':'model/gltf-binary','.fbx':'application/octet-stream','.webmanifest':'application/manifest+json','.ico':'image/x-icon','.wav':'audio/wav','.bin':'application/octet-stream','.gltf':'model/gltf+json','.jpg':'image/jpeg' }
const log = fs.createWriteStream(process.argv[5] || '/dev/null')
const S = { req: 0, r200: 0, r304: 0, bytes: 0 }
http.createServer((req, res) => {
  if (req.url === '/__stats') { res.setHeader('content-type','application/json'); return res.end(JSON.stringify(S)) }
  S.req++
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'
  let f = path.join(root, p); if (!fs.existsSync(f)) f = path.join(root, 'index.html')
  const st = fs.statSync(f); const etag = '"' + crypto.createHash('md5').update(st.size + ':' + st.mtimeMs).digest('hex') + '"'
  const cc = immutableAssets && p.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate'
  res.setHeader('cache-control', cc); res.setHeader('etag', etag); res.setHeader('accept-ranges', 'bytes'); res.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream')
  if (req.headers['if-none-match'] === etag) { res.statusCode = 304; S.r304++; log.write(`304 ${p}\n`); return res.end() }
  S.r200++; S.bytes += st.size; log.write(`200 ${p} ${st.size}\n`)
  fs.createReadStream(f).pipe(res)
}).listen(port)
