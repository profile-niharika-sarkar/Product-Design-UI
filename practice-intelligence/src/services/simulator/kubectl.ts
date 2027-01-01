import type { Deployment, Environment, Evidence, OutputLine, Pod, Service } from '@/types';
import { advance, createPod, endpointsOf, matches, putDeployment, reconcile, rolloutState, templateHash, updateCluster, viewPod, workers } from './cluster';
import { describeDeployment, describePod, describeService, endpointText, podEvents } from './describe';
import { age, diff, labelText, lines, note, table } from './format';
import { canPull, crashLogs, startupLogs } from './images';
import { findLive, isUnchanged, merged, parseManifest, readFile, toContainer, toManifest, toYaml, type Resource } from './manifest';

export interface Outcome {
  environment: Environment;
  output: OutputLine[];
  exitCode: number;
  evidence?: Evidence[];
}

/** Ends the command with a message and a non-zero exit code. */
class Failure extends Error {
  constructor(
    message: string,
    readonly exitCode = 1,
    readonly hint?: string,
  ) {
    super(message);
  }
}

// ── Arguments ──────────────────────────────────────────────────────────────

const shortFlags: Record<string, string> = { f: 'filename', n: 'namespace', o: 'output', l: 'selector', A: 'all-namespaces', p: 'previous', c: 'container', w: 'watch', R: 'recursive' };
const withValue = new Set(['filename', 'namespace', 'output', 'selector', 'container', 'replicas', 'image', 'tail', 'to-revision', 'port', 'sort-by', 'revision', 'since', 'timeout']);
const switches = new Set(['all-namespaces', 'previous', 'follow', 'watch', 'show-labels', 'all', 'recursive', 'overwrite', 'no-headers', 'wait', 'force', 'now']);

interface Args {
  words: string[];
  files: string[];
  flags: Record<string, string>;
}

function parseArgs(tokens: string[]): Args {
  const args: Args = { words: [], files: [], flags: {} };
  const set = (name: string, value: string) => {
    if (name === 'filename') args.files.push(...value.split(','));
    else args.flags[name] = value;
  };
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]!;
    if (!token.startsWith('-') || token === '-') {
      args.words.push(token);
      continue;
    }
    const isLong = token.startsWith('--');
    const equals = token.indexOf('=');
    const written = isLong ? token.slice(2, equals < 0 ? undefined : equals) : token[1]!;
    // `-f` follows logs, and names a file everywhere else.
    const name = isLong ? written : written === 'f' && args.words[0] === 'logs' ? 'follow' : shortFlags[written];
    if (!name || !(withValue.has(name) || switches.has(name))) {
      throw new Failure(isLong ? `error: unknown flag: --${written}` : `error: unknown shorthand flag: '${written}' in ${token}`, 1, 'It may be a real option that this simulation leaves out.');
    }
    if (switches.has(name)) {
      set(name, equals < 0 ? 'true' : token.slice(equals + 1));
      continue;
    }
    const attached = isLong ? (equals < 0 ? undefined : token.slice(equals + 1)) : token.slice(2).replace(/^=/, '') || undefined;
    const value = attached ?? tokens[(index += 1)];
    if (value === undefined) throw new Failure(`error: flag needs an argument: ${isLong ? `--${name}` : `'${written}' in ${token}`}`);
    set(name, value);
  }
  return args;
}

const whole = (value: string | undefined, flag: string) => {
  if (value === undefined) return undefined;
  if (!/^\d+$/.test(value)) throw new Failure(`error: invalid argument "${value}" for "--${flag}" flag: strconv.ParseInt: parsing "${value}": invalid syntax`);
  return Number(value);
};

// ── Resource names ─────────────────────────────────────────────────────────

type Kind = 'pods' | 'deployments' | 'services' | 'endpoints' | 'replicasets' | 'nodes' | 'events' | 'namespaces' | 'configmaps' | 'secrets' | 'ingresses';

const aliases: Record<Kind, string[]> = {
  pods: ['pod', 'pods', 'po'],
  deployments: ['deployment', 'deployments', 'deploy'],
  services: ['service', 'services', 'svc'],
  endpoints: ['endpoint', 'endpoints', 'ep'],
  replicasets: ['replicaset', 'replicasets', 'rs'],
  nodes: ['node', 'nodes', 'no'],
  events: ['event', 'events', 'ev'],
  namespaces: ['namespace', 'namespaces', 'ns'],
  configmaps: ['configmap', 'configmaps', 'cm'],
  secrets: ['secret', 'secrets'],
  ingresses: ['ingress', 'ingresses', 'ing'],
};

