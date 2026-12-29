# Team Memory (`memory/`) — CoALA-Inspired Storage

AgentRoster organizes persistent context using the four memory tiers from **CoALA (*Cognitive Architectures for Language Agents*, [arXiv:2309.02427](https://arxiv.org/abs/2309.02427))**, paired with **Reflexion ([arXiv:2303.11366](https://arxiv.org/abs/2303.11366))** verbal self-critique.

> **Honest framing:** This folder is plain, version-controlled Markdown — **not** neural weight memory and **not** AGI. It solves a concrete multi-agent problem: preventing separate threads and providers from repeating verified mistakes.

## Memory Tier Mapping

| CoALA Tier | Purpose | Where It Lives in This Repo | Read When |
|---|---|---|---|
| **Working Memory ($M_w$)** | Active goal, constraints, and immediate inputs for the current turn | Active thread + `runs/<id>/00-brief.md` + `run.json` | Every turn of a run |
| **Semantic Memory ($M_{lt}$)** | Stable facts, role specs, configs, and verified external evidence | `team.json`, `agents/*.md`, `workflows.md`, `runs/2026-12-29-agi-integration/01-agi-research.md` | Dispatch & fact checks |
| **Episodic Memory ($M_{lt}$)** | Dated records of real failures, incidents, fixes, and outcomes | [episodic-log.md](./episodic-log.md) + dated `runs/` artifacts | Debugging or postmortems |
| **Procedural Memory ($M_{lt}$)** | Distilled reusable rules, scripts, and checklists promoted from episodes | [procedural-lessons.md](./procedural-lessons.md) + `scripts/` + `templates/` | Before non-trivial builds or reviews |

## Update Loop (Reflexion Cycle)

1. **Retrieve before acting:** Read [procedural-lessons.md](./procedural-lessons.md) when planning non-trivial work (builds, PowerShell scripts, Vercel headers, UI layout, provider fallbacks).
2. **Capture real failures only:** When a build, test, review, or deploy fails, fill out [templates/reflexion-log.md](../templates/reflexion-log.md) and append a concise entry to [episodic-log.md](./episodic-log.md) citing the exact error/commit.
3. **Promote sparingly:** Only promote a lesson into [procedural-lessons.md](./procedural-lessons.md) when it is general, verified by a real command or test, and likely to recur.
4. **Curate & prune:** Merge duplicate rules and remove obsolete notes when architecture changes (see memory curation guidance in [arXiv:2512.13564](https://arxiv.org/abs/2512.13564)).

## Hygiene Rules (Mandatory)
- **Zero secrets or PII:** Never store tokens, API keys, passwords, emails, or customer data.
- **Repo-relative paths only:** Never commit local user directory paths (`scripts/validate-team.ps1` enforces this).
- **Evidence required:** Every episodic entry must reference a real commit, run folder, error message, or command exit code. Never invent entries.
- **Human-reviewed changes:** Treat memory edits like code changes — verify with `npm run validate` before committing.
