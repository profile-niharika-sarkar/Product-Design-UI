/**
 * The simulated environment. Plain, serialisable data: the terminal is a pure function
 * `execute(environment, line) -> CommandResult`, with no network, shell or React involved.
 */
export interface Environment {
  /** File path -> contents. `kubectl apply` reads from here, so edits have real consequences. */
  files: Record<string, string>;
  cwd: string;
  cluster: Cluster;
  /** Simulated seconds since start. Advances per command so ages and restarts look right. */
  clock: number;
}

export interface Cluster {
  deployments: Deployment[];
  pods: Pod[];
  services: Service[];
  events: ClusterEvent[];
}

export interface Deployment {
  name: string;
  labels: Record<string, string>;
  replicas: number;
  image: string;
  containerPort: number;
  revision: number;
  createdAt: number;
}

export type PodStatus =
  | 'ContainerCreating'
  | 'Running'
  | 'ErrImagePull'
  | 'ImagePullBackOff'
  | 'CrashLoopBackOff'
  | 'Terminating';

export interface Pod {
  name: string;
  deployment: string;
  labels: Record<string, string>;
  image: string;
  status: PodStatus;
  ready: boolean;
  restarts: number;
  ip?: string;
  createdAt: number;
}

export interface Service {
  name: string;
  type: 'ClusterIP' | 'NodePort';
  clusterIp: string;
  port: number;
  targetPort: number;
  selector: Record<string, string>;
  createdAt: number;
}

export interface ClusterEvent {
  type: 'Normal' | 'Warning';
  reason: string;
  object: string;
  message: string;
  at: number;
}

export type OutputTone = 'default' | 'muted' | 'success' | 'warning' | 'error';

export interface OutputLine {
  text: string;
  tone: OutputTone;
}

export interface CommandResult {
  environment: Environment;
  output: OutputLine[];
  exitCode: number;
  /** Tells the UI to open the file editor (`nano`, `vi`) instead of printing output. */
  openEditor?: string;
  /** Set when the output exposes a known fault, even if the command itself exited 0. */
  detectedErrorId?: string;
  /** Diagnostic evidence gathered by this command, e.g. "read-pod-events". */
  evidence?: string[];
}
