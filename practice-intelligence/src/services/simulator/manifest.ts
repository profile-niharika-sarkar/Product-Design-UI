import { isMap, LineCounter, parseAllDocuments, stringify } from 'yaml';
import type { Deployment, Environment, Labels, PodTemplate, Service } from '@/types';
import { matches, serviceIp } from './cluster';

type WantedDeployment = Pick<Deployment, 'name' | 'labels' | 'selector' | 'template'> & { replicas?: number };
type WantedService = Pick<Service, 'name' | 'type' | 'port' | 'targetPort' | 'selector'>;

export type Resource = { kind: 'Deployment'; value: WantedDeployment } | { kind: 'Service'; value: WantedService };

export type ParseResult =
  | { resources: Resource[]; /** Valid fields this simulation doesn't act on. */ ignored: string[] }
  | { error: string };

class Invalid extends Error {}

/** What Kubernetes' own YAML reader says for the mistakes people make most. */
const yamlMessages: Record<string, string> = {
  TAB_AS_INDENT: 'found character that cannot start any token',
  BLOCK_AS_IMPLICIT_KEY: 'mapping values are not allowed in this context',
  MISSING_CHAR: 'could not find expected character',
  BAD_INDENT: 'did not find expected key',
  DUPLICATE_KEY: 'mapping key already defined',
  MULTILINE_IMPLICIT_KEY: 'could not find expected ":"',
};

export function parseManifest(text: string, file: string): ParseResult {
  const lines = new LineCounter();
  const documents = parseAllDocuments(text, { lineCounter: lines });
  const ignored = new Set<string>();
  const resources: Resource[] = [];
  if ('empty' in documents) return { error: 'error: no objects passed to apply' };
  for (const document of documents) {
    const problem = document.errors[0];
    if (problem) {
      const { line } = lines.linePos(problem.pos[0]);
      return {
        error: `error: error parsing ${file}: error converting YAML to JSON: yaml: line ${line}: ${yamlMessages[problem.code] ?? problem.message.split(' at line')[0]}`,
      };
    }
    if (document.contents === null) continue;
    if (!isMap(document.contents)) return { error: `error: error validating "${file}": error validating data: invalid object to validate` };
    try {
      resources.push(read(document.toJS(), file, ignored));
    } catch (error) {
      if (error instanceof Invalid) return { error: error.message };
      throw error;
    }
  }
  return resources.length > 0 ? { resources, ignored: [...ignored] } : { error: 'error: no objects passed to apply' };
}

type Raw = Record<string, unknown>;
const isObject = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value);

function read(raw: Raw, file: string, ignored: Set<string>): Resource {
  const { apiVersion, kind } = raw;
  const validating = `error: error validating "${file}": error validating data:`;
  if (!kind) throw new Invalid(`${validating} kind not set`);
  if (!apiVersion) throw new Invalid(`${validating} apiVersion not set`);
  const expected = { Deployment: 'apps/v1', Service: 'v1' }[String(kind)];
  if (!expected) {
    const real = ['ConfigMap', 'Secret', 'Pod', 'Ingress', 'StatefulSet', 'DaemonSet', 'Job', 'CronJob', 'Namespace'];
    throw new Invalid(
      real.includes(String(kind))
        ? `${kind} objects aren't available in this simulation. It understands Deployment and Service.`
        : noMatch(String(kind), String(apiVersion), file),
    );
  }
  if (apiVersion !== expected) throw new Invalid(noMatch(String(kind), String(apiVersion), file));

  const reader = new Reader(String(kind), file, ignored);
  return kind === 'Deployment' ? readDeployment(raw, reader) : readService(raw, reader);
}

const noMatch = (kind: string, version: string, file: string) =>
  `error: resource mapping not found for name: "" namespace: "" from "${file}": no matches for kind "${kind}" in version "${version}"\nensure CRDs are installed first`;

/** Reads typed fields and reports problems in the words the API server uses. */
class Reader {
  constructor(
    private kind: string,
    private file: string,
    private ignored: Set<string>,
  ) {}

