# Security & Privacy Audit — AgentRoster (`2026-12-29-live-t3-ceo-test`)

```yaml
run_id: 2026-12-29-live-t3-ceo-test
agent_id: security-engineer
model_used: antigravity/gemini-helium
reasoning_option: high
status: complete
confidence: high
retry_count: 0
inputs_read:
  - agents/security-engineer.md
  - templates/qa-review.md
  - templates/handoff.md
  - vercel.json
  - runs/2026-12-29-live-t3-ceo-test/00-brief.md
  - website/index.html
  - website/app.js
  - website/theme-init.js
  - website/build.mjs
  - website/serve.mjs
  - scripts/build-dist.mjs
  - dist/index.html
outputs_written:
  - runs/2026-12-29-live-t3-ceo-test/01-security-engineer.md
qa_gate: pass-with-notes
next_recommended_agent: report-writer
```

## Summary
- **Verdict: `PASS WITH NOTES`** — zero `P0` exploitable vulnerabilities found; XSS escaping, CSP (`script-src 'self'`, `form-action 'none'`), and `dist/` secret hygiene are solid.
- The CEO login gate is strictly a **client-side UX/demo boundary**: `dist/data.js` (301.3 kB) ships publicly without auth, and `localStorage` session state has no server-verified token; the UI discloses this honestly (`website/index.html:224`, `website/app.js:2429,2508`).
- Highest items are `P2` defense-in-depth hardening: PBKDF2 iteration count (100k vs. OWASP 600k), unescaped YAML frontmatter interpolation in `buildCeoSignoffMarkdown`, and missing `currentCeo()` guard in `ceo-reset-queue`.

## Threat & Asset Findings (`P0`–`P3`)
| ID | Severity | CWE / Category | Location | Defect / Evidence | Concrete Fix |
|---|---|---|---|---|---|
| S1 | P2 | CWE-602 / Trust Boundary | `website/app.js:1863-1871`, `scripts/build-dist.mjs:12` | `currentCeo()` trusts `localStorage` `userId` with no token/TTL; all roster/playbook/memory data is public in `dist/data.js`. Expected for static demo, but cannot enforce access control. | Keep explicit local-demo notice (present at `website/app.js:2429,2508`); require server-side auth/API before hosting private data or real approvals. |
| S2 | P2 | CWE-916 / Weak KDF Cost | `website/app.js:1842` | `hashPassword` uses PBKDF2-SHA256 with `100000` iterations (16-byte CSPRNG salt, 256-bit output, constant-time `safeHexEqual` at `1812-1823`). Current OWASP guidance is `>=600000` iterations for PBKDF2-HMAC-SHA256. | Bump default iterations to `600000` and store `iterations` per user record for backward-compatible verification. |
| S3 | P2 | CWE-94 / YAML Injection | `website/app.js:2020-2057` | `buildCeoSignoffMarkdown` interpolates `cName`, `cTitle`, `cEmail`, `item.title`, and `item.note` raw into YAML frontmatter (`2033-2040`); newlines/colons can break or inject keys when copied to git. | Quote YAML scalars with `JSON.stringify` or strip `\r\n` before emitting frontmatter lines. |
| S4 | P2 | CWE-862 / Client Guard | `website/app.js:5309-5315` | `ceo-reset-queue` action overwrites `agentroster-approvals` without checking `currentCeo()` (low practical risk since `#view-ceo` is hidden when signed out). | Guard with `if (!currentCeo()) return;` before calling `saveApprovals(seedApprovalsList())`. |
| S5 | P3 | CWE-943 / Selector Escape | `website/app.js:1984` | `document.querySelector('textarea[data-approval-note="' + approvalId + '"]')` interpolates `approvalId` unescaped from `localStorage`. | Use `CSS.escape(approvalId)` or iterate `$$('textarea[data-approval-note]')` and compare `dataset`. |
| S6 | P3 | CWE-338 / Weak ID | `website/app.js:2241`, `website/app.js:2273-2285` | User ID uses `Math.random()`; login returns early on unknown email (async PBKDF2 only on match -> timing delta). | Use `crypto.randomUUID()` (fallback to `getRandomValues`) and run dummy PBKDF2 on unknown email if multi-user backend is added. |
| S7 | P3 | Defense-in-Depth CSP | `vercel.json:16,19-20`, `website/serve.mjs:59-67` | `style-src 'self' 'unsafe-inline'` weakens CSS-injection containment (used for `--agent`/`--ceo-accent`/`--sw` inline styles). HSTS lacks `preload`; local `serve.mjs` sets `nosniff` only (no CSP). | Migrate dynamic theme colors to CSS classes/CSSOM where feasible; keep `script-src 'self'` and `form-action 'none'` (verified compatible with JS `e.preventDefault()` handlers at `website/app.js:5639-5645`). |

## Verified Facts vs Assumptions
- **Observed Facts:** `esc()` escapes `&<>"'` across CEO/approval fields (`website/app.js:42-48,2475-2480,2530-2576,4459-4466`); `sanitizeCeoColor()` allowlists 6 hex colors (`1786-1788`); `renderInline()` blocks non-`http(s)/#/./` links (`484-487`); `website/build.mjs:948` escapes `<` as `\u003c`; zero inline `on*=` handlers in `website/index.html` or `website/app.js`; `dist/` regex scan found 0 API keys, private keys, or personal home paths (only JS var `password =` at `app.js:2224`).
- **Assumptions / Untested Surface:** Production Vercel edge headers and live browser enforcement were not probed over the network; third-party Vercel platform runtime and future backend auth remain out of scope. No dependency CVEs exist in `dist/` (zero runtime npm deps).

## Verification / Sources & Legal Caveat
- Static scans executed (exit `0`): DOM sink/auth grep (`website/app.js`), inline handler check (`website/index.html`, `website/app.js` -> 0 hits), secret/path regex scan (`dist/*` -> 0 leaks), exact line verification (`website/build.mjs:948`, `scripts/build-dist.mjs:12`, `website/app.js:1984,5309`).
- **Disclaimer:** This report is a **technical security-readiness check, not formal legal advice**, penetration test, or SOC 2 / ISO 27001 / GDPR / HIPAA certification; obtain qualified legal/audit sign-off where applicable.

## QA Gate Self-Check
- [x] Every material claim traces to inspected repo-relative `file:line` evidence or command output.
- [x] Zero invented URLs, raw secrets, credentials, or personal Windows paths leaked.
- [x] Honest client-side boundary, untested surface, and legal-disclaimer caveat preserved.
- [x] Read-only scope honored: only `runs/2026-12-29-live-t3-ceo-test/01-security-engineer.md` written; zero source edits or subagents.

## Open Questions / Blockers
- Confirm whether `S2` (PBKDF2 600k), `S3` (YAML quoting), and `S4` (`currentCeo()` guard) should be bundled into a follow-up hardening PR before any multi-user/public expansion.
- **Verdict:** `PASS WITH NOTES` · **Action:** Route to `report-writer` for synthesis into `02-report-writer.md` and `99-ceo-approval.md`.
