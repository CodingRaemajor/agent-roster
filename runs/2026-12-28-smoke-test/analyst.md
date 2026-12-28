```yaml
run_id: 2026-12-28-smoke-test
agent_id: analyst
model_used: antigravity/gemini-4-hydrogen
status: complete
inputs_read:
  - agents/analyst.md
  - templates/handoff.md
outputs_written:
  - runs/2026-12-28-smoke-test/analyst.md
next_recommended_agent: report-writer
```

### Summary
- **Channel Comparison:** Community post achieves the lowest CPC ($0.00), followed by Newsletter ($2.00) and Paid social ($2.50).
- **Recommendation:** Prioritize Community post and Newsletter for initial cost efficiency while keeping Paid social tests small, because achievable click volume and conversion rate are not yet known.

| Channel | Spend (Fact) | Clicks (Fact) | CPC (Calculated Estimate) |
|---|---:|---:|---:|
| Newsletter | $100 | 50 | $2.00 |
| Community post | $0 | 40 | $0.00 |
| Paid social | $200 | 80 | $2.50 |

### Verified Facts vs Assumptions
- **Observed Facts (Confidence: high, hypothetical inputs):** Spend and click counts come directly from the smoke-test prompt (Newsletter: $100, 50; Community post: $0, 40; Paid social: $200, 80).
- **Calculated Estimates (Confidence: high):** `CPC = Spend / Clicks` yields $2.00 for Newsletter, $0.00 for Community post, and $2.50 for Paid social.
- **Assumptions (Confidence: low):** Assumes Community post has zero hidden labor cost and all clicks have equal quality; actual click volume scalability and conversion rate are not yet known.

### Verification / Sources
- Direct arithmetic verification from prompt mock inputs (`2026-12-28`); files read: `agents/analyst.md`, `templates/handoff.md`.

### Open Questions / Blockers
- Missing downstream conversion rates, achievable click volume ceilings, and non-media labor costs per channel.
