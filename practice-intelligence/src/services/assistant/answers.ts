import { comparisons, conceptTopics, glossary, howTos, routine, statuses } from '@/data/assistantTopics';
import { allLessons, lessonPath } from '@/data/paths';
import { findConcept } from '@/data/skills';
import type { AssistantContext, AssistantIntent, AssistantRequest } from '@/types';
import { explainCommand, isKnownCommand } from './commands';

const plain = (text: string) => text.toLowerCase().replaceAll('’', "'").replace(/\s+/g, ' ').trim();

/** The length of the longest alias found in the question, so that "readiness probe" beats "probe". */
const strength = (question: string, aliases: string[]) =>
  Math.max(0, ...aliases.filter((alias) => new RegExp(`\\b${alias}(s|es)?\\b`).test(question)).map((alias) => alias.length));

const best = <T extends { aliases: string[] }>(question: string, topics: T[]): { topic: T; strength: number } | undefined =>
  topics
    .map((topic) => ({ topic, strength: strength(question, topic.aliases) }))
    .filter((found) => found.strength > 0)
    .toSorted((a, b) => b.strength - a.strength)[0];

const conceptList = Object.entries(conceptTopics).map(([id, { aliases }]) => ({ id, aliases }));

const wantsAnswer =
  /\bhints?\b|\b(give|tell|show) me (the |an? )?(answer|solution|fix)|what('s| is) the (answer|solution|fix)\b|(fix|solve|do) (it|this) for me|just (fix|solve) (it|this)|\bi('m| am) (so |really |totally |completely )?stuck\b|\bi give up\b/;
