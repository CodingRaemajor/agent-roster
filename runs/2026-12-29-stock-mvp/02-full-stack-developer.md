# 02-full-stack-developer — SimPulse Mock Stock Market App MVP

## Handoff (§2, `templates/handoff.md`)
```yaml
run_id: 2026-12-29-stock-mvp
agent_id: full-stack-developer
model_used: opencode/deepseek-v4.1-flash-free
reasoning_option: max
status: complete
confidence: high
retry_count: 0
inputs_read:
  - runs/2026-12-29-stock-mvp/00-brief.md
  - runs/2026-12-29-stock-mvp/01-researcher.md
  - runs/2026-12-29-stock-mvp/01-analyst.md
  - runs/2026-12-29-stock-mvp/01-ui-ux-designer.md
  - runs/2026-12-29-stock-mvp/01-marketing-agent.md
  - runs/2026-12-29-stock-mvp/01-personal-agent.md
  - agents/full-stack-developer.md
  - templates/handoff.md
  - templates/pr-checklist.md
  - AGENTS.md
  - website/serve.mjs
outputs_written:
  - apps/stock-mvp/index.html
  - apps/stock-mvp/styles.css
  - apps/stock-mvp/mock-data.js
  - apps/stock-mvp/app.js
  - apps/stock-mvp/serve.mjs
  - apps/stock-mvp/package.json
  - runs/2026-12-29-stock-mvp/02-full-stack-developer.md
qa_gate: pass
next_recommended_agent: qa-reviewer
```

### Summary
- Built the complete zero-dependency **SimPulse** MVP in `apps/stock-mvp/`: semantic HTML shell, WCAG-AA dark/light CSS, deterministic synthetic market + accounting engine (`mock-data.js`), DOM/state controller (`app.js`), and a hardened zero-dep static server (`serve.mjs`) on `http://127.0.0.1:4174`.
- Every Stage 1 input is now present and implemented, including the coordinator's two add-ons: **`Order ID` (`ORD-0001` style) is the first Trade Ledger column** (open orders and fills share one sequence), and the **footer caveat** carries Eli's exact sentence. `01-researcher.md` is present, so Stage 1 is **5/5 complete**.
- All 8 `P_24` quotes match the analyst table exactly; multi-lot accounting is zero-drift; limit-order reserves/cancel/trigger logic and all invalid-input guards are Node-verified; the UI passed a 142-check headless-Chromium flow (desktop + mobile) with zero unexpected console warnings/errors.
- Self-testing found and fixed four real defects before handoff: a sticky Order Ticket overlay that intercepted clicks on the Open Limit Orders card, missing focus restoration when the last open order is canceled, clipped empty-state table text at 390px, and a clipped `Realized P&L` ledger column at 1440px (see "Defects caught & fixed").
- Zero edits outside `apps/stock-mvp/` and this run folder; zero subagents; no git commit/push/deploy; no secrets or personal paths added; no orphan test servers left running.

## Files Delivered

