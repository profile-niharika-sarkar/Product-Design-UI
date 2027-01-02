import { Suspense, useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { Skeleton } from '@/components/ui';
import { isWorkspace } from '@/data/navigation';
import { ConversationProvider } from '@/hooks/useConversation';
import { useLiveliness } from '@/hooks/useLiveliness';
import { useStore } from '@/hooks/useStore';
import { useVisibleHeight } from '@/hooks/useVisibleHeight';
import { cx } from '@/utils/cx';
import { Backdrop } from './Backdrop';
import { MobileNav } from './MobileNav';
import { PageFinder } from './PageFinder';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppShell() {
  const { state } = useStore();
  const { pathname } = useLocation();
  const [finding, setFinding] = useState(false);
  const main = useRef<HTMLElement>(null);
  const previous = useRef(pathname);
  const workspace = isWorkspace(pathname);
  const visibleHeight = useVisibleHeight();
  const keyboard = workspace && visibleHeight > 0 && visibleHeight < window.innerHeight - 1;
  useLiveliness(main);
  const signedIn = state.signedInAs !== null;

  // After navigating, start at the top and move screen readers and keyboard users to the new page.
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      // Never stack on top of a dialog that is already asking something.
      if (!document.querySelector('dialog[open]')) setFinding(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Safari scrolls the page to reach a focused field. The workspace already fits what is visible.
  useEffect(() => {
    if (keyboard) window.scrollTo(0, 0);
  }, [keyboard, visibleHeight]);

  if (!signedIn) return <Navigate to="/login" replace state={{ from: pathname }} />;

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="fixed top-2 left-2 z-50 -translate-y-20 rounded-md bg-accent px-4 py-3 font-semibold text-accent-ink focus:translate-y-0"
      >
        Skip to content
      </a>
      {!workspace && <Backdrop />}
      <Sidebar rail={workspace} />
      <div
        className={cx('flex min-w-0 flex-1 flex-col', workspace && 'h-dvh overflow-hidden', workspace && !keyboard && 'pb-[env(safe-area-inset-bottom)]')}
        style={keyboard ? { height: visibleHeight } : undefined}
        data-squeezed={(workspace && visibleHeight > 0 && visibleHeight < 272) || undefined}
      >
        <TopBar onFind={() => setFinding(true)} compact={workspace} />
        <main ref={main} id="main" tabIndex={-1} className={workspace ? 'min-h-0 flex-1' : 'flex-1 px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] md:p-6 xl:p-8'}>
          <div className={workspace ? 'h-full' : 'mx-auto max-w-7xl'}>
            <ConversationProvider key={state.signedInAs}>
              <Suspense fallback={<PageSkeleton />}>
                <Outlet />
              </Suspense>
            </ConversationProvider>
          </div>
        </main>
      </div>
      {!workspace && <MobileNav />}
      <PageFinder open={finding} onClose={() => setFinding(false)} />
    </div>
  );
}

const PageSkeleton = () => (
  <div role="status" className="grid gap-6">
    <span className="sr-only">Loading page</span>
    <Skeleton className="h-10 w-64" />
    <Skeleton className="h-64" />
  </div>
);
