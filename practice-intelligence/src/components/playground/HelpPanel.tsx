import { CircleCheck, CornerDownLeft, TriangleAlert } from 'lucide-react';
import { Badge, Disclosure, RichText } from '@/components/ui';
import { findConcept } from '@/data/skills';
import type { Play } from '@/hooks/usePlayground';
import type { ErrorClass, ErrorGuide } from '@/types';

const classes: Record<ErrorClass, string> = {
  image: 'Image',
  configuration: 'Configuration',
  networking: 'Networking',
  syntax: 'Syntax',
  runtime: 'Runtime',
};

const commands = [
  { command: 'kubectl get pods', does: 'See which pods are running' },
  { command: 'kubectl describe pod ', does: 'Read a pod’s events. Add its name' },
  { command: 'kubectl logs ', does: 'Read what the application printed. Add a pod name' },
  { command: 'kubectl get endpoints', does: 'See which pods a Service sends traffic to' },
  { command: 'kubectl diff -f .', does: 'Compare your files with the cluster' },
  { command: 'kubectl apply -f ', does: 'Send a file to the cluster. Add its name' },
];

function Fault({ guide }: { guide: ErrorGuide }) {
  return (
    <section aria-label="Current problem" className="grid gap-4 rounded-md border border-warning/40 bg-warning/12 p-4">
      <div className="grid gap-2">
        <div className="flex items-center gap-2 text-warning-text">
          <TriangleAlert aria-hidden size={16} className="shrink-0" />
          <span className="min-w-0 flex-1 font-mono text-terminal break-words">{guide.message}</span>
          <Badge>{classes[guide.classification]}</Badge>
        </div>
        <h3 className="text-heading">{guide.title}</h3>
      </div>
      <div className="grid gap-1">
        <h4 className="font-semibold">Why this happens</h4>
        <p>
          <RichText>{guide.whyItHappened}</RichText>
        </p>
      </div>
      <div className="grid gap-1">
        <h4 className="font-semibold">What can cause it</h4>
        <ul className="grid list-disc gap-1 pl-4 marker:text-muted">
          {guide.possibleCauses.map((cause) => (
            <li key={cause}>{cause}</li>
          ))}
        </ul>
      </div>
      <div className="grid gap-1">
        <h4 className="font-semibold">How to tell it’s fixed</h4>
        <ul className="grid list-disc gap-1 pl-4 marker:text-muted">
          {guide.verification.map((step) => (
            <li key={step}>
              <RichText>{step}</RichText>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-caption text-muted">Reading this is free. Step-by-step hints and questions arrive in phase 6.</p>
    </section>
  );
}

/** Explains what went wrong, without giving the answer, and keeps reference material close. */
export function HelpPanel({ play, conceptIds, onUse }: { play: Play; conceptIds: string[]; onUse: (command: string) => void }) {
  const { fault, past } = play;
  return (
    <div className="grid gap-6">
      {fault ? (
        <Fault key={fault.id} guide={fault} />
      ) : (
        past.length === 0 && (
          <p className="text-muted">When a command shows that something is wrong, this panel explains what it means. Errors never cost points.</p>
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
      <section className="grid gap-2">
        <h3 className="font-semibold">Commands to look around</h3>
        <ul className="-mx-2 grid gap-1">
          {commands.map(({ command, does }) => (
            <li key={command}>
              <button
                type="button"
                onClick={() => onUse(command)}
                className="group flex w-full items-center gap-2 rounded-md px-2 py-2 text-left transition-colors hover:bg-raised"
              >
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="font-mono text-terminal">{command.trim()}</span>
                  <span className="text-caption text-muted">{does}</span>
                </span>
                <CornerDownLeft aria-hidden size={14} className="shrink-0 text-muted" />
              </button>
            </li>
          ))}
        </ul>
        <p className="text-caption text-muted">Choosing one puts it on the command line. It doesn’t run until you press Enter.</p>
      </section>
      <section>
        <h3 className="font-semibold">Concepts</h3>
        {conceptIds.map((id) => {
          const concept = findConcept(id);
          return (
            concept && (
              <Disclosure key={id} title={concept.name}>
                <RichText>{concept.explanation}</RichText>
              </Disclosure>
            )
          );
        })}
      </section>
    </div>
  );
}
