import { forecastDemand } from './forecast.ts';

const start = new Date(Date.UTC(2026, 0, 4)); // a Sunday

describe('forecastDemand', () => {
  it('recovers a linear trend with weekly seasonality', () => {
    const season = [1.3, 0.8, 0.8, 0.9, 1.0, 1.1, 1.1];
    const series = Array.from({ length: 112 }, (_, t) => (20 + 0.1 * t) * season[t % 7]);
    const r = forecastDemand(series, start, 14);
    expect(r.forecast).toHaveLength(14);
    expect(r.model.trendPerDay).toBeCloseTo(0.1, 1);
    // Perfect data: tight intervals and near-perfect backtest.
    expect(r.model.backtestAccuracy!).toBeGreaterThan(0.97);
    const t = 112;
    expect(r.forecast[0].mean).toBeCloseTo((20 + 0.1 * t) * season[t % 7], 0);
  });

  it('widens the interval with horizon and never goes below zero', () => {
    const series = Array.from({ length: 90 }, (_, t) => 5 + ((t * 7919) % 5) - 2);
    const r = forecastDemand(series, start, 30);
    // Same weekday four weeks apart, so the seasonal scale is equal.
    const width = (i: number) => r.forecast[i].upper - r.forecast[i].mean;
    expect(width(28)).toBeGreaterThan(width(0));
    r.forecast.forEach((p) => {
      expect(p.lower).toBeGreaterThanOrEqual(0);
      expect(p.lower).toBeLessThanOrEqual(p.mean);
      expect(p.upper).toBeGreaterThanOrEqual(p.mean);
    });
  });

  it('returns no forecast for very short history', () => {
    expect(forecastDemand([1, 2, 3], start).forecast).toEqual([]);
  });
});
