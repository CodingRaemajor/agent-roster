# Multi-Agent Workflows

Common playbooks for orchestrating the six agents inside T3 Code. Every run saves shared artifacts to `runs/<yyyy-mm-dd>-<slug>/`.

## 1. Research to Executive Report

Best for market scans, competitor deep dives, technical evaluations, and vendor decisions.

```mermaid
flowchart LR
    U["User Brief"] --> R["researcher (Codex: gpt-6-luna)"]
    R -->|"01-research.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    A -->|"02-analysis.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    W -->|"03-report.md"| Out["Final Review"]
```

- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `research-to-report` workflow on `<topic>`. Target audience: `<audience>`. Save artifacts in `runs/<yyyy-mm-dd>-<slug>/`.

## 2. Build and Launch a Feature or Product

Best for shipping a new feature/MVP alongside positioning and launch materials.

```mermaid
flowchart LR
    U["User Brief"] --> R["researcher (Codex: gpt-6-luna)"]
    R -->|"01-research.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    R -->|"01-research.md"| M["marketing-agent (OpenCode: nemotron-3.5-lightning-free)"]
    A -->|"02-analysis.md"| D["full-stack-developer (OpenCode: deepseek-v4.1-flash-free)"]
    M -->|"02-marketing.md"| D
    D -->|"code + 03-dev-handoff.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    W -->|"04-launch-summary.md"| Out["Final Review"]
```

- `analyst` and `marketing-agent` run in parallel (`mode: "async"`) once `researcher` finishes.
- Run `full-stack-developer` with `isolation: "worktree"` when targeting a git repository.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `product-launch` workflow for `<feature/product>` in repo `<path>`. Save handoffs in `runs/<yyyy-mm-dd>-<slug>/`.

## 3. Personal Planning and Briefing

Best for weekly resets, trip/project planning, or turning scattered notes into an actionable schedule backed by research.

```mermaid
flowchart LR
    U["User Notes / Goals"] --> P["personal-agent (OpenCode: nemotron-3.5-super-vl-free)"]
    P -->|"01-plan-and-briefs.md"| R["researcher (Codex: gpt-6-luna)"]
    P -->|"01-plan-and-briefs.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    R -->|"02-research.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    A -->|"02-analysis.md"| W
    W -->|"03-briefing.md"| Out["Final Review"]
```

- `researcher` and `analyst` run in parallel only for items flagged by `personal-agent` as needing evidence or trade-off comparisons.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `personal-ops` workflow on these goals/notes: `<notes>`. Save outputs in `runs/<yyyy-mm-dd>-<slug>/`.

## Scaling Tips

- **Single specialist task:** Dispatch just one agent directly instead of running a full pipeline.
- **Higher reasoning on demand:** Override only the option for that run (for example `variant: "max"` on `full-stack-developer`, `thought_level: "xhigh"` on `analyst`, or `reasoningEffort: "high"` on `report-writer` / `researcher`)—valid values live under `allowedOptions` in [team.json](./team.json).
- **Parallel code + review:** If you want an independent review of `full-stack-developer`'s diff, run `analyst` or a fresh `codex` delegate with `role: "review"` against the diff.
