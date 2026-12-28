# Team Coordinator Instructions (`AGENTS.md`)

This folder defines a high-rigor six-agent team configured for T3 Code using live cross-provider delegation (`opencode`, `antigravity`, and `codex`). Source of truth for exact provider IDs, models, reasoning profiles, QA gates, templates, and playbooks is [team.json](./team.json).

## Team Roster (Default Profile: `deep`)

| Agent ID | Role | Model Class | Provider | Model | Default Options | `delegate_task` Role | Prompt File |
|---|---|---|---|---|---|---|---|
| `full-stack-developer` | Full-Stack Developer | Open-source | `opencode` | `opencode/deepseek-v4.1-flash-free` | `variant: "max"` | `implementation` | [full-stack-developer.md](./agents/full-stack-developer.md) |
| `personal-agent` | Personal Agent | Open-source | `opencode` | `opencode/nemotron-3.5-super-vl-free` | `variant: "high"` | `general` | [personal-agent.md](./agents/personal-agent.md) |
| `analyst` | Analyst | Gemini | `antigravity` | `gemini-4-hydrogen` | `thought_level: "xhigh"` | `research` | [analyst.md](./agents/analyst.md) |
| `report-writer` | Report Writer | Codex | `codex` | `gpt-6.1-terra` | `reasoningEffort: "high"` | `general` | [report-writer.md](./agents/report-writer.md) |
| `marketing-agent` | Marketing Agent | Open-source | `opencode` | `opencode/nemotron-3.5-lightning-free` | `{}` | `general` | [marketing-agent.md](./agents/marketing-agent.md) |
| `researcher` | Researcher | Codex | `codex` | `gpt-6-luna` | `reasoningEffort: "high"` | `research` | [researcher.md](./agents/researcher.md) |

Switch profiles anytime using `reasoningProfiles` (`fast`, `balanced`, `deep`) in [team.json](./team.json).

## Orchestration Rules

1. **Check capabilities first.** Call `orchestrator_capabilities` once per thread before the first `delegate_task`. Confirm `opencode`, `antigravity`, and `codex` still expose the assigned models and option values. If a provider or model is unavailable, report it clearly instead of silently substituting another model.
2. **Use exact `team.json` targets.**
   - For `delegate_task`, pass `target.providerInstanceId`, `target.model`, and `target.options` verbatim (or apply an explicit `reasoningProfiles.<name>.overrides.<id>` entry). Note: always pass `options: {}` explicitly for `marketing-agent` so inherited options are cleared.
   - For top-level threads (`t3_thread_launch`, only when the user explicitly asks for separate threads), pass `modelSelection.instanceId`, `modelSelection.model`, and `modelSelection.options` verbatim.
3. **Pass full role & template context.** Delegated children start with zero parent history. Every delegation must include:
   - Absolute path to `agents/<id>.md` (and any task template: `engineering-spec.md`, `pr-checklist.md`, `research-brief.md`, `campaign-brief.md`, `qa-review.md`, `incident-postmortem.md`, `architecture-rfc.md`).
   - Exact input paths, audience, scope/non-goals, acceptance criteria, and output file path.
   - Instruction to complete [templates/handoff.md](./templates/handoff.md) section 2 and **not** spawn nested subagents unless explicitly asked.
4. **Coordinate via run folders.** Scaffold runs with `scripts/new-run.ps1 -Playbook <id> -Slug <slug>` (creates `runs/<yyyy-mm-dd>-<slug>/00-brief.md` + `run.json`). Downstream agents read exact artifact files directly so facts, line numbers, and citations stay intact.
5. **Parallelize safely.**
   - Dispatch independent stages in parallel with `mode: "async"`, then yield your turn instead of polling `task_status`.
   - Use `isolation: "worktree"` for `full-stack-developer` in git repos when edits could collide; use `isolation: "shared"` in non-git folders or for disjoint read/write artifacts.
6. **Enforce QA Gates before forwarding.** Check each stage against `qualityGates` in [team.json](./team.json) before starting the next stage:
   - `researcher`: Tier 1/2 sources, dates, confidence, contradiction check, zero invented URLs.
   - `analyst`: Observed Fact / Calculated Estimate / Assumption labels, verified math, sensitivity/risks.
   - `full-stack-developer`: Minimal diff, real build/test exit codes, no leaked secrets/paths, `pr-checklist.md` complete.
   - `marketing-agent`: Tense matches launch status, concrete variants, `[VERIFY]` proof register intact.
   - `report-writer`: BLUF summary, exact traceability, zero dropped caveats.
   - `personal-agent`: Accurate `inputs_read`, ordered Now/Next/Later, drafts marked **Draft — review before sending**.
7. **Cross-provider adversarial review for high-stakes work.** For production deploys, public copy, or major strategic/financial recommendations, route outputs through `adversarial-review` using a **different provider** from the author (`codex` reviewing `opencode`/`antigravity`, or `antigravity` reviewing `codex`/`opencode`) with [templates/qa-review.md](./templates/qa-review.md).
8. **Retry & escalation protocol (max 2 retries).**
   - On failure or `qa_gate: fail`, send one targeted fix delegation citing the exact error/finding (`P0`/`P1`).
   - If it fails a second time, bump the agent one step up in `allowedOptions` (if available) and retry once more.
   - If still blocked/failing, stop and escalate clearly to the user with exact evidence—never loop endlessly or mask failures.
9. **Keep side effects gated.** Never send external messages, publish posts, push commits, deploy to production, or create top-level threads unless explicitly requested.

## Standard Routing Guide

- Code, UI, API, DB, tests, CI/deploy, bug fixes -> `full-stack-developer`
- Scheduling, triage, checklists, personal planning, draft emails/notes -> `personal-agent`
- Data analysis, trade-off matrices, specs/edge-cases, KPI/risk audits -> `analyst`
- Executive summaries, BLUF memos, release notes, cited synthesis reports -> `report-writer`
- Positioning, landing/launch copy, campaigns, content calendars, SEO, A/B plans -> `marketing-agent`
- Primary-source lookup, competitive scans, doc/API checks, fact-audits -> `researcher`

See [workflows.md](./workflows.md) for all ten playbooks and [README.md](./README.md) for T3 Code and VS Code guides.