function toKind(word: string): Kind {
  const bare = word.toLowerCase().replace(/\.(apps|v1).*$/, '');
  const found = (Object.keys(aliases) as Kind[]).find((kind) => aliases[kind].includes(bare));
  if (!found) throw new Failure(`error: the server doesn't have a resource type "${word}"`);
  return found;
}

const fullName = (kind: Kind) => (kind === 'deployments' || kind === 'replicasets' ? `${kind}.apps` : kind);
const notFound = (kind: Kind, name: string) => new Failure(`Error from server (NotFound): ${fullName(kind)} "${name}" not found`);

/** Reads `pods a b`, `pod/a deploy/b` and `pods,svc`. */
function targets(words: string[]): { kind: Kind; names: string[] }[] {
  const [first, ...rest] = words;
  if (!first) throw new Failure('error: You must specify the type of resource, such as "pods" or "deployment".');
  if (first.includes('/')) {
    return words.map((word) => {
      const [kind, name] = word.split('/');
      if (!kind || !name) throw new Failure('error: arguments in resource/name form must have a single resource and name');
      return { kind: toKind(kind), names: [name] };
    });
  }
  const kinds = first === 'all' ? (['pods', 'services', 'deployments', 'replicasets'] as Kind[]) : first.split(',').map(toKind);
  return kinds.map((kind) => ({ kind, names: rest }));
}

function selectorOf(flags: Args['flags']): ((labels: Record<string, string>) => boolean) | undefined {
  if (flags.selector === undefined) return undefined;
  const parts = flags.selector.split(',').map((part) => part.split(/==?/));
  if (parts.some((part) => part.length !== 2)) throw new Failure('error: this simulation supports selectors in the form key=value');
  const wanted = Object.fromEntries(parts.map(([key, value]) => [key!, value!]));
  return (labels) => matches(labels, wanted);
}

const deploymentNamed = (environment: Environment, name: string): Deployment => {
  const found = environment.cluster.deployments.find((item) => item.name === name);
  if (!found) throw notFound('deployments', name);
  return found;
};

/** The one Deployment a command like `scale` or `rollout` is about. */
function oneDeployment(environment: Environment, words: string[], usage: string): Deployment {
  if (words.length === 0) throw new Failure(`error: required resource not specified\nUsage: ${usage}`);
  const [target] = targets(words);
  const name = target!.names[0];
  if (!name) throw new Failure(`error: required resource name not specified\nUsage: ${usage}`);
  if (target!.kind !== 'deployments') throw new Failure(`error: this command works on deployments, not ${target!.kind}`);
  return deploymentNamed(environment, name);
}

// ── get ────────────────────────────────────────────────────────────────────

interface Listing {
  header: string[];
  wide?: string[];
  rows: { name: string; labels: Record<string, string>; cells: string[]; wide?: string[]; object?: unknown }[];
}

