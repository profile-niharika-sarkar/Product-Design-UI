import type { Cluster, Deployment, Environment, Labels, Pod, PodStatus, PodTemplate, Service } from '@/types';
import { canPull, crashLogs, listensOn } from './images';

/** Seconds from creation until the container starts, or the image fails to arrive. */
const startup = 3;
/** Seconds the plain error shows before Kubernetes reports that it is backing off. */
const errorShown = 4;

/** When each retry happens: the wait doubles from 10 seconds up to 5 minutes. */
function retries(age: number): { count: number; sinceLast: number } {
  let at = startup;
  let wait = 10;
  let count = 0;
  while (at + wait <= age) {
    at += wait;
    wait = Math.min(wait * 2, 300);
    count += 1;
  }
  return { count, sinceLast: age - at };
}

export interface PodView {
  status: PodStatus;
  ready: boolean;
  restarts: number;
  /** Tries after the first, including image downloads, which don't count as restarts. */
  retries: number;
  /** Seconds since the last try. */
  sinceRetry: number;
  age: number;
}

export function viewPod(pod: Pod, clock: number): PodView {
  const age = clock - pod.createdAt;
  const { count, sinceLast } = retries(age);
  const base = { age, sinceRetry: sinceLast, ready: false, restarts: 0, retries: count };
  if (age < startup) return { ...base, status: 'ContainerCreating' };
  if (!canPull(pod.template.image)) return { ...base, status: sinceLast < errorShown ? 'ErrImagePull' : 'ImagePullBackOff' };
  if (crashLogs(pod.template)) return { ...base, restarts: count, status: sinceLast < errorShown ? 'Error' : 'CrashLoopBackOff' };
  return { ...base, status: 'Running', ready: true };
}

export const isReady = (pod: Pod, clock: number) => viewPod(pod, clock).ready;

/** True while something is about to change by itself, so the screen should look again soon. */
export const isSettling = ({ cluster, clock }: Environment) => cluster.pods.some((pod) => clock - pod.createdAt < startup);

export const matches = (labels: Labels, selector: Labels) => {
  const wanted = Object.entries(selector);
  return wanted.length > 0 && wanted.every(([key, value]) => labels[key] === value);
};

/** The pods a Service sends traffic to. */
export const endpointsOf = (service: Service, { cluster, clock }: Environment) =>
  cluster.pods.filter((pod) => matches(pod.template.labels, service.selector) && isReady(pod, clock));

/** Whether a request sent to the Service gets an answer. */
export const answers = (service: Service, environment: Environment) =>
  endpointsOf(service, environment).some((pod) => listensOn(pod.template) === service.targetPort);

