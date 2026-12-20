#!/usr/bin/env node
// Local production server: serves the built Vite app (dist/) and the same /api handler that
// Vercel runs as a serverless function. `npm run build && npm start` → http://localhost:8787

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from './api/_lib/handler.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(here, 'dist');
const PORT = Number(process.env.PORT || 8787);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, headers);
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    const result = await handle({ method: req.method || 'GET', url: req.url });
    send(res, result.status, req.method === 'HEAD' ? undefined : JSON.stringify(result.body), result.headers);
    return;
  }

  if (!fs.existsSync(DIST)) {
    send(res, 503, 'dist/ 가 없습니다. 먼저 `npm run build` 를 실행하세요.', { 'Content-Type': 'text/plain; charset=utf-8' });
    return;
  }

  let rel;
  try {
    rel = decodeURIComponent(url.pathname);
  } catch {
    send(res, 400, 'Bad Request');
    return;
  }
  let filePath = path.join(DIST, rel);
  if (!filePath.startsWith(DIST)) {
    send(res, 403, 'Forbidden');
    return;
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, 'index.html');
  if (!fs.existsSync(filePath)) {
    // SPA fallback for extension-less paths only; missing assets stay 404
    if (path.extname(rel)) {
      send(res, 404, 'Not Found');
      return;
    }
    filePath = path.join(DIST, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
  if (rel.startsWith('/assets/')) headers['Cache-Control'] = 'public, max-age=31536000, immutable';
  else if (rel.startsWith('/data/fallback/')) headers['Cache-Control'] = 'public, max-age=300';
  else headers['Cache-Control'] = 'no-cache';
  send(res, 200, fs.readFileSync(filePath), headers);
});

server.listen(PORT, () => {
  console.log(`\n  AI 6인의 선택 — local server ready`);
  console.log(`  → http://localhost:${PORT}\n`);
  console.log(process.env.GENRANK_API_KEY ? '  GENRANK_API_KEY detected — live API proxy enabled.' : '  GENRANK_API_KEY not set — serving the weekly snapshot fallback.');
});
