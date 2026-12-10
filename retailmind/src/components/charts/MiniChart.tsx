import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmt } from '@/domain/format.ts';
import { useAnimationsEnabled } from '@/motion/MotionProvider.tsx';
import { dataMs } from '@/motion/tokens.ts';
import { ChartTooltip } from './common.tsx';
import { viz } from '@/theme/colors.ts';

type Unit = 'currency' | 'units' | 'percent' | 'days';
const format = (u: Unit, v: number) => (u === 'currency' ? fmt.currency(v) : u === 'percent' ? `${v}%` : u === 'days' ? `${fmt.dec1(v)} d` : fmt.int(v));

/** Compact chart preview inside assistant insight cards. */
export function MiniChart({ kind, unit, points }: { kind: 'bar' | 'line'; unit: Unit; points: { label: string; value: number }[] }) {
  const animate = useAnimationsEnabled();
  const tip = (
    <Tooltip
      cursor={{ fill: viz.cursor, fillOpacity: 0.04 }}
      content={({ active, payload }) =>
        active && payload?.length ? <ChartTooltip title={String(payload[0].payload.label)} rows={[{ label: 'Value', value: format(unit, Number(payload[0].value)) }]} /> : null
      }
    />
  );
  return (
    <figure>
      <figcaption className="sr-only">{points.map((p) => `${p.label}: ${format(unit, p.value)}`).join('; ')}</figcaption>
      <div style={{ height: kind === 'bar' ? Math.max(90, points.length * 26) : 120 }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          {kind === 'bar' ? (
            <BarChart data={points} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 0 }} barCategoryGap={4}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="label" width={150} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: viz.cursor }} />
              {tip}
              <Bar dataKey="value" fill={viz.series} radius={[0, 4, 4, 0]} isAnimationActive={animate} animationDuration={dataMs} />
            </BarChart>
          ) : (
            <LineChart data={points} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: viz.axis }} interval="preserveStartEnd" />
              <YAxis hide />
              {tip}
              <Line dataKey="value" stroke={viz.series} strokeWidth={2} dot={false} isAnimationActive={animate} animationDuration={dataMs} />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
