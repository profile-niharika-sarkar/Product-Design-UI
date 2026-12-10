import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { STOCK_STATUS_LABELS, STOCK_STATUS_ORDER, type StockStatus } from '@/domain/inventory.ts';
import { fmt } from '@/domain/format.ts';
import { useAnimationsEnabled } from '@/motion/MotionProvider.tsx';
import { chartMs } from '@/motion/tokens.ts';
import { ChartFrame } from './common.tsx';
import { StockStatusIcon } from '@/features/inventory/StockBadge.tsx';
import { color } from '@/theme/colors.ts';

export const STOCK_COLORS: Record<StockStatus, string> = {
  healthy: '#2A9D8F',
  low: color.warning,
  overstock: color.info,
  out: color.error,
};

export interface DonutSlice {
  status: StockStatus;
  count: number;
  value: number;
}

/** Stock health distribution. Status colours always ship with labels and icons. */
export function StockDonut({ data, onSelect, selected }: { data: DonutSlice[]; onSelect?: (s: StockStatus | null) => void; selected?: StockStatus | null }) {
  const animate = useAnimationsEnabled();
  const [hover, setHover] = useState<number | null>(null);
  const ordered = STOCK_STATUS_ORDER.map((s) => data.find((d) => d.status === s) ?? { status: s, count: 0, value: 0 });
  const total = ordered.reduce((s, d) => s + d.count, 0);
  const focus = hover !== null ? ordered[hover] : selected ? ordered.find((d) => d.status === selected) : null;
  return (
    <div className="@container"><div className="grid items-center gap-4 @md:grid-cols-[170px_1fr]">
      <ChartFrame
        height={180}
        summary={`Stock health across ${total} products: ${ordered.map((d) => `${d.count} ${STOCK_STATUS_LABELS[d.status].toLowerCase()}`).join(', ')}.`}
        table={{ columns: ['Status', 'Products', 'Value at cost'], rows: ordered.map((d) => [STOCK_STATUS_LABELS[d.status], d.count, fmt.currency(d.value)]) }}
      >
        <div className="relative h-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={ordered}
                dataKey="count"
                nameKey="status"
                innerRadius={56}
                outerRadius={78}
                paddingAngle={2}
                stroke="#fff"
                strokeWidth={2}
                startAngle={90}
                endAngle={-270}
                onMouseEnter={(_, i) => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={(_, i) => onSelect?.(selected === ordered[i].status ? null : ordered[i].status)}
                isAnimationActive={animate}
                animationDuration={chartMs}
                animationEasing="ease-out"
                className="cursor-pointer outline-none"
              >
                {ordered.map((d) => (
                  <Cell
                    key={d.status}
                    fill={STOCK_COLORS[d.status]}
                    fillOpacity={!focus || focus.status === d.status ? 1 : 0.3}
                    style={{ transition: 'fill-opacity 200ms cubic-bezier(0.22,1,0.36,1)' }}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="num text-2xl font-medium">{focus ? focus.count : total}</p>
              <p className="text-[11px] text-muted">{focus ? STOCK_STATUS_LABELS[focus.status] : 'Products'}</p>
            </div>
          </div>
        </div>
      </ChartFrame>
      <ul className="flex flex-col gap-1" aria-label="Stock health legend">
        {ordered.map((d, i) => (
          <li key={d.status}>
            <button
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onClick={() => onSelect?.(selected === d.status ? null : d.status)}
              aria-pressed={selected === d.status}
              className="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-2 py-1.5 text-left text-[13px] transition-colors duration-150 hover:bg-canvas aria-pressed:bg-soft"
            >
              <span className="size-2.5 shrink-0 rounded-sm" style={{ background: STOCK_COLORS[d.status] }} aria-hidden />
              <StockStatusIcon status={d.status} className="size-3.5 text-muted" />
              <span className="flex-1 text-ink">{STOCK_STATUS_LABELS[d.status]}</span>
              <span className="num text-ink">{d.count}</span>
              <span className="num w-14 text-right text-muted">{fmt.currencyCompact(d.value)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div></div>
  );
}
