import { Link } from 'react-router';
import { StatusBadge } from '@/components/ui';
import { helpUsed } from '@/services/progress';
import { resultPath } from '@/services/sessions';
import type { Attempt } from '@/types';
import { duration, relativeDay } from '@/utils/dates';

export const AttemptHistory = ({ attempts, now }: { attempts: Attempt[]; now: Date }) => (
  <ul className="grid">
    {attempts.map((attempt) => (
      <li key={attempt.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3 last:border-b-0">
        <StatusBadge state={attempt.outcome === 'completed' ? 'completed' : 'unfinished'} />
        <Link to={resultPath(attempt)} className="tap-target flex flex-1 items-center font-medium underline underline-offset-4 hover:text-accent-text">
          <span className="sr-only">See the result from </span>
          <span className="inline-block first-letter:uppercase">{relativeDay(attempt.finishedAt, now)}</span>
        </Link>
        <span className="text-muted">{duration(attempt.elapsedSeconds / 60)}</span>
        <span className="text-muted">{helpUsed(attempt)}</span>
        {attempt.outcome === 'completed' && <span className="font-semibold tabular-nums">{attempt.score.total}/100</span>}
      </li>
    ))}
  </ul>
);
