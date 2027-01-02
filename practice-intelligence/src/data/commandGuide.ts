/** What commands and their options do, for "Explain this command". */

interface CommandGuide {
  does: string;
  /** When to reach for it, or what to look at in the result. */
  tip?: string;
  /** `changes` the cluster or a file, or only `reads`. Left out where it depends. */
  effect?: 'reads' | 'changes';
  /** A real command that the simulation leaves out. */
  missing?: boolean;
}

/** Keyed by verb, or by verb and subcommand. The longest match wins. */
export const kubectlGuide: Record<string, CommandGuide> = {
  get: { does: 'Lists resources, one line for each, with their current state.', tip: 'Usually the first command to run. It shows that something is wrong, but rarely why.', effect: 'reads' },
  describe: { does: 'Shows everything the cluster knows about a resource, ending with its recent events.', tip: 'Read it from the bottom. The events say what Kubernetes tried, and what happened.', effect: 'reads' },
  logs: { does: 'Prints what the application inside a pod has written.', tip: 'Only useful once a container has started. Before that there is nothing to print.', effect: 'reads' },
  apply: { does: 'Makes the cluster match a file: creates what is missing and changes what differs.', tip: 'It answers `created`, `configured` or `unchanged`. That only means the request was accepted, so check the pods afterwards.', effect: 'changes' },
  diff: { does: 'Compares a file with what is running, and shows what `apply` would change.', tip: 'No output means they already match.', effect: 'reads' },
  delete: { does: 'Removes a resource.', tip: 'A pod that belongs to a Deployment is replaced straight away. To remove it for good, delete the Deployment.', effect: 'changes' },
  scale: { does: 'Changes how many copies a Deployment runs.', tip: 'It changes the cluster but not your file, so the next `apply` would undo it unless you update the file too.', effect: 'changes' },
  'set image': { does: 'Changes the image a container uses, which starts a rollout.', tip: 'Quick in an emergency. Put the same change in the manifest, or the next `apply` undoes it.', effect: 'changes' },
  'set env': { does: 'Adds, changes or removes environment variables, which starts a rollout.', tip: 'A name followed by a minus sign, such as `DEBUG-`, removes it.', effect: 'changes' },
  set: { does: 'Changes one part of a resource, such as its image or environment.', effect: 'changes' },
  'rollout status': { does: 'Follows a rollout and returns when it has finished or failed.', tip: 'Useful in scripts, because it fails if the rollout does.', effect: 'reads' },
  'rollout history': { does: 'Lists the earlier versions of a Deployment that you can go back to.', effect: 'reads' },
  'rollout undo': { does: 'Goes back to an earlier version of a Deployment.', tip: 'The fastest way to restore service. Repair the manifest afterwards.', effect: 'changes' },
  'rollout restart': { does: 'Replaces every pod of a Deployment with a new one.', tip: 'Often used so that pods read changed settings.', effect: 'changes' },
  rollout: { does: 'Manages the releases of a Deployment: `status`, `history`, `undo` and `restart`.' },
  create: { does: 'Creates a resource, and fails if it already exists.', tip: '`apply` is usually better, because you can run it again after changing the file.', effect: 'changes' },
  run: { does: 'Starts a single pod from an image.', tip: 'Good for a quick test. Nothing replaces the pod if it dies, so use a Deployment for anything that should last.', effect: 'changes' },
  exec: { does: 'Runs a command inside a running container.', tip: 'With `-it` and `sh` you get a shell in it.', missing: true },
  'port-forward': { does: 'Connects a port on your computer to a pod or Service.', tip: 'Handy for trying something that isn’t exposed.', effect: 'reads', missing: true },
  edit: { does: 'Opens a live resource in an editor and applies what you save.', tip: 'The change never reaches your files, so it is easily lost.', effect: 'changes', missing: true },
  expose: { does: 'Creates a Service in front of an existing Deployment or pod.', effect: 'changes', missing: true },
  explain: { does: 'Shows the documentation for a field, such as `deployment.spec.replicas`.', effect: 'reads', missing: true },
  top: { does: 'Shows how much CPU and memory nodes or pods are using.', effect: 'reads', missing: true },
};

