# Architecture RFC & ADR Template

Use for `architecture-rfc` runs covering build-vs-buy choices, migrations, major refactors, or platform decisions.

```yaml
run_id: YYYY-MM-DD-short-slug
adr_id: ADR-001
status: proposed # proposed | accepted | superseded | rejected
deciders:
  - project-owner
date: YYYY-MM-DD
```

## 1. Context & Problem Statement
- What technical or business constraint makes this decision necessary *now*?
- Link upstream evidence (`01-research.md`, metrics, current pain points).

## 2. Decision Drivers & Non-Goals
- **Drivers (weighted):** e.g., Reliability (30%), Cost/TCO (25%), Maintainability (25%), Time to Ship (20%)
- **Non-Goals:** Explicitly excluded scope

## 3. Options Evaluated
| Criterion (Weight) | Option A: <name> | Option B: <name> | Option C: Status Quo |
|---|---|---|---|
| Key trade-off | ... | ... | ... |
| Est. Cost / TCO | ... | ... | ... |
| Operational Risk | ... | ... | ... |
| **Weighted Score** | `X / 5` | `X / 5` | `X / 5` |

## 4. Proposed Decision (ADR)
- Clear one-paragraph statement of the chosen option, core interfaces/boundaries, and spike/prototype evidence from `full-stack-developer`.

## 5. Failure Modes, Security & Rollback
- Single points of failure, data-loss/migration risks, security posture, and exact rollback procedure.

## 6. Migration / Rollout Plan & Revisit Triggers
- Phased rollout (canary / feature flag / backfill), observability checks, and conditions that would trigger revisiting this ADR.

## 7. Open Risks & Dissenting Notes
- Preserve unresolved trade-offs, low-confidence estimates, and alternatives rejected with concrete reasons.
