import { advance, fileMatchesCluster, isReady, putDeployment, serviceIp } from '@/services/simulator';
import type { Environment, Scenario } from '@/types';
import { crashGuide, endpointsGuide, imageGuide, manifestGuide } from '../errorGuides';

const image = 'registry.example.com/checkout:5.2.0';

const checkout = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: checkout
  labels:
    app: checkout
spec:
  replicas: 2
  selector:
    matchLabels:
      app: checkout
  template:
    metadata:
      labels:
        app: checkout
    spec:
      containers:
        - name: checkout
          image: ${image}
          ports:
            - containerPort: 8080
`;

const sixDays = 6 * 86_400;
const podsOf = ({ cluster }: Environment) => cluster.pods.filter((pod) => pod.owner === 'checkout');

export const scaleForTheSale: Scenario = {
  id: 'scale-for-the-sale',
  createEnvironment: () => {
    const labels = { app: 'checkout' };
    const empty: Environment = {
      files: { 'checkout.yaml': checkout },
      cluster: {
        deployments: [],
        pods: [],
        services: [{ name: 'checkout', type: 'ClusterIP', clusterIp: serviceIp('checkout'), port: 80, targetPort: 8080, selector: labels, createdAt: -sixDays }],
      },
      clock: -sixDays,
      serial: 40,
    };
    return advance(
      putDeployment(empty, { name: 'checkout', labels, selector: labels, replicas: 2, template: { labels, container: 'checkout', image, port: 8080, env: {} } }),
      sixDays,
    );
  },
  checks: {
    scaled: ({ cluster }) => cluster.deployments.find((item) => item.name === 'checkout')?.replicas === 5,
    'pods-ready': (environment) => {
      const pods = podsOf(environment);
      return pods.length === 5 && pods.every((pod) => isReady(pod, environment.clock));
    },
    uninterrupted: (environment) => podsOf(environment).filter((pod) => pod.createdAt < 0).length === 2,
    'files-match': (environment) => podsOf(environment).length > 0 && fileMatchesCluster('checkout.yaml', environment),
  },
  errors: [imageGuide(), crashGuide(), endpointsGuide(), manifestGuide],
  planted: [],
};