const alphabet = 'bcdfghjklmnpqrstvwxz2456789';
function code(seed: string, length: number): string {
  let hash = 2166136261;
  let result = '';
  for (let index = 0; index < length; index += 1) {
    for (const char of `${seed}${index}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    result += alphabet[(hash >>> 8) % alphabet.length];
  }
  return result;
}

export const templateHash = ({ name, template }: Pick<Deployment, 'name' | 'template'>) => code(name + JSON.stringify(template), 9);

export const workers = ['worker-1', 'worker-2'];

export function createPod(environment: Environment, template: PodTemplate, from: { name: string } | { owner: string; hash: string }): Environment {
  const serial = environment.serial + 1;
  const index = serial % workers.length;
  const pod: Pod = {
    ...('owner' in from ? { ...from, name: `${from.owner}-${from.hash}-${code(`pod${serial}`, 5)}` } : from),
    template,
    node: workers[index]!,
    ip: `10.244.${index + 1}.${serial + 3}`,
    createdAt: environment.clock,
  };
  return { ...environment, serial, cluster: { ...environment.cluster, pods: [...environment.cluster.pods, pod] } };
}

const withPods = (environment: Environment, pods: Pod[]): Environment => ({ ...environment, cluster: { ...environment.cluster, pods } });

/** One round of what the Deployment controller does: move towards the wanted pods without dropping below enough ready ones. */
function reconcileOne(environment: Environment, deployment: Deployment): Environment {
  const { name, replicas, template } = deployment;
  const hash = templateHash(deployment);
  const ready = (pod: Pod) => isReady(pod, environment.clock);
  const mine = environment.cluster.pods.filter((pod) => pod.owner === name);
  const fresh = mine.filter((pod) => pod.hash === hash);
  const old = mine.filter((pod) => pod.hash !== hash);
  const removed = new Set<Pod>();

  // Scaling down: unready pods go first, then the newest.
  const surplus = fresh.toSorted((a, b) => Number(ready(b)) - Number(ready(a)) || a.createdAt - b.createdAt).slice(replicas);
  surplus.forEach((pod) => removed.add(pod));

  const spare = Math.ceil(replicas / 4);
  const enough = replicas - Math.floor(replicas / 4);
  const waiting = fresh.filter((pod) => !ready(pod)).length;
  let removable = Math.max(0, mine.length - removed.size - enough - waiting);
  for (const pod of old.toSorted((a, b) => Number(ready(a)) - Number(ready(b)))) {
    if (removable === 0) break;
    removed.add(pod);
    removable -= 1;
  }

  let next = removed.size > 0 ? withPods(environment, environment.cluster.pods.filter((pod) => !removed.has(pod))) : environment;
  const missing = replicas - (fresh.length - surplus.length);
  const room = old.length > 0 ? replicas + spare - (mine.length - removed.size) : missing;
  for (let index = 0; index < Math.min(missing, room); index += 1) next = createPod(next, template, { owner: name, hash });
  return next;
}

export const reconcile = (environment: Environment) =>
  environment.cluster.deployments.reduce(reconcileOne, environment);

/** Lets simulated time pass. Runs second by second at first, because rollouts move in several steps. */
export function advance(environment: Environment, seconds: number): Environment {
  let next = environment;
  const steps = Math.min(Math.floor(seconds), 90);
  for (let index = 0; index < steps; index += 1) next = reconcile({ ...next, clock: next.clock + 1 });
  return seconds > steps ? reconcile({ ...next, clock: next.clock + seconds - steps }) : next;
}

export const updateCluster = (environment: Environment, changes: Partial<Cluster>): Environment =>
  reconcile({ ...environment, cluster: { ...environment.cluster, ...changes } });

/** Creates or replaces a Deployment. A changed template makes a new revision; a changed replica count doesn't. */
export function putDeployment(environment: Environment, wanted: Pick<Deployment, 'name' | 'labels' | 'selector' | 'replicas' | 'template'>): Environment {
  const { deployments } = environment.cluster;
  const live = deployments.find((item) => item.name === wanted.name);
  const changed = live && templateHash(live) !== templateHash(wanted);
  const next: Deployment = live
    ? {
        ...live,
        ...wanted,
        revision: changed ? live.revision + 1 : live.revision,
        history: changed
          ? [
              // Going back to an earlier template moves it to the newest revision, as Kubernetes does.
              ...live.history.filter((item) => templateHash({ name: live.name, template: item.template }) !== templateHash(wanted)),
              { revision: live.revision, template: live.template },
            ]
          : live.history,
      }
    : { ...wanted, revision: 1, history: [], createdAt: environment.clock };
  return updateCluster(environment, {
    deployments: live ? deployments.map((item) => (item === live ? next : item)) : [...deployments, next],
  });
}

export function rolloutState(deployment: Deployment, { cluster, clock }: Environment) {
  const mine = cluster.pods.filter((pod) => pod.owner === deployment.name);
  const updated = mine.filter((pod) => pod.hash === templateHash(deployment));
  return {
    total: mine.length,
    updated: updated.length,
    /** Ready pods of any version, which is what the READY column counts. */
    available: mine.filter((pod) => isReady(pod, clock)).length,
    updatedAvailable: updated.filter((pod) => isReady(pod, clock)).length,
    complete:
      mine.length === deployment.replicas &&
      updated.length === deployment.replicas &&
      updated.every((pod) => isReady(pod, clock)),
  };
}

/** An address that is stable for a given name, in the usual Service range. */
export const serviceIp = (name: string) => {
  const sum = [...name].reduce((total, char) => (total * 31 + char.charCodeAt(0)) % 60000, 7);
  return `10.96.${(sum >> 8) % 250}.${(sum % 250) + 2}`;
};
