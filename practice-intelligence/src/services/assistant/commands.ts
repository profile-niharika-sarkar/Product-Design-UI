import { kubectlGuide, optionGuide, shellGuide } from '@/data/commandGuide';

const split = (line: string) => line.match(/(?:'[^']*'|"[^"]*"|\S)+/g) ?? [];
const joins: Record<string, string> = {
  '|': 'passes the output to the next command',
  '&&': 'runs the next command only if this one worked',
  '||': 'runs the next command only if this one failed',
  ';': 'runs the next command either way',
};

const tool = (word: string | undefined) => (word === 'k' ? 'kubectl' : word);
const own = <T>(record: Record<string, T>, key: string): T | undefined => (Object.hasOwn(record, key) ? record[key] : undefined);

/** Whether a line starts with something that can be explained. */
export const isKnownCommand = (line: string) => {
  const name = tool(split(line)[0]);
  return name === 'kubectl' || (name !== undefined && own(shellGuide, name) !== undefined);
};

function explainOne(words: string[]): string {
  const name = tool(words[0])!;
  const code = `\`${words.join(' ')}\``;
  const rest = words.slice(1).filter((word) => !word.startsWith('-'));
  const isKubectl = name === 'kubectl';
  const guide = isKubectl ? (own(kubectlGuide, `${rest[0]} ${rest[1]}`) ?? own(kubectlGuide, rest[0] ?? '')) : own(shellGuide, name);
  if (!guide) {
    return isKubectl && rest.length === 0
      ? `${code}: needs a verb after it, such as \`get\`, \`describe\` or \`apply\`.`
      : `${code}: I don’t have an explanation for this one. On a real machine, try \`${isKubectl ? `kubectl ${rest[0]} --help` : `man ${name}`}\`.`;
  }

  const scope = own(optionGuide, isKubectl ? rest[0]! : name) ?? {};
  const options: string[] = [];
  const afterDashes = words.indexOf('--');
  words.forEach((word, index) => {
    if (!word.startsWith('-') || word === '--' || (afterDashes >= 0 && index > afterDashes)) return;
    const [flag = word, ...value] = word.split('=');
    const option = own(scope, flag) ?? (isKubectl ? own(optionGuide.any!, flag) : undefined);
    if (!option) return void options.push(`- \`${word}\`: an option I don’t have a note on`);
    const written = option.takesValue && value.length === 0 && words[index + 1] ? `${word} ${words[index + 1]}` : word;
    options.push(`- \`${written}\`: ${option.does}`);
  });

  const effect = { reads: 'It only reads, so it is always safe to run.', changes: isKubectl ? 'It changes the cluster.' : 'It changes your files.' };
  return [
    `${code}\n${guide.does}`,
    options.join('\n'),
    [guide.tip, guide.effect && effect[guide.effect], guide.missing && 'It isn’t available in this simulation.'].filter(Boolean).join(' '),
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** Explains a whole line, part by part if it joins several commands. */
export function explainCommand(line: string): string {
  const parts: { words: string[]; join?: string }[] = [{ words: [] }];
  for (const word of split(line)) {
    if (own(joins, word)) {
      parts.at(-1)!.join = word;
      parts.push({ words: [] });
    } else parts.at(-1)!.words.push(word);
  }
  return parts
    .filter(({ words }) => words.length > 0)
    .map(({ words, join }) => [explainOne(words), join && `Then \`${join}\` ${joins[join]}.`].filter(Boolean).join('\n\n'))
    .join('\n\n');
}
