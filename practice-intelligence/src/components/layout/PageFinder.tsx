import { Search } from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { Modal } from '@/components/ui';
import { designSystemItem, navItems } from '@/data/navigation';
import { cx } from '@/utils/cx';

const destinations = [...navItems, designSystemItem];

export function PageFinder({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Go to a page" placement="top" hideTitle>
      <Finder onClose={onClose} />
    </Modal>
  );
}

/** Mounted only while open, so it always starts empty. */
function Finder({ onClose }: { onClose: () => void }) {
  const id = useId();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);

  const needle = query.trim().toLowerCase();
  const results = destinations.filter((item) => `${item.label} ${item.keywords ?? ''}`.toLowerCase().includes(needle));

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      const match = results[index];
      if (match) go(match.path);
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || results.length === 0) return;
    event.preventDefault();
    setIndex((index + step + results.length) % results.length);
  };

  return (
    <div>
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search aria-hidden size={20} className="shrink-0 text-muted" />
        <input
          data-autofocus
          role="combobox"
          aria-label="Find a page"
          aria-expanded
          aria-controls={`${id}-list`}
          aria-activedescendant={results[index] ? `${id}-${index}` : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder="Find a page"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIndex(0);
          }}
          onKeyDown={onKeyDown}
          className="h-14 min-w-0 flex-1 bg-transparent text-reading outline-none placeholder:text-muted"
        />
      </div>
      <ul id={`${id}-list`} role="listbox" aria-label="Pages" className="p-2">
        {results.map(({ path, label, icon: Icon }, position) => (
          <li
            key={path}
            id={`${id}-${position}`}
            role="option"
            aria-selected={position === index}
            onPointerMove={() => setIndex(position)}
            onClick={() => go(path)}
            className={cx(
              'tap-target flex h-10 cursor-pointer items-center gap-3 rounded-sm px-3 font-medium',
              position === index && 'bg-line',
            )}
          >
            <Icon aria-hidden size={16} className="text-muted" />
            {label}
          </li>
        ))}
      </ul>
      <p role="status" className={cx('px-5 text-muted', results.length === 0 ? 'pb-6' : 'sr-only')}>
        {results.length === 0 ? `No page matches “${query}”.` : `${results.length} pages`}
      </p>
    </div>
  );
}
