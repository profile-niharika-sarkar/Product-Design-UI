import { Check, Info } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useParams } from 'react-router';
import { sceneFor } from '@/art/scenes';
import { PageHeader } from '@/components/layout/PageHeader';
import { LessonRow } from '@/components/learning/LessonRow';
import { PracticeOffer } from '@/components/learning/PracticeOffer';
import { CodeBlock } from '@/components/terminal/Terminal';
import { Button, Disclosure, RichText } from '@/components/ui';
import { findChallenge } from '@/data/challenges';
import { findLesson } from '@/data/paths';
import { findConcept } from '@/data/skills';
import { useLearner, useStore } from '@/hooks/useStore';
import { completedChallengeIds, nextLessonAfter, pathProgress } from '@/services/progress';
import type { LessonBlock } from '@/types';
import { NotFound } from './NotFound';

export function LessonPage() {
  const { moduleId, lessonId } = useParams();
  const found = findLesson(lessonId);
  // Keyed so that moving between lessons starts fresh.
  return found && found.module.id === moduleId ? <LessonView key={lessonId} {...found} /> : <NotFound />;
}

function LessonView({ path, module, lesson }: NonNullable<ReturnType<typeof findLesson>>) {
  const state = useLearner();
  const { dispatch } = useStore();
  const { done, next } = pathProgress(state, path);
  const complete = done.has(lesson.id);
  const offer = useRef<HTMLHeadingElement>(null);
  const finish = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);

  // The button that was pressed disappears, so send focus to whatever took its place.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    const target = (complete ? offer : finish).current;
    target?.focus({ preventScroll: true });
    // Bring the whole offer into view, not just its heading.
    (target?.closest('section') ?? target)?.scrollIntoView({ block: 'center' });
  }, [complete]);

  const change = (action: Parameters<typeof dispatch>[0]) => {
    moveFocus.current = true;
    dispatch(action);
  };

  return (
    <>
      <span aria-hidden className="read-line" />
      <PageHeader title={lesson.title} description={`${path.title} · ${lesson.minutes} min`} art={sceneFor[module.id]} />
      <div className="gap-12 lg:grid lg:grid-cols-[minmax(0,1fr)_320px]">
        <article>
          <div className="grid max-w-[68ch] grid-cols-1 gap-6">
            {lesson.body.map((block, index) => (
              <Block key={index} block={block} />
            ))}
            <section>
              <h2 className="mb-2 text-heading">Key concepts</h2>
              {lesson.conceptIds.map((id) => {
                const concept = findConcept(id);
                return (
                  concept && (
                    <Disclosure key={id} title={concept.name}>
                      <p className="text-reading">
                        <RichText>{concept.explanation}</RichText>
                      </p>
                    </Disclosure>
                  )
                );
              })}
            </section>
            {complete ? (
              <PracticeOffer
                headingRef={offer}
                challenge={findChallenge(lesson.practiceChallengeId)}
                solved={completedChallengeIds(state.events).has(lesson.practiceChallengeId ?? '')}
                next={nextLessonAfter(lesson.id, state)}
                onUndo={() => change({ type: 'undo-lesson', lessonId: lesson.id })}
              />
            ) : (
              <div>
                <Button
                  ref={finish}
                  variant="primary"
                  size="lg"
                  icon={Check}
                  onClick={() => change({ type: 'complete-lesson', lessonId: lesson.id, at: new Date().toISOString() })}
                >
                  Mark as complete
                </Button>
              </div>
            )}
          </div>
        </article>
        <aside aria-label="In this module" className="mt-12 lg:mt-0">
          <div className="reveal relative rounded-lg border border-line bg-card p-4 lg:sticky lg:top-24">
            <h2 className="px-3 pb-2 text-heading">{module.title}</h2>
            <ul className="grid gap-1">
              {module.lessons.map((item) => (
                <li key={item.id}>
                  <LessonRow
                    moduleId={module.id}
                    lesson={item}
                    done={done.has(item.id)}
                    next={next?.lesson.id === item.id}
                    current={item.id === lesson.id}
                  />
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}

function Block({ block }: { block: LessonBlock }) {
  switch (block.kind) {
    case 'text':
      return (
        <p className="text-reading">
          <RichText>{block.text}</RichText>
        </p>
      );
    case 'code':
      return <CodeBlock label={block.language === 'yaml' ? 'YAML' : 'Shell'} code={block.code} />;
    case 'callout':
      return (
        <p className="flex gap-3 rounded-md bg-info/12 p-4 text-reading">
          <Info aria-hidden size={20} className="mt-1 shrink-0 text-info-text" />
          <span>
            <RichText>{block.text}</RichText>
          </span>
        </p>
      );
  }
}
