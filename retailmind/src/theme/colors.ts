/**
 * Colour tokens for places that need literal values (Recharts, SVG).
 * Mirrors the @theme block in src/index.css; keep the two in step.
 */
export const color = {
  midnight: '#111827',
  teal: '#123D3A',
  lime: '#C5F36A',
  slate: '#64748B',
  offWhite: '#F8FAFC',
  white: '#FFFFFF',
  line: '#E2E8F0',
  lineStrong: '#CBD5E1',
  previous: '#94A3B8',
  warning: '#B7791F',
  error: '#C24141',
  info: '#3478C7',
} as const;

/**
 * Chart roles. Lime is never a line or text on light surfaces (1.3:1 on white);
 * it appears as a fill behind teal marks, or on dark surfaces.
 */
export const viz = {
  series: color.teal, // the measure the chart is about
  history: color.slate, // observed values when a forecast follows
  previous: color.previous, // comparison period
  band: color.lime, // forecast interval, area wash
  muted: color.lineStrong, // de-emphasised marks
  axis: color.slate,
  grid: color.line,
  cursor: color.midnight,
} as const;
