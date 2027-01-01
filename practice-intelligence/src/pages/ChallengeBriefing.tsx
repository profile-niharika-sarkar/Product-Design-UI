import { Target } from 'lucide-react';
import { useParams } from 'react-router';
import { findChallenge } from '@/data/challenges';
import { NotFound } from './NotFound';
import { Planned } from './Planned';

/** Until phase 4, links to a challenge land here with its real title and scenario. */
export function ChallengeBriefing() {
  const challenge = findChallenge(useParams().challengeId);
  if (!challenge) return <NotFound />;
  return (
    <Planned
      title={challenge.title}
      description={challenge.scenario}
      icon={Target}
      phase={4}
      contents={['Objectives, prerequisites and success criteria', 'How the score works', 'The button that starts the challenge']}
    />
  );
}
