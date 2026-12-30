# CEO Acceptance & Test-Drive Checklist — apps/stock-mvp/

## Handoff §2
```yaml
run_id: 2026-12-29-stock-mvp
agent_id: personal-agent
model_used: opencode/nemotron-3.5-super-vl-free
reasoning_option: high
status: complete
confidence: high
retry_count: 0
inputs_read:
  - runs/2026-12-29-stock-mvp/00-brief.md
  - templates/handoff.md
  - agents/personal-agent.md
outputs_written:
  - runs/2026-12-29-stock-mvp/01-personal-agent.md
qa_gate: pass
next_recommended_agent: report-writer
```

## Summary
- Test-drive plan for the mock trading app MVP covering all 8 acceptance flows.
- Repo-relative paths only; zero source edits; no subagents used.
- CEO signs off in `runs/2026-12-29-stock-mvp/99-ceo-approval.md`.

## Now — run before sign-off (≈20 min)
1. Open `apps/stock-mvp/index.html` at `http://127.0.0.1:4174`; confirm `SIMULATED PAPER TRADING — NOT REAL PRICES OR FINANCIAL ADVICE` banner.
2. Switch tickers NOVA/AERO/GRID/KAI/LUNA/MINT/SOLR/VECT; chart + price update per ticker.
3. Switch timeframes 1D/1W/1M; inline SVG chart re-renders; works offline.
4. Mock BUY 10 NOVA; order fills, cash drops, position appears.
5. Mock SELL 5 NOVA; proceeds added, position adjusts.
6. Trigger validation errors ($0 qty, sell > owned, empty ticker); inline errors, no crash.
7. Check P&L panel; day/total P&L and portfolio value update after trades.
8. Check ledger; every fill logged with ticker, side, qty, price, timestamp.
9. Toggle dark/light; theme persists, chart inverts.
10. Reset `$100,000` paper cash; cash back to $100,000, positions cleared.
11. Mark PASS/FAIL in `runs/2026-12-29-stock-mvp/99-ceo-approval.md`; set decision, sign & date.

## Next
- Route any FAIL to Sam (full-stack-developer) with exact repro steps; request fix.
- Re-test fixes; confirm zero regressions before final sign-off.

## Later
- Archive signed `runs/2026-12-29-stock-mvp/99-ceo-approval.md`; hand final release to Nora for synthesis.

## QA Gate Self-Check
- [ ] Every claim traces to `00-brief.md` or `templates/handoff.md`.
- [ ] No invented stats, credentials, or personal paths.
- [ ] Repo-relative paths only; zero source edits; no subagents.
