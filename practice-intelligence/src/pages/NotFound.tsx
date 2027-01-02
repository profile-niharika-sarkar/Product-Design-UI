import { Compass } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { ButtonLink, EmptyState } from '@/components/ui';

export function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" />
      <EmptyState
        icon={Compass}
        title="There is nothing at this address"
        action={
          <div className="flex flex-wrap gap-2">
            <ButtonLink to="/" variant="primary">
              Go to Overview
            </ButtonLink>
            <ButtonLink to="/challenges?view=all">Browse challenges</ButtonLink>
          </div>
        }
      >
        The link may be old or mistyped. Your progress isn’t affected.
      </EmptyState>
    </>
  );
}
