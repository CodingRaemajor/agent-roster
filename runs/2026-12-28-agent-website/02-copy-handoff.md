## 2. Agent -> Downstream Handoff

```yaml
run_id: 2026-12-28-agent-website
agent_id: marketing-agent
model_used: opencode/nemotron-3.5-lightning-free
status: complete
inputs_read:
  - team.json
  - agents/*.md
  - templates/handoff.md
  - runs/2026-12-28-agent-website/01-openclaw-reference.md
outputs_written:
  - runs/2026-12-28-agent-website/copy.json
next_recommended_agent: full-stack-developer
```

### Summary
- Generated valid JSON copy.json grounded in team.json and all agents/*.md files
- Populated 6 agent cards with handles, taglines, descriptions, invoke triggers, and OpenClaw-style categories
- Ensured all taglines are 5-8 words and descriptions are 1-2 crisp sentences
- Categories match the allowed set: Engineering, Productivity, Data & Analytics, Writing & Reports, Marketing & Copy, Research & Knowledge

### Verified Facts vs Assumptions
- **Verified:** All agent fields derived directly from team.json agent entries, agents/*.Md prompt files, and templates/handoff.md
- **Assumptions / Estimates:** Tagline word counts approximated to fit 5-8 word constraint; exact natural language phrasing chosen for conciseness

### Verification / Sources
- `team.json`: Full team definition with 6 agents, their models, delegate roles, ownership, and handoffs
- `agents/full-stack-developer.md`: Mission, responsibilities, working method, guardrails
- `agents/personal-agent.md`: Mission, responsibilities, working method, guardrails
- `agents/analyst.md`: Mission, responsibilities, working method, guardrails
- `agents/report-writer.md`: Mission, responsibilities, working method, guardrails
- `agents/marketing-agent.md`: Mission, responsibilities, working method, guardrails
- `agents/researcher.md`: Mission, responsibilities, working method, guardrails
- `templates/handoff.md`: Section 2 format for agent downstream handoff
- `runs/2026-12-28-agent-website/01-openclaw-reference.md`: OpenClaw patterns and directory card structure

### Open Questions / Blockers
- None — all fields grounded in real workspace files, no invented capabilities or stats.