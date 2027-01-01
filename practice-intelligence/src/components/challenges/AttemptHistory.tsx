import { StatusBadge } from '@/components/ui';
import type { Attempt } from '@/types';
import { duration, plural, relativeDay } from '@/utils/dates';

export const AttemptHistory = ({ attempts, now }: { attempts: Attempt[]; now: Date }) => (
  <ul className="grid">
    {attempts.map((attempt) => {
      const deepest = Math.max(0, ...attempt.hintsUsed.map((hint) => hint.level));
      return (
        <li key={attempt.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3 last:border-b-0">
          <StatusBadge state={attempt.outcome === 'completed' ? 'completed' : 'unfinished'} />
          <span className="flex-1 first-letter:uppercase">{relativeDay(attempt.finishedAt, now)}</span>
          <span className="text-muted">{duration(attempt.elapsedSeconds / 60)}</span>
          <span className="text-muted">
            {deepest === 3 ? 'Used the solution' : attempt.hintsUsed.length === 0 ? 'No hints' : plural(attempt.hintsUsed.length, 'hint')}
          </span>
          {attempt.outcome === 'completed' && <span className="font-semibold tabular-nums">{attempt.score.total}/100</span>}
        </li>
      );
    })}
  </ul>
);
