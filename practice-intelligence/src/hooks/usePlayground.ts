import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clearTerminal, currentFault, metCriteria, passTime, pastFaults, resetEnvironment, runLine, saveFile, validate, visibleEntries, type OpenSession } from '@/services/playground';
import { openNextHint } from '@/services/hints';
import { isSettling } from '@/services/simulator';
import type { Scenario } from '@/types';

/** Seconds of active time gathered before they are written to the session. */
const batch = 5;

/**
 * Connects a session to the simulator. Time counts only while the tab is visible, and is passed on
 * in small batches, except while pods are starting, when the checklist should react at once.
 */
export function usePlayground(scenario: Scenario, session: OpenSession, onChange: (session: OpenSession) => void) {
  const latest = useRef(session);
  const save = useRef(onChange);
  const waiting = useRef(0);
  const [seconds, setSeconds] = useState(session.elapsedSeconds);
  const [editing, setEditing] = useState<string | null>(null);

  useEffect(() => {
    latest.current = session;
    save.current = onChange;
  });

  const commit = useCallback((next: OpenSession) => {
    latest.current = next;
    save.current(next);
  }, []);

  /** The session with time up to this moment. */
  const upToDate = useCallback(() => {
    const whole = Math.floor(waiting.current);
    waiting.current -= whole;
    return passTime(latest.current, whole);
  }, []);

  useEffect(() => {
    let last = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      // A long gap means the tab or the computer was asleep, which isn't working time.
      if (!document.hidden) waiting.current += Math.min((now - last) / 1000, 2);
      last = now;
      if (waiting.current >= (isSettling(latest.current.environment) ? 1 : batch)) commit(upToDate());
      setSeconds(Math.floor(latest.current.elapsedSeconds + waiting.current));
    }, 1000);
    return () => {
      clearInterval(timer);
      if (waiting.current >= 1) commit(upToDate());
    };
  }, [commit, upToDate]);

  return {
    session,
    /** Active seconds, for the clock on screen. */
    seconds,
    files: Object.keys(session.environment.files).sort(),
    entries: useMemo(() => visibleEntries(session), [session.history, session.cleared]),
    commands: useMemo(() => session.history.map((entry) => entry.command), [session.history]),
    met: metCriteria(session, scenario),
    fault: currentFault(session, scenario),
    past: pastFaults(session, scenario),
    run: (line: string) => {
      const result = runLine(upToDate(), scenario, line);
      commit(result.session);
      if (result.openEditor) setEditing(result.openEditor);
    },
    validate: () => {
      const result = validate(upToDate(), scenario);
      commit(result.session);
      return result;
    },
    clear: () => commit(clearTerminal(latest.current)),
    reset: () => {
      setEditing(null);
      commit(resetEnvironment(upToDate(), scenario));
    },
    openHint: (errorId: string) => commit(openNextHint(upToDate(), errorId)),
    declineHint: () => commit({ ...latest.current, hintDeclinedAt: latest.current.history.length }),
    editing: editing === null ? null : { name: editing, text: session.environment.files[editing] ?? '', isNew: session.environment.files[editing] === undefined },
    edit: setEditing,
    save: (name: string, text: string) => commit(saveFile(upToDate(), name, text)),
  };
}

export type Play = ReturnType<typeof usePlayground>;