  private bad(message: string): never {
    throw new Invalid(
      `Error from server (BadRequest): error when creating "${this.file}": ${this.kind} in version "v1" cannot be handled as a ${this.kind}: ${message}`,
    );
  }

  /** `known` are understood; `inert` are valid but have no effect here; anything else is a mistake. */
  object(value: unknown, path: string, known: string[], inert: string[] = []): Raw {
    if (value === undefined || value === null) return {};
    if (!isObject(value)) return this.bad(`json: cannot unmarshal ${typeName(value)} into Go struct field ${this.kind}.${path} of type object`);
    for (const key of Object.keys(value)) {
      const full = path ? `${path}.${key}` : key;
      if (inert.includes(key)) this.ignored.add(full);
      else if (!known.includes(key)) this.bad(`strict decoding error: unknown field "${full}"`);
    }
    return value;
  }

  list(value: unknown, path: string): unknown[] {
    if (value === undefined || value === null) return [];
    return Array.isArray(value) ? value : this.bad(`json: cannot unmarshal ${typeName(value)} into Go struct field ${this.kind}.${path} of type array`);
  }

  text(value: unknown, path: string): string | undefined {
    if (value === undefined || value === null) return undefined;
    return typeof value === 'string' ? value : this.bad(`json: cannot unmarshal ${typeName(value)} into Go struct field ${this.kind}.${path} of type string`);
  }

  whole(value: unknown, path: string): number | undefined {
    if (value === undefined || value === null) return undefined;
    return Number.isInteger(value)
      ? (value as number)
      : this.bad(`json: cannot unmarshal ${typeName(value)} into Go struct field ${this.kind}.${path} of type int32`);
  }

  labels(value: unknown, path: string): Labels {
    if (value === undefined || value === null) return {};
    if (!isObject(value)) return this.bad(`json: cannot unmarshal ${typeName(value)} into Go struct field ${this.kind}.${path} of type map[string]string`);
    return sorted(Object.fromEntries(Object.entries(value).map(([key, item]) => [key, this.text(item, `${path}.${key}`) ?? ''])));
  }

  invalid(name: string, message: string): never {
    throw new Invalid(`The ${this.kind} "${name}" is invalid: ${message}`);
  }
}

const typeName = (value: unknown) => (Array.isArray(value) ? 'array' : typeof value === 'boolean' ? 'bool' : typeof value);
const sorted = (labels: Labels): Labels => Object.fromEntries(Object.entries(labels).sort(([a], [b]) => a.localeCompare(b)));
const goMap = (labels: Labels) => `map[string]string{${Object.entries(labels).map(([key, value]) => `"${key}":"${value}"`).join(', ')}}`;

const metadataFields = ['name', 'labels'];
const metadataInert = ['namespace', 'annotations'];

function readName(metadata: Raw, reader: Reader, kind: string): string {
  const name = reader.text(metadata.name, 'metadata.name');
  if (!name) throw new Invalid(`error: error when retrieving current configuration of: resource name may not be empty (${kind})`);
  if (!/^[a-z0-9]([-a-z0-9.]*[a-z0-9])?$/.test(name)) {
    reader.invalid(name, `metadata.name: Invalid value: "${name}": a lowercase RFC 1123 subdomain must consist of lower case alphanumeric characters, '-' or '.'`);
  }
  return name;
}

