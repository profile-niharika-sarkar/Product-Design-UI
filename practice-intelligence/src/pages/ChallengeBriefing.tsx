import { Circle } from 'lucide-react';
import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import { isScene } from '@/art/Scene';
import { AttemptHistory } from '@/components/challenges/AttemptHistory';
import { ScoringTable } from '@/components/challenges/ScoringTable';
import { StartPanel } from '@/components/challenges/StartPanel';
import { PageHeader } from '@/components/layout/PageHeader';
import { CodeBlock } from '@/components/terminal/Terminal';
import { Code, Disclosure, RichText } from '@/components/ui';
import { briefings } from '@/data/briefings';
import { findChallenge } from '@/data/challenges';
import { useNow } from '@/hooks/useNow';
import { useLearner } from '@/hooks/useStore';
import { attemptsFor } from '@/services/sessions';
import { NotFound } from './NotFound';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid grid-cols-1 gap-3">
    <h2 className="text-heading">{title}</h2>
    {children}
  </section>
);

export function ChallengeBriefing() {
  const { challengeId } = useParams();
  const challenge = findChallenge(challengeId);
  const briefing = briefings[challengeId ?? ''];
  const { events } = useLearner();
  const now = useNow();
  if (!challenge || !briefing) return <NotFound />;
  const attempts = attemptsFor(events, challenge.id);

  return (
    <>
      <PageHeader title={challenge.title} description={challenge.scenario} art={isScene(challenge.id) ? challenge.id : 'arena'} />
      {/* The panel comes first in reading order, so on a phone the facts and Start sit above the detail. */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_352px] lg:gap-12">
        <div className="lg:col-start-2 lg:row-start-1">
          <div className="lg:sticky lg:top-24">
            <StartPanel key={challenge.id} challenge={challenge} />
          </div>
        </div>
        <div className="grid max-w-[72ch] grid-cols-1 content-start gap-10 lg:col-start-1 lg:row-start-1">
          <Section title="Your task">
            {briefing.task.map((paragraph) => (
              <p key={paragraph} className="text-reading">
                <RichText>{paragraph}</RichText>
              </p>
            ))}
          </Section>

          <Section title="You succeed when">
            <ul className="grid gap-3">
              {briefing.criteria.map(({ id, label, verifyWith }) => (
                <li key={id} className="flex items-start gap-3">
                  <Circle aria-hidden size={16} className="mt-0.5 shrink-0 text-muted" />
                  <span className="grid gap-1">
                    <span>
                      <RichText>{label}</RichText>
                    </span>
                    <span className="text-caption text-muted">
                      Check with <Code>{verifyWith}</Code>
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-muted">Any route to this result counts. There is no required list of commands.</p>
          </Section>

          <Section title="What you will practise">
            <ul className="grid list-disc gap-1 pl-5 marker:text-muted">
              {briefing.objectives.map((objective) => (
                <li key={objective}>{objective}</li>
              ))}
            </ul>
          </Section>

          <Section title="Expected outcome">
            <p>
              <RichText>{briefing.expectedOutcome}</RichText>
            </p>
            <CodeBlock label="When it works" code={briefing.expectedOutput} />
          </Section>

          {attempts.length > 0 && (
            <Section title="Your attempts">
              <AttemptHistory attempts={attempts} now={now} />
            </Section>
          )}

          <div className="border-t border-line">
            <Disclosure title="How the score works">
              <div className="text-ink">
                <ScoringTable />
              </div>
            </Disclosure>
          </div>
        </div>
      </div>
    </>
  );
}
