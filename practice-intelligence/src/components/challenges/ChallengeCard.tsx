import { isScene } from '@/art/Scene';
import { Card, StatusBadge } from '@/components/ui';
import { bestScore, challengeStatus } from '@/services/sessions';
import type { ChallengeSummary, LearnerState } from '@/types';
import { ChallengeMeta } from './ChallengeMeta';

export function ChallengeCard({ challenge, state }: { challenge: ChallengeSummary; state: LearnerState }) {
  const status = challengeStatus(state, challenge.id);
  const best = bestScore(state.events, challenge.id);
  return (
    <Card
      art={isScene(challenge.id) ? challenge.id : undefined}
      title={challenge.title}
      to={`/challenges/${challenge.id}`}
      className="h-full"
      action={<StatusBadge state={status === 'not-started' && !challenge.playable ? 'preview' : status} />}
    >
      <p className="text-muted">{challenge.scenario}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <ChallengeMeta challenge={challenge} />
        {best !== undefined && <span className="text-caption font-medium">Best score {best}</span>}
      </div>
    </Card>
  );
}
