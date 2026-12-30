# Team Coordinator Instructions (`AGENTS.md`)

This folder defines a high-rigor **eleven-agent** team (`schema v1.8`) led by an automated **CTO & Automation Orchestrator** (`cto` / **Aria**, `antigravity/gemini-helium`, `thought_level: "xhigh"`) coordinating ten specialists across live cross-provider delegation (`opencode` and `antigravity`, with `codex` as secondary standby fallback). Source of truth for exact provider IDs, models, reasoning profiles, QA gates, templates, and playbooks is [team.json](./team.json).

## Team Roster (Default Profile: `deep`)

| Agent ID | Role | Model Class | Provider | Model | Default Options | `delegate_task` Role | Prompt File |
|---|---|---|---|---|---|---|---|
| `cto` | CTO & Automation Orchestrator (`Aria`) | Gemini | `antigravity` | `gemini-helium` | `thought_level: "xhigh"` | `general` | [cto.md](./agents/cto.md) |
| `full-stack-developer` | Full-Stack Developer | Open-source | `opencode` | `opencode/deepseek-v4.1-flash-free` | `variant: "max"` | `implementation` | [full-stack-developer.md](./agents/full-stack-developer.md) |
| `personal-agent` | Personal Agent | Open-source | `opencode` | `opencode/nemotron-3.5-super-vl-free` | `variant: "high"` | `general` | [personal-agent.md](./agents/personal-agent.md) |
| `analyst` | Analyst | Gemini | `antigravity` | `gemini-4-hydrogen` | `thought_level: "xhigh"` | `research` | [analyst.md](./agents/analyst.md) |
| `report-writer` | Report Writer | Open-source | `opencode` | `opencode/muse-ember-1.1-free` | `variant: "high"` | `general` | [report-writer.md](./agents/report-writer.md) |
| `marketing-agent` | Marketing Agent | Open-source | `opencode` | `opencode/nemotron-3.5-lightning-free` | `{}` | `general` | [marketing-agent.md](./agents/marketing-agent.md) |
| `researcher` | Researcher | Open-source | `opencode` | `opencode/hy4-flash-free` | `variant: "high"` | `research` | [researcher.md](./agents/researcher.md) |
| `qa-reviewer` | QA & Code Reviewer | Open-source | `opencode` | `opencode/mimo-v2.6-flash-free` | `{}` | `review` | [qa-reviewer.md](./agents/qa-reviewer.md) |
| `security-engineer` | Security & Privacy Engineer | Gemini | `antigravity` | `gemini-helium` | `thought_level: "high"` | `review` | [security-engineer.md](./agents/security-engineer.md) |
| `devops-engineer` | DevOps / SRE Engineer | Open-source | `opencode` | `opencode/deepseek-v4.1-flash-free` | `variant: "max"` | `implementation` | [devops-engineer.md](./agents/devops-engineer.md) |
| `ui-ux-designer` | UI/UX Designer & Visual QA | Open-source | `opencode` | `opencode/nemotron-3.5-super-vl-free` | `variant: "high"` | `design` | [ui-ux-designer.md](./agents/ui-ux-designer.md) |

Switch profiles anytime using `reasoningProfiles` (`fast`, `balanced`, `deep`) in [team.json](./team.json).

## Orchestration Rules

1. **Check capabilities first.** Call `orchestrator_capabilities` once per thread before the first `delegate_task`. Confirm `opencode`, `antigravity`, and `codex` still expose the assigned models and option values. If a provider or model hits a quota limit or is unavailable, report it clearly and offer the approved `fallbackTargets` from `team.json`—never silently substitute another model.
2. **Use exact `team.json` targets.**
   - For `delegate_task`, pass `target.providerInstanceId`, `target.model`, and `target.options` verbatim (or apply an explicit `reasoningProfiles.<name>.overrides.<id>` entry). Always pass `options: {}` explicitly for `marketing-agent` and `qa-reviewer` so inherited options are cleared.
   - For top-level threads (`t3_thread_launch`, only when the user explicitly asks for separate threads), pass `modelSelection.instanceId`, `modelSelection.model`, and `modelSelection.options` verbatim.
3. **Pass full role & template context.** Delegated children start with zero parent history. Every delegation must include:
   - Absolute path to `agents/<id>.md` (and any task template: `engineering-spec.md`, `pr-checklist.md`, `research-brief.md`, `campaign-brief.md`, `qa-review.md`, `incident-postmortem.md`, `architecture-rfc.md`, `reflexion-log.md`, `ceo-approval.md`).
   - Exact input paths, audience, scope/non-goals, acceptance criteria, and output file path.
   - Instruction to complete [templates/handoff.md](./templates/handoff.md) section 2 and **not** spawn nested subagents unless explicitly asked.
4. **Coordinate via run folders.** Scaffold runs with `scripts/new-run.ps1 -Playbook <id> -Slug <slug>` (creates `runs/<yyyy-mm-dd>-<slug>/00-brief.md` + `run.json`). Downstream agents read exact artifact files directly so facts, line numbers, and citations stay intact.
5. **Parallelize safely.**
   - Dispatch independent stages in parallel with `mode: "async"`, then yield your turn instead of polling `task_status`.
   - Use `isolation: "worktree"` for `full-stack-developer` and `devops-engineer` in git repos when edits could collide; use `isolation: "shared"` in non-git folders or for read-only/disjoint review and artifact-writing tasks.
