import type { LearningPath } from '@/types';

export const troubleshootingPath: LearningPath = {
  id: 'troubleshooting',
  title: 'Troubleshooting Kubernetes',
  description: 'A calm, repeatable way from “it’s broken” to the cause, for the day you are the one on call.',
  level: 'intermediate',
  modules: [
    {
      id: 'finding-the-cause',
      title: 'Finding the cause',
      description: 'Where to look first, and what each clue rules out.',
      objectives: ['Follow the same routine for any failing pod', 'Use logs and exit codes to explain a crash', 'Explain why a pod can’t be scheduled'],
      lessons: [
        {
          id: 'triage',
          title: 'A routine for any failure',
          minutes: 9,
          conceptIds: ['pod-status', 'cluster'],
          body: [
            {
              kind: 'text',
              text: 'Under pressure it is tempting to change things until something works. A fixed routine is faster, because each step rules out a whole group of causes.',
            },
            {
              kind: 'code',
              language: 'bash',
              code: 'kubectl get pods\nkubectl describe pod <name>\nkubectl logs <name> --previous\nkubectl get events --sort-by=.lastTimestamp',
            },
            {
              kind: 'text',
              text: 'Start with how far the pod got. `Pending` means it has no node yet. `ImagePullBackOff` means it has a node but no image. `CrashLoopBackOff` means the container starts and then stops. `Running` but `0/1` means it is up and failing its readiness check.',
            },
            {
              kind: 'callout',
              text: 'Ask what changed recently. `kubectl rollout history deployment/<name>` shows whether someone released a new version just before the trouble started.',
            },
          ],
        },
        {
          id: 'exit-codes',
          title: 'Logs and exit codes',
          minutes: 11,
          conceptIds: ['pod-status', 'pods'],
          practiceChallengeId: 'crash-loop',
          body: [
            {
              kind: 'text',
              text: 'A container that stops leaves two clues: what it printed, and the number it exited with. `kubectl describe pod` shows the number under `Last State`.',
            },
            {
              kind: 'code',
              language: 'bash',
              code: 'Last State:     Terminated\n  Reason:       Error\n  Exit Code:    1',
            },
            {
              kind: 'text',
              text: 'Code `1` usually means the application gave up, so its logs will say why. `127` means the command wasn’t found in the image. `137` means it was killed from outside, often for using too much memory. `0` means it finished normally, which is still a problem for something meant to keep running.',
            },
            {
              kind: 'callout',
              text: 'Without `--previous`, `kubectl logs` shows the newest container. In a crash loop that one may have only just started, and its log may still be empty.',
            },
          ],
        },
        {
          id: 'pending-pods',
          title: 'Pods that stay Pending',
          minutes: 10,
          conceptIds: ['resources', 'cluster'],
          body: [
            {
              kind: 'text',
              text: 'A `Pending` pod usually hasn’t been given a node. Nothing has run, so there are no logs. The scheduler writes its reason in the events.',
            },
            {
              kind: 'code',
              language: 'bash',
              code: 'Events:\n  Type     Reason            From               Message\n  Warning  FailedScheduling  default-scheduler  0/3 nodes are available:\n           3 Insufficient cpu.',
            },
            {
              kind: 'text',
              text: 'The scheduler compares what the pod requests with what each node has left to promise. It looks at requests, not at real use. A quiet cluster can still be full if its pods have reserved more than they need.',
            },
            {
              kind: 'callout',
              text: 'Other common reasons are a node taint that the pod doesn’t tolerate, and a volume claim that hasn’t been fulfilled. The event names the one that applies.',
            },
          ],
        },
      ],
    },
    {
      id: 'restoring-service',
      title: 'Restoring service',
      description: 'Getting users working again, then making sure it lasts.',
      objectives: ['Find where a request stops', 'Recognise a container killed for memory', 'Decide between rolling back and fixing forward'],
      lessons: [
        {
          id: 'tracing-traffic',
          title: 'Following a request',
          minutes: 12,
          conceptIds: ['services', 'labels'],
          practiceChallengeId: 'release-never-live',
          body: [
            {
              kind: 'text',
              text: 'Every pod is green and users still see errors. Follow the path a request takes, and stop at the first step that fails.',
            },
            {
              kind: 'code',
              language: 'bash',
              code: 'kubectl get service web-frontend\nkubectl get endpoints web-frontend\nkubectl get pods --show-labels\nkubectl port-forward pod/<name> 8080:80',
            },
            {
              kind: 'text',
              text: 'If the Service has no endpoints, compare its selector with the pod labels. If it has endpoints and still fails, check that `targetPort` is the port the application listens on. `port-forward` goes straight to one pod, so it tells you whether the application or the route to it is at fault.',
            },
            {
              kind: 'callout',
              text: 'A successful rollout says that pods started. It says nothing about whether anyone can reach them.',
            },
          ],
        },
        {
          id: 'memory-limits',
          title: 'Containers killed for memory',
          minutes: 9,
          conceptIds: ['resources'],
          body: [
            {
              kind: 'text',
              text: 'A container that goes over its memory limit is killed at once. `kubectl describe pod` shows the reason `OOMKilled` and exit code `137`. The application gets no chance to log anything.',
            },
            {
              kind: 'code',
              language: 'yaml',
              code: 'resources:\n  requests:\n    cpu: 100m\n    memory: 128Mi\n  limits:\n    memory: 256Mi',
            },
            {
              kind: 'text',
              text: 'CPU behaves differently. A container that reaches its CPU limit is slowed down, not stopped. So memory trouble looks like restarts, and CPU trouble looks like slowness.',
            },
            {
              kind: 'callout',
              text: 'Raising the limit is right when the application really needs more. If its memory climbs steadily until it dies, there is a leak, and a higher limit only delays the next crash.',
            },
          ],
        },
        {
          id: 'recover-then-repair',
          title: 'Recover first, then repair',
          minutes: 8,
          conceptIds: ['deployments'],
          body: [
            {
              kind: 'text',
              text: 'During an incident, the first goal is working users, not an explanation. If a release caused the problem, going back to the last good version is usually the quickest way there.',
            },
            {
              kind: 'code',
              language: 'bash',
              code: 'kubectl rollout undo deployment/web-frontend\nkubectl rollout status deployment/web-frontend',
            },
            {
              kind: 'text',
              text: 'Save the evidence before you do. Copy the events and the logs first, because the failing pods, and everything they printed, disappear with the rollback.',
            },
            {
              kind: 'callout',
              text: 'An undo changes the cluster, not your files. Correct the manifest as well, or the next `kubectl apply` brings the fault back.',
            },
          ],
        },
      ],
    },
  ],
};
