import { ArrowRight } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { LessonRow } from '@/components/learning/LessonRow';
import { ButtonLink, Card, Disclosure, ProgressBar, StatusBadge } from '@/components/ui';
import { lessonPath } from '@/data/kubernetesPath';
import { useLearner } from '@/hooks/useStore';
import { pathProgress } from '@/services/progress';
import { duration } from '@/utils/dates';

export function Learning() {
  const { path, done, completed, total, next } = pathProgress(useLearner());
  const minutesLeft = path.modules
    .flatMap((module) => module.lessons)
    .reduce((sum, lesson) => sum + (done.has(lesson.id) ? 0 : lesson.minutes), 0);

  return (
    <>
      <PageHeader
        title={path.title}
        documentTitle="My Learning"
        description={path.description}
        actions={
          next ? (
            <ButtonLink to={lessonPath(next.module.id, next.lesson.id)} variant="primary" iconEnd={ArrowRight}>
              Continue: {next.lesson.title}
            </ButtonLink>
          ) : (
            <ButtonLink to="/challenges" variant="primary" iconEnd={ArrowRight}>
              Browse challenges
            </ButtonLink>
          )
        }
      />
      <div className="mb-8 max-w-2xl">
        <ProgressBar
          label={next ? `${duration(minutesLeft)} of lessons left` : 'Path complete'}
          value={completed}
          max={total}
          valueText={`${completed} of ${total} lessons`}
        />
      </div>
      <ol className="grid gap-6 lg:grid-cols-2">
        {path.modules.map((module) => {
          const count = module.lessons.filter((lesson) => done.has(lesson.id)).length;
          return (
            <li key={module.id} className="grid">
              <Card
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
    </>
  );
}
