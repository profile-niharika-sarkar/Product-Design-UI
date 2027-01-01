import { Alert, ButtonLink } from '@/components/ui';
import { findChallenge } from '@/data/challenges';
import type { LearnerState } from '@/types';

export function ActiveSessionAlert({ state }: { state: LearnerState }) {
  const challenge = findChallenge(state.activeSession?.challengeId);
  if (!challenge) return null;
  return (
    <Alert tone="info" title="You have a challenge in progress" action={<ButtonLink to={`/challenges/${challenge.id}/play`}>Resume</ButtonLink>}>
      {challenge.title}
    </Alert>
  );
}
