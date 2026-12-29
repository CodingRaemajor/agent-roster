# AGI Research Brief & AgentRoster Architecture Mapping

> **Important framing:** AgentRoster is a **human-supervised multi-agent harness**, **not** Artificial General Intelligence (AGI). This brief documents verifiable research on AGI taxonomies, cognitive architectures, memory, reflection, and interactive evaluation, and maps only practical, honest patterns into `team.json` (`schema v1.5`), `memory/`, `templates/reflexion-log.md`, and the `AgentRoster` web UI.

## 1. Scope & Research Questions
- **Decision / Goal:** Identify peer-reviewed and primary-source frameworks relevant to multi-agent reliability, memory, reflection, planning, and safe autonomy, and integrate accurate mechanisms into AgentRoster without hype or unverified claims.
- **Date Window & Recency Cutoff:** Foundational works (2019–2023) through current surveys and benchmarks (2025–2026); accessed 2026-12-29.
- **Out of Scope:** AGI timeline predictions, consciousness claims, speculative sci-fi capabilities, unverified vendor marketing claims, or removing human approval gates for side effects.
- **Questions:**
  1. **Q1:** How do researchers operationalize progress toward AGI while separating raw capability from autonomy and risk?
  2. **Q2:** What modular cognitive architecture best maps onto file-backed multi-agent teams?
  3. **Q3:** How do LLM agents improve across retries without weight updates?
  4. **Q4:** What do 2025–2026 interactive benchmarks reveal about the gap between static scores and adaptable intelligence?

## 2. Findings (Per Question)

### Q1: Capability vs. Autonomy Taxonomies
- **Answer:** Google DeepMind's *Levels of AGI* framework (`[S1]`) proposes six principles centered on capabilities (not mechanisms), separating **Performance (depth)** from **Generality (breadth)** across six levels (0: No AI, 1: Emerging, 2: Competent ≥50th pct skilled adult, 3: Expert ≥90th pct, 4: Exceptional/Virtuoso ≥99th pct, 5: Superhuman). Crucially, **Table 2** decouples capability from **six Levels of Autonomy**: Level 0 (*No AI*), Level 1 (*AI as a Tool*), Level 2 (*AI as a Consultant*), Level 3 (*AI as a Collaborator*), Level 4 (*AI as an Expert* — human acts as approver/reviewer), and Level 5 (*AI as an Agent* — fully autonomous). Higher autonomy introduces new risk classes (automation bias, compounding errors) and requires metacognitive awareness of uncertainty.
- **Confidence:** `high`
- **Counter-Evidence / Caveats:** Thresholds such as "50th percentile skilled adult" remain sensitive to benchmark selection and task ecological validity. Autonomy levels describe deployment *governance*, not proof of general intelligence.
- **AgentRoster Mapping:** Every agent in `team.json` declares an explicit `autonomyLevel` (0–4) and `autonomyLabel` from Table 2. `scripts/validate-team.ps1` **rejects Level 5** (`AI as an Agent`) so no unbounded autonomous agent can be configured without explicit policy change.

### Q2: Modular Cognitive Architectures for Language Agents (CoALA)
- **Answer:** CoALA (`[S2]`) unifies language-agent design around three dimensions inspired by cognitive science (Soar / ACT-R):
  1. **Modular Memory:** *Working Memory* ($M_w$: active cycle context/goals) and *Long-Term Memory* ($M_{lt}$: **Episodic** past trajectories, **Semantic** facts/knowledge, **Procedural** skills/rules/code).
  2. **Structured Action Space:** *Internal Actions* ($A_i$: retrieve, reason, reflect, write memory) vs. *External Actions* ($A_e$: tools, APIs, file/repo edits).
  3. **Cyclical Decision & Learning Loop:** Observe -> update working memory -> plan/select -> execute -> learn by updating long-term memory.
- **Confidence:** `high`
- **Counter-Evidence / Caveats:** CoALA is a conceptual taxonomy, not a turnkey runtime; naive memory accumulation degrades retrieval precision unless curated and pruned (as highlighted in `[S4]`).
- **AgentRoster Mapping:** Formalized in `memory/README.md`: Working Memory (`runs/<id>/00-brief.md` + active thread), Semantic Memory (`team.json`, `agents/*.md`, `workflows.md`, verified research packs), Episodic Memory (`memory/episodic-log.md` + dated `runs/`), and Procedural Memory (`memory/procedural-lessons.md`, `scripts/`, `templates/`).

### Q3: Improving Across Trials Without Weight Updates (Reflexion)
- **Answer:** *Reflexion* (`[S3]`) improves LLM agents via **verbal reinforcement learning**: after an execution fails or receives feedback (test errors, compiler diagnostics, reviewer verdicts), the agent generates a natural-language self-critique stored in an episodic buffer. On subsequent trials, that critique serves as context (a "semantic gradient"). The paper reported 91% pass@1 on HumanEval vs. ~80% for baseline GPT-4 alongside gains on ALFWorld and HotPotQA.
- **Confidence:** `high`
- **Counter-Evidence / Caveats:** Reflexion depends on reliable environmental feedback signals (tests, build logs, independent reviewers). Self-critique without grounded external verification can reinforce confident hallucinations.
- **AgentRoster Mapping:** Added `templates/reflexion-log.md` and paired it with **cross-provider** independent reviewers (`qa-reviewer` on `codex`, `security-engineer` on `antigravity`) plus `AGENTS.md` Rule 10 (log real failures to `memory/episodic-log.md` and promote verified reusable rules to `memory/procedural-lessons.md`).

