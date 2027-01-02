import { BookOpen, Check, Flag, SquareTerminal } from 'lucide-react';
import { Link } from 'react-router';
import { useSize } from '@/hooks/useSize';
import type { Stop } from '@/services/journey';
import { cx } from '@/utils/cx';
import { Hexagon } from './Hexagon';

type Point = { x: number; y: number };

const rowHeight = 156;
const words = { done: 'done', current: 'you are here', open: 'ready to try', ahead: 'still ahead' };

/** Left to right, then back again, with a gentle wave so that it reads as a road and not a table. */
function place(count: number, width: number) {
  const perRow = Math.max(2, Math.min(count, Math.floor(width / 128)));
  const cell = width / perRow;
  const points = Array.from({ length: count }, (_, index): Point => {
    const row = Math.floor(index / perRow);
    const along = index % perRow;
    return { x: (row % 2 ? perRow - 1 - along : along) * cell + cell / 2, y: row * rowHeight + 72 + (along % 2 ? 14 : -8) };
  });
  const road = (to: number) =>
    points.slice(0, to + 1).reduce((d, point, index) => {
      if (index === 0) return `M${point.x} ${point.y}`;
      const from = points[index - 1]!;
      if (index % perRow === 0) {
        const bend = (Math.floor(index / perRow) % 2 ? 1 : -1) * cell * 0.72;
        return `${d}C${from.x + bend} ${from.y} ${point.x + bend} ${point.y} ${point.x} ${point.y}`;
      }
      const middle = (from.x + point.x) / 2;
      return `${d}C${middle} ${from.y} ${middle} ${point.y} ${point.x} ${point.y}`;
    }, '');
  return { points, road, cell, height: Math.ceil(count / perRow) * rowHeight + 16 };
}

/** The way from the first lesson to the learner's goal. Every stop opens what it stands for. */
export function JourneyMap({ stops: all }: { stops: Stop[] }) {
  const [ref, { width }] = useSize<HTMLDivElement>();
  const at = all.findIndex(({ state }) => state === 'current');
  // A phone has room for the stretch around the learner, and for where it leads.
  const from = width < 560 ? Math.max(0, Math.min(at - 2, all.length - 8)) : 0;
  const stops = width < 560 ? [...all.slice(from, from + 7).filter(({ kind }) => kind !== 'goal'), all.at(-1)!] : all;
  const here = stops.findIndex(({ state }) => state === 'current');
  const { points, road, cell, height } = place(stops.length, width || 1);
  const walked = road(here);

  return (
    <div ref={ref} className="relative" style={{ height: width ? height : rowHeight * 2 }}>
      {width > 0 && (
        <>
          <svg aria-hidden width={width} height={height} className="absolute inset-0 overflow-visible fill-none" strokeLinecap="round">
            <defs>
              <linearGradient id="walked" x1="0" y1="0" x2={width} y2="0" gradientUnits="userSpaceOnUse">
                <stop stopColor="var(--color-success)" />
                <stop offset="1" stopColor="var(--color-accent)" />
              </linearGradient>
            </defs>
            <path d={road(stops.length - 1)} strokeWidth={14} className="stroke-ink/5" />
            <path d={road(stops.length - 1)} strokeWidth={2} className="stroke-control/80 [stroke-dasharray:2_10]" />
            <path key={`${walked}-glow`} d={walked} pathLength={1} strokeWidth={14} stroke="url(#walked)" className="line-drawn opacity-20" />
            <path key={walked} d={walked} pathLength={1} strokeWidth={4} stroke="url(#walked)" className="line-drawn" />
            {[0, 1, 2].map((index) => (
              <circle key={index} r={5} className="packet fill-ink stroke-none text-accent" style={{ offsetPath: `path("${walked}")`, '--time': '9s', '--delay': `${1.6 + index * 3}s` }} />
            ))}
          </svg>
          <ol>
            {stops.map((stop, index) => (
              <StopMark key={stop.id} stop={stop} at={points[index]!} width={cell - 10} order={index} />
            ))}
          </ol>
        </>
      )}
    </div>
  );
}

function StopMark({ stop, at, width, order }: { stop: Stop; at: Point; width: number; order: number }) {
  const { kind, state, title, region, minutes, to } = stop;
  const current = state === 'current';
  const size = current ? 68 : kind === 'goal' ? 60 : kind === 'challenge' ? 54 : 42;
  const Icon = state === 'done' ? Check : kind === 'goal' ? Flag : kind === 'challenge' ? SquareTerminal : BookOpen;
  const icon = <Icon aria-hidden size={size * 0.4} strokeWidth={2.25} className="relative" />;
  const round = {
    done: 'border-success bg-success-deep text-success-text',
    current: 'border-accent bg-linear-to-br from-brand-from to-brand-to text-accent-ink',
    open: 'border-warning bg-warning-deep text-warning-text',
    ahead: kind === 'goal' ? 'border-dashed border-success bg-canvas text-success-text' : 'border-control bg-raised text-muted',
  }[state];
  const sided = {
    done: 'text-accent-ink [--edge:var(--color-success-text)] [--fill:var(--color-success)]',
    current: 'text-accent-ink [--edge:var(--color-accent-hover)] [--fill:var(--color-accent)]',
    open: 'text-warning-text [--edge:var(--color-warning)] [--fill:var(--color-warning-deep)]',
    ahead: 'text-muted [--edge:var(--color-control)] [--fill:var(--color-raised)]',
  }[state];

  return (
    <li className="absolute" style={{ left: at.x - width / 2, top: at.y - 34, width }}>
      <Link to={to} aria-current={current ? 'step' : undefined} className="group grid justify-items-center gap-1.5 rounded-md text-center">
        <span className="grid h-17 place-items-center">
          <span className="arrive relative" style={{ '--delay': `${0.1 + order * 0.07}s` }}>
            {current && [0, 1.3].map((delay) => <span key={delay} className="halo absolute inset-0 rounded-full border-2 border-accent" style={{ '--delay': `${delay}s` }} />)}
            <span className="block transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-110">
              {kind === 'challenge' ? (
                <Hexagon size={size} className={cx(sided, state === 'open' && 'beat')}>
                  {icon}
                </Hexagon>
              ) : (
                <span className={cx('grid place-items-center rounded-full border-2', round)} style={{ width: size, height: size }}>
                  {icon}
                </span>
              )}
            </span>
          </span>
        </span>
        <span className={cx('line-clamp-2 leading-tight group-hover:underline', current ? 'font-semibold text-ink' : state === 'ahead' ? 'text-caption text-muted' : 'text-caption text-ink')}>
          {kind === 'goal' && <span className="sr-only">Your goal: </span>}
          {title}
        </span>
        <span className={cx('text-caption', current ? 'text-accent-text' : state === 'open' ? 'text-warning-text' : 'sr-only')}>
          {state === 'open' ? 'Ready to try' : current ? `You are here${minutes ? `, ${minutes} min` : ''}` : words[state]}
        </span>
        {region && <span className="sr-only">Part of {region}</span>}
      </Link>
    </li>
  );
}
