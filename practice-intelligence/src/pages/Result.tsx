import { ArrowRight, Award, CircleCheck, RotateCcw, TrendingUp } from 'lucide-react';
import { Navigate, useParams } from 'react-router';
import { ScoreBreakdown } from '@/components/challenges/ScoreBreakdown';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge, ButtonLink, Card, ProgressBar, RichText } from '@/components/ui';
import { briefings } from '@/data/briefings';
import { findChallenge } from '@/data/challenges';
import { findScenario } from '@/data/scenarios';
import { skillName } from '@/data/skills';
import { useNow } from '@/hooks/useNow';
import { useLearner } from '@/hooks/useStore';
import { achievements } from '@/services/achievements';
import { deepestHint } from '@/services/hints';
import { attemptsIn, usedSolution } from '@/services/progress';
import { recommend } from '@/services/recommendations';
import { explainScore } from '@/services/results';
import { levelSteps } from '@/services/skills';
import type { Attempt, ChallengeSummary, Scenario } from '@/types';
import { duration, plural, relativeDay } from '@/utils/dates';

export default function Result() {
  const { challengeId, attemptId } = useParams();
  const attempt = attemptsIn(useLearner().events).find((item) => item.id === attemptId && item.challengeId === challengeId);
  const challenge = findChallenge(challengeId);
  if (!attempt || !challenge) return <Navigate to={`/challenges/${challengeId}`} replace />;
  return <ResultView key={attempt.id} attempt={attempt} challenge={challenge} scenario={findScenario(challengeId)} />;
}

