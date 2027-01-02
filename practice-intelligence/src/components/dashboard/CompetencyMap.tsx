import { Check, TrendingUp } from 'lucide-react';
import { Link } from 'react-router';
import { Hexagon } from '@/components/maps/Hexagon';
import { ButtonLink, Card } from '@/components/ui';
import type { ConceptStatus } from '@/services/assessment';
import { competency } from '@/services/loop';
import { skillProgress } from '@/services/skills';
import type { LearnerState } from '@/types';
import { cx } from '@/utils/cx';
import { daysBefore } from '@/utils/dates';

const words: Record<ConceptStatus, string> = { shown: 'proven', practise: 'learned, not proven', studied: 'learned, not proven', new: 'not started' };

const looks: Record<ConceptStatus, string> = {
  shown: 'text-accent-ink [--edge:var(--color-success-text)] [--fill:var(--color-success)]',
  practise: 'text-warning-text [--edge:var(--color-warning)] [--fill:var(--color-warning-deep)]',
  studied: 'text-warning-text [--edge:var(--color-warning)] [--fill:var(--color-warning-deep)]',
  new: '[--edge:var(--color-control)] [--fill:transparent]',
};

/** Each state has its own mark as well as its own colour. */
const Cell = ({ status, size, className }: { status: ConceptStatus; size: number; className?: string }) => (
  <Hexagon size={size} dashed={status === 'new'} className={cx(looks[status], className)}>
    {status === 'shown' ? <Check aria-hidden size={size * 0.42} strokeWidth={3} /> : status !== 'new' && <span aria-hidden className="block size-1.5 rounded-full bg-current" />}
  </Hexagon>
);

/** What was read against what was shown in a challenge, concept by concept. The gap between them is what practice is for. */
export function CompetencyMap({ state, now }: { state: LearnerState; now: Date }) {
  const { rows, proven, gap, untouched } = competency(state.events);
  const levels = skillProgress(state.baseline, state.events, daysBefore(now, 30));
  const title = gap === 0 ? 'Everything you’ve learned, you’ve proven' : `${gap} ${gap === 1 ? 'idea' : 'ideas'} you’ve learned but not proven`;
  return (
    <Card
      title={title}
      description="Reading gets a concept on the map. Solving a challenge with it is what proves it."
      className="col-span-full lg:col-span-7"
      footer={<ButtonLink to="/assessment">See full assessment</ButtonLink>}
    >
      <ul aria-hidden className="flex flex-wrap gap-x-5 gap-y-2 text-caption text-muted">
        {(
          [
            ['shown', `${proven} proven`],
            ['studied', `${gap} learned, not proven`],
            ['new', `${untouched} not started`],
          ] as const
        ).map(([status, text]) => (
          <li key={status} className="flex items-center gap-2">
            <Cell status={status} size={18} />
            {text}
          </li>
        ))}
      </ul>
      <ul className="-mx-2 mt-auto grid grid-cols-1">
        {levels.map(({ id, name, level, gained }, row) => (
          <li key={id}>
            <Link
              to={`/assessment?skill=${id}`}
              className="grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-md px-2 py-1.5 transition-colors hover:bg-raised md:grid-cols-[9.5rem_minmax(0,1fr)_auto]"
            >
              <span className="font-medium">{name}</span>
              <span className="order-last col-span-full flex md:order-none md:col-span-1">
                {rows
                  .find((item) => item.id === id)!
                  .concepts.map(({ concept, status }, index) => (
                    <span key={concept.id} title={`${concept.name}: ${words[status]}`} className="arrive" style={{ '--delay': `${0.2 + (row + index) * 0.05}s` }}>
                      <Cell status={status} size={33} />
                      <span className="sr-only">
                        {concept.name}: {words[status]}.
                      </span>
                    </span>
                  ))}
              </span>
              <span className="flex items-center justify-end gap-2 tabular-nums">
                {gained > 0 && (
                  <span className="flex items-center gap-1 text-caption text-success-text">
                    <TrendingUp aria-hidden size={14} />
                    <span className="sr-only">Up </span>
                    {gained}
                  </span>
                )}
                <span className="text-muted">
                  <span className="sr-only">Level </span>
                  <span className="font-semibold text-ink">{level}</span>
                  <span className="text-caption"> of 100</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
