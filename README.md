# TradeSignal

**Five Factors. One Informed Decision.**

A deterministic, explainable quantitative trading decision system and event-driven backtesting engine for NSE equities. Built for **Dumroo Hackathon 2026**.

No machine learning, no LLM price prediction, no black boxes — five transparent factors, one weighted composite score, a strict risk gate, and a backtest you can audit trade by trade.

---

## Why this exists

Most "AI trading" tools produce a number and hide the reasoning. TradeSignal was built on the opposite premise: **every decision must be reproducible, explainable, and falsifiable.**

- Every factor score exposes the exact rules and indicators that produced it.
- Every decision exposes the thresholds and risk checks it passed or failed.
- Every backtest trade exposes entry/exit price, costs, holding period, R-multiple and the deterministic exit reason.
- Every claim about the strategy is stress-tested by ablation, walk-forward, Monte Carlo and cost sensitivity.

If the strategy is wrong on a symbol, the system shows you exactly why.

---

## The five factors (25 points of the judging rubric)

Each factor returns a **normalized 0–100 score** with an itemized explanation and raw indicator metrics.

| Factor | Weight | Indicators | What it answers |
|---|---|---|---|
| **Trend Strength** | 25% | EMA 20, EMA 50, SMA 200 | Is the primary regime actually up? Price vs SMA 200 (±20), EMA 20 vs EMA 50 (±20), price vs EMA 20 (±10), from a neutral base of 50. |
| **Momentum** | 20% | RSI 14, MACD (12, 26, 9) | Is the move accelerating? RSI 55–75 is rewarded (+25), >75 overbought (+10), <45 bearish (−25); MACD histogram positive (+25) / negative (−25). |
| **Volume Confirmation** | 20% | 20-session average volume, RVOL | Is there real participation? High RVOL (≥1.5×) on an up day (+40), ≥1.2× (+25), high RVOL on a down day (−30), normal up day (+15), down/low volume (−10). |
| **Volatility & Risk** | 15% | ATR 14, ATR % | Is volatility constructive? ATR% 1.5–3.5% is optimal (+30), 3.5–6% elevated (+10), >6% excessive (−30), <1% too quiet (−15). |
| **Breakout Quality** | 20% | 20-session resistance, candle closing strength | Is this a clean entry? Breakout above the prior 20-session high (+30), tight breakout distance ≤2.5% (+10), extended distance (−5), below resistance (−20); close near high (+20) vs near low (−15). |

### Why these weights — the reasoning judges care about

Weights were chosen from **first principles, not curve-fitting**:

- **Trend at 25% (the largest weight)** because the trend is the regime filter. A mean-reversion signal against the 200-day trend is the fastest way to lose capital. It gets the most weight because it is the first veto.
- **Momentum at 20%** confirms the move is still accelerating rather than stalling.
- **Volume at 20%** confirms the move has participation. A breakout on low volume is how traps are built.
- **Breakout quality at 20%** rewards entries where the reward-to-risk ratio actually improves — near a clean resistance break with a strong close.
- **Volatility & risk at 15% is deliberately the smallest weight.** It is a *veto on poor conditions*, not a reason to buy. Making it larger would cause the model to prefer dead, low-volatility stocks.

The weights are not sacrosanct: they are editable on the Dashboard and Factors pages, and the Research page **proves** whether each one pulls its weight. In the leave-one-out ablation, removing Trend Strength or Volatility & Risk materially changes return, while removing Volume Confirmation barely does — the engine is built to expose that, not hide it.

---

## Decision system (25 points of the rubric)

- **Composite score** = normalized weighted sum of the five factor scores, rounded to 2 decimals (`C = Σ wᵢ·sᵢ`, `Σwᵢ = 1`).
- **Portfolio state machine:** `FLAT` ↔ `LONG`. No shorting, no leverage.
- **Thresholds (configurable, defaults):**
  - `≥ 70` → **BUY** candidate when `FLAT` and every risk check passes
  - `45 – 69.99` → **STAY OUT**
  - `< 45` → **STAY OUT / SELL** an existing `LONG`
- **Every decision ships with its own explanation.** The dashboard decision card, the Factors page and the scan table all emit the same deterministic reasoning — and a `role="status"` live region announces the decision for screen-reader users.
- **Contribution attribution:** each factor's contribution in points is shown next to its score, so "where did the 68 come from?" has a literal numeric answer.

---

## Backtest quality (25 points of the rubric)

