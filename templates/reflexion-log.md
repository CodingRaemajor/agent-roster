# Reflexion Log Template (Verbal Self-Critique)

Adapted from **Reflexion: Language Agents with Verbal Reinforcement Learning** ([arXiv:2303.11366](https://arxiv.org/abs/2303.11366)). Use after any failed build, failed test, `FAIL` QA/security verdict, or unexpected edge case so the next retry (and future runs) improves without repeating the same mistake.

```yaml
run_id: YYYY-MM-DD-short-slug
agent_id: full-stack-developer # agent that experienced the failure
reviewer_or_signal: npm run build | qa-reviewer | security-engineer # grounded feedback source
attempt: 1 # 1..3 (escalate to user after 2 retries per AGENTS.md)
promote_to_procedural: false # true only if general, verified, and likely to recur
promoted_rule_id: none # e.g. PR-007
```

## 1. Failure Signal (Exact Quote)
- Quote the exact error output, failing assertion, CSP violation, or `P0`/`P1` finding (`file:line`).
- **Command & Exit Code:** `<exact command>` -> exit `<code>`.

## 2. Root Cause (Not Symptom)
- Why did this happen? Separate the direct trigger from any missing assumption, environment quirk, or spec gap.

## 3. Verbal Reflection (Semantic Gradient)
- *In one or two concrete sentences:* What specific rule or check should have prevented this mistake on the first attempt?

## 4. Next-Trial Action Plan
- Exact minimal change(s) to make on the retry.
- Exact verification command / screenshot / independent review required to confirm resolution.

## 5. Verification Result (After Retry)
- **Status:** `resolved` | `still-blocked`
- **Evidence:** Exact exit code, test count, or reviewer verdict (`PASS` / `PASS WITH NOTES` / `FAIL`).
- **Memory Update:** If `promote_to_procedural: true`, link the new `EP-XXX` row in `memory/episodic-log.md` and `PR-XXX` section in `memory/procedural-lessons.md`.
