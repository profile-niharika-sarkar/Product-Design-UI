import type { ReactNode } from 'react';

/** Anything that exists in the environment: a command, file, resource or status. */
export const Code = ({ children }: { children: ReactNode }) => (
  <code className="rounded-sm bg-raised px-1 py-0.5 font-mono text-[0.92em] text-ink">{children}</code>
);

/** Plain text in which `backticks` mark code. */
export const RichText = ({ children }: { children: string }) =>
  children.split('`').map((part, index) => (index % 2 ? <Code key={index}>{part}</Code> : part));

export const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-sm border border-control px-1 font-sans text-caption text-muted">
    {children}
  </kbd>
);
