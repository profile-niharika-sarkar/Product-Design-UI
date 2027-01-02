import { Check } from 'lucide-react';
import type { Phase } from '@/services/phases';
import { cx } from '@/utils/cx';

/** Look around, find, fix, prove: the same four moves as a real incident. */
export const PhaseTrack = ({ phases }: { phases: Phase[] }) => (
  <ol aria-label="Where you are" className="mr-4 hidden items-center gap-2 text-caption font-medium xl:flex">
    {phases.map(({ name, state }, index) => (
      <li key={name} aria-current={state === 'current' ? 'step' : undefined} className="flex items-center gap-2">
        {index > 0 && <span aria-hidden className={cx('h-px w-4 2xl:w-8', state === 'ahead' ? 'bg-control' : 'bg-accent')} />}
        <span className={cx('flex h-7 items-center gap-1.5 rounded-full', state === 'current' ? 'bg-accent/12 px-3 text-accent-text' : 'text-muted')}>
          {state === 'done' && <Check aria-hidden size={14} className="text-accent" />}
          {name}
          {state === 'done' && <span className="sr-only"> (done)</span>}
        </span>
      </li>
    ))}
  </ol>
);
