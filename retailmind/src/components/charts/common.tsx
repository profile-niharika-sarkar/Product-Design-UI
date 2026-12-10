import { Table2 } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn.ts';
import { viz } from '@/theme/colors.ts';

export const AXIS = { stroke: viz.axis, fontSize: 11, tickLine: false, axisLine: false } as const;
export const GRID = { stroke: viz.grid, strokeDasharray: '0', vertical: false } as const;

export function ChartTooltip({
  title,
  rows,
}: {
  title: ReactNode;
  rows: { label: string; value: string; color?: string; dashed?: boolean }[];
}) {
  return (
    <div className="min-w-44 rounded-[var(--radius-md)] border border-line bg-surface px-3 py-2.5 shadow-[var(--shadow-overlay)]">
      <p className="mb-1.5 text-xs font-medium text-muted">{title}</p>
      <ul className="flex flex-col gap-1">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-4 text-[13px]">
            <span className="flex items-center gap-2 text-ink/80">
              {r.color && (
                <span
                  className="inline-block h-0.5 w-3 rounded-full"
                  style={r.dashed ? { backgroundImage: `linear-gradient(90deg, ${r.color} 50%, transparent 50%)`, backgroundSize: '4px 2px' } : { background: r.color }}
                  aria-hidden
                />
              )}
              {r.label}
            </span>
            <span className="num font-medium text-ink">{r.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string; dashed?: boolean; area?: boolean }[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          {i.area ? (
            <span className="inline-block h-2.5 w-3.5 rounded-sm" style={{ background: i.color }} aria-hidden />
          ) : (
            <span
              className="inline-block h-0.5 w-4 rounded-full"
              style={i.dashed ? { backgroundImage: `linear-gradient(90deg, ${i.color} 55%, transparent 55%)`, backgroundSize: '5px 2px' } : { background: i.color }}
              aria-hidden
            />
          )}
          {i.label}
        </li>
      ))}
    </ul>
  );
}

/**
 * Accessible chart frame: a text summary for screen readers (and as caption),
 * plus a toggle to show the same data as a table.
 */
export function ChartFrame({
  summary,
  table,
  children,
  className,
  height = 280,
}: {
  summary: string;
  table: { columns: string[]; rows: (string | number)[][] };
  children: ReactNode;
  className?: string;
  height?: number;
}) {
  const [showTable, setShowTable] = useState(false);
  const id = useId();
  return (
    <figure className={cn('relative', className)} aria-describedby={`${id}-sum`}>
      <figcaption id={`${id}-sum`} className="sr-only">
        {summary}
      </figcaption>
      <div className="mb-2 flex justify-end">
        <button
          onClick={() => setShowTable((s) => !s)}
          aria-pressed={showTable}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted transition-colors hover:bg-ink/5 hover:text-ink"
        >
          <Table2 className="size-3.5" aria-hidden />
          {showTable ? 'Show chart' : 'Show table'}
        </button>
      </div>
      {showTable ? (
        <div className="scrollbar-thin overflow-auto rounded-[var(--radius-md)] border border-line" style={{ maxHeight: height }}>
          <table className="w-full text-left text-[13px]">
            <thead className="sticky top-0 bg-canvas text-xs text-muted">
              <tr>
                {table.columns.map((c) => (
                  <th key={c} scope="col" className="px-3 py-2 font-medium">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i} className="border-t border-line">
                  {r.map((v, j) => (
                    <td key={j} className={cn('px-3 py-1.5', j > 0 && 'num')}>
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ height }} aria-hidden>
          {children}
        </div>
      )}
    </figure>
  );
}
