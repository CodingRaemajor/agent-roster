# Agent Handoff Template

Use this format at the top or end of every artifact written under `runs/<yyyy-mm-dd>-<slug>/` so downstream agents and the coordinator can verify provenance without re-reading chat history.

## 1. Coordinator -> Agent Brief

```yaml
run_id: YYYY-MM-DD-short-slug
from_agent: coordinator # or upstream agent id
to_agent: researcher # full-stack-developer | personal-agent | analyst | report-writer | marketing-agent | researcher
objective: One-sentence statement of the exact outcome needed
inputs:
  - path/or/url/to/input-1
output_path: runs/YYYY-MM-DD-short-slug/01-output.md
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
status: complete # complete | partial | blocked
inputs_read:
  - path/or/url/actually/read
outputs_written:
  - runs/YYYY-MM-DD-short-slug/01-output.md
next_recommended_agent: analyst # or none
```

### Summary
- 3–5 bullet points capturing the headline outcome.

### Verified Facts vs Assumptions
- **Verified:** Facts directly supported by cited files, URLs, or command outputs.
- **Assumptions / Estimates:** Any judgment calls, extrapolations, or low-confidence items.

### Verification / Sources
- Commands run + pass/fail results (for code tasks), or source IDs/URLs + dates (for research/analysis/writing).

### Open Questions / Blockers
- Unresolved conflicts, `[VERIFY]` flags, missing inputs, or decisions needed from the user.