export const shellGuide: Record<string, CommandGuide> = {
  ls: { does: 'Lists the files in a folder.', effect: 'reads' },
  cat: { does: 'Prints a file.', effect: 'reads' },
  nano: { does: 'Opens a file in an editor.', tip: 'Saving changes the file, not the cluster. Apply it afterwards.' },
  vi: { does: 'Opens a file in an editor.', tip: 'Here it opens the same simple editor as `nano`.' },
  vim: { does: 'Opens a file in an editor.', tip: 'Here it opens the same simple editor as `nano`.' },
  grep: { does: 'Keeps only the lines that contain some text.', effect: 'reads' },
  head: { does: 'Keeps the first lines.', effect: 'reads' },
  tail: { does: 'Keeps the last lines.', effect: 'reads' },
  sort: { does: 'Puts lines in order.', effect: 'reads' },
  wc: { does: 'Counts lines, words and characters.', effect: 'reads' },
  sed: { does: 'Changes text by a pattern. `s/old/new/` replaces the first “old” on each line with “new”.', tip: 'With `-i` it changes the file itself. Without it, it only prints the result.' },
  curl: { does: 'Sends a web request and prints the answer.', tip: 'Inside the cluster you can use the name of a Service as the address. It is the quickest proof that traffic gets through.', effect: 'reads' },
  cp: { does: 'Copies a file.', effect: 'changes' },
  mv: { does: 'Moves or renames a file.', effect: 'changes' },
  rm: { does: 'Deletes a file.', tip: 'There is no bin to get it back from. Here, Reset brings back the original files.', effect: 'changes' },
  echo: { does: 'Prints text. With `>` it writes the text to a file instead.' },
  touch: { does: 'Creates an empty file if it doesn’t exist.', effect: 'changes' },
  pwd: { does: 'Prints the folder you are in.', effect: 'reads' },
  history: { does: 'Lists the commands you have run.', effect: 'reads' },
  clear: { does: 'Empties the screen. Nothing else changes.' },
};

interface OptionGuide {
  does: string;
  /** The next word belongs to it. */
  takesValue?: boolean;
}

/** An option can mean different things: `-f` is a file for `apply` and "follow" for `logs`. */
export const optionGuide: Record<string, Record<string, OptionGuide>> = {
  any: {
    '-n': { does: 'looks in this namespace', takesValue: true },
    '--namespace': { does: 'looks in this namespace', takesValue: true },
    '-A': { does: 'looks in every namespace' },
    '--all-namespaces': { does: 'looks in every namespace' },
    '-l': { does: 'only what has these labels', takesValue: true },
    '--selector': { does: 'only what has these labels', takesValue: true },
    '-o': { does: 'the output format. `wide` adds columns, `yaml` shows the whole resource', takesValue: true },
    '--output': { does: 'the output format. `wide` adds columns, `yaml` shows the whole resource', takesValue: true },
    '-f': { does: 'the file to read. A `.` means every file in this folder', takesValue: true },
    '--filename': { does: 'the file to read', takesValue: true },
    '--image': { does: 'the image to run', takesValue: true },
    '--replicas': { does: 'how many copies to run', takesValue: true },
    '--port': { does: 'the port the container listens on', takesValue: true },
    '--show-labels': { does: 'adds a column with each one’s labels' },
    '-w': { does: 'keeps watching and prints changes' },
    '--watch': { does: 'keeps watching and prints changes' },
    '--to-revision': { does: 'the version to go back to', takesValue: true },
    '--all': { does: 'every one of that kind' },
  },
  logs: {
    '-f': { does: 'keeps following new lines' },
    '--follow': { does: 'keeps following new lines' },
    '-p': { does: 'the container that ran before this one, which is the one that crashed' },
    '--previous': { does: 'the container that ran before this one, which is the one that crashed' },
    '--tail': { does: 'only this many of the last lines', takesValue: true },
    '-c': { does: 'which container, if the pod has several', takesValue: true },
  },
  exec: { '-it': { does: 'lets you type into it, as in a normal terminal' } },
  grep: { '-i': { does: 'ignores capital letters' }, '-v': { does: 'keeps the lines that don’t match' }, '-n': { does: 'adds line numbers' }, '-c': { does: 'only counts the lines' } },
  cat: { '-n': { does: 'adds line numbers' } },
  ls: { '-l': { does: 'shows details' }, '-a': { does: 'includes hidden files' }, '-la': { does: 'shows details, and hidden files' } },
  sed: { '-i': { does: 'changes the file itself' } },
  head: { '-n': { does: 'how many lines', takesValue: true } },
  tail: { '-n': { does: 'how many lines', takesValue: true } },
  wc: { '-l': { does: 'counts only lines' } },
};
