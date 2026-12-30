# Run Brief: 2026-12-29-stock-mvp

- **Goal:** Build a real, working, zero-dependency **Mock Stock Market App MVP** (`apps/stock-mvp/`) using **exclusively the 10 active `team.json` v1.7 open-source + Gemini agents** — with live status visible inside **`Agent HQ · Floor 01`**, independent QA/security/DevOps reviews, and final synthesis + `99-ceo-approval.md` routed to the human **CEO**.
- **Strict Rules:**
  - **MOCK DATA ONLY** — use synthetic tickers (`NOVA`, `AERO`, `GRID`, `KAI`, `LUNA`, `MINT`, `SOLR`, `VECT`), zero live market feeds, zero real brokerage claims, prominent banner: `SIMULATED PAPER TRADING — NOT REAL PRICES OR FINANCIAL ADVICE`.
  - Zero external CDN dependencies; strict CSP-compatible inline SVG charts, vanilla HTML/CSS/JS; works offline and on `http://127.0.0.1:4174`.
  - **Zero edits** to `AgentRoster`'s `dist/`, `team.json`, or `website/` — all app code lives inside `apps/stock-mvp/`.
  - All handoffs stay under `runs/2026-12-29-stock-mvp/`, repo-relative paths only, zero personal Windows paths, complete `templates/handoff.md` section 2.
  - Zero git commits, pushes, deploys, or nested subagents.

## Stage Plan
- **Stage 1 (Parallel Specs — 5 agents):** `Eli` (`01-researcher.md`), `Kai` (`01-analyst.md`), `Juno` (`01-ui-ux-designer.md`), `Zoe` (`01-marketing-agent.md`), `Maya` (`01-personal-agent.md`).
- **Stage 2 (Build — 1 agent):** `Sam` builds `apps/stock-mvp/{index.html,styles.css,mock-data.js,app.js,serve.mjs}` + `02-full-stack-developer.md`.
- **Stage 3 (Parallel Verification — 3 agents):** `Milo` (`03-qa-reviewer.md`), `Rhea` (`03-security-engineer.md`), `Dev` (`03-devops-engineer.md`).
- **Stage 4 (Synthesis & CEO Gate — 1 agent):** `Nora` (`04-report-writer.md` + `99-ceo-approval.md`, `decision: pending`).
