# DevOps / SRE Readiness Audit — Stock MVP (read-only)

## Handoff (templates/handoff.md §2)

```yaml
run_id: 2026-12-29-stock-mvp
agent_id: devops-engineer
model_used: opencode/deepseek-v4.1-flash-free
reasoning_option: max
status: complete
confidence: high
retry_count: 0
inputs_read:
  - agents/devops-engineer.md
  - templates/handoff.md
  - runs/2026-12-29-stock-mvp/00-brief.md
  - apps/stock-mvp/serve.mjs
  - apps/stock-mvp/package.json
  - apps/stock-mvp/index.html
  - scripts/build-dist.mjs
  - vercel.json
  - package.json
  - .gitignore
outputs_written:
  - runs/2026-12-29-stock-mvp/03-devops-engineer.md
qa_gate: pass
next_recommended_agent: report-writer
```

### Summary
- AgentRoster deploy surface untouched: `vercel.json`, `scripts/build-dist.mjs`, root `package.json` have zero diff vs `HEAD` (exit 0); `dist/` holds exactly the 6 allowlisted files, not rebuilt.
- `apps/stock-mvp/` (6 untracked files) is not referenced by `vercel.json` (`outputDirectory: "dist"`, `buildCommand: node scripts/build-dist.mjs`), so it cannot be exposed by the AgentRoster deploy.
- `serve.mjs` passed all HTTP probes on an ephemeral `PORT=0` listener: 200/404/405/HEAD, traversal rejection, full security headers, strict 4-file allowlist; zero orphan processes.
- `npm run check` exit 0, `npm run validate` exit 0, `npm --prefix apps/stock-mvp run check` exit 0.
- Verdict: READY for local demo; no P0–P2 findings, three P3 advisories.

