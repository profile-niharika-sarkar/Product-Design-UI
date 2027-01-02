import type { ReactNode } from 'react';
import type { SystemView } from '@/services/systemView';
import { cx } from '@/utils/cx';

const lights = { quiet: 'bg-control', busy: 'beat bg-accent', broken: 'beat bg-warning', live: 'beat bg-success' };
const inks = { quiet: '', busy: '', broken: 'text-warning-text', live: 'text-success-text' };

/** What the map shows, in one sentence. */
export const MapCaption = ({ view: { mood, summary }, className, children }: { view: SystemView; className?: string; children?: ReactNode }) => (
  <div className={cx('flex min-h-10 items-center gap-2.5', className)}>
    <span aria-hidden className={cx('size-2 shrink-0 rounded-full', lights[mood])} />
    <p className={cx('min-w-0 flex-1 font-medium', inks[mood])}>{summary}</p>
    {children}
  </div>
);
