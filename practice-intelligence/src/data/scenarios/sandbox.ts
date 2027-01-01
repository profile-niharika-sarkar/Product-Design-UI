import { advance, putDeployment, serviceIp } from '@/services/simulator';
import type { Environment, Scenario } from '@/types';
import { crashGuide, endpointsGuide, imageGuide, manifestGuide } from '../errorGuides';

const image = 'nginx:1.27-alpine';
const deployment = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  labels:
    app: web
spec:
  replicas: 2
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: nginx
          image: ${image}
          ports:
            - containerPort: 80
`;
const service = `apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  selector:
    app: web
  ports:
    - port: 80
      targetPort: 80
`;

/** A healthy application and no goal. */
export const sandbox: Scenario = {
  id: 'kubernetes-sandbox',
  createEnvironment: () => {
    const labels = { app: 'web' };
    const empty: Environment = {
      files: { 'deployment.yaml': deployment, 'service.yaml': service },
      cluster: { deployments: [], pods: [], services: [{ name: 'web', type: 'ClusterIP', clusterIp: serviceIp('web'), port: 80, targetPort: 80, selector: labels, createdAt: -900 }] },
      clock: -900,
      serial: 60,
    };
    return advance(putDeployment(empty, { name: 'web', labels, selector: labels, replicas: 2, template: { labels, container: 'nginx', image, port: 80, env: {} } }), 900);
  },
  checks: {},
  errors: [imageGuide(), crashGuide(), endpointsGuide(), manifestGuide],
  planted: [],
};
