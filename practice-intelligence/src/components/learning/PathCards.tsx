import { sceneFor } from '@/art/scenes';
import { Badge, Card, DifficultyBadge, ProgressBar } from '@/components/ui';
import { lessonsIn, paths } from '@/data/paths';
import { pathProgress } from '@/services/progress';
import type { LearnerState } from '@/types';
import { duration } from '@/utils/dates';

/** Every path, with the learner's progress on each. Opening one shows its lessons below without changing the current path. */
export function PathCards({ state, shownId }: { state: LearnerState; shownId: string }) {
  return (
    <section aria-labelledby="paths" className="mt-12 grid gap-4">
      <h2 id="paths" className="scroll-mt-24 text-title">
        Learning paths
      </h2>
      <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {paths.map((path) => {
          const { completed, total } = pathProgress(state, path);
          const minutes = lessonsIn(path).reduce((sum, { lesson }) => sum + lesson.minutes, 0);
          return (
            <li key={path.id}>
              <Card
                art={sceneFor[path.id]}
                title={path.title}
                headingLevel={3}
                to={`/learning?path=${path.id}`}
                className={path.id === shownId ? 'h-full border-accent!' : 'h-full'}
                action={path.id === state.learner.activePathId ? <Badge tone="accent">Current</Badge> : undefined}
              >
                <p className="text-muted">{path.description}</p>
                <div className="mt-auto grid gap-3">
                  <div className="flex items-center gap-4">
                    <DifficultyBadge level={path.level} />
                    <span className="text-caption text-muted">{duration(minutes)}</span>
                  </div>
                  <ProgressBar label={completed === total ? 'Completed' : completed > 0 ? 'In progress' : 'Not started'} value={completed} max={total} valueText={`${completed} of ${total} lessons`} />
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