6. **Enforce QA Gates before forwarding.** Check each stage against `qualityGates` in [team.json](./team.json) before starting the next stage:
   - `researcher`: Tier 1/2 sources, dates, confidence, contradiction check, zero invented URLs.
   - `analyst`: Observed Fact / Calculated Estimate / Assumption labels, verified math, sensitivity/risks.
   - `full-stack-developer`: Minimal diff, real build/test exit codes, no leaked secrets/paths, `pr-checklist.md` complete.
   - `devops-engineer`: Reproducible builds, public-only output exposure, rollback documented, zero orphan processes.
   - `ui-ux-designer`: Hierarchy, tokens, dark/light & mobile specs, accessibility checklist, or screenshot-cited visual QA.
   - `qa-reviewer`: Independent cross-provider verdict (`PASS` / `PASS WITH NOTES` / `FAIL`), `P0`–`P3` findings, `file:line` evidence.
   - `security-engineer`: Threat/exposure audit, redacted secret/path checks, `P0`–`P3` findings, legal-disclaimer caveat.
   - `marketing-agent`: Tense matches launch status, concrete variants, `[VERIFY]` proof register intact.
   - `report-writer`: BLUF summary, exact traceability, zero dropped caveats.
   - `personal-agent`: Accurate `inputs_read`, ordered Now/Next/Later, drafts marked **Draft — review before sending**.
7. **Zero self-grading on critical gates.** Route `full-stack-developer` and `devops-engineer` (`opencode/deepseek-v4.1-flash-free`) changes through `qa-reviewer` (`opencode/mimo-v2.6-flash-free`, distinct model) and/or `security-engineer` (`antigravity/gemini-helium`, distinct provider) before shipping high-stakes releases to prevent correlated blind spots.
8. **Retry & escalation protocol (max 2 retries).**
   - On failure or `qa_gate: fail` / `FAIL` verdict, send one targeted fix delegation citing exact errors or `P0`/`P1` findings.
   - If it fails a second time, bump the agent one step up in `allowedOptions` (if available) and retry once more.
   - If still blocked/failing, stop and escalate clearly to the user with exact evidence—never loop endlessly or mask failures.
9. **Keep side effects gated.** Never send external messages, publish posts, push commits, deploy to production, alter DNS/secrets, or create top-level threads unless explicitly requested.
10. **Apply CoALA Memory, Reflexion & Autonomy Caps (`schema v1.5`).**
    - Read [memory/procedural-lessons.md](./memory/procedural-lessons.md) before non-trivial engineering, PowerShell, Vercel, UI, or fallback work.
    - After real build/test/QA/security failures, capture the exact error, root cause, and verbal rule using [templates/reflexion-log.md](./templates/reflexion-log.md), log verified episodes in [memory/episodic-log.md](./memory/episodic-log.md), and promote general rules sparingly to [memory/procedural-lessons.md](./memory/procedural-lessons.md).
    - Respect each agent's DeepMind Table 2 `autonomyLevel` (capped at `0`–`4`; zero Level `5` unbounded agents). Keep all claims honest — AgentRoster is a human-supervised harness, **not** AGI.
11. **Executive CEO Final Approval Gate (`schema v1.6`).**
    - After all playbook stages complete and pass QA/security checks, route final deliverables to the human **CEO** (logged-in user) using [templates/ceo-approval.md](./templates/ceo-approval.md) (`pending` -> `approved` or `changes-requested`).
    - Treat CEO `changes-requested` notes as grounded feedback (run the Reflexion loop before resubmitting). Hold external side effects until explicit CEO approval.
12. **Single-Prompt Autonomous CTO Mode (`schema v1.8`).**
    - **Default entry point for ANY user project prompt:** Whether the user writes a starter prompt in the **Agent HQ Office `CTO · ARIA` launcher bar** (`POST /api/cto-launch` -> documented `t3 thread send` over stdin) **or** right here in chat, route the entire run directly to `cto` (**Aria**, `antigravity/gemini-helium`, `thought_level: "xhigh"`).
    - Do **not** make the user ask *"what's the status?"* or switch threads manually. Aria runs all stages end-to-end automatically (scaffolds `runs/<id>/`, keeps `runs/live-office.json` updated live, enforces QA/security/DevOps gates with up to 2 Reflexion retries, rebuilds local previews, auto-handles CEO `changes-requested` notes sent back via `POST /api/ceo-decision`, and finishes with **one** clean `99-ceo-approval.md` submission).

## Standard Routing Guide

- Code, UI, API, DB, tests, bug fixes -> `full-stack-developer`
- CI/CD, Vercel/Docker/IaC, headers, monitoring, runbooks, outage triage -> `devops-engineer`
- Independent code review, regression checks, PR verdict -> `qa-reviewer`
- Threat modeling, OWASP/auth/header/dependency/secrets audits -> `security-engineer`
- Design tokens, wireframes, accessibility, responsive & screenshot QA -> `ui-ux-designer`
- Scheduling, triage, checklists, personal planning, draft emails/notes -> `personal-agent`
- Data analysis, trade-off matrices, specs/edge-cases, KPI/risk audits -> `analyst`
- Executive summaries, BLUF memos, release notes, cited synthesis reports -> `report-writer`
- Positioning, landing/launch copy, campaigns, content calendars, SEO, A/B plans -> `marketing-agent`
- Primary-source lookup, competitive scans, doc/API checks, fact-audits -> `researcher`

See [workflows.md](./workflows.md) for all ten playbooks and [README.md](./README.md) for T3 Code and VS Code guides.
