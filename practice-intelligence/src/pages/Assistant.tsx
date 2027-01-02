import { ArrowRight, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { AssistantMark } from '@/components/assistant/AssistantMark';
import { Composer } from '@/components/assistant/Composer';
import { Messages } from '@/components/assistant/Messages';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert, Button, ButtonLink, Card, ConfirmDialog, RichText } from '@/components/ui';
import { starterQuestions } from '@/data/assistantTopics';
import { briefings } from '@/data/briefings';
import { findChallenge } from '@/data/challenges';
import { findScenario } from '@/data/scenarios';
import { useConversation } from '@/hooks/useConversation';
import { useLearner } from '@/hooks/useStore';
import { buildContext } from '@/services/assistant/context';
import { plural } from '@/utils/dates';

/** The conversation from the playground, with room to read. */
export default function Assistant() {
  const { activeSession } = useLearner();
  const { messages, reply, ask, clear } = useConversation();
  const [clearing, setClearing] = useState(false);
  const challenge = findChallenge(activeSession?.challengeId);
  const scenario = findScenario(activeSession?.challengeId);
  const criteria = challenge && briefings[challenge.id]?.criteria;
  const context =
    activeSession && challenge && scenario && criteria
      ? buildContext({ title: challenge.title, session: activeSession, scenario, challenge: { scenario: challenge.scenario, criteria } })
      : undefined;
  const empty = messages.length === 0;

  return (
    <>
      <PageHeader
        title="AI Assistant"
        art="assistant"
        description="Ask about a concept, a command or the challenge you have open. Questions never cost points."
        actions={
          !empty && (
            <Button variant="ghost" icon={Trash2} onClick={() => setClearing(true)}>
              Clear conversation
            </Button>
          )
        }
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <aside aria-label="What the assistant can see" className="lg:sticky lg:top-24 lg:order-2">
          {context && challenge ? (
            <Card
              title={challenge.title}
              description="The assistant can see this challenge."
              footer={
                <ButtonLink to={`/challenges/${challenge.id}/play`} state={{ panel: 'assistant' }}>
                  {context.fault ? 'Resume and see hints' : 'Resume challenge'}
                </ButtonLink>
              }
            >
              {context.fault && <Alert tone="warning" title={context.fault.title} />}
              <p className="text-muted">
                {context.incompleteTasks.length === 0 ? 'Everything on the checklist works.' : `${plural(context.incompleteTasks.length, 'check')} left to pass.`}
              </p>
            </Card>
          ) : (
            <Card title="No challenge open" footer={<ButtonLink to="/challenges?playable=1">See playable challenges</ButtonLink>}>
              <p className="text-muted">While you work on one, the assistant can see its terminal, so it can explain the error in front of you.</p>
            </Card>
          )}
        </aside>
        <section aria-label="Chat" className="reveal relative rounded-lg border border-line bg-card">
          <div className="min-h-64 p-4 md:p-6">
            {empty && reply === null ? (
              <div className="grid grid-cols-1 gap-6">
                <div className="flex items-center gap-4">
                  <AssistantMark size={56} />
                  <div>
                    <h2 className="text-heading">What would you like to understand?</h2>
                    <p className="text-muted">
                      {context?.fault ? 'I can see the problem on your screen.' : context ? 'I can see the challenge you have open.' : 'Start with one of these, or ask your own.'}
                    </p>
                  </div>
                </div>
                <ul className="grid gap-3 md:grid-cols-2">
                  {starterQuestions.map((text) => (
                    <li key={text} className="grid">
                      <button
                        type="button"
                        onClick={() => ask(text.replaceAll('`', ''), { kind: 'question', text }, context)}
                        className="flex min-h-16 items-center justify-between gap-4 rounded-md border border-line bg-canvas/60 px-4 py-3 text-left font-medium transition-colors hover:border-ai hover:bg-ai/8 pressable"
                      >
                        <span>
                          <RichText>{text}</RichText>
                        </span>
                        <ArrowRight aria-hidden size={16} className="go shrink-0 text-ai-text" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="[&_[role=log]>div]:scroll-mt-24">
                <Messages
                  context={context}
                  startAtLatest
                  hintAction={
                    context?.fault &&
                    challenge && (
                      <ButtonLink to={`/challenges/${challenge.id}/play`} state={{ panel: 'assistant' }} size="sm" className="justify-self-start">
                        Go to the hints
                      </ButtonLink>
                    )
                  }
                />
              </div>
            )}
          </div>
          <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] rounded-b-lg border-t border-line bg-card p-4 md:bottom-0 md:px-6 short:static">
            <Composer context={context} />
          </div>
        </section>
      </div>
      <ConfirmDialog
        open={clearing}
        onClose={() => setClearing(false)}
        onConfirm={clear}
        title="Clear the conversation?"
        confirmLabel="Clear conversation"
        cancelLabel="Keep it"
        destructive
      >
        It is removed here and in the playground. Your progress and the hints you opened stay.
      </ConfirmDialog>
    </>
  );
}
