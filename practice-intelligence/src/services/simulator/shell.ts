import type { CommandResult, Environment, Evidence, OutputLine } from '@/types';
import { advance, endpointsOf, isReady } from './cluster';
import { lines, note } from './format';
import { readFile } from './manifest';
import { listensOn } from './images';
import { kubectl, type Outcome } from './kubectl';

type Token = { text: string; quoted: boolean };

/** Splits a line into words the way a shell does, or explains why it can't. */
function tokenise(line: string): Token[] | { error: string } {
  const tokens: Token[] = [];
  let current = '';
  let open = false;
  let quoted = false;
  let quote: string | null = null;
  const push = () => {
    if (open) tokens.push({ text: current, quoted });
    current = '';
    open = quoted = false;
  };
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]!;
    if (quote) {
      if (char === quote) quote = null;
      else if (char === '\\' && quote === '"' && '"\\$'.includes(line[index + 1] ?? ' ')) current += line[(index += 1)];
      else current += char;
    } else if (char === '"' || char === "'") {
      quote = char;
      open = quoted = true;
    } else if (char === '\\') {
      current += line[(index += 1)] ?? '';
      open = true;
    } else if (/\s/.test(char)) push();
    else if (char === '#' && !open) break;
    else if ('|;&<>'.includes(char)) {
      push();
      const double = line[index + 1] === char && '|&>'.includes(char);
      tokens.push({ text: double ? char + char : char, quoted: false });
      if (double) index += 1;
    } else {
      current += char;
      open = true;
    }
  }
  if (quote) return { error: `bash: unexpected EOF while looking for matching \`${quote}'` };
  push();
  return tokens;
}

const ok = (environment: Environment, output: OutputLine[] = []): Outcome => ({ environment, output, exitCode: 0 });
const fail = (environment: Environment, text: string, exitCode = 1): Outcome => ({ environment, output: lines(text, 'error'), exitCode });

interface Context {
  history: string[];
  /** Output of the command before a pipe. */
  input?: OutputLine[];
}

type Extra = Pick<CommandResult, 'openEditor' | 'clear'>;
type Command = (environment: Environment, args: string[], context: Context) => Outcome & Extra;

const fileName = (path: string) => path.replace(/^(\.\/|~\/|\/home\/learner\/)/, '');

/** Reads named files, or the piped input when none are named. */
function read(name: string, environment: Environment, files: string[], input?: OutputLine[]): { output: OutputLine[]; error?: string } {
  if (files.length === 0) return input ? { output: input } : { output: [], error: `${name}: name a file, or pipe something into it` };
  const missing = files.find((file) => readFile(environment, fileName(file)) === undefined);
  if (missing) return { output: [], error: `${name}: ${missing}: No such file or directory` };
  return { output: files.flatMap((file) => lines(readFile(environment, fileName(file))!.replace(/\n$/, ''))) };
}

const isFlag = (arg: string) => /^-./.test(arg);

const editor: Command = (environment, args) => {
  const file = args.find((arg) => !isFlag(arg));
  if (!file) return fail(environment, 'Name the file to edit, for example: nano deployment.yaml');
  const name = fileName(file);
  if (name.includes('/')) return fail(environment, `${file}: this simulation has a single folder`);
  return { ...ok(environment), openEditor: name };
};

