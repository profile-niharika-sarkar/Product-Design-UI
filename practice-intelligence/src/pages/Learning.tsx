import { ArrowRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { sceneFor } from '@/art/scenes';
import { LessonRow } from '@/components/learning/LessonRow';
import { PathCards } from '@/components/learning/PathCards';
import { Button, ButtonLink, Card, Disclosure, ProgressBar, StatusBadge } from '@/components/ui';
import { findPath, lessonPath, paths } from '@/data/paths';
import { useLearner, useStore } from '@/hooks/useStore';
import { pathProgress } from '@/services/progress';
import { duration } from '@/utils/dates';

export function Learning() {
  const state = useLearner();
  const { dispatch } = useStore();
  const [params] = useSearchParams();
  const { path, done, completed, total, next } = pathProgress(state, findPath(params.get('path')));
  const current = path.id === state.learner.activePathId;
  // Choosing a path swaps the page's content without leaving it, so go to the top as a new page would.
  const shown = useRef(path.id);
  useEffect(() => {
    if (shown.current === path.id) return;
    shown.current = path.id;
    window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [path.id]);

  const minutesLeft = path.modules
    .flatMap((module) => module.lessons)
    .reduce((sum, lesson) => sum + (done.has(lesson.id) ? 0 : lesson.minutes), 0);

  return (
    <>
      <PageHeader
        title={path.title}
        documentTitle="My Learning"
        description={path.description}
        art="climb"
        actions={
          next && !current ? (
            <Button variant="primary" onClick={() => dispatch({ type: 'set-path', pathId: path.id })}>
              Make this my current path
            </Button>
          ) : next ? (
            <ButtonLink to={lessonPath(next.module.id, next.lesson.id)} variant="primary" iconEnd={ArrowRight}>
              Continue: {next.lesson.title}
            </ButtonLink>
          ) : (
            <ButtonLink to="/challenges?view=all" variant="primary" iconEnd={ArrowRight}>
              Browse challenges
            </ButtonLink>
          )
        }
      >
        <div className="w-full max-w-xl">
          <ProgressBar
            label={next ? `${duration(minutesLeft)} of lessons left` : 'Path complete'}
            value={completed}
            max={total}
            valueText={`${completed} of ${total} lessons`}
          />
          <a href="#paths" className="tap-target mt-3 inline-block rounded-sm text-muted underline underline-offset-4 hover:text-ink">
            See all {paths.length} paths
          </a>
        </div>
      </PageHeader>
      <ol className="grid gap-6 lg:grid-cols-2">
        {path.modules.map((module) => {
          const count = module.lessons.filter((lesson) => done.has(lesson.id)).length;
          return (
            <li key={module.id} className="grid">
              <Card
                art={sceneFor[module.id]}
                title={module.title}
                description={module.description}
                action={<StatusBadge state={count === 0 ? 'not-started' : count === module.lessons.length ? 'completed' : 'in-progress'} />}
              >
                <ul className="-mx-3 grid gap-1">
                  {module.lessons.map((lesson) => (
                    <li key={lesson.id}>
                      <LessonRow moduleId={module.id} lesson={lesson} done={done.has(lesson.id)} next={next?.lesson.id === lesson.id} />
                    </li>
                  ))}
                </ul>
                <div className="mt-auto border-t border-line">
                  <Disclosure title="What you will be able to do">
                    <ul className="grid list-disc gap-1 pl-4">
                      {module.objectives.map((objective) => (
                        <li key={objective}>{objective}</li>
                      ))}
                    </ul>
                  </Disclosure>
                </div>
              </Card>
            </li>
          );
        })}
      </ol>
      <PathCards state={state} shownId={path.id} />
    </>
  );
}
