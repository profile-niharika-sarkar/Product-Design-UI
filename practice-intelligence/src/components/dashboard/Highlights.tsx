import { completedChallengeIds, pathProgress, streak } from '@/services/progress';
import type { LearnerState } from '@/types';
import { plural } from '@/utils/dates';

/** The three numbers worth a glance, beside the greeting. */
export function Highlights({ state, now }: { state: LearnerState; now: Date }) {
  const { days, activeToday } = streak(state.events, now);
  const { completed, total } = pathProgress(state);
  const facts = [
    ['Streak', plural(days, 'day'), days > 0 && !activeToday ? 'Keep it today' : undefined],
    ['Lessons', `${completed} of ${total}`, 'On this path'],
    ['Challenges', completedChallengeIds(state.events).size, 'Solved'],
  ] as const;
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-4">
      {facts.map(([label, value, note]) => (
        <div key={label} className="flex flex-col border-l-2 border-line pl-4">
          <dt className="text-caption text-muted">{label}</dt>
          <dd className="grid">
            <span className="text-heading tabular-nums">{value}</span>
            {note && <span className="text-caption text-muted">{note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
