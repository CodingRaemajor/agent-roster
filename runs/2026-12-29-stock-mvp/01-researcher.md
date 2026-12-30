# Research Brief: Retail Paper-Trading MVP & Disclaimer Patterns
## 1. Scope & Questions
- Goal: evidence for `apps/stock-mvp/` features and notices; window 2025–2026 official docs; out of scope: live feeds, real brokerage, legal advice.
- Q1: core retail paper-trading features? Q2: standard mock-data / not-financial-advice disclaimer patterns?
## 2. Findings — Q1: Core MVP Features (confidence: high)
- **Watchlist** [S1]: sidebar gadget tracks a symbol group with current market data at a glance (last, bid/ask, volume, day high/low); public/industry lists selectable.
- **Chart + timeframes** [S1]: symbol selector loads a default 1-year daily candlestick chart + volume subgraph; user selects aggregation period/interval (e.g. 1 day / hourly) and chart style (green/red candles).
- **Order ticket** [S1][S2]: click ask to buy / bid to sell -> Order Entry Tool with order type (default LIMIT), share quantity, "Confirm and Send" review. Fields [S2]: `symbol`, `side`, `qty`, `type` (market/limit), `limit_price`, `time_in_force`.
- **Holdings / P&L** [S1]: Monitor tab -> Activity and Positions shows mark price, change, P/L Open, P/L Day, cash balance, and P/L YTD; Account Statement summarizes profits/losses.
- **Trade ledger** [S1][S3]: Today's Trade Activity separates working / filled / canceled orders; Account Statement gives order & trade history. [S3] `FILL` activity schema: `side`, `qty`, `price`, `symbol`, `transaction_time`, `order_id`.
## 2b. Findings — Q2: Mock-Data & Not-Financial-Advice Disclaimers (confidence: high)
- **Verified wording** [S4][S1]: TradingView: "educational and entertainment purposes only, and do not constitute investment advice"; Schwab: "general informational and educational purposes only. This should not be considered an individualized recommendation or personalized investment advice." Both add past-performance caveats; Schwab adds data accuracy "cannot be guaranteed" and warns against technical analysis as sole research.
- **Verified simulation limits** [S5]: Alpaca: "paper trading is only a simulation... not a substitute for real trading and performance may differ"; omits market impact, information leakage, latency slippage, queue position, price improvement, regulatory fees, dividends; fill prices and return calculations vary across simulators. Paper account defaults to $100k and is resettable; fills occur only when marketable (buy limit >= best ask; sell limit <= best bid), matched vs NBBO, with optional random partial fills.
- `[VERIFY]` General industry practice (not source-mandated): persistent top banner combining synthetic-data + "not financial advice", synthetic-only tickers, explicit "no live feed / no brokerage / no SIPC or FDIC protection", demo/reset label; for a zero-dependency MVP, inline SVG chart, timeframe chips (1D/1W/1M/3M/1Y), `localStorage` watchlist/ledger, cash & share-coverage guards. [S0] fixes exact banner string and 8 tickers.
## 3. Tiered Source Log
| ID | Title | Publisher | URL or File:Line | Date | Tier | Status | Notes |
|---|---|---|---|---|---|---|---|
| S0 | Run Brief | local team | `runs/2026-12-29-stock-mvp/00-brief.md:5-9` | 2026-12-29 | 1 | Verified | Banner, tickers, offline constraints |
| S1 | Getting Started (thinkManual) | Charles Schwab | `https://toslc.thinkorswim.com/center/howToTos/thinkManual/Getting-Started` | 2026 | 1 | Verified | © 2026; watchlist, charts, order entry, P&L, ledger, disclaimer |
| S2 | Working with /orders | Alpaca | `https://docs.alpaca.markets/us/docs/working-with-orders.md` | 2026-08-18 | 1 | Verified | Order fields, `paper=True`, order status |
| S3 | Account Activities | Alpaca | `https://docs.alpaca.markets/us/docs/account-activities.md` | 2026-10-16 | 1 | Verified | `FILL` ledger schema |
| S4 | Disclaimer | TradingView | `https://www.tradingview.com/disclaimer/` | 2026 | 1 | Verified | © 2026; "No investment advice provided" |
| S5 | Paper Trading | Alpaca | `https://docs.alpaca.markets/docs/paper-trading` | 2026-07-07 | 1 | Verified | $100k default, fill rules, simulation caveats |
## 4. Contradictions, Inaccessible Sources & Gaps
- No material contradictions between [S1], [S5], [S4]; tone differs (educational/entertainment vs API-development simulation), all agree simulation != live result or personal advice.
- Inaccessible: `https://www.investor.gov/introduction-investing/investing-basics/glossary/paper-trading` (403); `https://www.schwab.com/thinkorswim/platforms/papermoney` (authorization block SWAF-18); DuckDuckGo HTML (CAPTCHA, not bypassed). Bing discovery was noisy and unused as evidence; pivoted to [S1].
- `[VERIFY]` UI/banner patterns are recommendations, not blocking gaps; deep risk modeling -> `analyst`.
## 5. Handoff (templates/handoff.md §2)
```yaml
run_id: 2026-12-29-stock-mvp
agent_id: researcher
model_used: opencode/hy4-flash-free
reasoning_option: high
status: complete
confidence: high
retry_count: 0
inputs_read: [agents/researcher.md, templates/handoff.md, templates/research-brief.md, runs/2026-12-29-stock-mvp/00-brief.md, memory/procedural-lessons.md]
outputs_written: [runs/2026-12-29-stock-mvp/01-researcher.md]
qa_gate: pass
next_recommended_agent: analyst
```
### Summary
- Five MVP features plus order/ledger field schemas triangulated across Tier 1 Schwab and Alpaca docs.
- Verified disclaimer wording from TradingView, Schwab, Alpaca; exact run banner and tickers fixed by [S0].
- `[VERIFY]` explicitly marks general industry practice (SVG chart, timeframe chips, persistence, banner placement).
### Verified Facts vs Assumptions
- **Observed Facts:** quoted language, field schemas, dates, and URLs in [S0]–[S5] above.
- **Calculated Estimates / Assumptions:** `[VERIFY]` UI/banner patterns are design recommendations; no financial or legal advice given.
### Verification / Sources
- S0–S5 all Tier 1, fetched 2026-12-29; blocked URLs logged verbatim in §4.
### QA Gate Self-Check
- [x] Every material claim traces to a real file or verified URL; no invented stats, quotes, credentials, or personal Windows paths.
- [x] All caveats, inaccessible sources, and `[VERIFY]` flags preserved; scope matches brief, zero source edits, no subagents.
### Open Questions / Blockers
- None blocking.
