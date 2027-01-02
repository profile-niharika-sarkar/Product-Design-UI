import { describe, expect, it } from 'vitest';
import { briefings } from '@/data/briefings';
import { challenges } from '@/data/challenges';
import { findScenario, scenarios } from '@/data/scenarios';
import { sandbox } from '@/data/scenarios/sandbox';
import type { Scenario } from '@/types';
import { createSession } from '../sessions';
import { currentFault, metCriteria, openSession, passTime, resetEnvironment, runLine, saveFile, visibleEntries, type OpenSession } from '../playground';
import { execute } from '.';

/** A learner at the keyboard: types lines, waits, edits files. */
class Player {
  session: OpenSession;
  constructor(readonly scenario: Scenario) {
    this.session = openSession(createSession(scenario.id, '2027-03-10T09:00:00Z'), scenario);
  }
  type(...lines: string[]): string {
    for (const line of lines) this.session = runLine(this.session, this.scenario, line).session;
    return this.session.history.at(-1)!.output.map((item) => item.text).join('\n');
  }
  wait(seconds: number) {
    this.session = passTime(this.session, seconds);
    return this;
  }
  edit(file: string, from: string, to: string) {
    const text = this.session.environment.files[file]!;
    expect(text).toContain(from);
    this.session = saveFile(this.session, file, text.replace(from, to));
  }
  get met() {
    return [...metCriteria(this.session, this.scenario)].sort();
  }
  get fault() {
    return currentFault(this.session, this.scenario)?.id;
  }
  get exit() {
    return this.session.history.at(-1)!.exitCode;
  }
}
const play = (id: string) => new Player(findScenario(id)!);
const lab = () => new Player(sandbox);
const everything = (id: string) => briefings[id]!.criteria.map((item) => item.id).sort();

describe('scenarios', () => {
  it('exist for exactly the playable challenges, with a check for each criterion, none met at the start', () => {
    expect(scenarios.map((item) => item.id).sort()).toEqual(challenges.filter((item) => item.playable).map((item) => item.id).sort());
    for (const scenario of scenarios) {
      expect(Object.keys(scenario.checks).sort()).toEqual(everything(scenario.id));
    }
    expect(play('release-never-live').met).toEqual([]);
  });

  it('have fault guides that never give the answer away outside the hints', () => {
    for (const { title, whyItHappened, possibleCauses } of findScenario('release-never-live')!.errors) {
      expect(JSON.stringify({ title, whyItHappened, possibleCauses })).not.toMatch(/alpnie|alpine|app: web/);
    }
  });
});

