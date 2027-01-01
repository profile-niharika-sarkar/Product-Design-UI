/**
 * The simulated environment. Plain, serialisable data: the terminal is a pure function
 * `execute(environment, line) -> CommandResult`, with no network, shell or React involved.
 * Pod status, events and endpoints are not stored. They are worked out from this data and the clock.
 */
export interface Environment {
  /** File name -> contents. `kubectl apply` reads from here, so edits have real consequences. */
  files: Record<string, string>;
  cluster: Cluster;
  /** Simulated seconds since the start. Things that existed before have negative times. */
  clock: number;
  /** Counts pods ever created, for unique names and addresses. */
  serial: number;
}

export interface Cluster {
  deployments: Deployment[];
  pods: Pod[];
  services: Service[];
}

export type Labels = Record<string, string>;

/** What a pod is made from. Each pod here runs one container. */
export interface PodTemplate {
  labels: Labels;
  container: string;
  image: string;
  port?: number;
  env: Record<string, string>;
}

export interface Deployment {
  name: string;
  labels: Labels;
  selector: Labels;
  replicas: number;
  template: PodTemplate;
  revision: number;
  /** Earlier templates, for rolling back. */
  history: { revision: number; template: PodTemplate }[];
  createdAt: number;
}

export interface Pod {
  name: string;
  /** The Deployment that replaces it if it goes away. Absent for a pod started on its own. */
  owner?: string;
  /** Which version of the Deployment's template it was made from. */
  hash?: string;
  template: PodTemplate;
  node: string;
  ip: string;
  createdAt: number;
}

export interface Service {
  name: string;
  type: 'ClusterIP' | 'NodePort';
  clusterIp: string;
  port: number;
  targetPort: number;
  selector: Labels;
  createdAt: number;
}

export type PodStatus = 'ContainerCreating' | 'Running' | 'ErrImagePull' | 'ImagePullBackOff' | 'Error' | 'CrashLoopBackOff';

export type OutputTone = 'default' | 'muted' | 'success' | 'warning' | 'error';

export interface OutputLine {
  text: string;
  tone: OutputTone;
}

/** What a command can reveal about a fault. Looking before changing anything is scored. */
export type Evidence = 'pod-events' | 'pod-logs' | 'endpoints' | 'selector' | 'labels' | 'difference';

export interface CommandResult {
  environment: Environment;
  output: OutputLine[];
  exitCode: number;
  /** Tells the UI to open the file editor (`nano`, `vi`) as well as printing output. */
  openEditor?: string;
  /** `clear` was run. */
  clear?: boolean;
  evidence?: Evidence[];
}
