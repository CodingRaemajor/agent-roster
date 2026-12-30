# 03-qa-reviewer — Independent QA Review: SimPulse `apps/stock-mvp/`

```yaml
run_id: 2026-12-29-stock-mvp
reviewer_agent: qa-reviewer
reviewed_agent: full-stack-developer
reviewed_artifacts:
  - apps/stock-mvp/index.html
  - apps/stock-mvp/styles.css
  - apps/stock-mvp/mock-data.js
  - apps/stock-mvp/app.js
  - apps/stock-mvp/serve.mjs
  - apps/stock-mvp/package.json
verdict: PASS WITH NOTES
```

## Findings
| ID | Severity | Location | Defect / Evidence | Concrete Fix |
|---|---|---|---|---|
| F1 | P2 | `runs/2026-12-29-stock-mvp/01-marketing-agent.md:11-13` | `inputs_read` lists absolute personal Windows paths, violating `00-brief.md:8` ("repo-relative paths only, zero personal Windows paths"). Upstream artifact, not app code. | Coordinator rewrites those three lines repo-relative (one-line edit); brief compliance for Stage 4 packaging. |
| F2 | P3 | `apps/stock-mvp/index.html` (no ticker input) vs `runs/2026-12-29-stock-mvp/01-personal-agent.md:33` | CEO checklist step 6 cites "empty ticker" error, but ticker is selection-only in the UI; the `TICKER` guard exists (`apps/stock-mvp/mock-data.js:391`) yet is unreachable via the form. Checklist item is vacuous, not broken. | Note in `99-ceo-approval.md` that step 6's ticker case is engine-guarded only; or drop from checklist. |
| F3 | P3 | `apps/stock-mvp/mock-data.js:201-203` | 1W/1M/1Y series anchor at today's open, so their last point ≠ current quote (e.g. NOVA 1Y ends `$184.50` while 1D ends `$189.69`); timeframe switch shows a quote discontinuity. Documented in `02-full-stack-developer.md:94` as intended. | Accept as documented, or rebase history last point to `price` before ship. |
| F4 | P3 | `apps/stock-mvp/package.json:1` | 6th file beyond the required 5 (`00-brief.md:13`); justified (`type: commonjs` so Node can `require()` `mock-data.js` under root ESM). Zero runtime impact. | Coordinator approves this documented deviation (alongside `02-full-stack-developer.md:143` grid/ARIA/focus/sticky deviations — all reviewed and sound: fluid grid, `role="tab"`, light `--focus:#0E7490` is the *more* accessible choice, non-sticky ticket fixes a reproduced click-intercept bug). |

No P0/P1 findings. Zero self-grading: verdict issued by `qa-reviewer` (`opencode/mimo-v2.6-flash-free`), distinct from `full-stack-developer`.

