# Changelog

All notable changes to TradeSignal are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed — backtest correctness & activity
- **Critical: cash-balance accounting bug.** `capital` is the cash balance and was debited by the
  full cost basis at entry, but on exit the engine credited only the trade's P&L — double-counting
  the position value and draining the account on every trade. This starved the position sizer and
  produced ~1 trade per backtest. Exits now credit the net sale proceeds. Trade counts went from
  **1 → 26–86** on 5y NSE data.
- **Lookahead bias removed.** Signals are computed at a session's close but the engine was filling
  at the *same* session's open. Orders are now queued and filled at the **next** session's open,
  matching the documented methodology.
- **Whipsaw exits filtered.** Added `exitConfirmDays` (default 3) and `minHoldingDays` (default 3),
  so an exit requires several consecutive failing sessions. Average holding period went from
  **1.9 days → ~10 days**, and exits are now driven by stops/targets rather than score noise.
- **Configurable thresholds.** `buyThreshold` and `exitThreshold` are now part of the risk config
  (defaults 70 / 45) and are exposed as sliders on the Risk page along with exit confirmation and
  minimum holding. Lowering the BUY threshold increases trade frequency.
- **Regression tests** added in `src/tests/backtest.test.ts` covering cash conservation, next-open
  execution, exit confirmation and threshold behaviour (68 tests total).

### Added — Sprint 2 & 3 (interactivity, depth, polish)
- **Theme system** — dark, light and high-contrast themes driven by CSS variables, with a
  three-state `ThemeToggle`, persistence in `localStorage`, and a pre-paint init script to
  avoid a theme flash. All component colours now use semantic tokens
  (`text-foreground`, `text-body`, `bg-overlay/…`).
- **Theme-aware charts** — a `useChartPalette()` hook feeds every Recharts/SVG chart, so the
  full UI including visualizations follows the active theme.
- **URL state** — the active symbol is synced with `?symbol=` on every data page, making
  links shareable (`/dashboard?symbol=INFY`).
- **Data resilience** — retry with exponential backoff on 429/5xx upstream responses,
  stale-while-error serving of the last good dataset, and a client-side `localStorage`
  cache so a cold reload renders instantly.
- **Component showcase** — `/components` route documenting tokens, typography, buttons,
  badges, cards, charts and feedback states.
- **Accessibility** — focus trap inside the command palette, an `aria-live` decision
  announcement on the dashboard, and a high-contrast theme.
- **Documentation** — formula reference, glossary and FAQ added to the Methodology page.
- **Engineering** — ESLint and Prettier configuration, a `CHANGELOG.md`, and a GitHub
  Actions CI workflow (typecheck + tests + build).

### Added — dynamic data & robustness
- **Live market data** — server-side Yahoo Finance proxy (`/api/market`) with Zod
  validation, a 5-minute in-memory cache and a clearly-labelled synthetic fallback.
- **Dynamic symbol search** — `/api/search` and a `SymbolSearch` combobox on every page;
  arbitrary NSE/BSE tickers and indices resolve by probing `.NS` / `.BO` / raw.
- **Universe scan** — `/api/scan` ranks every supported instrument by composite score.
- **Watchlist** — pin symbols with live composite scores; persists to `localStorage`.
- **Research tools** — walk-forward analysis, seeded Monte Carlo resampling,
  transaction-cost sensitivity and volatility-regime tagging.
- **Engine** — real Sharpe / Sortino / Calmar / alpha / beta from the equity curve,
  slippage, configurable ATR stop/target multiples and an optional trailing stop.
- **Interactive controls** — factor-weight sliders and risk-configuration sliders that
  recompute the dashboard and backtest live; a position-sizing calculator.
- **Charts** — dependency-free SVG candlestick/line price chart with EMA/SMA overlays, a
  volume panel, crosshair and shape-encoded trade markers; composite-score sparkline.
- **UX** — command palette (⌘K), breadcrumbs, toast notifications, skeletons, empty states,
  CSV export and trade-journal filters.
- **Tests** — 53 unit tests covering the data layer, engine, metrics, risk, scoring,
  search, research tools and lookahead-bias auditing.

### Added — UI foundation
- Design system: Tailwind tokens, custom shadows, gradients, animations and component
  classes; reusable UI primitives and shared formatting/tone utilities.

### Added — initial release
- Deterministic five-factor scoring model (Trend, Momentum, Volume, Volatility, Breakout).
- Decision engine with 70/45 thresholds and risk management (1% risk, ATR stops, 10%
  drawdown circuit breaker).
- Event-driven backtest engine with NSE transaction costs and factor ablation.
- Dashboard, Factors, Backtest, Risk, Research and Methodology pages.

## [1.0.0] — Hackathon submission
- Initial TradeSignal release for Dumroo Hackathon 2026.
