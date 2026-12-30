# 01-marketing-agent.md: Intro Positioning Critique & Variants

## Current Positioning Critique

**Current:** "Your AI Studio, Supervised by You as CEO."

- "Supervised by You as CEO" accurately reflects shipped `ceoGate` (PBKDF2-local auth, human final approval).
- "AI Studio" overclaims — no branded studio exists; visitors land on intro page, then choose Log In / Explore Live Office.
- Honesty note on page already states: "AgentRoster is a human-supervised harness (not AGI). Accounts run locally in this browser via Web Crypto PBKDF2-SHA256 in localStorage."

## 2 Honest Headline/CTA Variants (Grounded in Shipped v1.6 Capabilities)

### Variant A — Agent + Provider + CEO Gate

**Headline:** `10 Specialized Agents · 3 Providers · CEO-Gated`

**Subhead:** `OpenCode, Antigravity, and Codex models with human CEO final approval`

**CTAs:** `<button>Sign Up as CEO</button>` (triggers PBKDF2-local auth) | `<button>Explore Live Office</button>` (6 zones, 10 workstations)

### Variant B — Autonomy Ceiling + CEO Gate

**Headline:** `AI as Expert (L4) · Human CEO Final Say`

**Subhead:** `Autonomy capped at Level 4; every run requires CEO sign-off`

**CTAs:** `<button>Log In to Agents</button>` (login modal) | `<button>View Auth Notice</button>` (PBKDF2-SHA256; no data leaves device)

## [VERIFY] Proof Register

| Claim | Source | ✅ |
|---|---|---|
| 10 specialized agents | `team.json` agents array | ✅ |
| 3 providers (OpenCode, Antigravity, Codex) | `team.json` providers array | ✅ |
| CEO gate: PBKDF2-SHA256, 100k iterations, local-only | `team.json` ceoGate.authMode | ✅ |
| Autonomy ceiling Level 4, no Level 5 | `team.json` agiFramework.autonomyCeiling = 4 | ✅ |
| "AgentRoster is a human-supervised harness (not AGI)" | `app.js` honesty note (line 2431) | ✅ |
| L4 Cap badge in hero strip | `app.js` intro-proof-strip (line 2376) | ✅ |

## Handoff: Section 2 — Agent → Downstream

```yaml
run_id: 2026-12-29-live-t3-ceo-test
agent_id: marketing-agent
model_used: opencode/nemotron-3.5-lightning-free
status: complete
confidence: high
inputs_read:
  - agents/marketing-agent.md
  - templates/handoff.md
  - website/app.js (hero/intro)
  - team.json (schema v1.6)
outputs_written:
  - runs/2026-12-29-live-t3-ceo-test/01-marketing-agent.md
qa_gate: pass
next_recommended_agent: report-writer
```

### Summary
- Current positioning: CEO gate is real; "Studio" overclaims a branded product that doesn't exist in v1.6.
- 2 variants: (A) agent/provider count + CEO-gated, (B) L4 autonomy ceiling + CEO final say.
- All claims tagged [VERIFY] with exact source paths.
- Handoff section 2 completed with repo-relative paths only.

**Open Questions / Blockers:** None. All claims sourced from team.json, app.js, or handoff.md. Ready for downstream hand-off.