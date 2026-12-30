# Full-Stack Developer Audit — Schema v1.6 CEO PBKDF2 Auth & Run Seeding

## 2. Agent -> Downstream Handoff

```yaml
run_id: 2026-12-29-live-t3-ceo-test
agent_id: full-stack-developer
model_used: opencode/deepseek-v4.1-flash-free
reasoning_option: max
status: complete
confidence: high
retry_count: 0
inputs_read:
  - agents/full-stack-developer.md
  - templates/handoff.md
  - runs/2026-12-29-live-t3-ceo-test/00-brief.md
  - package.json
  - team.json
  - website/app.js
  - website/build.mjs
  - website/data.js
  - website/index.html
outputs_written:
  - runs/2026-12-29-live-t3-ceo-test/01-full-stack-developer.md
qa_gate: pass-with-notes
next_recommended_agent: qa-reviewer
```

### Summary
- **PBKDF2 auth matches spec:** `website/app.js:1833-1844` generates a random 16-byte salt via `crypto.getRandomValues` and derives 256 bits with PBKDF2-SHA256 at 100,000 iterations, matching `team.json` `ceoGate.authNotice` and `website/index.html:224`.
- **Credential handling is sound for a local-only gate:** signup validates name, email, password >=8 chars, and confirmation, deduping case-normalized emails (`website/app.js:2222-2237`); login lowercases email, derives with stored salt, and compares hex digests via `safeHexEqual` (`website/app.js:1814-1823`, `2262-2285`); both login failure paths return the same "Invalid email or password." message (`website/app.js:2274-2284`).
- **Approval gate:** `recordCeoDecision` forces auth via `currentCeo()` and the auth modal (`website/app.js:1972-1980`); rendered approval fields pass through `esc()` (`website/app.js:2533-2578`).
- **Run seeding works and is injection-safe:** `website/build.mjs:869-911` scans `runs/`, derives title/summary/`qa_gate`/`agent_id`, and `website/build.mjs:947-950` escapes `<`, U+2028, U+2029 before embedding `website/data.js`; committed data has 4 real runs matching the 4 committed run folders.
- **`npm run check` passes:** exit code 0 (syntax checks only; no runtime/unit tests in that script).

### Verified Facts vs Assumptions
- **Observed Facts:** citations above; `npm run check` ran six `node --check` targets and exited 0; `website/data.js:3389` seeds `2026-12-29-agi-integration`, `2026-12-28-team-office`, `2026-12-28-smoke-test`, `2026-12-28-agent-website`; `2026-12-29-live-t3-ceo-test` is untracked and not yet in `website/data.js`.
- **Notes / Risks (P2-P3):**
  - `website/app.js:2593` + `5309-5316`: "Reset seed runs" is rendered/handled without a `currentCeo()` check, so a guest can wipe localStorage approvals (the `recordCeoDecision` path itself is gated).
  - `website/app.js:2253`, `1967`, `2008`: boolean returns from `saveCeoUsers`/`saveApprovals` are ignored; a localStorage write failure still reports success.
  - `website/app.js:2269-2284`: unknown-email login skips PBKDF2 (local timing enumeration); no lockout/rate limit, no session expiry, and localStorage is user-forgeable (acknowledged in `team.json` `ceoGate.authNotice`).
  - `website/build.mjs:884`: `primaryMd` is the alphabetically last `.md`; once this run writes `99-ceo-approval.md`, that file (not the brief/synthesis) becomes the seed title/summary. The live folder currently holds only `00-brief.md`.
  - `website/build.mjs:877-909`: failed/blocked runs are not filtered by `qa_gate`; `submittedAt` is synthetic `T18:00:00Z` (`906`); undated folders use `new Date()` (non-deterministic build).
  - `website/app.js:1904-1911`: approvals seed once into localStorage; rebuilt repo runs appear only after "Reset seed runs", which discards prior decisions.
- **Assumptions:** local single-browser threat model is accepted per `team.json`; no browser runtime flow was executed beyond `node --check`.

### Verification / Sources
- `npm run check` from repo root -> exit code **0**; `node --check` covered `website/build.mjs`, `website/serve.mjs`, `website/theme-init.js`, `website/app.js`, `website/data.js`, `scripts/build-dist.mjs`.
- Read-only audit; `git status --short` shows only untracked `runs/2026-12-29-live-t3-ceo-test/`; no source files edited.

### QA Gate Self-Check
- [x] Every material claim traces to a real file, URL, or command output.
- [x] No invented stats, quotes, credentials, or local personal paths leaked.
- [x] All caveats, contradictions, and `[VERIFY]` flags preserved verbatim.
- [x] Scope matches brief; zero unrelated files edited.

### Open Questions / Blockers
- None blocking. Recommend `qa-reviewer` and `security-engineer` triage the unauthenticated queue reset and `primaryMd` selection before rebuilding seeds with this run.
