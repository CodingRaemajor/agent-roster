# Procedural Lessons (`memory/procedural-lessons.md`)

Reusable engineering, orchestration, and design rules distilled from verified [episodic memories](./episodic-log.md). Agents should read this file before non-trivial tasks.

## PR-001 — Windows PowerShell 5.1 Script Safety
- **Origin:** `EP-001`
- **Rule:** Never rely on `$PSScriptRoot` inside a `param()` default block; resolve it inside the script body. Always brace variables followed by colons (`${name}:$other`), and wrap JSON array fields with `@(...)` when emitting with `ConvertTo-Json`.
- **Check:** Run `npm run validate` on Windows PowerShell 5.1 before finishing script edits.

## PR-002 — Atomic Cache Busting for Static Deploys
- **Origin:** `EP-002`
- **Rule:** Keep `website/` asset URLs unhashed for offline `file://` usage, rewrite `dist/index.html` asset tags to `?v=<sha8>` inside `scripts/build-dist.mjs`, and serve `/` plus unversioned files with `max-age=0, must-revalidate` while reserving `immutable` strictly for `?v=` URLs.
- **Check:** Run `npm run build` and verify `?v=` hashes in `dist/index.html` match `vercel.json` header regexes.

## PR-003 — Explicit Provider Quota Fallback Protocol
- **Origin:** `EP-003`
- **Rule:** Never silently substitute a different model or provider when encountering quota limits or outages. Report the exact error, cite the ordered `fallbackTargets` in `team.json`, and wait for explicit approval before switching.
- **Check:** Confirm `fallbackPolicy.explicitApprovalRequired` remains `true` and `npm run validate` passes with zero duplicate fallback targets.

## PR-004 — Pure Vector / Strict-CSP UI Assets
- **Origin:** `EP-004`
- **Rule:** Prefer original inline SVG + CSS over heavy raster illustrations, and enforce zero inline `<script>` tags or `on*=` attributes so `script-src 'self'` remains unbroken.
- **Check:** Any new file placed in `dist/` must be added simultaneously to `PUBLIC_FILES` in `scripts/build-dist.mjs`, `vercel.json`, and `.github/workflows/ci.yml`.

## PR-005 — Verify Visual Tokens & Mobile Grid Bounds via Screenshots
- **Origin:** `EP-005`
- **Rule:** Always define custom properties for both dark and light themes, clamp CSS Grid tracks wrapping scrollable containers with `minmax(0, 1fr)` / `min-width: 0`, and inspect real headless Chromium screenshots at `1440px` and `390px`.
- **Check:** Assert `0` console errors, `0` CSP violations, `0` duplicate DOM IDs, and `document.documentElement.scrollWidth <= window.innerWidth` at both breakpoints.

## PR-006 — Zero Synthetic Metrics or Unverified Claims
- **Origin:** `EP-006`
- **Rule:** Never display fake uptime percentages, fabricated benchmarks, invented URLs, or claims of "achieving AGI." Every badge, metric, and research claim must map directly to a real config value, command output, or verified canonical source.
- **Check:** Cross-check UI badges and reports against `team.json`, real run outputs, and Tier 1/2 citations before shipping.
