# Cross-Provider Adversarial QA Review Template

Use for `adversarial-review` runs or whenever a second provider audits high-stakes code, research, analysis, copy, or reports.

```yaml
run_id: YYYY-MM-DD-short-slug
reviewer_agent: analyst # or researcher (prefer a different provider from the author)
reviewed_agent: full-stack-developer
reviewed_artifacts:
  - path/to/artifact
verdict: PASS # PASS | PASS WITH NOTES | FAIL
```

## Severity Scale
- **P0 (Blocker):** Incorrect result, broken build/security vulnerability, fabricated claim/URL, or data-loss risk. Must fix before shipping.
- **P1 (High):** Material gap, missing edge case, unsupported recommendation, or misleading copy/stat. Fix before shipping or explicitly approve waiver.
- **P2 (Medium):** Clarity, maintainability, missing test coverage, or unflagged minor assumption.
- **P3 (Low):** Polish, wording, or optional optimization.

## Findings
| ID | Severity | Location (`file:line` or section) | Defect / Evidence | Concrete Fix |
|---|---|---|---|---|
| F1 | P0/P1/P2/P3 | ... | ... | ... |

## Verification Performed
- Commands re-run, math re-calculated, or sources independently cross-checked.

## Verdict & Next Action
- **Verdict:** `PASS` | `PASS WITH NOTES` | `FAIL`
- **Action:** Ship / route targeted fix list back to `<author_agent>` (max 2 retries before escalating).
