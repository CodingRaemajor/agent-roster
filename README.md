# Ten-Agent Team (`AgentRoster`)

A reusable ten-agent team configuration mapped to live T3 Code providers (`opencode`, `antigravity`, and `codex`), plus an OpenClaw-inspired directory & Control UI website.

- **Live Website (Vercel):** https://agent-roster-iota.vercel.app
- **Repository:** https://github.com/CodingRaemajor/agent-roster

## Roster (Default Profile: `deep`)

| Role | ID | Provider | Model | Default Options |
|---|---|---|---|---|
| **Full-Stack Developer** | `full-stack-developer` | OpenCode (`opencode`) | `opencode/deepseek-v4.1-flash-free` (DeepSeek V4.1 Flash 1214 Free) | `variant: "max"` |
| **Personal Agent** | `personal-agent` | OpenCode (`opencode`) | `opencode/nemotron-3.5-super-vl-free` (Nemotron 3.5 Super VL Free) | `variant: "high"` |
| **Analyst** | `analyst` | Antigravity (`antigravity`) | `gemini-4-hydrogen` (Gemini Hydrogen) | `thought_level: "xhigh"` |
| **Report Writer** | `report-writer` | OpenCode (`opencode`) | `opencode/muse-ember-1.1-free` (Muse Ember 1.1 Free) | `variant: "high"` |
| **Marketing Agent** | `marketing-agent` | OpenCode (`opencode`) | `opencode/nemotron-3.5-lightning-free` (Nemotron 3.5 Lightning Free) | *(none)* |
| **Researcher** | `researcher` | OpenCode (`opencode`) | `opencode/hy4-flash-free` (Hy4.1 Flash Free) | `variant: "high"` |
| **QA & Code Reviewer** | `qa-reviewer` | OpenCode (`opencode`) | `opencode/mimo-v2.6-flash-free` (MiMo-V2.6-Flash Free) | *(none)* |
| **Security & Privacy Engineer** | `security-engineer` | Antigravity (`antigravity`) | `gemini-helium` (Gemini Helium) | `thought_level: "high"` |
| **DevOps / SRE Engineer** | `devops-engineer` | OpenCode (`opencode`) | `opencode/deepseek-v4.1-flash-free` (DeepSeek V4.1 Flash 1214 Free) | `variant: "max"` |
| **UI/UX Designer & Visual QA** | `ui-ux-designer` | OpenCode (`opencode`) | `opencode/nemotron-3.5-super-vl-free` (Nemotron 3.5 Super VL Free) | `variant: "high"` |

Switch between `fast`, `balanced`, and `deep` profiles via `reasoningProfiles` in [team.json](./team.json).

## Files

- [AGENTS.md](./AGENTS.md) — Coordinator instructions loaded automatically by T3 Code and compatible coding agents.
- [team.json](./team.json) — Machine-readable roster with exact `delegate_task` (`target`) and `t3_thread_launch` (`modelSelection`) payloads, plus valid `allowedOptions`.
- [agents/](./agents/) — Dedicated role prompts for all ten agents:
  - [full-stack-developer.md](./agents/full-stack-developer.md), [personal-agent.md](./agents/personal-agent.md), [analyst.md](./agents/analyst.md), [report-writer.md](./agents/report-writer.md), [marketing-agent.md](./agents/marketing-agent.md), [researcher.md](./agents/researcher.md), [qa-reviewer.md](./agents/qa-reviewer.md), [security-engineer.md](./agents/security-engineer.md), [devops-engineer.md](./agents/devops-engineer.md), [ui-ux-designer.md](./agents/ui-ux-designer.md)
- [templates/](./templates/) — Reusable contracts and checklists (10 total):
  - [handoff.md](./templates/handoff.md), [engineering-spec.md](./templates/engineering-spec.md), [pr-checklist.md](./templates/pr-checklist.md), [research-brief.md](./templates/research-brief.md), [campaign-brief.md](./templates/campaign-brief.md), [qa-review.md](./templates/qa-review.md), [incident-postmortem.md](./templates/incident-postmortem.md), [architecture-rfc.md](./templates/architecture-rfc.md), [reflexion-log.md](./templates/reflexion-log.md), [ceo-approval.md](./templates/ceo-approval.md)