The engine is an event-driven chronological simulator over daily OHLCV candles.

- **No lookahead bias.** Signals are computed at a session's **close** and orders are filled at the **next session's open**. A unit test mutates future candles and asserts the score does not change.
- **Cash accounting is exact.** `capital` is the cash balance: entry debits cost basis + buy costs, exit credits net sale proceeds. A regression test asserts final capital equals initial capital plus the sum of trade P&L.
- **Realistic NSE delivery costs.** Brokerage (0.03%, capped ₹20), STT (0.1% sell-side), exchange turnover, GST 18%, stamp duty (0.015% buy-side), plus configurable slippage in basis points.
- **Whipsaw filtering.** Exit confirmation (default 3 consecutive failing sessions) and minimum holding (default 3 sessions) stop the strategy from thrashing around the exit threshold.
- **Intrabar protective exits.** ATR stop-loss (`entry − 2×ATR`), ATR take-profit (`entry + 3×ATR`) and optional trailing stop. Fills are checked against the bar's high/low.
- **Metrics are computed, never hard-coded:** Sharpe, Sortino, Calmar, profit factor, expectancy, alpha/beta vs benchmark, max drawdown, win rate, average holding period, R-multiples, market exposure, largest win/loss, max consecutive losses and total costs.
- **Per-trade audit trail:** every trade records entry/exit date and price, shares, costs, P&L, net return %, holding days, R-multiple, entry/exit composite score, volatility regime and the deterministic exit reason.
- **Stress tests on the Research page:**
  - **Factor ablation** — leave-one-out factor removal with renormalized weights
  - **Walk-forward** — in-sample / out-of-sample split with a configurable train fraction
  - **Monte Carlo** — deterministic seeded resampling of trade outcomes (P5–P95 returns, P(profit), 95th-percentile drawdown and the probability of breaching the configured drawdown limit)
  - **Cost sensitivity** — net return across 0× to 3× transaction costs

A benchmark comparison (buy-and-hold) is plotted alongside the strategy equity curve, with a drawdown strip underneath.

---

## Risk management (15 points of the rubric)

- **Position sizing from risk, not from confidence:** `shares = floor(capital × risk% / |entry − stop|)`, then capped by `capital × maxAllocation% / entry`.
- **Defaults:** ₹100,000 initial capital, **1% risk per trade**, **25% max allocation**, **10% max drawdown circuit breaker**, stop at `entry − 2×ATR`, target at `entry + 3×ATR` (1:1.5 reward-to-risk).
- **Circuit breaker:** when peak-to-trough drawdown reaches the limit, new entries are blocked until recovered.
- **Every parameter is live-editable** on the Risk page — risk per trade, allocation ceiling, drawdown limit, stop/target ATR multiples, slippage, trailing stop, BUY/EXIT thresholds, exit confirmation and minimum holding. The preview re-runs the full backtest on the selected symbol as you drag.
- **Position sizing calculator** lets you size a hypothetical entry and shows capital at risk and reward at target.
- **Explicit decision gate sequence** is documented: composite score → drawdown gate → position sizing → execution.

---

## Code quality (20 points of the rubric)

- **Strict TypeScript** (`tsc --noEmit` clean), **ESLint** (Next.js config, zero warnings), **Prettier**.
- **71 unit tests** across 6 files covering:
  - factor scoring and weight normalization
  - decision thresholds and state transitions
  - risk gating, position sizing and transaction costs
  - backtest cash conservation, next-open execution, exit confirmation, threshold behaviour
  - lookahead-bias audit (mutating future candles leaves scores unchanged)
  - metric correctness (drawdown, Sharpe, Sortino…)
  - synthetic candle determinism, Yahoo parsing, universe validation, symbol search
  - theme configuration and chart palettes
- **Pure, shared domain layer:** `src/lib/factors`, `src/lib/trading` and `src/lib/backtest` are pure TypeScript with no React or I/O, used by the UI, the API routes and the tests — so every surface agrees on the same numbers.
- **Validated data boundary:** Zod schemas validate every candle (ISO dates, positive prices, consistent OHLC geometry) before it reaches the engine.
- **Resilience:** retry with exponential backoff on upstream 429/5xx, stale-while-error serving of the last good dataset, client-side `localStorage` cache, and a clearly-labelled deterministic synthetic fallback that is never presented as real market data.
- **Accessibility:** skip link, keyboard-trapped command palette, focus-visible rings, `aria-live` decisions, high-contrast theme, and shape-encoded (not colour-only) chart markers.
- **Separation of concerns:** domain logic, hooks (`useMarketData`, `useScan`, `useSymbolParam`, `useCompositeHistory`), UI primitives and page composition are cleanly separated.

