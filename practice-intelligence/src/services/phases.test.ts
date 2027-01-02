import { describe, expect, it } from 'vitest';
import { findScenario } from '@/data/scenarios';
import { currentFault, metCriteria, openSession, passTime, runLine, type OpenSession } from './playground';
import { phases } from './phases';
import { createSession } from './sessions';

const scenario = findScenario('release-never-live')!;
const now = (session: OpenSession, of = scenario) =>
  phases(session, of, { faulty: currentFault(session, of) !== undefined, solved: metCriteria(session, of).size === Object.keys(of.checks).length }).find(
    ({ state }) => state === 'current',
  )!.name;
const run = (session: OpenSession, ...lines: string[]) => lines.reduce((current, line) => passTime(runLine(current, scenario, line).session, 30), session);

describe('phases', () => {
  it('follow the work, and go back to finding when a second fault is left', () => {
    let session = openSession(createSession(scenario.id, '2026-01-01T00:00:00Z'), scenario);
    expect(now(session)).toBe('Look around');
    session = run(session, 'kubectl apply -f .');
    expect(now(session)).toBe('Find the fault');
    session = run(session, 'kubectl get pods');
    expect(now(session)).toBe('Fix it');
    session = run(session, 'sed -i s/alpnie/alpine/ deployment.yaml', 'kubectl apply -f .');
    expect(now(session)).toBe('Find the fault');
    session = run(session, "sed -i 's/app: web$/app: web-frontend/' service.yaml", 'kubectl apply -f .');
    expect(now(session)).toBe('Prove it');
  });

  it('leave out the hunt when nothing is broken', () => {
    const calm = findScenario('scale-for-the-sale')!;
    const session = openSession(createSession(calm.id, '2026-01-01T00:00:00Z'), calm);
    expect(phases(session, calm, { faulty: false, solved: false }).map(({ name }) => name)).toEqual(['Look around', 'Make the change', 'Prove it']);
  });
});