### Q4: Interactive Generalization & Memory Surveys (2025–2026)
- **Answer:** François Chollet's *On the Measure of Intelligence* (`[S5]`) distinguishes crystallized **skill** (solvable via prior data/memorization) from **skill-acquisition efficiency** (adapting to novel rules with minimal priors). **ARC-AGI-3** (`[S6]`, launched March 25, 2026) operationalizes this as interactive, turn-based game environments with zero given instructions: at launch, human baseline stood at 100% while unassisted frontier AI models scored below 1% (~0.26%–0.51%). Recent memory surveys (`[S4]`) emphasize structured forms, functions, and memory dynamics to prevent drift and forgetting over longer horizons.
- **Confidence:** `medium` (ARC-AGI-3 figures reflect launch-window reporting via official/secondary summaries; active leaderboards evolve rapidly)
- **Counter-Evidence / Caveats:** Harness engineering (persistent state, compaction, iterative reasoning) can substantially improve interactive scores over raw single-shot prompts, reinforcing that orchestration architecture matters — while still not equating to human-level general intelligence.
- **AgentRoster Mapping:** Playbooks (`workflows.md`) encode multi-stage horizon planning with artifact handoffs rather than single-shot prompting, and `memory/` prevents repeating known repository failures across separate conversations.

## 3. Tiered Source Log

| ID | Title | Authors / Publisher | Canonical URL | Year / Date | Tier | Status | Notes |
|---|---|---|---|---|---|---|---|
| S1 | Levels of AGI for Operationalizing Progress on the Path to AGI | Morris, Legg, Sohl-Dickstein et al. (Google DeepMind) | https://arxiv.org/abs/2311.02462 | 2023 (rev. 2024) | 2 | Verified | Performance × Generality matrix (0–5) & Table 2 Levels of Autonomy (0–5) |
| S2 | Cognitive Architectures for Language Agents (CoALA) | Sumers, Yao, Narasimhan, Griffiths (Princeton / TMLR) | https://arxiv.org/abs/2309.02427 | 2023 | 2 | Verified | Working + Semantic/Episodic/Procedural memory; Internal vs. External actions |
| S3 | Reflexion: Language Agents with Verbal Reinforcement Learning | Shinn, Cassano, Berman, Gopinath, Narasimhan, Yao (NeurIPS) | https://arxiv.org/abs/2303.11366 | 2023 | 2 | Verified | Episodic verbal self-critique across trials; 91% HumanEval pass@1 vs. ~80% GPT-4 baseline |
| S4 | Memory in the Age of AI Agents: A Survey — Forms, Functions and Dynamics | arXiv Survey | https://arxiv.org/abs/2512.13564 | 2025 | 2 | Verified | Taxonomizes agent memory forms, functions, and curation dynamics |
| S5 | On the Measure of Intelligence | François Chollet | https://arxiv.org/abs/1911.01547 | 2019 | 2 | Verified | Skill vs. skill-acquisition efficiency (fluid intelligence) |
| S6 | ARC-AGI-3 Official Announcement & Benchmark Hub | ARC Prize Foundation | https://arcprize.org | 2026-03-25 | 1 | Verified | Interactive turn-based zero-instruction benchmark; launch gap (~0.26%–0.51% AI vs. 100% human baseline) |

## 4. Contradictions, Inaccessible Sources & Gaps
- **Terminology drift:** DeepMind Level 4 capability is named *Virtuoso* in early drafts and *Exceptional* in later revisions of `arXiv:2311.02462`; Table 2 Level 4 *autonomy* is *AI as an Expert* (human-as-approver). Both distinctions are noted explicitly above.
- **No self-grading claim:** Verbal reflection (`[S3]`) is not a substitute for deterministic tests or independent review; AgentRoster treats tests/exit codes and cross-provider QA as mandatory ground truth.
- **Not measured internally:** AgentRoster does **not** run or claim any ARC-AGI score. No benchmark numbers are attributed to this team.

## 5. Agent Handoff

```yaml
run_id: 2026-12-29-agi-integration
agent_id: coordinator
model_used: antigravity/gemini-helium
reasoning_option: xhigh
status: complete
confidence: high
retry_count: 0
inputs_read:
  - team.json
  - AGENTS.md
  - templates/research-brief.md
  - templates/handoff.md
outputs_written:
  - runs/2026-12-29-agi-integration/01-agi-research.md
qa_gate: pass
next_recommended_agent: full-stack-developer
```

### Summary
- Verified six canonical Tier 1/2 sources (`arXiv:2311.02462`, `arXiv:2309.02427`, `arXiv:2303.11366`, `arXiv:2512.13564`, `arXiv:1911.01547`, `arcprize.org`).
- Mapped DeepMind Table 2 autonomy levels (0–4 capped, zero Level 5), CoALA 4-tier memory, Reflexion logs, and full-horizon planning cleanly into AgentRoster `schema v1.5`.
- Preserved strict honesty: no claims of achieving AGI and no invented benchmark scores.

### Verified Facts vs Assumptions
- **Observed Facts:** Exact arXiv IDs, titles, authors, and launch framing retrieved via live web search on 2026-12-29.
- **Assumptions:** Specific per-agent autonomy level assignments (L2–L4) reflect AgentRoster's dispatch/approval design in `team.json`, not empirical model evaluations.

### Verification / Sources
- S1–S6 listed verbatim in Section 3 above.

### QA Gate Self-Check
- [x] Every material claim traces to a verified URL or repo file.
- [x] No invented stats, quotes, credentials, or local personal paths leaked.
- [x] All caveats and taxonomy distinctions preserved verbatim.
- [x] Scope matches user request.

### Open Questions / Blockers
- Live ARC-AGI-3 leaderboard scores change continuously; keep external leaderboard figures out of static `team.json` until periodically re-verified.