function list(kind: Kind, environment: Environment): Listing {
  const { cluster, clock } = environment;
  const since = (at: number) => age(clock - at);
  switch (kind) {
    case 'pods':
      return {
        header: ['NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE'],
        wide: ['IP', 'NODE'],
        rows: cluster.pods.map((pod) => {
          const view = viewPod(pod, clock);
          const restarts = view.restarts > 0 ? `${view.restarts} (${age(view.sinceRetry)} ago)` : '0';
          return {
            name: pod.name,
            labels: pod.template.labels,
            cells: [pod.name, view.ready ? '1/1' : '0/1', view.status, restarts, since(pod.createdAt)],
            wide: [view.status === 'ContainerCreating' ? '<none>' : pod.ip, pod.node],
            object: podObject(pod, clock),
          };
        }),
      };
    case 'deployments':
      return {
        header: ['NAME', 'READY', 'UP-TO-DATE', 'AVAILABLE', 'AGE'],
        wide: ['CONTAINERS', 'IMAGES', 'SELECTOR'],
        rows: cluster.deployments.map((item) => {
          const state = rolloutState(item, environment);
          return {
            name: item.name,
            labels: item.labels,
            cells: [item.name, `${state.available}/${item.replicas}`, String(state.updated), String(state.available), since(item.createdAt)],
            wide: [item.template.container, item.template.image, labelText(item.selector)],
            object: { ...toManifest(item), status: { replicas: state.total, readyReplicas: state.available, updatedReplicas: state.updated } },
          };
        }),
      };
    case 'services':
      return {
        header: ['NAME', 'TYPE', 'CLUSTER-IP', 'EXTERNAL-IP', 'PORT(S)', 'AGE'],
        wide: ['SELECTOR'],
        rows: cluster.services.map((item) => ({
          name: item.name,
          labels: {},
          cells: [item.name, item.type, item.clusterIp, '<none>', `${item.port}/TCP`, since(item.createdAt)],
          wide: [labelText(item.selector)],
          object: toManifest(item),
        })),
      };
    case 'endpoints':
      return {
        header: ['NAME', 'ENDPOINTS', 'AGE'],
        rows: cluster.services.map((item) => ({
          name: item.name,
          labels: {},
          cells: [item.name, endpointText(item, environment), since(item.createdAt)],
          object: {
            apiVersion: 'v1',
            kind: 'Endpoints',
            metadata: { name: item.name },
            subsets: endpointsOf(item, environment).map((pod) => ({ addresses: [{ ip: pod.ip, targetRef: { kind: 'Pod', name: pod.name } }], ports: [{ port: item.targetPort }] })),
          },
        })),
      };
    case 'replicasets':
      return {
        header: ['NAME', 'DESIRED', 'CURRENT', 'READY', 'AGE'],
        rows: cluster.deployments.flatMap((item) => {
          const current = templateHash(item);
          return [item.template, ...item.history.map((entry) => entry.template)].map((template) => {
            const hash = templateHash({ name: item.name, template });
            const pods = cluster.pods.filter((pod) => pod.owner === item.name && pod.hash === hash);
            const name = `${item.name}-${hash}`;
            const ready = pods.filter((pod) => viewPod(pod, clock).ready).length;
            return { name, labels: template.labels, cells: [name, String(hash === current ? item.replicas : pods.length), String(pods.length), String(ready), since(item.createdAt)] };
          });
        }),
      };
    case 'nodes':
      return {
        header: ['NAME', 'STATUS', 'ROLES', 'AGE', 'VERSION'],
        rows: ['control-plane', ...workers].map((name) => ({ name, labels: {}, cells: [name, 'Ready', name === 'control-plane' ? 'control-plane' : '<none>', '41d', 'v1.34.2'] })),
      };
    case 'events':
      return {
        header: ['LAST SEEN', 'TYPE', 'REASON', 'OBJECT', 'MESSAGE'],
        rows: cluster.pods
          .flatMap((pod) => podEvents(pod, clock).map((event) => ({ event, pod })))
          .sort((a, b) => b.event.ago - a.event.ago)
          .map(({ event, pod }) => ({ name: pod.name, labels: {}, cells: [age(event.ago), event.type, event.reason, `pod/${pod.name}`, event.message] })),
      };
    case 'namespaces':
      return { header: ['NAME', 'STATUS', 'AGE'], rows: ['default', 'kube-system'].map((name) => ({ name, labels: {}, cells: [name, 'Active', '41d'] })) };
    default:
      return { header: [], rows: [] };
  }
}

const podObject = (pod: Pod, clock: number) => {
  const view = viewPod(pod, clock);
  return {
    apiVersion: 'v1',
    kind: 'Pod',
    metadata: { name: pod.name, labels: pod.template.labels },
    spec: { containers: [toContainer(pod.template)], nodeName: pod.node },
    status: { phase: view.ready ? 'Running' : 'Pending', podIP: pod.ip, containerStatuses: [{ name: pod.template.container, ready: view.ready, restartCount: view.restarts }] },
  };
};

