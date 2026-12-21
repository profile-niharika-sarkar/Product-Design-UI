import { AlertTriangle, CheckCircle2, ShieldX } from 'lucide-react';
import { Badge, Button, cx } from './ui.jsx';

const STATUS = {
  ok: [CheckCircle2, 'good', 'Supported by your resume'],
  review: [AlertTriangle, 'warn', 'Please check'],
  blocked: [ShieldX, 'bad', 'Removed'],
};

/** Shows each AI rewrite beside its source. choices[i] === true means the user kept the original. */
export default function ReviewList({ review, choices = {}, onChoose }) {
  return (
    <ul className="space-y-3">
      {review.map((r, i) => {
        const [Icon, tone, label] = STATUS[r.status];
        const keep = choices[i];
        return (
          <li key={i} className="rounded-xl border border-line p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">{r.label}</p>
              <Badge tone={tone}><Icon size={14} aria-hidden />{label}</Badge>
            </div>
            <div className={cx('grid gap-3 text-sm', r.original && 'md:grid-cols-2')}>
              {r.original && <div className={cx('rounded-lg p-3', keep || r.status === 'blocked' ? 'bg-leaf' : 'bg-mist')}><p className="mb-1 text-[13px] font-semibold">Your original{(keep || r.status === 'blocked') && ', in use'}</p>{r.original.split('\n').map((l) => <p key={l} className="mb-1 last:mb-0">{l}</p>)}</div>}
              <div className={cx('rounded-lg p-3', !keep && r.status !== 'blocked' ? 'bg-leaf' : 'bg-mist')}><p className="mb-1 text-[13px] font-semibold">Tailored{!keep && r.status !== 'blocked' && ', in use'}</p><p className={cx(r.status === 'blocked' && 'line-through')}>{r.tailored}</p></div>
            </div>
            {r.issues.length > 0 && <ul className="mt-3 space-y-1 text-sm">{r.issues.map((x) => <li key={x} className={r.status === 'blocked' ? 'text-danger' : 'text-warn'}>{x}</li>)}</ul>}
            {onChoose && r.status !== 'blocked' && r.original && <Button size="sm" variant="secondary" className="mt-3" onClick={() => onChoose(i, !keep)}>{keep ? 'Use tailored wording' : 'Keep my original'}</Button>}
          </li>
        );
      })}
    </ul>
  );
}
