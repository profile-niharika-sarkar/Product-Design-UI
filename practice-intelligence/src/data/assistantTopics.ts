/**
 * The mock assistant's library. Everything it can say about Kubernetes in general is written here
 * or in the concepts, so that it never makes anything up.
 */

/** Other words people use for a concept, and a command that shows it at work. */
export const conceptTopics: Record<string, { aliases: string[]; command: string }> = {
  cluster: { aliases: ['cluster', 'node', 'control plane', 'kubernetes', 'k8s'], command: 'kubectl get nodes' },
  pods: { aliases: ['pod'], command: 'kubectl get pods -o wide' },
  'pod-status': { aliases: ['event', 'pod status', 'status column', 'status'], command: 'kubectl describe pod <name>' },
  deployments: { aliases: ['deployment', 'replica', 'rollout'], command: 'kubectl get deployments' },
  images: { aliases: ['image', 'tag', 'registry', 'container image'], command: 'kubectl describe pod <name>' },
  configmaps: { aliases: ['configmap', 'config map', 'secret', 'environment variable', 'env var'], command: 'kubectl describe pod <name>' },
  probes: { aliases: ['probe', 'health check', 'readiness', 'liveness', 'readiness probe', 'liveness probe'], command: 'kubectl describe pod <name>' },
  resources: { aliases: ['request', 'limit', 'memory limit', 'cpu limit', 'resource limit', 'requests and limits'], command: 'kubectl describe pod <name>' },
  'container-process': { aliases: ['main process', 'entrypoint', 'cmd', 'container', 'exit code'], command: 'kubectl logs <name> --previous' },
  'image-layers': { aliases: ['layer', 'image layer', 'build cache', 'dockerfile'], command: 'docker history <image>' },
  labels: { aliases: ['label', 'selector'], command: 'kubectl get pods --show-labels' },
  services: { aliases: ['service', 'endpoint', 'clusterip', 'nodeport', 'load balancer'], command: 'kubectl get endpoints' },
  'disk-usage': { aliases: ['disk', 'disk space', 'no space left'], command: 'df -h' },
  permissions: { aliases: ['permission', 'file permission', 'chmod', 'permission denied'], command: 'ls -l' },
  subnets: { aliases: ['subnet', 'nat gateway', 'vpc'], command: 'aws ec2 describe-route-tables' },
  pipelines: { aliases: ['pipeline', 'ci/cd', 'cicd', 'continuous integration'], command: 'env | sort' },
  'cluster-dns': { aliases: ['dns', 'service name', 'hostname'], command: 'curl <service>' },
};

/** Words without a concept of their own. */
export const glossary: { aliases: string[]; text: string }[] = [
  { aliases: ['replicaset', 'replica set'], text: 'A ReplicaSet keeps a fixed number of identical pods running. You rarely touch one: a Deployment creates a new ReplicaSet for each version, and moves pods from the old one to the new one.' },
  { aliases: ['namespace'], text: 'A namespace is a named section of a cluster. Names only have to be unique within one, so teams can share a cluster without clashing. Without `-n`, commands use `default`.' },
  { aliases: ['ingress'], text: 'An Ingress brings web traffic from outside into the cluster, and chooses a Service by hostname or path. It needs an ingress controller to be installed, or nothing happens.' },
  { aliases: ['manifest', 'yaml'], text: 'A manifest is a file that describes what you want to exist, usually in YAML. Indentation carries the meaning, so a line in the wrong column belongs to the wrong thing. Keep manifests in version control, and change the cluster by applying them.' },
  { aliases: ['kubectl'], text: '`kubectl` is the command-line tool that talks to the control plane. Most commands read as a sentence: a verb, a kind of resource, and a name.\n\n```bash\nkubectl get pods\nkubectl describe pod <name>\n```' },
  { aliases: ['statefulset', 'stateful set'], text: 'A StatefulSet is like a Deployment for applications that need a lasting identity, such as databases. Its pods keep their names and their storage when they are replaced.' },
  { aliases: ['volume', 'persistent volume'], text: 'A container’s own files disappear with it. A volume gives a pod storage that outlives the container, and a persistent volume outlives the pod as well.' },
];