const asksAboutWork =
  /what('s| is) (wrong|happening|going on|the (problem|error|issue))|what does (this|that|the) (error|output|message)|what (should|do|can) i (do|try|check|run)|what('s)? next|next step|where (do|should) i (start|look)|\bwhy\b.*\b(it|this|that|my)\b|(isn't|not|doesn't|won't) (work|start|run)|\b(debug|troubleshoot)/;
const smallTalk = /^(hi|hello|hey|thanks|thank you|thx|cheers|ok|okay|great|cool|nice)( there| a lot| so much)?[!. ]*$/;
const wantsMore = /\b(example|more|again|simpler|simply|how do i see|show me)\b/;

/** Whether a question is really a request for help with the answer, which hints are for. */
export const asksForHint = (question: string) => wantsAnswer.test(plain(question));

export function explainConcept(id: string): string | undefined {
  const concept = findConcept(id);
  if (!concept) return undefined;
  const taught = allLessons.find(({ lesson }) => lesson.conceptIds[0] === id) ?? allLessons.find(({ lesson }) => lesson.conceptIds.includes(id));
  return [
    `**${concept.name}**\n${concept.explanation}`,
    `To see it for yourself:\n\n\`\`\`bash\n${conceptTopics[id]!.command}\n\`\`\``,
    taught && `The lesson [${taught.lesson.title}](${lessonPath(taught.module.id, taught.lesson.id)}) goes further.`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

const points = (cost: number) => (cost > 0 ? ` It costs ${cost} ${cost === 1 ? 'point' : 'points'}.` : '');

/** Explains a fault without pointing at its cause. That is what hints are for. */
function analyse({ fault, nextHint, openedHints }: AssistantContext): string | undefined {
  if (!fault) return undefined;
  return [
    `**${fault.title}**`,
    fault.seen && `You can see it in the output of \`${fault.seen.command}\`:\n\n\`\`\`\n${fault.seen.line}\n\`\`\``,
    fault.whyItHappened,
    `It usually comes down to one of these:\n\n${fault.possibleCauses.map((cause) => `- ${cause}`).join('\n')}`,
    openedHints.length === 3
      ? 'You have opened all three hints, and the last one has the fix.'
      : nextHint && 'Which of these could you rule out with one command? If you’d like a pointer, open a hint.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

function nextStep(context: AssistantContext | undefined): string {
  if (!context) return `Work from the outside in:\n\n${routine}\n\nIf you open a challenge, I can see its terminal and be more specific.`;
  const problem = analyse(context);
  if (problem) return problem;

  const last = context.recentCommands.at(-1);
  if (last?.failed) {
    const message = last.output.split('\n').find((line) => line.trim());
    return [
      `Your last command, \`${last.command}\`, didn’t work${message ? `:\n\n\`\`\`\n${message}\n\`\`\`` : '.'}`,
      'I don’t have a written guide for this one. Read the message first, since it often names the word or the file it stopped at. If that doesn’t help, go through the usual routine:',
      routine,
    ].join('\n\n');
  }
  if (!last) return 'Start by looking at what you have:\n\n```bash\nls\nkubectl get all\n```\n\nThe first shows your files, the second what is running already.';
  const [task] = context.incompleteTasks;
  if (!task) return context.scenario ? 'Everything on the checklist works. Press Validate to get your score.' : 'Nothing looks broken. Try one of the ideas in the Ideas panel.';
  return `I don’t see a problem in what you’ve run so far. Next on the checklist: ${task.label}.\n\nThis shows whether it’s done:\n\n\`\`\`bash\n${task.verifyWith}\n\`\`\``;
}

function aboutHints(context: AssistantContext | undefined): string {
  if (!context) return 'I give hints while you work on a challenge, because they depend on the problem in front of you. Open one, and ask again when something goes wrong.\n\n[See playable challenges](/challenges?playable=1)';
  const { fault, nextHint } = context;
  if (!fault) return `Hints appear once a command shows that something is wrong, and that hasn’t happened yet.\n\n${nextStep(context)}`;
  if (!nextHint) return `You have all three hints for “${fault.title}”. The last one has the fix. Put it in place yourself, then check the result.`;
  const offers = {
    1: 'I won’t start with the answer, because finding it is the part you’ll remember. There are three hints: where to look, what to compare, and the fix.\n\nThe first one is ready.',
    2: 'You know where to look. The second hint says what to compare.',
    3: 'The third hint is the full solution. After it, you still make the change yourself.',
  };
  return `${offers[nextHint.level]}${points(nextHint.cost)}${nextHint.locked ? '\n\nTry one command with the last hint first. If you’d rather not, you can open it anyway.' : ''}`;
}

/** Finds a command in a question, in `backticks` or written out. */
function commandIn(text: string): string | undefined {
  const quoted = /`([^`]+)`/.exec(text)?.[1]?.trim();
  if (quoted && isKnownCommand(quoted)) return quoted;
  const written = /\bkubectl +[a-z].*/i.exec(text)?.[0].replace(/[?.! ]+$/, '').replace(/ +(do|does|mean|means|work|works|for)$/i, '');
  if (written) return written;
  const subject = /^(?:what does|what is|explain)(?: the)? ([a-z]+)(?: command)?(?: do| mean)?\??$/i.exec(text.trim())?.[1]?.toLowerCase();
  if (!subject) return undefined;
  const verb = `kubectl ${subject}`;
  if (isKnownCommand(subject)) return subject === 'kubectl' ? undefined : subject;
  return explainCommand(verb).includes('I don’t have') ? undefined : verb;
}

/** What the question before this one was about, for "give me an example". */
function previousConcept(messages: AssistantRequest['messages']): string | undefined {
  const earlier = messages.filter((message) => message.role === 'learner').at(-2)?.intent;
  if (earlier?.kind === 'explain-concept') return earlier.conceptId;
  return earlier?.kind === 'question' ? best(plain(earlier.text), conceptList)?.topic.id : undefined;
}

const unknown = (context: AssistantContext | undefined) =>
  `I don’t have an answer to that, and I won’t guess. I can explain:\n\n- Kubernetes concepts, such as pods, Services and rollouts\n- what a command does, if you paste it here\n- pod states and common errors${context ? '\n- what’s going on in your terminal' : ''}\n\nFor example, ask “${context ? 'What should I check next?' : 'What is a Deployment?'}”`;

function answerQuestion(text: string, { messages, context }: AssistantRequest): string {
  const question = plain(text);
  if (smallTalk.test(question)) return context ? 'Happy to help. Ask about a concept, a command, or what you see in the terminal.' : 'Happy to help. Ask about a concept, a command or an error.';

  if (/\bdifference|\bvs\b|versus|compare|\bor\b|instead of/.test(question)) {
    const pair = comparisons.find(({ between }) => between.every((aliases) => strength(question, aliases) > 0));
    if (pair) return pair.text;
  }
  if (asksForHint(text)) return aboutHints(context);

  const command = commandIn(text);
  if (command) return explainCommand(command);

  const status = best(question, statuses);
  if (status) {
    // The fault in front of them gets the specific explanation, which leaves the pointers to the hints.
    const current = context?.fault && strength(plain(context.fault.message), status.topic.aliases) > 0;
    return (current && analyse(context)) || status.topic.text;
  }
  if (asksAboutWork.test(question)) return nextStep(context);

  const howTo = /\bhow (do|can|to|would|should)\b|\bcan i\b|^(scale|restart|roll|delete|update|edit)\b/.test(question) && howTos.find(({ match }) => match.test(question));
  if (howTo) return howTo.text;

  const term = best(question, glossary);
  const concept = best(question, conceptList);
  if (term && term.strength >= (concept?.strength ?? 0)) return term.topic.text;
  if (concept) return explainConcept(concept.topic.id)!;

  const earlier = wantsMore.test(question) ? previousConcept(messages) : undefined;
  return (earlier && explainConcept(earlier)) || unknown(context);
}

/** The mock's whole reply. Every sentence was written in advance. */
export function answer(request: AssistantRequest): string {
  const { intent, context } = request;
  switch (intent.kind) {
    case 'explain-concept':
      return explainConcept(intent.conceptId) ?? unknown(context);
    case 'explain-command':
      return explainCommand(intent.command);
    case 'analyse-error':
    case 'next-step':
      return nextStep(context);
    case 'question':
      return answerQuestion(intent.text, request);
  }
}

interface Suggestion {
  /** Short, for the button. */
  label: string;
  /** What appears in the conversation. */
  text: string;
  intent: AssistantIntent;
}

/** What to offer as one-tap questions about the work in progress, most useful first. */
export function suggestions(context: AssistantContext, asked: AssistantIntent | undefined): Suggestion[] {
  const last = context.recentCommands.at(-1)?.command;
  const all: Suggestion[] = [
    context.fault
      ? { label: 'Explain error', text: 'What does this error mean?', intent: { kind: 'analyse-error' } }
      : { label: 'What next?', text: 'What should I check next?', intent: { kind: 'next-step' } },
  ];
  if (last && isKnownCommand(last)) all.push({ label: 'Explain last command', text: `Explain \`${last}\``, intent: { kind: 'explain-command', command: last } });
  return all.filter(({ intent }) => JSON.stringify(intent) !== JSON.stringify(asked));
}
