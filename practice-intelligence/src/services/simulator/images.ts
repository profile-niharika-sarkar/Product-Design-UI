import type { PodTemplate } from '@/types';

/** What is in the simulated registries, and how each application behaves once it starts. */
interface App {
  tags: string[];
  listens?: number;
  startupLogs: string[];
  /** Why this application would stop, given its settings. Undefined when it runs. */
  crash?: (env: Record<string, string>) => string[] | undefined;
}

const queue = 'amqp://orders-queue:5672';

const apps: Record<string, App> = {
  nginx: {
    tags: ['latest', 'alpine', 'stable', 'stable-alpine', '1.28', '1.28-alpine', '1.27', '1.27-alpine', '1.26', '1.26-alpine', '1.25', '1.25-alpine'],
    listens: 80,
    startupLogs: [
      '/docker-entrypoint.sh: Configuration complete; ready for start up',
      '[notice] 1#1: using the "epoll" event method',
      '[notice] 1#1: start worker processes',
    ],
  },
  'registry.example.com/orders-worker': {
    tags: ['2.4.0', '2.4.1'],
    startupLogs: ['orders-worker 2.4.1 starting', `connected to ${queue}`, 'waiting for orders'],
    crash: ({ QUEUE_URL }) => {
      if (!QUEUE_URL) return ['orders-worker 2.4.1 starting', 'Error: QUEUE_URL is not set', '    at loadConfig (/app/config.js:14:11)', 'exiting with code 1'];
      if (QUEUE_URL.replace(/\/$/, '') === queue) return undefined;
      return ['orders-worker 2.4.1 starting', `Error: could not connect to ${QUEUE_URL}`, 'exiting with code 1'];
    },
  },
  'registry.example.com/checkout': {
    tags: ['5.1.3', '5.2.0'],
    listens: 8080,
    startupLogs: ['checkout listening on :8080', 'payment provider reachable'],
  },
};

function split(image: string) {
  const bare = image.replace(/^(docker\.io\/)?(library\/)?/, '');
  const colon = bare.lastIndexOf(':');
  // A colon before a slash is a registry port, not a tag.
  return colon > bare.lastIndexOf('/') ? { name: bare.slice(0, colon), tag: bare.slice(colon + 1) } : { name: bare, tag: 'latest' };
}

const find = (image: string): App | undefined => {
  const { name, tag } = split(image);
  const app = Object.hasOwn(apps, name) ? apps[name] : undefined;
  return app?.tags.includes(tag) ? app : undefined;
};

export const canPull = (image: string) => find(image) !== undefined;
export const listensOn = ({ image }: PodTemplate) => find(image)?.listens;
export const crashLogs = ({ image, env }: PodTemplate) => find(image)?.crash?.(env);
export const startupLogs = ({ image }: PodTemplate) => find(image)?.startupLogs ?? [];

export function pullError(image: string): string {
  const { name, tag } = split(image);
  const full = name.includes('.') ? `${name}:${tag}` : `docker.io/${name.includes('/') ? '' : 'library/'}${name}:${tag}`;
  return `Failed to pull image "${image}": rpc error: code = NotFound desc = failed to resolve reference "${full}": ${full}: not found`;
}
