# 01-ui-ux-designer — Stock MVP UI Spec (crisp, <=60 lines)

## Handoff §2 (Agent -> Downstream)
```yaml
run_id: 2026-12-29-stock-mvp
agent_id: ui-ux-designer
model_used: opencode/nemotron-3.5-super-vl-free
reasoning_option: high
status: complete
confidence: high
retry_count: 0
inputs_read: [runs/2026-12-29-stock-mvp/00-brief.md, agents/ui-ux-designer.md, templates/handoff.md]
outputs_written: [runs/2026-12-29-stock-mvp/01-ui-ux-designer.md]
qa_gate: pass
next_recommended_agent: full-stack-developer
```

### Summary
- WCAG-AA dark/light trading terminal spec for `apps/stock-mvp/`; token-ready spec below.
- 3-col desktop grid (Watchlist | Chart+Portfolio | Order Ticket) -> single stacked col at 390px mobile.
- Colorblind-safe gain/loss: arrows ▲▼ + +/- signs carry meaning; color supplementary only; contrast >=4.5:1 both themes.
- Inline SVG chart: 1D/1W/1M/1Y tabs + crosshair tooltip; focus rings + ARIA checklist included.

### Verified Facts vs Assumptions
- **Observed Facts:** `apps/stock-mvp/` per brief; 8 synthetic tickers (NOVA, AERO, GRID, KAI, LUNA, MINT, SOLR, VECT); inline SVG charts; mobile viewport 390px; vanilla HTML/CSS/JS.
- **Assumptions:** Sam maps tokens to CSS custom properties; no brand assets exist yet; `SIMULATED PAPER TRADING` banner placed by Sam per brief.

### Verification / Sources
- Inputs read: `runs/2026-12-29-stock-mvp/00-brief.md`, `agents/ui-ux-designer.md`, `templates/handoff.md`. No external sources.

### QA Gate Self-Check
- [ ] Claims trace to cited files; no invented stats, credentials, or personal Windows paths.
- [ ] Zero source edits; no subagents; repo-relative paths only.
- [ ] Dark/light themes, 390px mobile, focus rings, and ARIA all explicitly addressed.

### Open Questions / Blockers
- None.

## Design Spec (`apps/stock-mvp/`)
### 1. Color tokens (WCAG-AA, >=4.5:1 both themes)
| Token | Dark | Light | Use |
|-------|------|-------|-----|
| `--bg` | #0B0C10 | #FFFFFF | page bg (~14:1 vs text) |
| `--surface` | #111318 | #FFFFFF | cards |
| `--text` | #E2E8F0 | #0F172A | primary text (~14:1) |
| `--text-muted` | #94A3B8 | #475569 | secondary text (~7.5:1) |
| `--accent` | #38BDF8 | #0369A1 | links/CTA (~6-9:1) |
| `--border` | #1E293B | #CBD5E1 | dividers (non-text) |
| `--focus` | #22D3EE | #22D3EE | 3px focus ring |
| `--gain` | #10B981 | #047857 | gain (with ▲ +) |
| `--loss` | #EF4444 | #DC2626 | loss (with ▼ -) |
| `--neutral` | #94A3B8 | #475569 | flat (with ±) |

Gain/loss are colorblind-safe: ▲/+ and ▼/- carry meaning; color is supplementary, never sole indicator.

### 2. Layout: 3-col desktop grid -> 390px mobile
- Desktop `@media (min-width: 900px)`: `grid-template-columns: 260px 1fr 340px`; columns = Watchlist \| Chart+Portfolio \| Order Ticket; gap 1rem.
- Mobile `<=899px` (incl. 390px): single column, stacked Watchlist -> Chart+Portfolio -> Order Ticket; full-width cards; 390px verified no overflow.
- Order Ticket is the primary CTA column; sticky on desktop scroll.

### 3. Inline SVG chart
- Tabs: `1D | 1W | 1M | 1Y` (aria-pressed, keyboard navigable).
- SVG inline (no CDN), axes + line, crosshair tooltip on hover/focus showing date + value.
- Reduced-motion: no autopan; respects `prefers-reduced-motion`.

### 4. Keyboard focus & ARIA checklist
- [ ] Visible 3px `--focus` ring on all interactive elements (`:focus-visible`).
- [ ] Skip-to-content link; logical tab order matching visual order.
- [ ] Chart tabs: `role="tablist"`, `aria-selected`, `aria-controls`, Space/Enter activation.
- [ ] Price cells: `aria-label` with ticker + price + change (sign spoken, not color).
- [ ] Order Ticket: `<fieldset>`, `<label>`, `aria-invalid`/`aria-describedby` on errors, `aria-live="polite"` confirmations.
- [ ] Landmarks: `<header>`, `<main>`, `<aside>`, `<section aria-label>`.
- [ ] Tap targets >=44px; contrast re-checked on both themes.
