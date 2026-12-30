# DevOps / SRE Audit — AgentRoster Deploy Pipeline (`bd87b31`)

## 2. Agent -> Downstream Handoff

```yaml
run_id: 2026-12-29-live-t3-ceo-test
agent_id: devops-engineer
model_used: opencode/deepseek-v4.1-flash-free
reasoning_option: max
status: complete
confidence: high
retry_count: 0
inputs_read: [agents/devops-engineer.md, templates/handoff.md, memory/procedural-lessons.md,
  vercel.json, scripts/build-dist.mjs, .github/workflows/ci.yml, package.json,
  website/index.html, website/serve.mjs, .gitignore, README.md,
  runs/2026-12-29-live-t3-ceo-test/00-brief.md]
outputs_written:
  - runs/2026-12-29-live-t3-ceo-test/01-devops-engineer.md
qa_gate: pass
next_recommended_agent: report-writer
```

### Summary
- Read-only audit of `bd87b31` (parent `ec7c9fe`) confirms pipeline configs are unchanged by the commit; working tree has only untracked `runs/2026-12-29-live-t3-ceo-test/`.
- Isolated-copy `node scripts/build-dist.mjs` exits 0 with exactly the 6 allowlisted files (985.1 kB); all four `?v=` values equal the first-8 SHA-256 of `dist/` bytes.
- Live production HEAD probes confirm all 6 security headers, revalidate-always for `/` + unversioned assets, `immutable` for `?v=` assets, and `/index.html` 308 -> `/`.
- Local isolated checks pass (`build`, `check`, `validate` exit 0), but Vercel build skips `check`/`validate`, and port 4173 is currently occupied by a live `node website/serve.mjs` process.

### Verified Facts vs Assumptions
- **Observed Facts:**
  - `vercel.json:2-7`: `framework: null`, build `node scripts/build-dist.mjs`, output `dist`, `cleanUrls: true`, `trailingSlash: false`; `vercel.json:10-21` sets CSP + 5 security headers on `/(.*)`; `vercel.json:24-27` index `max-age=0, must-revalidate`; `vercel.json:30-36` unversioned assets `max-age=0, must-revalidate`; `vercel.json:39-46` any `?v=` asset `max-age=31536000, immutable`.
  - `scripts/build-dist.mjs:12` defines exact 6-file `PUBLIC_FILES`; `:30-35` cleans `dist/` and copies only those 6; `:14-16,47-51` hashes with SHA-256 and rewrites 4 asset refs (`styles.css`, `theme-init.js`, `data.js`, `app.js`) to `?v=<sha8>`; `:18-23` fails if an expected ref is missing.
  - Real build output (isolated repo copy, current HEAD): `app.js` 306,053 B `5de2c899`; `data.js` 301,964 B `1736f804`; `index.html` 15,253 B; `og-image.png` 239,906 B (`d6916e8f`, no `?v=` ref); `styles.css` 145,191 B `911db916`; `theme-init.js` 337 B `109faf38`; all 4 `dist/index.html` `?v=` values match recomputed hashes. `og:image`/`twitter:image` (`website/index.html:13,19`) reference unhashed `/og-image.png`.
  - Allowlist parity holds: `PUBLIC_FILES` (`scripts/build-dist.mjs:12`) = CI expected array (`.github/workflows/ci.yml:34`); CI check is top-level only and does not assert `?v=` hashes (`.github/workflows/ci.yml:31-39`).
  - CI (`.github/workflows/ci.yml:3-39`) runs on push `main` + PR with Node 22, `npm run build`, `npm run check`, `pwsh validate-team.ps1`, then allowlist. Locally `npm run check` exit 0; `npm run validate` (Windows PowerShell 5.1) exit 0, schema v1.6 (10 agents, 10 playbooks, 10 templates, 3 profiles); `pwsh` is absent locally so CI's exact `pwsh` step was not run verbatim. Vercel build does not run `check`, `validate`, or the allowlist step. `website/index.html` has 0 inline `<script>` tags and `website/app.js` 0 inline `on*=` handlers (CSP `script-src 'self'` compatible).
  - Live probe (`https://agent-roster-iota.vercel.app`; deployed commit not identifiable): `/` 200 `public, max-age=0, must-revalidate` + CSP/HSTS/XCTO/XFO/Referrer-Policy/Permissions-Policy; `/styles.css` 200 `max-age=0`; `/styles.css?v=deadbeef` 200 `max-age=31536000, immutable`; `/index.html` 308 -> `/`; `/og-image.png` 200 `max-age=0`; `/does-not-exist` 404 with security headers.
  - Port 4173: `127.0.0.1:4173` currently listened on by PID 10580 (`node website/serve.mjs`, parent PowerShell PID 3552); starting `node website/serve.mjs` exits 1 with `Port 4173 is already in use`. `website/serve.mjs:20-21` serves `website/` (not `dist/`) on loopback only; `:177-182` sends only `Cache-Control: no-cache` + `nosniff`; `:201-208` exits 1 on `EADDRINUSE`; `:218-230` handles SIGINT/SIGTERM with 1.5 s fallback and `closeAllConnections()`.
  - Rollback: `git log` shows parent `ec7c9fe`; `bd87b31` touched only `website/{app.js,data.js,index.html,styles.css}` + `README.md`. Building an isolated `git archive ec7c9fe` exits 0 with 6 dist files (977.5 kB). `.vercel/project.json` exists (ignored with `dist/` by `.gitignore:1-2`); Vercel CLI 69.10.0 installed; `package.json:14-16` engines `node >=18`, local Node v26.7.0 vs CI Node 22.
