import { RefreshCw, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouteError } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, ConfirmDialog, EmptyState } from '@/components/ui';
import { clear } from '@/services/storage';
import { cx } from '@/utils/cx';

/** A page's code that is missing, usually because a newer version was published while this tab was open. */
const isMissingCode = (error: unknown) =>
  error instanceof Error && /dynamically imported module|importing a module script|preload CSS/i.test(error.message);

/** Shown in place of a page that failed. `whole` is for when the navigation around it failed too. */
export function ErrorPage({ whole = false }: { whole?: boolean }) {
  const error = useRouteError();
  const missingCode = isMissingCode(error);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    console.error(error);
  }, [error]);

  const Wrapper = whole ? 'main' : 'div';
  return (
    <Wrapper className={cx(whole && 'mx-auto max-w-4xl px-4 py-12 md:px-8', !whole && 'h-full overflow-y-auto')}>
      <PageHeader title={missingCode ? 'This page needs a refresh' : 'Something went wrong'} />
      <EmptyState
        art="crash-loop"
        icon={missingCode ? RefreshCw : TriangleAlert}
        title={missingCode ? 'Part of the app couldn’t be loaded' : 'This page couldn’t be shown'}
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => window.location.reload()}>
              Reload
            </Button>
            {/* A full load on purpose: what is in memory may be the problem. */}
            <Button onClick={() => window.location.assign('/')}>Go to Overview</Button>
            {!missingCode && (
              <Button variant="ghost" onClick={() => setClearing(true)}>
                Clear saved progress
              </Button>
            )}
          </div>
        }
      >
        {missingCode
          ? 'You may be offline, or a newer version was published while this tab was open. Your progress is saved.'
          : 'Your progress is saved in this browser. Reloading usually helps. If it keeps happening, clearing your progress starts the prototype again.'}
      </EmptyState>
      <ConfirmDialog
        open={clearing}
        onClose={() => setClearing(false)}
        onConfirm={() => {
          clear();
          window.location.assign('/login');
        }}
        title="Clear all saved progress?"
        confirmLabel="Clear progress"
        cancelLabel="Keep it"
        destructive
      >
        Both learners go back to where they started in this browser. This can’t be undone.
      </ConfirmDialog>
    </Wrapper>
  );
}
