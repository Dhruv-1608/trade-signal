# Engineering Decision Log — TradeSignal

> **How this was built.** TradeSignal was developed with an AI coding assistant used as a fast pair —
> but the architecture, the factor model, the trading constraints and every accept/reject decision
> were driven by a human spec. This log records the reasoning, the disagreements and the
> verification loop, not just a feature list.

The working rule for the whole project:

> **If the AI can't prove it with a test or reproduce it deterministically, it doesn't ship.**

---

## 1. The brief I wrote before touching code

Before any scaffold existed, I fixed the non-negotiables. These constraints are what make the
project defensible in front of a judge:

- **No ML, no LLM, no black box.** Every number in the UI must be derivable by hand from the OHLCV
  candles. If I can't explain a score on a whiteboard, it gets cut.
- **Deterministic by construction.** Same symbol + same weights + same config ⇒ same output, every
  time. No randomness, no time-dependent behaviour in the engine.
- **No lookahead.** A signal produced at close may only be filled at the next session's open.
- **Risk is a gate, not a suggestion.** A BUY is impossible unless position sizing and drawdown
  checks pass.
- **The UI is evidence, not decoration.** Every chart, table and card has to answer "why did the
  model do that?".

That last point reframed the product: it is an **audit console** for a decision engine, not a
dashboard that happens to show numbers.

---

## 2. Designing the five factors (and rejecting the alternatives)

I started from the question "what do I need to know before risking capital?" and worked backwards
to five orthogonal signals. The order of importance is the weight:

| Weight | Factor | Why this rank |
|---|---|---|
| 25% | **Trend** | The regime filter. Trading against the 200-day trend is the fastest way to lose money, so it is both the largest weight and the first veto. |
| 20% | **Momentum** | Confirms the move is accelerating, not stalling. RSI and the MACD histogram catch different parts of the same story. |
| 20% | **Volume** | A breakout on low volume is how traps are built. Participation has to confirm price. |
| 20% | **Breakout quality** | Rewards entries near a clean resistance break with a strong close — where the reward-to-risk ratio actually improves. |
| 15% | **Volatility & risk** | Deliberately the *smallest* weight because it is a veto on poor conditions, not a reason to buy. Making it larger rewards dead, low-volatility names. |

**Things I rejected along the way:**

- **A single "composite indicator" (e.g. a magic RSI+MACD blend).** Rejected — it collapses the
  reasoning into one opaque number, which is exactly what this project is against.
- **Machine-learned weights.** Rejected — with this little data, any fitted weight is curve-fit.
  Instead I chose weights from first principles and then *proved* sensitivity with leave-one-out
  ablation on the Research page.
- **Sentiment or news features.** Rejected — not reproducible from candles, not auditable, and it
  would break the "same input ⇒ same output" guarantee.
- **Volatility as a directional signal.** Rejected — volatility tells you about *conditions*, not
  *direction*. Treating it as a directional vote would have been double-counting momentum.

Each factor's scoring is **additive from a neutral base of 50 points**, clamped to 0–100, and the
factor function returns an itemized `details` string plus the raw indicator metrics. That structure
was a deliberate contract: the UI never has to guess why a factor scored 40, because the factor
tells you its own arithmetic.

---

## 3. The decision engine and thresholds

The state machine is binary — `FLAT` ↔ `LONG` — and intentionally boring. No pyramiding, no
re-entry rules, no leverage. Boring is auditable.

- **70 / 45 thresholds.** The BUY threshold is high on purpose: a 70 requires most factors to agree,
  which is what produces a readable explanation ("Trend and Momentum agree; volume is neutral").
  A 60 threshold produces more trades and worse reasoning. The gap between 70 and 45 gives the
  `LONG` state room to breathe without whipsawing on a single soft day.
- **Thresholds are configurable from the Risk page**, with live backtest preview, so a judge can
  ask "what happens at 60/40?" and watch the trade count change. That was an explicit goal: expose
  the sensitivity instead of defending a magic number.

**A design decision worth calling out:** the exit is *not* "score < 45 on the same day". It requires
`exitConfirmDays` consecutive failing sessions (default 3) and `minHoldingDays` (default 3). I added
this after seeing the early backtest exit on one-day score noise and churn the account — average
holding went from ~1.9 days to ~10 days. Filtering noise is not curve-fitting; it is correcting a
known failure mode of threshold strategies.

---

## 4. The bug that proved the value of the test suite

During the first real backtest, the engine made **one trade in five years**. I could have (and
initially did) assume the threshold was too strict. Instead I traced the accounting and found the
engine was **double-counting the position on exit**: `capital` is the cash balance, debited by the
full cost basis at entry, but the exit credited only the trade's P&L instead of the net sale
proceeds. Every round trip silently drained the account until the sizer could not afford a share.

That is a classic, catastrophic bug that a UI-only review would never catch. I added a regression
test that asserts **final capital = initial capital + Σ trade P&L**, plus cash-conservation across a
single trade. Trade counts went from 1 → 26–86 on five years of NSE data.

The same discipline caught two more:

- **Lookahead bias:** signals were computed at close but filled at the *same* session's open. Fixed
  by queueing orders from one bar to the next and filling at the next open. A test mutates all
  future candles and asserts the composite score does not move.
- **Persisted state clobbering shared URLs:** opening `/dashboard?symbol=INFY` silently reverted to
  the localStorage symbol. Fixed by making the URL authoritative on load and moving URL writes into
  explicit user actions, not a reactive effect (React 18 StrictMode's double-invoked effects had
  defeated the first attempt at a one-shot guard — the fix was to remove the effect entirely).