function readDeployment(raw: Raw, reader: Reader): Resource {
  reader.object(raw, '', ['apiVersion', 'kind', 'metadata', 'spec', 'status']);
  const metadata = reader.object(raw.metadata, 'metadata', metadataFields, metadataInert);
  const name = readName(metadata, reader, 'Deployment');
  const spec = reader.object(raw.spec, 'spec', ['replicas', 'selector', 'template'], ['strategy', 'minReadySeconds', 'revisionHistoryLimit', 'progressDeadlineSeconds']);
  const replicas = reader.whole(spec.replicas, 'spec.replicas');
  if (replicas !== undefined && replicas < 0) reader.invalid(name, `spec.replicas: Invalid value: ${replicas}: must be greater than or equal to 0`);
  if (replicas !== undefined && replicas > 20) throw new Invalid('This simulated cluster has room for 20 replicas at most.');

  const selector = reader.labels(reader.object(spec.selector, 'spec.selector', ['matchLabels'], ['matchExpressions']).matchLabels, 'spec.selector.matchLabels');
  if (Object.keys(selector).length === 0) reader.invalid(name, 'spec.selector: Required value');

  const template = reader.object(spec.template, 'spec.template', ['metadata', 'spec']);
  const podMetadata = reader.object(template.metadata, 'spec.template.metadata', metadataFields, metadataInert);
  const labels = reader.labels(podMetadata.labels, 'spec.template.metadata.labels');
  if (!matches(labels, selector)) {
    reader.invalid(name, `spec.template.metadata.labels: Invalid value: ${goMap(labels)}: \`selector\` does not match template \`labels\``);
  }

  const base = 'spec.template.spec';
  const podSpec = reader.object(template.spec, base, ['containers'], ['restartPolicy', 'terminationGracePeriodSeconds', 'serviceAccountName', 'nodeSelector', 'tolerations', 'affinity', 'securityContext', 'volumes', 'initContainers', 'imagePullSecrets']);
  const containers = reader.list(podSpec.containers, `${base}.containers`);
  if (containers.length === 0) reader.invalid(name, `${base}.containers: Required value`);
  if (containers.length > 1) throw new Invalid('This simulation runs one container in each pod.');

  const at = `${base}.containers[0]`;
  const container = reader.object(containers[0], at, ['name', 'image', 'ports', 'env'], ['resources', 'imagePullPolicy', 'command', 'args', 'readinessProbe', 'livenessProbe', 'startupProbe', 'volumeMounts', 'envFrom', 'securityContext', 'workingDir', 'lifecycle']);
  const containerName = reader.text(container.name, `${at}.name`);
  const image = reader.text(container.image, `${at}.image`);
  if (!containerName) reader.invalid(name, `${at}.name: Required value`);
  if (!image) reader.invalid(name, `${at}.image: Required value`);

  const [firstPort] = reader.list(container.ports, `${at}.ports`);
  const port = reader.whole(reader.object(firstPort, `${at}.ports[0]`, ['containerPort'], ['name', 'protocol']).containerPort, `${at}.ports[0].containerPort`);
  const env = Object.fromEntries(
    reader.list(container.env, `${at}.env`).map((item, index) => {
      const entry = reader.object(item, `${at}.env[${index}]`, ['name', 'value'], ['valueFrom']);
      const key = reader.text(entry.name, `${at}.env[${index}].name`);
      if (!key) reader.invalid(name, `${at}.env[${index}].name: Required value`);
      return [key, reader.text(entry.value, `${at}.env[${index}].value`) ?? ''];
    }),
  );

  const podTemplate: PodTemplate = { labels, container: containerName!, image: image!, ...(port === undefined ? {} : { port }), env };
  return { kind: 'Deployment', value: { name, labels: reader.labels(metadata.labels, 'metadata.labels'), selector, replicas, template: podTemplate } };
}