| File | Purpose |
|---|---|
| `apps/stock-mvp/index.html` | Semantic shell (skip link, persistent disclaimer banner, header controls, 3-column main, footer caveat) + exact CSP `<meta>` + inline SVG data-URI favicon + `<script src="mock-data.js">` then `<script src="app.js">` (both `defer`). Zero inline script, zero `on*=` handlers, zero external URLs (only the SVG namespace inside the favicon data URI). |
| `apps/stock-mvp/styles.css` | Dark/light token sets, 3-col desktop grid, single column `<=899px`, 3px `--focus` rings on `:focus-visible`, `>=44px` tap targets, `prefers-reduced-motion` handling, sticky disclaimer banner, table empty-state handling, focus/selected states. |
| `apps/stock-mvp/mock-data.js` | Pure deterministic engine: `INITIAL_CASH=100000.00`, `SEED=20261229`, `round2`, `mulberry32`, 8 tickers, 24-step open, `1D/1W/1M/1Y` series, `stepMarket`, `validateOrder`, `placeOrder`, `executeFill`, `processLimitOrders`, `cancelOrder`, `recordEquity` (120 cap), `computeSummary` (drift), reserve helpers, `formatOrderId`, formatting. Exposes `window.SIMPULSE_DATA` and `module.exports`. |
| `apps/stock-mvp/app.js` | DOM/state controller: persistence + strict `sanitizePersisted` rebuild, zero-drift replay check, theme toggle, tick controls (`Pause/Start Ticks`, `+1 Tick`, 2.5 s auto, reduced-motion aware), watchlist search, inline SVG price chart with ARIA tabs + pointer/keyboard crosshair, equity curve, summary + allocation bar, holdings, ledger with `Order ID`, open limit orders + cancel, order ticket with presets/validation/`aria-live` feedback, inline two-step reset confirm, `esc()` on every dynamic text/attribute. |
| `apps/stock-mvp/serve.mjs` | Zero-dependency ESM static server on `127.0.0.1:4174` (`PORT` override validated), explicit 4-file allowlist, guarded `decodeURIComponent`, null-byte/backslash/dot-segment rejection + resolved root-prefix check, GET/HEAD only (405 + `Allow: GET, HEAD`), `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, CSP header identical to `index.html`, clean SIGINT/SIGTERM shutdown. |
| `apps/stock-mvp/package.json` | **Support manifest only** (`private: true`, `"type": "commonjs"`, `start`/`check` scripts, zero dependencies). Required because root `package.json` is `"type": "module"`, which would make Node treat `mock-data.js` as ESM and break `require()` in Node-side verification. `serve.mjs` stays ESM via `.mjs`; browser loading is unaffected. |

## Stage 1 → Implementation Mapping (spot-check for QA)

| Requirement (source) | Where implemented |
|---|---|
| Persistent banner exact text `SIMULATED PAPER TRADING — NOT REAL PRICES OR FINANCIAL ADVICE` (`00-brief.md`, `01-marketing-agent.md`) | `index.html` `.top-banner[role=note]`, sticky at top in `styles.css` |
| Footer caveat exact sentence (coordinator add-on) | `index.html:336` `.footer-caveat` (verbatim: "Educational simulation only — no live market feed, brokerage execution, slippage, regulatory fees, dividends, or SIPC/FDIC protection; past simulated performance does not guarantee future results.") |
| CSP: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'none'` | `index.html:6` meta and `serve.mjs` `CSP` header (verified byte-identical) |
| Ledger `order_id` schema (`01-researcher.md` S3, coordinator add-on) | `mock-data.js` `formatOrderId`/`nextOrderSeq`; `app.js` `renderLedger` first column `Order ID`; both open orders and fills share one ID |
| Tokens dark `#0B0C10/#111318/#E2E8F0/#38BDF8/#10B981/#EF4444`, light `#FFFFFF/#0F172A/#0369A1/#047857/#DC2626` | `styles.css` `:root` / `[data-theme="light"]` |
| 3-col desktop `260px 1fr 340px`; 1-col `<=899px`; no overflow at 390px | `styles.css` `.app-grid` (see Deviations for the fluid clamp below 1440px) |
| Deterministic engine, zero commissions, average-cost basis, zero drift, reserves, 120-pt cap (`01-analyst.md`) | `mock-data.js` §1–§3 |
| Watchlist search, inline SVG chart `1D\|1W\|1M\|1Y` tabs + crosshair, equity curve, ticket presets, open limits + cancel, holdings click-to-select, reset confirm (`01-ui-ux-designer.md`, coordinator brief) | `app.js` + `index.html` + `styles.css` |
| Colorblind-safe change text `▲ +x.xx%` / `▼ -x.xx%` / `± 0.00%` | `app.js` `trendArrow`, `arrowPct`; verified on every watchlist row |
| Marketing empty-state / confirmation copy | Holdings, ledger, and order feedback copy used verbatim except the coordinator-approved fix of the marketing typo `buy/screen` → `buy/sell ticket`; partial-sell confirmation uses "Position reduced in portfolio." + proceeds sentence |
| CEO checklist flows (`01-personal-agent.md` steps 1–10) | All exercised in the Chromium flow test (ticker switching, 1D/1W/1M/1Y, buy 10, sell partial/full, validation, P&L updates, ledger, theme persistence, reset) |

