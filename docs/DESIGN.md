# Design Specification: TradeSignal

**Tagline:** Five Factors. One Informed Decision.

## 0. Visual System
- **Palette:** warm ink / ivory paper with a muted brass accent, hairline borders and flat surfaces.
- **Type:** serif display headings (Iowan / Palatino / Georgia stack), sans-serif interface copy, tabular mono for figures.
- **Theme tokens:** defined once as RGB CSS variables in `src/app/globals.css`, mirrored in `CHART_PALETTES` (`src/lib/theme.ts`). Dark, light and high-contrast variants all derive from the same tokens.
- **Motion:** restrained, short fades only; disabled under `prefers-reduced-motion`.
- **Responsive:** single-column phone layouts, scroll-contained tables and a compact drawer navigation below `lg`.

## 1. Core Architecture
TradeSignal is a deterministic, rule-based quantitative trading decision system and historical backtesting engine built for NSE equities. It operates entirely client-side/server-side in Next.js without requiring external Python APIs, persistent databases, or AI models.

## 2. The Five Trading Factors
1. **Trend Strength (25% weight):** Evaluates EMA 20, EMA 50, and SMA 200 alignment.
2. **Momentum (20% weight):** Combines RSI 14 and MACD (12, 26, 9) histogram direction.
3. **Volume Confirmation (20% weight):** Analyzes 20-session average volume, relative volume (RVOL), and price direction.
4. **Volatility and Risk (15% weight):** Uses ATR 14 and ATR percentage to assess volatility regimes.
5. **Breakout Quality Score (20% weight):** Original experimental factor measuring price distance above 20-session resistance and candle closing strength.

## 3. Decision Engine
- **Composite Score:** Weighted sum of normalized (0-100) factor scores.
- **Thresholds:**
  - `70 - 100`: BUY candidate (when FLAT and risk checks pass)
  - `45 - 69.99`: STAY OUT
  - `< 45`: STAY OUT / SELL existing position
- **Portfolio States:** `FLAT` or `LONG`. No short selling, no leverage.

## 4. Risk Management
- Initial Capital: ₹100,000
- Risk per trade: 1%
- Maximum allocation per stock: 25%
- Maximum drawdown circuit breaker: 10%
- Stop-loss: Entry - 2 * ATR
- Take-profit: Entry + 3 * ATR

## 5. Backtest & Ablation
- Event-driven chronological simulation processing daily OHLCV candles.
- Signals are computed at the session close and filled at the **next session's open** — no lookahead.
- Includes realistic transaction costs (brokerage, STT, GST, stamp duty).
- Factor ablation experiments evaluate marginal sensitivity without lookahead bias.
- Exit confirmation (`exitConfirmDays`, default 3) and minimum holding (`minHoldingDays`, default 3)
  filter single-day score noise; thresholds (BUY 70 / EXIT 45) are configurable.
- `capital` is tracked as the cash balance: entries debit the full cost basis, exits credit the
  net sale proceeds.
