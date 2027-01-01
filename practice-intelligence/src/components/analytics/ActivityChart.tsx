import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts';
import type { DayActivity } from '@/services/progress';
import { duration } from '@/utils/dates';

const series = {
  practice: { name: 'Practice', color: 'var(--color-chart-practice)' },
  lessons: { name: 'Lessons', color: 'var(--color-chart-lessons)' },
} as const;

const weekday = (date: Date) => date.toLocaleDateString('en-GB', { weekday: 'short' });
const fullDay = (date: Date) => date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });

interface SegmentProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  payload?: DayActivity;
}

/** Only the top of a stack is rounded, and stacked segments are separated by 2px of background. */
function Segment({ x = 0, y = 0, width = 0, height = 0, fill, payload, stack }: SegmentProps & { stack: 'top' | 'bottom' }) {
  if (height <= 0 || !payload) return null;
  const covered = stack === 'bottom' && payload.lessons > 0;
  const top = covered ? y + 2 : y;
  const size = Math.max(y + height - top, 1);
  const r = covered ? 0 : Math.min(4, size);
  return (
    <path
      fill={fill}
      d={`M${x},${top + size}V${top + r}q0,${-r} ${r},${-r}H${x + width - r}q${r},0 ${r},${r}V${top + size}Z`}
    />
  );
}

function DayTooltip({ active, payload }: Partial<TooltipContentProps>) {
  const day = payload?.[0]?.payload as DayActivity | undefined;
  if (!active || !day) return null;
  return (
    <div className="grid gap-1 rounded-md border border-line bg-raised px-3 py-2 shadow-overlay">
      <p className="font-semibold">{fullDay(day.date)}</p>
      {(['lessons', 'practice'] as const).map((key) => (
        <p key={key} className="flex items-center gap-2 text-caption text-muted">
          <span aria-hidden style={{ background: series[key].color }} className="size-2.5 rounded-sm" />
          {series[key].name}
          <span className="ml-auto pl-4 text-ink tabular-nums">{duration(day[key])}</span>
        </p>
      ))}
    </div>
  );
}

export default function ActivityChart({ days }: { days: DayActivity[] }) {
  const axis = { fill: 'var(--color-muted)', fontSize: 12 };
  return (
    <div className="h-56" aria-label="Minutes of activity per day" role="group">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={days} margin={{ top: 8, right: 0, bottom: 0, left: -16 }} title="Minutes of activity per day">
          <CartesianGrid vertical={false} stroke="var(--color-line)" />
          <XAxis dataKey={(day: DayActivity) => weekday(day.date)} tick={axis} tickLine={false} axisLine={{ stroke: 'var(--color-control)' }} />
          <YAxis
            tick={axis}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            domain={[0, (max: number) => Math.max(20, Math.ceil(max / 10) * 10)]}
            tickCount={3}
            unit="m"
          />
          <Tooltip content={DayTooltip} cursor={{ fill: 'var(--color-raised)', stroke: 'none' }} isAnimationActive={false} />
          <Bar dataKey="practice" stackId="day" maxBarSize={24} fill={series.practice.color} isAnimationActive={false} shape={<Segment stack="bottom" />} />
          <Bar dataKey="lessons" stackId="day" maxBarSize={24} fill={series.lessons.color} isAnimationActive={false} shape={<Segment stack="top" />} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
