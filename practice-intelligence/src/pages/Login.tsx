import { ArrowRight } from 'lucide-react';
import { Navigate, useLocation } from 'react-router';
import { AssistantMark } from '@/components/assistant/AssistantMark';
import { Avatar, Brand } from '@/components/layout/Brand';
import { usePageTitle } from '@/components/layout/PageHeader';
import { Button, DifficultyBadge } from '@/components/ui';
import { personaIds, personas } from '@/data/personas';
import { useStore } from '@/hooks/useStore';

/** What the playground prints for the first fault, and what the assistant makes of it. */
const Glimpse = () => (
  <figure aria-hidden className="hidden overflow-hidden rounded-lg border border-line bg-canvas shadow-overlay lg:block">
    <div className="border-b border-line bg-sidebar px-4 py-3 text-caption text-muted">Simulated terminal</div>
    <div className="p-4 font-mono text-caption leading-6">
      <p>
        <span className="text-accent-text">learner@sandbox</span>
        <span className="text-muted">:~$</span> kubectl get pods
      </p>
      <pre className="font-mono text-muted">NAME{'           '}READY{'  '}STATUS</pre>
      <pre className="font-mono">
        web-frontend{'   '}0/1{'    '}
        <span className="text-warning-text">ImagePullBackOff</span>
      </pre>
    </div>
    <div className="flex gap-3 border-t border-line bg-ai/8 p-4">
      <AssistantMark />
      <p>The image can’t be downloaded. Want a hint about where to look?</p>
    </div>
  </figure>
);

export function Login() {
  const { state, dispatch } = useStore();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  usePageTitle('Choose a learner');

  if (state.signedInAs) return <Navigate to={from} replace />;

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center gap-10 px-4 py-12 md:px-8">
      <Brand large />
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="grid gap-3">
          <h1 className="max-w-[22ch] text-display md:text-hero">From passive learning to practical engineering confidence.</h1>
          <p className="max-w-[60ch] text-reading text-muted">
            Choose a learner to explore the prototype. Each has their own level and progress, saved in this browser. There is no password because there are no
            accounts.
          </p>
        </div>
        <Glimpse />
      </div>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
        {personaIds.map((id) => {
          const { learner, summary } = personas[id];
          const firstName = learner.name.split(' ')[0];
          return (
            <li key={id} className="flex flex-col gap-4 rounded-lg border border-line bg-card p-4 transition-colors hover:border-accent/50 md:p-6">
              <div className="flex items-center gap-3">
                <Avatar name={learner.name} />
                <div>
                  <h2 className="text-heading">{learner.name}</h2>
                  <p className="text-muted">{learner.role}</p>
                </div>
              </div>
              <p>{summary}</p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-2">
                <DifficultyBadge level={learner.level} />
                <Button variant="primary" iconEnd={ArrowRight} onClick={() => dispatch({ type: 'sign-in', personaId: id })}>
                  Continue as {firstName}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-caption text-muted">
        An independent concept inspired by KodeKloud’s learning ecosystem. Not an official KodeKloud product. Terminals and AI replies are simulated.{' '}
        <a href="/case-study/" className="text-ink underline underline-offset-4">
          Read the case study
        </a>
      </p>
    </main>
  );
}
