import { LogOut, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/layout/Brand';
import { PageHeader } from '@/components/layout/PageHeader';
import { TerminalLog } from '@/components/terminal/Terminal';
import { Button, Card, ConfirmDialog, DifficultyBadge, RadioGroup, Switch, useToast } from '@/components/ui';
import { defaultPreferences } from '@/data/personas';
import { useLearner, useStore } from '@/hooks/useStore';
import type { HistoryEntry, Preferences } from '@/types';

const preview: HistoryEntry[] = [
  { command: 'kubectl get pods', exitCode: 0, output: [{ text: 'No resources found in default namespace.', tone: 'default' }] },
];

export function Settings() {
  const { learner, preferences } = useLearner();
  const { dispatch } = useStore();
  const notify = useToast();
  const [confirming, setConfirming] = useState<'preferences' | 'progress' | null>(null);
  const set = (changes: Partial<Preferences>) => dispatch({ type: 'set-preferences', changes });

  return (
    <>
      <PageHeader title="Profile & Settings" art="console" description="Changes apply straight away and are saved in this browser." />
      <div className="layout-grid">
        <Card title="Profile" className="col-span-full lg:col-span-5">
          <div className="flex items-center gap-3">
            <Avatar name={learner.name} size={64} />
            <div>
              <p className="font-semibold">{learner.name}</p>
              <p className="text-muted">{learner.role}</p>
            </div>
          </div>
          <dl className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-2">
            <dt className="text-muted">Level</dt>
            <dd>
              <DifficultyBadge level={learner.level} />
            </dd>
            <dt className="text-muted">Goal</dt>
            <dd>{learner.goal}</dd>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button icon={LogOut} onClick={() => dispatch({ type: 'sign-out' })}>
              Switch learner
            </Button>
            <Button icon={RotateCcw} variant="ghost" onClick={() => setConfirming('progress')}>
              Reset progress
            </Button>
          </div>
        </Card>

        <Card
          title="Preferences"
          className="col-span-full lg:col-span-7"
          footer={
            <Button variant="ghost" onClick={() => setConfirming('preferences')}>
              Restore defaults
            </Button>
          }
        >
          <Switch
            label="Offer hints when I seem stuck"
            hint="After two failed commands, the assistant asks if you want a hint. You can always ask for one yourself."
            checked={preferences.proactiveHints}
            onChange={(proactiveHints) => set({ proactiveHints })}
          />
          <Switch
            label="Reduce motion"
            hint="Turns off animation here. Your system setting is always respected."
            checked={preferences.reduceMotion}
            onChange={(reduceMotion) => set({ reduceMotion })}
          />
          <RadioGroup
            label="Terminal text size"
            value={preferences.terminalFontSize}
            onChange={(terminalFontSize) => set({ terminalFontSize })}
            options={[
              { value: 'small', label: 'Small' },
              { value: 'medium', label: 'Medium' },
              { value: 'large', label: 'Large' },
            ]}
          />
          <div className="rounded-md border border-line bg-canvas px-4 pt-3 font-mono text-terminal">
            <TerminalLog label="Text size preview" entries={preview} />
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirming === 'preferences'}
        onClose={() => setConfirming(null)}
        onConfirm={() => {
          set(defaultPreferences(learner.personaId));
          notify({ tone: 'success', title: 'Preferences restored' });
        }}
        title="Restore default preferences?"
        confirmLabel="Restore defaults"
      >
        Your hint, motion and text size choices return to their starting values. Progress isn’t affected.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirming === 'progress'}
        onClose={() => setConfirming(null)}
        onConfirm={() => {
          dispatch({ type: 'reset-progress' });
          notify({ tone: 'success', title: 'Progress reset' });
        }}
        title={`Reset progress for ${learner.name.split(' ')[0]}?`}
        confirmLabel="Reset progress"
        cancelLabel="Keep progress"
        destructive
      >
        Lessons and challenges you completed here are removed, and the demo history starts again from today. Preferences are kept.
        This can’t be undone.
      </ConfirmDialog>
    </>
  );
}
