// Tiny local server for trying the app on this computer: npm start
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, normalize, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), port = +process.env.PORT || 4173;
const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
createServer(async (q, r) => { let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p.endsWith('/') || p.endsWith('\\')) p += 'index.html';
  try { const f = join(root, p); if (!f.startsWith(root) || /[\\/]\./.test(p)) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': type[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b); } catch { r.writeHead(404); r.end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