## Architecture Decisions & Deliberate Deviations
1. **Extra `apps/stock-mvp/package.json`** (not in the required 5-file list): justified in the table above. QA/devops can ignore it at runtime — the app still works by opening `index.html` or running `node apps/stock-mvp/serve.mjs` from the repo root with no install step.
2. **Engine/UI split:** all money math and validation live in pure `mock-data.js` functions; `app.js` never computes P&L itself. This is what made Node-side zero-drift verification possible without a DOM.
3. **Shared order-ID sequence:** `portfolio.nextOrderSeq` issues `ORD-0001…` for both queued limits and immediate fills. A resting order keeps its ID when it later fills, so ledger `order_id` matches the open-order ID the user saw. Cancelled orders consume their ID (never reused).
4. **Fluid desktop tracks below 1440px:** `clamp(210px,22vw,260px) minmax(0,1fr) clamp(280px,29vw,340px)`. At `>=1440px` computed tracks are exactly `260px / 1fr / 340px` (verified); at 1024px they resolve to `225.27px / 429.78px / 296.95px`, preventing the middle chart column from collapsing on smaller desktops/tablets. Deviation from the literal fixed tracks in `01-ui-ux-designer.md`, intentional.
5. **Chart tabs use the WAI-ARIA tabs pattern:** `role="tab"` + `aria-selected` + `aria-controls` + roving `tabindex` (arrow/Home/End keys, Enter/Space, automatic activation), not `aria-pressed`, because `aria-pressed` is invalid on `role="tab"`. The UI spec listed both; the tabs pattern is the accessible one.
6. **Light-theme focus token:** `--focus` is `#22D3EE` in dark (spec) and `#0E7490` in light so the 3px ring stays visible (contrast) on white; dark loss text uses `--loss-ink: #F87171` (same hue, AA on `#111318`) while base `--loss` tokens keep the spec hexes.
7. **Order Ticket is not sticky:** the UI spec suggested sticky, but the ticket card is nearly viewport-height and its sticky offset visually covered the sibling Open Limit Orders card, intercepting Cancel clicks (reproduced in headless Chromium). Removed sticky for `.ticket-card`; the right column scrolls normally. The watchlist column keeps its nominal `position: sticky` rule (inert because its grid parent is content-height, so no overlap risk).
8. **Persistence key `simpulse.state.v1`:** stores `{version:1, savedAt, theme, selected, timeframe, marketTick, portfolio}`. On load, saved state is rebuilt from scratch by `sanitizePersisted` (fresh objects only, quantization checks, reserve integrity, ID regex, size caps), the market is replayed from tick 24 to `marketTick` (max 5000), and a final `computeSummary(...).drift === 0` check either accepts it or discards it with a visible notice. A `pagehide` save keeps the latest in-memory state. Every `catch` is bound and surfaces a visible `#storage-notice` plus a `console.warn` — zero silent catches.
9. **Price/equity charts are inline SVG** rebuilt at the measured container width (1:1 CSS px viewBox, re-rendered on debounced resize) so axis labels stay legible at 390px; dynamic inline `style` is only used for tooltip position and allocation-bar segment widths (allowed by `style-src 'unsafe-inline'`).
10. **Reset is an inline two-step confirm** (`#reset-btn` → `#reset-confirm` group with Yes / Keep my account, Escape closes and restores focus); `window.confirm/alert/prompt` appear nowhere in the code (static audit: 0 call sites).

## Defects Caught & Fixed During Verification
| Defect | Root cause | Fix |
|---|---|---|
| Cancel button on Open Limit Orders unclickable at 1440x900 | `.ticket-card` was `position: sticky`; once the orders card scrolled up it sat under the stuck ticket/feedback box and Playwright reported `#order-feedback … intercepts pointer events` | Removed the `.ticket-card` sticky rule (`styles.css`) |
| Focus lost after canceling the last open limit order | `renderOrders()` returned early on the empty-queue branch before the refocus code | Empty branch now calls `focusQuietly($('orders-title'))` when a cancel button had focus |
| Holdings/ledger empty-state text clipped at 390px | Empty cell spans a 600/720px-min table; centered text overflowed the visible scrollport | Wrapped empty text in `.empty-msg`; on `<=899px` it sticks to the scrollport left edge and wraps at `calc(100vw - 68px)` (also applied to the pre-JS HTML placeholders) |
| `Realized P&L` ledger column clipped at 1440px | `#ledger-table { min-width: 860px }` exceeded the 766px card interior | Lowered to `720px`; measured `scrollWidth == clientWidth == 766` with all 9 headers visible |
| Order feedback selector mismatch (`showNotice` vs `reportStorageIssue`) | Two helpers named differently during incremental authoring | Unified as `showNotice`; startup/drift/storage failures all use it |

