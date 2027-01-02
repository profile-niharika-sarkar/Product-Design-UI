import { lazy } from 'react';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppShell } from '@/components/layout/AppShell';
import { ToastProvider } from '@/components/ui';
import { StoreProvider } from '@/hooks/useStore';
import { ChallengeBriefing } from '@/pages/ChallengeBriefing';
import { Challenges } from '@/pages/Challenges';
import { Dashboard } from '@/pages/Dashboard';
import { ErrorPage } from '@/pages/ErrorPage';
import { Labs } from '@/pages/Labs';
import { Learning } from '@/pages/Learning';
import { LessonPage } from '@/pages/Lesson';
import { Login } from '@/pages/Login';
import { NotFound } from '@/pages/NotFound';

// Loaded when first opened. The first few bring the simulator with them.
const Playground = lazy(() => import('@/pages/Playground'));
const Lab = lazy(() => import('@/pages/Lab'));
const Result = lazy(() => import('@/pages/Result'));
const Assistant = lazy(() => import('@/pages/Assistant'));
const Analytics = lazy(() => import('@/pages/Analytics').then(({ Analytics: page }) => ({ default: page })));
const Assessment = lazy(() => import('@/pages/Assessment').then(({ Assessment: page }) => ({ default: page })));
const Settings = lazy(() => import('@/pages/Settings').then(({ Settings: page }) => ({ default: page })));
const DesignSystem = lazy(() => import('@/pages/DesignSystem'));

const router = createBrowserRouter([
  { path: '/login', element: <Login />, errorElement: <ErrorPage whole /> },
  {
    element: <AppShell />,
    errorElement: <ErrorPage whole />,
    children: [
      {
        // A page that fails leaves the navigation around it working.
        errorElement: <ErrorPage />,
        children: [
          { path: '/', element: <Dashboard /> },
          { path: '/learning', element: <Learning /> },
          { path: '/learning/:moduleId/:lessonId', element: <LessonPage /> },
          { path: '/challenges', element: <Challenges /> },
          { path: '/challenges/:challengeId/play', element: <Playground /> },
          { path: '/challenges/:challengeId/result/:attemptId', element: <Result /> },
          { path: '/challenges/:challengeId', element: <ChallengeBriefing /> },
          { path: '/labs', element: <Labs /> },
          { path: '/labs/:labId', element: <Lab /> },
          { path: '/assistant', element: <Assistant /> },
          { path: '/assessment', element: <Assessment /> },
          { path: '/analytics', element: <Analytics /> },
          { path: '/settings', element: <Settings /> },
          { path: '/design-system', element: <DesignSystem /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);

export function App() {
  return (
    <ToastProvider>
      <StoreProvider>
        <RouterProvider router={router} />
      </StoreProvider>
    </ToastProvider>
  );
}
