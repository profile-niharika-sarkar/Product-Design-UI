import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Briefcase, Copy, FileText, GitCompare, Pencil, Plus, ScanSearch, Trash2 } from 'lucide-react';
import { APPLICATION_STATUSES, TEMPLATES } from '@resumeiq/shared';
import { api } from '../lib/api.js';
import { capitalise, formatDate, timeAgo } from '../lib/format.js';
import { useAction, useApi, useTitle } from '../lib/hooks.js';
import { StatusSelect } from '../components/StatusSelect.jsx';
import { Button, buttonClass, Card, Empty, Field, IconButton, Input, Loaded, Modal, PageHeader, Select, Tabs, Textarea, useFeedback } from '../components/ui.jsx';

function ApplicationForm({ value, resumes, onClose, onSaved }) {
  const { fail } = useFeedback();
  const [a, setA] = useState({ company: '', jobTitle: '', url: '', status: 'saved', appliedOn: '', notes: '', resumeId: '', ...value });
  const set = (k) => (e) => setA({ ...a, [k]: e.target.value });
  const [save, busy] = useAction(async () => {
    const body = { company: a.company, jobTitle: a.jobTitle, url: a.url, status: a.status, appliedOn: a.appliedOn || null, notes: a.notes, resumeId: a.resumeId || null };
    onSaved(value.id ? await api.patch(`/applications/${value.id}`, body) : await api.post('/applications', body));
  }, fail);
  return (
    <Modal open onClose={onClose} title={value.id ? 'Edit application' : 'Add application'} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="application" busy={busy}>Save</Button></>}>
      <form id="application" className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Job title">{(p) => <Input {...p} required maxLength={200} value={a.jobTitle} onChange={set('jobTitle')} />}</Field>
        <Field label="Company">{(p) => <Input {...p} maxLength={200} value={a.company} onChange={set('company')} />}</Field>
        <Field label="Status">{(p) => <Select {...p} value={a.status} onChange={set('status')}>{APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{capitalise(s)}</option>)}</Select>}</Field>
        <Field label="Date applied" optional>{(p) => <Input {...p} type="date" value={a.appliedOn ?? ''} onChange={set('appliedOn')} />}</Field>
        <Field label="Resume used" optional className="sm:col-span-2">{(p) => <Select {...p} value={a.resumeId ?? ''} onChange={set('resumeId')}><option value="">None</option>{resumes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>}</Field>
        <Field label="Application link" optional className="sm:col-span-2">{(p) => <Input {...p} type="url" maxLength={1000} placeholder="https://" value={a.url} onChange={set('url')} />}</Field>
        <Field label="Notes" optional className="sm:col-span-2">{(p) => <Textarea {...p} rows={4} maxLength={4000} value={a.notes} onChange={set('notes')} />}</Field>
      </form>
    </Modal>
  );
}

