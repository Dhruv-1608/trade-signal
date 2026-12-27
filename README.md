# TradeSignal

**Tagline:** Five Factors. One Informed Decision.

TradeSignal is a production-ready, deterministic, rule-based quantitative trading decision system and historical backtesting application built for NSE equities for the Dumroo Hackathon 2026.

## Key Features
- **Five Trading Factors:** Trend Strength, Momentum, Volume Confirmation, Volatility & Risk, and Breakout Quality Score.
- **Explainable Decisions:** Transparent composite scoring (0-100) with BUY / STAY OUT / SELL states.
- **Strict Risk Management:** ATR stop-loss, profit target, position sizing, max allocation, and drawdown circuit breakers.
- **Historical Backtesting:** Event-driven simulation with realistic transaction costs and trade journal audit trails.
- **Factor Ablation:** 6-experiment sensitivity analysis.

## Tech Stack
- Next.js (App Router)
- React
- TypeScript
- Tailwind CSS
- Vitest

## Installation & Development
```bash
npm install
npm run dev
```

## Testing & Build
```bash
npm test
npm run build
```
