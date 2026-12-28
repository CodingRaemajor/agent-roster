# Team Coordinator Instructions (`AGENTS.md`)

This folder defines a six-agent team configured for T3 Code using live cross-provider delegation (`opencode`, `antigravity`, and `codex`). Source of truth for exact provider IDs, models, and options is [team.json](./team.json).

## Team Roster

| Agent ID | Role | Model Class | Provider | Model | Default Options | `delegate_task` Role | Prompt File |
|---|---|---|---|---|---|---|---|
| `full-stack-developer` | Full-Stack Developer | Open-source | `opencode` | `opencode/deepseek-v4.1-flash-free` | `variant: "high"` | `implementation` | [full-stack-developer.md](./agents/full-stack-developer.md) |
| `personal-agent` | Personal Agent | Open-source | `opencode` | `opencode/nemotron-3.5-super-vl-free` | `variant: "medium"` | `general` | [personal-agent.md](./agents/personal-agent.md) |
| `analyst` | Analyst | Gemini | `antigravity` | `gemini-4-hydrogen` | `thought_level: "high"` | `research` | [analyst.md](./agents/analyst.md) |
| `report-writer` | Report Writer | Codex | `codex` | `gpt-6.1-terra` | `reasoningEffort: "medium"` | `general` | [report-writer.md](./agents/report-writer.md) |
| `marketing-agent` | Marketing Agent | Open-source | `opencode` | `opencode/nemotron-3.5-lightning-free` | `{}` | `general` | [marketing-agent.md](./agents/marketing-agent.md) |
| `researcher` | Researcher | Codex | `codex` | `gpt-6-luna` | `reasoningEffort: "medium"` | `research` | [researcher.md](./agents/researcher.md) |

## Orchestration Rules

1. **Check capabilities first.** Call `orchestrator_capabilities` once per thread before the first `delegate_task`. Confirm `opencode`, `antigravity`, and `codex` still expose the assigned models. If a provider or model is unavailable, report it clearly to the user instead of silently substituting another model.
2. **Use exact `team.json` targets.**
   - For delegated child tasks (`delegate_task`), pass `target.providerInstanceId`, `target.model`, and `target.options` verbatim from `team.json`.
   - For top-level threads (`t3_thread_launch`, only when the user explicitly asks for separate threads), pass `modelSelection.instanceId`, `modelSelection.model`, and `modelSelection.options` verbatim from `team.json`.
3. **Pass full role context.** Delegated children start with no parent conversation history. For each delegation:
   - Read the target agent's file under `agents/<id>.md` and include its instructions in `task` (or provide its absolute path alongside key constraints and required output path).
   - Provide concrete input file paths, audience, constraints, deadline/scope, and the expected output file path.
   - Instruct the child to follow [templates/handoff.md](./templates/handoff.md) and **not** spawn nested subagents unless explicitly asked.
4. **Coordinate via run folders.** Store artifacts for each multi-agent task under `runs/<yyyy-mm-dd>-<slug>/` (for example `01-research.md`, `02-analysis.md`, `03-report.md`, `03-marketing.md`, `handoff.md`). Downstream agents read those files directly so facts and citations stay intact.
5. **Parallelize safely.**
   - Dispatch independent stages in parallel with `mode: "async"`, then end your turn or do non-overlapping coordinator work instead of polling `task_status`.
   - Use `isolation: "worktree"` for `full-stack-developer` inside a git repository when edits could overlap with other tasks. Use `isolation: "shared"` in non-git folders or for read-only/artifact-writing roles.
6. **Verify before finalizing.** Before presenting final outputs, check that downstream claims trace back to `researcher` / `analyst` files, marketing drafts flag unverified claims, and `full-stack-developer` changes include real build/test verification results.
7. **Keep side effects gated.** Do not send external messages, publish marketing posts, push commits, or create top-level threads unless the user explicitly asks.

## Standard Routing Guide

- Code, UI, API, DB, tests, bug fixes -> `full-stack-developer`
- Scheduling, triage, checklists, personal planning, draft emails/notes -> `personal-agent`
- Data interpretation, comparisons, trade-off matrices, KPI/risk analysis -> `analyst`
- Executive summaries, memos, polished reports, synthesis docs -> `report-writer`
- Positioning, landing-page copy, campaigns, content calendars, SEO ideas -> `marketing-agent`
- Web/doc lookup, competitive scans, fact-checking, source gathering -> `researcher`

See [workflows.md](./workflows.md) for multi-agent handoff pipelines and [README.md](./README.md) for usage examples.
