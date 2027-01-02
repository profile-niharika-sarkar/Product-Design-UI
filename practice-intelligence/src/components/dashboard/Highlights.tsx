import { BookOpen, Flame, Target } from 'lucide-react';
import { Ring } from '@/components/ui';
import { completedChallengeIds, pathProgress, streak } from '@/services/progress';
import type { LearnerState } from '@/types';
import { plural } from '@/utils/dates';

/** The three numbers worth a glance, beside the greeting. */
export function Highlights({ state, now }: { state: LearnerState; now: Date }) {
  const { days, activeToday } = streak(state.events, now);
  const { completed, total } = pathProgress(state);
  const solved = completedChallengeIds(state.events).size;
  const facts = [
    { label: 'Streak', value: plural(days, 'day'), note: days > 0 && !activeToday ? 'Keep it today' : undefined, part: Math.min(days / 7, 1), stroke: 'stroke-warning', icon: <Flame size={20} className={`text-warning ${days > 0 ? 'flicker' : ''}`} /> },
    { label: 'Lessons', value: `${completed} of ${total}`, note: 'On this path', part: completed / total, stroke: 'stroke-accent', icon: <BookOpen size={20} className="text-accent-text" /> },
    { label: 'Challenges', value: solved, note: 'Solved', part: solved / 12, stroke: 'stroke-success', icon: <Target size={20} className="text-success-text" /> },
  ];
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-4">
      {facts.map(({ label, value, note, part, stroke, icon }) => (
        <div key={label} className="flex items-center gap-3">
          <dt className="contents">
            <Ring part={part} width={8} stroke={stroke} className="size-13">
              {icon}
            </Ring>
            <span className="sr-only">{label}</span>
          </dt>
          <dd className="grid">
            <span aria-hidden className="text-caption text-muted">
              {label}
            </span>
            <span className="text-heading tabular-nums">{value}</span>
            {note && <span className="text-caption text-muted">{note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
