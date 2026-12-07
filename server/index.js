import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleTodoApiRequest } from './todoHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 5173);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const server = http.createServer(async (req, res) => {
  const handled = await handleTodoApiRequest(req, res);
  if (handled) return;

  const url = new URL(req.url || '/', 'http://localhost');
  const requestedPath = url.pathname === '/' ? '/index.html' : url.pathname;
  const resolved = path.resolve(DIST_DIR, `.${requestedPath}`);

  if (!resolved.startsWith(DIST_DIR)) {
    res.statusCode = 403;
    res.end('Forbidden');
    return;
  }

  try {
    const file = await readFile(resolved);
    const ext = path.extname(resolved);
    res.statusCode = 200;
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
    res.end(file);
  } catch {
    try {
      const indexHtml = await readFile(path.join(DIST_DIR, 'index.html'));
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(indexHtml);
    } catch {
      res.statusCode = 404;
      res.end('Build not found. Run `npm run build` first.');
    }
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`TaskFlow server listening at http://localhost:${PORT}`);
});
