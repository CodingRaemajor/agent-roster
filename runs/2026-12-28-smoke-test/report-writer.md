# Executive summary: team roster

**Audience:** Team owner. **Context:** Live smoke test.

The team configuration lists six agents across three provider IDs: `opencode`, `antigravity`, and `codex`.

- `opencode`: full-stack-developer, personal-agent, marketing-agent.
- `antigravity`: analyst.
- `codex`: report-writer, researcher.
- Live smoke testing is in progress; no external actions are authorized.

```yaml
run_id: 2026-12-28-smoke-test
agent_id: report-writer
model_used: codex/gpt-6.1-terra
status: complete
inputs_read:
  - agents/report-writer.md
  - templates/handoff.md
  - team.json
outputs_written:
  - runs/2026-12-28-smoke-test/report-writer.md
next_recommended_agent: none
```

### Verified Facts vs Assumptions
- **Verified:** Roster and provider IDs are configured in `team.json`.
- **Assumptions / Estimates:** None.

### Verification / Sources
- `team.json`, updated 2026-12-28; smoke-test status and authorization from the coordinator brief.

### Open Questions / Blockers
- Provider availability and other agents' smoke-test results were not assessed in this memo.