function ResultView({ attempt, challenge, scenario }: { attempt: Attempt; challenge: ChallengeSummary; scenario: Scenario | undefined }) {
  const state = useLearner();
  const now = useNow();
  const solved = attempt.outcome === 'completed';
  const attempts = attemptsIn(state.events).filter((item) => item.challengeId === challenge.id);
  const earlier = attempts.slice(0, attempts.indexOf(attempt)).filter((item) => item.outcome === 'completed');
  const best = earlier.length > 0 ? Math.max(...earlier.map((item) => item.score.total)) : undefined;
  const earned = achievements(state.events).filter((item) => item.earnedAt === attempt.finishedAt);
  const { total } = attempt.score;

  const compared =
    best === undefined ? null : total > best ? `Your best so far. Before this it was ${best}.` : total === best ? 'The same as your best before.' : `Your best before this was ${best}.`;

  return (
    <>
      <PageHeader
        title={solved ? 'Challenge solved' : 'Challenge left unfinished'}
        documentTitle={`Result: ${challenge.title}`}
        description={`${challenge.title}, ${relativeDay(attempt.finishedAt, now)}.`}
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_352px]">
        <div className="grid grid-cols-1 gap-6 lg:row-span-2">
          {solved ? (
            <Card>
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
                <div>
                  <h2 className="font-medium text-muted">Your score</h2>
                  <p className="tabular-nums">
                    <span className="text-display">{total}</span> <span className="text-muted">out of 100</span>
                  </p>
                </div>
                {compared && <p className="text-muted">{compared}</p>}
              </div>
              <ScoreBreakdown parts={explainScore(attempt, challenge, scenario?.planted.length)} />
            </Card>
          ) : (
            <Card title="No score this time">
              <p className="max-w-[60ch] text-muted">Only a working result is scored. Leaving doesn’t lower any skill, and what you learned still counts next time.</p>
            </Card>
          )}
          <Faults attempt={attempt} scenario={scenario} />
          <Card title="In numbers">
            <dl className="grid grid-cols-2 gap-4 md:grid-cols-4 cramped:grid-cols-1">
              {[
                ['Time', duration(attempt.elapsedSeconds / 60)],
                ['Commands', attempt.commandsRun],
                ['Hints', attempt.hintsUsed.length],
                ['Validations', attempt.validationAttempts],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-heading tabular-nums first-letter:uppercase">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>

        {/* After the score in reading order on a phone, beside it on a desktop. */}
        <div className="grid grid-cols-1 gap-6">
          <NextStep attempt={attempt} challenge={challenge} now={now} />
          {solved && <SkillChange attempt={attempt} challenge={challenge} />}
          {earned.length > 0 && (
            <Card title={earned.length === 1 ? 'New achievement' : 'New achievements'}>
              <ul className="grid grid-cols-1 gap-3">
                {earned.map(({ id, title, description }) => (
                  <li key={id} className="flex items-start gap-3">
                    <Award aria-hidden size={20} className="shrink-0 text-warning" />
                    <div>
                      <p className="font-medium">{title}</p>
                      <p className="text-muted">{description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {solved && scenario && (
            <Card title="What was checked">
              <ul className="grid grid-cols-1 gap-3">
                {briefings[challenge.id]!.criteria.map(({ id, label }) => (
                  <li key={id} className="flex items-start gap-3">
                    <CircleCheck aria-hidden size={20} className="shrink-0 text-success" />
                    <span>
                      <RichText>{label}</RichText>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

/** What went wrong along the way, as experience rather than as mistakes. */
function Faults({ attempt, scenario }: { attempt: Attempt; scenario: Scenario | undefined }) {
  const met = scenario?.errors.filter(({ id }) => attempt.errorsSeen.includes(id)) ?? [];
  if (met.length === 0) return null;
  return (
    <Card title="Problems you worked through" description="Running into these is the point. They don’t cost anything.">
      <ul className="grid grid-cols-1">
        {met.map(({ id, title, message }) => {
          const deepest = deepestHint(attempt.hintsUsed, id);
          return (
            <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3 first:pt-0 last:border-b-0 last:pb-0">
              <div className="min-w-[min(12rem,100%)] flex-1">
                <p className="font-medium">{title}</p>
                <p className="font-mono text-caption text-muted">{message}</p>
              </div>
              {attempt.diagnosed?.includes(id) && (
                <Badge tone="success" icon={CircleCheck}>
                  Diagnosed
                </Badge>
              )}
              <span className="text-muted">{deepest === 0 ? 'No hints' : deepest === 3 ? 'Full solution' : plural(deepest, 'hint')}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function NextStep({ attempt, challenge, now }: { attempt: Attempt; challenge: ChallengeSummary; now: Date }) {
  const state = useLearner();
  const retry = attempt.outcome === 'abandoned' || usedSolution(attempt);
  const [best, second] = recommend(state, now);
  const suggestion = best?.challengeId === challenge.id ? second : best;
  const next = findChallenge(suggestion?.challengeId);
  const again = challenge.playable && (
    <ButtonLink to={`/challenges/${challenge.id}`} variant={retry || !next ? 'primary' : 'ghost'} icon={RotateCcw}>
      {usedSolution(attempt) ? 'Try again without help' : 'Try again'}
    </ButtonLink>
  );

  if (retry && challenge.playable) {
    return (
      <Card title="Next: the same one, unaided">
        <p className="text-muted">
          {usedSolution(attempt) ? 'You saw the full solution this time. Doing it again from memory is what makes it stick.' : 'You know what you are facing now. Pick it up again whenever you like.'}
        </p>
        <div className="flex flex-wrap gap-2">
          {again}
          {next && (
            <ButtonLink to={`/challenges/${next.id}`} variant="ghost">
              Or try “{next.title}”
            </ButtonLink>
          )}
        </div>
      </Card>
    );
  }
  return (
    <Card title={next ? `Next: ${next.title}` : 'Next'}>
      <p className="text-muted">{next ? suggestion!.reasons[0]?.text : 'You’ve done every challenge you are ready for. The next lesson opens more.'}</p>
      <div className="flex flex-wrap gap-2">
        {next ? (
          <ButtonLink to={`/challenges/${next.id}`} variant="primary" iconEnd={ArrowRight}>
            Read the briefing
          </ButtonLink>
        ) : (
          <ButtonLink to="/learning">Go to My Learning</ButtonLink>
        )}
        {again}
      </div>
    </Card>
  );
}

function SkillChange({ attempt, challenge }: { attempt: Attempt; challenge: ChallengeSummary }) {
  const state = useLearner();
  const step = levelSteps(state.baseline, state.events).find((item) => item.attempt.id === attempt.id);
  if (!step) return null;
  const rows = [challenge.primarySkill, ...challenge.secondarySkills].map((id) => ({ id, before: Math.round(step.before[id]), after: Math.round(step.after[id]) }));
  return (
    <Card title="Skills" footer={<ButtonLink to={`/assessment?skill=${challenge.primarySkill}`} size="sm" variant="ghost" className="-ml-3">See your assessment</ButtonLink>}>
      {rows.map(({ id, before, after }) => (
        <div key={id} className="grid gap-2">
          <ProgressBar label={skillName(id)} value={after} valueText={`${after} of 100`} />
          <p className="flex items-center gap-1.5 text-caption text-muted">
            {after > before ? (
              <>
                <TrendingUp aria-hidden size={14} className="text-success-text" />
                Up {after - before}, from {before}
              </>
            ) : (
              `Stays at ${after}. This result fits what you had already shown.`
            )}
          </p>
        </div>
      ))}
    </Card>
  );
}
