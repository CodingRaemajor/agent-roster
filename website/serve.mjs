#!/usr/bin/env node
/**
 * website/serve.mjs
 *
 * Tiny zero-dependency static file server for the AgentRoster site.
 * Serves the website/ folder (the directory containing this file).
 *
 *   node website/serve.mjs            -> http://127.0.0.1:4173
 *   PORT=8080 node website/serve.mjs  -> http://127.0.0.1:8080
 *
 * (PowerShell:  $env:PORT=8080; node website/serve.mjs)
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.dirname(__filename);
const HOST = '127.0.0.1';

const rawPort = process.env.PORT;
const parsedPort = rawPort === undefined || rawPort === '' ? 4173 : Number(rawPort);
if (!Number.isInteger(parsedPort) || parsedPort < 0 || parsedPort > 65535) {
  console.error(`Invalid PORT "${rawPort}". Provide an integer between 0 and 65535.`);
  process.exit(1);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function send(res, status, headers, body, method) {
  res.writeHead(status, {
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  if (method === 'HEAD') res.end();
  else res.end(body);
}

function sendText(res, status, text, method, extraHeaders = {}) {
  send(res, status, { 'Content-Type': 'text/plain; charset=utf-8', ...extraHeaders }, text, method);
}

function send404(res, method, requestPath) {
  const safePath = escapeHtml(requestPath);
  const body = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>404 — Not Found</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #070b11; color: #e6edf7;
         font-family: ui-sans-serif, system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
  main { max-width: 34rem; padding: 2rem; text-align: center; }
  .code { font-family: ui-monospace, Consolas, monospace; font-size: .8rem; letter-spacing: .18em; text-transform: uppercase; color: #38bdf8; }
  h1 { font-size: 2rem; margin: .6rem 0 .5rem; letter-spacing: -.02em; }
  p { color: #a8b6cb; line-height: 1.6; margin: 0 0 1.4rem; }
  code { font-family: ui-monospace, Consolas, monospace; font-size: .85em; background: #101927; border: 1px solid rgba(148,163,184,.2);
         border-radius: 6px; padding: .15rem .4rem; color: #e6edf7; word-break: break-all; }
  a { display: inline-block; padding: .65rem 1.1rem; border-radius: 10px; background: #38bdf8; color: #04121d;
      font-weight: 600; text-decoration: none; }
  a:hover { background: #7dd3fc; }
</style>
</head>
<body>
<main>
  <div class="code">404 · Not Found</div>
  <h1>This route is not on the roster.</h1>
  <p>No file exists at <code>${safePath}</code> in the AgentRoster static folder.</p>
  <a href="/">Back to AgentRoster</a>
</main>
</body>
</html>
`;
  send(res, 404, { 'Content-Type': 'text/html; charset=utf-8' }, body, method);
}

function resolveRequestPath(rawUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(rawUrl || '/', 'http://localhost').pathname);
  } catch {
    return { ok: false, reason: 'malformed' };
  }
  if (pathname.includes('\0')) return { ok: false, reason: 'malformed' };
  if (pathname === '/' || pathname === '') pathname = '/index.html';

  const relative = pathname.replace(/^\/+/, '');
  const normalized = path.posix.normalize(relative);
  if (normalized.startsWith('..') || path.posix.isAbsolute(normalized)) return { ok: false, reason: 'traversal' };

  const filePath = path.resolve(ROOT, normalized);
  const rootWithSep = ROOT.endsWith(path.sep) ? ROOT : ROOT + path.sep;
  if (filePath !== ROOT && !filePath.startsWith(rootWithSep)) return { ok: false, reason: 'traversal' };
  return { ok: true, filePath, pathname };
}

const server = http.createServer((req, res) => {
  const method = (req.method || 'GET').toUpperCase();
  const started = Date.now();

  const finish = (status) => {
    if (process.env.QUIET === '1') return;
    const ms = Date.now() - started;
    console.log(`${method} ${req.url} -> ${status} (${ms} ms)`);
  };

  if (method !== 'GET' && method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    sendText(res, 405, 'Method Not Allowed. Use GET or HEAD.\n', method);
    finish(405);
    return;
  }

  const resolved = resolveRequestPath(req.url);
  if (!resolved.ok) {
    send404(res, method, req.url || '/');
    finish(404);
    return;
  }

  let { filePath, pathname } = resolved;
  fs.stat(filePath, (statErr, stats) => {
    if (!statErr && stats.isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(302, { Location: `${pathname}/`, 'Cache-Control': 'no-cache' });
        res.end();
        finish(302);
        return;
      }
      filePath = path.join(filePath, 'index.html');
      pathname = `${pathname}index.html`;
    }

    fs.stat(filePath, (err, fileStats) => {
      if (err || !fileStats.isFile()) {
        send404(res, method, req.url || '/');
        finish(404);
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': fileStats.size,
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      });
      if (method === 'HEAD') {
        res.end();
        finish(200);
        return;
      }

      const stream = fs.createReadStream(filePath);
      stream.on('error', () => {
        if (!res.headersSent) sendText(res, 500, 'Internal Server Error\n', method);
        else res.destroy();
        finish(500);
      });
      stream.on('end', () => finish(200));
      stream.pipe(res);
    });
  });
});

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(`Port ${parsedPort} is already in use. Try another port, e.g. PORT=4174 node website/serve.mjs`);
  } else {
    console.error(`Server error: ${err && err.message ? err.message : err}`);
  }
  process.exit(1);
});

server.listen(parsedPort, HOST, () => {
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : parsedPort;
  console.log(`AgentRoster static server running at http://${HOST}:${port}`);
  console.log(`Serving: ${ROOT}`);
  console.log('Press Ctrl+C to stop.');
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\nReceived ${signal}; stopping server...`);
  server.close(() => process.exit(0));
  // Do not let keep-alive sockets hang the shutdown.
  setTimeout(() => process.exit(0), 1500).unref();
  if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
