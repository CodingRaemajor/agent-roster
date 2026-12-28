# Multi-Agent Workflows

Ten production-grade playbooks for orchestrating the ten agents inside T3 Code with cross-provider QA, security, ops, and UI/UX gates. Scaffold any run with:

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

Best for shipping a new feature/MVP with UX specs, proof-audited copy, and independent QA + security sign-off.

```mermaid
flowchart LR
    U["User Brief"] --> R["researcher (Codex: gpt-6-luna)"]
    R -->|"01-research.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    R -->|"01-research.md"| M["marketing-agent (OpenCode: nemotron-3.5-lightning-free)"]
    R -->|"01-research.md"| UX["ui-ux-designer (OpenCode: nemotron-3.5-super-vl-free)"]
    A -->|"02-spec.md"| D["full-stack-developer (OpenCode: deepseek-v4.1-flash-free)"]
    M -->|"02-marketing.md"| D
    UX -->|"02-design-spec.md"| D
    D -->|"code + 03-dev-handoff.md"| Q["qa-reviewer (Codex: gpt-6.2-sol)"]
    D -->|"code + 03-dev-handoff.md"| S["security-engineer (Gemini: gemini-helium)"]
    Q -->|"04-qa-review.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    S -->|"04-security-review.md"| W
    W -->|"05-launch-summary.md"| Out["Ready to Ship"]
```

- Stage 2 (`analyst`, `marketing-agent`, `ui-ux-designer`) and Stage 4 (`qa-reviewer`, `security-engineer`) run in parallel (`mode: "async"`).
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
    U["Draft / Diff / Claim Set"] --> Q["qa-reviewer (Codex: gpt-6.2-sol)"]
    U --> S["security-engineer (Gemini: gemini-helium)"]
    U --> R["researcher (Codex: gpt-6-luna)"]
    U --> A["analyst (Gemini: gemini-4-hydrogen)"]
    Q -->|"01-code-review.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    S -->|"01-security-review.md"| W
    R -->|"01-fact-audit.md"| W
    A -->|"01-risk-review.md"| W
    W -->|"02-qa-verdict.md"| Out["PASS / Fix List"]
```

- All four reviewers run in parallel using `templates/qa-review.md` (`P0`–`P3` severities, exact file/line/source citations).
- `report-writer` reconciles findings into a single `PASS` / `PASS WITH NOTES` / `FAIL` verdict and prioritized fix list.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `adversarial-review` workflow against `<files/diff/report>`. Save findings in `runs/<yyyy-mm-dd>-<slug>/`.

## 5. Build, Verify & Ship

Best for complex engineering changes requiring upfront spec and UX design, tested implementation, independent QA/security/ops sign-off, and clean release notes.

```mermaid
flowchart LR
    U["Engineering Goal"] --> A["analyst (Gemini: gemini-4-hydrogen)"]
    U --> UX["ui-ux-designer (OpenCode: nemotron-3.5-super-vl-free)"]
    A -->|"01-spec.md"| D["full-stack-developer (OpenCode: deepseek-v4.1-flash-free)"]
    UX -->|"01-design-spec.md"| D
    D -->|"code + 02-dev-handoff.md"| Q["qa-reviewer (Codex: gpt-6.2-sol)"]
    D -->|"code + 02-dev-handoff.md"| S["security-engineer (Gemini: gemini-helium)"]
    D -->|"code + 02-dev-handoff.md"| O["devops-engineer (OpenCode: deepseek-v4.1-flash-free)"]
    Q -->|"03-qa-review.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    S -->|"03-security-review.md"| W
    O -->|"03-deploy-readiness.md"| W
    W -->|"04-release-notes.md"| Out["PR / Release Ready"]
