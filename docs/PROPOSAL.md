# Project Proposal — TradeSignal

**Tagline:** Five Factors. One Informed Decision.
**Event:** Dumroo Hackathon 2026
**Category:** Quantitative trading decision system & historical backtester (NSE equities)
**Repository:** https://github.com/Dhruv-1608/trade-signal

---

## 1. Executive Summary

TradeSignal is a deterministic, explainable quantitative trading decision system and historical backtesting engine for NSE equities. It evaluates any supported instrument through five transparent factors, produces a normalized 0–100 composite score, and converts that score into an auditable **BUY / STAY OUT / SELL** decision through a strict, configurable risk gate.

The system deliberately rejects machine learning, LLMs and black-box prediction. Every score, decision and backtest trade is reproducible arithmetic on daily OHLCV candles. The product is designed as an **audit console** for a decision engine: for every output it answers *what was decided*, *why*, and *whether the strategy survives stress tests*.

The core claims are protected by an automated test suite (71 tests) and end-to-end verification at desktop and mobile sizes.

---

## 2. Problem Statement

Retail and student traders face three problems with most "trading signal" tools:

1. **Opaque signals.** A number appears — often from a machine-learning model or a black-box vendor — with no explanation of the inputs, thresholds or risk checks behind it.
2. **No honest validation.** Signals are shown without a backtest, or with a backtest that quietly uses lookahead information, ignores transaction costs, or reports a handful of cherry-picked trades.
3. **No risk discipline.** Even a good signal is dangerous without position sizing, allocation limits and a drawdown circuit breaker. Most tools treat risk as a disclaimer rather than a constraint.

TradeSignal addresses these directly: **transparency by construction**, **honest backtesting**, and **risk as a hard gate**.

---

## 3. Goals and Non-Goals

### Goals

- Produce a **deterministic**, reproducible 0–100 composite score from five transparent factors for any NSE/BSE ticker or index.
- Translate the score into an explicit decision with a human-readable explanation and a full risk check.
- Provide an honest, event-driven backtest with realistic NSE transaction costs, next-session-open execution and a per-trade audit trail.
- Stress-test the strategy with ablation, walk-forward analysis, Monte Carlo resampling and cost sensitivity.
- Make every parameter editable and its effect observable live.
- Deliver a polished, accessible, mobile-responsive interface that reads as an evidence dashboard, not a marketing page.

### Non-goals (explicitly out of scope)

- Real-money execution, broker integration or order placement.
- Machine learning, LLM prediction or sentiment analysis — intentionally excluded to preserve explainability.
- Intraday data, derivatives, short selling or leverage.
- Multi-asset portfolio optimisation across symbols (the engine backtests one instrument at a time so the audit trail stays simple enough to verify).

---

## 4. Target Users

| User | Need | How TradeSignal serves it |
|---|---|---|
| **Hackathon judge / reviewer** | Verify the reasoning, not just the UI | Every factor and decision explains its arithmetic; every trade is auditable; stress tests are on-page. |
| **Student / retail quant** | Learn how a rule-based strategy is built and validated | Transparent factor rules, live parameter sliders, position sizing calculator, methodology reference. |
| **Developer / reviewer** | Assess code quality and correctness | Strict TypeScript, ESLint clean, 71 tests including invariants, shared pure domain layer. |
| **Analyst** | Quickly rank a universe and inspect a name | Universe scan ranked by composite score, watchlist, symbol search, shareable URLs. |

---

## 5. Domain Model & Methodology

### 5.1 The five factors

Each factor returns a normalized 0–100 score, an itemized explanation string and the raw indicator metrics used. Scores are additive from a neutral base of 50, clamped to [0, 100].

