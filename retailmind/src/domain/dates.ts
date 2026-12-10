// Day arithmetic in UTC so bucketing never shifts with the viewer's timezone.

export const DAY_MS = 86_400_000;

export function startOfDayUTC(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * DAY_MS);
}

export function dayKey(d: Date | string): string {
  const date = typeof d === 'string' ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function daysBetween(a: Date, b: Date): number {
  return Math.round((startOfDayUTC(b).getTime() - startOfDayUTC(a).getTime()) / DAY_MS);
}

/** Inclusive list of day keys from start for `days` days. */
export function dayRange(start: Date, days: number): string[] {
  const s = startOfDayUTC(start);
  return Array.from({ length: days }, (_, i) => dayKey(addDays(s, i)));
}

export type RangePreset = '7d' | '30d' | '90d';

export const RANGE_DAYS: Record<RangePreset, number> = { '7d': 7, '30d': 30, '90d': 90 };

export const RANGE_LABELS: Record<RangePreset, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
};

export interface Period {
  start: Date; // inclusive, start of day
  end: Date; // exclusive
  days: number;
}

/**
 * Periods cover complete UTC days and end at the start of today, so a
 * half-finished today is never compared against a full previous day.
 */
export function periodFor(preset: RangePreset, now: Date): { current: Period; previous: Period } {
  const days = RANGE_DAYS[preset];
  const end = startOfDayUTC(now);
  const start = addDays(end, -days);
  return {
    current: { start, end, days },
    previous: { start: addDays(start, -days), end: start, days },
  };
}

export function inPeriod(iso: string, p: Period): boolean {
  const t = new Date(iso).getTime();
  return t >= p.start.getTime() && t < p.end.getTime();
}