- [memory/](./memory/) — CoALA-inspired persistent team memory (`README.md`, `episodic-log.md`, `procedural-lessons.md`) seeded with real verified episodes and distilled rules.
- [runs/2026-12-29-agi-integration/01-agi-research.md](./runs/2026-12-29-agi-integration/01-agi-research.md) — Verified AGI taxonomy, CoALA, Reflexion, memory survey, and ARC-AGI-3 research brief.
- [workflows.md](./workflows.md) — Ten professional multi-agent playbooks (`research-to-report`, `product-launch`, `personal-ops`, `adversarial-review`, `build-verify-ship`, `incident-response`, `architecture-rfc`, `due-diligence`, `gtm-growth-sprint`, `security-compliance-audit`).
- [website/](./website/) — Static directory, `Agent HQ · Floor 01` floor plan, `CEO Approval Desk`, `AGI & Memory` explorer & Control UI (`index.html`, `styles.css`, `theme-init.js`, `app.js`, `data.js`, `og-image.png`, `build.mjs`, `serve.mjs`).
- [scripts/validate-team.ps1](./scripts/validate-team.ps1) — PowerShell validator checking `team.json` (schema v1.7), prompt sections, templates, `ceoGate`, `memory/` files, `agiFramework` & autonomy caps (0–4, rejecting Level 5), reasoning profiles, `fallbackTargets`, handoffs, and hardcoded local paths.
- [LICENSE](./LICENSE) — MIT License.
- [scripts/new-run.ps1](./scripts/new-run.ps1) — Scaffolds `runs/<yyyy-mm-dd>-<slug>/` with `00-brief.md` and `run.json` for any playbook and reasoning profile.
- [scripts/build-dist.mjs](./scripts/build-dist.mjs) — Rebuilds `website/data.js`, rewrites asset URLs with SHA-256 `?v=` cache-busting hashes, and outputs the 6 allowlisted public files into `dist/` for Vercel.
- [vercel.json](./vercel.json) & [package.json](./package.json) — Deployment config and helper scripts.

## Set Up in T3 Code

1. **Clone and register the project:**
   ```powershell
   git clone https://github.com/CodingRaemajor/agent-roster.git
   ```
   Open T3 Code and add the cloned `agent-roster` folder as a project. *(If you are already running inside T3 Code, you can also tell your agent to register or clone `https://github.com/CodingRaemajor/agent-roster.git`.)*
2. **Enable the three providers:** In T3 Code settings, verify that `opencode`, `antigravity`, and `codex` are enabled and signed in.
3. **Verify live models before the first run:** Start a thread in the project and ask:
   > Call `orchestrator_capabilities` and confirm all ten models in `team.json` are available.
   If any provider instance ID or model differs in your environment, update `target`, `modelSelection`, and `allowedOptions` in [team.json](./team.json) to match the live IDs, then run `npm run validate`.
4. **Run a task or playbook:** Because T3 Code reads [AGENTS.md](./AGENTS.md) automatically, you can prompt right away:
   - Single specialist: *"Use `researcher` from `team.json` to compare X vs Y and save to `runs/2026-12-28-compare/01-research.md`."*
   - Multi-agent pipeline: *"Run the `research-to-report` playbook from `workflows.md` on `<topic>`."*
   - Quick check: *"Run a smoke test across all 10 agents in `team.json`."*
