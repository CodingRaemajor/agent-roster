# Six-Agent Team (T3 Code Setup)

A reusable multi-agent team configuration mapped directly to the live providers enabled in your T3 Code environment (`opencode`, `antigravity`, and `codex`).

## Roster

| Role | ID | Provider | Model | Default Options |
|---|---|---|---|---|
| **Full-Stack Developer** | `full-stack-developer` | OpenCode (`opencode`) | `opencode/deepseek-v4.1-flash-free` (DeepSeek V4.1 Flash 1214 Free) | `variant: "high"` |
| **Personal Agent** | `personal-agent` | OpenCode (`opencode`) | `opencode/nemotron-3.5-super-vl-free` (Nemotron 3.5 Super VL Free) | `variant: "medium"` |
| **Analyst** | `analyst` | Antigravity (`antigravity`) | `gemini-4-hydrogen` (Gemini Hydrogen) | `thought_level: "high"` |
| **Report Writer** | `report-writer` | Codex (`codex`) | `gpt-6.1-terra` (GPT-6.1 Terra) | `reasoningEffort: "medium"` |
| **Marketing Agent** | `marketing-agent` | OpenCode (`opencode`) | `opencode/nemotron-3.5-lightning-free` (Nemotron 3.5 Lightning Free) | *(none)* |
| **Researcher** | `researcher` | Codex (`codex`) | `gpt-6-luna` (GPT-6 Luna) | `reasoningEffort: "medium"` |

## Files

- [AGENTS.md](./AGENTS.md) — Coordinator instructions loaded by T3 Code agents when operating in this folder.
- [team.json](./team.json) — Machine-readable roster with exact `delegate_task` (`target`) and `t3_thread_launch` (`modelSelection`) payloads, plus valid `allowedOptions`.
- [agents/](./agents/) — Dedicated role prompts for all six agents:
  - [full-stack-developer.md](./agents/full-stack-developer.md)
  - [personal-agent.md](./agents/personal-agent.md)
  - [analyst.md](./agents/analyst.md)
  - [report-writer.md](./agents/report-writer.md)
  - [marketing-agent.md](./agents/marketing-agent.md)
  - [researcher.md](./agents/researcher.md)
- [templates/handoff.md](./templates/handoff.md) — Standard brief and handoff contract for cross-agent work.
- [workflows.md](./workflows.md) — Multi-agent playbooks (`research-to-report`, `product-launch`, `personal-ops`).
- [scripts/validate-team.ps1](./scripts/validate-team.ps1) — PowerShell validator checking `team.json`, prompt paths, unique IDs, and allowed option values.

## How to Use

1. **Run a task right here in T3 Code:** Give the coordinator a goal and ask it to use the team in `team.json` (or name a playbook from [workflows.md](./workflows.md)). It reads `AGENTS.md`, calls `orchestrator_capabilities`, and dispatches the right specialist(s) via `delegate_task`.
2. **Use as a permanent T3 Project:** If you want to keep this team long-term across conversations, register this folder (or move it into a dedicated repo) as a T3 Code project. You can also copy `AGENTS.md`, `team.json`, `agents/`, and `templates/` into any existing repo.
3. **Optional dedicated threads:** If you ever want six persistent chat threads (one per agent), ask explicitly: *"Launch 6 idle top-level threads from `team.json`."* The coordinator will use each entry's `modelSelection` object with `t3_thread_launch`.

## Exact Payload Example (`delegate_task`)

```json
{
  "title": "Researcher: Market scan",
  "role": "research",
  "mode": "async",
  "isolation": "shared",
  "target": {
    "providerInstanceId": "codex",
    "driverKind": "codex",
    "model": "gpt-6-luna",
    "options": {
      "reasoningEffort": "medium"
    }
  },
  "task": "Read agents/researcher.md and templates/handoff.md. <your task and output path>"
}
```

## Validating Changes

After editing `team.json` or adding/renaming role files, run:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\validate-team.ps1
```

When switching models, run `orchestrator_capabilities` in T3 Code first so `target`, `modelSelection`, and `allowedOptions` stay synced with live provider availability.