function readService(raw: Raw, reader: Reader): Resource {
  reader.object(raw, '', ['apiVersion', 'kind', 'metadata', 'spec', 'status']);
  const metadata = reader.object(raw.metadata, 'metadata', ['name'], ['labels', ...metadataInert]);
  const name = readName(metadata, reader, 'Service');
  const spec = reader.object(raw.spec, 'spec', ['type', 'selector', 'ports'], ['clusterIP', 'sessionAffinity', 'externalTrafficPolicy']);
  const type = reader.text(spec.type, 'spec.type') ?? 'ClusterIP';
  if (type !== 'ClusterIP' && type !== 'NodePort') {
    if (type === 'LoadBalancer' || type === 'ExternalName') throw new Invalid(`${type} Services aren't available in this simulation. Use ClusterIP or NodePort.`);
    reader.invalid(name, `spec.type: Unsupported value: "${type}": supported values: "ClusterIP", "ExternalName", "LoadBalancer", "NodePort"`);
  }
  const ports = reader.list(spec.ports, 'spec.ports');
  if (ports.length === 0) reader.invalid(name, 'spec.ports: Required value');
  if (ports.length > 1) throw new Invalid('This simulation supports one port for each Service.');
  const entry = reader.object(ports[0], 'spec.ports[0]', ['port', 'targetPort'], ['name', 'protocol', 'nodePort']);
  const port = reader.whole(entry.port, 'spec.ports[0].port');
  if (port === undefined) reader.invalid(name, 'spec.ports[0].port: Required value');
  return {
    kind: 'Service',
    value: {
      name,
      type: type as Service['type'],
      port: port!,
      targetPort: reader.whole(entry.targetPort, 'spec.ports[0].targetPort') ?? port!,
      selector: reader.labels(spec.selector, 'spec.selector'),
    },
  };
}

/** What applying the resource would leave in the cluster. */
export const merged = (resource: Resource, environment: Environment): Deployment | Service => {
  if (resource.kind === 'Service') {
    const live = environment.cluster.services.find((item) => item.name === resource.value.name);
    return { clusterIp: serviceIp(resource.value.name), createdAt: environment.clock, ...live, ...resource.value };
  }
  const live = environment.cluster.deployments.find((item) => item.name === resource.value.name);
  return {
    revision: 1,
    history: [],
    createdAt: environment.clock,
    ...live,
    ...resource.value,
    // Leaving replicas out keeps whatever the cluster has.
    replicas: resource.value.replicas ?? live?.replicas ?? 1,
  };
};

export const findLive = ({ kind, value }: Resource, { cluster }: Environment) =>
  (kind === 'Deployment' ? cluster.deployments : cluster.services).find((item) => item.name === value.name);

export function toManifest(item: Deployment | Service): Raw {
  if ('template' in item) {
    const { template } = item;
    return {
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      metadata: { name: item.name, ...(Object.keys(item.labels).length ? { labels: sorted(item.labels) } : {}) },
      spec: {
        replicas: item.replicas,
        selector: { matchLabels: sorted(item.selector) },
        template: { metadata: { labels: sorted(template.labels) }, spec: { containers: [toContainer(template)] } },
      },
    };
  }
  return {
    apiVersion: 'v1',
    kind: 'Service',
    metadata: { name: item.name },
    spec: { type: item.type, selector: sorted(item.selector), ports: [{ port: item.port, targetPort: item.targetPort }] },
  };
}

export const toContainer = ({ container, image, port, env }: PodTemplate) => ({
  name: container,
  image,
  ...(port === undefined ? {} : { ports: [{ containerPort: port }] }),
  ...(Object.keys(env).length ? { env: Object.entries(env).map(([name, value]) => ({ name, value })) } : {}),
});

export const toYaml = (value: unknown) => stringify(value, { lineWidth: 0 }).trimEnd();

export const isUnchanged = (resource: Resource, environment: Environment) => {
  const live = findLive(resource, environment);
  return live !== undefined && JSON.stringify(toManifest(live)) === JSON.stringify(toManifest(merged(resource, environment)));
};

/** Own files only, so that a file called `constructor` is simply missing. */
export const readFile = ({ files }: Environment, name: string) => (Object.hasOwn(files, name) ? files[name] : undefined);

/** True when applying this file would change nothing, which is what "the file matches the cluster" means. */
export function fileMatchesCluster(file: string, environment: Environment): boolean {
  const text = readFile(environment, file);
  if (text === undefined) return false;
  const parsed = parseManifest(text, file);
  return 'resources' in parsed && parsed.resources.every((resource) => isUnchanged(resource, environment));
}
