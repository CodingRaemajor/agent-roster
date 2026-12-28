# Multi-Agent Workflows

Ten production-grade playbooks for orchestrating the six agents inside T3 Code. Scaffold any run with:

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

- Defaults to the `balanced` reasoning profile for faster turnaround; pass `-Profile deep` for complex multi-month plans.
- Dispatch `researcher` and `analyst` in parallel only for open loops flagged by `personal-agent`. Message drafts stay marked **Draft — review before sending**.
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
- `researcher` verifies API/dependency/security docs before `report-writer` compiles release notes.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `build-verify-ship` workflow for `<change>` in repo `<path>`. Save handoffs in `runs/<yyyy-mm-dd>-<slug>/`.

## 6. Production Incident Response & Postmortem

Best for diagnosing live outages or regressions, preparing minimal hotfix/rollback paths, reconstructing impact timelines, and producing blameless postmortems with tracked follow-ups.

```mermaid
flowchart LR
    U["Incident Alert / Logs"] --> D["full-stack-developer (OpenCode: deepseek-v4.1-flash-free)"]
    U --> R["researcher (Codex: gpt-6-luna)"]
    D -->|"01-hotfix-and-rca.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    R -->|"01-vendor-and-cve.md"| A
    A -->|"02-impact-timeline.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    A -->|"02-impact-timeline.md"| P["personal-agent (OpenCode: nemotron-3.5-super-vl-free)"]
    W -->|"03-postmortem.md"| Out["Mitigated + Postmortem"]
    P -->|"03-comms-and-actions.md"| Out
```

- `full-stack-developer` isolates root cause and drafts a minimal hotfix/rollback while `researcher` checks upstream status pages, changelogs, and CVEs in parallel.
- `analyst` verifies UTC timeline, blast radius, detection lag, and MTTR; `report-writer` drafts `templates/incident-postmortem.md` while `personal-agent` tracks action owners and prepares stakeholder updates (**Draft — review before sending**).
- Never deploy hotfixes or send external incident notifications without explicit user authorization.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `incident-response` workflow for `<incident/symptom>` with logs at `<path>`. Save outputs in `runs/<yyyy-mm-dd>-<slug>/`.

## 7. Architecture Decision & RFC

Best for high-leverage technical decisions—build-vs-buy, database or cloud migrations, framework shifts, and system boundaries—requiring a formal RFC and ADR.

```mermaid
flowchart LR
    U["Architecture Question"] --> R["researcher (Codex: gpt-6-luna)"]
    R -->|"01-constraints-and-docs.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    A -->|"02-tradeoff-matrix.md"| D["full-stack-developer (OpenCode: deepseek-v4.1-flash-free)"]
    D -->|"03-feasibility-spike.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    W -->|"04-rfc-adr.md"| Out["Decision Record"]
```

- `researcher` collects Tier 1 specs, hard limits, pricing, and deprecation notes; `analyst` builds a weighted trade-off/TCO matrix and failure-mode scorecard.
- `full-stack-developer` runs a minimal feasibility spike or interface contract check before `report-writer` compiles `templates/architecture-rfc.md` with explicit alternatives rejected and rollback criteria.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `architecture-rfc` workflow to evaluate `<decision/options>` for `<system>`. Save artifacts in `runs/<yyyy-mm-dd>-<slug>/`.

## 8. Vendor, Partner & Investment Due Diligence

Best for executive evaluations of SaaS vendors, strategic partners, acquisitions, or technical investments needing committee-ready Go / Conditional-Go / No-Go memos.

```mermaid
flowchart LR
    U["Target / Evaluation Scope"] --> R["researcher (Codex: gpt-6-luna)"]
    R -->|"01-evidence-dossier.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    A -->|"02-scoring-and-tco.md"| P["personal-agent (OpenCode: nemotron-3.5-super-vl-free)"]
    P -->|"03-dd-questions.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    W -->|"04-committee-memo.md"| Out["Go / No-Go Verdict"]
```

- `researcher` gathers Tier 1 filings, pricing, SLAs, security certifications, and counter-evidence (customer complaints, lock-in, outages).
- `analyst` models TCO, downside/base/upside scenarios, and red-flag scores; `personal-agent` drafts the vendor questionnaire and negotiation agenda (**Draft — review before sending**); `report-writer` issues the committee memo preserving every gap and `[VERIFY]` item.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `due-diligence` workflow on `<vendor/partner/target>` against budget/criteria `<criteria>`. Save artifacts in `runs/<yyyy-mm-dd>-<slug>/`.

## 9. Go-To-Market & Conversion Growth Sprint

Best for optimizing an existing live product, landing page, or funnel through evidence-backed experiments rather than ad-hoc copy tweaks.

```mermaid
flowchart LR
    U["Funnel / Growth Goal"] --> R["researcher (Codex: gpt-6-luna)"]
    R -->|"01-market-benchmarks.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    A -->|"02-funnel-hypotheses.md"| M["marketing-agent (OpenCode: nemotron-3.5-lightning-free)"]
    M -->|"03-experiment-kit.md"| D["full-stack-developer (OpenCode: deepseek-v4.1-flash-free)"]
    D -->|"04-variant-handoff.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    W -->|"05-experiment-charter.md"| Out["Ready to Run"]
```

- Distinct from `product-launch`: targets measurable lifts on an **already live** surface using ICE-prioritized funnel hypotheses from `analyst`.
- `marketing-agent` completes `templates/campaign-brief.md` with distinct A/B variants, stop/iterate triggers, and `[VERIFY]` proof audits; `full-stack-developer` implements experiment/tracking changes behind clean flags before `report-writer` issues the charter.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `gtm-growth-sprint` workflow for `<live product/funnel>` using data at `<path>`. Save artifacts in `runs/<yyyy-mm-dd>-<slug>/`.

## 10. Security, Privacy & Compliance Readiness Audit

Best for pre-launch or periodic governance reviews covering application security hygiene, dependencies, secrets/path exposure, and applicable standards mapping.

```mermaid
flowchart LR
    U["Repo / Deployment Scope"] --> D["full-stack-developer (OpenCode: deepseek-v4.1-flash-free)"]
    U --> R["researcher (Codex: gpt-6-luna)"]
    D -->|"01-code-audit.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    R -->|"01-standards-map.md"| A
    A -->|"02-risk-register.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    W -->|"03-readiness-report.md"| Out["Remediation Plan"]
```

- `full-stack-developer` performs read-only code, dependency, header, auth, input-validation, and secret/path audits (no edits until approved); `researcher` maps relevant Tier 1 advisories, OWASP controls, and privacy frameworks in parallel.
- `analyst` risk-ranks findings (`P0`–`P3`, Likelihood × Impact, remediation effort); `report-writer` delivers the prioritized remediation plan with explicit disclaimer that findings are technical readiness checks, not formal legal certification.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `security-compliance-audit` workflow on `<repo/url>` targeting `<standard/region>`. Save artifacts in `runs/<yyyy-mm-dd>-<slug>/`.

## Scaling Tips

- **Reasoning profiles:** Every playbook declares a `defaultProfile` in [team.json](./team.json) (`deep` for 9 playbooks, `balanced` for `personal-ops`). Override per run with `-Profile fast|balanced|deep` in `scripts/new-run.ps1`.
- **Max 2 retries:** On failure or `FAIL` verdict, send one targeted fix brief with exact evidence; escalate reasoning level on retry 2; pause and report to the user if still blocked.
