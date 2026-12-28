import { OHLCV } from '../types/market';
import {
  calculateATR,
  calculateEMA,
  calculateMACD,
  calculateRSI,
  calculateSMA,
} from '../market/indicators';

/**
 * Precomputed factor score series.
 *
 * The per-bar factor helpers in this folder recompute their indicator inputs
 * from the start of the series on every call (`candles.slice(0, index + 1)`),
 * which is O(n) per bar and therefore O(n²) for a full backtest. The Research
 * page runs 13 backtests at once, so that quadratic cost made the tab crawl.
 *
 * This module computes every indicator once, in a single linear pass, and
 * produces the exact same 0–100 scores using the identical scoring rules. The
 * backtest engine consumes these arrays directly, turning each backtest into
 * O(n) work while keeping results byte-for-byte identical to the per-bar
 * helpers (which remain the reference implementation used by the UI and tests).
 */
export interface FactorSeries {
  trend: number[];
  momentum: number[];
  volume: number[];
  volatility: number[];
  breakout: number[];
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function rollingMax(values: number[], window: number): number[] {
  const out: number[] = new Array(values.length).fill(NaN);
  for (let i = 0; i < values.length; i++) {
    if (i < window) continue;
    let max = -Infinity;
    for (let j = i - window; j < i; j++) {
      if (values[j] > max) max = values[j];
    }
    out[i] = max;
  }
  return out;
}

export function computeFactorSeries(candles: OHLCV[]): FactorSeries {
  const n = candles.length;
  const closes = new Array<number>(n);
  const volumes = new Array<number>(n);
  const highs = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    closes[i] = candles[i].close;
    volumes[i] = candles[i].volume;
    highs[i] = candles[i].high;
  }

  const ema20 = calculateEMA(closes, 20);
  const ema50 = calculateEMA(closes, 50);
  const sma200 = calculateSMA(closes, 200);
  const rsi = calculateRSI(closes, 14);
  const macdHist = calculateMACD(closes, 12, 26, 9).histogram;
  const avgVolumes = calculateSMA(volumes, 20);
  const atrs = calculateATR(candles, 14);
  const resistance = rollingMax(highs, 20);

  const trend = new Array<number>(n);
  const momentum = new Array<number>(n);
  const volume = new Array<number>(n);
  const volatility = new Array<number>(n);
  const breakout = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    const close = closes[i];

    // Trend Strength ---------------------------------------------------------
    if (i < 200) {
      trend[i] = 50;
    } else {
      let score = 50;
      score += close > sma200[i] ? 20 : -20;
      score += ema20[i] > ema50[i] ? 20 : -20;
      score += close > ema20[i] ? 10 : -10;
      trend[i] = clampScore(score);
    }

    // Momentum ---------------------------------------------------------------
    if (i < 35) {
      momentum[i] = 50;
    } else {
      let score = 50;
      const r = rsi[i];
      if (r >= 55 && r <= 75) score += 25;
      else if (r > 75) score += 10;
      else if (r < 45) score -= 25;
      score += macdHist[i] > 0 ? 25 : -25;
      momentum[i] = clampScore(score);
    }

    // Volume Confirmation ----------------------------------------------------
    if (i < 20) {
      volume[i] = 50;
    } else {
      let score = 50;
      const avgVol = avgVolumes[i];
      const rvol = avgVol > 0 ? volumes[i] / avgVol : 1;
      const isUpDay = close > closes[i - 1];
      if (rvol >= 1.5 && isUpDay) score += 40;
      else if (rvol >= 1.2 && isUpDay) score += 25;
      else if (rvol >= 1.5 && !isUpDay) score -= 30;
      else if (isUpDay) score += 15;
      else score -= 10;
      volume[i] = clampScore(score);
    }

    // Volatility & Risk ------------------------------------------------------
    if (i < 14) {
      volatility[i] = 50;
    } else {
      let score = 50;
      const atr = atrs[i];
      const atrPct = close > 0 ? (atr / close) * 100 : 0;
      if (atrPct >= 1.5 && atrPct <= 3.5) score += 30;
      else if (atrPct > 3.5 && atrPct <= 6.0) score += 10;
      else if (atrPct > 6.0) score -= 30;
      else score -= 15;
      volatility[i] = clampScore(score);
    }

    // Breakout Quality -------------------------------------------------------
    if (i < 20) {
      breakout[i] = 50;
    } else {
      let score = 50;
      const res = resistance[i];
      const candle = candles[i];
      const range = candle.high - candle.low;
      const closingStrength = range === 0 ? 0.5 : (candle.close - candle.low) / range;
      const isBreakout = candle.close > res;
      if (isBreakout) {
        score += 30;
        const dist = ((candle.close - res) / res) * 100;
        score += dist <= 2.5 ? 10 : -5;
      } else {
        score -= 20;
      }
      if (closingStrength >= 0.75) score += 20;
      else if (closingStrength <= 0.35) score -= 15;
      breakout[i] = clampScore(score);
    }
  }

  return { trend, momentum, volume, volatility, breakout };
}
