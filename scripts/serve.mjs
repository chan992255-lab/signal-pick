import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const API = {
  '/api/stock': '../api/stock.js',
  '/api/news': '../api/news.js',
  '/api/search': '../api/search.js',
  '/api/picks': '../api/picks.js',
};

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (API[u.pathname]) {
    try {
      const mod = await import(API[u.pathname]);
      const query = Object.fromEntries(u.searchParams.entries());
      const mockRes = {
        statusCode: 200,
        headers: {},
        setHeader(k, v) {
          this.headers[k] = v;
        },
        end(body) {
          res.writeHead(this.statusCode, { ...this.headers, 'Content-Length': Buffer.byteLength(body) });
          res.end(body);
        },
      };
      await mod.default({ query, url: req.url, headers: req.headers }, mockRes);
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: String(e) }));
    }
    return;
  }

  let file = path.join(DIST, decodeURIComponent(u.pathname));
  if (!file.startsWith(DIST)) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }
  if (!existsSync(file) || statSync(file).isDirectory()) {
    file = path.join(DIST, 'index.html');
  }
  if (!existsSync(file)) {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  createReadStream(file).pipe(res);
});

server.listen(PORT, () => console.log(`signal-pick preview on http://localhost:${PORT}`));