## Verified Facts vs Assumptions
- **Observed Facts (command-verified, see below):** 8/8 `P_24` quotes (`NOVA 189.69`, `AERO 147.42`, `GRID 67.75`, `KAI 93.27`, `LUNA 54.02`, `MINT 118.87`, `SOLR 44.81`, `VECT 248.14`); series lengths 1D=25, 1W=6, 1M=23, 1Y=53; determinism across `createMarket()`/`stepMarket()`; zero drift across multi-lot trading, limit triggers, and a 150-step randomized stress run; equity curve caps at 120; all invalid-input guards; 44/44 server checks; 142/142 browser checks; zero unexpected console errors/warnings; zero horizontal overflow at 390px; computed 1440px grid `260px / 1fr / 340px`; every visible tap target ≥44px at 390px; CSP meta === header; 0 inline handlers/scripts; 0 duplicate IDs; 0 broken `aria-*`/`for` references; 0 orphan test processes.
- **Observed Facts (source):** marketing copy, researcher schema, analyst formulas, UI tokens as cited in the mapping table.
- **Calculated Estimates / Assumptions:** synthetic company names/sectors/vols are the analyst's assumptions; 1W/1M/1Y series are deterministic synthetic history anchored at today's open (so long-horizon values such as `KAI` 1Y range 92.51–569.27 and `SOLR` 1Y min 18.59 are expected artifacts of the seeded geometric walk, not bugs); `formatQty` trims trailing zeros; allocation percentages may sum to 100.00% ± 0.01% due to rounding (asserted `<= 0.05` tolerance in the stress test).
- **Assumptions:** target browsers are evergreen Chromium/Firefox/Safari with `localStorage`, `matchMedia`, ES5-compatible syntax in `app.js`/`mock-data.js` (deliberately `var`/function style for broad compatibility); `serve.mjs` requires Node 18+ (uses `closeAllConnections` behind a feature check).

## Verification / Sources
Environment: Windows PowerShell from repo root, Node `v26.7.0`, Python Playwright with bundled Chromium 1187 (headless). Verification scripts were ad-hoc temp scripts outside the repo (not committed); no repo files other than the deliverables above were created or modified.

