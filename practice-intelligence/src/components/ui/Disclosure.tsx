import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';

/** An expandable section, on the native <details> so it works with find-in-page and without script. */
export function Disclosure({ title, meta, defaultOpen = false, children }: { title: string; meta?: ReactNode; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details open={defaultOpen} className="group border-b border-line last:border-b-0">
      <summary className="tap-target flex min-h-12 list-none items-center gap-2 rounded-sm font-semibold hover:text-accent-text [&::-webkit-details-marker]:hidden">
        <ChevronRight aria-hidden size={16} className="shrink-0 text-muted transition-transform group-open:rotate-90" />
        <span className="flex-1">{title}</span>
        {meta}
      </summary>
      <div className="pb-4 pl-6 text-muted">{children}</div>
    </details>
  );
}
