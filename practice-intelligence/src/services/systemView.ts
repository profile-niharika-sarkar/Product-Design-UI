import type { Environment } from '@/types';
import { answers, endpointsOf, viewPod } from './simulator';

export type PodState = 'planned' | 'starting' | 'running' | 'waiting' | 'no-image' | 'crashing';

export interface SystemPod {
  name: string;
  state: PodState;
  /** A Service sends visitors here. */
  served: boolean;
}

export interface SystemView {
  /** What the pods belong to, when there is one clear answer. */
  app?: string;
  pods: SystemPod[];
  /** Pods beyond those drawn. */
  more: number;
  /** Absent when this system has no Service, now or in its files. */
  service?: { name?: string; state: 'planned' | 'untested' | 'cut' | 'open' };
  mood: 'quiet' | 'busy' | 'broken' | 'live';
  summary: string;
}

const drawn = 6;

/**
 * The cluster as a picture. A cause is drawn only once the terminal has shown it (`revealed`):
 * until then a broken pod is just “not ready”, so the map never solves the puzzle first.
 */
export function systemView(environment: Environment, revealed: boolean): SystemView {
  const { cluster, clock, files } = environment;
  const manifests = Object.values(files).join('\n---\n');
  const live = cluster.services.at(-1);
  const expectsService = live !== undefined || /^kind:\s*Service\s*$/m.test(manifests);
  const served = new Set(cluster.services.flatMap((service) => (answers(service, environment) ? endpointsOf(service, environment).map((pod) => pod.name) : [])));

  const pods = cluster.pods.map((pod): SystemPod => {
    const { status, ready } = viewPod(pod, clock);
    const cause = status === 'ErrImagePull' || status === 'ImagePullBackOff' ? 'no-image' : 'crashing';
    return { name: pod.name, served: served.has(pod.name), state: ready ? 'running' : status === 'ContainerCreating' ? 'starting' : revealed ? cause : 'waiting' };
  });
  const has = (state: PodState) => pods.some((pod) => pod.state === state);
  const service = expectsService
    ? { name: live?.name, state: !live ? ('planned' as const) : served.size > 0 ? ('open' as const) : revealed && has('running') ? ('cut' as const) : ('untested' as const) }
    : undefined;

  const [mood, summary]: [SystemView['mood'], string] =
    pods.length === 0
      ? ['quiet', 'Nothing is running yet.']
      : has('no-image')
        ? ['broken', 'The pods can’t get their image.']
        : has('crashing')
          ? ['broken', 'The container starts, then stops again.']
          : has('starting')
            ? ['busy', 'Pods are starting.']
            : has('waiting')
              ? ['busy', 'Something isn’t ready. Why?']
              : service?.state === 'cut'
                ? ['broken', 'Visitors can’t reach the pods.']
                : service && service.state !== 'open'
                  ? ['busy', 'Pods are up. Can visitors get in?']
                  : ['live', service ? 'Visitors are getting through.' : 'Everything is up and running.'];

  return {
    app: cluster.deployments.at(-1)?.name,
    pods: pods.length > 0 ? pods.slice(0, drawn) : Array.from({ length: 3 }, (_, index) => ({ name: `planned-${index}`, state: 'planned', served: false })),
    more: Math.max(pods.length - drawn, 0),
    service,
    mood,
    summary,
  };
}
