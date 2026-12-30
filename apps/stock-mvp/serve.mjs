#!/usr/bin/env node
/**
 * apps/stock-mvp/serve.mjs
 *
 * Tiny zero-dependency static file server for the SimPulse mock stock market app.
 * Serves only the four app files from this folder (the directory containing this file).
 *
 *   node apps/stock-mvp/serve.mjs            -> http://127.0.0.1:4174
 *   PORT=4180 node apps/stock-mvp/serve.mjs  -> http://127.0.0.1:4180
 *
 * (PowerShell:  $env:PORT=4180; node apps/stock-mvp/serve.mjs)
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.dirname(__filename);
const HOST = '127.0.0.1';
const DEFAULT_PORT = 4174;

const rawPort = process.env.PORT;
const parsedPort = rawPort === undefined || rawPort === '' ? DEFAULT_PORT : Number(rawPort);
if (!Number.isInteger(parsedPort) || parsedPort < 0 || parsedPort > 65535) {
  console.error(`Invalid PORT "${rawPort}". Provide an integer between 0 and 65535.`);
  process.exit(1);
}

/* Must match the <meta http-equiv="Content-Security-Policy"> in index.html exactly. */
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'none'";

/*
 * Explicit allowlist: nothing else in this folder is ever served.
 * '/index.html' is canonical; '/' is mapped to it during request resolution.
 */
const FILES = new Map([
  ['/index.html', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/styles.css', { file: 'styles.css', type: 'text/css; charset=utf-8' }],
  ['/mock-data.js', { file: 'mock-data.js', type: 'text/javascript; charset=utf-8' }],
  ['/app.js', { file: 'app.js', type: 'text/javascript; charset=utf-8' }],
]);

function baseHeaders() {
  return {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': CSP,
  };
}

function send(res, method, status, headers, body) {
  res.writeHead(status, { ...baseHeaders(), ...headers });
  if (method === 'HEAD') res.end();
  else res.end(body);
}

function sendText(res, method, status, text, extraHeaders = {}) {
  const body = Buffer.from(text, 'utf8');
  send(
    res,
    method,
    status,
    {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Length': body.length,
      ...extraHeaders,
    },
    body
  );
}

function send404(res, method) {
  sendText(res, method, 404, 'Not Found\n');
}

/*
 * Resolves the request target to an allowlisted absolute file path inside ROOT.
 * Returns { ok: true, filePath, entry } or { ok: false }.
 * Guards: guarded decodeURIComponent, null-byte rejection, allowlist lookup,
 * posix normalization, and a final resolved-path root-prefix check.
 */
function resolveRequestPath(rawUrl) {
  let rawTarget = typeof rawUrl === 'string' && rawUrl.length > 0 ? rawUrl : '/';

  // Strip any query string / fragment before decoding (they are never part of the file path).
  const q = rawTarget.indexOf('?');
  if (q !== -1) rawTarget = rawTarget.slice(0, q);
  const h = rawTarget.indexOf('#');
  if (h !== -1) rawTarget = rawTarget.slice(0, h);

  let decoded;
  try {
    decoded = decodeURIComponent(rawTarget);
  } catch {
    return { ok: false };
  }

  if (decoded.indexOf('\0') !== -1) return { ok: false };
  if (decoded.indexOf('\\') !== -1) return { ok: false };
  if (!decoded.startsWith('/')) return { ok: false };
  if (decoded === '/') decoded = '/index.html';

  // Reject any dot-segment or double slash outright before the allowlist check.
  const segments = decoded.split('/').slice(1);
  for (const seg of segments) {
    if (seg === '' || seg === '.' || seg === '..') return { ok: false };
  }

  const entry = FILES.get(decoded);
  if (!entry) return { ok: false };

  const normalized = path.posix.normalize(decoded.replace(/^\/+/, ''));
  if (normalized.startsWith('..') || path.posix.isAbsolute(normalized)) return { ok: false };

  const filePath = path.resolve(ROOT, normalized);
  const rootWithSep = ROOT.endsWith(path.sep) ? ROOT : ROOT + path.sep;
  if (!filePath.startsWith(rootWithSep)) return { ok: false };

  return { ok: true, filePath, entry };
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
    sendText(res, method, 405, 'Method Not Allowed. Use GET or HEAD.\n', { Allow: 'GET, HEAD' });
    finish(405);
    return;
  }

  const resolved = resolveRequestPath(req.url);
  if (!resolved.ok) {
    send404(res, method);
    finish(404);
    return;
  }

  fs.stat(resolved.filePath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      send404(res, method);
      finish(404);
      return;
    }

    const headers = {
      'Content-Type': resolved.entry.type,
      'Content-Length': stats.size,
    };

    if (method === 'HEAD') {
      send(res, method, 200, headers, null);
      finish(200);
      return;
    }

    const stream = fs.createReadStream(resolved.filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        sendText(res, method, 500, 'Internal Server Error\n');
      } else {
        res.destroy();
      }
      finish(500);
    });
    stream.on('end', () => finish(200));
    res.writeHead(200, { ...baseHeaders(), ...headers });
    stream.pipe(res);
  });
});

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(`Port ${parsedPort} is already in use. Try another port, e.g. PORT=4175 node apps/stock-mvp/serve.mjs`);
  } else {
    console.error(`Server error: ${err && err.message ? err.message : err}`);
  }
  process.exit(1);
});

server.listen(parsedPort, HOST, () => {
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : parsedPort;
  console.log(`SimPulse static server running at http://${HOST}:${port}`);
  console.log(`Serving: ${ROOT}`);
  console.log('Press Ctrl+C to stop.');
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\nReceived ${signal}; stopping SimPulse server...`);
  server.close(() => process.exit(0));
  // Do not let keep-alive sockets hang the shutdown.
  setTimeout(() => process.exit(0), 1500).unref();
  if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
