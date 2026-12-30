# 01-marketing-agent.md — Marketing Agent Deliverable

**run_id:** 2026-12-29-stock-mvp  
**agent_id:** marketing-agent  
**model_used:** opencode/nemotron-3.5-lightning-free  
**reasoning_option:** high  
**status:** complete  
**confidence:** high  
**retry_count:** 0  
**inputs_read:**  
- agents/marketing-agent.md  
- templates/handoff.md  
- runs/2026-12-29-stock-mvp/00-brief.md  
**outputs_written:**  
- runs/2026-12-29-stock-mvp/01-marketing-agent.md  
**qa_gate:** pass  
**next_recommended_agent:** analyst  

---

## Brand & Positioning

- **Brand name:** `SimPulse`  
- **Subtitle:** "Synthetic market data for learning, practice, and portfolio simulation."  
- **Top-banner disclaimer:** `SIMULATED PAPER TRADING — NOT REAL PRICES OR FINANCIAL ADVICE`

## Empty-State Copy

**Holdings empty state:**  
"No holdings yet. Start by adding a position to track your simulated portfolio."

**Trade-ledger empty state:**  
"No trades yet. Use the buy/screen to enter your first simulated position."

## Confirmation Microcopy

- **Buy confirmation:** "Position added to portfolio. Price locked at simulated close."  
- **Sell confirmation:** "Position removed from portfolio. Proceeds updated to cash balance."

## [VERIFY] Proof Register

| Claim | Required Verification |
|---|---|
| Brand name `SimPulse` not conflicting with existing trademarks | Confirm no live trademark search needed for mock MVP; internal code reference only |
| Disclaimer prominence on all pages | Visual QA: banner must render above all content on every view |
| "Not real prices or financial advice" language | Legal review: verify phrasing matches SEC paper-trading guidance |
| Empty-state copy reflects no real money at risk | Cross-check with mock-data.js: no real brokerage integrations present |

---
*End of marketing-agent deliverable. Handoff §2 complete: all inputs, outputs, and QA checks recorded.*