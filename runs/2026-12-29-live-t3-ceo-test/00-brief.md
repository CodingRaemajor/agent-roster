# Run Brief: 2026-12-29-live-t3-ceo-test

- **Type:** Live Full-Roster T3 Code End-to-End Test (NOT simulated / NOT mocked)
- **Schema Version:** `1.6`
- **Objective:** Dispatch all 10 specialist agents in dedicated T3 Code top-level threads to perform real, independent audits/checks on the live `AgentRoster` repository (`commit bd87b31`), synthesize all real outputs into an executive report via `report-writer` (Nora), and route the final deliverable (`99-ceo-approval.md`) to the human **CEO** for approval inside T3 Code and the live **Agent HQ Office** preview.
- **Created:** 2026-12-29
- **Final Approval Gate:** Human CEO (logged-in user) via `templates/ceo-approval.md` (`decision: pending`).

## Stage Plan

### Stage 1 — Parallel Specialist Audits (9 Agents, Read-Only Repo Checks)
| Agent | Character | Provider / Model | Options | Output Artifact | Focus |
|---|---|---|---|---|---|
| `full-stack-developer` | Sam | `opencode/deepseek-v4.1-flash-free` | `variant: "max"` | `01-full-stack-developer.md` | Audit `website/app.js` CEO PBKDF2 auth & `website/build.mjs` run-seeding + run `npm run check` |
| `personal-agent` | Maya | `opencode/nemotron-3.5-super-vl-free` | `variant: "high"` | `01-personal-agent.md` | CEO onboarding & live-test Now/Next/Later plan + review-gated beta-tester invite draft |
| `analyst` | Kai | `antigravity/gemini-4-hydrogen` | `thought_level: "xhigh"` | `01-analyst.md` | Quantitative audit of `team.json` v1.6 (autonomy distribution, provider SPOF risk, fallbacks, playbooks) |
| `marketing-agent` | Zoe | `opencode/nemotron-3.5-lightning-free` | `{}` | `01-marketing-agent.md` | `#intro` positioning critique, 2 honest headline/CTA variants, and `[VERIFY]` proof register |
| `researcher` | Eli | `codex/gpt-6-luna` | `reasoningEffort: "high"` | `01-researcher.md` | Audit all 6 canonical research URLs/arXiv IDs across `team.json`, `01-agi-research.md`, and `memory/` |
| `qa-reviewer` | Milo | `codex/gpt-6.2-sol` | `reasoningEffort: "high"` | `01-qa-reviewer.md` | Independent P0–P3 code & regression QA review of `schema v1.6` auth gate + `#intro` + run `npm run validate` |
| `security-engineer` | Rhea | `antigravity/gemini-helium` | `thought_level: "high"` | `01-security-engineer.md` | Independent P0–P3 security/privacy audit of PBKDF2 auth, `localStorage`, XSS, and CSP `form-action 'none'` |
| `devops-engineer` | Dev | `opencode/deepseek-v4.1-flash-free` | `variant: "max"` | `01-devops-engineer.md` | Audit `vercel.json`, `scripts/build-dist.mjs`, `.github/workflows/ci.yml`, `dist/` allowlist & rollback path |
| `ui-ux-designer` | Juno | `opencode/nemotron-3.5-super-vl-free` | `variant: "high"` | `01-ui-ux-designer.md` | Accessibility, token, dark/light contrast, and responsive UX audit of `#intro`, `#auth-backdrop`, `#ceo`, and HQ |

### Stage 2 — Synthesis & CEO Routing
| Agent | Character | Provider / Model | Options | Output Artifact |
|---|---|---|---|---|
| `report-writer` | Nora | `codex/gpt-6.1-terra` | `reasoningEffort: "high"` | `02-report-writer.md` + `99-ceo-approval.md` |

## Rules
- Every agent writes **only** its assigned output file inside `runs/2026-12-29-live-t3-ceo-test/`.
- Complete `templates/handoff.md` section 2.
- Zero fabricated outputs, zero hardcoded personal paths, zero nested subagents, zero git commits/pushes/deploys.
- Hold all external side effects until explicit CEO approval.
