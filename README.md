# TradeSignal

**Tagline:** Five Factors. One Informed Decision.

TradeSignal is a production-ready, deterministic, rule-based quantitative trading decision system and historical backtesting application built for NSE equities for the Dumroo Hackathon 2026.

---

## 🚀 Core Objective & Philosophy

TradeSignal provides a transparent, explainable, quantitative framework for evaluating equities without AI hype or machine learning opacity. All decisions, factor scores, risk metrics, and backtest results are calculated deterministically using pure financial mathematics.

---

## 📊 The Five Trading Factors

1. **Trend Strength (25% Weight):** Evaluates moving average alignment using EMA 20, EMA 50, and SMA 200.
2. **Momentum (20% Weight):** Combines RSI 14 and MACD (12, 26, 9) histogram direction.
3. **Volume Confirmation (20% Weight):** Analyzes relative volume (RVOL) against 20-session average volume and price direction.
4. **Volatility and Risk (15% Weight):** Assesses ATR 14 and ATR percentage volatility regimes.
5. **Breakout Quality Score (20% Weight):** Proprietary experimental factor measuring price distance above 20-session resistance and candle closing strength.

---

## ⚙️ Decision Engine & Risk Management

- **Composite Score:** Weighted sum of normalized (0-100) factor scores.
- **Decision Thresholds:**
  - `70 - 100`: BUY candidate (when FLAT and risk checks pass)
  - `45 - 69.99`: STAY OUT
  - `< 45`: STAY OUT / SELL position
- **Risk Rules:**
  - Initial Capital: ₹100,000
  - Risk per trade: 1%
  - Maximum allocation: 25%
  - Maximum drawdown circuit breaker: 10%
  - ATR stop-loss (`Entry - 2 * ATR`) & take-profit (`Entry + 3 * ATR`)
  - Realistic transaction costs (brokerage, STT, GST, stamp duty)

---

## 🎨 Theming & Navigation

- **Three themes** — Dark, Light and High contrast, driven entirely by CSS variables in
  [`src/app/globals.css`](src/app/globals.css) and toggled from the navbar. The selection is
  persisted and applied before first paint (no flash).
- **Theme-aware charts** — Recharts/SVG charts read their colours from `useChartPalette()`.
- **Shareable URLs** — the active symbol is synced with `?symbol=` on every page, e.g.
  `/dashboard?symbol=INFY`.
- **Command palette** — `⌘K` / `Ctrl+K` searches companies and pages, with a focus trap for
  keyboard users.
- **Component showcase** — `/components` documents the design tokens and every UI primitive.

---

## 🔍 Dynamic Symbol Search

You no longer pick from a fixed list. Type **any** company name or ticker into the search box on
any page — NSE, BSE, and indices are all supported (`RELIANCE`, `INFY`, `^NSEI`, `INFY.BO`, `WIPRO`,
`TATASTEEL`, …).

- `GET /api/search?q=tata` — Yahoo-backed search filtered to NSE/BSE listings, merged with the
  curated universe, cached for 60 s.
- `GET /api/market?symbol=TATASTEEL` — resolves arbitrary tickers by probing `SYMBOL.NS`,
  `SYMBOL.BO`, then the bare ticker. Unknown tickers return `404` instead of fabricated data.
- The `⌘K` command palette searches companies live, not just pages.
- Selected symbol, factor weights, risk config and watchlist persist to `localStorage`.
- A **Watchlist** strip on the dashboard pins any searched symbol with its live composite score.

---

## 🔌 Live Market Data

TradeSignal streams real daily OHLCV candles from Yahoo Finance through a server-side proxy:

- `GET /api/market?symbol=RELIANCE&range=5y` — validated dataset (Zod) for one instrument, cached for 5 minutes in memory and served with `s-maxage` edge caching.
- `GET /api/scan` — composite-score snapshot for the whole universe, ranked descending (optional `?includeIndex=true`).

The universe covers 15 NSE instruments plus the NIFTY 50 index. If the upstream feed is unavailable the API returns a deterministic, seeded **simulated** series and every surface labels it clearly — simulated data is never presented as real market data.

| Endpoint | Response |
|---|---|
| `/api/market?symbol=TCS` | `200` + dataset JSON |
| `/api/market?symbol=BOGUS` | `404` |
| `/api/market?symbol=TCS&range=99y` | `400` |
| `/api/scan` | `200` + ranked rows |

## 🔬 Research & Robustness

The Research page runs four independent checks on the selected instrument:

- **Ablation** — leave-one-out factor removal with renormalized weights.
- **Walk-forward** — in-sample / out-of-sample split (adjustable train fraction).
- **Monte Carlo** — deterministic seeded resampling of trade outcomes.
- **Cost sensitivity** — net return across 0× to 3× transaction-cost multipliers.

Performance metrics (Sharpe, Sortino, Calmar, alpha, beta, expectancy, R-multiple) are computed from the actual equity curve rather than hard-coded.

---

## 🛠️ Technology Stack

- **Framework:** Next.js with App Router
- **UI & Styling:** React, Tailwind CSS, shadcn/ui principles, Lucide React
- **Visualization:** Recharts & TradingView Lightweight Charts readiness
- **Validation & Testing:** Zod & Vitest
- **Deployment:** Vercel (Optimized production build with PostCSS Autoprefixer)

---

## 📦 Installation & Local Development

```bash
# Clone the repository
git clone https://github.com/Dhruv-1608/trade-signal.git
cd trade-signal

# Install dependencies
npm install

# Run development server
npm run dev
```

---

## 🧪 Testing & Production Build

```bash
# Run test suite
npm test

# Verify production build
npm run build
```

---

## 📄 Documentation

- [`docs/DESIGN.md`](docs/DESIGN.md) - System design specification
- [`docs/AI_LOG.md`](docs/AI_LOG.md) - Development log
- [`docs/DEMO.md`](docs/DEMO.md) - Demonstration script
