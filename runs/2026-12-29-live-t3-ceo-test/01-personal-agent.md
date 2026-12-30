# 01-personal-agent — CEO Onboarding & Live-Test Checklist (Draft)
run_id: 2026-12-29-live-t3-ceo-test
agent_id: personal-agent
model_used: opencode/nemotron-3.5-super-vl-free
reasoning_option: variant: "high"
status: complete
confidence: high
retry_count: 0
inputs_read:
  - agents/personal-agent.md
  - templates/handoff.md
  - runs/2026-12-29-live-t3-ceo-test/00-brief.md
  - README.md
outputs_written:
  - runs/2026-12-29-live-t3-ceo-test/01-personal-agent.md
qa_gate: pass
next_recommended_agent: report-writer

### Summary
- Maya (personal-agent) produced a CEO Now/Next/Later onboarding & live-test checklist plus one review-gated beta-tester invite draft for the AgentRoster live T3 Code test.
- All work is read-only; zero messages sent, zero source files edited, zero commits or deploys.

### Verified Facts vs Assumptions
**Observed Facts:** `00-brief.md`, `agents/personal-agent.md`, `templates/handoff.md`, and `README.md` define the run, roster, output path, and the `99-ceo-approval.md` pending decision gate at #ceo.
**Calculated Estimates / Assumptions:** Time estimates are rough placeholders; invite `[name]` and `[date]` are placeholders pending CEO input.

### Verification / Sources
- agents/personal-agent.md, templates/handoff.md, runs/2026-12-29-live-t3-ceo-test/00-brief.md, README.md (repo-relative). No commands run; no personal Windows paths.

### QA Gate Self-Check
- [ ] Every claim traces to a real repo file; no hardcoded Windows paths or invented stats. Output confined to `runs/2026-12-29-live-t3-ceo-test/01-personal-agent.md` and <=60 lines.
- [ ] Invite draft marked **Draft — review before sending** with explicit placeholders.

### Open Questions / Blockers
- CEO to confirm beta-tester `[name]` and reply-by `[date]` before the invite is sent (this agent never sends it).
- Confirm `opencode`, `antigravity`, and `codex` providers are enabled/signed in before Stage 1 dispatch.

## CEO Onboarding & Live-Test Checklist (T3 Code + Agent HQ Office)

### Now — unblock Stage 1 today
1. Enable and sign in to `opencode`, `antigravity`, and `codex` providers in T3 Code settings. (~5 min; blocks all specialist dispatch.)
2. Call `orchestrator_capabilities` to confirm all ten `team.json` models are live before dispatching agents. (~5 min; hard prerequisite per brief.)
3. Open the Agent HQ Office preview (https://agent-roster-iota.vercel.app), sign up/log in as CEO at #intro, and unlock the #ceo Approval Desk. (~10 min; required for the final approval gate.)
4. Run `npm run check` and `npm run validate` locally to confirm repo health before audits begin. (~10 min.)

### Next — core execution as outputs land
5. Read each `01-*.md` specialist output in `runs/2026-12-29-live-t3-ceo-test/` as it appears (~5 min each; feeds Nora's Stage 2 synthesis).
6. Review `02-report-writer.md` executive synthesis when Stage 2 completes (~15 min).
7. Approve or request changes on `99-ceo-approval.md` at the #ceo Approval Desk — decision currently `pending`. (~10 min; final gate before any external side effect.)

### Later — post-approval or optional
8. Re-run playbooks or `npm run build` only after provider/model sync updates are confirmed. (Optional.)
9. Launch 10 dedicated top-level threads (one per role) via `t3_thread_launch` if persistent per-role threads are wanted. (Optional.)
10. Log verified episodes to `memory/episodic-log.md` and lessons to `memory/procedural-lessons.md` after real test results. (Ongoing CoALA hygiene.)

### Review-gated beta-tester invite draft
**Draft — review before sending**
Hi [name], I'm running a live end-to-end test of the AgentRoster ten-agent team on T3 Code today and would love your fresh eyes as a beta tester. Could you open the Agent HQ Office preview, sign up as CEO, and share one thing that feels unclear or broken? No commit needed — just your reaction by [date].
