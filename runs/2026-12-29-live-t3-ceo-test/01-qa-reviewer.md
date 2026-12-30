# QA & Regression Review — schema v1.7 migration, #intro auth gate, CEO approval flow

```yaml
run_id: 2026-12-29-live-t3-ceo-test
reviewer_agent: qa-reviewer
reviewed_agent: full-stack-developer / coordinator (v1.7 migration)
reviewed_artifacts: [team.json, website/app.js, website/index.html, website/styles.css, website/data.js]
verdict: PASS WITH NOTES
```
## Findings (P0 blocker · P1 material gap, fix/waive before ship · P2 maintainability/coverage · P3 polish)
| ID | Sev | Location | Defect / Evidence | Concrete Fix |
|---|---|---|---|---|
| F1 | P1 | agents/qa-reviewer.md:4; agents/report-writer.md:4; agents/researcher.md:4 | v1.7 updated team.json/AGENTS.md/README but these prompt files still declare `Codex (gpt-6.2-sol / gpt-6.1-terra / gpt-6-luna, reasoningEffort)`; children read prompt files first (AGENTS.md rule 3) and can misreport `model_used`. | Rewrite line 4 of each to `opencode/mimo-v2.6-flash-free` `{}`, `opencode/muse-ember-1.1-free` `variant: high`, `opencode/hy4-flash-free` `variant: high`. |
| F2 | P2 | workflows.md:17,19,33,40,42 (+18 more) | All 10 playbook diagrams still label researcher/report-writer/qa-reviewer as Codex models, contradicting team.json v1.7. | Regenerate diagram labels from team.json. |
| F3 | P2 | README.md:132 | Example `delegate_task` payload still shows `codex/gpt-6-luna` for researcher (table at README.md:14-16 was updated). | Swap example target to `opencode/hy4-flash-free`. |
| F4 | P2 | scripts/validate-team.ps1:57-59 | Validator checks only prompt-file existence, not Model Class vs team.json — why `validate` passes despite F1. | Cross-check `agents/*.md` line 4 against `target.model`/`options`. |
| F5 | P2 | runs/2026-12-29-live-t3-ceo-test/00-brief.md:4,18,19,27 | Brief says schema `1.6` + Codex models; live team.json is `1.7` with those three on OpenCode. | Coordinator restates brief as v1.7 or marks rows superseded. |
| F6 | P2 | website/index.html:235; website/app.js:251-265 | Gate is client-side only: every guest loads `website/data.js` (full prompts + team.json raw); `isGatedView` blocks rendering, not reading. Partially acknowledged in data.js `ceoGate.authNotice`. | Treat as UX gate; security-engineer verdict decides launch acceptability. |
| F7 | P3 | website/app.js:2166-2177 | `closeAuthModal()` clears `pendingCallback` but not `authState.pendingRoute` (set app.js:258); a stale route from an Esc-closed gate redirects after a later unrelated login (app.js:2190-2201). | Null `pendingRoute` in `closeAuthModal()` and at `auth-open` (app.js:5256). |
| F8 | P3 | website/app.js:4845 vs 5018 | Inconsistent guest routing: `navigate('office')` redirects guests to intro, but a direct `#office` hash renders office for guests; Office tab looks dead for guests. | Gate `office` in `applyRouteFromHash` or allow it in `navigate`. |
| F9 | P3 | website/index.html:178 vs website/app.js:1826-1828 | Footer claims "works offline from file://" but auth rejects insecure contexts ("https:// or http://127.0.0.1"); untested this run. | Verify PBKDF2 on file://; else qualify footer copy. |
| F10 | P3 | website/index.html:97; website/app.js:2358 | Stale static chip `schema v1.3` (runtime-overwritten at app.js:2694-2697) and intro fallback `'1.6'` after the v1.7 bump. | Update both defaults to `1.7`. |
| F11 | P3 | website/app.js:1974-1980 | If the session expires, `recordCeoDecision` opens login but the callback only re-renders — the approve/changes click is silently dropped. | Re-invoke the decision after re-login via `pendingCallback`. |