- **Calculated Estimates / Assumptions:** `data.js` hash is snapshot-specific (`generatedAt` + run-folder scan in `website/build.mjs`), so builds are non-reproducible and local `npm run build` rewrites tracked `website/data.js`. Risks are static-config/live-probe judgments; no deploy, rollback, or source edits were performed. Vercel branch protection/auto-deploy rules live outside the repo and are assumed default.

### Operational Risks
- **P1 — Deploy not gated on CI:** Vercel publishes from `build-dist.mjs` alone (byte-copies `app.js`), so syntax-invalid JS or schema-invalid roster can deploy even if CI fails. Require CI success before production deploy.
- **P2 — `?v=` rule accepts any value:** any `?v=` query yields 1-year `immutable` (confirmed with `?v=deadbeef`); only correctly hashed HTML links are safe. Tighten `has` matching or document.
- **P2 — Local preview ≠ production artifact:** `npm start` serves `website/`, bypassing `dist/`, hashed refs, 6-file allowlist, and Vercel headers; port 4173 can hold an orphaned/duplicate server (PID 10580 now). Stop via SIGINT/SIGTERM or override `PORT`.
- **P3 — Drift/gaps:** Vercel Node version not pinned in repo; CI allowlist is non-recursive and omits `?v=` hash assertion; `actions/*@v4` are tag-pinned; `og-image.png` is never `?v=`-busted; build-driven `website/data.js` churn dirties the tree and changes hashes per build.

### Verification / Sources
- Isolated repo copy: `node scripts/build-dist.mjs` -> exit 0, 6 files, 985.1 kB; SHA-256 first-8 checks all matched; `npm run check` -> exit 0; `npm run validate` -> exit 0.
- `git archive ec7c9fe` -> `node scripts/build-dist.mjs` -> exit 0, 6 files, 977.5 kB; `git status --porcelain` -> only untracked `runs/2026-12-29-live-t3-ceo-test/`.
- `node website/serve.mjs` -> exit 1 (`Port 4173 is already in use`); port probe -> PID 10580 listener. Live `curl -I` probes against `/`, `/styles.css`, `/styles.css?v=deadbeef`, `/index.html`, `/og-image.png`, `/does-not-exist`.

### QA Gate Self-Check
- [x] Every material claim traces to a real file, URL, or command output.
- [x] No invented stats, quotes, credentials, or personal local paths (repo-relative paths only).
- [x] Caveats preserved: CI `pwsh` step not run verbatim locally; live deployment commit unverified; no deploy/rollback executed.
- [x] Scope matches brief; only `runs/2026-12-29-live-t3-ceo-test/01-devops-engineer.md` written.

### Open Questions / Blockers
- Rollback path for operator (not executed): promote the last good deployment in Vercel Dashboard (instant, no rebuild), or `git revert bd87b31 && git push origin main` (triggers Vercel rebuild). Confirm which to use if CEO requests rollback; decide whether to require CI checks and pin Node for Vercel.
