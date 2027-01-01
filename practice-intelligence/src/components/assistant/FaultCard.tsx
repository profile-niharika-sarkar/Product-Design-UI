import { TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge, Disclosure, RichText } from '@/components/ui';
import type { ErrorClass, ErrorGuide } from '@/types';

const classes: Record<ErrorClass, string> = {
  image: 'Image',
  configuration: 'Configuration',
  networking: 'Networking',
  syntax: 'Syntax',
  runtime: 'Runtime',
};

/** Explains what went wrong without giving the answer. `children` are the hints. */
export const FaultCard = ({ guide, children }: { guide: ErrorGuide; children: ReactNode }) => (
  <section aria-label="Current problem" className="grid grid-cols-1 gap-4 rounded-md border border-warning/40 bg-warning/12 p-4 pb-2">
    <div className="grid gap-2">
      <div className="flex items-center gap-2 text-warning-text">
        <TriangleAlert aria-hidden size={16} className="shrink-0" />
        <span className="min-w-0 flex-1 font-mono text-terminal break-words">{guide.message}</span>
        <Badge>{classes[guide.classification]}</Badge>
      </div>
      <h3 className="text-heading">{guide.title}</h3>
    </div>
    <p>
      <RichText>{guide.whyItHappened}</RichText>
    </p>
    <div className="grid gap-1">
      <h4 className="font-semibold">What can cause it</h4>
      <ul className="grid list-disc gap-1 pl-4 marker:text-muted">
        {guide.possibleCauses.map((cause) => (
          <li key={cause}>{cause}</li>
        ))}
      </ul>
    </div>
    {children}
    <Disclosure title="How to tell it’s fixed">
      <ul className="grid list-disc gap-1 pl-4 text-ink marker:text-muted">
        {guide.verification.map((step) => (
          <li key={step}>
            <RichText>{step}</RichText>
          </li>
        ))}
      </ul>
    </Disclosure>
  </section>
);