### Verified Facts
- **Allowlist (dist):** `scripts/build-dist.mjs:12` `PUBLIC_FILES = ['index.html','styles.css','theme-init.js','app.js','data.js','og-image.png']`; actual `dist/` recursive count = 6, sizes: app.js 306053, data.js 302656, index.html 15253, og-image.png 239906, styles.css 145191, theme-init.js 337; `dist/` gitignored (`.gitignore:2`).
- **Deploy isolation:** `vercel.json:4-5` builds `dist/` from `website/` only via `build-dist.mjs:30-35` (`rmSync(distDir)` then copy 6 files); no rewrites/routes to `apps/`; `git ls-files` confirms `vercel.json`, `scripts/build-dist.mjs`, `package.json` unchanged and `apps/stock-mvp/*` untracked (all 6 expected files).
- **Server allowlist:** `apps/stock-mvp/serve.mjs:39-44` allows only `/index.html`, `/styles.css`, `/mock-data.js`, `/app.js`; `GET /serve.mjs` → 404, `GET /package.json` → 404.
- **HTTP matrix (PORT=0, actual 51832; Node v26.7.0):** `GET /` 200 (20227 B, matches index.html), `/index.html`, `/styles.css` (text/css), `/mock-data.js`, `/app.js` (text/javascript), `?v=abc`/`/?x=1` → 200; `/does-not-exist` 404; traversal/evasion `/%2e%2e/team.json`, `/%2e%2e/%2e%2e/team.json`, `/..%2f..%2fteam.json`, `/%252e%252e/team.json`, `/../team.json`, `/..%5cteam.json`, `/index.html%00`, `//index.html`, `/./index.html`, `/%E0%A4%A` → all 404; `POST`/`PUT`/`DELETE`/`OPTIONS /` → 405 with `Allow: GET, HEAD` (`serve.mjs:137-141`); `HEAD /` & `HEAD /index.html` → 200, body 0, `Content-Length: 20227`; `HEAD /nope` → 404, body 0, `Content-Length: 10`.
- **Headers (identical on 200/404/405):** `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'none'` (byte-equal to meta at `apps/stock-mvp/index.html:6`, per `serve.mjs:31-33`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store` (`serve.mjs:46-54`).
- **Config guards:** `PORT=abc` → exit 1 with `Invalid PORT "abc"...` (`serve.mjs:24-29`); EADDRINUSE exits 1 with guidance (`serve.mjs:183-190`); bind `127.0.0.1` loopback only, default 4174 (`serve.mjs:21-22`).
- **Shutdown:** external `child.kill('SIGTERM')` on win32 → `{code:null, signal:'SIGTERM'}` (libuv TerminateProcess; handler not invoked on Windows), port closed/refused, zero leftover `serve.mjs` child. In-process `process.emit('SIGTERM')` exercised handler (`serve.mjs:200-212`): logged `Received SIGTERM; stopping SimPulse server...`, exit 0. Handler closes server, calls `closeAllConnections()`, 1.5 s unref fallback timer.
- **Commands / exit codes:** `npm run check` = 0; `npm run validate` = 0 (`Team validation PASSED (schema v1.7): 10 agents, 10 playbooks, 10 templates, 3 reasoning profiles valid.`); `npm --prefix apps/stock-mvp run check` = 0; `git diff --quiet HEAD -- vercel.json scripts/build-dist.mjs package.json` = 0.
- **Ports 4173/4174:** both were already listening before this audit (4173 PID 25288; 4174 PID 39580 running pre-existing `node apps/stock-mvp/serve.mjs`) and were never contacted, signaled, or stopped. My test listeners ran only on ephemeral ports and all exited.

### Runbook
- **Start:** `node apps/stock-mvp/serve.mjs` → `http://127.0.0.1:4174` (or `npm --prefix apps/stock-mvp start`, `apps/stock-mvp/package.json:8`). Currently 4174 is held by pre-existing PID 39580, so a second default launch exits 1 (EADDRINUSE) until that owner stops it.
- **Port override:** `PORT=4180 node apps/stock-mvp/serve.mjs`; PowerShell `$env:PORT=4180; node apps/stock-mvp/serve.mjs`; `PORT=0` = ephemeral port. Env vars: `PORT` (optional), `QUIET=1` (suppresses request logs, `serve.mjs:132`). No secrets required.
- **Rollback:** delete untracked `apps/stock-mvp/` (and optionally `runs/2026-12-29-stock-mvp/`). No root/deploy/config file was modified, `dist/` was not rebuilt, so AgentRoster remains byte-identical at `HEAD` and its deploy path is unaffected. Recovery needs no rebuild; if desired `npm run build` reproduces the same 6-file `dist/`.

### Findings
- **P0 / P1 / P2:** none.
- **P3-1 CI coverage:** root `package.json:11` `check` covers `website/*` + `scripts/build-dist.mjs` only, not `apps/stock-mvp/*`; app has its own check (`apps/stock-mvp/package.json:9`, exit 0). Advisory — leave root untouched per brief.
- **P3-2 Header parity:** `serve.mjs:32-33` CSP omits Vercel baseline directives `font-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'` (`vercel.json:19`) and `Permissions-Policy` (`vercel.json:16`); local CSP matches its own meta tag and `X-Frame-Options: DENY` covers legacy framing. Acceptable for loopback demo; optional hardening.
- **P3-3 Platform/ops caveats:** Windows external SIGTERM/SIGINT terminates without running graceful handler (no orphan left; POSIX path verified via in-process emit). `serve.mjs:196` logs absolute local root path at startup — avoid pasting raw startup logs into shared artifacts. HSTS intentionally absent on local HTTP.

### QA Gate Self-Check
- [x] Every material claim traces to a cited repo file/line or command output above.
- [x] No invented stats, quotes, credentials, or local personal paths included.
- [x] All caveats preserved (Windows signal emulation, pre-existing 4174 listener, `dist/` not rebuilt).
- [x] Scope respected: read-only audit; only this file written; ports 4173/4174 untouched; no commits/subagents.
