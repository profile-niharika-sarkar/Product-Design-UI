import { canPull, crashLogs, endpointsOf, isReady, parseManifest, viewPod } from '@/services/simulator';
import type { Environment, ErrorGuide, Hint } from '@/types';

type Hints = [Omit<Hint, 'level'>, Omit<Hint, 'level'>, Omit<Hint, 'level'>];

/** What a challenge adds to a general guide: its own hints, and a name for its own fault. */
interface Specifics {
  id?: string;
  hints?: Hints;
}

const withLevels = ([first, second, third]: Hints): ErrorGuide['hints'] => [
  { level: 1, ...first },
  { level: 2, ...second },
  { level: 3, ...third },
];

/*
 * Each guide explains a kind of failure without naming the mistake behind it. Anything that points
 * at the answer belongs in the hints, which are opened on purpose.
 */

export const imageGuide = ({ id = 'image-pull', hints }: Specifics = {}): ErrorGuide => ({
  id,
  title: 'The image can’t be downloaded',
  classification: 'image',
  message: 'ImagePullBackOff',
  whyItHappened:
    'The pod was given a node, and the node asked the registry for the container image. The registry refused. No container has started yet, so there are no logs. Kubernetes keeps trying, and waits longer each time.',
  possibleCauses: ['The tag doesn’t exist', 'The image name is misspelled', 'The image is private and the cluster has no credentials', 'The node can’t reach the registry'],
  hints: withLevels(
    hints ?? [
      { title: 'Where to look', body: 'Scheduling worked, because the pod exists. What must a node do before a container can start? The pod’s events record each try.', command: 'kubectl describe pod <name>' },
      { title: 'What to compare', body: 'The `Failed` event quotes the exact image that was asked for. Compare it, letter by letter, with the one you meant.' },
      { title: 'How to fix it', body: 'Correct the image in the manifest and apply it again. If the last version worked, `kubectl rollout undo` brings it back.', command: 'kubectl rollout undo deployment/<name>' },
    ],
  ),
  verification: ['`kubectl get pods` shows `Running` and `1/1`', 'The pod’s events include `Started container`'],
  isActive: ({ cluster, clock }) => cluster.pods.some((pod) => !canPull(pod.template.image) && viewPod(pod, clock).status !== 'ContainerCreating'),
  signs: /ErrImagePull|ImagePullBackOff|Failed to pull image|trying and failing to pull|image can't be pulled|exceeded its progress deadline/,
  evidence: ['pod-events'],
});

export const crashGuide = ({ id = 'crash-loop', hints }: Specifics = {}): ErrorGuide => ({
  id,
  title: 'The container keeps stopping',
  classification: 'runtime',
  message: 'CrashLoopBackOff',
  whyItHappened:
    'The image arrived and the container started, but its main process ended. Kubernetes started it again, and the same thing happened. `BackOff` means it is now waiting before the next try. That wait is a symptom, not the cause.',
  possibleCauses: ['A setting the application needs is missing or wrong', 'Something it depends on can’t be reached', 'The start command is wrong', 'It used more memory than it was allowed'],
  hints: withLevels(
    hints ?? [
      { title: 'Where to look', body: 'The container did start, so it had a chance to say what was wrong. Ask for the output of the run that failed.', command: 'kubectl logs <name> --previous' },
      { title: 'What to compare', body: 'Read the last lines of the log. If they name a setting, compare it with the environment section of `kubectl describe pod`.' },
      { title: 'How to fix it', body: 'Correct the setting in the manifest and apply it again. The Deployment replaces the pod for you.', command: 'kubectl apply -f <file>' },
    ],
  ),
  verification: ['`kubectl get pods` shows `Running`, and `RESTARTS` stays the same', 'The logs end with the application doing its work'],
  isActive: ({ cluster, clock }) =>
    cluster.pods.some((pod) => canPull(pod.template.image) && crashLogs(pod.template) !== undefined && viewPod(pod, clock).status !== 'ContainerCreating'),
  signs: /CrashLoopBackOff|\bError\b.*\d|exiting with code|Back-off restarting|exceeded its progress deadline/,
  evidence: ['pod-logs'],
});

const isCutOff = (environment: Environment) => {
  const { services, pods } = environment.cluster;
  return pods.some((pod) => isReady(pod, environment.clock)) && services.some((service) => endpointsOf(service, environment).length === 0);
};

export const endpointsGuide = ({ id = 'no-endpoints', hints }: Specifics = {}): ErrorGuide => ({
  id,
  title: 'The Service has nowhere to send traffic',
  classification: 'networking',
  message: 'Service has no endpoints',
  whyItHappened:
    'The pods are running and the Service exists, but the Service hasn’t found any pods to send requests to. Nothing reported an error, because a Service with no pods behind it is allowed. Only the people trying to use it notice.',
  possibleCauses: ['The Service’s selector doesn’t match the labels on the pods', 'The pods it matches aren’t ready', 'The pods it was made for have been deleted'],
  hints: withLevels(
    hints ?? [
      { title: 'Where to look', body: 'The pods are healthy, so look at what sits between them and the user. How does a Service decide which pods get traffic?', command: 'kubectl describe service <name>' },
      { title: 'What to compare', body: 'A Service finds pods by their labels. Put its selector next to the labels the pods really have.', command: 'kubectl get pods --show-labels' },
      { title: 'How to fix it', body: 'Change the Service’s selector so that it matches the pods’ labels exactly, then apply it again.', command: 'kubectl apply -f <file>' },
    ],
  ),
  verification: ['`kubectl get endpoints` lists one address for each pod', '`curl` with the Service’s name gets an answer'],
  isActive: isCutOff,
  signs: /^\S+ +<none> +\d+\S*$|Endpoints: +<none>|Failed to connect to|^service\/\S+ +<none>/m,
  evidence: ['endpoints', 'selector', 'labels'],
});

export const manifestGuide: ErrorGuide = {
  id: 'manifest',
  title: 'The manifest was rejected',
  classification: 'syntax',
  message: 'The file can’t be applied as written',
  whyItHappened:
    'Before anything changes in the cluster, the file is checked twice: first that it is valid YAML, then that every field is one Kubernetes knows, with a value of the right kind. One of those checks failed, so nothing was changed.',
  possibleCauses: ['The indentation is off, or uses tabs', 'A colon or a dash is missing', 'A field name is misspelled', 'A number is used where text is expected, or the other way round'],
  hints: withLevels([
    { title: 'Where to look', body: 'The message names either a line or a field. A line number can be one too late, so look at the line before it as well.' },
    { title: 'What to compare', body: 'Compare the indentation with the lines around it. Fields at the same level must start in the same column.', command: 'cat -n <file>' },
    { title: 'How to fix it', body: 'Correct the line or field named in the message, save, and apply again. If the file is beyond saving, Reset gives you the original.' },
  ]),
  verification: ['`kubectl diff -f .` runs without an error', '`kubectl apply` answers `configured`, `created` or `unchanged`'],
  isActive: ({ files }) => Object.entries(files).some(([name, text]) => /\.ya?ml$/.test(name) && 'error' in parseManifest(text, name)),
  signs: /error parsing|error validating|strict decoding error|cannot unmarshal| is invalid: |no matches for kind|no objects passed/,
  evidence: [],
};
