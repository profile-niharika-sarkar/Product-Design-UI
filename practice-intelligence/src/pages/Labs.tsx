import { ArrowRight, Target } from 'lucide-react';
import { Scene, SceneThumb } from '@/art/Scene';
import type { SceneName } from '@/art/scenes';
import { PageHeader } from '@/components/layout/PageHeader';
import { ButtonLink, Card, Code } from '@/components/ui';
import { experiments } from '@/data/experiments';
import { useLearner } from '@/hooks/useStore';
import { useNow } from '@/hooks/useNow';
import { duration, plural, relativeDay } from '@/utils/dates';

/** One for each experiment, in the same order. */
const pictures: SceneName[] = ['crash-loop', 'release-never-live', 'network'];

export function Labs() {
  const now = useNow();
  const visits = useLearner().events.filter((event) => event.kind === 'lab-used');
  const last = visits.at(-1);
  const minutes = visits.reduce((sum, visit) => sum + visit.minutes, 0);

  return (
    <>
      <PageHeader title="Practice Labs" art="lab" description="A safe place to try commands. No score, no timer, and nothing you can break for good." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="reveal relative flex flex-col gap-6 rounded-lg border border-line bg-card p-4 md:p-6">
          <div aria-hidden className="sky -mx-4 -mt-4 h-64 rounded-t-lg border-b border-line md:-mx-6 md:-mt-6">
            <Scene name="cluster" className="absolute inset-x-0 -inset-y-[5%] h-[110%] w-full" />
          </div>
          <div className="grid gap-2">
            <h2 className="text-title">Kubernetes sandbox</h2>
            <p className="max-w-[60ch] text-muted">
              A small simulated cluster with a healthy web application: one Deployment with two pods, and a Service in front of it. It starts fresh each time.
            </p>
          </div>
          <p className="text-muted">
            {last ? `${plural(visits.length, 'visit')}, ${duration(minutes)} in total. Last opened ${relativeDay(last.at, now)}.` : 'You haven’t opened it yet.'}
          </p>
          <div className="mt-auto flex flex-wrap gap-2">
            <ButtonLink to="/labs/kubernetes-sandbox" variant="primary" size="lg" iconEnd={ArrowRight}>
              Open the sandbox
            </ButtonLink>
          </div>
        </section>
        <Card
          title="Three things to try"
          footer={
            <ButtonLink to="/challenges?playable=1" variant="ghost" size="sm" icon={Target} className="-ml-3">
              Prefer a goal? See playable challenges
            </ButtonLink>
          }
        >
          <ul className="grid grid-cols-1 gap-4">
            {experiments.map(({ title, commands }, index) => (
              <li key={title} className="flex items-center gap-4">
                <SceneThumb name={pictures[index]!} className="h-20 w-24" />
                <div className="grid min-w-0 flex-1 grid-cols-1 justify-items-start gap-1">
                  <p className="font-medium">{title}</p>
                  <Code>{commands[1]}</Code>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
