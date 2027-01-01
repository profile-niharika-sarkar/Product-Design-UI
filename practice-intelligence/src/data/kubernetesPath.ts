import type { LearningPath } from '@/types';

/** In `text` and `callout` blocks, `backticks` mark things that exist in the environment. */
export const kubernetesPath: LearningPath = {
  id: 'kubernetes',
  title: 'Kubernetes for working engineers',
  description: 'From your first pod to applications that stay up, with practice at each step that matters.',
  modules: [
    {
      id: 'core-concepts',
      title: 'Core concepts',
      description: 'What a cluster does for you, and how to see what it is doing.',
      objectives: ['Explain what the control plane and nodes each do', 'Start a pod and inspect it', 'Read a pod’s status and events'],
      lessons: [
        {
          id: 'cluster-basics',
          title: 'What a cluster does',
          minutes: 8,
          conceptIds: ['cluster'],
          body: [
            {
              kind: 'text',
              text: 'Running one container on one machine is easy. The trouble starts when the machine fails at night, or traffic doubles, or you need to replace a version without anyone noticing. Kubernetes exists to handle those moments for you.',
            },
            {
              kind: 'text',
              text: 'A cluster has two parts. The control plane stores what you asked for and decides what to do about it. The nodes are the machines that run your containers. You talk to the control plane, almost always with `kubectl`.',
            },
            { kind: 'code', language: 'bash', code: 'kubectl get nodes' },
            {
              kind: 'callout',
              text: 'You describe a result, such as “3 copies running”, and Kubernetes keeps comparing that with reality. Most of what it does is close the gap between the two.',
            },
          ],
        },
        {
          id: 'first-pod',
          title: 'Your first pod',
          minutes: 10,
          conceptIds: ['pods'],
          body: [
            {
              kind: 'text',
              text: 'Kubernetes doesn’t run containers directly. It runs pods, and a pod holds one or more containers that share a network address. Most pods hold exactly one.',
            },
            { kind: 'code', language: 'bash', code: 'kubectl run web --image=nginx:1.27-alpine\nkubectl get pods' },
            {
              kind: 'text',
              text: 'The `READY` column counts containers: `1/1` means one container, and it is ready. `0/1` means the pod exists but its container isn’t ready yet.',
            },
            {
              kind: 'callout',
              text: 'Pods are replaced, never repaired. Don’t rely on a pod’s name or address, because its replacement will have different ones.',
            },
          ],
        },
        {
          id: 'pod-status',
          title: 'Reading status and events',
          minutes: 12,
          conceptIds: ['pod-status'],
          practiceChallengeId: 'crash-loop',
          body: [
            {
              kind: 'text',
              text: 'When something is wrong, `kubectl get pods` tells you that it is. It rarely tells you why. For that, go one level deeper.',
            },
            { kind: 'code', language: 'bash', code: 'kubectl get pods\nkubectl describe pod <name>\nkubectl logs <name> --previous' },
            {
              kind: 'text',
              text: 'Which command to use depends on how far the container got. If it never started, as with `ImagePullBackOff`, there are no logs, so read the events at the end of `describe`. If it started and then died, as with `CrashLoopBackOff`, read the logs. Adding `--previous` shows the run that failed.',
            },
            {
              kind: 'callout',
              text: '`BackOff` means Kubernetes has failed several times and is now waiting longer between tries. It is a symptom. The cause is in the lines before it.',
            },
          ],
        },
      ],
    },
    {
      id: 'running-applications',
      title: 'Running applications',
      description: 'Keep several copies alive and change them without downtime.',
      objectives: ['Create and scale a Deployment', 'Follow a rollout and undo it', 'Recognise why an image fails to download'],
      lessons: [
        {
          id: 'deployments',
          title: 'Deployments',
          minutes: 12,
          conceptIds: ['deployments'],
          practiceChallengeId: 'scale-for-the-sale',
          body: [
            {
              kind: 'text',
              text: 'A pod you start by hand stays gone if its node fails. A Deployment watches over a set of identical pods and replaces any that disappear.',
            },
            {
              kind: 'code',
              language: 'yaml',
              code: 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web-frontend\nspec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: web-frontend\n  template:\n    metadata:\n      labels:\n        app: web-frontend\n    spec:\n      containers:\n        - name: web\n          image: nginx:1.27-alpine',
            },
            {
              kind: 'text',
              text: 'Everything under `template` describes the pods. `replicas` says how many. Apply the file, and change it the same way: edit, then apply again.',
            },
            { kind: 'code', language: 'bash', code: 'kubectl apply -f deployment.yaml\nkubectl get deployments' },
            {
              kind: 'callout',
              text: 'Deleting a pod that belongs to a Deployment doesn’t remove it for good. A replacement starts within seconds, which makes it a safe way to see self-healing at work.',
            },
          ],
        },
        {
          id: 'rollouts',
          title: 'Updating and rolling back',
          minutes: 10,
          conceptIds: ['deployments'],
          body: [
            {
              kind: 'text',
              text: 'When you change a Deployment’s pod template, Kubernetes starts new pods and removes old ones a few at a time. If the new pods never become ready, it stops there, and the old ones keep serving.',
            },
            {
              kind: 'code',
              language: 'bash',
              code: 'kubectl rollout status deployment/web-frontend\nkubectl rollout history deployment/web-frontend\nkubectl rollout undo deployment/web-frontend',
            },
            {
              kind: 'text',
              text: '`rollout status` waits until the change finishes or gives up, which makes it the natural command to run after every apply.',
            },
            {
              kind: 'callout',
              text: 'A successful rollout means the pods are ready. It doesn’t mean users can reach them. That depends on the Service in front.',
            },
          ],
        },
        {
          id: 'images',
          title: 'Images and tags',
          minutes: 9,
          conceptIds: ['images'],
          body: [
            {
              kind: 'text',
              text: 'Before a container can start, its node downloads the image. The reference has to match exactly: registry, name and tag. One wrong character gives you a tag that doesn’t exist.',
            },
            {
              kind: 'text',
              text: 'The first failure shows as `ErrImagePull`. After a few more, the status becomes `ImagePullBackOff`. Both mean the same thing: the node could not get the image.',
            },
            { kind: 'code', language: 'bash', code: 'kubectl describe pod <name>' },
            {
              kind: 'text',
              text: 'The event message names the image it tried and the registry’s answer. “Not found” points to the name or tag. “Unauthorized” points to credentials.',
            },
            {
              kind: 'callout',
              text: 'Avoid `latest` in production. It can mean a different image tomorrow, and a rollback to `latest` changes nothing.',
            },
          ],
        },
      ],
    },
    {
      id: 'connecting-applications',
      title: 'Connecting applications',
      description: 'Give changing pods a stable address, and find out why traffic isn’t arriving.',
      objectives: ['Match pods with labels and selectors', 'Expose a Deployment with a Service', 'Diagnose a Service with no endpoints'],
      lessons: [
        {
          id: 'labels',
          title: 'Labels and selectors',
          minutes: 8,
          conceptIds: ['labels'],
          body: [
            {
              kind: 'text',
              text: 'Kubernetes objects don’t point at each other by name. They find each other by label. A label is a key and a value; a selector asks for everything that has it.',
            },
            { kind: 'code', language: 'bash', code: 'kubectl get pods --show-labels\nkubectl get pods -l app=web-frontend' },
            {
              kind: 'text',
              text: 'This loose connection is what lets pods come and go without anything being rewired. It also means that nothing warns you when a selector matches no pods.',
            },
            { kind: 'callout', text: '`app: web` and `app: web-frontend` are different labels. There is no partial matching.' },
          ],
        },
        {
          id: 'services',
          title: 'Services',
          minutes: 14,
          conceptIds: ['services', 'labels'],
          practiceChallengeId: 'release-never-live',
          body: [
            {
              kind: 'text',
              text: 'Pods get new addresses every time they are replaced, so nothing should call them directly. A Service gives them one address that stays the same and shares traffic between the pods that are ready.',
            },
            {
              kind: 'code',
              language: 'yaml',
              code: 'apiVersion: v1\nkind: Service\nmetadata:\n  name: web-frontend\nspec:\n  selector:\n    app: web-frontend\n  ports:\n    - port: 80\n      targetPort: 80',
            },
            {
              kind: 'text',
              text: 'The `selector` decides which pods receive traffic. `port` is where the Service listens, and `targetPort` is where the container does. The pods currently behind a Service are its endpoints, and you can list them.',
            },
            { kind: 'code', language: 'bash', code: 'kubectl get services\nkubectl get endpoints web-frontend' },
            {
              kind: 'text',
              text: 'If the endpoints column shows `<none>`, the Service exists but has nowhere to send anything. Either no pod matches the selector, or the pods that match aren’t ready.',
            },
            {
              kind: 'callout',
              text: 'When an app is unreachable, work inwards: does the Service exist, does it have endpoints, are the pods ready? The first “no” is where to look.',
            },
          ],
        },
        {
          id: 'cluster-dns',
          title: 'Finding services by name',
          minutes: 7,
          conceptIds: ['cluster-dns'],
          body: [
            {
              kind: 'text',
              text: 'Every Service gets a name inside the cluster, so applications can call `http://web-frontend` instead of an address.',
            },
            {
              kind: 'code',
              language: 'bash',
              code: 'curl http://web-frontend\ncurl http://web-frontend.storefront\ncurl http://web-frontend.storefront.svc.cluster.local',
            },
            {
              kind: 'text',
              text: 'The short form works within one namespace. To reach a Service in another, add that namespace. The long form always works.',
            },
            {
              kind: 'callout',
              text: 'If a name doesn’t resolve but the address works, check the namespace first. It is the most common cause.',
            },
          ],
        },
      ],
    },
    {
      id: 'configuring-applications',
      title: 'Configuring applications',
      description: 'Keep settings out of the image and let Kubernetes judge health for itself.',
      objectives: ['Supply settings with a ConfigMap', 'Handle sensitive values with a Secret', 'Choose between readiness and liveness probes'],
      lessons: [
        {
          id: 'configmaps',
          title: 'ConfigMaps',
          minutes: 9,
          conceptIds: ['configmaps'],
          body: [
            {
              kind: 'text',
              text: 'If a setting lives inside the image, every environment needs its own build. A ConfigMap moves it outside, so one image runs everywhere.',
            },
            {
              kind: 'code',
              language: 'yaml',
              code: 'apiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: api-settings\ndata:\n  LOG_LEVEL: info\n---\n# In the Deployment’s container:\nenvFrom:\n  - configMapRef:\n      name: api-settings',
            },
            {
              kind: 'callout',
              text: 'Creating a ConfigMap isn’t enough; the pod has to refer to it. And environment variables are read once at start, so restart the pods after a change: `kubectl rollout restart deployment/api`.',
            },
          ],
        },
        {
          id: 'secrets',
          title: 'Secrets',
          minutes: 8,
          conceptIds: ['configmaps'],
          body: [
            {
              kind: 'text',
              text: 'A Secret works like a ConfigMap but is meant for passwords, tokens and keys. Kubernetes handles it more carefully: access can be limited separately, and values are kept out of normal output.',
            },
            { kind: 'code', language: 'bash', code: 'kubectl create secret generic db-login --from-literal=password=change-me\nkubectl describe secret db-login' },
            {
              kind: 'callout',
              text: 'Secret values are encoded in base64, which anyone can reverse. That is not encryption. Never commit a Secret manifest to a repository.',
            },
          ],
        },
        {
          id: 'probes',
          title: 'Health checks',
          minutes: 11,
          conceptIds: ['probes'],
          body: [
            {
              kind: 'text',
              text: 'A container can be running and still be unable to work. Probes let Kubernetes ask the application directly.',
            },
            {
              kind: 'code',
              language: 'yaml',
              code: 'readinessProbe:\n  httpGet:\n    path: /ready\n    port: 80\nlivenessProbe:\n  httpGet:\n    path: /healthz\n    port: 80\n  initialDelaySeconds: 10',
            },
            {
              kind: 'text',
              text: 'A failed readiness probe takes the pod out of its Service until it recovers. A failed liveness probe restarts the container.',
            },
            {
              kind: 'callout',
              text: 'Don’t let a liveness probe depend on a database. If the database slows down, every pod restarts at once, and a small problem becomes an outage.',
            },
          ],
        },
      ],
    },
  ],
};

export const paths = [kubernetesPath];
export const findPath = (id: string) => paths.find((path) => path.id === id) ?? kubernetesPath;

export const lessonsIn = (path: LearningPath) => path.modules.flatMap((module) => module.lessons.map((lesson) => ({ module, lesson })));
export const allLessons = paths.flatMap(lessonsIn);
export const findLesson = (id: string | undefined) => allLessons.find(({ lesson }) => lesson.id === id);
export const lessonPath = (moduleId: string, lessonId: string) => `/learning/${moduleId}/${lessonId}`;
