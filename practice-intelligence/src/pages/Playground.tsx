import { SquareTerminal } from 'lucide-react';
import { Navigate, useParams } from 'react-router';
import { ButtonLink } from '@/components/ui';
import { findChallenge } from '@/data/challenges';
import { useLearner } from '@/hooks/useStore';
import { Planned } from './Planned';

/** Phase 5 builds this. The session it will open is already real: started, saved and resumable. */
export function Playground() {
  const { challengeId } = useParams();
  const { activeSession } = useLearner();
  const challenge = findChallenge(challengeId);
  if (!challenge || activeSession?.challengeId !== challengeId) return <Navigate to={`/challenges/${challengeId}`} replace />;
  return (
    <Planned
      title={challenge.title}
      description="Your challenge is open and saved. The workspace for it comes next."
      icon={SquareTerminal}
      phase={5}
      contents={['Task and checklist on the left', 'A simulated terminal in the centre', 'Help on the right']}
      action={<ButtonLink to={`/challenges/${challenge.id}`}>Back to the briefing</ButtonLink>}
    />
  );
}
