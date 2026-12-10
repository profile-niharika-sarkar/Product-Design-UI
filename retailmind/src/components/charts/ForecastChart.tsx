import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ForecastResult } from '@/domain/forecast.ts';
import { fmt } from '@/domain/format.ts';
import { useAnimationsEnabled } from '@/motion/MotionProvider.tsx';
import { AXIS, ChartFrame, ChartTooltip, GRID, Legend } from './common.tsx';
import { viz } from '@/theme/colors.ts';

interface Row {
  date: string;
  actual?: number;
  mean?: number;
  band?: [number, number];
}

/**
 * Historical demand (solid, observed) vs forecast (dashed, model output) with
 * an 80% prediction interval. The staged reveal is a presentation sequence
 * over a forecast that is already computed; it is not live model work.
 */
export function ForecastChart({ result, historyDays = 56, height = 320 }: { result: ForecastResult; historyDays?: number; height?: number }) {
  const animate = useAnimationsEnabled();
  const hist = result.history.slice(-historyDays);
  const last = hist[hist.length - 1];
  const rows: Row[] = [
    ...hist.map((h) => ({ date: h.date, actual: h.actual })),
    ...result.forecast.map((f) => ({ date: f.date, mean: f.mean, band: [f.lower, f.upper] as [number, number] })),
  ];
  // Join the forecast line to the last observation so the two read as one timeline.
  if (last && rows[hist.length - 1]) rows[hist.length - 1] = { ...rows[hist.length - 1], mean: last.actual, band: [last.actual, last.actual] };
  const pct = Math.round(result.level * 100);
  const fTotal = result.forecast.reduce((s, f) => s + f.mean, 0);
  const tickEvery = Math.max(1, Math.ceil(rows.length / 8));

  return (
    <div>
      <div className="mb-1">
        <Legend
          items={[
            { label: 'Observed demand', color: viz.history },
            { label: 'Forecast', color: viz.series, dashed: true },
            { label: `${pct}% prediction interval`, color: 'rgba(197,243,106,0.7)', area: true },
          ]}
        />
      </div>
      <ChartFrame
        height={height}
        summary={`Daily units: ${hist.length} days observed, then a ${result.forecast.length}-day forecast totalling about ${fmt.int(fTotal)} units, with an ${pct}% prediction interval.`}
        table={{
          columns: ['Date', 'Observed', 'Forecast', `${pct}% low`, `${pct}% high`],
          rows: rows.map((r) => [fmt.shortDate(r.date), r.actual ?? '—', r.actual === undefined && r.mean !== undefined ? fmt.dec1(r.mean) : '—', r.actual === undefined && r.band ? fmt.dec1(r.band[0]) : '—', r.actual === undefined && r.band ? fmt.dec1(r.band[1]) : '—']),
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="date" {...AXIS} interval={tickEvery - 1} tickFormatter={(d: string) => fmt.shortDate(d)} minTickGap={10} />
            <YAxis {...AXIS} width={40} allowDecimals={false} />
            <Tooltip
              cursor={{ stroke: viz.cursor, strokeOpacity: 0.15 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const r = payload[0].payload as Row;
                const isForecast = r.actual === undefined;
                return (
                  <ChartTooltip
                    title={`${fmt.date(String(label))} · ${isForecast ? 'Forecast' : 'Observed'}`}
                    rows={
                      isForecast
                        ? [
                            { label: 'Expected units', value: fmt.dec1(r.mean ?? 0), color: viz.series, dashed: true },
                            { label: `${pct}% range`, value: `${fmt.dec1(r.band?.[0] ?? 0)}–${fmt.dec1(r.band?.[1] ?? 0)}` },
                          ]
                        : [{ label: 'Units sold', value: fmt.int(r.actual ?? 0), color: viz.history }]
                    }
                  />
                );
              }}
            />
            <Area
              dataKey="band"
              stroke="none"
              fill={viz.band}
              fillOpacity={0.55}
              isAnimationActive={animate}
              animationBegin={animate ? 1100 : 0}
              animationDuration={500}
              activeDot={false}
            />
            <Line
              dataKey="actual"
              stroke={viz.history}
              strokeWidth={1.75}
              dot={false}
              activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }}
              connectNulls={false}
              isAnimationActive={animate}
              animationDuration={700}
              animationEasing="ease-out"
            />
            <Line
              dataKey="mean"
              stroke={viz.series}
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2, fill: viz.series }}
              isAnimationActive={animate}
              animationBegin={animate ? 650 : 0}
              animationDuration={600}
              animationEasing="ease-out"
            />
            {/* History ends with yesterday, the last complete day; the forecast starts today. */}
            {result.forecast[0] && <ReferenceLine x={result.forecast[0].date} stroke={viz.axis} strokeDasharray="2 3" label={{ value: 'Today', position: 'insideTopRight', fill: viz.axis, fontSize: 11 }} />}
          </ComposedChart>
        </ResponsiveContainer>
      </ChartFrame>
    </div>
  );
}
