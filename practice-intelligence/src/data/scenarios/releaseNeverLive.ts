import { answers, endpointsOf, fileMatchesCluster, isReady } from '@/services/simulator';
import type { Environment, Scenario } from '@/types';
import { crashGuide, endpointsGuide, imageGuide, manifestGuide } from '../errorGuides';

const deployment = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-frontend
  labels:
    app: web-frontend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: web-frontend
  template:
    metadata:
      labels:
        app: web-frontend
    spec:
      containers:
        - name: web
          image: nginx:1.27-alpnie
          ports:
            - containerPort: 80
`;

const service = `apiVersion: v1
kind: Service
metadata:
  name: web-frontend
spec:
  selector:
    app: web
  ports:
    - port: 80
      targetPort: 80
`;

const find = ({ cluster }: Environment) => cluster.deployments.find((item) => item.name === 'web-frontend');
const podsOf = ({ cluster }: Environment) => cluster.pods.filter((pod) => pod.owner === 'web-frontend');

export const releaseNeverLive: Scenario = {
  id: 'release-never-live',
  createEnvironment: () => ({
    files: { 'deployment.yaml': deployment, 'service.yaml': service },
    cluster: { deployments: [], pods: [], services: [] },
    clock: 0,
    serial: 0,
  }),
  checks: {
    deployed: (environment) => find(environment)?.replicas === 3,
    'pods-ready': (environment) => {
      const pods = podsOf(environment);
      return pods.length === 3 && pods.every((pod) => isReady(pod, environment.clock));
    },
    'service-routes': (environment) => {
      const live = environment.cluster.services.find((item) => item.name === 'web-frontend');
      return live !== undefined && endpointsOf(live, environment).filter((pod) => pod.owner === 'web-frontend').length === 3 && answers(live, environment);
    },
    'files-match': (environment) => fileMatchesCluster('deployment.yaml', environment) && fileMatchesCluster('service.yaml', environment),
  },
  errors: [
    imageGuide({
      id: 'image-tag',
      hints: [
        { title: 'Where to look', body: 'The pod exists, so scheduling worked. What must a node do before a container can start? The pod’s events record each try.', command: 'kubectl describe pod web-frontend' },
        { title: 'What to compare', body: 'The registry has no image with that tag. Read the tag in the `Failed` event slowly, and compare it with the one your colleague must have meant.', command: 'grep image deployment.yaml' },
        { title: 'How to fix it', body: 'The tag is misspelled: `1.27-alpnie` should be `1.27-alpine`. Correct it in `deployment.yaml`, then apply the file again.', command: "sed -i 's/alpnie/alpine/' deployment.yaml && kubectl apply -f deployment.yaml" },
      ],
    }),
    endpointsGuide({
      id: 'service-selector',
      hints: [
        { title: 'Where to look', body: 'The pods are healthy, so look at what sits between them and the user. How does a Service decide which pods get traffic?', command: 'kubectl describe service web-frontend' },
        { title: 'What to compare', body: 'A Service matches pods by label. Compare its `Selector` with the labels the pods really have.', command: 'kubectl get pods --show-labels' },
        { title: 'How to fix it', body: 'The Service looks for `app: web`, but the pods are labelled `app: web-frontend`. Correct the selector in `service.yaml`, then apply the file again.', command: "sed -i 's/app: web$/app: web-frontend/' service.yaml && kubectl apply -f service.yaml" },
      ],
    }),
    crashGuide(),
    manifestGuide,
  ],
  planted: ['image-tag', 'service-selector'],
};
