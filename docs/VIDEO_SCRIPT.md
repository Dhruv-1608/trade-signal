# Video Script — TradeSignal Demo (3–5 minutes)

**Format:** Screen-share of the running app while reading the lines below.
**Target length:** ~4 minutes 15 seconds (about 650 spoken words at a calm pace).
**Before you hit record:** start the app with `npm run dev`, open `http://localhost:3000` in a full-screen browser tab, and close unnecessary tabs so the screen is clean.

> Reading tips: square brackets `[ ]` are **stage directions** — do not read them aloud. Everything else is spoken text.

---

## 0:00 – 0:20 · Opening (Landing page)

*[Screen: landing page at `/`. Pause one second so the hero is visible.]*

> "Hi — this is TradeSignal: five factors, one informed decision.
>
> Most trading tools give you a number and hide the reasoning. TradeSignal does the opposite. It is a deterministic decision engine for NSE equities — no machine learning, no LLMs, no black boxes. Every score, every decision and every trade explains its own arithmetic. Let me show you how it works."

*[Click **Open the dashboard**.]*

---

## 0:20 – 1:25 · Decision system and the five factors

*[Screen: Dashboard, RELIANCE loaded. Point at the composite score card.]*

> "This is the decision console for Reliance Industries. The composite score is 31 out of 100, and the engine's verdict is STAY OUT.
>
> Notice it tells us *why*: the score is below the 70 BUY threshold. The portfolio state machine is FLAT or LONG only — no shorting, no leverage."

*[Point at the Risk Gate card.]*

> "And look at the risk gate — it says 'Passed'. That does not mean buy. It means the position is *allowed* if the score clears 70. Risk is a gate, not a suggestion."

*[Scroll to the five factor breakdown.]*

> "Here are the five factors. Each one is a transparent, additive zero-to-100 score. Trend Strength is zero because price is below the 200-day SMA, EMA 20 is below EMA 50, and price is below EMA 20 — the card literally shows the minus-20, minus-20, minus-10 arithmetic from a neutral base of 50."

*[Drag the **Volatility & Risk** weight slider from 15% to 60%.]*

> "Weights are editable, and they normalize automatically. Watch the composite recompute live as I drag Volatility up — 31 becomes 46. That proves the score is a function of its inputs, not a stored number."

*[Scroll back to the decision card.]*

> "A quick word on *why* these weights. They were chosen from first principles, not curve-fitted. Trend carries the most weight at 25% because it is the regime veto — trading against the 200-day trend is the fastest way to lose money. Volatility carries the least at 15% because it is a veto on poor conditions, not a reason to buy."

---

## 1:25 – 1:50 · Factor deep dive (Factors page)

*[Navigate to `/factors`.]*

> "The Factors page is the same math at full depth. For every factor you get the itemized engine explanation on the right, and the raw calculated metrics below it — EMA 20, EMA 50, SMA 200, RSI, MACD histogram, relative volume, ATR percentage, resistance level and closing strength. Nothing here is hidden behind an API call."

---

## 1:50 – 2:55 · Backtest quality (Backtest page)

*[Navigate to `/backtest`.]*

> "Now the backtest. The headline metrics are net return, win rate, max drawdown and profit factor — and underneath, benchmark return, alpha, beta, Calmar ratio and average holding period. Sharpe, Sortino and Calmar are computed from the actual equity curve using daily returns — not hard-coded."

*[Point at the equity curve and drawdown strip.]*

> "The equity curve is plotted against buy-and-hold, with the drawdown strip underneath, so you can see exactly when the strategy was exposed and when it was in cash."

*[Scroll to the trade journal. Filter to **wins**, then **losses**, then back to **all**.]*

> "Every trade is in this audit trail: entry and exit price, shares, transaction costs, P&L, return, holding days, R-multiple, and the deterministic exit reason — stop loss, take profit, or signal exit. You can filter, sort, and export to CSV."

*[Point at the page description / provenance strip.]*

> "Two correctness points I'm most proud of. First, signals are computed at the session's close and filled at the *next* session's open — there is a unit test that mutates all future candles and asserts the score does not change, so lookahead bias is provably absent. Second, cash accounting is exact — a regression test asserts final capital equals initial capital plus the sum of trade P&L. That test caught a bug that had silently drained the account down to one trade in five years."

---

## 2:55 – 3:35 · Robustness (Research page)

*[Navigate to `/research`.]*

> "This is where I try to disprove my own strategy. Four independent checks.
>
> First, factor ablation — leave one factor out, renormalize the rest, and see what changes. Here, Trend Strength is the most influential: removing it shifts return by about minus five point nine percent. That's the model telling you whether a weight is justified — not me defending it."

*[Point at the walk-forward card, drag the train split.]*

> "Walk-forward splits the data into in-sample and out-of-sample. 'Robust' has a definition: out-of-sample return is positive and holds at least half the in-sample return."

*[Scroll to Monte Carlo.]*

> "Monte Carlo resamples trade outcomes with a fixed seed, giving a probability of profit and a fifth-to-ninety-fifth percentile return range. If the edge only exists because three lucky trades happened in a row, this exposes it."

*[Scroll to cost sensitivity.]*

> "And cost sensitivity runs the backtest from zero times to three times NSE transaction costs, so you can see exactly how much friction eats."

---

## 3:35 – 4:05 · Risk management (Risk page)

*[Navigate to `/risk`.]*

> "Risk is where the strategy is actually protected. Position size comes from risk, not conviction — one percent of capital divided by the stop distance, capped at a twenty-five percent allocation. There's a ten percent drawdown circuit breaker that blocks new entries."

*[Drag the **Risk per trade** slider from 1% to 2.5%.]*

> "Every parameter is live. Watch the preview re-run the full backtest as I raise risk per trade — return moves from plus zero point five two percent to plus two point zero eight percent."

*[Scroll to the position sizing calculator.]*

> "The calculator sizes a hypothetical entry, showing shares, allocated capital, stop and target — and the decision gate sequence is documented right here: score, drawdown, sizing, execution."

---

## 4:05 – 4:30 · Engineering & close

*[Open the command palette with `⌘K` / `Ctrl+K`, type "tata", then press Escape. Or navigate to `/dashboard?symbol=INFY`.]*

> "Under the hood: strict TypeScript, ESLint clean, sixty-eight unit tests, and Playwright end-to-end checks at desktop and mobile sizes. Shared links work — this URL opens Infosys directly, and the URL takes priority over saved state. Everything is keyboard accessible, with dark, light and high-contrast themes."

*[Pause on the dashboard decision card.]*

> "TradeSignal answers the three questions a judge should ask of any quant system. What did it decide? Why? Would it survive? Five factors, one informed decision — and you can check every step of it. Thank you."

---

## Timing summary

| Section | Target |
|---|---|
| Opening | 0:20 |
| Dashboard + factors | 1:05 |
| Factor deep dive | 0:25 |
| Backtest | 1:05 |
| Research | 0:40 |
| Risk | 0:30 |
| Engineering + close | 0:25 |
| **Total** | **~4:15** |

---

## Fallback if you run short on time

If you need to land under 3 minutes, cut in this order:
1. Skip the **Factors deep dive** section (0:25 saved).
2. In Research, mention Monte Carlo and cost sensitivity in a single sentence instead of demonstrating both (0:25 saved).
3. In Risk, describe the sliders without dragging the preview (0:15 saved).

**Minimum viable demo:** Landing hook → Dashboard decision + one factor explanation → Backtest metrics + trade journal → Research ablation → Closing line.