| Factor | Weight | Inputs | Scoring logic |
|---|---|---|---|
| **Trend Strength** | 25% | EMA 20, EMA 50, SMA 200 | Price > SMA 200 (±20); EMA 20 > EMA 50 (±20); price > EMA 20 (±10). |
| **Momentum** | 20% | RSI 14, MACD (12, 26, 9) | RSI 55–75 (+25), >75 (+10), <45 (−25); MACD histogram > 0 (+25) / ≤ 0 (−25). |
| **Volume Confirmation** | 20% | 20-session average volume, RVOL | RVOL ≥ 1.5 on up day (+40), ≥ 1.2 (+25), ≥ 1.5 on down day (−30), normal up day (+15), down/low volume (−10). |
| **Volatility & Risk** | 15% | ATR 14, ATR % | ATR% 1.5–3.5% (+30), 3.5–6% (+10), >6% (−30), <1% (−15). |
| **Breakout Quality** | 20% | 20-session resistance, candle closing strength | Close above prior 20-session high (+30), breakout distance ≤ 2.5% (+10) else (−5), below resistance (−20); close strength ≥ 0.75 (+20), ≤ 0.35 (−15). |

### 5.2 Why these weights

The weights are chosen from first principles, not fitted to data:

- **Trend 25%** — the regime filter and first veto. Trading against the 200-day trend is the fastest way to lose capital, so it carries the largest weight.
- **Momentum 20%** — confirms the move is accelerating rather than stalling.
- **Volume 20%** — confirms participation. A breakout on low volume is how traps form.
- **Breakout Quality 20%** — rewards entries where reward-to-risk genuinely improves (clean resistance break + strong close).
- **Volatility & Risk 15%** — deliberately the smallest weight: it is a *veto on poor conditions*, not a reason to buy. A larger weight would bias the model toward dead, low-volatility names.

No weight is accepted on faith: the Research page's **leave-one-out ablation** measures the marginal effect of removing each factor and renormalizing the rest.

### 5.3 Composite score

```
C = Σ (wᵢ · sᵢ)     where Σ wᵢ = 1,  sᵢ ∈ [0, 100]
```

Weights are normalized before scoring so arbitrary slider positions always sum to 100%. Factor contributions (`wᵢ · sᵢ`) are displayed in points so the composite is fully attributable.

### 5.4 Decision engine

A binary state machine — `FLAT` ↔ `LONG` — with no shorting or leverage.

| Composite score | State `FLAT` | State `LONG` |
|---|---|---|
| ≥ 70 (BUY threshold) | **BUY** if all risk checks pass | **HOLD** |
| 45 – 69.99 | **STAY OUT** | **HOLD** |
| < 45 (EXIT threshold) | **STAY OUT** | **SELL** (after exit confirmation + minimum holding) |

Every decision carries an `explanation` string and the thresholds actually used. Thresholds, exit-confirmation days and minimum-holding days are editable on the Risk page.

---

## 6. Risk Management

Risk is a **gate**, not a disclaimer: a BUY is impossible unless position sizing and drawdown checks pass.

| Control | Default | Purpose |
|---|---|---|
| Initial capital | ₹100,000 | Simulated starting balance |
| Risk per trade | 1% | Capital risked per entry, derived from stop distance |
| Max allocation per position | 25% | Prevents single-name concentration |
| Max drawdown circuit breaker | 10% | Blocks new entries when breached |
| Stop-loss | Entry − 2 × ATR 14 | Volatility-adaptive protective exit |
| Take-profit | Entry + 3 × ATR 14 | 1 : 1.5 reward-to-risk |
| Trailing stop | Optional | Ratchets with the highest price since entry |
| Slippage | Configurable (bps) | Applied to every fill |
| Exit confirmation | 3 sessions | Consecutive failing sessions before exit — filters whipsaw |
| Minimum holding | 3 sessions | Prevents signal-exit churn |
| Transaction costs | NSE delivery model | Brokerage, STT, exchange turnover, GST, stamp duty |

### Position sizing formula

```
shares = floor( (capital × risk%) / |entry − stop| )
shares = min(shares, floor( (capital × maxAllocation%) / entry ))
```

The smaller of risk-based size and the allocation cap is used. A position sizing calculator on the Risk page exposes the result for hypothetical inputs.

### Transaction cost model

