import { ArrowRight, LockOpen } from 'lucide-react';
import { Scene, SceneThumb, isScene } from '@/art/Scene';
import { ButtonLink, Card, Disclosure, EmptyState } from '@/components/ui';
import { findChallenge } from '@/data/challenges';
import { lessonPath } from '@/data/paths';
import { useNow } from '@/hooks/useNow';
import { useLearner } from '@/hooks/useStore';
import { recommend, upcoming, weights } from '@/services/recommendations';
import type { Recommendation, RecommendationFactor } from '@/types';
import { cx } from '@/utils/cx';
import { plural } from '@/utils/dates';
import { ChallengeMeta } from './ChallengeMeta';
import { Reasons } from './Reasons';

const factorNames: Record<RecommendationFactor, string> = {
  'knowledge-gap': 'Skill gap',
  retry: 'Worth a retry',
  path: 'Follows your lessons',
  'level-fit': 'Fits your level',
};

/** What to do next, why, and what opens up after that. */
export function ForYou() {
  const state = useLearner();
  const now = useNow();
  // The open challenge already has its own notice above.
  const ranked = recommend(state, now).filter(({ challengeId }) => challengeId !== state.activeSession?.challengeId);
  const [top, ...others] = ranked;
  const locked = upcoming(state);

  return (
    <div className="grid grid-cols-1 gap-10">
      {top ? (
        <div className="grid grid-cols-1 gap-6">
          <TopPick item={top} />
          {others.length > 0 && (
            <section className="grid grid-cols-1 gap-4">
              <h2 className="text-heading">Also a good fit</h2>
              <ul className={cx('grid gap-6', others.length > 1 && 'lg:grid-cols-2')}>
                {others.map((item) => (
                  <li key={item.challengeId}>
                    <Runner item={item} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {top.factors.length > 0 && <Ranking items={ranked} />}
        </div>
      ) : (
        <EmptyState icon={LockOpen} title={state.activeSession ? 'Finish the open one first' : 'Nothing to recommend yet'} action={<ButtonLink to="/learning">Go to My Learning</ButtonLink>}>
          {state.activeSession ? 'It is the best next step right now. More appears here when you complete lessons.' : 'Complete a few lessons, and challenges that use them appear here.'}
        </EmptyState>
      )}

      {locked.length > 0 && (
        <section className="grid grid-cols-1 gap-4">
          <div className="grid gap-1">
            <h2 className="text-heading">Opens up next</h2>
            <p className="text-muted">You can start these anyway, but they build on lessons you haven’t done.</p>
          </div>
          <ul className="grid grid-cols-1 reveal relative rounded-lg border border-line bg-card px-4 md:px-6">
            {locked.map(({ challenge, missing }) => {
              const { module, lesson } = missing[0]!;
              return (
                <li key={challenge.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line py-4 last:border-b-0">
                  {isScene(challenge.id) && <SceneThumb name={challenge.id} className="h-16 w-20" />}
                  <div className="grid min-w-[min(12rem,100%)] flex-1 gap-1">
                    <h3 className="font-semibold">{challenge.title}</h3>
                    <p className="text-muted">
                      {missing.length === 1 ? 'One lesson away' : `${plural(missing.length, 'lesson')} away`}: {missing.map((item) => item.lesson.title).join(', ')}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <ButtonLink to={lessonPath(module.id, lesson.id)}>Read “{lesson.title}”</ButtonLink>
                    <ButtonLink to={`/challenges/${challenge.id}`} variant="ghost">
                      See the briefing<span className="sr-only">: {challenge.title}</span>
                    </ButtonLink>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function TopPick({ item }: { item: Recommendation }) {
  const challenge = findChallenge(item.challengeId)!;
  return (
    <section aria-labelledby="top-pick" className="reveal relative grid grid-cols-1 gap-6 rounded-lg border border-line bg-card p-4 md:p-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
      <div className="grid grid-cols-1 content-start justify-items-start gap-4">
        <div className="grid grid-cols-1 gap-2">
          <p className="font-medium text-accent-text">Your next challenge</p>
          <h2 id="top-pick" className="text-title">
            {challenge.title}
          </h2>
          <p className="max-w-[60ch] text-reading text-muted">{challenge.scenario}</p>
        </div>
        <ChallengeMeta challenge={challenge} />
        <ButtonLink to={`/challenges/${challenge.id}`} variant="primary" size="lg" iconEnd={ArrowRight}>
          Read the briefing
        </ButtonLink>
      </div>
      <div className="grid grid-cols-1 content-start gap-4">
        {isScene(challenge.id) && (
          <div aria-hidden className="sky order-first h-56 rounded-md border border-line">
            <Scene name={challenge.id} className="absolute inset-x-0 -inset-y-[5%] h-[110%] w-full" />
          </div>
        )}
        <h3 className="font-semibold">Why this one</h3>
        <Reasons reasons={item.reasons} />
      </div>
    </section>
  );
}

function Runner({ item }: { item: Recommendation }) {
  const challenge = findChallenge(item.challengeId)!;
  return (
    <Card art={isScene(challenge.id) ? challenge.id : undefined} title={challenge.title} headingLevel={3} to={`/challenges/${challenge.id}`} className="h-full">
      <p className="text-muted">{challenge.scenario}</p>
      <Reasons reasons={item.reasons} />
      <div className="mt-auto">
        <ChallengeMeta challenge={challenge} />
      </div>
    </Card>
  );
}

/** The actual numbers behind the order. */
const Ranking = ({ items }: { items: Recommendation[] }) => (
  <div className="border-t border-line">
    <Disclosure title="How this order was worked out">
      <div className="grid grid-cols-1 gap-4 text-ink">
        <p className="max-w-[65ch] text-muted">Each challenge you’re ready for gets points for four things. The highest total comes first. There is no AI in this step, only these rules and your own history.</p>
        <div tabIndex={0} role="group" aria-label="Points for each challenge" className="overflow-x-auto">
          <table className="w-full text-left tabular-nums">
            <thead>
              <tr>
                <th scope="col" className="py-2 pr-6 font-medium text-muted">
                  Challenge
                </th>
                <th scope="col" className="py-2 pr-6 font-medium text-muted">
                  Total
                </th>
                {items[0]!.factors.map(({ factor }) => (
                  <th key={factor} scope="col" className="py-2 pr-6 font-medium text-muted">
                    {factorNames[factor]} <span className="whitespace-nowrap">(of {weights[factor]})</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map(({ challengeId, factors, score }) => (
                <tr key={challengeId} className="border-t border-line">
                  <th scope="row" className="min-w-48 py-2 pr-6 font-medium">
                    {findChallenge(challengeId)!.title}
                  </th>
                  <td className="py-2 pr-6 font-semibold">{score}</td>
                  {factors.map(({ factor, points }) => (
                    <td key={factor} className="py-2 pr-6">
                      {points}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Disclosure>
  </div>
);
