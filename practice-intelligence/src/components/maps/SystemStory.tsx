import { useEffect, useState } from 'react';
import type { PodState, SystemView } from '@/services/systemView';
import { isStill } from '@/utils/motion';
import { MapCaption } from './MapCaption';
import { SystemMap } from './SystemMap';

const names = ['web-1', 'web-2', 'web-3'];
const scene = (command: string, state: PodState, service: NonNullable<SystemView['service']>['state'], mood: SystemView['mood'], summary: string): { command: string; view: SystemView } => ({
  command,
  view: { app: 'web-frontend', pods: names.map((name) => ({ name, state, served: service === 'open' })), more: 0, service: { state: service }, mood, summary },
});

const scenes = [
  scene('kubectl apply -f .', 'starting', 'untested', 'busy', 'You release it.'),
  scene('kubectl get pods', 'no-image', 'untested', 'broken', 'It breaks. You look closer.'),
  scene('kubectl get endpoints', 'running', 'cut', 'broken', 'You fix it. Something else is wrong.'),
  scene('curl web-frontend', 'running', 'open', 'live', 'You prove it works.'),
];

/** What a challenge feels like, in four scenes. Without movement, only the ending. */
export function SystemStory() {
  const [at, setAt] = useState(() => (isStill() ? scenes.length - 1 : 0));
  useEffect(() => {
    if (isStill()) return;
    const timer = setInterval(() => setAt((current) => (current + 1) % scenes.length), 4200);
    return () => clearInterval(timer);
  }, []);
  const { command, view } = scenes[at]!;
  return (
    <figure aria-hidden className="sky hidden rounded-lg border border-line shadow-overlay md:block">
      <MapCaption view={view} className="px-5 pt-3" />
      <SystemMap view={view} className="h-60" />
      <p className="border-t border-line bg-canvas/70 px-5 py-3 font-mono text-caption">
        <span className="text-accent-text">learner@sandbox</span>
        <span className="text-muted">:~$</span> {command}
      </p>
    </figure>
  );
}