5. **Optional — reuse in another repository:** Copy `AGENTS.md`, `team.json`, `agents/`, `templates/`, `workflows.md`, and `scripts/validate-team.ps1` into that repo (and keep `runs/` for handoff artifacts). For parallel coding edits in a git repo, T3 Code uses `isolation: "worktree"` for `full-stack-developer` and `devops-engineer` as defined in `team.json`.
6. **Optional — ten persistent threads:** If you want one dedicated top-level thread per role, ask explicitly:
   > Launch 10 idle top-level threads from `team.json`.
   T3 Code will pass each agent's `modelSelection` object to `t3_thread_launch`.

## Use in VS Code

You can browse prompts, coordinate the same 6-agent workflow, and run the directory website directly inside VS Code:

1. **Clone and open the workspace:**
   ```powershell
   git clone https://github.com/CodingRaemajor/agent-roster.git
   cd agent-roster
   code .
   ```
2. **Run with VS Code AI extensions (Copilot Chat, Codex, OpenCode, etc.):**
   - `AGENTS.md` at the repo root provides coordinator rules automatically to agents that support `AGENTS.md`.
   - Attach a specialist role prompt and the handoff contract to your prompt as context—for example in chat:
     ```text
     Follow agents/analyst.md and templates/handoff.md.
     Analyze <data/file> and write the result to runs/<yyyy-mm-dd>-<slug>/02-analysis.md.
     ```
   - To run a full multi-agent pipeline manually, chain stages across chats/extensions using the same `runs/<yyyy-mm-dd>-<slug>/` folder:
     1. **Researcher** writes `01-research.md` using `agents/researcher.md`
     2. **Analyst** reads `01-research.md` and writes `02-analysis.md` using `agents/analyst.md`
     3. **Report Writer** reads both and writes `03-report.md` using `agents/report-writer.md`
