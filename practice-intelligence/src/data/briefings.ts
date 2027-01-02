import type { Briefing } from '@/types';

/** Keyed by challenge id. A test checks that every challenge has one. */
export const briefings: Record<string, Briefing> = {
  'release-never-live': {
    task: [
      'A colleague started the storefront release and was called away. Nothing is running yet, but two manifests are in your working directory: `deployment.yaml` and `service.yaml`.',
      'Get `web-frontend` running with 3 replicas, and make sure the Service can reach them. The manifests haven’t been tested, so expect to fix something on the way. Change the files rather than only the cluster, so that the next person to apply them gets a working release.',
    ],
    objectives: [
      'Roll out a Deployment and follow its progress',
      'Diagnose a container that won’t start, from its events',
      'Trace traffic from a Service to the pods behind it',
    ],
    criteria: [
      { id: 'deployed', label: '`web-frontend` is deployed with 3 replicas', verifyWith: 'kubectl get deployments', ifNot: 'The cluster has no Deployment with this name that asks for 3 replicas.' },
      { id: 'pods-ready', label: 'All 3 pods are running and ready', verifyWith: 'kubectl get pods', ifNot: 'Fewer than 3 pods are ready. If you have just changed something, give them a few seconds.' },
      { id: 'service-routes', label: 'The Service routes to all 3 pods', verifyWith: 'kubectl get endpoints web-frontend', ifNot: 'Requests to the Service don’t reach 3 healthy pods. Pods can be fine and still receive no traffic.' },
      { id: 'files-match', label: 'Both manifests match what is running', verifyWith: 'kubectl diff -f .', ifNot: 'The cluster and the files disagree. Either something was changed in the cluster directly, or a file was edited and not applied.' },
    ],
    expectedOutcome: 'Three healthy pods, with the Service sending traffic to all of them.',
    expectedOutput: `$ kubectl get pods
NAME                            READY   STATUS    RESTARTS   AGE
web-frontend-7d4b9c6f5d-2mxkq   1/1     Running   0          1m
web-frontend-7d4b9c6f5d-8vhtz   1/1     Running   0          1m
web-frontend-7d4b9c6f5d-rj5wn   1/1     Running   0          1m

$ kubectl get endpoints web-frontend
NAME           ENDPOINTS                                      AGE
web-frontend   10.244.0.5:80,10.244.0.6:80,10.244.0.7:80      1m`,
  },
  'crash-loop': {
    task: [
      '`orders-worker` was deployed an hour ago and has restarted more than ten times since. Orders are piling up in the queue.',
      'Find out what the container says before it stops, fix the cause in `worker.yaml`, and keep the worker running.',
    ],
    objectives: [
      'Tell a container that can’t start from one that starts and dies',
      'Read the logs of a container that has already stopped',
      'Connect a runtime error to the manifest that caused it',
    ],
    criteria: [
      { id: 'pod-ready', label: 'The `orders-worker` pod is running and ready', verifyWith: 'kubectl get pods', ifNot: 'There isn’t exactly one worker pod that is ready.' },
      { id: 'stable', label: 'It hasn’t restarted since your fix', verifyWith: 'kubectl get pods', ifNot: 'The pod has restarted, or hasn’t been up long enough to be sure. It needs about 12 seconds without a restart.' },
      { id: 'files-match', label: '`worker.yaml` matches what is running', verifyWith: 'kubectl diff -f worker.yaml', ifNot: 'The cluster and the files disagree. Either something was changed in the cluster directly, or a file was edited and not applied.' },
    ],
    expectedOutcome: 'One worker pod that starts once and stays up, processing orders.',
    expectedOutput: `$ kubectl get pods
NAME                            READY   STATUS    RESTARTS   AGE
orders-worker-5f6d8b7c9-x4kpl   1/1     Running   0          45s`,
  },
  'scale-for-the-sale': {
    task: [
      '`checkout` runs 2 replicas. Marketing expects three times the usual traffic when the sale opens at noon.',
      'Take it to 5 replicas while it keeps serving customers. Record the change in `checkout.yaml` so that the next deployment doesn’t take it back down to 2.',
    ],
    objectives: ['Scale a running Deployment', 'Confirm that new pods are ready before relying on them', 'Keep a manifest in step with the cluster'],
    criteria: [
      { id: 'scaled', label: '`checkout` asks for 5 replicas', verifyWith: 'kubectl get deployments', ifNot: 'The Deployment in the cluster asks for a different number of replicas.' },
      { id: 'pods-ready', label: 'All 5 pods are running and ready', verifyWith: 'kubectl get pods', ifNot: 'There aren’t exactly 5 ready pods. New ones need a few seconds to start.' },
      { id: 'uninterrupted', label: 'The original 2 pods were never stopped', verifyWith: 'kubectl get pods', ifNot: 'At least one of the pods that were serving customers has been replaced. Reset the environment to get them back.' },
      { id: 'files-match', label: '`checkout.yaml` matches what is running', verifyWith: 'kubectl diff -f checkout.yaml', ifNot: 'The cluster and the files disagree. Either something was changed in the cluster directly, or a file was edited and not applied.' },
    ],
    expectedOutcome: 'Five ready pods, two of them older than the rest because they never went away.',
    expectedOutput: `$ kubectl get deployments
NAME       READY   UP-TO-DATE   AVAILABLE   AGE
checkout   5/5     5            5           6d`,
  },
  'first-pod-check': {
    task: ['Start a single pod called `hello` from the `nginx:1.27-alpine` image.', 'Confirm that it is healthy, then find out which node it was placed on.'],
    objectives: ['Start a pod from the command line', 'Read a pod’s status and placement'],
    criteria: [
      { id: 'running', label: '`hello` is running and ready', verifyWith: 'kubectl get pod hello' },
      { id: 'node-found', label: 'You have looked up its node', verifyWith: 'kubectl get pod hello -o wide' },
    ],
    expectedOutcome: 'One running pod, and the name of the node it is on.',
    expectedOutput: `$ kubectl get pod hello -o wide
NAME    READY   STATUS    RESTARTS   AGE   IP           NODE
hello   1/1     Running   0          20s   10.244.1.4   worker-1`,
  },
  'missing-setting': {
    task: [
      'The `api` pods start and then report that `DATABASE_HOST` is empty. The ConfigMap `api-settings` holds the right value.',
      'Work out why the pods can’t see it, and get the setting through to them.',
    ],
    objectives: ['Follow a setting from a ConfigMap to a container', 'Recognise when pods need a restart to pick up a change'],
    criteria: [
      { id: 'setting-visible', label: '`DATABASE_HOST` is set inside the container', verifyWith: 'kubectl exec deploy/api -- printenv DATABASE_HOST' },
      { id: 'pods-ready', label: 'All `api` pods are running and ready', verifyWith: 'kubectl get pods' },
    ],
    expectedOutcome: 'The API connects to its database using the value from the ConfigMap.',
    expectedOutput: `$ kubectl exec deploy/api -- printenv DATABASE_HOST
db.internal`,
  },
  'container-exits': {
    task: ['The `reports` image builds without errors, but its container stops as soon as it starts.', 'Find out what the container is trying to run, and correct the image so that it stays up.'],
    objectives: ['Inspect a container that has already stopped', 'Explain how an image decides what to run'],
    criteria: [
      { id: 'running', label: 'The container has been up for at least 30 seconds', verifyWith: 'docker ps' },
      { id: 'image-fixed', label: 'The fix is in the Dockerfile', verifyWith: 'docker build -t reports .' },
    ],
    expectedOutcome: 'A container that starts and keeps running.',
    expectedOutput: `$ docker ps --format "{{.Names}}: {{.Status}}"
reports: Up 41 seconds`,
  },
  'slim-image': {
    task: [
      'The `storefront` image is 1.4 GB, most of it build tools that are never used in production.',
      'Separate building from running so that the final image is under 200 MB and still works.',
    ],
    objectives: ['Split a Dockerfile into build and run stages', 'Measure what each layer adds'],
    criteria: [
      { id: 'small', label: 'The image is under 200 MB', verifyWith: 'docker images storefront' },
      { id: 'works', label: 'The container still serves the site', verifyWith: 'curl localhost:8080' },
    ],
    expectedOutcome: 'The same application in an image about a seventh of the size, or smaller.',
    expectedOutput: `$ docker images storefront --format "{{.Tag}}: {{.Size}}"
slim: 142MB`,
  },
  'disk-full': {
    task: ['Uploads are failing with “No space left on device”.', 'Find what filled the disk and free enough space for uploads to work, without deleting customer files or restarting the server.'],
    objectives: ['Find what is using space on a disk', 'Free space without harming running services'],
    criteria: [
      { id: 'space', label: 'At least 20% of the disk is free', verifyWith: 'df -h /' },
      { id: 'data-kept', label: 'Everything in `/srv/uploads` is still there', verifyWith: 'ls /srv/uploads | wc -l' },
    ],
    expectedOutcome: 'A disk with room to spare and every customer file intact.',
    expectedOutput: `$ df -h /
Filesystem      Size  Used Avail Use% Mounted on
/dev/sda1        40G   26G   14G  66% /`,
  },
  'permission-denied': {
    task: ['`deploy.sh` worked yesterday. Today it stops with “Permission denied” when it writes to `/srv/app/releases`.', 'Restore access for the `deploy` user only. Opening the folder to everyone doesn’t count.'],
    objectives: ['Read ownership and permissions', 'Grant the least access that solves the problem'],
    criteria: [
      { id: 'works', label: '`deploy.sh` finishes without errors', verifyWith: 'sudo -u deploy ./deploy.sh' },
      { id: 'not-open', label: 'Other users still can’t write to the folder', verifyWith: 'ls -ld /srv/app/releases' },
    ],
    expectedOutcome: 'The script runs again, and nobody gained access they didn’t need.',
    expectedOutput: `$ ls -ld /srv/app/releases
drwxr-x--- 4 deploy deploy 4096 Mar  3 09:14 /srv/app/releases`,
  },
  'dns-lookup': {
    task: ['The `orders` service can reach `inventory` by IP address, but not by name.', 'Find where the lookup stops, and make the name work.'],
    objectives: ['Test name resolution from inside a cluster', 'Use the right form of a service name'],
    criteria: [
      { id: 'resolves', label: 'The name resolves from an `orders` pod', verifyWith: 'nslookup inventory.warehouse' },
      { id: 'configured', label: '`orders` is configured with the working name', verifyWith: 'kubectl describe deployment orders' },
    ],
    expectedOutcome: '`orders` reaches `inventory` by name, so its address can change freely.',
    expectedOutput: `$ nslookup inventory.warehouse
Name:    inventory.warehouse.svc.cluster.local
Address: 10.96.41.17`,
  },
  'private-subnet': {
    task: ['A server in a private subnet can’t download security updates.', 'Let it reach the internet without letting the internet reach it.'],
    objectives: ['Explain what makes a subnet private', 'Route outbound traffic through a NAT gateway'],
    criteria: [
      { id: 'outbound', label: 'The server can reach the update server', verifyWith: 'curl -I https://updates.example.com' },
      { id: 'not-exposed', label: 'The server has no public address', verifyWith: 'ip addr' },
    ],
    expectedOutcome: 'Updates install, and the server stays unreachable from outside.',
    expectedOutput: `$ curl -I https://updates.example.com
HTTP/2 200`,
  },
  'stuck-pipeline': {
    task: ['Every test passes on your laptop. In the pipeline, three of them fail every time.', 'Find what differs between the two environments and fix the cause. Skipping the tests doesn’t count.'],
    objectives: ['Compare a local environment with a pipeline’s', 'Make a build repeatable'],
    criteria: [
      { id: 'green', label: 'The pipeline passes', verifyWith: 'git push' },
      { id: 'all-run', label: 'All the original tests still run', verifyWith: 'npm test' },
    ],
    expectedOutcome: 'The same result locally and in the pipeline, every time.',
    expectedOutput: `Test Suites: 14 passed, 14 total
Tests:       87 passed, 87 total`,
  },
};
