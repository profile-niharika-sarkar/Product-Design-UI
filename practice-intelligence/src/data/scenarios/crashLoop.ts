import { advance, fileMatchesCluster, putDeployment, viewPod } from '@/services/simulator';
import type { Environment, Scenario } from '@/types';
import { crashGuide, endpointsGuide, imageGuide, manifestGuide } from '../errorGuides';

const image = 'registry.example.com/orders-worker:2.4.1';
const broker = 'amqp://orders-queue:5672';

const worker = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders-worker
  labels:
    app: orders-worker
spec:
  replicas: 1
  selector:
    matchLabels:
      app: orders-worker
  template:
    metadata:
      labels:
        app: orders-worker
    spec:
      containers:
        - name: worker
          image: ${image}
          env:
            - name: QUEUE_URI
              value: ${broker}
            - name: LOG_LEVEL
              value: info
`;

/** The worker's pods, if there is exactly the one that is wanted. */
const onlyPod = ({ cluster, clock }: Environment) => {
  const pods = cluster.pods.filter((pod) => pod.owner === 'orders-worker');
  return pods.length === 1 ? viewPod(pods[0]!, clock) : undefined;
};

export const crashLoop: Scenario = {
  id: 'crash-loop',
  createEnvironment: () => {
    const labels = { app: 'orders-worker' };
    const empty: Environment = { files: { 'worker.yaml': worker }, cluster: { deployments: [], pods: [], services: [] }, clock: -3600, serial: 20 };
    return advance(
      putDeployment(empty, {
        name: 'orders-worker',
        labels,
        selector: labels,
        replicas: 1,
        template: { labels, container: 'worker', image, env: { QUEUE_URI: broker, LOG_LEVEL: 'info' } },
      }),
      3600,
    );
  },
  checks: {
    'pod-ready': (environment) => onlyPod(environment)?.ready === true,
    // Long enough to have failed again if the cause were still there.
    stable: (environment) => {
      const pod = onlyPod(environment);
      return pod !== undefined && pod.ready && pod.restarts === 0 && pod.age >= 12;
    },
    'files-match': (environment) => onlyPod(environment) !== undefined && fileMatchesCluster('worker.yaml', environment),
  },
  errors: [
    crashGuide({
      id: 'missing-setting',
      hints: [
        { title: 'Where to look', body: 'The container starts before it dies, so it has a chance to say what is wrong. Ask for the output of the run that failed.', command: 'kubectl logs deploy/orders-worker --previous' },
        { title: 'What to compare', body: 'The log names a setting the worker couldn’t find. Compare that name, letter by letter, with the ones the container was given.', command: 'kubectl describe pod orders-worker' },
        { title: 'How to fix it', body: 'The worker reads `QUEUE_URL`, but the manifest sets `QUEUE_URI`. Rename it in `worker.yaml`, then apply the file again.', command: "sed -i 's/QUEUE_URI/QUEUE_URL/' worker.yaml && kubectl apply -f worker.yaml" },
      ],
    }),
    imageGuide(),
    endpointsGuide(),
    manifestGuide,
  ],
  planted: ['missing-setting'],
};