const commands: Record<string, Command> = {
  kubectl: (environment, args) => kubectl(environment, args),
  k: (environment, args) => kubectl(environment, args),

  ls: (environment, args) => {
    const long = args.some((arg) => isFlag(arg) && arg.includes('l'));
    const target = args.find((arg) => !isFlag(arg));
    const names = Object.keys(environment.files).sort();
    if (target && !['.', '~', './', '~/'].includes(target)) {
      const name = fileName(target);
      const pattern = new RegExp(`^${name.replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*')}$`);
      const found = names.filter((item) => pattern.test(item));
      return found.length ? ok(environment, lines(found.join('  '))) : fail(environment, `ls: cannot access '${target}': No such file or directory`, 2);
    }
    if (names.length === 0) return ok(environment);
    if (!long) return ok(environment, lines(names.join('  ')));
    return ok(environment, lines(names.map((name) => `-rw-r--r-- 1 learner learner ${String(environment.files[name]!.length).padStart(5)} ${name}`).join('\n')));
  },

  cat: (environment, args, { input }) => {
    const { output, error } = read('cat', environment, args.filter((arg) => !isFlag(arg)), input);
    if (error) return fail(environment, error);
    return ok(environment, args.includes('-n') ? output.map((line, index) => ({ ...line, text: `${String(index + 1).padStart(6)}  ${line.text}` })) : output);
  },

  pwd: (environment) => ok(environment, lines('/home/learner')),
  whoami: (environment) => ok(environment, lines('learner')),
  cd: (environment, [target]) =>
    !target || ['~', '.', './', '/home/learner'].includes(target) ? ok(environment) : fail(environment, `bash: cd: ${target}: No such file or directory`),
  echo: (environment, args) => ok(environment, lines(args.join(' '))),
  true: (environment) => ok(environment),

  touch: (environment, args) => ok({ ...environment, files: { ...Object.fromEntries(args.map((file) => [fileName(file), ''])), ...environment.files } }),
  cp: (environment, [from, to]) => {
    if (!from || !to) return fail(environment, 'cp: missing file operand');
    const text = readFile(environment, fileName(from));
    if (text === undefined) return fail(environment, `cp: cannot stat '${from}': No such file or directory`);
    return ok({ ...environment, files: { ...environment.files, [fileName(to)]: text } });
  },
  mv: (environment, [from, to]) => {
    if (!from || !to) return fail(environment, 'mv: missing file operand');
    const { [fileName(from)]: text, ...files } = environment.files;
    if (text === undefined) return fail(environment, `mv: cannot stat '${from}': No such file or directory`);
    return ok({ ...environment, files: { ...files, [fileName(to)]: text } });
  },
  rm: (environment, args) => {
    const names = args.filter((arg) => !isFlag(arg));
    if (names.length === 0) return fail(environment, 'rm: missing operand');
    const missing = names.find((name) => readFile(environment, fileName(name)) === undefined);
    if (missing) return fail(environment, `rm: cannot remove '${missing}': No such file or directory`);
    const gone = names.map(fileName);
    return ok({ ...environment, files: Object.fromEntries(Object.entries(environment.files).filter(([name]) => !gone.includes(name))) });
  },

  grep: (environment, args, { input }) => {
    const flags = args.filter(isFlag).join('');
    if (/[^-ivnErF]/.test(flags)) return { ...fail(environment, `grep: this simulation supports -i, -v, -n, -E and -F`, 2) };
    const [pattern, ...files] = args.filter((arg) => !isFlag(arg));
    if (pattern === undefined) return fail(environment, 'Usage: grep [OPTION]... PATTERNS [FILE]...', 2);
    const { output, error } = read('grep', environment, files, input);
    if (error) return fail(environment, error, 2);
    let test: RegExp;
    try {
      test = new RegExp(flags.includes('F') ? pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : pattern.replaceAll('\\|', '|'), flags.includes('i') ? 'i' : '');
    } catch {
      return fail(environment, `grep: invalid pattern: ${pattern}`, 2);
    }
    const found = output
      .map((line, index) => (flags.includes('n') ? { ...line, match: line.text, text: `${index + 1}:${line.text}` } : { ...line, match: line.text }))
      .filter((line) => test.test(line.match) !== flags.includes('v'))
      .map(({ text, tone }) => ({ text, tone }));
    return { environment, output: found, exitCode: found.length ? 0 : 1 };
  },

  head: (environment, args, { input }) => slice('head', environment, args, input),
  tail: (environment, args, { input }) => slice('tail', environment, args, input),
  less: (environment, args, context) => commands.cat!(environment, args, context),
  more: (environment, args, context) => commands.cat!(environment, args, context),
  sort: (environment, args, { input }) => {
    const { output, error } = read('sort', environment, args.filter((arg) => !isFlag(arg)), input);
    return error ? fail(environment, error) : ok(environment, output.toSorted((a, b) => a.text.localeCompare(b.text)));
  },
  wc: (environment, args, { input }) => {
    if (!args.includes('-l')) return fail(environment, 'wc: this simulation supports wc -l');
    const { output, error } = read('wc', environment, args.filter((arg) => !isFlag(arg)), input);
    return error ? fail(environment, error) : ok(environment, lines(String(output.length)));
  },

  sed: (environment, args) => {
    const inPlace = args.some((arg) => /^-i/.test(arg));
    const [script, ...files] = args.filter((arg) => !isFlag(arg));
    const separator = script?.[1];
    const parts = script?.startsWith('s') && separator ? script.slice(2).split(separator) : [];
    if (parts.length !== 3 || !/^[gi]*$/.test(parts[2]!)) return { ...fail(environment, "This simulation supports sed in the form: sed -i 's/old/new/' FILE"), exitCode: 1 };
    const { error } = read('sed', environment, files);
    if (error) return fail(environment, error.replace('sed: ', 'sed: can\'t read '), 2);
    let pattern: RegExp;
    try {
      pattern = new RegExp(parts[0]!, parts[2]);
    } catch {
      return fail(environment, `sed: -e expression #1: invalid pattern: ${parts[0]}`);
    }
    const replacement = parts[1]!.replaceAll('$', '$$$$').replace(/\\(\d)/g, '$$$1');
    const edited = Object.fromEntries(
      files.map((file) => [fileName(file), readFile(environment, fileName(file))!.split('\n').map((line) => line.replace(pattern, replacement)).join('\n')]),
    );
    if (inPlace) return ok({ ...environment, files: { ...environment.files, ...edited } });
    return ok(environment, lines(Object.values(edited).join('\n').replace(/\n$/, '')));
  },

  nano: editor,
  vi: editor,
  vim: editor,

  curl: (environment, args) => {
    const headOnly = args.some((arg) => /^-\w*I/.test(arg));
    const values = args.filter((arg, index) => !isFlag(arg) && !['-m', '--max-time', '--connect-timeout', '-o', '-w'].includes(args[index - 1] ?? ''));
    const [url] = values;
    if (!url) return fail(environment, "curl: try 'curl http://SERVICE-NAME'", 2);
    const match = /^(?:http:\/\/)?([^/:]+)(?::(\d+))?(?:\/.*)?$/.exec(url);
    if (!match) return fail(environment, /^https:/.test(url) ? `curl: (7) Failed to connect to ${url.slice(8)} port 443: Connection refused` : `curl: (3) URL rejected: ${url}`, 7);
    const host = match[1]!;
    const port = Number(match[2] ?? 80);
    const { services, pods } = environment.cluster;
    const service = services.find((item) => [item.name, `${item.name}.default`, `${item.name}.default.svc`, `${item.name}.default.svc.cluster.local`, item.clusterIp].includes(host));
    const pod = pods.find((item) => item.ip === host && isReady(item, environment.clock));
    if (!service && !pod && !/^10\.\d+\.\d+\.\d+$/.test(host)) return fail(environment, `curl: (6) Could not resolve host: ${host}`, 6);

    const target = service && service.port === port ? endpointsOf(service, environment).find((item) => listensOn(item.template) === service.targetPort) : pod && listensOn(pod.template) === port ? pod : undefined;
    // Asking a Service that has nowhere to send the request is a look at its endpoints.
    const evidence: Evidence[] = service ? ['endpoints'] : [];
    if (!target) return { ...fail(environment, `curl: (7) Failed to connect to ${host} port ${port} after 2 ms: Could not connect to server`, 7), evidence };
    const nginx = target.template.image.includes('nginx');
    const headers = `HTTP/1.1 200 OK\nServer: ${nginx ? 'nginx' : 'checkout'}\nContent-Type: ${nginx ? 'text/html' : 'application/json'}`;
    const body = nginx ? '<!DOCTYPE html>\n<html>\n<head>\n<title>Welcome to nginx!</title>\n</head>\n<body>\n<h1>Welcome to nginx!</h1>\n</body>\n</html>' : '{"service":"checkout","status":"ok"}';
    return ok(environment, lines(headOnly ? headers : body));
  },

  history: (environment, _args, { history }) => ok(environment, lines(history.map((line, index) => `${String(index + 1).padStart(5)}  ${line}`).join('\n'))),
  clear: (environment) => ({ ...ok(environment), clear: true }),
  help: (environment) =>
    ok(
      environment,
      lines(
        [
          'This is a simulation. These commands work here:',
          '',
          '  Look       kubectl get, describe, logs, diff',
          '  Change     kubectl apply -f FILE, scale, set image, set env, delete, run, create deployment',
          '  Releases   kubectl rollout status, history, undo, restart',
          '  Files      ls, cat FILE, nano FILE, sed -i, cp, mv, rm',
          '  Network    curl SERVICE-NAME',
          '  Terminal   history, clear, and | with grep, head, tail, sort, wc -l',
          '',
          'Up and Down recall earlier commands. Ctrl+C clears the line.',
        ].join('\n'),
      ),
    ),
};

