import type { ReactNode } from 'react';
import { cx } from '@/utils/cx';

/** A share of a whole as a ring that fills when it appears. The number itself goes inside or beside it. */
export const Ring = ({ part, width = 7, className, stroke = 'stroke-accent', children }: { part: number; width?: number; className?: string; stroke?: string; children?: ReactNode }) => (
  <span className={cx('relative grid shrink-0 place-items-center', className)}>
    <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90 fill-none" strokeWidth={width} strokeLinecap="round">
      <circle cx={50} cy={50} r={50 - width / 2} className="stroke-ink/10" />
      {part > 0 && <circle cx={50} cy={50} r={50 - width / 2} pathLength={1} className={cx('ring-fill', stroke)} strokeDasharray={`${Math.min(part, 1)} 1`} style={{ '--part': part }} />}
    </svg>
    <span className="relative">{children}</span>
  </span>
);
