import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, ChevronRight, LogOut, Menu, RefreshCcw, UserRound, X } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider.tsx';
import { Logo } from '@/components/brand/Logo.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { Button } from '@/components/ui/button.tsx';
import { DropdownContent, DropdownItem, DropdownLabel, DropdownMenu, DropdownSeparator, DropdownTrigger } from '@/components/ui/dropdown.tsx';
import { Skeleton } from '@/components/ui/states.tsx';
import { useNotifications, useOrganization } from '@/data/queries.ts';
import { useRepository } from '@/data/RepositoryContext.tsx';
import { ROLE_LABELS } from '@/domain/permissions.ts';
import { duration, ease, t } from '@/motion/tokens.ts';
import { PageTransition } from '@/motion/primitives.tsx';
import { navItemFor } from './nav.ts';
import { NotificationPanel } from './NotificationPanel.tsx';
import { NavList, Sidebar } from './Sidebar.tsx';

const COLLAPSE_KEY = 'retailmind.sidebar.collapsed';

function PageFallback() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading page">
      <Skeleton className="h-8 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

function Breadcrumbs() {
  const { pathname } = useLocation();
  const org = useOrganization();
  const item = navItemFor(pathname);
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-sm">
        <li className="hidden truncate text-muted sm:block">{org.data?.name ?? 'Workspace'}</li>
        <li aria-hidden className="hidden text-line-strong sm:block">
          <ChevronRight className="size-4" />
        </li>
        <li className="truncate font-medium text-ink" aria-current="page">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={item?.label}
              className="inline-block"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: duration.dropdown, ease: ease.out }}
            >
              {item?.label ?? 'Not found'}
            </motion.span>
          </AnimatePresence>
        </li>
      </ol>
    </nav>
  );
}

function NotificationButton({ onOpen }: { onOpen: () => void }) {
  const q = useNotifications();
  const unread = q.data?.filter((n) => !n.readAt).length ?? 0;
  return (
    <Button variant="ghost" size="icon" onClick={onOpen} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} className="relative">
      <Bell />
      <AnimatePresence>
        {unread > 0 && (
          <motion.span
            key={unread}
            className="num absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-error px-1 text-[10px] font-semibold text-white"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={t.card}
            aria-hidden
          >
            {unread > 9 ? '9+' : unread}
          </motion.span>
        )}
      </AnimatePresence>
    </Button>
  );
}

function UserMenu() {
  const { profile, signOut } = useAuth();
  const repo = useRepository();
  const navigate = useNavigate();
  if (!profile) return null;
  const initials = profile.fullName.split(' ').map((s) => s[0]).join('').slice(0, 2);
  return (
    <DropdownMenu>
      <DropdownTrigger asChild>
        <button className="flex items-center gap-2.5 rounded-[var(--radius-md)] p-1 pr-2 transition-colors hover:bg-ink/5" aria-label={`Account menu for ${profile.fullName}`}>
          <span className="grid size-8 place-items-center rounded-full bg-brand text-xs font-semibold text-white">{initials}</span>
          <span className="hidden text-left leading-tight md:block">
            <span className="block text-[13px] font-medium">{profile.fullName}</span>
            <span className="block text-xs text-muted">{ROLE_LABELS[profile.role]}</span>
          </span>
        </button>
      </DropdownTrigger>
      <DropdownContent className="w-60">
        <DropdownLabel>
          {profile.email}
          <Badge tone="brand" className="mt-1.5 flex w-fit">{ROLE_LABELS[profile.role]}</Badge>
        </DropdownLabel>
        <DropdownSeparator />
        <DropdownItem onSelect={() => navigate('/app/settings')}>
          <UserRound /> Profile and team
        </DropdownItem>
        {repo.mode === 'demo' && (
          <DropdownItem
            onSelect={async () => {
              await signOut();
              navigate('/login');
            }}
          >
            <RefreshCcw /> Switch demo role
          </DropdownItem>
        )}
        <DropdownSeparator />
        <DropdownItem
          onSelect={async () => {
            await signOut();
            navigate('/login');
          }}
        >
          <LogOut /> Sign out
        </DropdownItem>
      </DropdownContent>
    </DropdownMenu>
  );
}

function MobileNav({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration.modal }} />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content asChild forceMount>
              <motion.div
                className="fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[85vw] flex-col bg-ink"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%', transition: { duration: duration.modal, ease: ease.in } }}
                transition={{ duration: duration.page, ease: ease.out }}
              >
                <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
                <DialogPrimitive.Description className="sr-only">Go to a section of RetailMind</DialogPrimitive.Description>
                <div className="flex h-16 items-center justify-between px-5">
                  <Logo tone="light" />
                  <DialogPrimitive.Close className="rounded-md p-1.5 text-white/70 hover:bg-white/10 hover:text-white" aria-label="Close navigation">
                    <X className="size-5" />
                  </DialogPrimitive.Close>
                </div>
                <div className="flex-1 overflow-y-auto px-3 pb-6">
                  <NavList idPrefix="mobile" onNavigate={() => onOpenChange(false)} />
                </div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

export function AppShell() {
  const location = useLocation();
  const outlet = useOutlet();
  const repo = useRepository();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  // Move focus to the main region on route change so keyboard and screen reader users land in the new page.
  useEffect(() => {
    document.getElementById('main')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="flex min-h-dvh bg-canvas">
      <a href="#main" className="sr-only z-[90] rounded-md bg-ink px-3 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <motion.header
          className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-canvas/95 px-4 backdrop-blur-sm sm:px-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: duration.page, delay: 0.05 }}
        >
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
            <Menu />
          </Button>
          <Link to="/app" className="lg:hidden" aria-label="RetailMind dashboard">
            <Logo collapsed />
          </Link>
          <div className="min-w-0 flex-1">
            <Breadcrumbs />
          </div>
          {repo.mode === 'demo' && (
            <Badge tone="info" className="hidden sm:inline-flex" title="Data is fictional and saved in this browser">
              Demo workspace
            </Badge>
          )}
          <NotificationButton onOpen={() => setNotificationsOpen(true)} />
          <UserMenu />
        </motion.header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8">
          <Suspense fallback={<PageFallback />}>
            {/* Entrance-only page transition: the next page is never held back by an exit animation. */}
            <PageTransition key={location.pathname}>{outlet}</PageTransition>
          </Suspense>
        </main>
      </div>
      <MobileNav open={mobileOpen} onOpenChange={setMobileOpen} />
      <NotificationPanel open={notificationsOpen} onOpenChange={setNotificationsOpen} />
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-ink sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