function slice(name: 'head' | 'tail', environment: Environment, args: string[], input?: OutputLine[]): Outcome {
  const at = args.indexOf('-n');
  const inline = args.map((arg) => /^-n?(\d+)$/.exec(arg)?.[1]).find(Boolean);
  const count = Number(at >= 0 ? args[at + 1] : (inline ?? 10));
  const files = args.filter((arg, index) => !isFlag(arg) && index !== (at >= 0 ? at + 1 : -1));
  if (!Number.isInteger(count)) return fail(environment, `${name}: invalid number of lines`);
  const { output, error } = read(name, environment, files, input);
  return error ? fail(environment, error) : ok(environment, name === 'head' ? output.slice(0, count) : count === 0 ? [] : output.slice(-count));
}

const realTools = ['docker', 'helm', 'git', 'ssh', 'sudo', 'apt', 'apt-get', 'ping', 'dig', 'nslookup', 'wget', 'python', 'python3', 'node', 'npm', 'systemctl', 'ps', 'top', 'awk', 'find', 'chmod', 'chown', 'mkdir', 'exit', 'man', 'watch', 'env', 'export', 'jq', 'xargs', 'tee', 'code', 'emacs', 'terraform', 'aws', 'gcloud', 'minikube', 'kind', 'date', 'sleep', 'telnet', 'nc', 'netstat', 'ip', 'yq', 'bash', 'sh', 'kubectx', 'k9s'];

