import { ArrowRight } from 'lucide-react';
import { ButtonLink, ProgressBar } from '@/components/ui';
import { findChallenge } from '@/data/challenges';
import { lessonPath } from '@/data/kubernetesPath';
import { nextAction, pathProgress } from '@/services/progress';
import type { LearnerState, Recommendation } from '@/types';

interface Content {
  label: string;
  title: string;
  detail: string;
  to: string;
  action: string;
}

function describe(state: LearnerState, recommended: Recommendation | undefined): Content {
  const action = nextAction(state);
  if (action.kind === 'resume') {
    return {
      label: 'In progress',
      title: action.challenge.title,
      detail: 'Your terminal and files are as you left them.',
      to: `/challenges/${action.challenge.id}/play`,
      action: 'Resume challenge',
    };
  }
  if (action.kind === 'lesson') {
    const { module, lesson } = action.target;
    const practice = findChallenge(lesson.practiceChallengeId);
    return {
      label: 'Next lesson',
      title: lesson.title,
      detail: practice
        ? `${lesson.minutes} min in ${module.title}. Then put it to work in “${practice.title}”.`
        : `${lesson.minutes} min in ${module.title}.`,
      to: lessonPath(module.id, lesson.id),
      action: 'Continue learning',
    };
  }
  const challenge = findChallenge(recommended?.challengeId);
  return challenge
    ? {
        label: 'Path complete. Keep practising',
        title: challenge.title,
        detail: challenge.scenario,
        to: `/challenges/${challenge.id}`,
        action: 'Read the briefing',
      }
    : { label: 'Path complete', title: 'Choose a challenge', detail: 'You have finished every lesson.', to: '/challenges', action: 'Browse challenges' };
}

/** The Overview's one main action. */
export function NextActionCard({ state, recommended }: { state: LearnerState; recommended?: Recommendation }) {
  const { label, title, detail, to, action } = describe(state, recommended);
  const { path, completed, total } = pathProgress(state);
  return (
    <section className="col-span-full flex flex-col justify-between gap-8 rounded-lg border border-line bg-card p-4 md:p-6 lg:col-span-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="grid max-w-[52ch] gap-2">
          <p className="font-medium text-accent-text">{label}</p>
          <h2 className="text-title">{title}</h2>
          <p className="text-muted">{detail}</p>
        </div>
        <ButtonLink to={to} variant="primary" size="lg" iconEnd={ArrowRight}>
          {action}
        </ButtonLink>
      </div>
      <ProgressBar label={path.title} value={completed} max={total} valueText={`${completed} of ${total} lessons`} />
    </section>
  );
}
