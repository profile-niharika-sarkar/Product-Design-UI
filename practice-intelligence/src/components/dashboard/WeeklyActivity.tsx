import { lazy, Suspense } from 'react';
import { ChartFigure } from '@/components/analytics/ChartFigure';
import { ButtonLink, Card, Skeleton } from '@/components/ui';
import { activityBuckets } from '@/services/analytics';
import { activityByDay, totalMinutes } from '@/services/progress';
import type { LearnerState } from '@/types';
import { duration } from '@/utils/dates';

const ActivityChart = lazy(() => import('@/components/analytics/ActivityChart'));

export function WeeklyActivity({ state, now }: { state: LearnerState; now: Date }) {
  const days = activityByDay(state.events, now, 7);
  const buckets = activityBuckets(days);
  const total = totalMinutes(days);
  if (total === 0) {
    return (
      <Card title="Last 7 days" className="col-span-full lg:col-span-7">
        <p className="text-muted">No activity this week. Minutes from lessons and practice appear here, day by day.</p>
      </Card>
    );
  }

  const difference = total - totalMinutes(activityByDay(state.events, now, 7, 7));
  const comparison =
    Math.round(difference) === 0 ? 'the same as the week before' : `${duration(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} than the week before`;

  return (
    <Card
      title="Last 7 days"
      className="col-span-full lg:col-span-7"
      action={
        <ButtonLink to="/analytics" size="sm">
          See your analytics
        </ButtonLink>
      }
    >
      <ChartFigure
        summary={
          <>
            <span className="font-semibold">{duration(total)}</span> <span className="text-muted">of learning, {comparison}.</span>
          </>
        }
        legend={[
          { name: 'Lessons', color: '--color-chart-lessons' },
          { name: 'Practice', color: '--color-chart-practice' },
        ]}
        table={{
          columns: ['Day', 'Lessons', 'Practice'],
          rows: buckets.map(({ title, lessons, practice }) => [title, duration(lessons), duration(practice)]),
        }}
      >
        <Suspense fallback={<Skeleton className="h-56" />}>
          <ActivityChart buckets={buckets} per="day" />
        </Suspense>
      </ChartFigure>
    </Card>
  );
}
