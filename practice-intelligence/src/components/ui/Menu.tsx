import type { LucideIcon } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '@/utils/cx';

export interface MenuItem {
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  /** Draws a line above, to start a new group. */
  separated?: boolean;
  destructive?: boolean;
}

interface MenuProps {
  /** Accessible name of the list. The button is named by `trigger`, which must contain text. */
  label: string;
  trigger: ReactNode;
  items: MenuItem[];
  header?: ReactNode;
  align?: 'start' | 'end';
  className?: string;
}

export function Menu({ label, trigger, items, header, align = 'end', className }: MenuProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const entry = useRef<'first' | 'last'>('first');

  const options = () => [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
  const show = (from: 'first' | 'last') => {
    entry.current = from;
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    options()
      .at(entry.current === 'first' ? 0 : -1)
      ?.focus();
    const outside = (event: PointerEvent) => !root.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  const onMenuKey = (event: KeyboardEvent) => {
    const list = options();
    const index = list.indexOf(document.activeElement as HTMLElement);
    const go = (next: number) => {
      event.preventDefault();
      list.at(next % list.length)?.focus();
    };
    if (event.key === 'ArrowDown') go(index + 1);
    else if (event.key === 'ArrowUp') go(index - 1);
    else if (event.key === 'Home') go(0);
    else if (event.key === 'End') go(-1);
    else if (event.key === 'Tab') setOpen(false);
    else if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key.length === 1 && event.key !== ' ') {
      const letter = event.key.toLowerCase();
      [...list.slice(index + 1), ...list].find((item) => item.textContent?.toLowerCase().startsWith(letter))?.focus();
    }
  };

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => (open ? close() : show('first'))}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          show(event.key === 'ArrowDown' ? 'first' : 'last');
        }}
        className={className}
      >
        {trigger}
      </button>
      {open && (
        <div
          className={cx(
            'absolute top-full z-40 mt-2 min-w-56 animate-overlay rounded-md border border-line bg-raised p-1 shadow-overlay',
            align === 'end' ? 'right-0' : 'left-0',
          )}
        >
          {header && <div className="border-b border-line px-3 py-2.5">{header}</div>}
          <div id={id} role="menu" aria-label={label} onKeyDown={onMenuKey}>
            {items.map(({ label: text, icon: Icon, onSelect, separated, destructive }) => (
              <div key={text} role="none" className={cx(separated && 'mt-1 border-t border-line pt-1')}>
                <button
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => {
                    close();
                    onSelect();
                  }}
                  className={cx(
                    'tap-target flex h-10 w-full items-center gap-3 rounded-sm px-3 text-left font-medium -outline-offset-2 hover:bg-line focus:bg-line',
                    destructive ? 'text-danger-text' : 'text-ink',
                  )}
                >
                  {Icon && <Icon aria-hidden size={16} className={destructive ? undefined : 'text-muted'} />}
                  {text}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