## Verification Performed
- `npm run validate` -> **exit 0**: `Team validation PASSED (schema v1.7): 10 agents, 10 playbooks, 10 templates, 3 reasoning profiles valid.` (qa-reviewer = `opencode/mimo-v2.6-flash-free`, options none).
- `npm run check` -> **exit 0** (node --check on build.mjs, serve.mjs, theme-init.js, app.js, data.js, build-dist.mjs).
- `git diff team.json` reviewed hunk-by-hunk: 1.6->1.7; report-writer/researcher/qa-reviewer targets, `allowedOptions`, `reasoningProfiles` overrides migrated to `variant`/`{}`; codex demoted to standby fallback; `website/data.js` regenerated (schemaVersion `1.7` at website/data.js:6).
- Auth traced statically: random 16-byte salt + PBKDF2-SHA256/100k (app.js:1825-1852), constant-time compare (app.js:1814-1823), gated-hash redirect to `#intro` + modal (app.js:5006-5013), sign-up/login validation (app.js:2219-2289), decision history + sign-off markdown (app.js:1972-2057) — no P0/P1 defect found in these paths.

## Verdict & Next Action
- **Verdict:** `PASS WITH NOTES` — no P0/P1 defects in the gate, auth, or CEO decision code paths; P1 F1 is documentation drift.
- **Action:** one targeted fix retry to `full-stack-developer` for F1 (F2-F5 doc sync in same change); F6 awaits security-engineer; F7-F11 backlog.

## Agent -> Downstream Handoff (templates/handoff.md section 2)
```yaml
run_id: 2026-12-29-live-t3-ceo-test
agent_id: qa-reviewer
model_used: opencode/mimo-v2.6-flash-free
reasoning_option: none (default; options {})
status: complete
confidence: high
retry_count: 0
inputs_read: [agents/qa-reviewer.md, templates/qa-review.md, templates/handoff.md, runs/2026-12-29-live-t3-ceo-test/00-brief.md, team.json, website/app.js, website/index.html, website/styles.css, website/data.js, scripts/validate-team.ps1, workflows.md, README.md, AGENTS.md]
outputs_written: [runs/2026-12-29-live-t3-ceo-test/01-qa-reviewer.md]
qa_gate: pass-with-notes
next_recommended_agent: report-writer
```

### Summary
- `npm run validate` and `npm run check` both exit 0; v1.7 schema/profiles/fallbacks are internally consistent in team.json and regenerated data.js.
- No P0 defects; one P1 (F1): three prompt files still declare pre-migration Codex identities, so children may misreport their model.
- `#intro` gate, PBKDF2 auth, and CEO sign-off flow traced clean statically; gate is client-side only (F6, cross-check with security-engineer).
- Five doc-consistency gaps (F2-F5 + brief staleness) and four polish items (F7-F11) logged with file:line.

### Verified Facts vs Assumptions
- **Observed Facts:** exact command outputs above; every finding cites file:line read this run; worktree modifications are AGENTS.md, README.md, memory/episodic-log.md, team.json, website/data.js plus this run folder.
- **Calculated Estimates / Assumptions:** browser behavior (hash routing, modal focus, file:// Web Crypto) is static analysis only — no browser was driven this run; F9 severity assumes file:// behavior per app.js's own error text.
- **Verification / Sources:** `npm run validate` exit 0; `npm run check` exit 0; `git log --oneline -5` (base bd87b31); `git diff team.json README.md AGENTS.md`; grep across agents/*.md, workflows.md, README.md for `gpt-6*`.

### QA Gate Self-Check
- [x] Every claim traces to a real file or command output · [x] no invented stats/credentials/personal paths (repo-relative only) · [x] caveats and untested surfaces stated · [x] scope matched brief; zero source edits, no subagents, no commits.

### Open Questions / Blockers
- F1 needs one targeted fix retry before the CEO gate; F6 needs security-engineer's verdict; F9 needs a manual file:// browser check (not run here).
