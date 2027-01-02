import { FlaskConical, GraduationCap, MessageSquareCode, Target } from 'lucide-react';
import { ButtonLink, Card } from '@/components/ui';

const actions = [
  { to: '/learning', label: 'View learning path', icon: GraduationCap },
  { to: '/challenges?view=all', label: 'Browse challenges', icon: Target },
  { to: '/labs', label: 'Open a practice lab', icon: FlaskConical },
  { to: '/assistant', label: 'Ask the assistant', icon: MessageSquareCode },
];

export const QuickActions = () => (
  <Card title="Quick actions" className="col-span-full lg:col-span-5">
    <ul className="grid gap-2 md:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
      {actions.map(({ to, label, icon }) => (
        <li key={to} className="grid">
          <ButtonLink to={to} icon={icon} className="justify-start!">
            {label}
          </ButtonLink>
        </li>
      ))}
    </ul>
  </Card>
);