## Verification Performed (independent re-runs, repo root, Node v26.7.0)
- `node --check` on `mock-data.js`, `app.js`, `serve.mjs` → all exit `0`; `npm --prefix apps/stock-mvp run check` → exit `0`.
- Logic suite (ad-hoc Node script, `require` of `apps/stock-mvp/mock-data.js`) → **104 pass / 0 fail, exit 0**: 8/8 `P_24` quotes exact (`NOVA 189.69 … VECT 248.14`); 1D=25/1W=6/1M=23/1Y=53; `createMarket()` determinism; `round2` spec cases; invalid qty `0, -1, NaN, Infinity, "", abc, 0.004, 1e309, null, {}` → `QTY`; invalid limits → `LIMIT`; bad ticker/side/type/null input rejected; short-sell → `NO_POSITION`; insufficient cash → `CASH`; exact-cash boundary accepted; zero-drift (`drift === 0`) across scripted multi-lot run, reserve/cancel lifecycle (`availCash` reduced then restored), resting-limit trigger with preserved `ORD-` id, and a **200-step randomized stress with drift/equity-identity/reserve/availQty invariants checked every step**; equity curve ≤120.
- Static audit → **30 pass / 0 fail, exit 0**: 0 duplicate IDs; all `aria-labelledby/describedby/for` resolve; 0 external URLs (SVG ns only); 0 inline `on*=`/`<script>`; 0 `confirm/alert/prompt`; banner/brand/empty-state/confirmation copy byte-exact; `"buy/screen"` typo fixed in both `index.html:231` and `app.js:982`; `Order ID` first ledger column; footer simulation limits (no live feed/brokerage/slippage/regulatory fees/dividends/SIPC-FDIC + past-performance caveat); `▲/▼/±` arrows; both token sets; 3px focus ring; 44px targets; reduced motion; tablist pattern; CSP meta === server header; 54 `esc()` across 13 `innerHTML` sites; every `$(id)` resolves.
- Live server smoke (`node apps/stock-mvp/serve.mjs`, isolated port) → GET/HEAD 200 with exact security headers + banner, 404 for `/serve.mjs`, `/package.json`, encoded traversal, null-byte, double-slash; POST → 405 + `Allow: GET, HEAD`; query strings OK; SIGINT shutdown → `ECONNREFUSED`; 1 initial HEAD assertion failed only because the test compared byte length vs UTF-16 chars — re-verified correct (Content-Length `34207` = disk bytes = GET body).
- Scope: `git status --short` → only untracked `apps/` (contains solely `stock-mvp/`) + run folders; `git status --short -- dist vercel.json` → empty; pre-existing edits (`website/*`, `team.json`, `AGENTS.md`, `README.md`, `memory/episodic-log.md`) predate this run and are untouched. Zero personal paths in `apps/stock-mvp/` (grep → 0 hits).
- Orphans: my test servers (ports 4193/4194) confirmed terminated. One `apps/stock-mvp/serve.mjs` on `:4174` created 22:07:57, *after* `02-full-stack-developer.md` (21:54) — attributed to a parallel Stage-3 agent; left untouched.

## Verdict & Next Action
- **Verdict:** `PASS WITH NOTES` — app meets analyst math (`P_24`, zero-drift, reserves, guards), UI/ARIA/390px spec, marketing copy, researcher `order_id` + footer, and the CEO checklist flows. Ship after coordinator accepts F1 + the documented deviations (F4).
- **Untested surfaces (unverified):** Firefox/WebKit/Edge rendering, real screen reader (NVDA/VoiceOver), automated axe/contrast recomputation, multi-tab localStorage races — inherit `02-full-stack-developer.md:140-145` caveats.

```yaml
# handoff.md §2 (Agent -> Downstream)
run_id: 2026-12-29-stock-mvp
agent_id: qa-reviewer
model_used: opencode/mimo-v2.6-flash-free
reasoning_option: default
status: complete
confidence: high
retry_count: 0
inputs_read:
  - agents/qa-reviewer.md
  - templates/qa-review.md
  - templates/handoff.md
  - runs/2026-12-29-stock-mvp/00-brief.md
  - runs/2026-12-29-stock-mvp/01-analyst.md
  - runs/2026-12-29-stock-mvp/01-ui-ux-designer.md
  - runs/2026-12-29-stock-mvp/01-marketing-agent.md
  - runs/2026-12-29-stock-mvp/01-personal-agent.md
  - runs/2026-12-29-stock-mvp/01-researcher.md
  - runs/2026-12-29-stock-mvp/02-full-stack-developer.md
  - apps/stock-mvp/index.html
  - apps/stock-mvp/styles.css
  - apps/stock-mvp/mock-data.js
  - apps/stock-mvp/app.js
  - apps/stock-mvp/serve.mjs
  - apps/stock-mvp/package.json
outputs_written:
  - runs/2026-12-29-stock-mvp/03-qa-reviewer.md
qa_gate: pass-with-notes
next_recommended_agent: report-writer
```
