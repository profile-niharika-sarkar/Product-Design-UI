import { Copy, CornerDownLeft } from 'lucide-react';
import { useToast } from '@/components/ui';

/** What to put on the command line: everything up to the first part the learner has to fill in. */
const ready = (command: string) => command.replace(/<[a-z]+>.*$/, '');

/** A command to take along: to the terminal when there is one, otherwise to the clipboard. */
export function CommandLine({ command, onUse }: { command: string; onUse?: (command: string) => void }) {
  const notify = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      notify({ id: 'copy', tone: 'success', title: 'Copied' });
    } catch {
      notify({ id: 'copy', tone: 'danger', title: 'Couldn’t copy', description: 'This browser doesn’t allow it. Select the text instead.' });
    }
  };
  const Icon = onUse ? CornerDownLeft : Copy;
  return (
    <button
      type="button"
      onClick={() => (onUse ? onUse(ready(command)) : void copy())}
      className="tap-target flex w-full items-center gap-2 rounded-md border border-line bg-canvas px-3 py-2 text-left transition-colors hover:border-control"
    >
      <span className="sr-only">{onUse ? 'Put on the command line: ' : 'Copy: '}</span>
      <span className="min-w-0 flex-1 font-mono text-terminal [overflow-wrap:anywhere]">{command}</span>
      <Icon aria-hidden size={14} className="shrink-0 text-muted" />
    </button>
  );
}
