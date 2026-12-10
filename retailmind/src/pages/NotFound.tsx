import { Compass, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button.tsx';
import { Card } from '@/components/ui/card.tsx';
import { EmptyState } from '@/components/ui/states.tsx';

export default function NotFound({ standalone = false }: { standalone?: boolean }) {
  const body = (
    <EmptyState
      icon={Compass}
      title="This page doesn’t exist"
      description="The link may be out of date. Head back to the dashboard to keep going."
      action={<Button asChild><Link to={standalone ? '/' : '/app'}>{standalone ? 'Go to the home page' : 'Back to dashboard'}</Link></Button>}
    />
  );
  return standalone ? <div className="grid min-h-dvh place-items-center bg-canvas p-6"><Card className="w-full max-w-md">{body}</Card></div> : <Card>{body}</Card>;
}

export function Forbidden() {
  return (
    <Card>
      <EmptyState
        icon={Lock}
        title="Your role doesn’t include this area"
        description="Ask a workspace admin to change your role if you need access."
        action={<Button asChild variant="secondary"><Link to="/app">Back to dashboard</Link></Button>}
      />
    </Card>
  );
}
