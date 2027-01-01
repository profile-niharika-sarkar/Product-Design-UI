import type { ScorePart } from '@/types';

/** The four parts of a score, each with the reason for it. */
export const ScoreBreakdown = ({ parts }: { parts: ScorePart[] }) => (
  <ul className="grid grid-cols-1">
    {parts.map(({ id, name, points, of, why }) => (
      <li key={id} className="grid grid-cols-1 gap-2 border-b border-line py-4 first:pt-0 last:border-b-0 last:pb-0">
        <div className="flex items-baseline justify-between gap-4 cramped:flex-wrap cramped:gap-y-1">
          <h3 className="font-semibold">{name}</h3>
          <p className="whitespace-nowrap tabular-nums">
            <span className="text-heading">{points}</span> <span className="text-muted">of {of}</span>
          </p>
        </div>
        {/* The bar's full width is what this part is worth, so the four can be compared. */}
        <div aria-hidden className="h-2">
          <div style={{ width: `${of * 2}%` }} className="h-full overflow-hidden rounded-full bg-canvas ring-1 ring-control ring-inset">
            <div style={{ width: `${(points / of) * 100}%` }} className="h-full rounded-full bg-accent" />
          </div>
        </div>
        <p className="text-muted">{why}</p>
      </li>
    ))}
  </ul>
);