function get(environment: Environment, { words, flags }: Args): Outcome {
  const wanted = targets(words.slice(1));
  const filter = selectorOf(flags);
  const format = flags.output;
  if (format && !['wide', 'yaml', 'json', 'name'].includes(format)) throw new Failure(`error: output format "${format}" isn't available in this simulation. Try wide, yaml, json or name.`);
  const elsewhere = flags.namespace !== undefined && flags.namespace !== 'default' && !flags['all-namespaces'];

  const blocks: string[] = [];
  const objects: unknown[] = [];
  const missing: string[] = [];
  const evidence = new Set<Evidence>();
  for (const { kind, names } of wanted) {
    const listing = list(kind, environment);
    let rows = elsewhere ? [] : listing.rows;
    for (const name of names) if (!rows.some((row) => row.name === name)) missing.push(notFound(kind, name).message);
    if (names.length) rows = rows.filter((row) => names.includes(row.name));
    if (filter) rows = rows.filter((row) => filter(row.labels));
    if (rows.length === 0) continue;

    if (kind === 'endpoints') evidence.add('endpoints');
    if (kind === 'events') evidence.add('pod-events');
    if (kind === 'services' && format && format !== 'name') evidence.add('selector');
    if (kind === 'pods' && (flags['show-labels'] || format === 'yaml' || format === 'json')) evidence.add('labels');

    if (format === 'yaml' || format === 'json') objects.push(...rows.map((row) => row.object ?? { metadata: { name: row.name } }));
    else if (format === 'name') blocks.push(rows.map((row) => `${kind === 'deployments' || kind === 'replicasets' ? `${kind.slice(0, -1)}.apps` : kind.slice(0, -1)}/${row.name}`).join('\n'));
    else {
      const wide = format === 'wide' && listing.wide;
      const everywhere = flags['all-namespaces'] && kind !== 'nodes' && kind !== 'namespaces';
      const prefix = wanted.length > 1 ? { pods: 'pod/', services: 'service/', deployments: 'deployment.apps/', replicasets: 'replicaset.apps/' }[kind as string] : undefined;
      const extra = (cells: string[], more: string[] | undefined, labels: string) => [
        ...(everywhere ? ['default'] : []),
        prefix ? prefix + cells[0] : cells[0]!,
        ...cells.slice(1),
        ...(wide ? (more ?? []) : []),
        ...(flags['show-labels'] ? [labels] : []),
      ];
      const header = [...(everywhere ? ['NAMESPACE'] : []), ...listing.header, ...(wide ? listing.wide! : []), ...(flags['show-labels'] ? ['LABELS'] : [])];
      const body = rows.map((row) => extra(row.cells, row.wide, labelText(row.labels)));
      blocks.push(table(flags['no-headers'] ? body : [header, ...body]));
    }
  }
  if (objects.length) {
    const value = objects.length === 1 ? objects[0] : { apiVersion: 'v1', kind: 'List', items: objects };
    blocks.push(format === 'json' ? JSON.stringify(value, null, 4) : toYaml(value));
  }
  const output = blocks.length ? lines(blocks.join('\n\n')) : [];
  if (flags.watch) output.push(...note('--watch shows one snapshot here. Run the command again to see changes.'));
  missing.forEach((message) => output.push(...lines(message, 'error')));
  if (output.length === 0) output.push(...lines(`No resources found${flags['all-namespaces'] ? '' : ` in ${flags.namespace ?? 'default'} namespace`}.`));
  return { environment, output, exitCode: missing.length ? 1 : 0, evidence: [...evidence] };
}

// ── describe and logs ──────────────────────────────────────────────────────

function describe(environment: Environment, { words, flags }: Args): Outcome {
  const evidence = new Set<Evidence>();
  const filter = selectorOf(flags);
  const text = targets(words.slice(1)).flatMap(({ kind, names }) => {
    const pick = <T extends { name: string }>(items: T[], labels: (item: T) => Record<string, string>): T[] => {
      if (names.length === 0) return filter ? items.filter((item) => filter(labels(item))) : items;
      // Like kubectl, describe accepts the beginning of a name.
      return names.flatMap((name) => {
        const exact = items.filter((item) => item.name === name);
        const found = exact.length ? exact : items.filter((item) => item.name.startsWith(name));
        if (found.length === 0) throw notFound(kind, name);
        return found;
      });
    };
    const { cluster } = environment;
    switch (kind) {
      case 'pods': {
        const pods = pick(cluster.pods, (pod) => pod.template.labels);
        if (pods.length) evidence.add('pod-events').add('labels');
        return pods.map((pod) => describePod(pod, environment));
      }
      case 'deployments':
        return pick(cluster.deployments, (item) => item.labels).map((item) => describeDeployment(item, environment));
      case 'services': {
        const services = pick<Service>(cluster.services, () => ({}));
        if (services.length) evidence.add('selector').add('endpoints');
        return services.map((item) => describeService(item, environment));
      }
      default:
        throw new Failure(`describe ${kind} isn't available in this simulation. Try pod, deployment or service.`);
    }
  });
  return { environment, output: lines(text.length ? text.join('\n\n\n') : 'No resources found in default namespace.'), exitCode: 0, evidence: [...evidence] };
}

