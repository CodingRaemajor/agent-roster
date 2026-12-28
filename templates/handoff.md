# Agent Handoff Template

Use this contract at the top or end of every artifact under `runs/<yyyy-mm-dd>-<slug>/` so downstream agents and the coordinator can verify provenance, pass QA gates, and handle retries without re-reading chat history.

## 1. Coordinator -> Agent Brief

```yaml
run_id: YYYY-MM-DD-short-slug
from_agent: coordinator # or upstream agent id
to_agent: researcher # full-stack-developer | personal-agent | analyst | report-writer | marketing-agent | researcher
reasoning_profile: deep # fast | balanced | deep
objective: One-sentence statement of the exact outcome needed
inputs:
  - path/or/url/to/input-1
templates:
  - templates/handoff.md
output_path: runs/YYYY-MM-DD-short-slug/01-output.md
acceptance_criteria:
  - Concrete pass/fail check 1
constraints:
  - Audience, format, length, deadline, tech stack, or brand voice rules
out_of_scope:
  - Things this agent should NOT do
```

## 2. Agent -> Downstream Handoff

```yaml
run_id: YYYY-MM-DD-short-slug
agent_id: researcher
model_used: providerInstanceId/model
reasoning_option: high # exact option value used, or default
status: complete # complete | partial | blocked
confidence: high # high | medium | low
retry_count: 0
inputs_read:
  - exact/path/or/url/actually/read
outputs_written:
  - runs/YYYY-MM-DD-short-slug/01-output.md
qa_gate: pass # pass | pass-with-notes | fail
next_recommended_agent: analyst # or none
```

### Summary
- 3–5 crisp bullets capturing the headline outcome.

### Verified Facts vs Assumptions
- **Observed Facts:** Directly backed by cited files, URLs, or command outputs.
- **Calculated Estimates / Assumptions:** Any derivations, judgment calls, or low-confidence items.

### Verification / Sources
- Commands run + exact exit codes and key metrics (code tasks), or source IDs/URLs + dates + tiers (research/analysis/writing).

### QA Gate Self-Check
- [ ] Every material claim traces to a real file, URL, or command output.
- [ ] No invented stats, quotes, credentials, or local personal paths leaked.
- [ ] All caveats, contradictions, and `[VERIFY]` flags preserved verbatim.
- [ ] Scope matches brief; zero unrelated files edited.

### Open Questions / Blockers
- Unresolved conflicts, `[VERIFY]` flags, missing inputs, retry needs, or decisions required from the user.
