import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '@/utils/cx';

export interface TabItem {
  id: string;
  label: string;
  count?: number | string;
  content: ReactNode;
}

interface TabsProps {
  label: string;
  items: TabItem[];
  /** Pass both to control the tabs from outside; leave both out and they manage themselves. */
  value?: string;
  onChange?: (id: string) => void;
  /** Keeps hidden panels in the page so their contents (a terminal, a draft) survive switching. */
  keepMounted?: boolean;
}

interface TabListProps {
  label: string;
  items: Pick<TabItem, 'id' | 'label' | 'count'>[];
  active: string | undefined;
  onSelect: (id: string) => void;
  /** Ids of the panels being controlled: `${base}-${item.id}`, each labelled by the same id plus `-tab`. */
  base: string;
  /** Whether a tab's panel is in the page while it isn't selected. */
  hasPanel?: (id: string) => boolean;
  className?: string;
}

/** The row of tabs alone, for layouts that place the panels themselves. */
export function TabList({ label, items, active, onSelect, base, hasPanel, className }: TabListProps) {
  const buttons = useRef(new Map<string, HTMLButtonElement>());

  const onKeyDown = (event: KeyboardEvent) => {
    const index = items.findIndex((item) => item.id === active);
    const target = {
      ArrowRight: items[(index + 1) % items.length],
      ArrowLeft: items[(index - 1 + items.length) % items.length],
      Home: items[0],
      End: items.at(-1),
    }[event.key];
    if (!target) return;
    event.preventDefault();
    onSelect(target.id);
    buttons.current.get(target.id)?.focus();
  };

  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className={cx('flex gap-6 overflow-x-auto border-b border-line', className)}>
      {items.map((item) => {
        const selected = item.id === active;
        return (
          <button
            key={item.id}
            ref={(node) => {
              if (node) buttons.current.set(item.id, node);
              else buttons.current.delete(item.id);
            }}
            type="button"
            role="tab"
            id={`${base}-${item.id}-tab`}
            aria-selected={selected}
            aria-controls={selected || hasPanel?.(item.id) ? `${base}-${item.id}` : undefined}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(item.id)}
            className={cx(
              'tap-target flex h-10 shrink-0 items-center gap-2 border-b-2 font-semibold -outline-offset-2 transition-colors',
              selected ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {item.label}
            {item.count !== undefined && <span className="rounded-sm bg-raised px-1.5 text-caption text-muted tabular-nums">{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Tabs({ label, items, value, onChange, keepMounted = false }: TabsProps) {
  const base = useId();
  const [internal, setInternal] = useState(items[0]?.id);
  const active = value ?? internal;
  const select = (id: string) => {
    setInternal(id);
    onChange?.(id);
  };

  return (
    <div className="grid min-w-0 gap-6">
      <TabList label={label} items={items} active={active} onSelect={select} base={base} hasPanel={() => keepMounted} />
      {items.map((item) =>
        item.id === active || keepMounted ? (
          <div
            key={item.id}
            role="tabpanel"
            id={`${base}-${item.id}`}
            aria-labelledby={`${base}-${item.id}-tab`}
            hidden={item.id !== active}
            tabIndex={0}
          >
            {item.content}
          </div>
        ) : null,
      )}
    </div>
  );
}