describe('the release that never went live', () => {
  it('can be solved by editing the files, meeting each fault in turn', () => {
    const p = play('release-never-live');
    expect(p.type('kubectl apply -f deployment.yaml')).toBe('deployment.apps/web-frontend created');
    expect(p.type('kubectl get pods')).toContain('ContainerCreating');
    p.wait(20);
    expect(p.type('kubectl get pods')).toMatch(/0\/1 +ImagePullBackOff/);
    expect(p.fault).toBe('image-tag');
    expect(p.type('kubectl describe pod web-frontend')).toContain('nginx:1.27-alpnie: not found');
    p.edit('deployment.yaml', 'alpnie', 'alpine');
    p.type('kubectl apply -f deployment.yaml');
    expect(p.type('kubectl rollout status deployment/web-frontend')).toContain('successfully rolled out');
    expect(p.fault).toBeUndefined();

    p.type('kubectl apply -f service.yaml');
    expect(p.met).toEqual(['deployed', 'pods-ready'].concat('files-match').sort());
    expect(p.type('curl web-frontend')).toContain('Failed to connect');
    expect(p.fault).toBe('service-selector');
    expect(p.type('kubectl get endpoints web-frontend')).toMatch(/web-frontend +<none>/);
    p.edit('service.yaml', 'app: web', 'app: web-frontend');
    expect(p.type('kubectl apply -f .')).toBe('deployment.apps/web-frontend unchanged\nservice/web-frontend configured');
    expect(p.type('curl http://web-frontend')).toContain('Welcome to nginx!');
    expect(p.met).toEqual(everything('release-never-live'));
    expect(p.session.evidence).toEqual(expect.arrayContaining(['image-tag:pod-events', 'service-selector:endpoints']));
    expect(p.session.errorsSeen).toEqual(['image-tag', 'service-selector']);
  });

  it('can be solved with sed, fixing both files before applying anything', () => {
    const p = play('release-never-live');
    p.type("sed -i 's/alpnie/alpine/' deployment.yaml", "sed -i 's/app: web$/app: web-frontend/' service.yaml", 'kubectl apply -f deployment.yaml -f service.yaml');
    p.wait(5);
    expect(p.met).toEqual(everything('release-never-live'));
    expect(p.session.errorsSeen).toEqual([]);
  });

  it('can be solved by relabelling the pods instead of changing the Service', () => {
    const p = play('release-never-live');
    p.type("sed -i 's/app: web-frontend/app: web/; s/x/x/' deployment.yaml");
    expect(p.exit).toBe(1); // Several expressions at once aren't supported, and say so.
    p.type("sed -i 's/app: web-frontend/app: web/' deployment.yaml", "sed -i 's/alpnie/alpine/' deployment.yaml", 'kubectl apply -f .');
    p.wait(5);
    expect(p.met).toEqual(everything('release-never-live'));
  });

  it('does not accept a fix made only in the cluster', () => {
    const p = play('release-never-live');
    p.type('kubectl apply -f .', 'kubectl set image deployment/web-frontend web=nginx:1.27-alpine', 'kubectl rollout status deploy/web-frontend');
    expect(p.met).toEqual(['deployed', 'pods-ready']);
    expect(p.type('kubectl diff -f deployment.yaml')).toMatch(/- +image: nginx:1.27-alpine\n\+ +image: nginx:1.27-alpnie/);
    expect(p.exit).toBe(1);
  });

  it('starts again after a reset, keeping what was learned', () => {
    const p = play('release-never-live');
    p.type('kubectl apply -f .').concat();
    p.wait(20).type('kubectl get pods');
    p.session = resetEnvironment(p.session, p.scenario);
    expect(p.type('kubectl get all')).toBe('No resources found in default namespace.');
    expect(p.session).toMatchObject({ resets: 1, errorsSeen: ['image-tag'] });
    expect(visibleEntries(p.session)).toHaveLength(1);
  });
});

