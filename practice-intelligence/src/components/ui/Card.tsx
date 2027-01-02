import type { ReactNode } from 'react';
import { Link } from 'react-router';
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
  className?: string;
  children?: ReactNode;
}

export function Card({ title, description, action, footer, to, headingLevel = 2, className, children }: CardProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <section
      className={cx(
        'relative flex flex-col gap-4 rounded-lg border border-line bg-card p-4 md:p-6',
        to &&
          'transition-colors hover:border-control hover:bg-raised has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent-text',
        className,
      )}
    >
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
