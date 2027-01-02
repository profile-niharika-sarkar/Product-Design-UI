import { CalendarDays, Clock, Sparkles, Target, type LucideIcon } from 'lucide-react';
import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ChartFigure } from '@/components/analytics/ChartFigure';
import { ScoreBreakdown } from '@/components/challenges/ScoreBreakdown';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, ButtonLink, Card, EmptyState, RadioGroup, Skeleton, StatusBadge } from '@/components/ui';
import { findChallenge } from '@/data/challenges';
import { useNow } from '@/hooks/useNow';
import { useLearner } from '@/hooks/useStore';
import { analyse, periods, trendNeeds, type PartId, type Period, type Trend } from '@/services/analytics';
import { helpUsed, streak } from '@/services/progress';
import { SceneThumb, isScene } from '@/art/Scene';
import { resultPath } from '@/services/sessions';
import type { Attempt } from '@/types';
import { duration, plural, relativeDay } from '@/utils/dates';

const ActivityChart = lazy(() => import('@/components/analytics/ActivityChart'));
const AttemptChart = lazy(() => import('@/components/analytics/AttemptChart'));

type Analysis = ReturnType<typeof analyse>;

export function Analytics() {
  const { events } = useLearner();
  const now = useNow();
  const [params, setParams] = useSearchParams();
  const days = periods.find((period) => String(period) === params.get('days')) ?? 30;
  const data = analyse(events, now, days);
  const empty = data.current.activeDays === 0;

  return (
    <>
      <PageHeader
        title="Learning Analytics"
        art="pulse"
        description="Your habits, and whether you need less help over time."
        actions={
          <RadioGroup
            label="Show the last"
            value={String(days)}
            onChange={(value) => setParams({ days: value }, { replace: true })}
            options={periods.map((period) => ({ value: String(period), label: `${period} days` }))}
          />
        }
      />
      {empty ? (
        <EmptyState
          icon={CalendarDays}
          title={`Nothing in the last ${days} days`}
          action={
            data.hasOlder && days < 90 ? (
              <Button onClick={() => setParams({ days: '90' }, { replace: true })}>Show 90 days</Button>
            ) : (
              <ButtonLink to="/learning">Go to My Learning</ButtonLink>
            )
          }
        >
          Lessons, labs and challenges are counted here as you do them.
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          <Totals data={data} days={days} />
          <Activity data={data} days={days} streakDays={streak(events, now).days} />
          {data.attempts.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No challenges in this period" action={<ButtonLink to="/challenges">See what fits you</ButtonLink>}>
              Solve one to see your scores, and how much help you needed.
            </EmptyState>
          ) : (
            <>
              {data.solved.length > 0 && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <HelpOverTime data={data} />
                  <ScoresOverTime data={data} />
                </div>
              )}
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
                <Attempts key={days} attempts={data.attempts} now={now} />
                {data.solved.length > 0 && <WherePointsGo data={data} />}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}

function Totals({ data: { current, previous }, days }: { data: Analysis; days: Period }) {
  const change = (now: number, before: number | undefined, format: (value: number) => string) => {
    if (before === undefined) return undefined;
    const difference = Math.round(now) - Math.round(before);
    return difference === 0 ? 'Same as before' : `${format(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} than before`;
  };
  const fewer = (text: string | undefined) => text?.replace(' less ', ' fewer ');
  const items: { icon: LucideIcon; label: string; value: string; note?: string }[] = [
    { icon: Clock, label: 'Time spent', value: duration(current.minutes), note: change(current.minutes, previous?.minutes, duration) },
    { icon: CalendarDays, label: 'Active days', value: `${current.activeDays} of ${days}`, note: fewer(change(current.activeDays, previous?.activeDays, String)) },
    {
      icon: Target,
      label: 'Challenges solved',
      value: current.attempts === 0 ? 'None tried' : `${current.solved} of ${current.attempts}`,
      note: fewer(change(current.solved, previous?.solved, String)),
    },
    {
      icon: Sparkles,
      label: 'Solved without hints',
      value: current.solved === 0 ? 'None yet' : `${current.unaided} of ${current.solved}`,
      note: fewer(change(current.unaided, previous?.unaided, String)),
    },
  ];
  return (
    <Card title={`Last ${days} days`} description={previous ? `“Before” means the ${days} days before these.` : 'You haven’t been learning long enough to compare this with an earlier period.'}>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
        {items.map(({ icon: Icon, label, value, note }) => (
          <div key={label} className="grid content-start gap-0.5">
            <dt className="grid gap-3 text-muted">
              <span aria-hidden className="arrive grid size-11 place-items-center rounded-md bg-accent/12 text-accent-text">
                <Icon size={22} />
              </span>
              {label}
            </dt>
            <dd className="text-title tabular-nums">{value}</dd>
            {note && <dd className="text-caption text-muted">{note}</dd>}
          </div>
        ))}
      </dl>
    </Card>
  );
}

function Activity({ data: { buckets, current }, days, streakDays }: { data: Analysis; days: Period; streakDays: number }) {
  const weekly = days > 30;
  const sum = (key: 'lessons' | 'practice') => buckets.reduce((total, bucket) => total + bucket[key], 0);
  const share = Math.round((sum('practice') / current.minutes) * 100);
  return (
    <Card title="When you learn">
      <ChartFigure
        summary={
          <>
            <span className="font-semibold">{share}% of your time was hands-on practice.</span>{' '}
            <span className="text-muted">{streakDays > 1 ? `You’re on a run of ${streakDays} days in a row.` : 'Short, regular sessions stick better than one long one.'}</span>
          </>
        }
        legend={[
          { name: 'Lessons', color: '--color-chart-lessons' },
          { name: 'Practice', color: '--color-chart-practice' },
        ]}
        table={{
          columns: [weekly ? 'Week' : 'Day', 'Lessons', 'Practice'],
          rows: buckets.map(({ title, lessons, practice }) => [title, duration(lessons), duration(practice)]),
        }}
      >
        <Suspense fallback={<Skeleton className="h-56" />}>
          <ActivityChart buckets={buckets} per={weekly ? 'week' : 'day'} />
        </Suspense>
      </ChartFigure>
    </Card>
  );
}

const tooFew = (solved: number) => `${plural(trendNeeds - solved, 'more solved challenge')} in this period and you’ll see a direction here.`;
const oneDecimal = (value: number) => String(Math.round(value * 10) / 10);

/** "Down from 2.5 earlier in this period", or that nothing moved. */
function direction({ before, lately }: Trend, format: (value: number) => string) {
  const [from, to] = [format(before), format(lately)];
  return from === to ? 'the same as earlier in this period' : `${lately > before ? 'up' : 'down'} from ${from} earlier in this period`;
}

function HelpOverTime({ data: { solved, hints } }: { data: Analysis }) {
  return (
    <AttemptFigure
      title="Do you need less help?"
      measure="hints"
      solved={solved}
      joined={hints !== undefined}
      column="Hints"
      summary={
        hints ? (
          <>
            <span className="font-semibold">
              {oneDecimal(hints.lately)} {hints.lately === 1 ? 'hint' : 'hints'} per challenge lately,
            </span>{' '}
            <span className="text-muted">{direction(hints, oneDecimal)}.</span>
          </>
        ) : (
          <span className="text-muted">{tooFew(solved.length)}</span>
        )
      }
    />
  );
}

function ScoresOverTime({ data: { solved, scores } }: { data: Analysis }) {
  const whole = (value: number) => String(Math.round(value));
  return (
    <AttemptFigure
      title="Are your scores rising?"
      measure="score"
      solved={solved}
      joined={scores !== undefined}
      column="Score"
      summary={
        scores ? (
          <>
            <span className="font-semibold">{whole(scores.lately)} out of 100 on average lately,</span> <span className="text-muted">{direction(scores, whole)}.</span>
          </>
        ) : (
          <span className="text-muted">{tooFew(solved.length)}</span>
        )
      }
    />
  );
}

interface AttemptFigureProps {
  title: string;
  measure: 'score' | 'hints';
  solved: Attempt[];
  joined: boolean;
  column: string;
  summary: ReactNode;
}

function AttemptFigure({ title, measure, solved, joined, column, summary }: AttemptFigureProps) {
  const navigate = useNavigate();
  return (
    <Card title={title}>
      <ChartFigure
        summary={summary}
        table={{
          columns: ['Solved', 'Challenge', column],
          rows: solved.map((attempt) => [
            new Date(attempt.finishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
            findChallenge(attempt.challengeId)?.title ?? '',
            measure === 'score' ? attempt.score.total : attempt.hintsUsed.length,
          ]),
        }}
      >
        <Suspense fallback={<Skeleton className="h-56" />}>
          <AttemptChart
            attempts={solved}
            measure={measure}
            joined={joined}
            onOpen={(id) => {
              const attempt = solved.find((item) => item.id === id);
              if (attempt) navigate(resultPath(attempt));
            }}
          />
        </Suspense>
      </ChartFigure>
    </Card>
  );
}

const shown = 5;

function Attempts({ attempts, now }: { attempts: Attempt[]; now: Date }) {
  const [all, setAll] = useState(false);
  return (
    <Card title="Your attempts" description="Open one to see how its score came about.">
      <ul className="grid grid-cols-1">
        {(all ? attempts : attempts.slice(0, shown)).map((attempt) => (
          <li key={attempt.id} className="flex items-center justify-between gap-4 border-b border-line py-3 cramped:flex-wrap first:pt-0 last:border-b-0 last:pb-0">
            {isScene(attempt.challengeId) && <SceneThumb name={attempt.challengeId} />}
            <div className="min-w-0 flex-1">
              <Link to={resultPath(attempt)} className="tap-target inline-flex items-center font-medium underline underline-offset-4 hover:text-accent-text">
                {findChallenge(attempt.challengeId)?.title}
              </Link>
              <p className="text-muted">
                <span className="inline-block first-letter:uppercase">{relativeDay(attempt.finishedAt, now)}</span>, {duration(attempt.elapsedSeconds / 60)}, {helpUsed(attempt).toLowerCase()}
              </p>
            </div>
            {attempt.outcome === 'completed' ? (
              <p className="whitespace-nowrap tabular-nums">
                <span className="text-heading">{attempt.score.total}</span> <span className="text-muted">of 100</span>
              </p>
            ) : (
              <StatusBadge state="unfinished" />
            )}
          </li>
        ))}
      </ul>
      {attempts.length > shown && (
        <Button size="sm" aria-expanded={all} onClick={() => setAll(!all)} className="self-start">
          {all ? 'Show fewer' : `Show all ${attempts.length}`}
        </Button>
      )}
    </Card>
  );
}

const partText: Record<PartId, { name: string; advice: string }> = {
  correctness: { name: 'Correct result', advice: 'You only get a score when everything works, so this is always full.' },
  independence: { name: 'Independence', advice: 'After a hint, try one more command before you open the next.' },
  diagnosis: { name: 'Diagnosis', advice: 'Look at events, logs or endpoints before you change anything.' },
  pace: { name: 'Pace', advice: 'The smallest part, and it improves by itself with practice.' },
};

function WherePointsGo({ data: { parts, solved } }: { data: Analysis }) {
  const [worst] = parts;
  const lossless = !worst || worst.lost < 0.05;
  return (
    <Card
      title="Where your points go"
      description={lossless ? 'You kept every point in this period.' : `Most are lost on ${partText[worst.id].name.toLowerCase()}. Averages from ${plural(solved.length, 'solved challenge')}, biggest loss first.`}
    >
      <ScoreBreakdown parts={parts.map(({ id, average, of, lost }) => ({ id, name: partText[id].name, points: Math.round(average * 10) / 10, of, why: lost < 0.05 && id !== 'correctness' ? 'You kept all of these.' : partText[id].advice }))} />
    </Card>
  );
}