/** Pod states and errors, explained in general. The one in front of the learner is handled separately. */
export const statuses: { aliases: string[]; text: string }[] = [
  { aliases: ['imagepullbackoff', 'errimagepull', 'image pull'], text: '`ErrImagePull` means the node couldn’t download the image. `ImagePullBackOff` is the same problem a little later: Kubernetes is waiting before it tries again.\n\nThe container never started, so there are no logs. The reason is in the pod’s events.' },
  { aliases: ['crashloopbackoff', 'crash loop', 'crashloop', 'keeps restarting', 'keep restarting', 'restart loop', 'keeps crashing'], text: '`CrashLoopBackOff` means the container starts, stops, and is started again, with a longer wait each time. The image is fine; the application ended.\n\nIt had a chance to say why, so read the output of the run that failed:\n\n```bash\nkubectl logs <name> --previous\n```' },
  { aliases: ['pending'], text: '`Pending` means no node has been found for the pod. Usually it asks for more CPU or memory than any node has left. The events say which:\n\n```bash\nkubectl describe pod <name>\n```' },
  { aliases: ['containercreating', 'container creating'], text: '`ContainerCreating` means a node has accepted the pod and is getting it ready, mostly by downloading the image. A few seconds is normal. If it stays, look at the pod’s events.' },
  { aliases: ['oomkilled', 'oom', 'out of memory', '137'], text: '`OOMKilled` means the container went over its memory limit and was stopped. The exit code is 137. Either the application needs more than it was given, or it is leaking memory. Find out which before raising the limit.' },
  { aliases: ['evicted'], text: '`Evicted` means the node ran short of memory or disk and removed the pod to protect itself. Setting realistic requests makes it less likely.' },
  { aliases: ['terminating'], text: '`Terminating` means the pod has been asked to stop and is finishing. It gets 30 seconds by default before it is stopped by force.' },
  { aliases: ['connection refused', 'failed to connect'], text: '“Connection refused” means the address was found but nothing accepted the connection. Either no ready pod is behind the Service, or the application listens on another port.\n\n```bash\nkubectl get endpoints\n```' },
  { aliases: ['command not found'], text: '“Command not found” is the shell speaking, not Kubernetes. The first word isn’t a program it knows, so check the spelling. Type `help` in the terminal to see what works there.' },
];

/** Keyed by two aliases that appear in the same question. */
export const comparisons: { between: [string[], string[]]; text: string }[] = [
  { between: [['deployment'], ['pod']], text: 'A **pod** runs your container, once. If it dies, it is gone.\n\nA **Deployment** looks after a number of identical pods. It replaces the ones that die, and swaps them gradually when you change the version.\n\nSo you work with the Deployment, and it works with the pods.' },
  { between: [['service'], ['pod']], text: 'A **pod** runs your application. Pods come and go, and each new one has a new address.\n\nA **Service** runs nothing. It is one stable address that passes requests to whichever pods are ready. It finds them by their labels.' },
  { between: [['service'], ['deployment']], text: 'A **Deployment** decides which pods run. A **Service** decides how they are reached: one stable address that passes requests to whichever pods are ready.\n\nThey never refer to each other. Both find pods by their labels, which is why a small mismatch can leave healthy pods without traffic.' },
  { between: [['configmap', 'config map'], ['secret']], text: 'Both hold settings outside the image, and pods use them in the same way.\n\n- A **ConfigMap** is for ordinary settings.\n- A **Secret** is for passwords and keys. It can have stricter access, but by default it is only encoded, not encrypted. Don’t put one in version control.' },
  { between: [['liveness'], ['readiness']], text: '- **Readiness** asks: should this pod get traffic now? If not, it is left out until it is ready.\n- **Liveness** asks: is this container beyond saving? If so, it is restarted.\n\nA liveness probe that is too strict restarts an application that was only slow.' },
  { between: [['request'], ['limit']], text: 'A **request** is what is reserved for a container when a node is chosen. A **limit** is the most it may use.\n\nOver its memory limit, a container is stopped. At its CPU limit, it is only slowed down.' },
  { between: [['label'], ['selector']], text: 'A **label** is a tag you put on something, such as `app: web-frontend`. A **selector** is the search that finds things by their labels. They must match exactly, and nothing warns you when they don’t.' },
  { between: [['image'], ['container']], text: 'An **image** is the package: files and a start command, which never change. A **container** is a running copy of it. One image can run as many containers.' },
  { between: [['apply'], ['create']], text: '`kubectl create` makes something new, and fails if it exists. `kubectl apply` makes the cluster match your file, whether or not it exists. Use `apply` for files you keep, because you can run it again after every change.' },
  { between: [['logs', 'log'], ['describe', 'event', 'events']], text: '`kubectl describe` tells you what **Kubernetes** did: it chose a node, downloaded the image, started the container.\n\n`kubectl logs` tells you what your **application** said after it started.\n\nIf the container never started, only `describe` can help.' },
];

