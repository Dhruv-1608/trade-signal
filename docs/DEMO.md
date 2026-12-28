# Demo Script — TradeSignal

**Tagline:** Five Factors. One Informed Decision.
**Total time:** ~4 minutes (can compress to 2).
**URL:** `http://localhost:3000`

The demo has one job: show that TradeSignal is an **auditable decision engine**, not a dashboard.
Every step answers a judging question.

---

## 0. The hook (15 seconds)

Open the landing page.

> "Most trading tools give you a number and hide the reasoning. TradeSignal does the opposite —
> five transparent factors, one weighted score, a hard risk gate, and a backtest you can audit
> trade by trade. No ML, no LLM, no black box."

Point at the hero specimen card: composite score, decision, and the five factor bars — the whole
system on one card.

---

## 1. Decision + factors — 25 points (60 seconds)

Open **Dashboard** (`/dashboard`).

1. **Composite score gauge + decision card.** "RELIANCE scores 31 of 100, so the decision is STAY
   OUT — and the card states *why*: below the 70 BUY threshold. The state machine is FLAT/LONG
   only; there is no shorting."
2. **Risk gate.** "Note it says Passed. Passing the risk gate doesn't mean BUY — it means the
   position is *allowed* if the score clears 70. Risk is a gate, not a suggestion."
3. **Five factor breakdown.** Read one card out loud:
   > "Trend Strength is 0 because price is below SMA 200 (−20), EMA 20 is below EMA 50 (−20), and
   > price is below EMA 20 (−10), from a neutral base of 50, clamped to 0."

   "That is the whole philosophy: the score explains its own arithmetic. Nothing is hidden."

4. **Live weight demo.** Drag the Volatility & Risk weight slider from 15% to 60%.
   > "Weights normalize automatically and the composite recomputes instantly — 31 becomes 46. This
   > is how I show the score is a function of inputs, not a stored number."

Then open **Factors** (`/factors`):
> "Same math, full depth — itemized engine explanation plus the raw calculated metrics (EMA 20,
> EMA 50, SMA 200, RSI, MACD histogram, RVOL, ATR%, resistance, closing strength)."

**Key line:** "Weights were chosen from first principles — trend gets the most because it's the
regime veto; volatility gets the least because it's a veto, not a buy reason. Then ablation proves
whether each one earns its place."

---

## 2. Backtest quality — 25 points (70 seconds)

Open **Backtest** (`/backtest`).

1. **Headline metrics:** Net Return, Win Rate, Max Drawdown, Profit Factor, then the secondary
   strip: Benchmark, Alpha, Beta, Calmar, Avg Holding, Avg Win/Loss.
   > "Sharpe, Sortino and Calmar are computed from the actual equity curve — daily returns, 252
   > days, zero risk-free rate — not hard-coded."
2. **Equity curve vs buy & hold**, with the drawdown strip underneath.
   > "You can see exactly when the strategy was in cash and when it was exposed."
3. **Monthly returns heatmap + trade return distribution.**
4. **Trade journal.** Open a row:
   > "Every trade carries entry and exit price, shares, transaction costs, P&L, return, holding days,
   > R-multiple, and the deterministic exit reason — 'Stop Loss Hit', 'Take Profit Hit',
   > 'Signal Exit (Score Drop)'."
   Filter to **wins**, then **losses**, then back to **all**; export CSV.
5. **The honesty line — the part judges remember:**
   > "Two correctness bugs mattered most here. First, lookahead: signals are computed at the close
   > and filled at the *next* session's open — and there's a unit test that mutates future candles
   > and asserts the score doesn't move. Second, cash accounting: `capital` is the cash balance, so
   > an exit must credit the net sale proceeds — with the old code the account double-counted the
   > position and made one trade in five years. A regression test now asserts final capital equals
   > initial capital plus the sum of trade P&L."

---

## 3. Research — robustness (40 seconds)

Open **Research** (`/research`).

1. **Ablation chart and table.**
   > "Leave-one-factor-out with renormalized weights. The most influential factor here is Trend
   > Strength: remove it and return shifts by about −5.9%. That is the model telling you whether
   > the weight is justified — not me defending it."
2. **Walk-forward.** Drag the train split slider.
   > "In-sample vs out-of-sample. 'Robust' is defined, not vibes: out-of-sample return positive and
   > at least half the in-sample return."
3. **Monte Carlo.** Drag iterations.
   > "Seeded resampling of trade outcomes — P(profit), P5–P95 return, 95th-percentile drawdown. If
   > the edge only exists because three lucky trades happened in a row, this exposes it."