| Component | Assumption |
|---|---|
| Brokerage | 0.03% of trade value, capped at ₹20 |
| STT | 0.1% on the sell side |
| Exchange turnover | 0.00325% |
| GST | 18% on brokerage + exchange charges |
| Stamp duty | 0.015% on the buy side |
| Slippage | Configurable basis points per fill |

A cost multiplier (0×–3×) drives the sensitivity analysis on the Research page.

---

## 7. Backtest Engine

### 7.1 Execution model

- **Event-driven, chronological, single pass** over daily OHLCV candles.
- **Signals at close → fills at next open.** Orders are queued at a session's close and executed at the next session's open. This eliminates lookahead bias and is enforced by a unit test that mutates all future candles and asserts the score is unchanged.
- **Cash accounting is exact.** `capital` is the cash balance: an entry debits the full cost basis (shares × entry + buy costs); an exit credits the net sale proceeds. A regression test asserts `final capital = initial capital + Σ trade P&L`.
- **Intrabar protective exits.** Stop-loss, take-profit and optional trailing stop are checked against each bar's high/low.
- **Whipsaw filtering.** Exit confirmation requires consecutive failing sessions; minimum holding prevents churn.

### 7.2 Metrics (computed from the equity curve, never hard-coded)

- Net return, annualized return, benchmark return, alpha, beta
- Win rate, total trades, profit factor, expectancy, average win/loss
- Max drawdown, Sharpe ratio, Sortino ratio, Calmar ratio
- Average holding days, R-multiples, total transaction costs
- Monthly returns, performance grouped by volatility regime

### 7.3 Per-trade audit trail

Every trade records: entry/exit date and price, shares, transaction costs, P&L, net return %, holding days, R-multiple, entry/exit composite score, volatility regime at entry, and the deterministic exit reason (`Stop Loss Hit`, `Take Profit Hit`, `Signal Exit (Score Drop)`).

### 7.4 Robustness suite (Research page)

| Check | What it does | Why it matters |
|---|---|---|
| **Ablation** | Removes one factor at a time and renormalizes the remaining weights | Shows whether each factor (and its weight) earns its place |
| **Walk-forward** | Splits candles into in-sample and out-of-sample windows (adjustable train fraction) | Guards against overfitting a single backtest |
| **Monte Carlo** | Deterministic seeded resampling of trade outcomes (500–2000 iterations) | Estimates P(profit), P5–P95 return, 95th-percentile drawdown |
| **Cost sensitivity** | Runs the backtest at 0×, 0.5×, 1×, 2× and 3× transaction costs | Shows how much of the edge friction consumes |

---

## 8. System Architecture

### 8.1 Stack

- **Framework:** Next.js 14 (App Router), React 18, TypeScript 5
- **Styling:** Tailwind CSS (CSS-variable theme tokens)
- **Charts:** Dependency-free SVG price chart + Recharts for analytics
- **Validation:** Zod
- **Testing:** Vitest (unit), Playwright (end-to-end verification)
- **Deployment:** Vercel-ready; no database required

### 8.2 Layered design

```
UI (app/, components/)
  ↓
Hooks (useMarketData, useScan, useSymbolParam, useCompositeHistory)
  ↓
Pure domain layer (lib/factors, lib/trading, lib/backtest)   ← shared by API, UI, tests
  ↓
Market data layer (lib/market: Yahoo client, indicators, zod validation, synthetic fallback)
```

The domain layer has no React and no I/O, so the UI, the API routes and the tests all compute the same numbers.

### 8.3 API routes

| Endpoint | Purpose | Behaviour |
|---|---|---|
| `GET /api/market?symbol=RELIANCE&range=5y` | Validated OHLCV dataset | Zod-validated, 5-minute in-memory cache, retry + stale-while-error |
| `GET /api/scan` | Universe snapshot ranked by composite score | Optional `?includeIndex=true` |
| `GET /api/search?q=tata` | Symbol search merged with curated universe | NSE/BSE listings, 60 s cache |

Unknown tickers return `404` rather than fabricated data. If the upstream feed is unavailable, a deterministic seeded synthetic series is returned and clearly labelled **simulated** in the UI.

### 8.4 Data pipeline

