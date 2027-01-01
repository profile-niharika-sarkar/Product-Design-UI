import { ArrowRight } from 'lucide-react';
import { Navigate, useLocation } from 'react-router';
import { Avatar, BrandMark, BrandName } from '@/components/layout/Brand';
import { usePageTitle } from '@/components/layout/PageHeader';
import { Button, DifficultyBadge } from '@/components/ui';
import { personaIds, personas } from '@/data/personas';
import { useStore } from '@/hooks/useStore';

export function Login() {
  const { state, dispatch } = useStore();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  usePageTitle('Choose a learner');

  if (state.signedInAs) return <Navigate to={from} replace />;

  return (
    <main className="mx-auto flex min-h-dvh max-w-4xl flex-col justify-center gap-10 px-4 py-12 md:px-8">
      <div className="flex items-center gap-3">
        <BrandMark size={40} />
        <BrandName />
      </div>
      <div className="grid gap-3">
        <h1 className="max-w-[20ch] text-title md:text-display">From passive learning to practical engineering confidence.</h1>
        <p className="max-w-[60ch] text-reading text-muted">
          Choose a learner to explore the prototype. Each has their own level and progress, saved in this browser. There is
          no password because there are no accounts.
        </p>
      </div>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
        {personaIds.map((id) => {
          const { learner, summary } = personas[id];
          const firstName = learner.name.split(' ')[0];
          return (
            <li key={id} className="flex flex-col gap-4 rounded-lg border border-line bg-card p-4 md:p-6">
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
        An independent concept inspired by KodeKloud’s learning ecosystem. Not an official KodeKloud product. Terminals and AI
        replies are simulated.
      </p>
    </main>
  );
}