| # | Check | Command (repo root) | Result / exit code |
|---|---|---|---|
| 1 | Syntax: `mock-data.js` | `node --check apps/stock-mvp/mock-data.js` | exit `0` |
| 2 | Syntax: `app.js` | `node --check apps/stock-mvp/app.js` | exit `0` |
| 3 | Syntax: `serve.mjs` | `node --check apps/stock-mvp/serve.mjs` | exit `0` |
| 4 | Package script | `npm --prefix apps/stock-mvp run check` | exit `0` (all three `node --check` pass) |
| 5 | Engine verification (Node `require('./apps/stock-mvp/mock-data.js')`) | ad-hoc script: **15 checks** — constants; 8 `P_24` quotes + 1D last points; series lengths; `createMarket` determinism; `stepMarket` determinism/labels; `round2(-0.001)` not `-0`; multi-lot buy/buy/partial-sell/limit/cancel/marketable-limit/full-exit with `ORD-0001…ORD-0008`; resting limit buy+sell trigger at market price with preserved IDs; 120-pt cap trim; 14 invalid qty values → `QTY`; invalid limits → `LIMIT`; min valid `0.01`; short-sell/oversell/cash/ticker/side/type guards incl. exact-cash boundary; `formatOrderId` padding; 150-step interleaved stress with drift check every step | **15 passed, 0 failed**, exit `0`. Stress: `tick=174 trades=66 open=18 equity=101024.07 realized=218.41 unrealized=805.66 drift=0`; every step `drift === 0`, `equity === round2(cash + invested)`, `reservedCash <= cash`, `availQty >= 0`, unique `ORD-` IDs |
| 6 | Static DOM/CSP audit | ad-hoc Node script scanning `index.html`, `styles.css`, `mock-data.js`, `app.js`, `serve.mjs` | 93 IDs in HTML, 76 referenced by `app.js` (the 4 "missing" are `chart-crosshair/crosshair-v/crosshair-h/crosshair-dot`, created dynamically by `renderPriceChart`); 0 duplicate IDs; 0 broken `aria-labelledby/aria-describedby/for` refs; 0 inline `on*=`; 0 inline `<script>`; 54 `esc(` calls; 0 `https?://` in JS/CSS and only 1 in HTML (SVG xmlns inside the favicon data URI); 0 `confirm/alert/prompt` calls; 0 `__APP_PART_` markers; `cspMetaMatchesServer: true` |
| 7 | Server smoke (real `node apps/stock-mvp/serve.mjs` child process) | ad-hoc Node `http.request` script: default port, `PORT=abc` rejection, `PORT=4187` override, 6 GET routes, HEAD, 33 traversal/encoding/disallowed paths, 5 non-GET/HEAD methods, shutdown/port-closed check | **44 passed, 0 failed**, exit `0`. `/`, `/index.html`, `/styles.css`, `/mock-data.js`, `/app.js`, `/index.html?cachebust=1` → 200 with expected `Content-Type`, `Content-Length`, `Cache-Control: no-store`, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, exact CSP; HEAD `/styles.css` → 200 empty body same length; 404 on `/serve.mjs`, `/package.json`, `/foo`, `/styles.CSS`, `//index.html`, `/../package.json`, `/%2e%2e/package.json`, `/..%2fpackage.json`, `/..%5cpackage.json`, `/styles.css%00.js`, `/index.html%00`, `/%00`, `/styles.css%ZZ`, `/index.html%2`, `/./index.html`, absolute-form URL, etc.; POST/PUT/DELETE/PATCH/OPTIONS → 405 + `Allow: GET, HEAD`; invalid `PORT=abc` → exit `1` with message; child stopped and port returned `ECONNREFUSED`; `PORT=4187` served 200 |
| 8 | Browser flows (headless Chromium, Playwright) | ad-hoc Python script against the running server; viewports `1440x900` (reduced-motion and default-motion contexts), `390x844`, plus layout probes at 1024x768 and corrupted-storage contexts | **142 passed, 0 failed**, exit `0`; zero unexpected console errors/warnings/pageerrors (only 4 expected `SimPulse notice:` warnings from the 4 intentionally corrupted-storage boots). Covered: banner/skip link/footer caveat/empty-state copy; 8 quotes + colorblind-safe arrows/signs; search + clear + no-match; tabs (click, ArrowRight/Left/Home/End, `aria-selected`, `aria-labelledby`); crosshair focus + Arrow/Home/Escape + pointer move/leave + SR summary; invalid qty `0,-1,"",abc,1e309,0.004` and invalid limit `0,-1,"",NaN,Infinity,0.004` with `aria-invalid`, focus return, no ledger mutation; short-sell/oversell/insufficient-cash errors; market buy `ORD-0001` (copy, ledger, holdings, cash, allocation, equity curve); limit queue `ORD-0002` (reserve $500.00, available cash $97,603.10, note, count), cancel refund + focus; presets (share chips, 25%, Max cash, 50% sell); partial sell `ORD-0003` ("Position reduced…"), full exit `ORD-0004` ("Position removed…"), realized $0.00 at flat price; `+1 Tick` ×3 → Tick 27 with price change; theme toggle + reload persistence of theme/tick/ledger/holdings/timeframe and replayed price; reset confirm open/Escape/Keep/Yes → $100,000.00, Tick 24, empty tables, next order `ORD-0001`; corrupted/invalid JSON, bad-ticker payload (no XSS), tampered cash `+$1.00` → consistency-check notice, reserve > cash payload → rejected, clean reload; default-motion context auto-ticks between 2.5–3 s, Pause/Start works; 1440px no overflow + computed tracks `260px … 340px`; 390px no overflow, single-column grid, no escaping elements outside scroll containers, all tap targets ≥44px, segmented labels ≥44px tall, mobile buy + limit queue; 1024px no overflow (grid `225.27px 429.78px 296.95px`); desktop Cancel click works after sticky removal; 1440px ledger `scrollWidth == clientWidth == 766` |
| 9 | Visual inspection | Full-page screenshots (desktop dark/light, desktop with fills + open limit, 390px mobile fresh + active + scrolled ticket/orders + light, 1024px) reviewed from the browser run | Confirmed layout, hierarchy, tokens in both themes, empty states readable at 390px, ledger `Realized P&L` visible at 1440px. (Full-page captures taken while scrolled showed a sticky-banner duplicate artifact; viewport captures at the same scroll offsets confirmed the banner is correctly pinned at the top and the skip link stays off-screen at `top: -80px` unless focused.) |
| 10 | Orphan-process check | `Get-CimInstance Win32_Process` filtered for `stock-mvp[\\/]serve\.mjs` and Playwright/headless Chromium | `0` matching processes after all tests (only the pre-existing `website/serve.mjs` preview process remains, untouched) |
| 11 | Scope hygiene | `git status --short` | Only `apps/` (new, contains only `apps/stock-mvp/`) and the handoff added by this task; pre-existing user modifications to `AGENTS.md`, `README.md`, `memory/episodic-log.md`, `team.json`, `website/*`, and other untracked run folders left untouched |

