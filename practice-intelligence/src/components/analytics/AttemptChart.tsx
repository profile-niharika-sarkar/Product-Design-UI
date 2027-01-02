import { Bar, CartesianGrid, ComposedChart, LabelList, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts';
import { findChallenge } from '@/data/challenges';
import type { Attempt } from '@/types';
import { plural } from '@/utils/dates';
import { isStill } from '@/utils/motion';

interface Point {
  id: string;
  date: string;
  title: string;
  value: number;
}

interface AttemptChartProps {
  attempts: Attempt[];
  measure: 'score' | 'hints';
  /** Joins the scores with a line. Off while there are too few to speak of a direction. */
  joined: boolean;
  onOpen: (attemptId: string) => void;
}

const names = { score: 'Score of each solved challenge', hints: 'Hints opened in each solved challenge' };
/** Above this many, a number on every bar becomes noise. */
const mostLabels = 12;

/** One mark per solved challenge, oldest first. Selecting one opens its result. */
export default function AttemptChart({ attempts, measure, joined, onOpen }: AttemptChartProps) {
  const axis = { fill: 'var(--color-muted)', fontSize: 12 };
  const colour = 'var(--color-chart-practice)';
  const points = attempts.map(
    (attempt): Point => ({
      id: attempt.id,
      date: new Date(attempt.finishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      title: findChallenge(attempt.challengeId)?.title ?? '',
      value: measure === 'score' ? attempt.score.total : attempt.hintsUsed.length,
    }),
  );
  const most = Math.max(3, ...points.map((point) => point.value));

  const Details = ({ active, payload }: Partial<TooltipContentProps>) => {
    const point = payload?.[0]?.payload as Point | undefined;
    if (!active || !point) return null;
    return (
      <div className="grid max-w-60 gap-1 rounded-md border border-line bg-raised px-3 py-2 shadow-overlay">
        <p className="font-semibold">{point.title}</p>
        <p className="text-caption text-muted">
          {point.date}, <span className="text-ink">{measure === 'score' ? `${point.value} out of 100` : point.value === 0 ? 'no hints' : plural(point.value, 'hint')}</span>
        </p>
      </div>
    );
  };

  return (
    <div className="h-56 [&_.recharts-wrapper]:cursor-pointer!" aria-label={names[measure]} role="group">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={points}
          title={names[measure]}
          margin={{ top: 20, right: 8, bottom: 0, left: -24 }}
          onClick={({ activeLabel }) => activeLabel !== undefined && onOpen(String(activeLabel))}
        >
          <CartesianGrid vertical={false} stroke="var(--color-line)" />
          <XAxis
            dataKey="id"
            tickFormatter={(id: string) => points.find((point) => point.id === id)?.date ?? ''}
            minTickGap={12}
            padding={measure === 'score' ? { left: 16, right: 16 } : undefined}
            tick={axis}
            tickLine={false}
            axisLine={{ stroke: 'var(--color-control)' }}
          />
          <YAxis
            tick={axis}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            domain={measure === 'score' ? [0, 100] : [0, most]}
            ticks={measure === 'score' ? [0, 50, 100] : undefined}
            tickCount={Math.min(most, 4) + 1}
          />
          <Tooltip content={Details} cursor={{ fill: 'var(--color-raised)', stroke: 'var(--color-control)' }} isAnimationActive={false} />
          {measure === 'score' ? (
            <Line
              dataKey="value"
              type="linear"
              stroke={joined ? colour : 'none'}
              strokeWidth={2}
              dot={{ r: 5, fill: colour, stroke: 'var(--color-card)', strokeWidth: 2 }}
              activeDot={{ r: 7, fill: colour, stroke: 'var(--color-card)', strokeWidth: 2 }}
              isAnimationActive={!isStill()}
            />
          ) : (
            // A challenge solved without hints still gets a mark, or it would look like missing data.
            <Bar dataKey="value" fill={colour} maxBarSize={24} minPointSize={2} radius={[4, 4, 0, 0]} isAnimationActive={!isStill()}>
              {points.length <= mostLabels && <LabelList dataKey="value" position="top" fill="var(--color-ink)" fontSize={12} />}
            </Bar>
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
