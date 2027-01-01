import type { LucideIcon } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui';

interface PlannedProps {
  title: string;
  description: string;
  icon: LucideIcon;
  phase: number;
  contents: string[];
}

/** Stands in for a page that a later phase builds. Each one is replaced, not extended. */
export function Planned({ title, description, icon, phase, contents }: PlannedProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <EmptyState icon={icon} title={`Built in phase ${phase}`}>
        <p>This page will hold:</p>
        <ul className="mt-2 grid list-disc gap-1 pl-5">
          {contents.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </EmptyState>
    </>
  );
}