## PR & Release Readiness Checklist (`templates/pr-checklist.md`)
### Scope & Hygiene
- [x] Diff contains only changes needed for the stated goal (`apps/stock-mvp/*` + this handoff); no unrelated refactors, debug files, or source edits outside `apps/stock-mvp/`. The nested `package.json` is the one supporting file and is explained above.
- [x] Existing repo conventions matched: classic browser scripts exposing a global, `serve.mjs` modeled on `website/serve.mjs` (ESM, zero deps, same shutdown pattern), ES5-style functions in browser code, repo-relative docs.
- [x] Zero hardcoded secrets, API keys, tokens, or personal local paths in any deliverable (regex scan of all six delivered files plus this handoff for Windows/macOS user-profile path prefixes, the local username, `TODO`, `FIXME`, `debugger`, and part markers → 0 hits; only server `console.log` request/start/stop lines exist in `serve.mjs`).
- [x] `.gitignore` — no generated temp/secret/build artifacts are produced by this app; verification scripts lived outside the repo and nothing needs ignoring.
### Security & Reliability
- [x] External inputs validated at boundaries: `validateOrder` on every ticket submission; `sanitizePersisted` on every `localStorage` read; allowlist + decode/null-byte/segment/root-prefix guards on every request.
- [x] Dynamic HTML escaped: every dynamic value in the 13 `innerHTML` templates passes through `esc()` or is a fixed-format number from `toFixed`/engine formatting; `textContent` used elsewhere; CSP forbids inline/remote script, `connect-src 'self'`, `form-action 'none'`; `X-Frame-Options: DENY`.
- [x] Failure states surface clearly: inline field errors (`aria-invalid` + `role="alert"`), `aria-live="polite"` order feedback, visible `#storage-notice` for storage/corruption/drift/startup failures, 404/405/500 responses; zero empty or silent `catch` blocks (all 5 catch sites bound and logged/noticed).
- [x] No orphan background processes or temporary test servers left running (verified after the final run).
### Verification Evidence
- [x] Syntax/lint/typecheck: `node --check` ×3 exit `0`; `npm --prefix apps/stock-mvp run check` exit `0`.
- [x] Targeted unit/runtime tests: engine 15/15 (exit 0), server smoke 44/44 (exit 0), browser flows 142/142 (exit 0), static audit clean.
- [x] Production build: not applicable (zero-dependency static app; no build step). Offline behavior verified implicitly — all assets load from `127.0.0.1:4174`, zero external requests (Playwright console/network showed no CSP violations or failed loads).
- [x] Untested surfaces named explicitly: see Caveats below.
### Docs & Rollback
- [x] README/env notes: no root docs modified (out of scope). Environment variables: optional `PORT` (default `4174`, integer `0–65535`), optional `QUIET=1` (silences request logs in `serve.mjs`). `apps/stock-mvp/package.json` documents `start` and `check` scripts. In-app help text (ticket hints, banner, footer caveat) ships in `index.html`.
- [x] Rollback path: delete `apps/stock-mvp/` and `runs/2026-12-29-stock-mvp/02-full-stack-developer.md`; no existing tracked file, config, dependency, or database was modified. Persisted browser state is confined to `localStorage['simpulse.state.v1']` (Reset in-app, or clear site data).

