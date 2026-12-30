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
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.dirname(__filename);
const HOST = '127.0.0.1';
const CTO_THREAD_ID = process.env.CTO_THREAD_ID || 'mcp:launch:9bd2ef71344a5eafbeb003a71c29d64c1fea664e9bf4b40fa7331b07139cef1a';

function isLoopbackHost(req) {
  const reqHost = String(req.headers.host || '').split(':')[0];
  return reqHost === '127.0.0.1' || reqHost === 'localhost';
}

function slugifyPrompt(text) {
  const cleaned = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36)
    .replace(/-+$/g, '');
  return cleaned || 'cto-project';
}

function sendToCtoThread(messageText) {
  return new Promise((resolve) => {
    // Strictly pass user text over stdin (`-`), never argv/shell interpolation.
    const args = ['thread', 'send', '--json', CTO_THREAD_ID, '-'];
    let child;
    try {
      if (process.platform === 'win32') {
        const comspec = process.env.ComSpec || 'cmd.exe';
        child = spawn(comspec, ['/d', '/s', '/c', 't3.cmd', ...args], {
          stdio: ['pipe', 'pipe', 'pipe'],
          windowsHide: true,
        });
      } else {
        child = spawn('t3', args, { stdio: ['pipe', 'pipe', 'pipe'] });
      }
    } catch (err) {
      resolve({ ok: false, error: err && err.message ? err.message : 'spawn failed' });
      return;
    }
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('error', (err) => {
      resolve({ ok: false, error: err && err.message ? err.message : 'process error' });
    });
    child.on('close', (code) => {
      if (code === 0) resolve({ ok: true, stdout: stdout.slice(0, 600) });
      else resolve({ ok: false, code, error: (stderr || stdout || 't3 thread send failed').trim().slice(0, 400) });
    });
    try {
      child.stdin.write(messageText, 'utf8');
      child.stdin.end();
    } catch (err) {
      resolve({ ok: false, error: err && err.message ? err.message : 'stdin write failed' });
    }
  });
}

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

  // Single-prompt autonomous CTO launch (local loopback only — never in dist/ or Vercel).
  if (req.url && req.url.split('?')[0] === '/api/cto-launch' && method === 'POST') {
    if (!isLoopbackHost(req)) {
      sendText(res, 403, 'Forbidden\n', method);
      finish(403);
      return;
    }
    let rawBody = '';
    let tooLarge = false;
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      rawBody += chunk;
      if (rawBody.length > 8192) {
        tooLarge = true;
        req.destroy();
      }
    });
    req.on('end', async () => {
      if (tooLarge) {
        sendText(res, 413, 'Payload Too Large\n', method);
        finish(413);
        return;
      }
      let body;
      try { body = JSON.parse(rawBody || '{}'); } catch {
        sendText(res, 400, 'Invalid JSON\n', method);
        finish(400);
        return;
      }
      const prompt = String(body.prompt || '').trim();
      const ceoName = String(body.ceoName || 'CEO').replace(/[\r\n]/g, ' ').slice(0, 80);
      if (prompt.length < 5 || prompt.length > 3000) {
        send(res, 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, JSON.stringify({ ok: false, error: 'Prompt must be between 5 and 3000 characters.' }), method);
        finish(400);
        return;
      }
      const runsRoot = path.resolve(ROOT, '..', 'runs');
      const day = new Date().toISOString().slice(0, 10);
      const baseSlug = slugifyPrompt(prompt);
      let runId = `${day}-${baseSlug}`;
      let runDir = path.resolve(runsRoot, runId);
      if (!runDir.startsWith(runsRoot + path.sep)) {
        sendText(res, 403, 'Forbidden\n', method);
        finish(403);
        return;
      }
      if (fs.existsSync(runDir)) {
        runId = `${day}-${baseSlug}-${Date.now().toString(36).slice(-4)}`;
        runDir = path.resolve(runsRoot, runId);
      }
      const briefText = `# Run Brief: ${runId}\n\n- **Requested by:** ${ceoName} (CEO · via Agent HQ one-prompt launcher)\n- **Starter Prompt:** ${prompt}\n- **Orchestrator:** \`cto\` (Aria, \`antigravity/gemini-helium\`, \`thought_level: "xhigh"\`)\n- **Mode:** Fully automatic end-to-end — update \`runs/live-office.json\` at every stage transition, enforce QA/security/DevOps gates with up to 2 Reflexion retries, rebuild previews, and finish with \`runs/${runId}/99-ceo-approval.md\` (\`decision: pending\`).\n`;
      const runMeta = { runId, requestedBy: ceoName, createdAt: new Date().toISOString(), source: 'agent-hq-launcher', status: 'queued-for-cto', prompt };
      try {
        fs.mkdirSync(runDir, { recursive: true });
        fs.writeFileSync(path.join(runDir, '00-brief.md'), briefText, 'utf8');
        fs.writeFileSync(path.join(runDir, 'run.json'), JSON.stringify(runMeta, null, 2) + '\n', 'utf8');
        const liveState = {
          active: true,
          done: false,
          approved: false,
          runId,
          title: prompt.slice(0, 64),
          stageIndex: 0,
          stageCount: 4,
          label: 'CTO (Aria) starting automatic orchestration...',
          activeIds: ['cto'],
          doneIds: [],
          participatingIds: ['cto', 'researcher', 'analyst', 'ui-ux-designer', 'marketing-agent', 'personal-agent', 'full-stack-developer', 'qa-reviewer', 'security-engineer', 'devops-engineer', 'report-writer'],
          handoffs: [],
          updatedAt: new Date().toISOString(),
        };
        fs.writeFileSync(path.join(runsRoot, 'live-office.json'), JSON.stringify(liveState, null, 2) + '\n', 'utf8');
      } catch (fsErr) {
        sendText(res, 500, 'Failed to scaffold run folder\n', method);
        finish(500);
        return;
      }

      const ctoMessage = [
        `AUTO-LAUNCH FROM AGENT HQ OFFICE — Run ID: \`${runId}\``,
        `Requested by CEO: ${ceoName}`,
        '',
        `Starter Prompt:`,
        prompt,
        '',
        `Execute fully automatically end-to-end per \`AGENTS.md\` Rule 12 and \`agents/cto.md\`:`,
        `1. Run \`orchestrator_capabilities\`, pick the matching playbook from \`team.json\`, and read \`runs/${runId}/00-brief.md\`.`,
        `2. Update \`runs/live-office.json\` at every stage transition (\`activeIds\`, \`doneIds\`, \`handoffs\`, \`label\`) so the CEO watches live in Agent HQ.`,
        `3. Dispatch all needed specialists in parallel using exact \`team.json\` targets (never silently switch models if quota-limited — report verbatim).`,
        `4. Enforce QA/security/DevOps gates with up to 2 Reflexion retries on real P0/P1 failures.`,
        `5. Compile \`runs/${runId}/99-ceo-approval.md\` (\`decision: pending\`), run \`npm run build\`, \`npm run check\`, \`npm run validate\` (if app changes apply), mark \`runs/live-office.json\` \`done: true\`, and deliver one clean BLUF handoff.`,
        `6. Hold irreversible external side effects (push/deploy/email/spend/DNS) until explicit CEO approval.`,
      ].join('\n');

      const dispatch = await sendToCtoThread(ctoMessage);
      const out = { ok: true, runId, threadId: CTO_THREAD_ID, dispatched: dispatch.ok, dispatchError: dispatch.ok ? undefined : dispatch.error };
      send(res, 200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, JSON.stringify(out), method);
      finish(200);
    });
    return;
  }

  // Allow local CEO decisions to sync directly back to runs/<runId>/99-ceo-approval.md & runs/live-office.json.
  if (req.url && req.url.split('?')[0] === '/api/ceo-decision' && method === 'POST') {
    if (!isLoopbackHost(req)) {
      sendText(res, 403, 'Forbidden\n', method);
      finish(403);
      return;
    }
    let rawBody = '';
    let tooLarge = false;
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      rawBody += chunk;
      if (rawBody.length > 8192) {
        tooLarge = true;
        req.destroy();
      }
    });
    req.on('end', () => {
      if (tooLarge) {
        sendText(res, 413, 'Payload Too Large\n', method);
        finish(413);
        return;
      }
      let body;
      try { body = JSON.parse(rawBody || '{}'); } catch {
        sendText(res, 400, 'Invalid JSON\n', method);
        finish(400);
        return;
      }
      const runId = String(body.runId || '');
      const decision = String(body.decision || '');
      const decidedBy = String(body.decidedBy || 'CEO').replace(/[\r\n]/g, ' ').slice(0, 80);
      const decidedAt = String(body.decidedAt || new Date().toISOString()).replace(/[\r\n]/g, '').slice(0, 40);
      if (!/^[a-z0-9-]+$/.test(runId) || !['pending', 'approved', 'changes-requested'].includes(decision)) {
        sendText(res, 400, 'Invalid runId or decision\n', method);
        finish(400);
        return;
      }
      const runsRoot = path.resolve(ROOT, '..', 'runs');
      const approvalPath = path.resolve(runsRoot, runId, '99-ceo-approval.md');
      if (!approvalPath.startsWith(runsRoot + path.sep)) {
        sendText(res, 403, 'Forbidden\n', method);
        finish(403);
        return;
      }
      fs.readFile(approvalPath, 'utf8', (readErr, md) => {
        if (readErr) {
          send(res, 200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, JSON.stringify({ ok: false, reason: 'no-approval-file' }), method);
          finish(200);
          return;
        }
        const updated = md
          .replace(/^decision:.*$/m, `decision: ${decision}`)
          .replace(/^decided_at:.*$/m, `decided_at: ${decision === 'pending' ? 'null' : decidedAt}`)
          .replace(/^ceo_name:.*$/m, `ceo_name: ${decidedBy}`);
        fs.writeFile(approvalPath, updated, 'utf8', (wErr) => {
          if (wErr) {
            sendText(res, 500, 'Write failed\n', method);
            finish(500);
            return;
          }
          const liveFile = path.join(runsRoot, 'live-office.json');
          fs.readFile(liveFile, 'utf8', (lErr, lText) => {
            if (!lErr) {
              try {
                const live = JSON.parse(lText);
                if (live && live.runId === runId) {
                  live.approved = decision === 'approved';
                  live.done = decision === 'approved';
                  live.activeIds = decision === 'changes-requested' ? ['cto'] : [];
                  live.label = decision === 'approved'
                    ? 'Approved by CEO \u00b7 Complete'
                    : (decision === 'changes-requested' ? 'Changes Requested \u00b7 CTO (Aria) revising' : 'Complete \u00b7 Sent to CEO Approval Desk');
                  live.updatedAt = new Date().toISOString();
                  fs.writeFile(liveFile, JSON.stringify(live, null, 2) + '\n', 'utf8', () => {});
                }
              } catch { /* ignore malformed live-office.json */ }
            }
            const note = String(body.note || '').trim().slice(0, 1500);
            if (decision === 'changes-requested' && note) {
              const revMsg = `CEO REVISION REQUESTED on \`runs/${runId}/99-ceo-approval.md\` by ${decidedBy}:\n\n${note}\n\nHandle this automatically per \`AGENTS.md\` Rules 11-12 (log Reflexion lesson if applicable, route fix + re-verification, update \`runs/live-office.json\`, and resubmit \`99-ceo-approval.md\` as \`pending\`).`;
              sendToCtoThread(revMsg).then(() => {});
            }
            send(res, 200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, JSON.stringify({ ok: true, runId, decision }), method);
            finish(200);
          });
        });
      });
    });
    return;
  }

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

  // Real local live-office feed for T3 Code preview (reads runs/live-office.json; never touches dist/ or Vercel).
  if (resolved.pathname === '/api/live-office') {
    const liveFile = path.resolve(ROOT, '..', 'runs', 'live-office.json');
    fs.readFile(liveFile, 'utf8', (err, text) => {
      const payload = err ? '{"active":false}' : text;
      try {
        JSON.parse(payload);
      } catch {
        const body = '{"active":false}';
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
        res.end(method === 'HEAD' ? undefined : body);
        finish(200);
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(method === 'HEAD' ? undefined : payload);
      finish(200);
    });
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
