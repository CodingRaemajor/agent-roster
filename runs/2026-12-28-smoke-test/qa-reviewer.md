# Team roster smoke review

```yaml
run_id: 2026-12-28-smoke-test
agent_id: qa-reviewer
model_used: codex/gpt-6.2-sol
reasoning_option: high
status: complete
confidence: high
retry_count: 0
inputs_read:
  - agents/qa-reviewer.md
  - templates/qa-review.md
  - templates/handoff.md
  - team.json
  - AGENTS.md
outputs_written:
  - runs/2026-12-28-smoke-test/qa-reviewer.md
qa_gate: pass
next_recommended_agent: none
```

### Summary

- **Verdict** PASS for roster consistency and local validation.
- All ten agent IDs, provider IDs, model IDs, option keys and values, and delegate roles match verbatim.
- Both JSON target forms and the deep-profile overrides agree, including the marketing agent's empty options.

### Findings

No P0–P3 defects in scope.

### Verified Facts vs Assumptions

- The roster at `AGENTS.md:9` through `AGENTS.md:18` matches the records starting at `team.json:100`, `team.json:149`, `team.json:201`, `team.json:249`, `team.json:295`, `team.json:330`, `team.json:379`, `team.json:426`, `team.json:472`, and `team.json:518`. No assumptions were needed.

### Verification / Sources

- `powershell -ExecutionPolicy Bypass -File scripts/validate-team.ps1` exited 0. It validated schema v1.3, 10 agents, 10 playbooks, 8 templates, and 3 reasoning profiles.
- In-memory roster comparison exited 0 with 10 of 10 matches.

### QA Gate Self-Check and Open Questions / Blockers

- Findings trace to the reviewed files and command results. Only this handoff was written. Live provider availability and dispatch remain unverified. No blockers for the local smoke test.