/** Tasks people ask about. The first match wins, so the more specific come first. */
export const howTos: { match: RegExp; text: string }[] = [
  { match: /roll ?back|undo|previous version|go back/, text: 'To go back to the version before:\n\n```bash\nkubectl rollout undo deployment/<name>\n```\n\nThis changes the cluster, not your file. Repair the file too, or the next `apply` brings the problem back.' },
  { match: /\bscale|more (pods|replicas|copies)|add replicas|number of replicas/, text: 'Change `replicas` in the manifest and apply it. The change then survives the next release:\n\n```bash\nkubectl apply -f <file>\n```\n\nIn a hurry, change the cluster directly, and update the file afterwards:\n\n```bash\nkubectl scale deployment/<name> --replicas=5\n```' },
  { match: /\blogs?\b/, text: 'Print what the application in a pod has written:\n\n```bash\nkubectl logs <name>\n```\n\nIf it crashed and was restarted, add `--previous` to see the run that failed. If the container never started there are no logs, so look at `kubectl describe pod` instead.' },
  { match: /(edit|change|open|modify) (a |the |my )?(\w+ )?(file|manifest|yaml)/, text: 'Open the file from the Task panel, or from the terminal:\n\n```bash\nnano <file>\n```\n\nSaving only changes the file. Send it to the cluster with:\n\n```bash\nkubectl apply -f <file>\n```' },
  { match: /restart/, text: 'Replace every pod of a Deployment with a new one:\n\n```bash\nkubectl rollout restart deployment/<name>\n```\n\nDeleting a single pod also works, since the Deployment replaces it.' },
  { match: /(inside|into|shell|exec).*(container|pod)|\bexec\b/, text: 'On a real cluster, this opens a shell in a running container:\n\n```bash\nkubectl exec -it <name> -- sh\n```\n\nIt isn’t available in this simulation.' },
  { match: /(update|change|new|upgrade).*(image|version|tag)/, text: 'Change `image` in the manifest, apply it, and follow the rollout:\n\n```bash\nkubectl apply -f <file>\nkubectl rollout status deployment/<name>\n```\n\nThe old pods keep serving until the new ones are ready.' },
  { match: /(reach|access|expose|connect|send traffic|test).*(app|service|pod|it)/, text: 'Put a Service in front of the pods, then ask for it by name from inside the cluster:\n\n```bash\nkubectl get endpoints\ncurl <service>\n```\n\nThe first shows which pods get traffic. The second shows that they answer.' },
  { match: /delete|remove/, text: '```bash\nkubectl delete pod <name>\nkubectl delete -f <file>\n```\n\nThe first removes one pod, which its Deployment then replaces. The second removes everything the file describes.' },
  { match: /\b(deploy|apply|release)\b/, text: 'Send the file to the cluster, then make sure the pods become ready:\n\n```bash\nkubectl apply -f <file>\nkubectl rollout status deployment/<name>\n```\n\n`created` or `configured` only means the request was accepted.' },
];

/** The routine for a problem nobody has written a guide for. */
export const routine =
  '1. See what is wrong: `kubectl get pods`\n2. See what Kubernetes tried: `kubectl describe pod <name>`, reading the events at the bottom\n3. If a container did start, see what it said: `kubectl logs <name>`\n4. If the pods are healthy, follow the traffic: `kubectl get endpoints`';

export const starterQuestions = ['What is a Deployment?', 'What’s the difference between a Service and a pod?', 'What does `kubectl describe` do?', 'How do I roll back a release?'];
