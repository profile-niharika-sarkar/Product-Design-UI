import { CircleCheck } from 'lucide-react';
import { AssistantMark } from '@/components/assistant/AssistantMark';
import { Composer } from '@/components/assistant/Composer';
import { FaultCard } from '@/components/assistant/FaultCard';
import { HintButton, HintSteps } from '@/components/assistant/HintSteps';
import { Messages } from '@/components/assistant/Messages';
import { CommandLine } from '@/components/assistant/CommandLine';
import { Disclosure } from '@/components/ui';
import { findConcept } from '@/data/skills';
import { useConversation } from '@/hooks/useConversation';
import type { Play } from '@/hooks/usePlayground';
import { pointsSpent } from '@/services/hints';
import { scoring } from '@/services/scoring';
import type { AssistantContext } from '@/types';
import { plural } from '@/utils/dates';

const commands = [
  { command: 'kubectl get pods', does: 'See which pods are running' },
  { command: 'kubectl describe pod <name>', does: 'Read a pod’s events' },
  { command: 'kubectl logs <name>', does: 'Read what the application printed' },
  { command: 'kubectl get endpoints', does: 'See which pods a Service sends traffic to' },
  { command: 'kubectl diff -f .', does: 'Compare your files with the cluster' },
  { command: 'kubectl apply -f <file>', does: 'Send a file to the cluster' },
];

interface AssistantPanelProps {
  /** Where "See why" in the terminal leads. */
  faultId: string;
  play: Play;
  context: AssistantContext;
  conceptIds: string[];
  /** A hint should be offered now. */
  offered: boolean;
  onUse: (command: string) => void;
}

/** Help beside the terminal: the current problem and its hints, reference material, and the conversation. */
export function AssistantPanel({ faultId, play, context, conceptIds, offered, onUse }: AssistantPanelProps) {
  const { fault, past, session } = play;
  const { ask, messages, reply } = useConversation();
  const { nextHint, openedHints } = context;
  const scored = context.scenario !== undefined;

  return (
    <>
      <div className="relative min-h-0 flex-1 overflow-y-auto p-4 short:max-xl:flex-none short:max-xl:overflow-visible md:p-6 xl:p-5">
        <header className="mb-5 flex items-center gap-3">
          <AssistantMark size={36} />
          <div>
            <h2 className="text-heading">Assistant</h2>
            <p className="text-caption text-muted">
              Can see your terminal{play.files.length > 0 && ` and ${plural(play.files.length, 'file')}`}
            </p>
          </div>
        </header>
        <div className="grid grid-cols-1 gap-6">
          {fault ? (
            <FaultCard key={fault.id} id={faultId} guide={fault}>
              <HintSteps
                opened={openedHints}
                next={nextHint}
                spent={scored ? { points: pointsSpent(session.hintsUsed), of: scoring.independence } : undefined}
                offered={offered}
                onOpen={() => play.openHint(fault.id)}
                onDecline={play.declineHint}
                onUse={onUse}
              />
            </FaultCard>
          ) : (
            past.length === 0 && (
              <p className="text-muted">
                When a command shows that something is wrong, I explain what it means and offer hints.{scored && ' Errors and questions never cost points.'}
              </p>
            )
          )}
          {past.length > 0 && (
            <section className="grid gap-2">
              <h3 className="font-semibold">No longer happening</h3>
              <ul className="grid gap-2">
                {past.map((guide) => (
                  <li key={guide.id} className="flex items-start gap-2 text-muted">
                    <CircleCheck aria-hidden size={18} className="mt-px shrink-0 text-success" />
                    {guide.title}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="border-t border-line">
            <Disclosure title="Commands to look around">
              <ul className="-ml-6 grid grid-cols-1 gap-3">
                {commands.map(({ command, does }) => (
                  <li key={command} className="grid grid-cols-1 gap-1 text-ink">
                    <span className="text-caption text-muted">{does}</span>
                    <CommandLine command={command} onUse={onUse} />
                  </li>
                ))}
              </ul>
              <p className="mt-3 -ml-6 text-caption">Choosing one puts it on the command line. It doesn’t run until you press Enter.</p>
            </Disclosure>
            <Disclosure title="Concepts in this task">
              <ul className="-ml-6 flex flex-wrap gap-2">
                {conceptIds.map((id) => {
                  const concept = findConcept(id);
                  return (
                    concept && (
                      <li key={id}>
                        <button
                          type="button"
                          aria-disabled={reply !== null}
                          onClick={() => ask(`Explain ${concept.name.toLowerCase()}`, { kind: 'explain-concept', conceptId: id }, context)}
                          className="tap-target rounded-md border border-control px-3 py-1.5 font-medium text-ink transition-colors hover:border-muted hover:bg-raised"
                        >
                          {concept.name}
                        </button>
                      </li>
                    )
                  );
                })}
              </ul>
            </Disclosure>
          </div>
          {(messages.length > 0 || reply !== null) && (
            <Messages context={context} onUse={onUse} hintAction={fault && nextHint && <HintButton next={nextHint} onOpen={() => play.openHint(fault.id)} />} />
          )}
        </div>
      </div>
      <div className="shrink-0 border-t border-line p-4 md:px-6 xl:px-5">
        <Composer context={context} />
      </div>
    </>
  );
}
