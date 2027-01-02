import type { Deployment, Environment, Pod, Service } from '@/types';
import { endpointsOf, rolloutState, templateHash, viewPod } from './cluster';
import { age, labelText, table } from './format';
import { canPull, crashLogs, pullError } from './images';

/** Simulated time zero is shown as this moment, so that dates stay the same between runs. */
const started = Date.UTC(2027, 2, 10, 9, 0, 0);
const date = (seconds: number) => `${new Date(started + seconds * 1000).toUTCString().replace(' GMT', '').replace(/(\d+) (\w+) (\d+)/, '$1 $2 $3')} +0000`;

const field = (name: string, value: string | number) => `${`${name}:`.padEnd(18)}${value}`;
const stacked = (name: string, labels: Record<string, string>) =>
  (Object.keys(labels).length ? Object.entries(labels).map(([key, value]) => `${key}=${value}`) : ['<none>'])
    .map((text, index) => (index === 0 ? field(name, text) : ' '.repeat(18) + text))
    .join('\n');

export interface EventRow {
  type: 'Normal' | 'Warning';
  reason: string;
  /** Seconds ago. */
  ago: number;
  count: number;
  from: string;
  message: string;
}

export function podEvents(pod: Pod, clock: number): EventRow[] {
  const view = viewPod(pod, clock);
  const { image, container } = pod.template;
  const row = (type: EventRow['type'], reason: string, ago: number, message: string, count = 1): EventRow => ({ type, reason, ago, count, message, from: 'kubelet' });
  const rows: EventRow[] = [
    { type: 'Normal', reason: 'Scheduled', ago: view.age, count: 1, from: 'default-scheduler', message: `Successfully assigned default/${pod.name} to ${pod.node}` },
  ];
  if (view.status === 'ContainerCreating') return [...rows, row('Normal', 'Pulling', view.age, `Pulling image "${image}"`)];

  const tries = (canPull(image) ? view.restarts : view.retries) + 1;
  if (!canPull(image)) {
    return [
      ...rows,
      row('Normal', 'Pulling', view.sinceRetry, `Pulling image "${image}"`, tries),
      row('Warning', 'Failed', view.sinceRetry, pullError(image), tries),
      row('Warning', 'Failed', view.sinceRetry, 'Error: ErrImagePull', tries),
      ...(view.status === 'ImagePullBackOff' || tries > 1
        ? [row('Normal', 'BackOff', Math.min(view.sinceRetry, 4), `Back-off pulling image "${image}"`, tries), row('Warning', 'Failed', Math.min(view.sinceRetry, 4), 'Error: ImagePullBackOff', tries)]
        : []),
    ];
  }
  const startedAgo = view.restarts > 0 ? view.sinceRetry : Math.max(0, view.age - 3);
  rows.push(
    row('Normal', 'Pulled', startedAgo, `Container image "${image}" already present on machine`, tries),
    row('Normal', 'Created', startedAgo, `Created container: ${container}`, tries),
    row('Normal', 'Started', startedAgo, `Started container ${container}`, tries),
  );
  if (crashLogs(pod.template)) rows.push(row('Warning', 'BackOff', Math.min(view.sinceRetry, 6), `Back-off restarting failed container ${container} in pod ${pod.name}`, tries));
  return rows;
}

const eventTable = (rows: EventRow[]) =>
  rows.length === 0
    ? 'Events:            <none>'
    : `Events:\n${table([
        ['  Type', 'Reason', 'Age', 'From', 'Message'],
        ['  ----', '------', '----', '----', '-------'],
        ...rows.map((row) => [`  ${row.type}`, row.reason, row.count > 1 ? `${age(row.ago)} (x${row.count})` : age(row.ago), row.from, row.message]),
      ])}`;

