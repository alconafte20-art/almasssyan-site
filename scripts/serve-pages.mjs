#!/usr/bin/env node
/**
 * Локальный просмотр статической сборки так, как её отдаст GitHub Pages:
 *   npm run build:pages   (с PAGES_BASE_PATH=/almasssyan-site)
 *   node scripts/serve-pages.mjs [порт] [basePath]
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'out');
const PORT = Number(process.argv[2] ?? 3212);
const BASE = (process.argv[3] ?? '/almasssyan-site').replace(/\/$/, '');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
};

async function file(p) {
  try {
    const s = await stat(p);
    if (s.isDirectory()) return file(path.join(p, 'index.html'));
    return p;
  } catch {
    return null;
  }
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/' || pathname === BASE) {
      res.writeHead(302, { location: `${BASE}/` });
      return res.end();
    }
    if (!pathname.startsWith(`${BASE}/`)) {
      res.writeHead(404);
      return res.end('not found');
    }
    pathname = pathname.slice(BASE.length);
    const target = path.join(ROOT, pathname);
    if (!target.startsWith(ROOT)) {
      res.writeHead(403);
      return res.end();
    }
    let found = await file(target);
    let status = 200;
    if (!found) {
      found = path.join(ROOT, '404.html');
      status = 404;
    }
    const body = await readFile(found);
    res.writeHead(status, { 'content-type': TYPES[path.extname(found)] ?? 'application/octet-stream' });
    res.end(body);
  })
  .listen(PORT, () => console.log(`GitHub Pages preview: http://localhost:${PORT}${BASE}/`));