const Table = ({ heads, children }) => (
  <div className="relative overflow-x-auto rounded-xl border border-line"><table className="w-full min-w-[820px] text-sm"><thead><tr className="border-b border-line bg-mist text-left text-[13px]">{heads.map((h, i) => <th key={h || i} className="px-4 py-2.5 font-semibold">{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead><tbody className="*:border-b *:border-line *:last:border-0">{children}</tbody></table></div>
);
const td = 'px-4 py-3';
const u = 'font-semibold underline underline-offset-2';

export default function Applications() {
  useTitle('Saved Applications');
  const { toast, fail, confirm } = useFeedback();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'applications';
  const apps = useApi('/applications');
  const resumes = useApi('/resumes');
  const jobs = useApi('/jobs');
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('');
  const [picked, setPicked] = useState([]);
  const [renaming, setRenaming] = useState(null);
  const reloadAll = () => { apps.reload(); resumes.reload(); jobs.reload(); };

  const [remove] = useAction(async (path, title, body) => { if (!await confirm({ title, body, action: 'Delete' })) return; await api.del(path); setPicked([]); reloadAll(); toast('Deleted.'); }, fail);
  const [duplicate, duplicating] = useAction(async (r) => { await api.post(`/resume/${r.id}/duplicate`); resumes.reload(); toast('Copy created.'); }, fail);
  const [rename, savingName] = useAction(async () => {
    const { revision } = await api.get(`/resume/${renaming.id}`);
    await api.put(`/resume/${renaming.id}`, { revision, name: renaming.name });
    setRenaming(null);
    reloadAll();
  }, fail);

  return (
    <>
      <PageHeader title="Saved Applications" description="Every job you are tracking, and the resume you made for it."><Button icon={Plus} onClick={() => setEditing({})}>Add application</Button></PageHeader>
      <Tabs label="Saved items" value={tab} onChange={(t) => setParams({ tab: t })} tabs={[{ id: 'applications', label: 'Applications', count: apps.data?.applications.length }, { id: 'resumes', label: 'Resumes', count: resumes.data?.resumes.length }, { id: 'jobs', label: 'Job descriptions', count: jobs.data?.jobs.length }]} />
      <div className="pt-5">
        {tab === 'applications' && <Loaded state={apps}>{({ applications }) => {
          const list = applications.filter((a) => !filter || a.status === filter);
          return applications.length ? <>
            <Select aria-label="Filter by status" className="mb-4 w-52!" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All statuses</option>{APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{capitalise(s)} ({applications.filter((a) => a.status === s).length})</option>)}</Select>
            {list.length ? <Table heads={['Company', 'Job title', 'Resume', 'ATS score', 'Created', 'Applied', 'Status', '']}>{list.map((a) => (
              <tr key={a.id}>
                <td className={`${td} font-semibold`}>{a.company || '–'}</td>
                <td className={td}>{a.url ? <a className="underline underline-offset-2" href={a.url} target="_blank" rel="noopener noreferrer">{a.jobTitle}</a> : a.jobTitle}{a.notes && <p className="max-w-64 truncate text-[13px] text-muted" title={a.notes}>{a.notes}</p>}</td>
                <td className={td}>{a.resumeId ? <Link className={u} to={`/resumes/${a.resumeId}`}>{a.resumeName}</Link> : a.jobDescriptionId ? <Link className="text-muted underline underline-offset-2" to={`/create?job=${a.jobDescriptionId}`}>Create one</Link> : '–'}</td>
                <td className={`${td} tabular-nums`}>{a.atsScore === null ? '–' : `${a.atsScore}%`}</td><td className={`${td} whitespace-nowrap`}>{formatDate(a.createdAt)}</td><td className={`${td} whitespace-nowrap`}>{a.appliedOn ? formatDate(`${a.appliedOn}T00:00`) : '–'}</td>
                <td className={td}><StatusSelect application={a} onChanged={apps.reload} /></td>
                <td className={`${td} whitespace-nowrap`}><IconButton icon={Pencil} label="Edit application" onClick={() => setEditing(a)} /><IconButton icon={Trash2} label="Delete application" danger onClick={() => remove(`/applications/${a.id}`, 'Delete this application?', 'The resume and job description are kept.')} /></td>
              </tr>))}</Table> : <Card><Empty title="No applications with this status" /></Card>}
          </> : <Card><Empty icon={Briefcase} title="No applications yet" action={<Link className={buttonClass()} to="/create">Create tailored resume</Link>}>Saving a tailored resume or a job description adds it here.</Empty></Card>;
        }}</Loaded>}

        {tab === 'resumes' && <Loaded state={resumes}>{({ resumes: list }) => (list.length ? <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            {picked.length === 2 ? <Link className={buttonClass('secondary')} to={`/compare?a=resume:${picked[0]}&b=resume:${picked[1]}`}><GitCompare size={16} aria-hidden />Compare selected</Link> : <Button variant="secondary" icon={GitCompare} disabled>Compare selected</Button>}
            <span className="text-sm text-muted">{picked.length === 2 ? 'Two resumes selected.' : 'Select two resumes to compare them.'}</span>
          </div>
          <Table heads={['Select', 'Resume', 'Target', 'Template', 'ATS score', 'Created', 'Last modified', '']}>{list.map((r) => (
            <tr key={r.id}>
              <td className={td}><input type="checkbox" className="size-4 accent-granite" aria-label={`Select ${r.name}`} checked={picked.includes(r.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, r.id].slice(-2) : picked.filter((x) => x !== r.id))} /></td>
              <td className={td}><Link className={u} to={`/resumes/${r.id}`}>{r.name}</Link></td><td className={td}>{[r.targetTitle, r.targetCompany].filter(Boolean).join(' at ')}</td><td className={td}>{TEMPLATES[r.template].name}</td>
              <td className={`${td} tabular-nums`}>{r.atsScore === null ? '–' : `${r.atsScore}%`}</td><td className={`${td} whitespace-nowrap`}>{formatDate(r.createdAt)}</td><td className={`${td} whitespace-nowrap`}>{timeAgo(r.updatedAt)}</td>
              <td className={`${td} whitespace-nowrap`}><IconButton icon={Pencil} label="Rename" onClick={() => setRenaming({ id: r.id, name: r.name })} /><IconButton icon={Copy} label="Duplicate" disabled={duplicating} onClick={() => duplicate(r)} /><IconButton icon={Trash2} label="Delete resume" danger onClick={() => remove(`/resume/${r.id}`, 'Delete this resume?', 'The resume, all its versions and its exported files will be deleted. This cannot be undone.')} /></td>
            </tr>))}</Table>
        </> : <Card><Empty icon={FileText} title="No resumes yet" action={<Link className={buttonClass()} to="/create">Create tailored resume</Link>} /></Card>)}</Loaded>}

        {tab === 'jobs' && <Loaded state={jobs}>{({ jobs: list }) => (list.length ? <Table heads={['Job title', 'Company', 'Seniority', 'Saved', '']}>{list.map((j) => (
          <tr key={j.id}><td className={td}><Link className={u} to={`/jobs/${j.id}`}>{j.jobTitle}</Link></td><td className={td}>{j.company || '–'}</td><td className={td}>{j.analysis?.seniority || '–'}</td><td className={`${td} whitespace-nowrap`}>{formatDate(j.createdAt)}</td>
            <td className={`${td} whitespace-nowrap`}><Link className={buttonClass('secondary', 'sm')} to={`/create?job=${j.id}`}>Create resume</Link> <IconButton icon={Trash2} label="Delete job description" danger onClick={() => remove(`/jobs/${j.id}`, 'Delete this job description?', 'Resumes and applications made for it are kept.')} /></td></tr>))}</Table>
          : <Card><Empty icon={ScanSearch} title="No job descriptions yet" action={<Link className={buttonClass()} to="/jobs">Analyze a job</Link>} /></Card>)}</Loaded>}
      </div>
      {editing && <ApplicationForm value={editing} resumes={resumes.data?.resumes ?? []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); apps.reload(); }} />}
      <Modal open={Boolean(renaming)} onClose={() => setRenaming(null)} title="Rename resume" footer={<Button type="submit" form="rename" busy={savingName}>Save name</Button>}>
        {renaming && <form id="rename" onSubmit={(e) => { e.preventDefault(); rename(); }}><Field label="Resume name">{(p) => <Input {...p} required maxLength={200} value={renaming.name} onChange={(e) => setRenaming({ ...renaming, name: e.target.value })} />}</Field></form>}
      </Modal>
    </>
  );
}