None of these were visible in a screenshot. They were found by using the product the way a judge
would and then writing the failing test first.

---

## 5. Backtest design: what makes it honest

- **Event-driven, chronological, one pass.** No vectorised look-ahead shortcuts.
- **Next-open fills, realistic costs.** Brokerage, STT, exchange turnover, GST, stamp duty, plus
  configurable slippage. A cost multiplier drives the 0×–3× sensitivity curve on the Research page.
- **Equity marked to market every session**, with the benchmark marked on the same dates so
  alpha/beta are measured against a fair passive alternative.
- **Metrics from the equity curve, never hard-coded.** Sharpe, Sortino, Calmar are computed from
  daily returns with 252 trading days and zero risk-free rate.
- **Four independent robustness checks:**
  - leave-one-out ablation with renormalized weights
  - walk-forward in-sample / out-of-sample split
  - Monte Carlo trade resampling with a deterministic seed
  - transaction-cost sensitivity

The Monte Carlo test is the one I trust most to keep me honest: it resamples realised trades and
tells you the probability of profit and the 5th-percentile return. If a strategy only looks good
because three lucky trades happened in a row, the bootstrap exposes it.

**Deliberate limitation, stated openly:** this is a single-instrument simulator, not a
portfolio-level allocator across the universe. The universe scan ranks symbols so a human can
allocate; the engine backtests one name at a time so the audit trail stays simple enough to verify.
Pretending otherwise would have been dishonest.

---

## 6. How I worked with the AI assistant

I treated the assistant as a fast implementer and a knowledgeable reviewer, not as an authority.
The loop that worked:

1. **I specify the invariant first.** E.g. "signals at close, fill next open; final capital equals
   initial + Σ P&L". The spec is the source of truth, not the generated code.
2. **The assistant proposes an implementation.**
3. **I verify with a test, a deterministic assertion, or by driving the real app with Playwright.**
4. **If it fails, the test is kept.** The test is the artefact that matters.

Examples of instructions the assistant followed that materially changed the quality:

- "Every factor must return an explanation string and its raw metrics — the UI should never
  compute a score's meaning itself."
- "Write the lookahead audit as a test that mutates future candles and asserts no change."
- "Refactor `capital` to be the cash balance, and test cash conservation across one round trip."
- "The UI must not feel AI-generated: no glows, no gradient text, serif headings, hairline borders,
  a warm ink/ivory palette with one muted brass accent."
- "Add a scroll-reveal system that renders visible by default — no element may ever stay hidden if
  JS fails or the user jumps past a section."
- "Drive every page at 1440px and 390px with Playwright and check `scrollWidth === clientWidth`."

Those are design and correctness decisions; the assistant's value was translating them into code
quickly and then re-verifying. The direction — and the rejections — were mine.

---

## 7. Verification: I don't trust "it compiles"

- **68 Vitest tests** covering scoring, decisions, risk, costs, metrics, engine accounting,
  next-open execution, exit confirmation, threshold behaviour, lookahead bias, synthetic candle
  determinism, Yahoo parsing, universe validation, search and theme config.
- **Playwright end-to-end passes** at desktop (1440×900) and mobile (390×844):
  - deep-link `?symbol=INFY` loads Infosys and its score
  - dragging the risk slider recomputes the live backtest preview (+0.52% → +2.08%)
  - dragging a factor weight recomputes the composite score live (31 → 46)
  - scan filter narrows 15 rows to 1 for "tata"
  - command palette opens, traps focus and closes on Escape
  - mobile drawer opens with staggered links; no horizontal page overflow on any route
  - scroll-reveal elements end at `opacity: 1`, zero hidden
- **`tsc --noEmit` clean, `next lint` zero warnings, `npm run build` green.**

The Playwright loop caught real defects the compiler could not: the URL symbol bug, a missing
favicon 404, and reveal elements that stayed hidden when a section was scrolled past.

---

## 8. What I'd do next (and what I deliberately didn't do)

- **Out of scope on purpose:** multi-asset portfolio construction, live order execution, intraday
  data, short selling, options. Each would add surface area without strengthening the core claim.
- **Next, if there were more time:** walk-forward *optimisation* of the weights (rather than a
  single split) to quantify how much the 25/20/20/15/20 prior matters; a true NIFTY-50 benchmark
  series per symbol instead of buy-and-hold; a small persisted backtest cache keyed by symbol,
  weights and config.

---

## 9. One-paragraph summary for the writeup

> TradeSignal is a deterministic five-factor decision engine and event-driven backtester for NSE
> equities. The five factors — Trend, Momentum, Volume, Volatility & Risk, and Breakout Quality —
> are transparent, additive 0–100 scores whose weights were chosen from first principles and are
> validated by leave-one-out ablation rather than fitted. A configurable 70/45 threshold engine
> with a risk gate (1% risk per trade, 25% allocation cap, 10% drawdown circuit breaker, ATR stops
> and targets) turns the composite score into an auditable BUY / STAY OUT / SELL decision. The
> backtest fills at the next session's open to eliminate lookahead, models realistic NSE costs, and
> is stress-tested by walk-forward analysis, seeded Monte Carlo resampling and cost sensitivity.
> 68 tests — including a cash-conservation test and a lookahead audit — guard the invariants, and
> every page was verified end-to-end at desktop and mobile sizes.
