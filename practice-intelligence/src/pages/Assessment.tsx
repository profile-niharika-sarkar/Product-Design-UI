import { BookOpen, Box, Circle, CircleCheck, Cloud, Container, Dumbbell, Network, Terminal, Workflow, type LucideIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { SceneThumb, isScene } from '@/art/Scene';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge, ButtonLink, Card, DifficultyBadge, ProgressBar, Ring, type Tone } from '@/components/ui';
import { findChallenge } from '@/data/challenges';
import { skills } from '@/data/skills';
import { useNow } from '@/hooks/useNow';
import { useLearner } from '@/hooks/useStore';
import { bandFor, challengesFor, conceptProgress, knowledgeGaps, levelHistory, type ConceptProgress, type ConceptStatus } from '@/services/assessment';
import { helpUsed } from '@/services/progress';
import { resultPath } from '@/services/sessions';
import { skillProgress, type SkillProgress } from '@/services/skills';
import { cx } from '@/utils/cx';
import { daysBefore, relativeDay } from '@/utils/dates';

const statuses: Record<ConceptStatus, { label: string; tone: Tone; icon: LucideIcon }> = {
  shown: { label: 'Shown', tone: 'success', icon: CircleCheck },
  practise: { label: 'Needs practice', tone: 'warning', icon: Dumbbell },
  studied: { label: 'Read about', tone: 'info', icon: BookOpen },
  new: { label: 'Not started', tone: 'neutral', icon: Circle },
};

const skillIcons: Record<string, LucideIcon> = { kubernetes: Box, docker: Container, linux: Terminal, networking: Network, cloud: Cloud, cicd: Workflow };

const tiles: Partial<Record<Tone, string>> = { success: 'bg-success/15 text-success-text', warning: 'bg-warning/15 text-warning-text', info: 'bg-info/20 text-info-text' };

