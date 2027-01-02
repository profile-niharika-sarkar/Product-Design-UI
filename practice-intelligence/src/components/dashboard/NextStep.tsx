import { ArrowRight } from 'lucide-react';
import { JourneyMap } from '@/components/maps/JourneyMap';
import { ButtonLink } from '@/components/ui';
import { journey } from '@/services/journey';
import { currentLoop, type Loop } from '@/services/loop';
import type { LearnerState, Recommendation } from '@/types';

function headline({ stage, lesson, challenge, resuming }: Loop) {
  if (resuming) return { label: 'Pick up where you left off', title: challenge!.title, detail: 'Your terminal and files are as you left them.', action: 'Resume challenge' };
  if (stage === 'learn' && lesson) {
    return {
      label: 'Your next step',
      title: lesson.lesson.title,
      detail: challenge ? `Learn it in ${lesson.lesson.minutes} minutes, then use it to repair “${challenge.title}”.` : `A ${lesson.lesson.minutes} minute lesson in ${lesson.module.title}.`,
      action: 'Continue learning',
    };
  }
  return challenge
    ? { label: 'Every lesson read. Time to use them', title: challenge.title, detail: challenge.scenario, action: 'Read the briefing' }
    : { label: 'Path complete', title: 'Choose a challenge', detail: 'You have finished every lesson.', action: 'See what fits you' };
}

/** The Overview's one main action, standing at its place on the whole journey. */
export function NextStep({ state, recommended }: { state: LearnerState; recommended?: Recommendation }) {
  const loop = currentLoop(state, recommended);
  const { label, title, detail, action } = headline(loop);
  return (
    <section aria-label="Your journey" className="sky col-span-full grid gap-4 rounded-lg border border-line p-4 md:gap-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="grid max-w-[56ch] gap-2">
          <p className="font-medium text-accent-text">{label}</p>
          <h2 className="text-title md:text-hero">{title}</h2>
          <p className="text-reading text-muted">{detail}</p>
        </div>
        <ButtonLink to={loop.to} variant="primary" size="lg" iconEnd={ArrowRight}>
          {action}
        </ButtonLink>
      </div>
      <JourneyMap stops={journey(state, loop)} />
    </section>
  );
}
