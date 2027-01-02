import { useEffect, type ReactNode } from 'react';
import { Scene } from '@/art/Scene';
import type { SceneName } from '@/art/scenes';

interface PageHeaderProps {
  title: string;
  /** The browser tab's title, when it should differ from the heading. */
  documentTitle?: string;
  description?: ReactNode;
  /** At most one primary action. */
  actions?: ReactNode;
  /** The picture that stands for this page. Turns the header into a banner. */
  art?: SceneName;
  /** More that belongs in the banner, such as progress. */
  children?: ReactNode;
}

export function PageHeader({ title, documentTitle = title, description, actions, art, children }: PageHeaderProps) {
  usePageTitle(documentTitle);
  const words = (
    <div className="grid gap-2">
      <h1 className="text-title md:text-display">{title}</h1>
      {description && <p className="max-w-[65ch] text-reading text-muted">{description}</p>}
    </div>
  );
  const buttons = actions && <div className="flex flex-wrap gap-2">{actions}</div>;
  if (!art)
    return (
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        {words}
        {buttons}
      </header>
    );
  return (
    <header className="sky banner mb-8 grid rounded-lg border border-line">
      <div className="relative z-1 grid content-center justify-items-start gap-5 p-4 md:p-8">
        {words}
        {children}
        {buttons}
      </div>
      <Scene name={art} className="banner-art" />
    </header>
  );
}

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | Practice Intelligence`;
  }, [title]);
}
