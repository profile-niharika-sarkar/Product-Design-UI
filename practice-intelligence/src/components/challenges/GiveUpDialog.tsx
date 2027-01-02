import { ConfirmDialog } from '@/components/ui';
import { useLearner, useStore } from '@/hooks/useStore';
import type { ChallengeSession } from '@/types';

export const giveUpConsequence = (session: ChallengeSession | null) =>
  session && session.history.length > 0
    ? 'It will be recorded as unfinished, and you can start it again later.'
    : 'You haven’t run anything yet, so nothing is recorded.';

export function GiveUpDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { activeSession } = useLearner();
  const { dispatch } = useStore();
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      onConfirm={() => dispatch({ type: 'abandon-challenge', at: new Date().toISOString() })}
      title="Give up on this challenge?"
      confirmLabel="Give up"
      cancelLabel="Keep going"
      destructive
    >
      Your terminal and files are cleared. {giveUpConsequence(activeSession)}
    </ConfirmDialog>
  );
}
