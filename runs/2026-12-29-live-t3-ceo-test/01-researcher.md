# S1–S6 Citation Audit — Live T3 CEO Test (2026-12-29)
```yaml
run_id: 2026-12-29-live-t3-ceo-test
agent_id: researcher
model_used: opencode/hy4-flash-free
reasoning_option: high
status: complete
confidence: high
retry_count: 0
inputs_read:
  - agents/researcher.md
  - templates/handoff.md
  - team.json
  - runs/2026-12-29-agi-integration/01-agi-research.md
  - memory/README.md
outputs_written:
  - runs/2026-12-29-live-t3-ceo-test/01-researcher.md
qa_gate: pass-with-notes
next_recommended_agent: analyst
```

### Summary
- All 6 S1–S6 URLs in `team.json` and `runs/2026-12-29-agi-integration/01-agi-research.md`, plus all 3 citation URLs in `memory/README.md`, resolve live; **zero invented or broken URLs**.
- Every arXiv ID maps to the claimed paper; S5 is an exact match, S2/S3 core claims hold with minor title/venue caveats.
- Material stale/mismatched items: S1 revision year (`2024` vs v5 `2025`), S4 subtitle/authors/year/takeaway, S6 synthetic titles and stale launch-window scores, plus `schema v1.5` and Codex QA claims in the brief.
- `team.json` autonomy mapping (10 agents at Level 2–4, zero Level 5; ceiling 4) is internally consistent with S1 and unchanged.

### Verified Facts vs Assumptions
- **Observed Facts:** Live `webfetch` of each canonical URL on 2026-12-29; exact arXiv titles/authors/submission dates, official ARC Prize blog index and launch post text, and verbatim repo lines cited below.
- **Calculated Estimates / Assumptions:** Tier labels (T1/T2) copied from `team.json` and the brief, not re-adjudicated; no benchmark scores are independently reproduced.
- **Contradiction Check:** S1 `Virtuoso` vs `Exceptional` is already documented in brief §4 and confirmed by arXiv v5 comments; no silent smoothing.

### Verification / Sources
| ID | Ref | Canonical URL | Verified dates | Tier | Status |
|---|---|---|---|---|---|
| S1 | arXiv:2311.02462 | https://arxiv.org/abs/2311.02462 | 2023-11-04; v5 2025-09-24 | 2 | Live 200; stale rev year |
| S2 | arXiv:2309.02427 | https://arxiv.org/abs/2309.02427 | 2023-09-05; v3 2024-03-15 (TMLR) | 2 | Live 200; title suffix |
| S3 | arXiv:2303.11366 | https://arxiv.org/abs/2303.11366 | 2023-03-20; v4 2023-10-10 | 2 | Live 200; venue `[VERIFY]` |
| S4 | arXiv:2512.13564 | https://arxiv.org/abs/2512.13564 | 2025-12-15; v2 2026-01-13 | 2 | Live 200; title/authors |
| S5 | arXiv:1911.01547 | https://arxiv.org/abs/1911.01547 | 2019-11-05; v2 2019-11-25 | 2 | Live 200; exact match |
| S6 | arcprize.org | https://arcprize.org ; https://arcprize.org/blog/arc-agi-3-launch ; https://arcprize.org/arc-agi/3 | 2026-03-25 | 1 | Live 200; stale scores |

### Mismatches, Stale Claims & Unverified Links (verbatim)
- **S1 stale year / author order:** `team.json:89` and brief:48 say `"2023 (rev. 2024)"`; arXiv v5 last revised **24 Sep 2025** (ICML 2024). `team.json:88` / brief:48 `"Morris, Legg, Sohl-Dickstein et al. (Google DeepMind)"` is non-canonical author order (v5: Morris, Sohl-Dickstein, ..., Legg). Brief:18 `"Level 4 Exceptional/Virtuoso ≥99th pct"` — v5 confirms current name `"Exceptional"`; brief:56 documents the drift.
- **S2 non-verbatim title:** `team.json:97` and brief:49 `"Cognitive Architectures for Language Agents (CoALA)"` vs canonical `"Cognitive Architectures for Language Agents"`; `memory/README.md:3` uses the canonical title. Claimed memory/action taxonomy matches across all 3 files.
- **S3 venue `[VERIFY]` / numeric precision:** `team.json:108` and brief:50 `"(NeurIPS)"` is absent from the arXiv abs metadata (websearch tool cancelled; no external confirmation). `team.json:113` `"91% HumanEval vs. ~80% GPT-4 baseline"` matches abstract `"91% pass@1 accuracy on the HumanEval coding benchmark, surpassing the previous state-of-the-art GPT-4 that achieves 80%"` (80% is exact, not approximate). `memory/README.md:3` link valid.
- **S4 title/authors/year/takeaway:** `team.json:117-123` and brief:51 `"Memory in the Age of AI Agents: A Survey — Forms, Functions and Dynamics"`, `"arXiv Survey"`, `"2025"`, `"Motivates explicit curation, promotion, and pruning rules for persistent team memory."` Canonical title is `"Memory in the Age of AI Agents"` (Yuyang Hu et al., 47 authors; v1 15 Dec 2025, v2 13 Jan 2026); `"promotion, and pruning"` not in abstract `[VERIFY]`. `memory/README.md:21` `"memory curation guidance"` is loosely supported by forms/functions/dynamics.
- **S6 synthetic titles:** `team.json:137` `"ARC-AGI-3 Interactive Reasoning Benchmark"` vs brief:53 `"ARC-AGI-3 Official Announcement & Benchmark Hub"`; canonical titles are `"ARC Prize"` (homepage), `"ARC-AGI-3"` (benchmark page), `"Announcing ARC-AGI-3"` (launch post). Neither repo title is verbatim.
- **S6 partial score `[VERIFY]`:** brief:39 and 53 `"(~0.26%–0.51% AI vs. 100% human baseline)"`; official launch post says `"Humans score 100%. Frontier AI scores 0.51%."` — 0.51% and 2026-03-25 (`"Published 25 Mar 2026"`) verified; `"~0.26%"` not found in official launch post; zero-instruction turn-based framing verified verbatim.
- **S6 stale currency:** official homepage banner `"ARC Prize 2026 has finished."` and blog entries `12.04.26 - ARC Prize 2026 Results and Analysis`, `09.03.26 - OpenAI's GPT-6 Astra on ARC-AGI-3` supersede brief:39-40 launch-window framing; `team.json:143` takeaway correctly carries no numbers.
- **Adjacent stale claims in brief:** brief:3 and 83 `"schema v1.5"` vs `team.json:2` `"schemaVersion": "1.7"`; brief:36 `"qa-reviewer` on `codex`" vs `team.json:571` `"opencode/mimo-v2.6-flash-free"` (Codex standby only, `team.json:221`). `agents/researcher.md:4` still declares Codex/gpt-6-luna; out of scope to edit.

### QA Gate Self-Check
- [x] Every material claim traces to a live URL or cited repo file:line.
- [x] No invented stats, quotes, credentials, or local personal paths leaked.
- [x] All caveats, contradictions, and `[VERIFY]` flags preserved verbatim.
- [x] Scope matches brief; zero unrelated files edited.

### Open Questions / Blockers
- `analyst` should reconcile S1/S4/S6 metadata, resolve S4 `"promotion, and pruning"` / S3 NeurIPS venue / S6 `"~0.26%"` provenance, and refresh brief schema/model references before CEO approval.
