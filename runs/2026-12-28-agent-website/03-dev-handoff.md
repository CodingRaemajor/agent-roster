## 2. Agent -> Downstream Handoff

```yaml
run_id: 2026-12-28-agent-website
agent_id: full-stack-developer
model_used: opencode/deepseek-v4.1-flash-free
status: complete
inputs_read:
  - team.json
  - AGENTS.md
  - agents\full-stack-developer.md
  - agents\personal-agent.md
  - agents\analyst.md
  - agents\report-writer.md
  - agents\marketing-agent.md
  - agents\researcher.md
  - templates\handoff.md
  - workflows.md
  - README.md
  - scripts\validate-team.ps1
  - runs\2026-12-28-smoke-test\*.md (6 logs)
  - runs\2026-12-28-agent-website\01-openclaw-reference.md
  - runs\2026-12-28-agent-website\02-copy-handoff.md
  - runs\2026-12-28-agent-website\copy.json
outputs_written:
  - website\build.mjs
  - website\serve.mjs
  - website\index.html
  - website\styles.css
  - website\app.js
  - website\data.js
  - runs\2026-12-28-agent-website\03-dev-handoff.md
next_recommended_agent: none
```

### Summary
- Built a polished, self-contained, zero-dependency static site under `website/` (OpenClaw Control UI + ClawHub directory style, dark-first with a persisted light theme) that lists all 6 agents, 3 providers, 3 playbooks (10 stages, 2 parallel fan-out pairs), and 6 smoke-test logs. It works over `node website/serve.mjs` (`http://127.0.0.1:4173`, `PORT` override) and directly via `file://`.
- `website/build.mjs` is the single generator: it reads `team.json`, `agents/*.md`, `templates/handoff.md`, `workflows.md`, `runs/2026-12-28-smoke-test/*.md`, and `copy.json` and writes `website/data.js` (`window.AGENT_TEAM_DATA = {...}`), embedding the verbatim prompt, `team.json`, handoff template, and workflow sources so the page needs no server and makes zero external requests.
- UI includes the full feature set requested: sticky topbar with Agents | Playbooks | Config & CLI tabs, `6/6 Smoke-Tested` badge and theme toggle; hero with 4 computed stats; search + class/provider filters + Directory/Inspector switcher + reset; ClawHub-style agent cards (avatar, name, `@team/<id>`, category, model-class badge, provider pill, PASS pill, description, when-to-invoke, spec chips, copy `delegate_task` JSON, Inspect); a slide-over Inspector drawer (Directory view) and split Inspector view sharing 5 tabs — Overview (mission, live option tuner + payload preview, handoff pills, runtime spec), Files (verbatim prompt + copy buttons), Capabilities, Playbooks, Smoke Test (formatted/raw toggle) — plus Playbooks and Config & CLI views.
- Inspector state is URL-addressable: `#agents`, `#agents/grid/<id>/<tab>` (drawer), `#agents/inspector/<id>/<tab>`, `#playbooks`, `#config`. View/mode changes and opening the drawer add history entries; tab, agent and filter changes replace the current entry, so browser Back/Forward traverse views and open/close the drawer. Escape, backdrop click, focus trap, focus restore (to the card's Inspect button) and arrow-key tab navigation are implemented.
- Only the six files under `website/` and this handoff were created or modified. `team.json`, `AGENTS.md`, `agents/*`, `templates/*`, `scripts/validate-team.ps1`, `workflows.md`, and all pre-existing `runs/*` files (including `copy.json`) were left untouched.

### Verified Facts vs Assumptions
- **Verified:** `node website/build.mjs` regenerates `website/data.js` from workspace files with 6 agents, 3 providers, 3 playbooks (10 stages), 6/6 smoke PASS on 2026-12-28, and copy sourced from `copy.json`.
- **Verified:** An independent Node cross-check confirmed `data.js` matches the sources: agent ids/targets/options/handoffs, verbatim `agents/*.md` prompts, byte-identical `team.json`/`templates/handoff.md`/`workflows.md` (line endings normalized for comparison), playbook ids/stages, and the hero + per-agent copy fields from `copy.json`.
- **Verified:** `website/data.js` contains zero raw `<` characters and `build.mjs` escapes `<` as `\u003c` before embedding JSON (line 803); all dynamic strings in `app.js` pass through `esc()`/`escText()`/`markText()`/`renderInline()` before reaching `innerHTML`. A static scan found no external URLs in `index.html`, `styles.css`, or `app.js` other than the SVG namespace in the inline data-URI favicon and the `http://127.0.0.1:4173` text in a command description.
- **Verified:** Headless Chromium (Microsoft Edge, CDP) run of 164 scripted checks passed on the final build, including 0 console errors/warnings, 0 uncaught exceptions, and 0 external network requests across HTTP and `file://` loads.
- **Verified:** `scripts/validate-team.ps1` still passes unchanged.
- **Assumption / design decision:** In the option tuner, picking `t3:default` omits that key from the generated payload's `options` object (so T3 applies its provider default for that run) rather than sending the literal string; the UI states this inline (`t3:default is omitted from the copied options…`). All tuner changes are preview-only and never modify `team.json`.
- **Assumption / design decision:** `delegate_task` payloads use `{title, role, mode, isolation, target{providerInstanceId, driverKind, model, options}, task}` and `t3_thread_launch` payloads use `{title, modelSelection{instanceId, model, options}, prompt}`; `mode`/`isolation` come from the team.json defaults (`async`; `worktree` in git repos, `shared` in non-git folders). `title` and `task`/`prompt` contain `<…>` placeholders meant to be edited by the caller, matching the wording in `AGENTS.md`.
- **Assumption / baseline:** Visual polish relies on modern evergreen CSS (`color-mix()` and one progressive-enhancement `:has()` selector). Current Chromium/Firefox/Safari support these; older browsers would lose some tinted surfaces. Only Chromium (Edge) was exercised here — Firefox/Safari were not tested.
- **Assumption:** Smoke-test PASS status is derived from the YAML `status: complete` field in each `runs/2026-12-28-smoke-test/*.md` log (the labels are not stored as "PASS" in the files); summary bullets on the Smoke Test tab are taken from the "Verified" lines of each log. `generatedAt` in `data.js` changes on every build (expected).

### Verification / Sources
All commands were run from the workspace root on Node v26.7.0 (win32), final run against the rebuilt `website/data.js`:

| Command | Result |
|---|---|
| `node website/build.mjs` | Exit 0 — `Built website/data.js (97.1 kB)`, Agents 6, Providers 3, Playbooks 3 (10 stages), Smoke tests 6/6 PASS (2026-12-28), Copy source `copy.json`. |
| `node --check website/build.mjs` | Exit 0. |
| `node --check website/serve.mjs` | Exit 0. |
| `node --check website/app.js` | Exit 0 (fixed a duplicated closing `})();` found on first check). |
| `node --check website/data.js` | Exit 0. |
| `node <temp>\opencode\server-test.mjs` | Spawns `node website/serve.mjs` on default port 4173. `GET /`, `/index.html` → 200 `text/html; charset=utf-8` (9,130 bytes); `/styles.css` → 200 `text/css` (77,245 bytes); `/app.js` → 200 `text/javascript` (101,928 bytes); `/data.js` → 200 `text/javascript` (99,256 bytes); `GET /nope.html` → 404 HTML; `POST /` → 405 with `Allow: GET, HEAD`; `GET /..%2f..%2fteam.json` → 404; `HEAD /data.js` → 200 with `Content-Length`; `data.js` parses in `node:vm` (agents=6, playbooks=3, smokeTests=6); server exits on SIGTERM; afterwards 0 `node` processes and nothing listening on 4173. |
| `node <temp>\opencode\site-test.mjs` | **164 passed, 0 failed** in headless Microsoft Edge (CDP, no Playwright/jsdom). Covers: initial render (6 cards, 4 stat cards = 6/6/3/6-6, 4 stat values `6,3,3,6/6`, 6/6 badge, copy hero/placeholder/cards, icons hydrated, no nested `<svg>`); search `hydrogen` → Analyst with `<mark>` highlight, class `open-source` → 3, `+codex` → empty state, reset, provider `codex` → 2, chip removal; Inspector split view (6 rail items, 5 tabs, payload parses, tuner live-updates `variant`, `t3:default` omitted + note, reset restores exact JSON and disables, `t3_thread_launch` shape, all 5 tabs + hashes, Files prompt strictly equals `promptRaw`, smoke formatted/raw, rail switch, filtering in split view, back to grid clears `#split-panel`); drawer (opens with one inspector in DOM, no duplicate `ins-body`/`inspector-title` ids, scroll lock, tuner works inside drawer, Escape closes and restores focus to the card's Inspect button, backdrop click closes); clipboard (granted permissions — copied `delegate_task` JSON parses and contains expected target/model/task/mode/isolation; copied `team.json` parses with 6 agents; copied validate command); Playbooks (3 cards, 10 stages, 12 stage nodes, 2 `.is-parallel` fan-outs, 7 connectors, triggers + artifacts, stage node → Inspector); Config (3 command cards, 3 provider cards, 2 code viewers with highlighted tokens); theme (dark → light, `localStorage['agentroster-theme']='light'`, persists across reload, light body bg luminance check, back to dark); deep links with fresh loads (`#agents/grid/researcher/smoke`, `#agents/inspector/analyst/capabilities`, `#agents/grid/analyst`, `#agents/inspector`, unknown agent id, unknown hash); history push/replace behavior (Back/Forward across views, Back closes drawer, Forward reopens it, Escape→Forward reopens, nav from drawer → Back returns to drawer state, stage-node jump → Back returns to playbooks); keyboard (ArrowRight switches inspector tab); responsive overflow at 390×844 and 360×780 (zero horizontal overflow in grid, drawer, inspector, playbooks, config; 5 tabs fit without scrolling at 390 and 360; tablet 820px); `file://` load renders 6 cards, opens drawer, routes `#config`, and Back returns to the previous view; zero external requests; zero console errors/warnings/exceptions. |
| `node <temp>\opencode\dup-id-check.mjs` | No duplicate `id`s and no external `<a href="http…">` links in any state (grid, drawer overview, drawer smoke, split inspector, playbooks, config, inspector deep link); 0 exceptions/console errors. |
| `powershell -ExecutionPolicy Bypass -File .\scripts\validate-team.ps1` | Exit 0 — `Team validation PASSED: 6 agents, 3 playbooks, all files and option values valid.` (all 6 agents listed with provider/model/options). |

Notes for reviewers:
- The browser/server test harnesses are kept outside the workspace in `<temp>\opencode\` (`cdp-lib.mjs`, `server-test.mjs`, `site-test.mjs`, `dup-id-check.mjs`, `extra-shots.mjs`) per the scope constraint; screenshots from the final runs are in `<temp>\opencode\agentroster-shots\` (desktop dark/light grid, inspector and drawer across tabs, playbooks, config, mobile 390/360, tablet 820, `file://`).
- Bugs found and fixed during verification: duplicated IIFE closer in `app.js`; stale split-panel markup (duplicate `ins-body`/`inspector-title`/`ins-tab-*` ids) left in the DOM while the drawer was open; missing `<mark>` highlight on model name/ID matches; focus restore now targets the card's Inspect button; `#main` programmatic-focus outline suppressed; raw `icon()` SVGs now carry `data-icon` so existing accent/size rules apply; mobile inspector tabs reduced to fit all five at 360–390 px; section titles wrap their counts cleanly; `scroll-margin-top` so the sticky topbar no longer covers the inspector when jumped to on small screens; drawer open now pushes a history entry with Back/Forward support.
- Render-affecting files after the last `node website/build.mjs`: none — `app.js`/`styles.css` edits were completed, then `data.js` was rebuilt once, and every verification command in the table above was run against that final state.

### Open Questions / Blockers
- None blocking. Optional follow-ups if desired: run a Firefox/Safari smoke pass for the `color-mix()`/`:has()` baseline; decide whether the page should expose a copy button for the full `t3_thread_launch` payload variant label used elsewhere (currently the payload tab and Copy button cover both shapes).
