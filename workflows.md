# Multi-Agent Workflows

Five structured playbooks for orchestrating the six agents inside T3 Code. Scaffold any run with:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\new-run.ps1 -Playbook <id> -Slug <short-slug> -Objective "<goal>"
```

Every run writes artifacts into `runs/<yyyy-mm-dd>-<slug>/` and passes QA gates defined in [team.json](./team.json).

## 1. Research to Executive Report

Best for market scans, competitor deep dives, technical evaluations, and vendor decisions.

```mermaid
flowchart LR
    U["User Brief"] --> R["researcher (Codex: gpt-6-luna)"]
    R -->|"01-research.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    A -->|"02-analysis.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    W -->|"03-report.md"| Out["Final Review"]
```

- Enforce Tier 1/2 source citations in `01-research.md` (`templates/research-brief.md`) before starting `analyst`.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `research-to-report` workflow on `<topic>`. Target audience: `<audience>`. Save artifacts in `runs/<yyyy-mm-dd>-<slug>/`.

## 2. Build and Launch a Feature or Product

Best for shipping a new feature/MVP alongside positioning, proof-audited copy, and launch materials.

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

- `analyst` and `marketing-agent` run in parallel (`mode: "async"`) once `researcher` passes its QA gate.
- Run `full-stack-developer` with `isolation: "worktree"` inside git repos and complete `templates/pr-checklist.md`.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `product-launch` workflow for `<feature/product>` in repo `<path>`. Save handoffs in `runs/<yyyy-mm-dd>-<slug>/`.

## 3. Personal Planning and Briefing

Best for weekly resets, trip/project planning, or turning scattered notes into an actionable schedule backed by evidence.

```mermaid
flowchart LR
    U["User Notes / Goals"] --> P["personal-agent (OpenCode: nemotron-3.5-super-vl-free)"]
    P -->|"01-plan-and-briefs.md"| R["researcher (Codex: gpt-6-luna)"]
    P -->|"01-plan-and-briefs.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    R -->|"02-research.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    A -->|"02-analysis.md"| W
    W -->|"03-briefing.md"| Out["Final Review"]
```

- Dispatch `researcher` and `analyst` in parallel only for open loops flagged by `personal-agent`.
- Message drafts stay marked **Draft — review before sending**.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `personal-ops` workflow on these goals/notes: `<notes>`. Save outputs in `runs/<yyyy-mm-dd>-<slug>/`.

## 4. Adversarial Review & Fact-Audit

Best for independent cross-provider QA before shipping production code, publishing marketing claims, or approving high-stakes recommendations.

```mermaid
flowchart LR
    U["Draft / Diff / Claim Set"] --> R["researcher (Codex: gpt-6-luna)"]
    U --> A["analyst (Gemini: gemini-4-hydrogen)"]
    R -->|"01-fact-audit.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    A -->|"01-risk-review.md"| W
    W -->|"02-qa-verdict.md"| Out["PASS / Fix List"]
```

- `researcher` and `analyst` audit in parallel using `templates/qa-review.md` (`P0`–`P3` severities, exact file/line/source citations).
- `report-writer` reconciles findings into a single `PASS` / `PASS WITH NOTES` / `FAIL` verdict and prioritized fix list.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `adversarial-review` workflow against `<files/diff/report>`. Save findings in `runs/<yyyy-mm-dd>-<slug>/`.

## 5. Build, Verify & Ship

Best for complex engineering changes requiring upfront spec rigor, tested implementation, independent doc/security checks, and clean release notes.

```mermaid
flowchart LR
    U["Engineering Goal"] --> A["analyst (Gemini: gemini-4-hydrogen)"]
    A -->|"01-spec.md"| D["full-stack-developer (OpenCode: deepseek-v4.1-flash-free)"]
    D -->|"code + 02-dev-handoff.md"| R["researcher (Codex: gpt-6-luna)"]
    R -->|"03-doc-security-check.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    W -->|"04-release-notes.md"| Out["PR / Release Ready"]
```

- `analyst` writes `01-spec.md` using `templates/engineering-spec.md` (edge cases, test matrix, non-goals).
- `full-stack-developer` implements with `isolation: "worktree"` (git repos) and fills `templates/pr-checklist.md`.
- `researcher` verifies API/dependency/security docs and confirms zero unverified claims before `report-writer` writes release notes.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `build-verify-ship` workflow for `<change>` in repo `<path>`. Save handoffs in `runs/<yyyy-mm-dd>-<slug>/`.

## Scaling Tips

- **Reasoning profiles:** Default is `deep` (`max` / `high` / `xhigh`). Override with `fast` or `balanced` from `reasoningProfiles` in [team.json](./team.json) for routine work.
- **Max 2 retries:** On failure or `FAIL` verdict, send one targeted fix brief with exact evidence; escalate reasoning level on retry 2; pause and report to the user if still blocked.