## QA Gate Self-Check
- [x] Every material claim traces to a real file, command output, or the two verification logs summarized above; quoted metrics (`P_24`, stress line, check counts, computed grid tracks) come directly from command output.
- [x] No invented stats, quotes, credentials, URLs, or personal local paths in this handoff or the deliverables.
- [x] All caveats and `[VERIFY]` flags preserved: marketing's `[VERIFY]` proof register is untouched in `01-marketing-agent.md`; the legal-review item ("Not real prices or financial advice" phrasing vs SEC guidance) remains open for the CEO/legal reviewer; no legal advice is claimed.
- [x] Scope matches the brief: only `apps/stock-mvp/*` + this handoff; zero unrelated files edited; no commits/pushes/deploys; no subagents.

## Caveats & Untested Surfaces
- **Browser coverage:** verified in headless Chromium 1187 only. Firefox, Safari/WebKit, Edge-branded UI, and real mobile browsers were **not** run. The code avoids modern-only syntax in browser scripts, but cross-engine rendering (e.g., sticky `.empty-msg` inside a scrollable table, SVG `viewBox` text metrics, `backdrop`-free shadows) has not been observed outside Chromium.
- **Accessibility tooling:** ARIA roles/states, focus order, focus restoration, and live regions were exercised programmatically and via DOM assertions; no real screen reader (NVDA/JAWS/VoiceOver) or automated axe scan was run, and contrast ratios were taken from the spec's token table plus visual review rather than recomputed per element.
- **Spec deviations to review:** fluid grid clamp below 1440px (exact 260/1fr/340 at ≥1440), `role="tab"` + `aria-selected` instead of `aria-pressed`, light `--focus: #0E7490`, non-sticky Order Ticket (overlap fix), extra `apps/stock-mvp/package.json`. If QA insists on literal fixed `260px 1fr 340px` at all `>=900px` widths, changing `.app-grid` is a one-line CSS edit — at 900–1200px the chart column becomes narrow and tables scroll horizontally, which is why it was made fluid.
- **Synthetic history:** 1W/1M/1Y are deterministic seeded walks calibrated to the spec, not realistic market data; long-horizon outliers (noted above) are expected. No live feeds, dividends, splits, fees, slippage, or taxes exist by design.
- **Persistence edge:** the `pagehide` save means a live-tab manual edit to `localStorage` is overwritten on reload by the current in-memory state; corruption/tampering is only observed when storage is invalid at boot (tested via fresh contexts). Multiple simultaneous tabs are last-writer-wins (no `storage` event sync) — acceptable for MVP, worth noting for `qa-reviewer`/`security-engineer`.
- **Testing artifacts not shipped:** the Node/Python verification scripts and screenshots live outside the repo and are not part of the deliverable; `03-qa-reviewer`, `03-security-engineer`, and `03-devops-engineer` should re-run their own independent checks from the commands listed above.

## Open Questions / Blockers
- None blocking (`status: complete`).
- **For QA/coordinator:** confirm acceptance of the five spec deviations above (fluid grid, tabs ARIA pattern, light focus token, non-sticky ticket, support `package.json`).
- **For CEO/legal:** marketing's `[VERIFY]` item on whether the disclaimer phrasing aligns with SEC paper-trading guidance remains a legal-review question, not a code defect.
- **Handoff caveat resolved:** `01-researcher.md` is now present; Stage 1 inputs are 5/5 complete and its `order_id` schema and simulation-limits findings are reflected in the ledger and footer caveat.
