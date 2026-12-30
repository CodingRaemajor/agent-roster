# 01-analyst — Mock Stock App MVP Math & Data Spec

```yaml
run_id: 2026-12-29-stock-mvp
agent_id: analyst
model_used: antigravity/gemini-4-hydrogen
reasoning_option: xhigh
status: complete
confidence: high
retry_count: 0
inputs_read: [agents/analyst.md, templates/handoff.md, runs/2026-12-29-stock-mvp/00-brief.md, memory/procedural-lessons.md]
outputs_written: [runs/2026-12-29-stock-mvp/01-analyst.md]
qa_gate: pass
next_recommended_agent: full-stack-developer
```

## 1. Synthetic Ticker Universe & Deterministic Price Engine
- **Constants & Rounding** (*Observed Fact* `$100,000.00` cash & 8 tickers from `00-brief.md`; *Assumption* seed/vols, conf: `high`): `INITIAL_CASH = 100000.00`, `SEED = 20261229`, `round2(x) = (Math.sign(x) * Math.round((Math.abs(x) + 1e-12) * 100) / 100) || 0`. Quantize all dollars, prices, and shares via `round2`.
- **Seeded Tick Step** (*Assumption*, conf: `high`): `mulberry32(SEED)` yields `u1, u2 in [0,1)`; `z = (u1 + u2 - 1) * Math.sqrt(6)` (mean `0`, var `1`, bounded `[-2.45, +2.45]`); `P_next = Math.max(0.01, round2(P * (1 + (volPct / 100 / Math.sqrt(24)) * z)))`. On load, step each ticker `24` ticks in table order from `Start Price` (`openPx = P_0`) to `P_24` (`25`-pt chart, `dayChgPct = round2(((curPx - openPx) / openPx) * 100)`).

| Ticker | Synthetic Name (Mock) | Sector | Start `P_0` ($) | Daily Vol (%) | 1-Sigma (`$`) | `P_24` ($) |
|---|---|---|---:|---:|---:|---:|
| `NOVA` | NovaGrid Cloud Corp (Mock) | Cloud | 184.50 | 2.40% | ±4.43 | 189.69 |
| `AERO` | AeroLift Transit Inc (Mock) | Aerospace | 142.20 | 2.10% | ±2.99 | 147.42 |
| `GRID` | GridSpan Power Co (Mock) | Utilities | 68.40 | 1.20% | ±0.82 | 67.75 |
| `KAI` | KaiGenix Bio Ltd (Mock) | Biotech | 96.80 | 3.50% | ±3.39 | 93.27 |
| `LUNA` | LunaLink Relay Inc (Mock) | Comms | 54.10 | 2.80% | ±1.51 | 54.02 |
| `MINT` | MintFlow Pay Corp (Mock) | FinTech | 118.60 | 1.90% | ±2.25 | 118.87 |
| `SOLR` | SolrArray Storage Co (Mock) | CleanTech | 43.75 | 3.10% | ±1.36 | 44.81 |
| `VECT` | VectMotion Robotics (Mock) | Robotics | 248.00 | 2.60% | ±6.45 | 248.14 |

## 2. Portfolio Accounting, Allocation & Equity Curve (*Calculated Estimate* / *Assumption*, conf: `high`)
- **Average Cost Basis (Zero-Drift):** Store `{qty, totalCost}` per ticker (`0` initially). On BUY `q` @ `px`: `cost = round2(q * px)`, `qty' = round2(qty + q)`, `totalCost' = round2(totalCost + cost)`, `cash' = round2(cash - cost)`, display `avgCost = qty' > 0 ? round2(totalCost' / qty') : 0`.
- **Realized P&L & Sell:** On SELL `q <= availQty` @ `px`: `proceeds = round2(q * px)`, `costSold = q === qty ? totalCost : round2(totalCost * (q / qty))`, `realizedDelta = round2(proceeds - costSold)`, `realizedTotal' = round2(realizedTotal + realizedDelta)`, `qty' = round2(qty - q)`, `totalCost' = qty' === 0 ? 0 : round2(totalCost - costSold)`, `cash' = round2(cash + proceeds)`.
- **Unrealized P&L:** `mktVal = round2(qty * curPx)`, `unrealized = round2(mktVal - totalCost)`, `unrealizedPct = totalCost > 0 ? round2((unrealized / totalCost) * 100) : 0`. Conservation invariant: `equity - 100000 === realizedTotal + sum(unrealized)` (`0.00` drift).
- **Allocation % & Equity Curve:** `equity = round2(cash + sum(mktVal))`; guard `equity <= 0 ? 0`: `allocPct(t) = round2((mktVal(t) / equity) * 100)` and `cashPct = round2((cash / equity) * 100)` (sum `100.00% ± 0.01%`). Init curve `[{t:0, equity:100000.00}]`; append `{t, equity}` on each tick/fill (cap `120` pts); `totalRetPct = round2(((equity - 100000) / 100000) * 100)`.

