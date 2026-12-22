// Servidor local minimo, sem instalar nada: node servir.js
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = fileURLToPath(new URL('.', import.meta.url)), porta = +process.env.PORT || 5173;
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };
createServer(async (q, r) => {
  try {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = normalize(join(raiz, u.endsWith('/') ? u + 'index.html' : u));
    if (!f.startsWith(raiz) || f.includes(sep + '.git')) throw 0;
    const c = await readFile(f); r.writeHead(200, { 'Content-Type': tipos[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(c);
  } catch { r.writeHead(404).end('nao encontrado'); }
}).listen(porta, '127.0.0.1', () => console.log(`Surf Gaucho em http://localhost:${porta}`));
