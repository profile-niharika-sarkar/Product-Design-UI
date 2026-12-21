import { APPLICATION_STATUSES } from '@resumeiq/shared';
import { api } from '../lib/api.js';
import { capitalise } from '../lib/format.js';
import { useAction } from '../lib/hooks.js';
import { Select, useFeedback } from './ui.jsx';

export function StatusSelect({ application, onChanged }) {
  const { fail } = useFeedback();
  const [save, busy] = useAction(async (status) => {
    const today = new Date();
    const local = new Date(today - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    onChanged(await api.patch(`/applications/${application.id}`, { status, ...(status === 'applied' && !application.appliedOn && { appliedOn: local }) }));
  }, fail);
  return <Select aria-label={`Status of ${application.jobTitle}`} className="h-9! w-36!" value={application.status} disabled={busy} onChange={(e) => save(e.target.value)}>{APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{capitalise(s)}</option>)}</Select>;
}
