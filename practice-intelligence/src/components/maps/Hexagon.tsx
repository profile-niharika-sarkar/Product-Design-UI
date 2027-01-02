import type { ReactNode } from 'react';
import { cx } from '@/utils/cx';

const points = '50,3 91,26.5 91,73.5 50,97 9,73.5 9,26.5';

/** The shape of anything that runs or is proven by running it: pods, challenges, concepts. */
export const Hexagon = ({ size, className, dashed = false, children }: { size: number; className?: string; dashed?: boolean; children?: ReactNode }) => (
  <span className={cx('relative grid shrink-0 place-items-center', className)} style={{ width: size, height: size }}>
    <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
      <polygon points={points} strokeWidth={200 / size} strokeLinejoin="round" strokeDasharray={dashed ? '12 9' : undefined} className="fill-(--fill) stroke-(--edge)" />
    </svg>
    <span className="relative">{children}</span>
  </span>
);