export function Assessment() {
  const state = useLearner();
  const now = useNow();
  const [params] = useSearchParams();
  const rows = skillProgress(state.baseline, state.events, daysBefore(now, 30));
  const selected = rows.find(({ id }) => id === params.get('skill')) ?? rows[0]!;
  const gaps = knowledgeGaps(state);

  return (
    <>
      <PageHeader title="Skill Assessment" art="summit" description="What your solved challenges show you can do. Reading a lesson doesn’t raise a level, and a level never falls." />
      <div className="grid grid-cols-1 gap-6">
        {gaps.length > 0 && (
          <Card title="Where practice helps most" description="Ideas you’ve met but not yet shown you can use come first.">
            <ul className="grid grid-cols-1">
              {gaps.map((gap) => (
                <ConceptRow key={gap.concept.id} progress={gap} />
              ))}
            </ul>
          </Card>
        )}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <nav aria-label="Skills" className="reveal relative rounded-lg border border-line bg-card p-2">
            <ul className="grid gap-1 md:grid-cols-2 lg:grid-cols-1">
              {rows.map(({ id, name, level }) => (
                <li key={id}>
                  <Link
                    to={`?skill=${id}`}
                    replace
                    preventScrollReset
                    aria-current={id === selected.id || undefined}
                    className={cx('nav-item flex items-center gap-3 rounded-md px-3 py-3 transition-colors', id === selected.id ? 'bg-accent/12' : 'hover:bg-raised')}
                  >
                    <SkillIcon id={id} />
                    <div className="min-w-0 flex-1">
                      <ProgressBar label={name} value={level} valueText={`${level}, ${bandFor(level).name.toLowerCase()}`} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <SkillDetail key={selected.id} row={selected} chosen={params.has('skill')} now={now} />
        </div>
      </div>
    </>
  );
}

function SkillIcon({ id }: { id: string }) {
  const Icon = skillIcons[id] ?? Circle;
  return <Icon aria-hidden size={24} strokeWidth={1.75} className="shrink-0 text-accent-text" />;
}

function ConceptRow({ progress: { concept, status, evidence, next } }: { progress: ConceptProgress }) {
  const { label, tone, icon } = statuses[status];
  const Icon = icon;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3 first:pt-0 last:border-b-0 last:pb-0">
      <span aria-hidden className={cx('grid size-10 shrink-0 place-items-center rounded-md', tiles[tone] ?? 'bg-raised text-muted')}>
        <Icon size={20} />
      </span>
      <div className="min-w-[min(10rem,100%)] flex-1">
        <p className="font-medium">{concept.name}</p>
        <p className="text-muted">{evidence}</p>
      </div>
      <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 md:w-auto">
        <Badge tone={tone} icon={icon}>
          {label}
        </Badge>
        {next && (
          <ButtonLink to={next.to} size="sm">
            {next.label}
            <span className="sr-only">: {concept.name}</span>
          </ButtonLink>
        )}
      </div>
    </li>
  );
}

function SkillDetail({ row, chosen, now }: { row: SkillProgress; chosen: boolean; now: Date }) {
  const state = useLearner();
  const { meaning, name: band } = bandFor(row.level);
  const concepts = skills.find(({ id }) => id === row.id)!.concepts.map((concept) => conceptProgress(concept, state.events));
  const history = levelHistory(state, row.id);
  const raise = challengesFor(row.id, state.events);
  const heading = useRef<HTMLHeadingElement>(null);

  // Below the list on small screens, so a choice there has to bring it into view.
  useEffect(() => {
    if (chosen && window.matchMedia('(max-width: 63.99rem)').matches) heading.current?.scrollIntoView({ block: 'start' });
  }, [chosen]);

  return (
    <section aria-labelledby="skill" className="reveal relative grid grid-cols-1 gap-8 rounded-lg border border-line bg-card p-4 md:p-6">
      <header className="sky still -mx-4 -mt-4 flex flex-wrap items-center gap-6 rounded-t-lg border-b border-line p-4 md:-mx-6 md:-mt-6 md:p-6">
        <Ring part={row.level / 100} className="size-28 text-accent-text">
          <SkillIcon id={row.id} />
        </Ring>
        <div className="grid min-w-[min(14rem,100%)] flex-1 gap-1">
          <h2 id="skill" ref={heading} className="scroll-mt-24 text-title">
            {row.name}
          </h2>
          <p>
            <span className="font-semibold tabular-nums">
              {row.level} of 100, {band.toLowerCase()}.
            </span>{' '}
            <span className="text-muted">
              {meaning}
              {row.gained > 0 && ` Up ${row.gained} in the last 30 days.`}
            </span>
          </p>
        </div>
      </header>

      <section className="grid gap-4">
        <h3 className="text-heading">Concepts</h3>
        <ul className="grid grid-cols-1">
          {concepts.map((progress) => (
            <ConceptRow key={progress.concept.id} progress={progress} />
          ))}
        </ul>
      </section>

      <section className="grid gap-4">
        <h3 className="text-heading">How you got here</h3>
        {history.length === 0 ? (
          <p className="text-muted">You started at {Math.round(state.baseline[row.id])} and haven’t solved a challenge in this skill yet.</p>
        ) : (
          <ol className="grid grid-cols-1">
            {history.map(({ attempt, before, after }) => {
              const [from, to] = [Math.round(before[row.id]), Math.round(after[row.id])];
              return (
                <li key={attempt.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line py-3 first:pt-0">
                  <div className="min-w-[min(12rem,100%)] flex-1">
                    <Link to={resultPath(attempt)} className="tap-target inline-flex items-center font-medium underline underline-offset-4 hover:text-accent-text">
                      {findChallenge(attempt.challengeId)!.title}
                    </Link>
                    <p className="text-muted">
                      Scored {attempt.score.total}, {helpUsed(attempt).toLowerCase()}, {relativeDay(attempt.finishedAt, now)}
                    </p>
                  </div>
                  <p className={cx('tabular-nums', to > from ? 'font-medium text-success-text' : 'text-muted')}>{to > from ? `${from} to ${to}` : `Stayed at ${to}`}</p>
                </li>
              );
            })}
            <li className="flex justify-between gap-4 pt-3 text-muted">
              Starting level
              <span className="tabular-nums">{Math.round(state.baseline[row.id])}</span>
            </li>
          </ol>
        )}
      </section>

      <section className="grid gap-4">
        <h3 className="text-heading">Raise it next</h3>
        {raise.length === 0 ? (
          <p className="text-muted">You’ve solved every challenge for this skill. A better score on an earlier one can still raise it.</p>
        ) : (
          <ul className="grid grid-cols-1">
            {raise.map(({ id, title, difficulty, playable }) => (
              <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3 first:pt-0 last:border-b-0 last:pb-0">
                {isScene(id) && <SceneThumb name={id} />}
                <span className="min-w-[min(9rem,60%)] flex-1 font-medium">{title}</span>
                <div className="flex w-full flex-wrap items-center gap-2 md:w-auto md:gap-4">
                  <DifficultyBadge level={difficulty} />
                  {!playable && <Badge>Preview</Badge>}
                  <ButtonLink to={`/challenges/${id}`} size="sm" className="ml-auto">
                    Read the briefing<span className="sr-only">: {title}</span>
                  </ButtonLink>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="text-caption text-muted">Levels are this concept’s own estimate, not a certification.</p>
      </section>
    </section>
  );
}
