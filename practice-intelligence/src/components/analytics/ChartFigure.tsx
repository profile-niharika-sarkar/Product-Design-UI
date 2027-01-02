import type { ReactNode } from 'react';
import { Disclosure } from '@/components/ui';

interface Series {
  name: string;
  /** A chart token, for example `--color-chart-practice`. */
  color: string;
}

interface ChartFigureProps {
  /** One sentence with the takeaway, for everyone and especially for those who can't see the chart. */
  summary: ReactNode;
  legend?: Series[];
  table: { columns: string[]; rows: (string | number)[][] };
  children: ReactNode;
}

/** Every chart comes with its takeaway, a legend when there are two or more series, and its data as a table. */
export function ChartFigure({ summary, legend, table, children }: ChartFigureProps) {
  return (
    <figure className="grid grid-cols-1 gap-4">
      <figcaption>{summary}</figcaption>
      {legend && (
        <ul className="flex flex-wrap gap-4 text-caption text-muted">
          {legend.map(({ name, color }) => (
            <li key={name} className="flex items-center gap-2">
              <span aria-hidden style={{ background: `var(${color})` }} className="size-2.5 rounded-sm" />
              {name}
            </li>
          ))}
        </ul>
      )}
      {children}
      <Disclosure title="View as a table">
        <div tabIndex={0} role="group" aria-label="Chart data" className="overflow-x-auto">
          <table className="w-full text-left tabular-nums">
            <thead>
              <tr>
                {table.columns.map((column) => (
                  <th key={column} scope="col" className="py-2 pr-4 font-medium text-muted">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map(([head, ...cells]) => (
                <tr key={head} className="border-t border-line">
                  <th scope="row" className="py-2 pr-4 font-medium text-ink">
                    {head}
                  </th>
                  {cells.map((cell, index) => (
                    <td key={index} className="py-2 pr-4 text-ink">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Disclosure>
    </figure>
  );
}
