import { useEffect, type ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  /** The browser tab's title, when it should differ from the heading. */
  documentTitle?: string;
  description?: ReactNode;
  /** At most one primary action. */
  actions?: ReactNode;
}

export function PageHeader({ title, documentTitle = title, description, actions }: PageHeaderProps) {
  usePageTitle(documentTitle);
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="grid gap-2">
        <h1 className="text-title md:text-display">{title}</h1>
        {description && <p className="max-w-[65ch] text-reading text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | Practice Intelligence`;
  }, [title]);
}
