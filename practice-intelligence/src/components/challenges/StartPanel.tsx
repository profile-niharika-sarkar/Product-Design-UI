import { CircleCheck, CircleDashed, Play } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Alert, Button, ButtonLink, Card, ConfirmDialog, DifficultyBadge, Modal, StatusBadge } from '@/components/ui';
import { findChallenge } from '@/data/challenges';
import { findLesson, lessonPath } from '@/data/kubernetesPath';
import { skillName } from '@/data/skills';
import { useNow } from '@/hooks/useNow';
import { useLearner, useStore } from '@/hooks/useStore';
import { completedLessonIds } from '@/services/progress';
import { recommend } from '@/services/recommendations';
import { bestScore, challengeStatus } from '@/services/sessions';
import type { ChallengeSummary } from '@/types';

/** The decision at the side of a briefing: the facts needed to make it, and the one main action. */
export function StartPanel({ challenge }: { challenge: ChallengeSummary }) {
  const state = useLearner();
  const done = completedLessonIds(state.events);
  const prerequisites = challenge.prerequisiteLessonIds.flatMap((id) => findLesson(id) ?? []);
  const missing = prerequisites.filter(({ lesson }) => !done.has(lesson.id));
  const status = challengeStatus(state, challenge.id);
  const best = bestScore(state.events, challenge.id);

  const facts = [
    ['Difficulty', <DifficultyBadge level={challenge.difficulty} />],
    ['Time', `About ${challenge.targetMinutes} min`],
    ['Skills', [challenge.primarySkill, ...challenge.secondarySkills].map(skillName).join(', ')],
    ...(best === undefined ? [] : [['Your best', `${best} out of 100`] as const]),
  ] as const;

  return (
    <Card title="At a glance" action={status === 'not-started' ? undefined : <StatusBadge state={status} />}>
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-2">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="border-t border-line pt-4">
        <h3 className="mb-2 font-medium">Prerequisites</h3>
        {prerequisites.length === 0 ? (
          <p className="text-muted">None</p>
        ) : (
          <ul className="grid gap-1">
            {prerequisites.map(({ module, lesson }) => {
              const complete = done.has(lesson.id);
              const Icon = complete ? CircleCheck : CircleDashed;
              return (
                <li key={lesson.id}>
                  <Link to={lessonPath(module.id, lesson.id)} className="tap-target flex items-center gap-2 rounded-sm py-1 hover:text-accent-text">
                    <Icon aria-hidden size={16} className={complete ? 'text-success' : 'text-warning'} />
                    <span className="flex-1">{lesson.title}</span>
                    <span className="text-caption text-muted">{complete ? 'Completed' : 'To do'}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {challenge.playable ? <StartActions challenge={challenge} missing={missing} retry={status === 'completed' || status === 'unfinished'} /> : <PreviewNotice />}
    </Card>
  );
}

function StartActions({
  challenge,
  missing,
  retry,
}: {
  challenge: ChallengeSummary;
  missing: NonNullable<ReturnType<typeof findLesson>>[];
  retry: boolean;
}) {
  const state = useLearner();
  const { dispatch } = useStore();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<'switch' | 'give-up' | null>(null);
  const active = findChallenge(state.activeSession?.challengeId);
  const playPath = `/challenges/${challenge.id}/play`;
  const tried = (state.activeSession?.history.length ?? 0) > 0;
  const consequence = tried ? 'It will be recorded as unfinished, and you can start it again later.' : 'You haven’t run anything yet, so nothing is recorded.';

  const start = () => {
    dispatch({ type: 'start-challenge', challengeId: challenge.id, at: new Date().toISOString() });
    navigate(playPath);
  };

  if (active?.id === challenge.id) {
    return (
      <div className="grid gap-2">
        <ButtonLink to={playPath} variant="primary" size="lg" icon={Play}>
          Resume challenge
        </ButtonLink>
        <Button variant="ghost" onClick={() => setDialog('give-up')}>
          Give up
        </Button>
        <ConfirmDialog
          open={dialog === 'give-up'}
          onClose={() => setDialog(null)}
          onConfirm={() => dispatch({ type: 'abandon-challenge', at: new Date().toISOString() })}
          title="Give up on this challenge?"
          confirmLabel="Give up"
          cancelLabel="Keep going"
          destructive
        >
          Your terminal and files are cleared. {consequence}
        </ConfirmDialog>
      </div>
    );
  }

  const [first] = missing;
  return (
    <div className="grid gap-3">
      {first && (
        <Alert tone="warning" title={missing.length === 1 ? 'One lesson to do first' : `${missing.length} lessons to do first`}>
          You can start anyway, but this challenge builds on {missing.length === 1 ? 'it' : 'them'}.
        </Alert>
      )}
      {first && (
        <ButtonLink to={lessonPath(first.module.id, first.lesson.id)} variant="primary" size="lg">
          Go to “{first.lesson.title}”
        </ButtonLink>
      )}
      <Button variant={first ? 'secondary' : 'primary'} size="lg" icon={Play} onClick={() => (active ? setDialog('switch') : start())}>
        {first ? 'Start anyway' : retry ? 'Try again' : 'Start challenge'}
      </Button>
      <p className="text-caption text-muted">Runs in a simulated environment in your browser. Your place is saved if you leave.</p>

      <Modal
        open={dialog === 'switch'}
        onClose={() => setDialog(null)}
        title="Another challenge is in progress"
        footer={
          <>
            <Button onClick={start}>Give it up and start this one</Button>
            <Button data-autofocus variant="primary" onClick={() => active && navigate(`/challenges/${active.id}/play`)}>
              Resume the other
            </Button>
          </>
        }
      >
        <p className="text-muted">
          You can work on one at a time. If you start this one, “{active?.title}” is given up. {consequence}
        </p>
      </Modal>
    </div>
  );
}

function PreviewNotice() {
  const state = useLearner();
  const now = useNow();
  const alternative = findChallenge(recommend(state, now)[0]?.challengeId);
  return (
    <div className="grid gap-3">
      <Alert tone="info" title="Briefing only">
        This one can’t be played in the prototype.
      </Alert>
      {alternative && (
        <ButtonLink to={`/challenges/${alternative.id}`} className="h-auto! min-h-10 py-2 text-center whitespace-normal!">
          Try “{alternative.title}”
        </ButtonLink>
      )}
    </div>
  );
}