export function describePod(pod: Pod, { clock }: Environment): string {
  const view = viewPod(pod, clock);
  const { container, image, port, env } = pod.template;
  const crashed = crashLogs(pod.template) !== undefined && canPull(image) && view.status !== 'ContainerCreating';
  const state =
    view.status === 'Running'
      ? `    State:         Running\n      Started:     ${date(pod.createdAt + 3)}`
      : `    State:         ${view.status === 'Error' ? 'Terminated' : 'Waiting'}\n      Reason:      ${view.status}`;
  return [
    field('Name', pod.name),
    field('Namespace', 'default'),
    field('Node', pod.node),
    field('Start Time', date(pod.createdAt)),
    stacked('Labels', pod.template.labels),
    field('Status', view.ready || crashed ? 'Running' : 'Pending'),
    field('IP', pod.ip),
    ...(pod.owner ? [field('Controlled By', `ReplicaSet/${pod.owner}-${pod.hash}`)] : []),
    'Containers:',
    `  ${container}:`,
    `    Image:         ${image}`,
    `    Port:          ${port === undefined ? '<none>' : `${port}/TCP`}`,
    state,
    ...(crashed ? ['    Last State:    Terminated', '      Reason:      Error', '      Exit Code:   1'] : []),
    `    Ready:         ${view.ready ? 'True' : 'False'}`,
    `    Restart Count: ${view.restarts}`,
    ...(Object.keys(env).length ? ['    Environment:', ...Object.entries(env).map(([key, value]) => `      ${key}:  ${value}`)] : ['    Environment:   <none>']),
    eventTable(podEvents(pod, clock)),
  ].join('\n');
}

export function describeDeployment(item: Deployment, environment: Environment): string {
  const state = rolloutState(item, environment);
  const { container, image, port, env } = item.template;
  return [
    field('Name', item.name),
    field('Namespace', 'default'),
    field('CreationTimestamp', date(item.createdAt)),
    stacked('Labels', item.labels),
    field('Annotations', `deployment.kubernetes.io/revision: ${item.revision}`),
    field('Selector', labelText(item.selector)),
    field('Replicas', `${item.replicas} desired | ${state.updated} updated | ${state.total} total | ${state.available} available | ${state.total - state.available} unavailable`),
    field('StrategyType', 'RollingUpdate'),
    'Pod Template:',
    `  Labels:  ${labelText(item.template.labels)}`,
    '  Containers:',
    `   ${container}:`,
    `    Image:        ${image}`,
    `    Port:         ${port === undefined ? '<none>' : `${port}/TCP`}`,
    ...(Object.keys(env).length ? ['    Environment:', ...Object.entries(env).map(([key, value]) => `      ${key}:  ${value}`)] : ['    Environment:  <none>']),
    'Conditions:',
    table([
      ['  Type', 'Status', 'Reason'],
      ['  ----', '------', '------'],
      ['  Available', ...(state.available >= item.replicas - Math.floor(item.replicas / 4) ? ['True', 'MinimumReplicasAvailable'] : ['False', 'MinimumReplicasUnavailable'])],
      ['  Progressing', 'True', state.complete ? 'NewReplicaSetAvailable' : 'ReplicaSetUpdated'],
    ]),
    `NewReplicaSet:   ${item.name}-${templateHash(item)} (${state.updated}/${item.replicas} replicas created)`,
  ].join('\n');
}

export const endpointText = (service: Service, environment: Environment, limit = 3) => {
  const ready = endpointsOf(service, environment).map((pod) => `${pod.ip}:${service.targetPort}`);
  if (ready.length === 0) return '<none>';
  return ready.slice(0, limit).join(',') + (ready.length > limit ? ` + ${ready.length - limit} more...` : '');
};

export const describeService = (item: Service, environment: Environment) =>
  [
    field('Name', item.name),
    field('Namespace', 'default'),
    field('Selector', labelText(item.selector)),
    field('Type', item.type),
    field('IP', item.clusterIp),
    field('Port', `<unset>  ${item.port}/TCP`),
    field('TargetPort', `${item.targetPort}/TCP`),
    field('Endpoints', endpointText(item, environment)),
    'Events:            <none>',
  ].join('\n');
