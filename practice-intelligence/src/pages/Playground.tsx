import { Ellipsis, FileText, Flag } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { GiveUpDialog } from '@/components/challenges/GiveUpDialog';
import { TaskPanel } from '@/components/playground/TaskPanel';
import { ValidationDialog, type ValidationResult } from '@/components/playground/ValidationDialog';
import { Clock, Workspace, type WorkspaceHandle } from '@/components/playground/Workspace';
import { Button, Menu } from '@/components/ui';
import { briefings } from '@/data/briefings';
import { findChallenge } from '@/data/challenges';
import { findScenario } from '@/data/scenarios';
import { usePlayground } from '@/hooks/usePlayground';
import { useLearner, useStore } from '@/hooks/useStore';
import { isOpen, openSession, type OpenSession } from '@/services/playground';
import { buildAttempt } from '@/services/results';
import { resultPath } from '@/services/sessions';
import type { ChallengeSummary, Scenario } from '@/types';

export default function Playground() {
  const { challengeId } = useParams();
  const { activeSession } = useLearner();
  const { dispatch } = useStore();
  const challenge = findChallenge(challengeId);
  const scenario = findScenario(challengeId);
  const session = activeSession?.challengeId === challengeId ? activeSession : null;
  // Submitting ends the session, so where to go next has to be known before it disappears.
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    if (session && scenario && !isOpen(session)) dispatch({ type: 'update-session', session: openSession(session, scenario) });
  }, [session, scenario, dispatch]);

  if (result && !session) return <Navigate to={result} replace />;
  if (!challenge || !scenario || !session) return <Navigate to={`/challenges/${challengeId}`} replace />;
  return isOpen(session) ? <ChallengeWorkspace key={session.startedAt} challenge={challenge} scenario={scenario} session={session} onSubmit={setResult} /> : null;
}

interface ChallengeWorkspaceProps {
  challenge: ChallengeSummary;
  scenario: Scenario;
  session: OpenSession;
  /** Called with the address of the result. */
  onSubmit: (path: string) => void;
}

function ChallengeWorkspace({ challenge, scenario, session, onSubmit }: ChallengeWorkspaceProps) {
  const { dispatch } = useStore();
  const navigate = useNavigate();
  const [givingUp, setGivingUp] = useState(false);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const workspace = useRef<WorkspaceHandle>(null);
  const play = usePlayground(scenario, session, (next) => dispatch({ type: 'update-session', session: next }));
  const briefing = briefings[challenge.id]!;
  const goal = useMemo(() => ({ scenario: challenge.scenario, criteria: briefing.criteria }), [challenge, briefing]);
  const path = `/challenges/${challenge.id}`;
  const progress = `${play.met.size} of ${briefing.criteria.length}`;

  return (
    <>
      <Workspace
        ref={workspace}
        title={challenge.title}
        back={{ to: path, label: 'Back to the briefing' }}
        play={play}
        conceptIds={challenge.conceptIds}
        scenario={scenario}
        challenge={goal}
        brief={{ label: 'Task', content: <TaskPanel briefing={briefing} play={play} />, count: progress }}
        intro={
          <>
            You are in a folder with {play.files.join(' and ')}.
            <br />
            Type ls to look around, or help to see what works here.
          </>
        }
        status={
          <div className="flex shrink-0 items-center gap-1 font-medium text-muted md:gap-6">
            <span className="hidden md:inline">
              <Clock seconds={play.seconds} />
            </span>
            <span className="hidden tabular-nums md:inline">{progress} done</span>
            <Button variant="primary" size="sm" onClick={() => setValidation(play.validate())}>
              Validate
            </Button>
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
      <ValidationDialog
        criteria={briefing.criteria}
        result={validation}
        onClose={() => setValidation(null)}
        onUse={(command) => {
          setValidation(null);
          workspace.current?.insert(command);
        }}
        onSubmit={() => {
          const attempt = buildAttempt(validation!.session, scenario, challenge, new Date().toISOString());
          onSubmit(resultPath(attempt));
          dispatch({ type: 'complete-challenge', attempt });
        }}
      />
      <GiveUpDialog open={givingUp} onClose={() => setGivingUp(false)} />
    </>
  );
}
