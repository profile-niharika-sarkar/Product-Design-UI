import type { ChallengeSession, Scenario } from '@/types';

export interface Phase {
  name: string;
  state: 'done' | 'current' | 'ahead';
}

/**
 * Where someone is in the work of an engineer on call. Read from what happened, never advanced by a
 * button, so a second fault leads back to finding it. Says nothing the terminal hasn't shown.
 */
export function phases(session: ChallengeSession, scenario: Scenario, { faulty, solved }: { faulty: boolean; solved: boolean }): Phase[] {
  const hunt = scenario.planted.length > 0;
  const names = hunt ? ['Look around', 'Find the fault', 'Fix it', 'Prove it'] : ['Look around', 'Make the change', 'Prove it'];
  const at = solved ? names.length - 1 : session.history.length === 0 ? 0 : hunt && faulty ? 2 : 1;
  return names.map((name, index) => ({ name, state: index < at ? 'done' : index === at ? 'current' : 'ahead' }));
}