function logs(environment: Environment, { words, flags }: Args): Outcome {
  const { cluster, clock } = environment;
  const word = words[1];
  const filter = selectorOf(flags);
  let pod: Pod | undefined;
  let chosen: OutputLine[] = [];
  if (!word && !filter) throw new Failure('error: expected \'logs [-f] [-p] (POD | TYPE/NAME)\'.\nPOD or TYPE/NAME is a required argument for the logs command');
  if (filter && !word) {
    pod = cluster.pods.find((item) => filter(item.template.labels));
    if (!pod) return { environment, output: lines('No resources found in default namespace.'), exitCode: 0 };
  } else if (word!.includes('/')) {
    const [target] = targets([word!]);
    const name = target!.names[0]!;
    if (target!.kind === 'deployments') {
      deploymentNamed(environment, name);
      const pods = cluster.pods.filter((item) => item.owner === name);
      pod = pods[0];
      if (!pod) throw new Failure(`error: timed out waiting for the condition`);
      if (pods.length > 1) chosen = lines(`Found ${pods.length} pods, using pod/${pod.name}`);
    } else if (target!.kind === 'pods') pod = cluster.pods.find((item) => item.name === name);
    else throw new Failure(`error: logs work on pods and deployments, not ${target!.kind}`);
    if (!pod) throw notFound('pods', name);
  } else {
    pod = cluster.pods.find((item) => item.name === word);
    if (!pod) throw notFound('pods', word!);
  }

  const view = viewPod(pod, clock);
  const { container, image } = pod.template;
  const waiting = `Error from server (BadRequest): container "${container}" in pod "${pod.name}" is waiting to start:`;
  if (view.status === 'ContainerCreating') throw new Failure(`${waiting} ContainerCreating`);
  if (!canPull(image)) throw new Failure(`${waiting} ${view.status === 'ErrImagePull' ? 'image can\'t be pulled' : 'trying and failing to pull image'}`);
  const crash = crashLogs(pod.template);
  if (flags.previous && view.restarts === 0) {
    throw new Failure(`Error from server (BadRequest): previous terminated container "${container}" in pod "${pod.name}" not found`);
  }
  const text = crash ?? startupLogs(pod.template);
  const tail = whole(flags.tail, 'tail');
  return {
    environment,
    output: [...chosen, ...lines((tail === undefined ? text : tail === 0 ? [] : text.slice(-tail)).join('\n')), ...(flags.follow ? note('-f shows what has been logged so far and returns.') : [])],
    exitCode: 0,
    evidence: crash ? ['pod-logs'] : [],
  };
}

// ── apply, diff and delete ─────────────────────────────────────────────────

const isYaml = (name: string) => /\.ya?ml$/.test(name);

