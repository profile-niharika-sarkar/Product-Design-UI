/** Small things to try, each with a surprise worth seeing. */
export const experiments: { title: string; body: string; commands: string[] }[] = [
  { title: 'Delete a pod', body: 'Watch the Deployment replace it. The new one has a new name and address.', commands: ['kubectl get pods', 'kubectl delete pod <name>', 'kubectl get pods'] },
  { title: 'Break a release, then undo it', body: 'Use an image that doesn’t exist. The old pods keep serving while the new one fails.', commands: ['kubectl set image deployment/web nginx=nginx:9.99', 'kubectl get pods', 'kubectl rollout undo deployment/web'] },
  { title: 'Lose the traffic', body: 'Change the selector in `service.yaml` and apply it. Every pod stays green, and nobody can reach them.', commands: ['nano service.yaml', 'kubectl apply -f service.yaml', 'curl web'] },
];