1. Validate user input (normalize ticker, probe `.NS` / `.BO` / raw).
2. Fetch daily OHLCV server-side from Yahoo Finance.
3. Validate every candle with Zod: ISO dates, positive prices, consistent geometry (high ≥ open/close ≥ low).
4. Cache in memory (5 min) and serve with retry/backoff and stale-while-error.
5. On failure for a curated symbol, fall back to a deterministic seeded series that is explicitly labelled simulated.

### 8.5 State and URL model

- `?symbol=` is the source of truth and always wins over persisted state on load, so shared links open the intended instrument.
- Factor weights, risk configuration, watchlist and theme persist to `localStorage` after hydration.
- Explicit symbol changes are the only thing that rewrites the URL.

---

## 9. User Interface & Experience

- **Dashboard** — composite score gauge, decision card with explanation, risk gate, latest close, price chart with entry/exit markers, five factor breakdown with live weight sliders, backtest snapshot, universe scan, watchlist.
- **Factors** — deep dive per factor: score, itemized engine explanation, raw calculated metrics.
- **Backtest** — equity curve vs buy-and-hold with drawdown strip, monthly returns heatmap, trade return distribution, regime performance, filterable/sortable trade journal, CSV export.
- **Risk** — live parameter sliders, decision gate sequence, position sizing calculator, enforced rule list.
- **Research** — ablation chart/table, walk-forward, Monte Carlo histogram, cost sensitivity.
- **Methodology** — architecture reference, formulas, glossary, FAQ.
- **Command palette** (`⌘K` / `Ctrl+K`) — search companies, symbols and pages with a focus trap.
- **Symbol search** on every page — type any NSE/BSE ticker or index.
- **Themes** — dark, light and high-contrast, persisted and applied before first paint; charts follow the theme.
- **Design language** — warm ink / ivory palette with one muted brass accent, serif display headings, hairline borders, flat surfaces; restrained motion with `prefers-reduced-motion` support.
- **Responsive** — single-column phone layouts, scroll-contained tables, drawer navigation below `lg`; verified no horizontal overflow at 390 px.

### Accessibility

Skip link, keyboard-trapped command palette, focus-visible rings, `aria-live` decision announcements, high-contrast theme, and shape-encoded chart markers (not colour-only).

---

## 10. Quality Assurance & Verification

### 10.1 Automated tests — 71 passing

A new test asserts the precomputed linear-time factor series matches the per-bar
factor helpers at every sampled index, and additional tests cover exposure,
R-multiple and Monte Carlo drawdown-breach risk.

| Area | Coverage |
|---|---|
| Scoring | Weight normalization sums to 1; composite and contributions |
| Decision engine | BUY requires score ≥ 70 and risk pass while FLAT; state transitions; explanations |
| Risk & costs | Drawdown circuit breaker; position sizing; transaction cost components |
| Metrics | Max drawdown from a value series; Sharpe/Sortino/Calmar |
| Backtest accounting | Final capital = initial + Σ P&L; cash conservation across a round trip |
| Execution | Entries fill at the next session's open |
| Exit controls | Exit confirmation reduces whipsaw; minimum holding respected |
| Thresholds | Lower BUY threshold produces at least as many trades |
| Lookahead audit | Mutating future candles leaves scores unchanged |
| Market data | Synthetic determinism, Yahoo parsing, universe validation, search |
| Theme | Three themes, complete chart palette per theme |

### 10.2 End-to-end verification (Playwright)

- Deep link `?symbol=INFY` loads Infosys and its score.
- Risk slider change recomputes the live backtest preview (+0.52% → +2.08%).
- Factor weight change recomputes the composite live (31 → 46).
- Scan filter narrows 15 rows to 1 for "tata".
- Command palette opens, traps focus, closes on Escape.
- Mobile drawer opens with staggered links; no horizontal overflow on any route.
- Scroll-reveal elements end visible (zero hidden).

### 10.3 Static checks

- `tsc --noEmit` clean
- `next lint` zero warnings (CI runs lint, typecheck, tests and build on every push)
- `npm run build` green with all 12 routes generated