4. **Cost sensitivity.**
   > "Net return across 0× to 3× NSE costs. Frictionless it's +1.57%; at 3× it flips negative. That
   > tells you how much of the edge real costs eat."

---

## 4. Risk management — 15 points (40 seconds)

Open **Risk** (`/risk`).

1. **Parameter cards:** initial capital ₹1,00,000, risk 1% per trade, max allocation 25%, max
   drawdown 10%, stop/target 2×/3× ATR, slippage.
2. **Drag a slider** — set Risk per trade to 2.5%:
   > "The live preview re-runs the full backtest immediately — return moves from +0.52% to +2.08%.
   > Every parameter is a first-class input to the engine, not a label."
3. **Decision gate sequence** (1 → 4).
4. **Position sizing calculator** — type a capital, entry and ATR:
   > "Position size comes from risk, not from conviction: risk amount divided by stop distance,
   > capped by the 25% allocation ceiling. From ₹1,00,000 at 1% risk, the stop distance determines
   > the shares."
5. **Enforced risk rules** list.

**Key line:** "The drawdown circuit breaker blocks new entries at 10% — tested in the suite."

---

## 5. Code quality — 20 points (30 seconds)

Switch to the terminal / editor.

- `npm test` → **68 tests passing**. Call out two: cash conservation across a round trip, and the
  lookahead-bias audit that mutates future candles.
- `npm run lint` → zero warnings; `npm run typecheck` → clean; `npm run build` → green.
- Point at the folder tree: `src/lib/factors`, `src/lib/trading`, `src/lib/backtest` are pure
  TypeScript with no React and no I/O — shared by the UI, the API and the tests, so every surface
  agrees on the same numbers.
- Mention accessibility: skip link, focus-trapped ⌘K palette, `aria-live` decision
  announcements, high-contrast theme, shape-encoded chart markers (not colour-only).

---

## 6. UX + engineering touches (20 seconds)

- Press **⌘K / Ctrl+K** → search "tata", pick a symbol. Or type `INFY` into the symbol search on
  any page.
- Show the **watchlist** strip on the dashboard — pinned symbols with live composite scores.
- Toggle **light / dark / high-contrast** themes — charts follow the theme.
- Open `/dashboard?symbol=INFY` directly → **the URL wins** over persisted state; shared links open
  the intended instrument.
- Mention a real bug found this way: the URL symbol used to be silently overwritten by
  localStorage on load; fixed by making the URL authoritative and moving URL writes into explicit
  user actions.

---

## 7. Close (15 seconds)

> "TradeSignal answers three questions a judge should ask of any quant system: *What did it
> decide?* — the decision card and thresholds. *Why?* — every factor's arithmetic and every trade's
> audit trail. *Would it survive?* — ablation, walk-forward, Monte Carlo and cost sensitivity.
> Five factors. One informed decision. And you can check every step of it."

---

## Quick answers to likely judge questions

| Question | Answer |
|---|---|
| "Why 25/20/20/15/20?" | First principles: trend is the regime veto (largest), momentum and volume confirm participation, breakout improves reward-to-risk, volatility is a veto not a buy reason (smallest). Ablation validates whether each pulls its weight. |
| "Isn't the threshold arbitrary?" | It's a policy choice, not a fitted parameter — and it's exposed as a slider with a live backtest preview so you can see the trade-off yourself. 70 requires broad factor agreement, which is what makes the explanation readable. |
| "Do you have lookahead?" | No. Signals at close, fill at next open, and a test mutates future candles to prove the score is unchanged. |
| "Aren't the costs made up?" | They follow NSE delivery charges (0.03% brokerage capped at ₹20, 0.1% STT sell-side, exchange turnover, 18% GST, 0.015% stamp duty buy-side) and are exposed as a 0×–3× sensitivity curve so you can see the assumption's impact. |
| "What data?" | Daily OHLCV from Yahoo Finance via a server-side proxy, Zod-validated, cached 5 minutes. If the feed fails, a deterministic seeded series is shown and **clearly labelled simulated** — never passed off as real. |
| "Can it trade something else?" | Any NSE/BSE ticker or index via search; unknown tickers return a clear 404 rather than fabricated prices. |
| "What would you do with more time?" | Walk-forward optimisation of the weights, a true index benchmark per symbol, and multi-instrument portfolio construction. The engine currently backtests one instrument at a time so the audit trail stays simple enough to verify. |
