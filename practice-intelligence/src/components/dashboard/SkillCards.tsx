import { TrendingUp } from 'lucide-react';
import { ButtonLink, Card, ProgressBar } from '@/components/ui';
import { skillProgress } from '@/services/skills';
import type { LearnerState } from '@/types';
import { daysBefore, plural } from '@/utils/dates';

/** One card per skill. Levels come from solved challenges, so each card leads to challenges that would raise it. */
export function SkillCards({ state, now }: { state: LearnerState; now: Date }) {
  const rows = skillProgress(state.baseline, state.events, daysBefore(now, 30));
  return (
    <section aria-labelledby="skills" className="col-span-full grid gap-4 py-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h2 id="skills" className="text-heading">
            Skills
          </h2>
          <p className="text-muted">Raised by solving challenges, not by reading. Lowest first. Change over the last 30 days.</p>
        </div>
        <ButtonLink to="/assessment" size="sm">
          See full assessment
        </ButtonLink>
      </div>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rows.map(({ id, name, level, gained, solved }) => (
          <li key={id}>
            <Card
              title={name}
              headingLevel={3}
              to={`/challenges?skill=${id}`}
              className="h-full"
              action={
                gained > 0 ? (
                  <span className="flex items-center gap-1 text-caption font-medium text-success-text">
                    <TrendingUp aria-hidden size={14} />
                    <span className="sr-only">Up </span>+{gained}
                  </span>
                ) : (
                  <span className="text-caption text-muted">No change</span>
                )
              }
            >
              <ProgressBar label={solved > 0 ? `${plural(solved, 'challenge')} solved` : 'No challenges solved yet'} value={level} valueText={`${level} of 100`} />
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
