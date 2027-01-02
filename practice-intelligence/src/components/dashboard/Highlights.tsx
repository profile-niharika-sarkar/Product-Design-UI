import { Flame } from 'lucide-react';
import { Card } from '@/components/ui';
import { completedChallengeIds, completedLessonIds, pendingChallenges, streak } from '@/services/progress';
import type { LearnerState } from '@/types';
import { plural } from '@/utils/dates';

export function Highlights({ state, now }: { state: LearnerState; now: Date }) {
  const { days, activeToday } = streak(state.events, now);
  const rows = [
    ['Lessons completed', completedLessonIds(state.events).size],
    ['Challenges completed', completedChallengeIds(state.events).size],
    ['Challenges pending', pendingChallenges(state.events).length],
  ] as const;
  const message =
    days === 0 ? 'Finish a lesson or challenge to start one.' : activeToday ? 'Today counts. See you tomorrow.' : 'Do something today to keep it going.';

  return (
    <Card title="Learning streak" className="col-span-full lg:col-span-4">
      <div className="flex items-center gap-3">
        <Flame aria-hidden size={32} className={days > 0 ? 'text-warning' : 'text-control'} />
        <div>
          <p className="text-title">{plural(days, 'day')}</p>
          <p className="text-muted">{message}</p>
        </div>
      </div>
      <dl className="mt-auto grid gap-2 border-t border-line pt-4 md:max-lg:grid-cols-3">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 md:max-lg:flex-col md:max-lg:gap-1">
            <dt className="text-muted">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
