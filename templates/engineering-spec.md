# Engineering Specification Template

Use before non-trivial implementation in `build-verify-ship` or `product-launch` runs.

```yaml
run_id: YYYY-MM-DD-short-slug
owner: analyst # or full-stack-developer
target_repo: path/or/repo
status: draft # draft | approved
```

## 1. Problem & Goal
- One short paragraph describing the user problem and measurable success outcome.

## 2. Non-Goals (Out of Scope)
- Explicitly list what this change will **not** do.

## 3. Architecture & Data Flow
- Files/modules affected, API/schema changes, external dependencies (prefer zero new deps), and security/auth boundaries.

## 4. Edge Cases & Failure Modes
| Case | Expected Behavior | Handling / Fallback |
|---|---|---|
| Empty / missing input | ... | ... |
| Invalid input / auth fail | ... | ... |
| Timeout / partial failure | ... | ... |

## 5. Acceptance Criteria
- [ ] Criterion 1 (observable & testable)
- [ ] Criterion 2 (observable & testable)

## 6. Test Matrix
| Layer | Check / Command | Expected Result |
|---|---|---|
| Static / types / lint | ... | exit 0 |
| Unit / integration | ... | pass |
| Runtime / UI / mobile | ... | pass |

## 7. Rollback & Env Notes
- New env vars (names only, never values), migrations, and exact revert/rollback steps.
