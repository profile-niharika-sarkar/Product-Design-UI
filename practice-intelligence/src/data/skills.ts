import type { Concept, Skill, SkillId } from '@/types';

export const skills: Skill[] = [
  {
    id: 'kubernetes',
    name: 'Kubernetes',
    concepts: [
      {
        id: 'cluster',
        skillId: 'kubernetes',
        name: 'Cluster and nodes',
        explanation:
          'A cluster is a set of machines managed as one. The control plane decides what should run; the nodes run it. You describe the result you want, and the control plane keeps working towards it.',
      },
      {
        id: 'pods',
        skillId: 'kubernetes',
        name: 'Pods',
        explanation:
          'The smallest thing Kubernetes runs: one or more containers that share an address and storage. Pods are disposable. When one dies it is replaced by a new pod with a new name and address, not repaired.',
      },
      {
        id: 'pod-status',
        skillId: 'kubernetes',
        name: 'Pod status and events',
        explanation:
          'The STATUS column says what state a pod is in. Events, shown at the bottom of `kubectl describe pod`, say how it got there. Status tells you that something is wrong; events usually tell you what.',
      },
      {
        id: 'deployments',
        skillId: 'kubernetes',
        name: 'Deployments',
        explanation:
          'A Deployment keeps a chosen number of identical pods running and replaces them gradually when you change something. You edit the Deployment; it manages the pods.',
      },
      {
        id: 'images',
        skillId: 'kubernetes',
        name: 'Images and tags',
        explanation:
          'An image reference is a name and a tag, such as `nginx:1.27-alpine`. The node has to download it from a registry before a container can start. If that exact tag doesn’t exist, or the registry refuses, the container never starts.',
      },
      {
        id: 'configmaps',
        skillId: 'kubernetes',
        name: 'ConfigMaps and Secrets',
        explanation:
          'They hold settings outside the image, so the same image runs everywhere. A pod only sees them if its spec refers to them. Values passed as environment variables are read once, when the container starts.',
      },
      {
        id: 'probes',
        skillId: 'kubernetes',
        name: 'Health checks',
        explanation:
          'A readiness probe decides whether a pod should receive traffic. A liveness probe decides whether its container should be restarted. Mixing them up can turn a slow start into a restart loop.',
      },
      {
        id: 'resources',
        skillId: 'kubernetes',
        name: 'Requests and limits',
        explanation:
          'A request is what the scheduler reserves for a container when it chooses a node. A limit is the most it may use. Going over a memory limit gets the container killed; reaching a CPU limit only slows it down.',
      },
    ],
  },
  {
    id: 'docker',
    name: 'Docker',
    concepts: [
      {
        id: 'container-process',
        skillId: 'docker',
        name: 'The main process',
        explanation:
          'A container runs one main process, chosen by the image’s `ENTRYPOINT` and `CMD`. The container stops when that process ends, even if nothing went wrong.',
      },
      {
        id: 'image-layers',
        skillId: 'docker',
        name: 'Image layers',
        explanation:
          'An image is a stack of read-only layers, one for each instruction that changed files. Unchanged layers are shared between images and reused by later builds.',
      },
    ],
  },
  {
    id: 'linux',
    name: 'Linux',
    concepts: [
      {
        id: 'disk-usage',
        skillId: 'linux',
        name: 'Disk space',
        explanation:
          '`df` shows how full each disk is, and `du` shows what is using the space. A file that a running process still holds open keeps its space, even after it has been deleted.',
      },
      {
        id: 'permissions',
        skillId: 'linux',
        name: 'File permissions',
        explanation:
          'Every file has an owner, a group, and separate rights for each of them and for everyone else. Give a user only the access they need. Opening a file to everyone hides the problem instead of solving it.',
      },
    ],
  },
  {
    id: 'networking',
    name: 'Networking',
    concepts: [
      {
        id: 'labels',
        skillId: 'networking',
        name: 'Labels and selectors',
        explanation:
          'Labels are key and value pairs attached to objects. A selector is a question asked of them: which pods have `app: web-frontend`? Nothing checks that a selector matches anything, so a mismatch fails silently.',
      },
      {
        id: 'services',
        skillId: 'networking',
        name: 'Services and endpoints',
        explanation:
          'A Service is a stable address in front of changing pods. It sends traffic to ready pods whose labels match its selector. Those pods are its endpoints. No endpoints means nowhere to send the traffic.',
      },
      {
        id: 'cluster-dns',
        skillId: 'networking',
        name: 'Cluster DNS',
        explanation:
          'Every Service gets a name. Inside the same namespace the short name works; from another namespace, add it: `web-frontend.storefront`.',
      },
    ],
  },
  {
    id: 'cloud',
    name: 'Cloud infrastructure',
    concepts: [
      {
        id: 'subnets',
        skillId: 'cloud',
        name: 'Public and private subnets',
        explanation:
          'A subnet is public if its route table sends internet traffic to an internet gateway. Servers in a private subnet can still reach out through a NAT gateway, while nothing outside can start a connection to them.',
      },
    ],
  },
  {
    id: 'cicd',
    name: 'CI/CD',
    concepts: [
      {
        id: 'pipelines',
        skillId: 'cicd',
        name: 'Repeatable pipelines',
        explanation:
          'A pipeline runs on a clean machine, so anything your laptop has by chance is missing: a setting, a tool version, a cached file. Pin versions and state every setting, and both will give the same result.',
      },
    ],
  },
];

export const skillName = (id: SkillId) => skills.find((skill) => skill.id === id)!.name;

const allConcepts = skills.flatMap((skill) => skill.concepts);
export const findConcept = (id: string): Concept | undefined => allConcepts.find((concept) => concept.id === id);
