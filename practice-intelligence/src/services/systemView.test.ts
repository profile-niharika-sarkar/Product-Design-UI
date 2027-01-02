import { expect, it } from 'vitest';
import { releaseNeverLive } from '@/data/scenarios/releaseNeverLive';
import { sandbox } from '@/data/scenarios/sandbox';
import { advance, execute } from './simulator';
import { systemView } from './systemView';

const after = (...lines: string[]) => lines.reduce((environment, line) => execute(environment, line).environment, releaseNeverLive.createEnvironment());

it('starts as a plan, and shows a broken pod without its cause until the terminal has', () => {
  expect(systemView(after(), false)).toMatchObject({ mood: 'quiet', service: { state: 'planned' } });
  const broken = advance(after('kubectl apply -f .'), 60);
  expect(systemView(broken, false)).toMatchObject({ mood: 'busy', service: { state: 'untested' } });
  expect(systemView(broken, false).pods.map(({ state }) => state)).toEqual(['waiting', 'waiting', 'waiting']);
  expect(systemView(broken, true)).toMatchObject({ mood: 'broken', pods: [{ state: 'no-image' }, {}, {}] });
});

it('draws the second fault only once it was noticed, and traffic once it is fixed', () => {
  const healthy = advance(after("sed -i 's/alpnie/alpine/' deployment.yaml", 'kubectl apply -f .'), 60);
  expect(systemView(healthy, false)).toMatchObject({ mood: 'busy', service: { state: 'untested' } });
  expect(systemView(healthy, true)).toMatchObject({ mood: 'broken', service: { state: 'cut' } });
  const fixed = ["sed -i 's/app: web$/app: web-frontend/' service.yaml", 'kubectl apply -f service.yaml'].reduce((environment, line) => execute(environment, line).environment, healthy);
  const view = systemView(fixed, false);
  expect(view).toMatchObject({ mood: 'live', service: { state: 'open' } });
  expect(view.pods.every(({ served }) => served)).toBe(true);
});

it('draws a limited number of pods', () => {
  const { environment } = execute(sandbox.createEnvironment(), 'kubectl scale deployment web --replicas=9');
  expect(systemView(environment, false)).toMatchObject({ more: 3, pods: { length: 6 } });
});
