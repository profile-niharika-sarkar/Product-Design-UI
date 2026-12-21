import { AlertTriangle, ArrowRight, Check, Plus, X } from 'lucide-react';
import { Badge, Card, cx, Meter, Notice, ScoreRing } from './ui.jsx';

const Terms = ({ items, tone, icon: Icon, empty }) => (items.length ? (
  <div className="flex flex-wrap gap-1.5">{items.map((t) => <Badge key={t} tone={tone}>{Icon && <Icon size={13} aria-hidden />}{t}</Badge>)}</div>
) : <p className="text-sm text-muted">{empty}</p>);
const ICON = { add: Plus, gap: AlertTriangle, evidence: ArrowRight };

/** compact stacks everything in one column for the editor's side panel. */
export default function AtsResult({ ats, compact }) {
  return (
    <div className="space-y-4">
      <Card title="Estimated compatibility">
        <div className={cx('flex gap-6', compact ? 'flex-col items-center' : 'flex-col items-center md:flex-row md:items-start md:gap-10')}>
          <ScoreRing score={ats.overall} />
          <div className="w-full flex-1 space-y-3.5">{ats.categories.map((c) => <Meter key={c.id} label={c.label} value={c.score} note={`(${c.weight}% of score)`} />)}</div>
        </div>
        <p className="mt-5 border-t border-line pt-4 text-[13px] text-muted">{ats.disclaimer}</p>
      </Card>
      <div className={cx('grid items-start gap-4', !compact && 'lg:grid-cols-2')}>
        <Card title={`Matching keywords (${ats.matchedKeywords.length})`}><Terms items={ats.matchedKeywords} tone="good" icon={Check} empty="No keywords from the job were found." /></Card>
        <Card title={`Missing keywords (${ats.missingKeywords.length})`}><Terms items={ats.missingKeywords} tone="warn" icon={X} empty="Every keyword is covered." /></Card>
        <Card title="Relevant skills"><Terms items={ats.relevantSkills} empty="None of the listed skills match the job." /></Card>
        <Card title="Potential gaps"><Terms items={ats.gaps} tone="warn" empty="Your profile covers every skill the job names." /></Card>
      </div>
      {ats.suggestions.length > 0 && (
        <Card title="Recommendations">
          <ul className="space-y-2.5">{ats.suggestions.map((s) => { const Icon = ICON[s.type]; return <li key={s.text} className="flex gap-2.5 text-sm"><Icon size={16} className={cx('mt-0.5 shrink-0', s.type === 'gap' ? 'text-warn' : 'text-sea')} aria-hidden />{s.text}</li>; })}</ul>
        </Card>
      )}
      {ats.warnings.length > 0
        ? <Card title="Formatting checks"><ul className="space-y-2.5">{ats.warnings.map((w) => <li key={w} className="flex gap-2.5 text-sm"><AlertTriangle size={16} className="mt-0.5 shrink-0 text-warn" aria-hidden />{w}</li>)}</ul></Card>
        : <Notice tone="good">No formatting problems found.</Notice>}
    </div>
  );
}