```

- `analyst` writes `01-spec.md` (`templates/engineering-spec.md`) while `ui-ux-designer` covers layouts/accessibility when UI is affected.
- `qa-reviewer`, `security-engineer`, and `devops-engineer` verify in parallel before `report-writer` compiles release notes.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `build-verify-ship` workflow for `<change>` in repo `<path>`. Save handoffs in `runs/<yyyy-mm-dd>-<slug>/`.

## 6. Production Incident Response & Postmortem

Best for diagnosing live outages or regressions, coordinating rollback/hotfix paths, assessing security impact, and producing blameless postmortems with tracked follow-ups.

```mermaid
flowchart LR
    U["Incident Alert / Logs"] --> O["devops-engineer (OpenCode: deepseek-v4.1-flash-free)"]
    U --> D["full-stack-developer (OpenCode: deepseek-v4.1-flash-free)"]
    U --> R["researcher (Codex: gpt-6-luna)"]
    O -->|"01-triage-and-rollback.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    D -->|"01-hotfix-and-rca.md"| A
    R -->|"01-vendor-and-cve.md"| A
    O -->|"01-triage-and-rollback.md"| S["security-engineer (Gemini: gemini-helium)"]
    R -->|"01-vendor-and-cve.md"| S
    A -->|"02-impact-timeline.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    S -->|"02-security-impact.md"| W
    A -->|"02-impact-timeline.md"| P["personal-agent (OpenCode: nemotron-3.5-super-vl-free)"]
    W -->|"03-postmortem.md"| Out["Mitigated + Postmortem"]
    P -->|"03-comms-and-actions.md"| Out
```

- `devops-engineer`, `full-stack-developer`, and `researcher` triage in parallel; `analyst` reconstructs UTC timeline/MTTR while `security-engineer` checks breach/exposure indicators.
- `report-writer` drafts `templates/incident-postmortem.md`; `personal-agent` drafts stakeholder updates (**Draft — review before sending**). Never deploy hotfixes or send notifications without explicit approval.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `incident-response` workflow for `<incident/symptom>` with logs at `<path>`. Save outputs in `runs/<yyyy-mm-dd>-<slug>/`.

## 7. Architecture Decision & RFC

Best for high-leverage technical decisions—build-vs-buy, database or cloud migrations, framework shifts, and system boundaries—requiring a formal RFC and ADR.

```mermaid
flowchart LR
    U["Architecture Question"] --> R["researcher (Codex: gpt-6-luna)"]
    R -->|"01-constraints-and-docs.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    R -->|"01-constraints-and-docs.md"| S["security-engineer (Gemini: gemini-helium)"]
    A -->|"02-tradeoff-matrix.md"| D["full-stack-developer (OpenCode: deepseek-v4.1-flash-free)"]
    S -->|"02-threat-model.md"| O["devops-engineer (OpenCode: deepseek-v4.1-flash-free)"]
    A -->|"02-tradeoff-matrix.md"| O
    D -->|"03-feasibility-spike.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    O -->|"03-ops-and-cost.md"| W
    W -->|"04-rfc-adr.md"| Out["Decision Record"]
```

- Security threat modeling and ops/rollback feasibility happen *before* the RFC locks in `templates/architecture-rfc.md`.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `architecture-rfc` workflow to evaluate `<decision/options>` for `<system>`. Save artifacts in `runs/<yyyy-mm-dd>-<slug>/`.

## 8. Vendor, Partner & Investment Due Diligence

Best for executive evaluations of SaaS vendors, strategic partners, acquisitions, or technical investments needing committee-ready Go / Conditional-Go / No-Go memos.

```mermaid
flowchart LR
    U["Target / Evaluation Scope"] --> R["researcher (Codex: gpt-6-luna)"]
    U --> S["security-engineer (Gemini: gemini-helium)"]
    R -->|"01-evidence-dossier.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    S -->|"01-security-posture.md"| A
    A -->|"02-scoring-and-tco.md"| P["personal-agent (OpenCode: nemotron-3.5-super-vl-free)"]
    P -->|"03-dd-questions.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    W -->|"04-committee-memo.md"| Out["Go / No-Go Verdict"]
