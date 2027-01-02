import { Target } from 'lucide-react';
import { isScene } from '@/art/Scene';
import { ChallengeMeta } from '@/components/challenges/ChallengeMeta';
import { Reasons } from '@/components/challenges/Reasons';
import { ButtonLink, Card, EmptyState } from '@/components/ui';
import { findChallenge } from '@/data/challenges';
import type { Recommendation } from '@/types';

export function RecommendedChallenge({ recommendation }: { recommendation?: Recommendation }) {
  const challenge = findChallenge(recommendation?.challengeId);
  if (!recommendation || !challenge) {
    return (
      <div className="col-span-full lg:col-span-5">
        <EmptyState icon={Target} title="No recommendation yet" action={<ButtonLink to="/learning">Go to My Learning</ButtonLink>}>
          Complete a few lessons and a challenge that fits them appears here.
        </EmptyState>
      </div>
    );
  }
  return (
    <Card
      art={isScene(challenge.id) ? challenge.id : undefined}
      title="Recommended challenge"
      className="col-span-full lg:col-span-5"
      footer={
        <>
          <ButtonLink to={`/challenges/${challenge.id}`}>Read the briefing</ButtonLink>
          <ButtonLink to="/challenges" variant="ghost">
            See all recommendations
          </ButtonLink>
        </>
      }
    >
      <div className="grid gap-2">
        <h3 className="text-heading">{challenge.title}</h3>
        <p className="max-w-[60ch] text-muted">{challenge.scenario}</p>
        <ChallengeMeta challenge={challenge} />
      </div>
      <div className="grid gap-2">
        <p className="font-medium">Why this one</p>
        <Reasons reasons={recommendation.reasons} />
      </div>
    </Card>
  );
}