/** Turns `-f` arguments into file names. `.` means every manifest in the folder. */
function filesFrom(environment: Environment, { files, words }: Args, verb: string): string[] {
  if (files.length === 0) {
    const guess = words[1] && isYaml(words[1]) ? `Did you mean: kubectl ${verb} -f ${words[1]}` : undefined;
    throw new Failure('error: must specify one of -f and -k', 1, guess);
  }
  return files.flatMap((file) => {
    const name = file.replace(/^\.\//, '');
    if (name === '' || name === '.') {
      const found = Object.keys(environment.files).filter(isYaml).sort();
      if (found.length === 0) throw new Failure('error: error reading [.]: recognized file extensions are [.json .yaml .yml]');
      return found;
    }
    if (readFile(environment, name) === undefined) throw new Failure(`error: the path "${file}" does not exist`);
    return [name];
  });
}

function readFiles(environment: Environment, names: string[]) {
  const errors: OutputLine[] = [];
  const ignored = new Set<string>();
  const resources: Resource[] = [];
  for (const name of names) {
    const parsed = parseManifest(readFile(environment, name)!, name);
    if ('error' in parsed) errors.push(...lines(parsed.error, 'error'));
    else {
      resources.push(...parsed.resources);
      parsed.ignored.forEach((path) => ignored.add(path));
    }
  }
  return { resources, errors, ignored: [...ignored] };
}

const refOf = (resource: Resource) => `${resource.kind === 'Deployment' ? 'deployment.apps' : 'service'}/${resource.value.name}`;

const sameSelector = (a: Record<string, string>, b: Record<string, string>) => JSON.stringify(a) === JSON.stringify(b);

function apply(environment: Environment, args: Args): Outcome {
  const { resources, errors, ignored } = readFiles(environment, filesFrom(environment, args, 'apply'));
  let next = environment;
  const output: OutputLine[] = [];
  for (const resource of resources) {
    const live = findLive(resource, next);
    if (live && resource.kind === 'Deployment' && 'template' in live && !sameSelector(live.selector, resource.value.selector)) {
      errors.push(
        ...lines(
          `The Deployment "${live.name}" is invalid: spec.selector: Invalid value: ${JSON.stringify({ matchLabels: resource.value.selector })}: field is immutable`,
          'error',
        ),
      );
      continue;
    }
    if (isUnchanged(resource, next)) {
      output.push(...lines(`${refOf(resource)} unchanged`));
      continue;
    }
    const item = merged(resource, next);
    if ('template' in item) next = putDeployment(next, item);
    else next = putService(next, item);
    output.push(...lines(`${refOf(resource)} ${live ? 'configured' : 'created'}`));
  }
  if (ignored.length) output.push(...note(`These fields are valid, but have no effect here: ${ignored.join(', ')}`));
  return { environment: next, output: [...output, ...errors], exitCode: errors.length ? 1 : 0 };
}

const putService = (environment: Environment, item: Service) =>
  updateCluster(environment, {
    services: environment.cluster.services.some((service) => service.name === item.name)
      ? environment.cluster.services.map((service) => (service.name === item.name ? item : service))
      : [...environment.cluster.services, item],
  });

function diffFiles(environment: Environment, args: Args): Outcome {
  const { resources, errors } = readFiles(environment, filesFrom(environment, args, 'diff'));
  const output = resources.flatMap((resource) => {
    const live = findLive(resource, environment);
    const changes = diff(live ? toYaml(toManifest(live)) : '', toYaml(toManifest(merged(resource, environment))));
    if (changes.length === 0) return [];
    const name = `${resource.kind === 'Deployment' ? 'apps.v1' : 'v1'}.${resource.kind}.default.${resource.value.name}`;
    return [...lines(`--- cluster/${name}\n+++ file/${name}`, 'muted'), ...changes.filter((line) => line.text !== '-')];
  });
  // Like the real one: nothing is printed when there is no difference, and 1 means "different", not "failed".
  return { environment, output: [...output, ...errors], exitCode: output.length || errors.length ? 1 : 0, evidence: output.length ? ['difference'] : [] };
}

function remove(environment: Environment, args: Args): Outcome {
  const { words, files, flags } = args;
  const items: { kind: Kind; name: string }[] = files.length
    ? readFiles(environment, filesFrom(environment, args, 'delete')).resources.map(({ kind, value }) => ({ kind: kind === 'Deployment' ? 'deployments' : 'services', name: value.name }))
    : targets(words.slice(1)).flatMap(({ kind, names }) => {
        const filter = selectorOf(flags);
        if (names.length) return names.map((name) => ({ kind, name }));
        if (!filter && !flags.all) throw new Failure('error: resource(s) were provided, but no name was specified');
        return list(kind, environment)
          .rows.filter((row) => !filter || filter(row.labels))
          .map((row) => ({ kind, name: row.name }));
      });
  let next = environment;
  let exitCode = 0;
  const output = items.flatMap(({ kind, name }) => {
    const { pods, deployments, services } = next.cluster;
    const gone = <T extends { name: string }>(list: T[]) => list.filter((item) => item.name !== name);
    const exists = { pods, deployments, services }[kind as 'pods']?.some((item) => item.name === name);
    if (!['pods', 'deployments', 'services'].includes(kind)) throw new Failure(`Deleting ${kind} isn't available in this simulation.`);
    if (!exists) {
      exitCode = 1;
      return lines(notFound(kind, name).message, 'error');
    }
    if (kind === 'pods') next = updateCluster(next, { pods: gone(pods) });
    else if (kind === 'services') next = updateCluster(next, { services: gone(services) });
    else next = updateCluster(next, { deployments: gone(deployments), pods: pods.filter((pod) => pod.owner !== name) });
    return lines(`${kind === 'deployments' ? 'deployment.apps' : kind.slice(0, -1)} "${name}" deleted from default namespace`);
  });
  return { environment: next, output: output.length ? output : lines('No resources found'), exitCode };
}

// ── Changing what is running ───────────────────────────────────────────────

function scale(environment: Environment, { words, flags }: Args): Outcome {
  const replicas = whole(flags.replicas, 'replicas');
  if (replicas === undefined) throw new Failure('error: required flag(s) "replicas" not set');
  if (replicas > 20) throw new Failure('This simulated cluster has room for 20 replicas at most.');
  const live = oneDeployment(environment, words.slice(1), 'kubectl scale deployment NAME --replicas=COUNT');
  return { environment: putDeployment(environment, { ...live, replicas }), output: lines(`deployment.apps/${live.name} scaled`), exitCode: 0 };
}

function set(environment: Environment, { words }: Args): Outcome {
  const what = words[1];
  if (what !== 'image' && what !== 'env') throw new Failure('This simulation supports "kubectl set image" and "kubectl set env".');
  const pairs = words.slice(2).filter((word) => word.includes('=') || (what === 'env' && /^\w+-$/.test(word)));
  const names = words.slice(2).filter((word) => !pairs.includes(word));
  const live = oneDeployment(environment, names, what === 'image' ? 'kubectl set image deployment/NAME CONTAINER=IMAGE' : 'kubectl set env deployment/NAME KEY=VALUE');
  if (pairs.length === 0) throw new Failure(what === 'image' ? 'error: at least one image update is required' : 'error: at least one environment variable must be provided');
  const template = { ...live.template, env: { ...live.template.env } };
  for (const pair of pairs) {
    const at = pair.indexOf('=');
    const key = at < 0 ? pair.slice(0, -1) : pair.slice(0, at);
    const value = pair.slice(at + 1);
    if (what === 'env') {
      if (at < 0) delete template.env[key];
      else template.env[key] = value;
    } else {
      if (key !== template.container && key !== '*') throw new Failure(`error: unable to find container named "${key}"`);
      template.image = value;
    }
  }
  const next = putDeployment(environment, { ...live, template });
  return { environment: next, output: next.cluster.deployments.find((item) => item.name === live.name)!.revision === live.revision ? [] : lines(`deployment.apps/${live.name} ${what} updated`), exitCode: 0 };
}

const describeWait = (item: Deployment, environment: Environment) => {
  const { updated, total, updatedAvailable } = rolloutState(item, environment);
  const waiting = `Waiting for deployment "${item.name}" rollout to finish:`;
  if (updated < item.replicas) return `${waiting} ${updated} out of ${item.replicas} new replicas have been updated...`;
  if (total > updated) return `${waiting} ${total - updated} old replicas are pending termination...`;
  return `${waiting} ${updatedAvailable} of ${item.replicas} updated replicas are available...`;
};

function rollout(environment: Environment, { words, flags }: Args): Outcome {
  const verb = words[1];
  const live = oneDeployment(environment, words.slice(2), `kubectl rollout ${verb ?? 'status'} deployment/NAME`);
  const ref = `deployment.apps/${live.name}`;
  switch (verb) {
    case 'status': {
      const output: OutputLine[] = [];
      let next = environment;
      // Two minutes is enough for any rollout that is going to succeed.
      for (let second = 0; second < 120; second += 1) {
        if (rolloutState(live, next).complete) return { environment: next, output: [...output, ...lines(`deployment "${live.name}" successfully rolled out`)], exitCode: 0 };
        const text = describeWait(live, next);
        if (output.at(-1)?.text !== text) output.push(...lines(text));
        next = advance(next, 1);
      }
      return {
        environment: next,
        output: [...output, ...lines(`error: deployment "${live.name}" exceeded its progress deadline`, 'error'), ...note('The real command waits 10 minutes before saying so. That wait is skipped here.')],
        exitCode: 1,
      };
    }
    case 'history':
      return {
        environment,
        output: lines(
          `${ref}\n${table([['REVISION', 'CHANGE-CAUSE'], ...[...live.history, { revision: live.revision }].sort((a, b) => a.revision - b.revision).map(({ revision }) => [String(revision), '<none>'])])}`,
        ),
        exitCode: 0,
      };
    case 'undo': {
      const wanted = whole(flags['to-revision'], 'to-revision');
      const target = wanted ? live.history.find((item) => item.revision === wanted) : live.history.at(-1);
      if (!target) throw new Failure(wanted ? `error: unable to find specified revision ${wanted} in history` : `error: no rollout history found for deployment "${live.name}"`);
      return { environment: putDeployment(environment, { ...live, template: target.template }), output: lines(`${ref} rolled back`), exitCode: 0 };
    }
    case 'restart': {
      // New pods from the same template: drop the old ones and let the controller replace them.
      const pods = environment.cluster.pods.filter((pod) => pod.owner !== live.name);
      return {
        environment: updateCluster(environment, { pods }),
        output: [...lines(`${ref} restarted`), ...note('All pods are replaced at once here. A real restart replaces them gradually.')],
        exitCode: 0,
      };
    }
    default:
      throw new Failure('This simulation supports rollout status, history, undo and restart.');
  }
}

function create(environment: Environment, args: Args): Outcome {
  const { words, flags, files } = args;
  if (files.length) {
    const taken = readFiles(environment, filesFrom(environment, args, 'create')).resources.find((resource) => findLive(resource, environment));
    if (taken) throw new Failure(`Error from server (AlreadyExists): error when creating "${files[0]}": ${refOf(taken).replace('/', 's.').split('.')[0]} "${taken.value.name}" already exists`);
    return apply(environment, args);
  }
  if (words[1] !== 'deployment' && words[1] !== 'deploy') throw new Failure('This simulation supports "kubectl create deployment NAME --image=IMAGE" and "kubectl create -f FILE".');
  const name = words[2];
  if (!name) throw new Failure('error: exactly one NAME is required, got 0');
  if (!flags.image) throw new Failure('error: required flag(s) "image" not set');
  if (environment.cluster.deployments.some((item) => item.name === name)) throw new Failure(`error: failed to create deployment: deployments.apps "${name}" already exists`);
  const labels = { app: name };
  const port = whole(flags.port, 'port');
  const container = flags.image.split('/').at(-1)!.split(':')[0]!;
  const replicas = Math.min(whole(flags.replicas, 'replicas') ?? 1, 20);
  const template = { labels, container, image: flags.image, env: {}, ...(port === undefined ? {} : { port }) };
  return { environment: putDeployment(environment, { name, labels, selector: labels, replicas, template }), output: lines(`deployment.apps/${name} created`), exitCode: 0 };
}

function run(environment: Environment, { words, flags }: Args): Outcome {
  const name = words[1];
  if (!name) throw new Failure('error: NAME is required for run');
  if (!flags.image) throw new Failure('error: required flag(s) "image" not set');
  if (environment.cluster.pods.some((pod) => pod.name === name)) throw new Failure(`Error from server (AlreadyExists): pods "${name}" already exists`);
  const port = whole(flags.port, 'port');
  const template = { labels: { run: name }, container: name, image: flags.image, env: {}, ...(port === undefined ? {} : { port }) };
  return { environment: reconcile(createPod(environment, template, { name })), output: lines(`pod/${name} created`), exitCode: 0 };
}

const commands: Record<string, (environment: Environment, args: Args) => Outcome> = {
  get,
  describe,
  logs,
  apply,
  diff: diffFiles,
  delete: remove,
  scale,
  set,
  rollout,
  create,
  run,
};

const realButMissing = ['exec', 'edit', 'port-forward', 'expose', 'explain', 'label', 'annotate', 'patch', 'top', 'config', 'cluster-info', 'version', 'auth', 'cp', 'debug', 'drain', 'cordon', 'replace', 'wait', 'proxy', 'attach', 'autoscale', 'taint', 'kustomize'];

export const kubectlVerbs = Object.keys(commands);

export function kubectl(environment: Environment, tokens: string[]): Outcome {
  try {
    // Options of a command that isn't supported shouldn't be what it complains about.
    const first = tokens.find((token) => !token.startsWith('-'));
    if (first && realButMissing.includes(first)) throw new Failure(`kubectl ${first} isn't available in this simulation.`, 1, `Available: ${kubectlVerbs.join(', ')}`);
    const args = parseArgs(tokens);
    const verb = args.words[0];
    if (!verb) return { environment, output: lines(`kubectl controls the Kubernetes cluster manager.\n\nAvailable here: ${kubectlVerbs.join(', ')}`), exitCode: 0 };
    const command = Object.hasOwn(commands, verb) ? commands[verb] : undefined;
    if (!command) {
      throw new Failure(`error: unknown command "${verb}" for "kubectl"`, 1, `Available: ${kubectlVerbs.join(', ')}`);
    }
    return command(environment, args);
  } catch (error) {
    if (!(error instanceof Failure)) throw error;
    return { environment, output: [...lines(error.message, 'error'), ...(error.hint ? note(error.hint) : [])], exitCode: error.exitCode };
  }
}
