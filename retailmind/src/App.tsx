import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence } from 'framer-motion';
import { lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, HashRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/auth/AuthProvider.tsx';
import { LoadingScreen, type BootStep } from '@/components/brand/LoadingScreen.tsx';
import { AppShell } from '@/components/layout/AppShell.tsx';
import { ToastProvider } from '@/components/ui/toast.tsx';
import { TooltipProvider } from '@/components/ui/tooltip.tsx';
import { loadRepository } from '@/data/index.ts';
import { qk } from '@/data/queries.ts';
import { RepositoryProvider, useRepository } from '@/data/RepositoryContext.tsx';
import type { Repository } from '@/data/repository.ts';
import type { Permission } from '@/domain/permissions.ts';
import { HASH_ROUTER } from '@/lib/env.ts';
import { MotionProvider } from '@/motion/MotionProvider.tsx';
import Landing from '@/pages/Landing.tsx';

// Route-level code splitting keeps charts and heavy pages out of the first load.
const Login = lazy(() => import('@/pages/Login.tsx'));
const Dashboard = lazy(() => import('@/pages/Dashboard.tsx'));
const Inventory = lazy(() => import('@/pages/Inventory.tsx'));
const Forecasting = lazy(() => import('@/pages/Forecasting.tsx'));
const Sales = lazy(() => import('@/pages/Sales.tsx'));
const Suppliers = lazy(() => import('@/pages/Suppliers.tsx'));
const Procurement = lazy(() => import('@/pages/Procurement.tsx'));
const Assistant = lazy(() => import('@/pages/Assistant.tsx'));
const Reports = lazy(() => import('@/pages/Reports.tsx'));
const Settings = lazy(() => import('@/pages/Settings.tsx'));
const NotFound = lazy(() => import('@/pages/NotFound.tsx'));
const Forbidden = lazy(() => import('@/pages/NotFound.tsx').then((m) => ({ default: m.Forbidden })));

const Router = HASH_ROUTER ? HashRouter : BrowserRouter;

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
});

/** Prefetches what the dashboard needs once a session exists. Real work, so real progress. */
function useEssentialData(enabled: boolean) {
  const repo = useRepository();
  const qc = useQueryClient();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    Promise.all([
      qc.prefetchQuery({ queryKey: qk.products, queryFn: () => repo.listProducts() }),
      qc.prefetchQuery({ queryKey: qk.suppliers, queryFn: () => repo.listSuppliers() }),
      qc.prefetchQuery({ queryKey: qk.categories, queryFn: () => repo.listCategories() }),
      qc.prefetchQuery({ queryKey: qk.pos, queryFn: () => repo.listPurchaseOrders() }),
      qc.prefetchQuery({ queryKey: qk.orders, queryFn: () => repo.listOrders(new Date(Date.now() - 199 * 86_400_000)) }),
    ]).finally(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, [enabled, qc, repo]);
  return ready;
}

function BootGate({ children }: { children: ReactNode }) {
  const { status, profile } = useAuth();
  const { pathname } = useLocation();
  const needsData = pathname.startsWith('/app') && !!profile;
  const dataReady = useEssentialData(needsData);
  const [fontsReady, setFontsReady] = useState(false);
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    // Fonts are part of first paint quality; never block longer than they take.
    (document.fonts?.ready ?? Promise.resolve()).then(() => setFontsReady(true));
  }, []);

  const steps: BootStep[] = [
    { label: 'Connecting to your workspace', done: true },
    { label: 'Checking your session', done: status === 'ready' },
    { label: 'Loading typography', done: fontsReady },
    ...(needsData ? [{ label: 'Loading sales and inventory', done: dataReady }] : []),
  ];
  const ready = steps.every((s) => s.done);
  useEffect(() => {
    if (ready) setBooted(true);
  }, [ready]);

  // Only the first load is gated. Afterwards pages show their own skeletons.
  return (
    <>
      <AnimatePresence>{!booted && <LoadingScreen key="boot" steps={steps} />}</AnimatePresence>
      {booted || ready ? children : null}
    </>
  );
}

function RequireAuth() {
  const { profile } = useAuth();
  const location = useLocation();
  if (!profile) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

function RequirePermission({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { can } = useAuth();
  return can(permission) ? <>{children}</> : <Forbidden />;
}

/** Everything that needs a data adapter. The public landing page doesn't wait for this. */
function Workspace() {
  const [repo, setRepo] = useState<Repository | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    setError(null);
    loadRepository()
      .then(setRepo)
      .catch(() => setError('RetailMind couldn’t connect to your workspace. Check your connection and try again.'));
  }, []);
  useEffect(load, [load]);

  if (!repo) {
    return <LoadingScreen steps={[{ label: 'Connecting to your workspace', done: false }]} error={error} onRetry={load} />;
  }
  return (
    <RepositoryProvider repo={repo}>
      <AuthProvider>
        <BootGate>
          <Outlet />
        </BootGate>
      </AuthProvider>
    </RepositoryProvider>
  );
}

const gated = (permission: Permission, el: ReactNode) => <RequirePermission permission={permission}>{el}</RequirePermission>;

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionProvider>
        <TooltipProvider>
          <ToastProvider>
            <Router>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route element={<Workspace />}>
                  <Route
                    path="/login"
                    element={
                      <Suspense fallback={null}>
                        <Login />
                      </Suspense>
                    }
                  />
                  <Route element={<RequireAuth />}>
                    <Route path="/app" element={<AppShell />}>
                      <Route index element={<Dashboard />} />
                      <Route path="inventory" element={gated('inventory:view', <Inventory />)} />
                      <Route path="forecasting" element={gated('forecast:view', <Forecasting />)} />
                      <Route path="sales" element={gated('sales:view', <Sales />)} />
                      <Route path="suppliers" element={gated('supplier:view', <Suppliers />)} />
                      <Route path="procurement" element={gated('po:view', <Procurement />)} />
                      <Route path="assistant" element={gated('assistant:use', <Assistant />)} />
                      <Route path="reports" element={gated('reports:export', <Reports />)} />
                      <Route path="settings" element={<Settings />} />
                      <Route path="*" element={<NotFound />} />
                    </Route>
                  </Route>
                </Route>
                <Route
                  path="*"
                  element={
                    <Suspense fallback={null}>
                      <NotFound standalone />
                    </Suspense>
                  }
                />
              </Routes>
            </Router>
          </ToastProvider>
        </TooltipProvider>
      </MotionProvider>
    </QueryClientProvider>
  );
}
