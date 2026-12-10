import { addDays, dayKey, startOfDayUTC } from './dates.ts';

/**
 * Demand forecasting: multiplicative day-of-week seasonality on a linear trend,
 * fitted by ordinary least squares. Small, explainable and fast enough to run
 * for every product on every page load. Intervals are OLS prediction intervals,
 * scaled by the seasonal index, so they widen the further out we project.
 */

export interface ForecastPoint {
  date: string;
  mean: number;
  lower: number;
  upper: number;
}

export interface HistoryPoint {
  date: string;
  actual: number;
}

export interface ForecastModel {
  intercept: number;
  trendPerDay: number;
  /** Seasonal index per UTC weekday, 0 = Sunday. Averages to 1. */
  seasonality: number[];
  sigma: number;
  /** 1 − weighted absolute percentage error of weekly totals on a 14-day holdout. Null when history is too short. */
  backtestAccuracy: number | null;
  observations: number;
}

export interface ForecastResult {
  history: HistoryPoint[];
  forecast: ForecastPoint[];
  model: ForecastModel;
  level: number;
}

const Z: Record<number, number> = { 0.8: 1.2816, 0.9: 1.6449, 0.95: 1.96 };

interface Fit {
  a: number;
  b: number;
  season: number[];
  sigma: number;
  n: number;
  tMean: number;
  sxx: number;
}

function ols(ys: number[]): { a: number; b: number; tMean: number; sxx: number } {
  const n = ys.length;
  const tMean = (n - 1) / 2;
  const yMean = ys.reduce((s, y) => s + y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let t = 0; t < n; t++) {
    sxy += (t - tMean) * (ys[t] - yMean);
    sxx += (t - tMean) ** 2;
  }
  const b = sxx === 0 ? 0 : sxy / sxx;
  return { a: yMean - b * tMean, b, tMean, sxx };
}

function fit(series: number[], startDow: number): Fit {
  const n = series.length;
  const dow = (t: number) => (startDow + t) % 7;

  // 1. Trend on raw data, then seasonal ratios around it.
  const raw = ols(series);
  const sums = Array(7).fill(0);
  const counts = Array(7).fill(0);
  const mean = series.reduce((s, y) => s + y, 0) / n || 1;
  for (let t = 0; t < n; t++) {
    const base = raw.a + raw.b * t;
    sums[dow(t)] += series[t] / (base > 0.05 ? base : mean);
    counts[dow(t)] += 1;
  }
  let season = sums.map((s, i) => (counts[i] ? s / counts[i] : 1));
  const avg = season.reduce((s, v) => s + v, 0) / 7 || 1;
  season = season.map((v) => (Number.isFinite(v) && v > 0 ? v / avg : 1));

  // 2. Trend on the deseasonalised series.
  const deseason = series.map((y, t) => y / season[dow(t)]);
  const { a, b, tMean, sxx } = ols(deseason);

  let sse = 0;
  for (let t = 0; t < n; t++) {
    const yhat = (a + b * t) * season[dow(t)];
    sse += (series[t] - yhat) ** 2;
  }
  const sigma = Math.sqrt(sse / Math.max(1, n - 2));
  return { a, b, season, sigma, n, tMean, sxx };
}

function project(f: Fit, startDow: number, t: number, z: number) {
  const s = f.season[(startDow + t) % 7];
  const mean = Math.max(0, (f.a + f.b * t) * s);
  const se = f.sigma * Math.sqrt(1 + 1 / f.n + (f.sxx ? (t - f.tMean) ** 2 / f.sxx : 0));
  const half = z * se * Math.max(s, 0.5);
  return { mean, lower: Math.max(0, mean - half), upper: mean + half };
}

/**
 * @param series daily demand, oldest first
 * @param start   date of series[0]
 * @param horizon days to forecast after the last observation
 */
export function forecastDemand(
  series: number[],
  start: Date,
  horizon = 28,
  level: 0.8 | 0.9 | 0.95 = 0.8,
): ForecastResult {
  const s0 = startOfDayUTC(start);
  const startDow = s0.getUTCDay();
  const history = series.map((actual, i) => ({ date: dayKey(addDays(s0, i)), actual }));
  if (series.length < 14) {
    return {
      history,
      forecast: [],
      level,
      model: { intercept: 0, trendPerDay: 0, seasonality: Array(7).fill(1), sigma: 0, backtestAccuracy: null, observations: series.length },
    };
  }
  const z = Z[level];
  const f = fit(series, startDow);

  const forecast: ForecastPoint[] = [];
  for (let h = 0; h < horizon; h++) {
    const t = series.length + h;
    const p = project(f, startDow, t, z);
    forecast.push({ date: dayKey(addDays(s0, t)), ...round(p) });
  }

  // Backtest on the last 14 days with a model fitted only on what came before.
  let backtestAccuracy: number | null = null;
  if (series.length >= 42) {
    const train = series.slice(0, -14);
    const test = series.slice(-14);
    const bf = fit(train, startDow);
    // Scored on weekly totals: daily unit counts for a single product are too
    // noisy to be a fair measure, and replenishment decisions are weekly anyway.
    let absErr = 0;
    let total = 0;
    for (let w = 0; w < 2; w++) {
      let actual = 0;
      let predicted = 0;
      for (let i = w * 7; i < w * 7 + 7; i++) {
        actual += test[i];
        predicted += project(bf, startDow, train.length + i, z).mean;
      }
      absErr += Math.abs(actual - predicted);
      total += actual;
    }
    backtestAccuracy = total > 0 ? Math.max(0, 1 - absErr / total) : null;
  }

  return {
    history,
    forecast,
    level,
    model: {
      intercept: f.a,
      trendPerDay: f.b,
      seasonality: f.season,
      sigma: f.sigma,
      backtestAccuracy,
      observations: series.length,
    },
  };
}

function round(p: { mean: number; lower: number; upper: number }) {
  return { mean: +p.mean.toFixed(2), lower: +p.lower.toFixed(2), upper: +p.upper.toFixed(2) };
}

export function sumForecast(points: ForecastPoint[], days: number): number {
  return points.slice(0, days).reduce((s, p) => s + p.mean, 0);
}