```

- `researcher` covers filings, pricing, SLAs, and counter-evidence while `security-engineer` evaluates data residency, certifications claimed, and integration risk in parallel.
- `personal-agent` drafts the vendor questionnaire (**Draft — review before sending**); `report-writer` issues the committee memo with every gap preserved.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `due-diligence` workflow on `<vendor/partner/target>` against budget/criteria `<criteria>`. Save artifacts in `runs/<yyyy-mm-dd>-<slug>/`.

## 9. Go-To-Market & Conversion Growth Sprint

Best for optimizing an existing live product, landing page, or funnel through evidence-backed experiments, UX refinements, and QA-checked rollouts.

```mermaid
flowchart LR
    U["Funnel / Growth Goal"] --> R["researcher (Codex: gpt-6-luna)"]
    R -->|"01-market-benchmarks.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    A -->|"02-funnel-hypotheses.md"| M["marketing-agent (OpenCode: nemotron-3.5-lightning-free)"]
    A -->|"02-funnel-hypotheses.md"| UX["ui-ux-designer (OpenCode: nemotron-3.5-super-vl-free)"]
    M -->|"03-experiment-kit.md"| D["full-stack-developer (OpenCode: deepseek-v4.1-flash-free)"]
    UX -->|"03-ux-variants.md"| D
    D -->|"04-variant-handoff.md"| Q["qa-reviewer (Codex: gpt-6.2-sol)"]
    Q -->|"05-qa-check.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    W -->|"06-experiment-charter.md"| Out["Ready to Run"]
```

- Distinct from `product-launch`: targets measurable lifts on an **already live** surface using ICE-prioritized hypotheses from `analyst`.
- `marketing-agent` completes `templates/campaign-brief.md` with `[VERIFY]` proof audits; `ui-ux-designer` specs layout/contrast/mobile variants; `qa-reviewer` verifies flagged experiments before rollout.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `gtm-growth-sprint` workflow for `<live product/funnel>` using data at `<path>`. Save artifacts in `runs/<yyyy-mm-dd>-<slug>/`.

## 10. Security, Privacy & Compliance Readiness Audit

Best for pre-launch or periodic governance reviews covering independent application security, infra/header hardening, dependencies, and applicable standards mapping.

```mermaid
flowchart LR
    U["Repo / Deployment Scope"] --> S["security-engineer (Gemini: gemini-helium)"]
    U --> R["researcher (Codex: gpt-6-luna)"]
    S -->|"01-appsec-audit.md"| A["analyst (Gemini: gemini-4-hydrogen)"]
    R -->|"01-standards-map.md"| A
    S -->|"01-appsec-audit.md"| O["devops-engineer (OpenCode: deepseek-v4.1-flash-free)"]
    A -->|"02-risk-register.md"| W["report-writer (Codex: gpt-6.1-terra)"]
    O -->|"02-infra-remediation.md"| W
    W -->|"03-readiness-report.md"| Out["Remediation Plan"]
```

- Zero self-auditing: `security-engineer` (`antigravity`) audits code independently while `researcher` (`codex`) maps Tier 1 advisories and privacy controls.
- `devops-engineer` designs deploy/header/secret hardening plans; `report-writer` explicitly states results are technical readiness checks, not formal legal certification.
- **Copy-paste trigger:**
  > Using the team in `team.json`, run the `security-compliance-audit` workflow on `<repo/url>` targeting `<standard/region>`. Save artifacts in `runs/<yyyy-mm-dd>-<slug>/`.

## Scaling Tips

- **Reasoning profiles:** Every playbook declares a `defaultProfile` in [team.json](./team.json) (`deep` for 9 playbooks, `balanced` for `personal-ops`). Override per run with `-Profile fast|balanced|deep` in `scripts/new-run.ps1`.
- **Max 2 retries:** On failure or `FAIL` verdict, send one targeted fix brief with exact evidence; escalate reasoning level on retry 2; pause and report to the user if still blocked.