### Architecture at a glance

```mermaid
flowchart TD
    U[Browser / Next.js App Router pages] --> H[Hooks: useMarketData · useScan · useSymbolParam]
    H --> A[API routes]
    A -->|/api/market| Y[Yahoo Finance proxy<br/>Zod validation · 5-min cache · retry · fallback]
    A -->|/api/scan| S[Universe scanner]
    A -->|/api/search| R[Symbol search]
    H --> D[Pure domain layer]
    D --> F[5 factors<br/>Trend · Momentum · Volume · Volatility · Breakout]
    D --> T[Decision engine<br/>70/45 thresholds · FLAT/LONG]
    D --> K[Risk gate<br/>1% risk · 25% cap · 10% DD breaker]
    D --> B[Backtest engine<br/>next-open fills · NSE costs · audit trail]
    B --> RS[Robustness suite<br/>ablation · walk-forward · Monte Carlo · cost sensitivity]
    B --> M[Metrics from equity curve<br/>Sharpe · Sortino · Calmar · alpha/beta]
    D --> E[Charting / UI primitives]
```

```
src/
  app/                 Next.js App Router pages + API routes
    api/market         Yahoo Finance proxy, Zod validation, 5-min cache
    api/scan           Universe snapshot ranked by composite score
    api/search         Symbol search merged with curated universe
    dashboard/ factors/ backtest/ risk/ research/ methodology/ components/
  components/
    charts/            Dependency-free SVG price chart + Recharts analytics
    dashboard/         ScanTable, Watchlist, FactorWeightControls
    layout/            Navbar, CommandPalette, ToastHost, PageTransition
    ui/                Card, Badge, ScoreRing, ProgressBar, Reveal, …
  lib/
    factors/           Trend, Momentum, Volume, Volatility, Breakout + linear-time series
    trading/           Scoring, decisions, risk, strategy, costs
    backtest/          Engine, metrics, ablation, research (walk-forward, MC, costs)
    market/            Yahoo client, indicators, validation, synthetic, universe
    hooks/ context/    Data fetching, URL state, persisted preferences
  tests/               71 vitest tests
```

---

## The product

- **Dashboard** — composite score gauge, trading decision with explanation, risk gate, latest close, price chart with entry/exit markers, five factor breakdown with live weight sliders, backtest snapshot, universe scan, watchlist.
- **Factors** — deep dive into every factor: score, itemized engine explanation, raw calculated metrics.
- **Backtest** — equity curve vs buy-and-hold, monthly return heatmap, trade return distribution, regime performance, filterable and sortable trade journal, CSV export.
- **Risk** — live parameter sliders, decision gate sequence, position sizing calculator, enforced rule list.
- **Research** — ablation chart and table, walk-forward analysis, Monte Carlo histogram, cost sensitivity.
- **Methodology** — full architecture reference, formulas, glossary and FAQ.
- **Command palette** (`⌘K` / `Ctrl+K`) — search companies, symbols and pages with a focus trap.
- **Dynamic symbol search** — type any NSE/BSE ticker or index; unknown tickers return a clear 404 instead of fabricated prices.
- **Themes** — dark, light and high-contrast, persisted and applied before first paint; charts follow the theme.
- **Shareable URLs** — `?symbol=INFY` is the source of truth and always wins over persisted state.

---

## Run it locally

```bash
git clone https://github.com/Dhruv-1608/trade-signal.git
cd trade-signal
npm install
npm run dev          # http://localhost:3000
```

```bash
npm test             # 71 unit tests
npm run typecheck    # tsc --noEmit
npm run lint         # next lint
npm run build        # production build
```

---

## Documentation

- [`docs/PROPOSAL.md`](docs/PROPOSAL.md) — in-depth project proposal and methodology
- [`docs/DESIGN.md`](docs/DESIGN.md) — system and visual design specification
- [`docs/AI_LOG.md`](docs/AI_LOG.md) — engineering decision log
- [`CHANGELOG.md`](CHANGELOG.md) — feature and fix history

---

## Disclaimer

TradeSignal is an educational, simulated decision system. Nothing here is financial advice and no real orders are ever placed. Simulated or fallback data is always labelled as such.
