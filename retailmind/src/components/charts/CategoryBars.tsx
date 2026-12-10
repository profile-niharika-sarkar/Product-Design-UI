import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmt } from '@/domain/format.ts';
import type { CategoryPerformance } from '@/domain/metrics.ts';
import { useAnimationsEnabled } from '@/motion/MotionProvider.tsx';
import { chartMs } from '@/motion/tokens.ts';
import { AXIS, ChartFrame, ChartTooltip, GRID } from './common.tsx';
import { viz } from '@/theme/colors.ts';

/**
 * Category revenue. Single hue (magnitude, not identity); the selected
 * category is emphasised and the rest recede. Click or use the list below to drill in.
 */
export function CategoryBars({
  data,
  selected,
  onSelect,
  height = 280,
}: {
  data: CategoryPerformance[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  height?: number;
}) {
  const animate = useAnimationsEnabled();
  return (
    <div>
      <ChartFrame
        height={height}
        summary={`Revenue by category. ${data.map((c) => `${c.name} ${fmt.currency(c.revenue)}`).join(', ')}.`}
        table={{
          columns: ['Category', 'Revenue', 'Previous period', 'Gross margin'],
          rows: data.map((c) => [c.name, fmt.currency(c.revenue), fmt.currency(c.previousRevenue), fmt.pct(c.revenue ? c.grossProfit / c.revenue : 0)]),
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }} barCategoryGap={6}>
            <CartesianGrid {...GRID} horizontal={false} vertical />
            <XAxis type="number" {...AXIS} tickFormatter={(v: number) => fmt.currencyCompact(v)} />
            <YAxis type="category" dataKey="name" {...AXIS} width={108} tick={{ fill: viz.cursor, fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: viz.cursor, fillOpacity: 0.04 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const c = payload[0].payload as CategoryPerformance;
                const ch = c.previousRevenue ? (c.revenue - c.previousRevenue) / c.previousRevenue : null;
                return (
                  <ChartTooltip
                    title={c.name}
                    rows={[
                      { label: 'Revenue', value: fmt.currency(c.revenue) },
                      { label: 'vs previous', value: ch === null ? '—' : fmt.signedPct(ch) },
                      { label: 'Gross margin', value: fmt.pct(c.revenue ? c.grossProfit / c.revenue : 0) },
                      { label: 'Units', value: fmt.int(c.units) },
                    ]}
                  />
                );
              }}
            />
            <Bar
              dataKey="revenue"
              radius={[0, 4, 4, 0]}
              isAnimationActive={animate}
              animationDuration={chartMs}
              animationEasing="ease-out"
              onClick={(d) => {
                const id = (d as unknown as { payload?: CategoryPerformance })?.payload?.categoryId ?? null;
                onSelect(id === selected ? null : id);
              }}
              className="cursor-pointer"
            >
              {data.map((c) => (
                <Cell
                  key={c.categoryId}
                  fill={!selected || selected === c.categoryId ? viz.series : viz.muted}
                  style={{ transition: 'fill 200ms cubic-bezier(0.22,1,0.36,1)' }}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
        {data.map((c) => (
          <button
            key={c.categoryId}
            onClick={() => onSelect(selected === c.categoryId ? null : c.categoryId)}
            aria-pressed={selected === c.categoryId}
            className="rounded-full border border-line px-2.5 py-1 text-xs font-medium text-muted transition-colors duration-150 hover:border-line-strong hover:text-ink aria-pressed:border-brand aria-pressed:bg-soft aria-pressed:text-brand"
          >
            {c.name}
          </button>
        ))}
      </div>
    </div>
  );
}
