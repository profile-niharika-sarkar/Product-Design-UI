import { createContext, use, useEffect, useReducer, useState, type Dispatch, type ReactNode } from 'react';
import { useToast } from '@/components/ui';
import { load, save } from '@/services/storage';
import { reduce, type StoreAction } from '@/services/store';
import type { LearnerState, PersistedState } from '@/types';

const StoreContext = createContext<{ state: PersistedState; dispatch: Dispatch<StoreAction> } | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loaded] = useState(() => load());
  const [state, dispatch] = useReducer(reduce, loaded.state);
  const notify = useToast();

  useEffect(() => {
    if (loaded.problem === 'unreadable') {
      notify({
        id: 'storage',
        tone: 'danger',
        title: "Saved progress couldn't be read",
        description: 'You are starting from the beginning. New progress will be saved.',
      });
    }
  }, [loaded, notify]);

  useEffect(() => {
    if (!save(state)) {
      notify({
        id: 'storage',
        tone: 'danger',
        title: "Progress isn't being saved",
        description: 'This browser is blocking storage. Everything works, but closing the tab will lose your progress.',
      });
    }
  }, [state, notify]);

  // Display preferences apply to the whole document, including dialogs.
  const preferences = state.signedInAs ? state.learners[state.signedInAs]?.preferences : undefined;
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.terminalSize = preferences?.terminalFontSize ?? 'medium';
    root.toggleAttribute('data-reduce-motion', preferences?.reduceMotion ?? false);
  }, [preferences?.terminalFontSize, preferences?.reduceMotion]);

  return <StoreContext value={{ state, dispatch }}>{children}</StoreContext>;
}

export function useStore() {
  const store = use(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}

/** The signed-in learner. Only for pages inside the app shell, which guarantees there is one. */
export function useLearner(): LearnerState {
  const { state } = useStore();
  const current = state.signedInAs && state.learners[state.signedInAs];
  if (!current) throw new Error('useLearner needs a signed-in learner');
  return current;
}