/** True if the words differ by one letter added, dropped, changed or swapped. */
function isNear(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b || a.length < 4) return false;
  let start = 0;
  while (start < Math.min(a.length, b.length) && a[start] === b[start]) start += 1;
  const [restA, restB] = [a.slice(start), b.slice(start)];
  return restA.slice(1) === restB || restA === restB.slice(1) || restA.slice(1) === restB.slice(1) || (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2));
}

function runOne(environment: Environment, words: string[], context: Context): Outcome & Extra {
  const [name = '', ...args] = words;
  const command = Object.hasOwn(commands, name) ? commands[name] : undefined;
  if (command) return command(environment, args, context);
  if (realTools.includes(name)) return { environment, output: [...lines(`${name} isn't available in this simulation.`, 'error'), ...note('Type help to see what is.')], exitCode: 127 };
  const near = Object.keys(commands).find((item) => isNear(name, item));
  return { environment, output: [...lines(`bash: ${name}: command not found`, 'error'), ...note(near ? `Did you mean ${near}?` : 'Type help to see what works here.')], exitCode: 127 };
}

/** Runs commands joined by pipes, and writes the result to a file if asked to. */
function runPipeline(environment: Environment, tokens: Token[], context: Context): Outcome & Extra {
  const stages: Token[][] = [[]];
  for (const token of tokens) {
    if (token.text === '|' && !token.quoted) stages.push([]);
    else stages.at(-1)!.push(token);
  }
  if (stages.some((stage) => stage.length === 0)) return fail(environment, "bash: syntax error near unexpected token `|'", 2);

  let result: Outcome & Extra = ok(environment);
  const evidence = new Set<Evidence>();
  for (const [index, stage] of stages.entries()) {
    const at = stage.findIndex((token) => !token.quoted && (token.text === '>' || token.text === '>>'));
    const words = (at < 0 ? stage : stage.slice(0, at)).map((token) => token.text);
    const errors = index > 0 ? result.output.filter((line) => line.tone === 'error') : [];
    const input = index > 0 ? result.output.filter((line) => line.tone !== 'error') : undefined;
    result = runOne(result.environment, words, { ...context, input });
    // Errors aren't sent through a pipe, so they still show.
    result = { ...result, output: [...errors, ...result.output] };
    result.evidence?.forEach((item) => evidence.add(item));
    if (at >= 0) {
      const target = stage[at + 1]?.text;
      if (!target) return fail(environment, "bash: syntax error near unexpected token `newline'", 2);
      const name = fileName(target);
      const text = result.output.filter((line) => line.tone !== 'error').map((line) => `${line.text}\n`).join('');
      const before = stage[at]!.text === '>>' ? (readFile(result.environment, name) ?? '') : '';
      result = { ...result, environment: { ...result.environment, files: { ...result.environment.files, [name]: before + text } }, output: result.output.filter((line) => line.tone === 'error') };
    }
  }
  return { ...result, evidence: [...evidence] };
}

/**
 * Runs one line typed into the terminal. Pure: the same environment and line always give the same
 * result, so every behaviour can be tested without a browser.
 */
export function execute(environment: Environment, line: string, history: string[] = []): CommandResult {
  const tokens = tokenise(line);
  if ('error' in tokens) return { environment, output: lines(tokens.error, 'error'), exitCode: 2 };
  const unsupported = tokens.find((token) => !token.quoted && ['&', '<', '<<'].includes(token.text));
  if (unsupported) return { environment, output: lines(`"${unsupported.text}" isn't available in this simulation.`, 'error'), exitCode: 2 };

  // Every line takes a moment, so that ages move on even for someone who types very fast.
  let result: CommandResult = { environment: advance(environment, 1), output: [], exitCode: 0 };
  const evidence = new Set<Evidence>();
  let group: Token[] = [];
  let joiner = ';';
  const flush = (next: string): boolean => {
    const skip = (joiner === '&&' && result.exitCode !== 0) || (joiner === '||' && result.exitCode === 0);
    if (group.length > 0 && !skip) {
      const { output, ...rest } = runPipeline(result.environment, group, { history: [...history, line] });
      result = { ...result, ...rest, output: [...result.output, ...output] };
      rest.evidence?.forEach((item) => evidence.add(item));
    }
    group = [];
    joiner = next;
    return true;
  };
  for (const token of tokens) {
    if (!token.quoted && [';', '&&', '||'].includes(token.text)) flush(token.text);
    else group.push(token);
  }
  flush(';');
  return { ...result, evidence: [...evidence] };
}