3. **Run agent CLIs from the VS Code Integrated Terminal:**
   - Open the terminal (``Ctrl+` ``) inside the repo and launch whichever CLI you use (OpenCode, Codex, etc.), pointing it at `agents/<id>.md`, `templates/handoff.md`, and your target `runs/...` output path.
   - Or open the live site (or local preview below) to copy a pre-formatted prompt path, `delegate_task` JSON, or `t3_thread_launch` JSON with tuned options.
4. **Preview and edit the website locally in VS Code:**
   ```powershell
   # Serve locally on http://127.0.0.1:4173 (or pass PORT=8080)
   npm start

   # Rebuild website/data.js after editing team.json, agents/*.md, workflows.md, or copy.json
   npm run build:data

   # Full production build into dist/ (same command Vercel runs)
   npm run build

   # Syntax-check scripts and validate team.json
   npm run check
   npm run validate
   ```
   You can open `http://127.0.0.1:4173` in your browser or via VS Code's **Simple Browser** (`Ctrl+Shift+P` → `Simple Browser: Show`). You can also open `website/index.html` directly without a server because `data.js` is embedded as a script.
   *(Tip: if you use the PowerShell script directly, run `powershell -ExecutionPolicy Bypass -File .\scripts\validate-team.ps1`.)*

## AGI-Inspired Architecture & Team Memory (`schema v1.5`)

> **Honest framing:** AgentRoster is a **human-supervised multi-agent harness**, **not** AGI. It adapts verifiable patterns from AGI and agentic-AI literature to make current frontier models more reliable, auditable, and safely bounded.

- **Capability vs. Autonomy Decoupling** ([DeepMind *Levels of AGI*, `arXiv:2311.02462`](https://arxiv.org/abs/2311.02462) Table 2): Every agent declares an explicit `autonomyLevel` (2–4) and `cognitiveRole` in `team.json`. `scripts/validate-team.ps1` **rejects Level 5** (`AI as an Agent`) so zero unbounded autonomous agents exist in the roster.
- **CoALA 4-Tier Team Memory** ([`arXiv:2309.02427`](https://arxiv.org/abs/2309.02427)): Version-controlled Markdown under [memory/](./memory/) separating Working Context, Semantic Specs, Episodic Episodes (`memory/episodic-log.md`), and Procedural Rules (`memory/procedural-lessons.md`).
- **Reflexion Verbal Self-Critique** ([`arXiv:2303.11366`](https://arxiv.org/abs/2303.11366)): Structured post-failure critique loop via [templates/reflexion-log.md](./templates/reflexion-log.md), grounded by real test exit codes and cross-provider QA/security reviews.
- **Interactive Evaluation Context**: Research brief at [runs/2026-12-29-agi-integration/01-agi-research.md](./runs/2026-12-29-agi-integration/01-agi-research.md) also references memory curation ([`arXiv:2512.13564`](https://arxiv.org/abs/2512.13564)), skill-acquisition efficiency ([`arXiv:1911.01547`](https://arxiv.org/abs/1911.01547)), and **ARC-AGI-3** ([`arcprize.org`](https://arcprize.org)).

## CEO Profile, Auth & Final Approval Gate (`schema v1.6`)

- **Introduction landing page (`#intro`):** New signed-out visitors land on the Introduction page featuring the live interactive **`Agent HQ · Floor 01`** office preview. Clicking locked views (`Agents`, `Playbooks`, `AGI`, `Config & CLI`, `CEO`) or deep-linking to them prompts **Log In / Sign Up as CEO** to unlock the full workspace.
- **Final human sign-off:** Every completed playbook simulation (and every run documented with [templates/ceo-approval.md](./templates/ceo-approval.md)) routes to the **CEO Profile & Approval Desk** (`#ceo`), where the logged-in user can **Approve**, **Request Changes** (with revision feedback), **Reopen**, or copy a filled `99-ceo-approval.md` sign-off sheet.
- **Sign Up & Log In (local browser session):** Uses Web Crypto **PBKDF2-SHA256** (`100,000` iterations, random 16-byte salt) to store password hashes in browser `localStorage` alongside the CEO profile (`name`, `email`, `title`, `company`, avatar color) and approval audit log. Zero plaintext passwords are stored.
- **Honest security boundary:** Because AgentRoster is a static site (`dist/` has no backend database or server secrets), sign-up/log-in and approvals are **scoped to this browser**—not multi-device production authentication. To enforce server-side auth across devices, connect a backend provider (e.g., Supabase Auth + Postgres or Vercel Serverless Functions + database).

## Exact Payload Example (`delegate_task`)

```json
{
  "title": "Researcher: Market scan",
  "role": "research",
  "mode": "async",
  "isolation": "shared",
  "target": {
    "providerInstanceId": "codex",
    "driverKind": "codex",
    "model": "gpt-6-luna",
    "options": {
      "reasoningEffort": "high"
    }
  },
  "task": "Read agents/researcher.md and templates/handoff.md. <your task and output path>"
}
```

## Scaffolding Runs

Start any multi-agent playbook with an auto-generated brief and manifest (`00-brief.md` + `run.json`):

```powershell
# List all 10 playbooks (with categories and default profiles)
powershell -ExecutionPolicy Bypass -File .\scripts\new-run.ps1 -List

# Scaffold a run (uses the playbook's defaultProfile unless -Profile fast|balanced|deep is passed)
powershell -ExecutionPolicy Bypass -File .\scripts\new-run.ps1 -Playbook incident-response -Slug api-500-outage -Objective "Diagnose root cause, rollback safely, and draft postmortem"
```

## Validating Changes & Deployment

After editing `team.json`, `agents/*.md`, `workflows.md`, or `runs/2026-12-28-agent-website/copy.json`:

```powershell
npm run build
npm run check
npm run validate
```

When switching models, run `orchestrator_capabilities` in T3 Code first so `target`, `modelSelection`, and `allowedOptions` stay synced with live provider availability.

Every push to `main` on [GitHub](https://github.com/CodingRaemajor/agent-roster) automatically triggers Vercel to run `node scripts/build-dist.mjs` and publish `dist/` (only the 6 allowlisted files: `index.html`, `styles.css`, `theme-init.js`, `app.js`, `data.js`, and `og-image.png`) to https://agent-roster-iota.vercel.app.
