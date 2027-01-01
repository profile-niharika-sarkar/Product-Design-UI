import { ChartNoAxesColumnIncreasing, Crosshair, RotateCcw, Route, Target, type LucideIcon } from 'lucide-react';
import { ChallengeMeta } from '@/components/challenges/ChallengeMeta';
import { ButtonLink, Card, EmptyState } from '@/components/ui';
import { findChallenge } from '@/data/challenges';
import type { Recommendation, RecommendationFactor } from '@/types';

const icons: Record<RecommendationFactor, LucideIcon> = {
  'knowledge-gap': Crosshair,
  retry: RotateCcw,
  path: Route,
  'level-fit': ChartNoAxesColumnIncreasing,
};

export function RecommendedChallenge({ recommendation }: { recommendation?: Recommendation }) {
  const challenge = findChallenge(recommendation?.challengeId);
  if (!recommendation || !challenge) {
    return (
      <div className="col-span-full lg:col-span-7">
        <EmptyState icon={Target} title="No recommendation yet" action={<ButtonLink to="/learning">Go to My Learning</ButtonLink>}>
          Complete a few lessons and a challenge that fits them appears here.
        </EmptyState>
      </div>
    );
  }
  return (
    <Card
      title="Recommended challenge"
      className="col-span-full lg:col-span-7"
      footer={<ButtonLink to={`/challenges/${challenge.id}`}>Read the briefing</ButtonLink>}
    >
      <div className="grid gap-2">
        <h3 className="text-heading">{challenge.title}</h3>
        <p className="max-w-[60ch] text-muted">{challenge.scenario}</p>
        <ChallengeMeta challenge={challenge} />
      </div>
      <div className="grid gap-2">
        <p className="font-medium">Why this one</p>
        <ul className="grid gap-2">
          {recommendation.reasons.map(({ factor, text }) => {
            const Icon = icons[factor];
            return (
              <li key={factor} className="flex items-start gap-3">
                <Icon aria-hidden size={16} className="mt-0.5 shrink-0 text-accent-text" />
                {text}
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
