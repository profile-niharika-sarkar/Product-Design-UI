import { Ellipsis, FileText, Flag } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { GiveUpDialog } from '@/components/challenges/GiveUpDialog';
import { TaskPanel } from '@/components/playground/TaskPanel';
import { Clock, Workspace } from '@/components/playground/Workspace';
import { Menu } from '@/components/ui';
import { briefings } from '@/data/briefings';
import { findChallenge } from '@/data/challenges';
import { findScenario } from '@/data/scenarios';
import { usePlayground } from '@/hooks/usePlayground';
import { useLearner, useStore } from '@/hooks/useStore';
import { isOpen, openSession, type OpenSession } from '@/services/playground';
import type { ChallengeSummary, Scenario } from '@/types';

export default function Playground() {
  const { challengeId } = useParams();
  const { activeSession } = useLearner();
  const { dispatch } = useStore();
  const challenge = findChallenge(challengeId);
  const scenario = findScenario(challengeId);
  const session = activeSession?.challengeId === challengeId ? activeSession : null;

  useEffect(() => {
    if (session && scenario && !isOpen(session)) dispatch({ type: 'update-session', session: openSession(session, scenario) });
  }, [session, scenario, dispatch]);

  if (!challenge || !scenario || !session) return <Navigate to={`/challenges/${challengeId}`} replace />;
  return isOpen(session) ? <ChallengeWorkspace key={session.startedAt} challenge={challenge} scenario={scenario} session={session} /> : null;
}

function ChallengeWorkspace({ challenge, scenario, session }: { challenge: ChallengeSummary; scenario: Scenario; session: OpenSession }) {
  const { dispatch } = useStore();
  const navigate = useNavigate();
  const [givingUp, setGivingUp] = useState(false);
  const play = usePlayground(scenario, session, (next) => dispatch({ type: 'update-session', session: next }));
  const briefing = briefings[challenge.id]!;
  const goal = useMemo(() => ({ scenario: challenge.scenario, criteria: briefing.criteria }), [challenge, briefing]);
  const path = `/challenges/${challenge.id}`;

  return (
    <>
      <Workspace
        title={challenge.title}
        back={{ to: path, label: 'Back to the briefing' }}
        play={play}
        conceptIds={challenge.conceptIds}
        scenario={scenario}
        challenge={goal}
        brief={{ label: 'Task', content: <TaskPanel briefing={briefing} play={play} /> }}
        intro={
          <>
            You are in a folder with {play.files.join(' and ')}.
            <br />
            Type ls to look around, or help to see what works here.
          </>
        }
        status={
          <div className="flex shrink-0 items-center gap-3 font-medium text-muted md:gap-6">
            <span className="hidden md:inline">
              <Clock seconds={play.seconds} />
            </span>
            <span className="tabular-nums">
              {play.met.size} of {briefing.criteria.length}
              <span className="sr-only md:not-sr-only"> done</span>
            </span>
            <Menu
              label="Challenge options"
              className="tap-target grid size-10 place-items-center rounded-md transition-colors hover:bg-card hover:text-ink"
              trigger={
                <>
                  <Ellipsis aria-hidden size={20} />
                  <span className="sr-only">Challenge options</span>
                </>
              }
              items={[
                { label: 'Read the briefing', icon: FileText, onSelect: () => navigate(path) },
                { label: 'Give up', icon: Flag, destructive: true, separated: true, onSelect: () => setGivingUp(true) },
              ]}
            />
          </div>
        }
      />
      <GiveUpDialog open={givingUp} onClose={() => setGivingUp(false)} />
    </>
  );
}
