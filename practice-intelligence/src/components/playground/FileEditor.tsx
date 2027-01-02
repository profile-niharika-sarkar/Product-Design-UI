import { Save } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Badge, Button, ConfirmDialog } from '@/components/ui';

interface FileEditorProps {
  name: string;
  text: string;
  isNew: boolean;
  onSave: (text: string) => void;
  onClose: () => void;
}

/** Opens over the terminal, as `nano` does. Saving changes the file, never the cluster. */
export function FileEditor({ name, text, isNew, onSave, onClose }: FileEditorProps) {
  const [draft, setDraft] = useState(text);
  const [asking, setAsking] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const changed = draft !== text || isNew;

  useEffect(() => {
    area.current?.focus();
    area.current?.setSelectionRange(0, 0);
  }, []);

  const save = () => onSave(draft);
  const cancel = () => (draft === text ? onClose() : setAsking(true));

  return (
    <section
      aria-label={`Editing ${name}`}
      className="absolute inset-0 z-10 flex animate-overlay flex-col overflow-hidden rounded-lg border border-accent bg-canvas"
      onKeyDown={(event) => {
        if (asking) return;
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
          event.preventDefault();
          save();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          cancel();
        }
      }}
    >
      <header className="flex min-h-12 shrink-0 items-center justify-between gap-4 border-b border-line bg-sidebar py-1.5 pr-2 pl-4">
        <div className="flex min-w-0 items-center gap-3">
          <h2 className="truncate font-mono text-terminal font-medium">{name}</h2>
          {changed && (
            <span className="hidden md:block">
              <Badge tone="warning">{isNew ? 'New file' : 'Unsaved'}</Badge>
            </span>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <Button size="sm" variant="ghost" onClick={cancel}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" icon={Save} aria-keyshortcuts="Control+S Meta+S" onClick={save}>
            Save
          </Button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 font-mono text-terminal pointer-coarse:text-[16px]">
        <div ref={gutter} aria-hidden className="shrink-0 overflow-hidden border-r border-line py-4 pr-3 pl-4 text-right text-muted select-none">
          {draft.split('\n').map((_, index) => (
            <div key={index}>{index + 1}</div>
          ))}
        </div>
        <textarea
          ref={area}
          aria-label={`Contents of ${name}`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onScroll={(event) => {
            if (gutter.current) gutter.current.scrollTop = event.currentTarget.scrollTop;
          }}
          wrap="off"
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          className="min-w-0 flex-1 resize-none bg-transparent p-4 whitespace-pre text-ink caret-accent-text -outline-offset-2"
        />
      </div>
      <p className="hidden shrink-0 border-t border-line bg-sidebar px-4 py-2 text-caption text-muted stacked:block xl:block">
        Ctrl+S saves, Esc closes. Apply the file afterwards to change the cluster.
      </p>
      <ConfirmDialog
        open={asking}
        onClose={() => {
          setAsking(false);
          area.current?.focus();
        }}
        onConfirm={onClose}
        title="Discard your changes?"
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        destructive
      >
        {name} stays as it was before you opened it.
      </ConfirmDialog>
    </section>
  );
}
