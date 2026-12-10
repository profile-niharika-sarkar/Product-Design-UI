import { Area, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmt } from '@/domain/format.ts';
import type { DailyPoint } from '@/domain/metrics.ts';
import { useAnimationsEnabled } from '@/motion/MotionProvider.tsx';
import { chartMs } from '@/motion/tokens.ts';
import { AXIS, ChartFrame, ChartTooltip, GRID, Legend } from './common.tsx';

export function RevenueChart({ data, metric = 'revenue', height = 280 }: { data: DailyPoint[]; metric?: 'revenue' | 'grossProfit'; height?: number }) {
  const animate = useAnimationsEnabled();
  const total = data.reduce((s, d) => s + d[metric], 0);
  const prevTotal = data.reduce((s, d) => s + d.previous, 0);
  const label = metric === 'revenue' ? 'Revenue' : 'Gross profit';
  const showPrevious = metric === 'revenue';
  const tickEvery = Math.max(1, Math.ceil(data.length / 7));
  return (
    <div>
      <div className="mb-1">
        <Legend
          items={[
            { label: `${label}, this period`, color: '#176B52' },
            ...(showPrevious ? [{ label: 'Previous period', color: '#A3AEA8', dashed: true }] : []),
          ]}
        />
      </div>
      <ChartFrame
        height={height}
        summary={`${label} by day over ${data.length} days, totalling ${fmt.currency(total)}${showPrevious ? ` against ${fmt.currency(prevTotal)} in the previous period` : ''}.`}
        table={{
          columns: ['Date', label, ...(showPrevious ? ['Previous period'] : [])],
          rows: data.map((d) => [fmt.shortDate(d.date), fmt.currencyExact(d[metric]), ...(showPrevious ? [fmt.currencyExact(d.previous)] : [])]),
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="rev-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#52B788" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#52B788" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid {...GRID} />
            <XAxis
              dataKey="date"
              {...AXIS}
              interval={tickEvery - 1}
              tickFormatter={(d: string) => fmt.shortDate(d)}
              minTickGap={12}
            />
            <YAxis {...AXIS} width={56} tickFormatter={(v: number) => fmt.currencyCompact(v)} />
            <Tooltip
              cursor={{ stroke: '#14231F', strokeOpacity: 0.15, strokeWidth: 1 }}
              content={({ active, payload, label: l }) =>
                active && payload?.length ? (
                  <ChartTooltip
                    title={fmt.date(String(l))}
                    rows={[
                      { label, value: fmt.currencyExact(Number(payload[0].payload[metric])), color: '#176B52' },
                      ...(showPrevious ? [{ label: 'Previous period', value: fmt.currencyExact(Number(payload[0].payload.previous)), color: '#A3AEA8', dashed: true }] : []),
                      { label: 'Orders', value: fmt.int(Number(payload[0].payload.orders)) },
                    ]}
                  />
                ) : null
              }
            />
            {showPrevious && (
              <Line
                type="monotone"
                dataKey="previous"
                stroke="#A3AEA8"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
                activeDot={false}
                isAnimationActive={animate}
                animationDuration={chartMs}
                animationEasing="ease-out"
              />
            )}
            <Area
              type="monotone"
              dataKey={metric}
              stroke="#176B52"
              strokeWidth={2}
              fill="url(#rev-fill)"
              activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2, fill: '#176B52' }}
              isAnimationActive={animate}
              animationDuration={chartMs}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartFrame>
    </div>
  );
}
