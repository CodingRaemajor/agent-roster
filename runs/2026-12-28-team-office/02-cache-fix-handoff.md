# Team Office Cache-Busting & Dedup Fix — Handoff

```yaml
run_id: 2026-12-28-team-office
agent_id: full-stack-developer
model_used: antigravity/gemini-helium
reasoning_option: xhigh
status: complete
confidence: high
retry_count: 0
inputs_read:
  - AGENTS.md
  - agents/full-stack-developer.md
  - templates/handoff.md
  - scripts/build-dist.mjs
  - vercel.json
  - website/index.html
  - website/serve.mjs
  - website/app.js
  - website/styles.css
  - website/theme-init.js
  - package.json
  - .github/workflows/ci.yml
  - scripts/validate-team.ps1
  - https://agent-roster-iota.vercel.app/
outputs_written:
  - scripts/build-dist.mjs
  - vercel.json
  - website/app.js
  - website/data.js
  - runs/2026-12-28-team-office/02-cache-fix-handoff.md
qa_gate: pass
next_recommended_agent: qa-reviewer
```

### Summary
- **Confirmed live root cause on `https://agent-roster-iota.vercel.app/`:** `/` served `Cache-Control: public, max-age=0, must-revalidate` with unhashed asset URLs (`theme-init.js`, `styles.css`, `data.js`, `app.js`), while those four JS/CSS files served `public, max-age=300, stale-while-revalidate=86400` and `office-bg.jpg` served `public, max-age=86400, stale-while-revalidate=604800`, letting browsers pair new HTML/JS with stale cached `styles.css` and `data.js`.
- **Atomic content-hash cache busting (`scripts/build-dist.mjs`):** After copying the 6 allowlisted files into `dist/`, hashes `office-bg.jpg`, `styles.css`, `theme-init.js`, and `data.js` (SHA-256 first 8 hex chars), rewrites `src="office-bg.jpg"` in `dist/app.js` before hashing `dist/app.js`, and rewrites all four asset references in `dist/index.html` to `?v=<hash>`. Throws if an expected target reference is missing. Leaves `website/` untouched and keeps the exact 6 allowlisted filenames in `dist/`.
- **Query-aware Vercel cache headers (`vercel.json`):** Explicitly sets `public, max-age=0, must-revalidate` for `/(index\.html)?` and for unversioned `/(styles\.css|theme-init\.js|app\.js|data\.js|office-bg\.jpg)` (`missing: [{ type: "query", key: "v" }]`), and `public, max-age=31536000, immutable` only when `?v=` is present (`has: [{ type: "query", key: "v" }]`). All 6 security headers (`CSP`, `HSTS`, `Permissions-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) remain unchanged.
- **Defensive duplicate-name guard (`website/app.js`):** Added `hasDistinctCharName(agent)` and guarded all combined label sites (Office sidebar, Office detail bar, Office desk `aria-label`/`title`, Agents card heading & `aria-label`, Inspector rail, Inspector `.ins-char-badge`, Playbooks stage node) so missing or identical `characterName` never produces `Role · Role` or `RoleRole` (and guards empty `officeActivity` from printing `undefined`).
- **`website/serve.mjs` check:** Already strips query strings via `new URL(req.url || '/', 'http://localhost').pathname`; no edit needed.

### Verified Facts vs Assumptions
- **Observed Facts:**
  - Live `https://agent-roster-iota.vercel.app/` check (read-only) returned:
    - `/` -> `HTTP 200`, `len=9183`, `CC=public, max-age=0, must-revalidate`, `Age=149`, `XVC=HIT`, unhashed refs `src="theme-init.js", href="styles.css", src="data.js", src="app.js"`.
    - `/index.html` -> `308 Permanent Redirect` (due to `cleanUrls: true`).
    - `/styles.css` -> `HTTP 200`, `len=96361`, `CC=public, max-age=300, stale-while-revalidate=86400`, `.office-stage_count=10`.
    - `/theme-init.js` -> `HTTP 200`, `len=337`, `CC=public, max-age=300, stale-while-revalidate=86400`.
    - `/app.js` -> `HTTP 200`, `len=133773`, `CC=public, max-age=300, stale-while-revalidate=86400`, `charName_fn=1`.
    - `/data.js` -> `HTTP 200`, `len=236729`, `CC=public, max-age=300, stale-while-revalidate=86400`, `"generatedAt": "2026-12-28T20:53:57.248Z"`, `characterName_count=10`.
    - `/office-bg.jpg` -> `HTTP 200`, `len=682519`, `CC=public, max-age=86400, stale-while-revalidate=604800`.
  - Built `dist/` hashes: `office-bg.jpg=bcddcfcf`, `styles.css=ddf97245`, `theme-init.js=109faf38`, `data.js=249f6d71`, `app.js=8a05df89`. Total size: `1132.7 kB` across exact 6 files (`app.js`, `data.js`, `index.html`, `office-bg.jpg`, `styles.css`, `theme-init.js`).
  - Headless Edge CDP verification serving `dist/` with exact `vercel.json` security and query-aware cache headers passed all checks:
    - Browser requested all 5 `?v=<8-hex>` URLs and received HTTP 200.
    - Team Office stage rendered `1091x614`, `office-bg.jpg` loaded (`naturalWidth=1344`), `.office-sidebar-head` `display: flex`, `giantSvgs=0`, all 10 named desks (`Sam`, `Maya`, `Kai`, `Nora`, `Zoe`, `Eli`, `Milo`, `Rhea`, `Dev`, `Juno`).
    - Playbook simulation activated: `"Build and Launch a Feature or Product · Stage 1/5: Eli"` (`active=1, arcs=3, packets=3`).
    - `0` console/runtime errors, `0` CSP violations, `0` HTTP `>=400` errors, `0` duplicate IDs, and `0` horizontal overflow across Office Dark 1440, Office Light 1440, Office Simulation 1440, Agents Grid 1440, Agents Inspector 1440, Playbooks 1440, Config 1440, and Office Mobile 390.
    - Screenshots saved under `%TEMP%\opencode\dist-fix-shots\` (`01-office-dark-1440.png` through `05-office-mobile-390.png`) and visually inspected: desktop dark/light, active simulation arcs, agents grid, and 390px mobile layout all render cleanly.
    - Fallback test serving `data.js` with `characterName` and `officeActivity` stripped passed: `0` duplicated names in Office sidebar, detail bar, desk `aria-label`/`title`, Agents cards (10/10), Inspector rail (10/10, `.ins-char-badge` count `0`), and Playbooks stage nodes (57/57).
    - `website/data.js` changed only its `generatedAt` timestamp from `website/build.mjs` running during `npm run build`.
- **Calculated Estimates / Assumptions:**
  - Vercel's edge `headers` rule evaluation (`has` / `missing` on query key `v`) was verified against Vercel documentation and replicated in the local test server, not yet exercised on live Vercel because deployment is gated to the coordinator.

### Verification / Sources
- `npm run build` -> exit `0` (`Built dist/ (6 public files, 1132.7 kB) [office-bg.jpg=bcddcfcf, styles.css=ddf97245, theme-init.js=109faf38, data.js=249f6d71, app.js=8a05df89]`)
- `npm run check` -> exit `0`
- `npm run validate` -> exit `0` (`Team validation PASSED (schema v1.3): 10 agents, 10 playbooks, 8 templates, 3 reasoning profiles valid.`)
- `verify-dist.mjs` (static hash/allowlist/clean-source/`vercel.json` audit + headless Edge CDP suite) -> exit `0` (`ALL ASSERTIONS PASSED: 0 errors, 0 CSP violations, 0 HTTP errors, 0 duplicate IDs, 0 overflow, 0 duplicate names.`)
- Read-only `Invoke-WebRequest` against `https://agent-roster-iota.vercel.app/` -> confirmed live unhashed URLs and `stale-while-revalidate=86400` / `604800` headers.
- Orphan process check -> `0` stray `agentroster-cdp-` Edge processes remaining.

### QA Gate Self-Check (PR Checklist)
- [x] Root cause fixed with minimal diff (`scripts/build-dist.mjs`, `vercel.json`, `website/app.js`; `website/data.js` timestamp from build).
- [x] Exact 6 allowlisted filenames preserved in `dist/`; `website/` remains unhashed and `file://`-compatible.
- [x] All 6 security headers in `vercel.json` preserved intact.
- [x] Every material claim traces to a real file, live response, or command output; zero secrets or local user paths leaked.
- [x] No commits, pushes, deploys, or nested subagents performed.

### Open Questions / Blockers & Post-Deploy Check
- After the coordinator commits, pushes, and deploys to Vercel, verify live `https://agent-roster-iota.vercel.app/`:
  1. `/` returns `Cache-Control: public, max-age=0, must-revalidate` with `?v=<8-hex>` on `styles.css`, `theme-init.js`, `data.js`, and `app.js`.
  2. Versioned asset requests (`?v=<8-hex>`) return `Cache-Control: public, max-age=31536000, immutable`, while unversioned requests return `Cache-Control: public, max-age=0, must-revalidate`.
  3. Confirm visually on live desktop and mobile that stale browser cache is completely bypassed.
- **Rollback:** Revert the commit touching `scripts/build-dist.mjs`, `vercel.json`, `website/app.js`, and `website/data.js` and redeploy.
- **Untested surfaces:** Safari/Firefox engines and live post-deploy Vercel edge behavior (not yet deployed).
