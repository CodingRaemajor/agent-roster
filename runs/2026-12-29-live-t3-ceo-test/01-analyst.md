# Quantitative Audit: `team.json` Schema v1.6

```yaml
run_id: 2026-12-29-live-t3-ceo-test
agent_id: analyst
model_used: antigravity/gemini-4-hydrogen
reasoning_option: xhigh
status: complete
confidence: high
retry_count: 0
inputs_read:
  - agents/analyst.md
  - templates/handoff.md
  - team.json
  - runs/2026-12-29-live-t3-ceo-test/00-brief.md
  - memory/procedural-lessons.md
outputs_written:
  - runs/2026-12-29-live-t3-ceo-test/01-analyst.md
qa_gate: pass
next_recommended_agent: report-writer
```

### Summary
- **Autonomy (Observed Fact):** `10/10` (`100.0%`) agents comply with the `L4` ceiling (`L0: 0`, `L1: 0`, `L2: 2` [`20.0%`], `L3: 5` [`50.0%`], `L4: 3` [`30.0%`], `L5: 0`; mean `3.10`, median `3.0`).
- **Provider Concentration (Observed Fact / Calculated Estimate):** Primary routing is `50.0%` `opencode` (`5/10`), `30.0%` `codex` (`3/10`), `20.0%` `antigravity` (`2/10`), yielding HHI `3,800/10,000` (`0.38`, **Calculated Estimate**, high confidence).
- **Fallback Coverage (Observed Fact):** `10/10` (`100.0%`) agents hold `>=1` cross-provider fallback (`5/10` both-cross, `5/10` mixed 1-cross/1-same, `0/10` same-only); across `20` slots, `15/20` (`75.0%`) are cross-provider and `5/20` (`25.0%`) same-provider.
- **Playbooks (Observed Fact / Calculated Estimate):** `10` playbooks span `37` stages (`15/37` = `40.5%` parallel, `22/37` = `59.5%` serial) and `57` agent slots (`9/10` parallel-enabled; max fan-out `4`; `-35.1%` serial steps assuming equal stage duration, **Calculated Estimate**).
- **Recommendation (Calculated Estimate):** Pass `team.json` `v1.6` for this live test; in `v1.7`, diversify `ui-ux-designer` `FB2` to `codex`, decouple `security-engineer` `FB1` from `qa-reviewer`'s model (`gpt-6.2-sol`), and test `opencode` fallback viability.

### Verified Facts vs Assumptions
| Audit Dimension | Breakdown (Units & Denominators) | Details / Agents | Epistemic Label |
|---|---|---|---|
| Autonomy L0–L5 (`n=10` agents) | `L0:0`, `L1:0`, `L2:2` (`20.0%`), `L3:5` (`50.0%`), `L4:3` (`30.0%`), `L5:0` | L2: `personal-agent`, `marketing-agent`; L3: 5 roles; L4: `full-stack-developer`, `qa-reviewer`, `devops-engineer` | Observed Fact |
| Primary Providers (`n=10` agents) | `opencode: 5/10` (`50.0%`), `codex: 3/10` (`30.0%`), `antigravity: 2/10` (`20.0%`) | `8` unique primary models; `0/10` `target` vs `modelSelection` mismatches | Observed Fact |
| Fallback Slots (`n=20` slots) | Cross-provider: `15/20` (`75.0%`); Same-provider: `5/20` (`25.0%`) | Slots by target: `antigravity: 11/20` (`55.0%`), `codex: 9/20` (`45.0%`), `opencode: 0/20` (`0.0%`) | Observed Fact |
| Fallback Agents (`n=10` agents) | `5/10` (`50.0%`) 2-cross; `5/10` (`50.0%`) 1-cross+1-same; `0/10` 0-cross | `FB1` cross: `8/10` (`80.0%`); `FB1` same: `2/10` (`analyst`, `researcher`); all-3-provider chains: `4/10` (`40.0%`) | Observed Fact |
| Playbooks (`n=10`, `37` stages, `57` slots) | Parallel stages: `15/37` (`40.5%`); Serial stages: `22/37` (`59.5%`) | Mean `3.7` stages (`2–6`), `5.7` slots, `1.54` agents/stage; max fan `4`; `9/10` parallel (`research-to-report` serial) | Observed Fact |
| Playbook Provider Touch (`n=10`) | `opencode: 8/10` (`80.0%`), `codex: 10/10` (`100.0%`), `antigravity: 10/10` (`100.0%`) | Hub frequency: `analyst` (`10`), `report-writer` (`10`), `researcher` (`9`), `security-engineer` (`7`) | Observed Fact |

- **SPOF & Outage Scenarios (Calculated Estimate, high conf.):** HHI = `50^2+30^2+20^2 = 3,800` (`0.38` vs `0.333` equal 3-provider split). Base single outage (`opencode`): `5/5` affected agents route `FB1` to `antigravity` (**Observed Fact**). Downside dual outage (`antigravity + codex`): strands `5/10` (`50.0%`) agents (`opencode` holds `0/20` fallback slots). Downside dual outage (`antigravity + opencode`): strands `1/10` (`ui-ux-designer`, lacks `codex`). Under `antigravity` outage, `security-engineer` `FB1` (`codex/gpt-6.2-sol`) matches `qa-reviewer`'s model (**Observed Fact**).
- **Concurrency Sensitivity (Calculated Estimate, low-med conf.):** Base compression `(57-37)/57 = 35.1%` fewer sequential stage steps (`1.54x` mean width). Downside sensitivity: `1` QA/security retry loop adds `1–2` sequential stages (`~2.7%–5.4%` step growth), narrowing compression if bottleneck stages stall.
- **Assumptions & Falsification Triggers (Assumption, med conf.):** Assumes listed `fallbackTargets` have active T3 Code model access and quota under `fallbackPolicy.explicitApprovalRequired: true` (unprobed here), and assumes comparable per-stage runtime. Live `orchestrator_capabilities` errors or uneven stage wall-clock timings falsify these estimates.

### Verification / Sources
- **Sources:** `team.json` (`schemaVersion: "1.6"`, `updatedAt: "2026-12-29"`, lines `1–912`), `agents/analyst.md`, `templates/handoff.md`, `runs/2026-12-29-live-t3-ceo-test/00-brief.md`, `memory/procedural-lessons.md`.
- **Checks:** Two read-only Node.js stdin scripts parsed `team.json` (`exit 0`), verifying autonomy counts, provider shares, HHI, `20` fallback classifications, outage stranding, and `10`-playbook stage/slot sums.

### QA Gate Self-Check
- [x] Every figure traces to `team.json` (`v1.6`) or Node.js script output (`exit 0`) with explicit Observed Fact / Calculated Estimate / Assumption labels.
- [x] Zero invented stats, quotes, credentials, or personal Windows paths; repo-relative paths only.
- [x] All caveats, dual-outage/model-coupling risks, and unprobed fallback assumptions preserved verbatim.
- [x] Scope matches `00-brief.md`; only `runs/2026-12-29-live-t3-ceo-test/01-analyst.md` written; zero source edits, subagents, or git mutations.

### Open Questions / Blockers
- Should `ui-ux-designer` swap `FB2` (`antigravity/gemini-4-hydrogen`) for a `codex` multimodal target and should `antigravity`/`codex` roles add `opencode` fallbacks to eliminate dual-outage stranding?
- Under `antigravity` outage, should `security-engineer` `FB1` shift off `codex/gpt-6.2-sol` (shared with `qa-reviewer`) to preserve cross-model review independence?
