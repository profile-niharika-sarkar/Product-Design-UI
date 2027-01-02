import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { SceneStrip } from '@/art/Scene';
import type { SceneName } from '@/art/scenes';
import { cx } from '@/utils/cx';

interface CardProps {
  title?: string;
  description?: string;
  /** Top right: one small action or a status badge. */
  action?: ReactNode;
  footer?: ReactNode;
  /** Makes the whole card clickable through its title link, so there is one link, not a nest of them. */
  to?: string;
  headingLevel?: 2 | 3;
  /** A picture across the top. */
  art?: SceneName;
  className?: string;
  children?: ReactNode;
}

export function Card({ title, description, action, footer, to, headingLevel = 2, art, className, children }: CardProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <section
      className={cx(
        'reveal relative flex flex-col gap-4 rounded-lg border border-line bg-card p-4 md:p-6',
        to &&
          'lift hover:border-control hover:bg-raised has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent-text',
        className,
      )}
    >
      {art && <SceneStrip name={art} className="-mx-4 -mt-4 h-40 shrink-0 rounded-t-lg border-b border-line md:-mx-6 md:-mt-6" />}
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 cramped:flex-wrap">
          <div className="grid gap-1">
            {title && (
              <Heading className="text-heading">
                {to ? (
                  <Link to={to} className="outline-none after:absolute after:inset-0 after:rounded-lg">
                    {title}
                  </Link>
                ) : (
                  title
                )}
              </Heading>
            )}
            {description && <p className="text-muted">{description}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
      {footer && <footer className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-4">{footer}</footer>}
    </section>
  );
}