### 10.4 Decision audit trail

The dashboard decision card shows the **exact gates evaluated, in order**:
composite score vs BUY threshold, then the risk gate (pass/block with its reason),
then the final decision and state — so a judge can read the decision path directly
from the live page rather than inferring it.

---

## 11. Judging-Criteria Mapping

| Criterion | Points | How TradeSignal addresses it |
|---|---|---|
| **Decision system and factors, including reasons** | 25 | Five transparent factor formulas with itemized explanation strings; first-principles weights; configurable 70/45 thresholds; contribution attribution; an on-page decision audit trail showing each gate in order; full methodology page with weight rationale. |
| **Backtest quality** | 25 | Next-open execution (no lookahead, tested); exact cash accounting (tested); realistic NSE costs + slippage; whipsaw filters; computed metrics (Sharpe, Sortino, Calmar, alpha/beta, exposure, R-multiple, streaks); per-trade audit trail; ablation, walk-forward, Monte Carlo with drawdown-breach probability, cost sensitivity; benchmark equity curve. |
| **Code quality** | 20 | Strict TypeScript, ESLint clean, 71 tests, pure shared domain layer, Zod data boundary, retry/fallback resilience, accessibility, clean separation of concerns. |
| **Risk management** | 15 | Risk-based position sizing, 1% risk, 25% allocation cap, 10% drawdown circuit breaker, ATR stops/targets, trailing stop, live editable parameters with backtest preview, position sizing calculator, documented gate sequence. |
| **Demo and explanation, including the AI log** | 15 | Detailed engineering decision log (`docs/AI_LOG.md`), comprehensive README and design spec. |

---

## 12. Development Methodology

The project was built with an AI coding assistant used as a fast implementer and reviewer, within a human-owned spec. The working rule: **if it cannot be proven with a test or reproduced deterministically, it does not ship.**

The verification loop was: specify the invariant → implement → verify with a test or by driving the real app in a browser → keep the failing test as a regression guard. This loop caught three defects that a screenshot review would have missed:

1. **Cash double-counting on exit** — the account drained and the engine made one trade in five years. Fixed and protected by a cash-conservation test.
2. **Lookahead bias** — signals were filled at the same session's open. Fixed with next-open queueing and a lookahead-audit test.
3. **Persisted symbol overriding `?symbol=` URLs** — shared links reverted to the localStorage symbol. Fixed by making the URL authoritative and moving URL writes into explicit actions.

Full narrative: [`docs/AI_LOG.md`](AI_LOG.md).

---

## 13. Limitations & Future Work

### Honest limitations

- Single-instrument backtesting, not portfolio-level allocation across the universe.
- Benchmark is buy-and-hold of the same instrument by default rather than a true index series.
- Daily candles only; no intraday or options modelling.
- Transaction cost assumptions approximate NSE delivery charges; a real broker may differ slightly.
- Synthetic fallback data is clearly labelled but is not real market data.

### Future work

- Walk-forward **optimisation** of factor weights rather than a single split.
- True NIFTY-50 benchmark series per symbol.
- Persisted backtest cache keyed by (symbol, weights, risk config).
- Multi-instrument portfolio construction with correlation-aware sizing.
- Optional experimental factor registry with the same explanation contract.

---

## 14. Deliverables

- Full Next.js application (Dashboard, Factors, Backtest, Risk, Research, Methodology, Component showcase)
- Validated market-data API proxy with deterministic fallback
- 71-test unit suite and Playwright verification
- Documentation: `README.md`, `docs/DESIGN.md`, `docs/AI_LOG.md`, `docs/PROPOSAL.md`, `CHANGELOG.md`

---

## 15. Conclusion

TradeSignal demonstrates that a trading decision system can be genuinely useful **and** genuinely transparent. Five factors with first-principles weights, a strict risk gate, an honest next-open backtest and a four-way robustness suite produce a system where every output is explainable and every claim is testable. The result is a hackathon project that stands up to the three questions a judge should ask of any quant system: *What did it decide? Why? And would it survive?*