## 3. Market & Limit Order Validation Edge Cases (*Assumption*, conf: `high`)
- **Qty/Price Sanitization (Zero/Negative/NaN/Fractional):** Parse `n = Number(rawQty)`, `q = round2(n)`. Reject if unknown `side`/`type`/`ticker`, `!Number.isFinite(n)`, `n <= 0`, or `q < 0.01` (`0`, `-1`, `NaN`, `Infinity`, `""`, `"abc"`, `0.004` all rejected). For `LIMIT`, parse `lim = Number(rawLim)`, `limitPx = round2(lim)` and reject if `!Number.isFinite(lim) || lim <= 0 || limitPx < 0.01`. Apply `round2` before cash/share guards.
- **Reserves & Guards (Cash/Short-Sell):** `availCash = round2(cash - sum(round2(o.qty * o.limitPx)))` over `OPEN` buys; `availQty(t) = round2(heldQty(t) - sum(o.qty))` over `OPEN` sells of `t`. Reject `BUY` if `round2(q * (MARKET ? curPx : limitPx)) > availCash` (insufficient cash). Reject `SELL` if `heldQty <= 0 || q > availQty` (strict short-sell block; zero margin).
- **Execution Semantics:** `MARKET` fills at `curPx`. `LIMIT BUY` fills immediately at `curPx` if `curPx <= limitPx`, else queues `OPEN` until first tick `P <= limitPx` (fills at `P`, freeing reserve delta). `LIMIT SELL` fills at `curPx` if `curPx >= limitPx`, else queues `OPEN` until first tick `P >= limitPx`.

### Summary
- Specified deterministic math for `$100,000.00` starting mock cash, 8 synthetic tickers (`$43.75`–`$248.00`, `1.20%`–`3.50%` daily vol), `mulberry32(20261229)` price stream, zero-drift cost basis/P&L (`drift = 0.00`), allocation `%`, equity curve, and market/limit validation guards.
- Key sensitivity/risks: `KAI` (`3.50%`) moves up to `±1.75%/tick` (`±$3.39` 1-sigma/day); `allocPct` sums may vary `±0.01%`; reserving `availCash`/`availQty` on `OPEN` limit orders prevents concurrent double-spend/double-sell.
- Ready for `full-stack-developer` (`Sam`) inside `apps/stock-mvp/` with mandatory `SIMULATED PAPER TRADING — NOT REAL PRICES OR FINANCIAL ADVICE` banner.

### Verified Facts vs Assumptions
- **Observed Facts** (conf: `high`): `runs/2026-12-29-stock-mvp/00-brief.md` requires 8 synthetic tickers (`NOVA`, `AERO`, `GRID`, `KAI`, `LUNA`, `MINT`, `SOLR`, `VECT`), `apps/stock-mvp/`, zero live feeds/CDNs; prompt specifies `$100,000` mock cash & 2-decimal rounding.
- **Calculated Estimates** (conf: `high`): Node-verified 1-sigma moves (`±$0.82` `GRID` to `±$6.45` `VECT`), `P_24` quotes (`-3.65%` `KAI` to `+3.67%` `AERO`), and multi-lot ledger (`cash=98834.19`, `equity=100089.99`, `realized=35.01`, `unrealized=54.98`, `drift=0`).
- **Assumptions** (conf: `high`): Synthetic company names/sectors/start prices/vols, `mulberry32(20261229)` step formula, zero commissions/slippage, `0.01` min share increment, immediate-or-resting limit fills, and zero short selling/margin.

### Verification / Sources
- PowerShell stdin `node -` verification exited `0`: confirmed all 8 `P_24` quotes, `badRejected=true`, `round2(1.236)=1.24`, `round2(-1.005)=-1.01`, `isNegZero=false`, `drift=0`. Sources: `runs/2026-12-29-stock-mvp/00-brief.md`, `agents/analyst.md`, `templates/handoff.md`, `memory/procedural-lessons.md`.

### QA Gate Self-Check
- [x] Every material claim traces to a real file, URL, or command output.
- [x] No invented stats, quotes, credentials, or local personal paths leaked.
- [x] All caveats, contradictions, and `[VERIFY]` flags preserved verbatim.
- [x] Scope matches brief; zero unrelated files edited.

### Open Questions / Blockers
- None (`status: complete`); optional UX note for `Sam`/`Juno`: provide a Cancel button on `OPEN` limit orders to release `availCash`/`availQty`.
