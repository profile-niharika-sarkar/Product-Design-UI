import { ArrowRight, Undo2 } from 'lucide-react';
import type { Ref } from 'react';
import { Scene, isScene } from '@/art/Scene';
import { ChallengeMeta } from '@/components/challenges/ChallengeMeta';
import { Button, ButtonLink } from '@/components/ui';
import { lessonPath } from '@/data/paths';
import type { PathLesson } from '@/services/progress';
import type { ChallengeSummary } from '@/types';

interface PracticeOfferProps {
  challenge?: ChallengeSummary;
  solved: boolean;
  next?: PathLesson;
  onUndo: () => void;
  headingRef: Ref<HTMLHeadingElement>;
}

/** What follows a completed lesson: practice if the lesson has any, otherwise the next lesson. */
export function PracticeOffer({ challenge, solved, next, onUndo, headingRef }: PracticeOfferProps) {
  const offer = challenge && !solved;
  const nextLink = next && (
    <ButtonLink to={lessonPath(next.module.id, next.lesson.id)} variant={offer ? 'secondary' : 'primary'} iconEnd={offer ? undefined : ArrowRight}>
      {offer ? 'Later, next lesson' : `Next: ${next.lesson.title}`}
    </ButtonLink>
  );

  return (
    <section className="say sky grid gap-4 rounded-lg border border-accent p-4 md:p-6">
      <Scene name={offer && isScene(challenge.id) ? challenge.id : 'summit'} className="mx-auto h-48" />
      <div className="grid gap-1">
        <div className="flex items-center justify-between gap-4">
          <p className="font-medium text-accent-text">Lesson complete</p>
          <Button variant="ghost" size="sm" icon={Undo2} onClick={onUndo}>
            Undo
          </Button>
        </div>
        <h2 ref={headingRef} tabIndex={-1} data-focus-target className="text-title">
          {offer ? 'Now put it to work' : next ? 'Ready for the next one' : 'You have finished the path'}
        </h2>
      </div>
      {offer ? (
        <div className="grid gap-2">
          <p className="font-semibold">{challenge.title}</p>
          <p className="text-muted">{challenge.scenario}</p>
          <ChallengeMeta challenge={challenge} />
        </div>
      ) : (
        <p className="text-muted">
          {challenge
            ? `You have already solved “${challenge.title}”.`
            : next
              ? 'This lesson has no challenge of its own.'
              : 'Challenges are the best way to keep it fresh.'}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {offer && (
          <ButtonLink to={`/challenges/${challenge.id}`} variant="primary" iconEnd={ArrowRight}>
            Practise now
          </ButtonLink>
        )}
        {nextLink}
        {!next && !offer && (
          <ButtonLink to="/challenges?view=all" variant="primary" iconEnd={ArrowRight}>
            Browse challenges
          </ButtonLink>
        )}
      </div>
      {offer && <p className="text-caption text-muted">If you leave it for later, it waits on your Overview.</p>}
    </section>
  );
}
