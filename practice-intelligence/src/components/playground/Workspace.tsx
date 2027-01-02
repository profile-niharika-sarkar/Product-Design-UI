import { ArrowLeft, ChevronDown, Eraser, RotateCcw, TriangleAlert } from 'lucide-react';
import { useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { Link, useLocation } from 'react-router';
import { usePageTitle } from '@/components/layout/PageHeader';
import { MapCaption } from '@/components/maps/MapCaption';
import { SystemMap } from '@/components/maps/SystemMap';
import { Terminal, type TerminalHandle, type TerminalNote } from '@/components/terminal/Terminal';
import { ConfirmDialog, IconButton, TabList, useToast } from '@/components/ui';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { Play } from '@/hooks/usePlayground';
import { useLearner } from '@/hooks/useStore';
import { buildContext } from '@/services/assistant/context';
import { seemsStuck } from '@/services/hints';
import { phases } from '@/services/phases';
import { systemView } from '@/services/systemView';
import type { Criterion, Scenario } from '@/types';
import { cx } from '@/utils/cx';
import { FileEditor } from './FileEditor';
import { AssistantPanel } from './AssistantPanel';
import { PhaseTrack } from './PhaseTrack';

interface WorkspaceProps {
  title: string;
  /** Shown on phones, where the top bar and its own way back are left out. */
  back: { to: string; label: string };
  /** Progress, clock and menu, at the right of the title. */
  status: ReactNode;
  play: Play;
  /** The left panel: a challenge's task, or a lab's ideas. */
  brief: { label: string; content: ReactNode; count?: string };
  conceptIds: string[];
  scenario: Scenario;
  /** Absent in a lab, which has no goal and no score. */
  challenge?: { scenario: string; criteria: Criterion[] };
  intro: ReactNode;
  ref?: Ref<WorkspaceHandle>;
}

export interface WorkspaceHandle {
  /** Brings the terminal into view with a command ready to run. */
  insert: (command: string) => void;
}

type Panel = 'brief' | 'terminal' | 'assistant';

const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

export const Clock = ({ seconds }: { seconds: number }) => (
  <span className="tabular-nums">
    <span className="sr-only">Time spent: </span>
    {clock(seconds)}
  </span>
);

/**
 * Three panels side by side from 1280px. On a tablet the terminal stays on top with the other two
 * in tabs; on a phone, either way up, all three are tabs. The terminal is never unmounted, so nothing typed is lost.
 */
export function Workspace({ title, back, status, play, brief, conceptIds, scenario, challenge, intro, ref }: WorkspaceProps) {
  usePageTitle(title);
  const base = useId();
  const notify = useToast();
  const wide = useMediaQuery('(min-width: 80rem)');
  const medium = useMediaQuery('(min-width: 48rem) and (min-height: 30rem)');
  const [tab, setTab] = useState<Panel>((useLocation().state as { panel?: Panel } | null)?.panel ?? 'terminal');
  // An on-screen keyboard can make a tablet too short for two panels. The one being typed in has to stay.
  const [typing, setTyping] = useState(false);
  const [resetting, setResetting] = useState(false);
  const terminal = useRef<TerminalHandle>(null);
  const { editing, fault, session } = play;
  const { proactiveHints } = useLearner().preferences;
  const context = useMemo(
    () => buildContext({ title, session, scenario, challenge }),
    [title, session, scenario, challenge],
  );
  const view = systemView(session.environment, fault !== undefined);
  const [mapped, setMapped] = useState(true);
  const offered = proactiveHints && fault !== undefined && seemsStuck(session, fault);

  // Marks the latest output that shows the current problem, with a way to its explanation.
  const note = useMemo((): TerminalNote | undefined => {
    const index = fault ? play.entries.findLastIndex(({ output }) => fault.signs.test(output.map((line) => line.text).join('\n'))) : -1;
    if (!wide || !fault || index < 0) return undefined;
    return { index, text: fault.title, action: 'See why', onAction: () => document.getElementById(`${base}-fault`)?.focus() };
  }, [wide, fault, play.entries, base]);

  // A file opened from the task has to bring its editor into view. Done while rendering, so that the
  // editor is already visible when it takes focus.
  const [opened, setOpened] = useState(editing?.name);
  if (opened !== editing?.name) {
    setOpened(editing?.name);
    if (editing && !medium) setTab('terminal');
  }

  const active: Panel = medium ? (tab === 'terminal' ? 'brief' : tab) : typing ? 'terminal' : tab;
  const shown = (panel: Panel) => wide || panel === active || (medium && panel === 'terminal');

  // Ready to type straight away, unless that would open an on-screen keyboard uninvited.
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const frame = requestAnimationFrame(() => terminal.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);

  const select = (next: Panel) => {
    setTyping(false);
    setTab(next);
  };

  const toTerminal = (then?: (handle: TerminalHandle) => void) => {
    setTab((current) => (medium ? current : 'terminal'));
    // After the panel is visible and the editor has gone, or focus would be refused.
    requestAnimationFrame(() => terminal.current && (then ? then(terminal.current) : terminal.current.focus()));
  };

  useImperativeHandle(ref, () => ({ insert: (command) => toTerminal((handle) => handle.insert(command)) }));

  const panel = (id: Panel, label: string) => ({
    id: `${base}-${id}`,
    hidden: !shown(id),
    onFocus: () => setTyping(id === 'terminal'),
    ...(wide || (medium && id === 'terminal') ? { 'aria-label': label } : { role: 'tabpanel', 'aria-labelledby': `${base}-${id}-tab` }),
  });
  // `relative` keeps visually hidden text inside the panel, where it can't stretch the page.
  const side = 'relative min-h-0 flex-2 bg-card stacked:order-3 xl:order-none xl:row-start-1';

  const tabs = [
    { id: 'brief', label: brief.label, count: brief.count },
    ...(medium ? [] : [{ id: 'terminal', label: 'Terminal' }]),
    { id: 'assistant', label: 'Assistant', count: fault ? 1 : undefined },
  ];

  return (
    <div className="flex h-full flex-col">
      <header className="flex min-h-14 squeezed:hidden shrink-0 items-center gap-3 border-b border-line px-2 py-2 md:pr-4 md:pl-6">
        <Link to={back.to} aria-label={back.label} title={back.label} className="tap-target grid size-10 shrink-0 place-items-center rounded-md text-muted hover:bg-card hover:text-ink stacked:hidden xl:hidden">
          <ArrowLeft aria-hidden size={20} />
        </Link>
        <h1 className="line-clamp-2 min-w-0 flex-1 font-semibold stacked:text-heading xl:text-heading">{title}</h1>
        {challenge && <PhaseTrack phases={phases(session, scenario, { faulty: fault !== undefined, solved: play.met.size === challenge.criteria.length })} />}
        {status}
      </header>

      <div className="flex min-h-0 flex-1 flex-col xl:grid xl:grid-cols-[280px_minmax(0,1fr)_320px] xl:grid-rows-1 2xl:grid-cols-[304px_minmax(0,1fr)_360px]">
        {!wide && (
          <TabList
            label="Workspace panels"
            items={tabs}
            active={active}
            onSelect={(id) => select(id as Panel)}
            base={base}
            hasPanel={() => true}
            className="shrink-0 bg-card px-4 squeezed:hidden stacked:order-2 stacked:border-t stacked:px-6"
          />
        )}

        <section {...panel('brief', brief.label)} tabIndex={wide ? undefined : 0} className={cx(side, 'overflow-y-auto p-4 stacked:p-6 xl:col-start-1 xl:p-5 xl:border-r xl:border-line', !shown('brief') && 'hidden')}>
          <h2 className="sr-only text-heading xl:not-sr-only xl:mb-4">{brief.label}</h2>
          {brief.content}
        </section>

        <div {...panel('terminal', 'Terminal and editor')} className={cx('relative min-h-0 flex-3 flex-col p-2 stacked:order-1 stacked:flex-4 stacked:p-4 xl:order-none xl:col-start-2 xl:row-start-1 xl:p-3', shown('terminal') ? 'flex' : 'hidden')} role={wide || medium ? 'region' : 'tabpanel'}>
          {!wide && fault && active !== 'assistant' && (
            <div className="mb-2 flex shrink-0 items-center gap-3 rounded-md bg-warning/12 py-1 pr-1 pl-3 text-warning-text">
              <TriangleAlert aria-hidden size={16} className="shrink-0" />
              <span className="min-w-0 flex-1 truncate font-medium">{offered ? 'Would a hint help?' : fault.title}</span>
              <button type="button" onClick={() => select('assistant')} className="tap-target h-9 rounded-sm px-3 font-semibold underline underline-offset-4">
                {offered ? 'See hints' : 'Explain'}
              </button>
            </div>
          )}
          <div className="map-room relative min-h-0 flex-1">
           <section aria-label="Live map" className="map-slot sky mb-2 shrink-0 rounded-lg border border-line xl:mb-3">
            <MapCaption view={view} className="pr-1 pl-4">
              <IconButton icon={ChevronDown} label={mapped ? 'Hide the map' : 'Show the map'} size="sm" aria-expanded={mapped} className={cx('transition-transform', mapped && 'rotate-180')} onClick={() => setMapped(!mapped)} />
            </MapCaption>
            {mapped && <SystemMap view={view} onInspect={(command) => toTerminal((handle) => handle.insert(command))} className="map-stage" />}
           </section>
           <div className="relative min-h-0 flex-1">
            <div className="h-full" inert={editing !== null}>
              <Terminal
                ref={terminal}
                entries={play.entries}
                recallable={play.commands}
                onCommand={play.run}
                intro={play.entries.length === 0 ? intro : undefined}
                note={note}
                snippets={['kubectl', 'get', 'pods', 'describe', 'apply -f', 'logs', 'endpoints', ...play.files]}
                actions={
                  <>
                    <IconButton icon={Eraser} label="Clear terminal" size="sm" onClick={() => { play.clear(); toTerminal(); }} />
                    <IconButton icon={RotateCcw} label="Reset environment" size="sm" onClick={() => setResetting(true)} />
                  </>
                }
              />
            </div>
            {editing && (
              <FileEditor
                key={editing.name}
                {...editing}
                onClose={() => {
                  play.edit(null);
                  toTerminal();
                }}
                onSave={(text) => {
                  play.save(editing.name, text);
                  play.edit(null);
                  notify({ id: 'file', tone: 'success', title: `Saved ${editing.name}`, description: 'The cluster changes when you apply it.' });
                  toTerminal();
                }}
              />
            )}
           </div>
          </div>
        </div>

        <section {...panel('assistant', 'Assistant')} tabIndex={wide ? undefined : 0} className={cx(side, 'flex-col overflow-hidden short:max-xl:overflow-y-auto stacked:flex-3 xl:col-start-3 xl:border-l xl:border-line', shown('assistant') ? 'flex' : 'hidden')}>
          <AssistantPanel faultId={`${base}-fault`} play={play} context={context} conceptIds={conceptIds} offered={offered} onUse={(command) => toTerminal((handle) => handle.insert(command))} />
        </section>
      </div>

      <p role="status" className="sr-only">
        {fault && `Problem noticed: ${fault.title}. The Assistant panel explains it.`}{offered && ' Would a hint help? They are in the same panel.'}
      </p>
      <ConfirmDialog
        open={resetting}
        onClose={() => setResetting(false)}
        onConfirm={() => {
          play.reset();
          toTerminal();
        }}
        title="Reset the environment?"
        confirmLabel="Reset environment"
        cancelLabel="Keep working"
        destructive
      >
        Your files and everything in the cluster go back to how they were at the start. This doesn’t cost points, and the clock keeps running.
      </ConfirmDialog>
    </div>
  );
}