describe('the container that keeps restarting', () => {
  it('starts out failing, and is fixed by correcting the setting', () => {
    const p = play('crash-loop');
    expect(p.type('kubectl get pods')).toMatch(/0\/1 +(CrashLoopBackOff|Error) +1\d \(/);
    expect(p.met).toEqual(['files-match']);
    expect(p.fault).toBe('missing-setting');
    expect(p.type('kubectl logs deploy/orders-worker --previous')).toContain('QUEUE_URL is not set');
    p.edit('worker.yaml', 'QUEUE_URI', 'QUEUE_URL');
    p.type('kubectl apply -f worker.yaml', 'kubectl rollout status deployment/orders-worker');
    expect(p.met).toEqual(['files-match', 'pod-ready']);
    p.wait(15);
    expect(p.met).toEqual(everything('crash-loop'));
    expect(p.type('kubectl get pods')).toMatch(/1\/1 +Running +0 /);
    expect(p.session.evidence).toContain('missing-setting:pod-logs');
  });

  it('keeps failing, for a new reason, when the address is wrong', () => {
    const p = play('crash-loop');
    p.type('kubectl set env deployment/orders-worker QUEUE_URL=amqp://nowhere:5672');
    p.wait(40);
    expect(p.type('kubectl logs deploy/orders-worker')).toContain('QUEUE_URL is not set'); // The old pod is still first.
    expect(p.type('kubectl logs -l app=orders-worker --tail=2')).toContain('exiting with code 1');
    expect(p.met).not.toContain('pod-ready');
  });
});

describe('scale up before the sale', () => {
  it('needs the file as well as the cluster, and the original pods untouched', () => {
    const p = play('scale-for-the-sale');
    expect(p.met).toEqual(['files-match', 'uninterrupted']);
    expect(p.type('kubectl scale deployment checkout --replicas=5')).toBe('deployment.apps/checkout scaled');
    p.wait(5);
    expect(p.met).toEqual(['pods-ready', 'scaled', 'uninterrupted']);
    p.edit('checkout.yaml', 'replicas: 2', 'replicas: 5');
    expect(p.met).toEqual(everything('scale-for-the-sale'));
    expect(p.type('kubectl diff -f checkout.yaml')).toBe('');
    expect(p.type('kubectl get pods')).toMatch(/Running +0 +6d/);
  });

  it('notices when the original pods were replaced', () => {
    const p = play('scale-for-the-sale');
    p.type('kubectl rollout restart deployment/checkout');
    p.wait(10);
    expect(p.met).not.toContain('uninterrupted');
  });
});

describe('the cluster', () => {
  it('replaces deleted pods, but not ones started on their own', () => {
    const p = lab();
    const [first] = p.session.environment.cluster.pods;
    p.type(`kubectl delete pod ${first!.name}`);
    expect(p.session.environment.cluster.pods).toHaveLength(2);
    expect(p.type('kubectl get pods')).not.toContain(first!.name);
    p.type('kubectl run hello --image=nginx:1.27-alpine', 'kubectl delete pod hello');
    expect(p.session.environment.cluster.pods).toHaveLength(2);
  });

  it('keeps old pods serving while a broken release fails, and goes back with undo', () => {
    const p = lab();
    p.type('kubectl set image deployment/web nginx=nginx:9.99');
    p.wait(60);
    expect(p.type('kubectl get pods')).toMatch(/Running[\s\S]*ImagePullBackOff|ImagePullBackOff[\s\S]*Running/);
    expect(p.type('curl web')).toContain('Welcome');
    expect(p.type('kubectl rollout status deployment/web')).toContain('exceeded its progress deadline');
    p.type('kubectl rollout undo deployment/web', 'kubectl rollout status deployment/web');
    expect(p.exit).toBe(0);
    expect(p.type('kubectl rollout history deployment/web')).toMatch(/2 +<none>\n3 +<none>$/);
  });

  it('never drops below the promised number of ready pods during an update', () => {
    const p = lab();
    p.type('kubectl scale deploy/web --replicas=4');
    p.wait(5);
    p.type('kubectl set image deployment/web nginx=nginx:1.28-alpine');
    for (let second = 0; second < 30; second += 1) {
      p.wait(1);
      const ready = p.type('kubectl get pods').match(/1\/1/g)?.length ?? 0;
      expect(ready).toBeGreaterThanOrEqual(3);
    }
    expect(p.session.environment.cluster.pods.every((pod) => pod.template.image.endsWith('1.28-alpine'))).toBe(true);
  });
});

describe('manifests', () => {
  const rejected = (from: string, to: string) => {
    const p = lab();
    p.edit('deployment.yaml', from, to);
    const before = p.session.environment.cluster;
    const text = p.type('kubectl apply -f deployment.yaml');
    expect(p.exit).toBe(1);
    expect(p.session.environment.cluster.deployments).toEqual(before.deployments);
    expect(p.fault, text).toBe('manifest');
    return text;
  };
  it('are rejected with the message and line the real tool would give', () => {
    expect(rejected('  replicas: 2', '\treplicas: 2')).toMatch(/error converting YAML to JSON: yaml: line \d+: found character/);
    expect(rejected('metadata:\n  name: web', 'metadata:\n  name: web: x')).toContain('line 4: mapping values are not allowed');
    expect(rejected('replicas: 2', 'replica: 2')).toContain('unknown field "spec.replica"');
    expect(rejected('replicas: 2', 'replicas: "2"')).toContain('cannot unmarshal string');
    expect(rejected('apps/v1', 'v1')).toContain('no matches for kind "Deployment" in version "v1"');
    expect(rejected('      labels:\n        app: web', '      labels:\n        app: shop')).toContain('`selector` does not match template `labels`');
  });

  it('say which valid fields have no effect here', () => {
    const p = lab();
    p.edit('deployment.yaml', '          ports:', '          readinessProbe:\n            httpGet: { path: /, port: 80 }\n          ports:');
    expect(p.type('kubectl apply -f deployment.yaml')).toContain('readinessProbe');
  });
});

describe('the shell', () => {
  const env = sandbox.createEnvironment();
  const text = (line: string) => execute(env, line).output.map((item) => item.text).join('\n');
  const exit = (line: string) => execute(env, line).exitCode;

  it('supports pipes, joins and quoting', () => {
    expect(text('kubectl get pods | grep Running | wc -l')).toBe('2');
    expect(text('grep -n image deployment.yaml')).toMatch(/^19: +image: nginx/);
    expect(text('ls && pwd')).toBe('deployment.yaml  service.yaml\n/home/learner');
    expect(text('kubectl get pod nope && echo no')).not.toContain('\nno');
    expect(text('echo "a | b"')).toBe('a | b');
    expect(execute(env, 'kubectl get deploy web -o yaml > copy.yaml').environment.files['copy.yaml']).toContain('kind: Deployment');
  });

  it('is honest about what it can’t do', () => {
    expect(text('docker ps')).toContain("isn't available in this simulation");
    expect(text('kubectl exec -it web -- sh')).toContain("isn't available in this simulation");
    expect(text('kubeclt get pods')).toContain('Did you mean kubectl?');
    expect(exit('whatever')).toBe(127);
    expect(text('kubectl get pods --frobnicate')).toContain('unknown flag: --frobnicate');
  });

  it('answers like kubectl', () => {
    expect(text('kubectl get po,svc')).toMatch(/^NAME +READY/);
    expect(text('kubectl get widgets')).toBe(`error: the server doesn't have a resource type "widgets"`);
    expect(text('kubectl get pod nope')).toBe('Error from server (NotFound): pods "nope" not found');
    expect(text('kubectl get pods -l app=web -o name')).toMatch(/^pod\/web-.+\npod\/web-.+$/);
    expect(text('kubectl get deploy -o wide')).toContain('nginx:1.27-alpine');
    expect(text('kubectl get pods -n kube-system')).toBe('No resources found in kube-system namespace.');
    expect(text('kubectl apply deployment.yaml')).toContain('Did you mean: kubectl apply -f deployment.yaml');
    expect(text('kubectl logs deploy/web --tail 1')).toContain('start worker processes');
    expect(text('curl nowhere')).toContain('Could not resolve host');
  });

  it('never throws, whatever is typed', () => {
    const words = ['kubectl', 'get', 'pods', '-f', '-o', '--replicas', '=', '|', '>', ';', '&&', "'", 'deploy/', '/', '-', '--', 'describe', 'rollout', 'sed', 's/[/x/', 'constructor', '__proto__', 'toString', 'nano', 'curl', 'http://', 'set', 'image', '-n', 'logs', 'delete', 'all', '--all', 'run', 'create', 'apply', '.', '*', 'grep', '(', 'head', '$(x)'];
    let seed = 7;
    const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let index = 0; index < 4000; index += 1) {
      const line = Array.from({ length: 1 + Math.floor(next() * 7) }, () => words[Math.floor(next() * words.length)]).join(' ');
      expect(() => execute(env, line), line).not.toThrow();
    }
  });
});
