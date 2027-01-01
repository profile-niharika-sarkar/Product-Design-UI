import { ChartColumn, FlaskConical, GraduationCap, LayoutDashboard, MessageSquareCode, Target, Trophy } from 'lucide-react';
import { lazy } from 'react';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppShell } from '@/components/layout/AppShell';
import { ToastProvider } from '@/components/ui';
import { StoreProvider } from '@/hooks/useStore';
import { Login } from '@/pages/Login';
import { NotFound } from '@/pages/NotFound';
import { Planned } from '@/pages/Planned';
import { Settings } from '@/pages/Settings';

const DesignSystem = lazy(() => import('@/pages/DesignSystem'));

const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  {
    element: <AppShell />,
    children: [
      {
        path: '/',
        element: (
          <Planned
            title="Overview"
            description="Where you are, and the one thing worth doing next."
            icon={LayoutDashboard}
            phase={3}
            contents={['Your next action', 'Learning path and streak', 'Skill levels and weekly activity']}
          />
        ),
      },
      {
        path: '/learning',
        element: (
          <Planned
            title="My Learning"
            description="Your Kubernetes path, lesson by lesson."
            icon={GraduationCap}
            phase={3}
            contents={['Modules, objectives and lesson status', 'A practice offer at the end of each lesson']}
          />
        ),
      },
      {
        path: '/labs',
        element: (
          <Planned
            title="Practice Labs"
            description="Try commands freely. No score and no timer."
            icon={FlaskConical}
            phase={5}
            contents={['A sandbox with the same simulated terminal as the challenges']}
          />
        ),
      },
      {
        path: '/challenges',
        element: (
          <Planned
            title="Challenges"
            description="Realistic problems, checked and scored."
            icon={Target}
            phase={4}
            contents={['Recommended and full lists', 'Briefings with success criteria', 'The playground, from phase 5']}
          />
        ),
      },
      {
        path: '/assistant',
        element: (
          <Planned
            title="AI Assistant"
            description="Ask about a concept, a command or the challenge you have open."
            icon={MessageSquareCode}
            phase={6}
            contents={['One conversation, shared with the playground', 'Three levels of hint']}
          />
        ),
      },
      {
        path: '/assessment',
        element: (
          <Planned
            title="Skill Assessment"
            description="What you have shown you can do, and where the gaps are."
            icon={Trophy}
            phase={7}
            contents={['Levels for six skills', 'Knowledge gaps and how to close them']}
          />
        ),
      },
      {
        path: '/analytics',
        element: (
          <Planned
            title="Learning Analytics"
            description="Your habits, and whether you need less help over time."
            icon={ChartColumn}
            phase={8}
            contents={['Activity and consistency', 'Completion rate, time and hint use']}
          />
        ),
      },
      { path: '/settings', element: <Settings /> },
      { path: '/design-system', element: <DesignSystem /> },
      { path: '*', element: <NotFound /> },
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
