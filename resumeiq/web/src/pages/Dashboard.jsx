import { Link } from 'react-router';
import { Briefcase, FileText, History, ScanSearch, Sparkles } from 'lucide-react';
import { APPLICATION_STATUSES } from '@resumeiq/shared';
import { buttonClass, Card, Empty, Loaded, Meter, Notice, PageHeader } from '../components/ui.jsx';
import { StatusSelect } from '../components/StatusSelect.jsx';
import { capitalise, formatDate, timeAgo } from '../lib/format.js';
import { useApi, useTitle } from '../lib/hooks.js';

const Stat = ({ label, value, note }) => (
  <div className="rounded-xl border border-line p-5"><p className="text-sm text-muted">{label}</p><p className="mt-1 text-3xl font-bold tracking-tight">{value}</p><p className="mt-1 text-[13px] text-muted">{note}</p></div>
);
const Row = ({ to, title, detail, right }) => (
  <li><Link to={to} className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 hover:bg-mist"><span className="min-w-0"><span className="block truncate text-sm font-semibold">{title}</span><span className="block truncate text-[13px] text-muted">{detail}</span></span><span className="shrink-0 text-[13px] text-muted">{right}</span></Link></li>
);
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

export default function Dashboard() {
  useTitle('Dashboard');
  const state = useApi('/dashboard');
  const master = useApi('/resume/master');
  return (
    <>
      <PageHeader title="Dashboard" description="Your resumes, scores and applications at a glance."><Link to="/create" className={buttonClass()}><Sparkles size={16} aria-hidden />Create tailored resume</Link></PageHeader>
      {master.data && !master.data.resume && <Notice className="mb-6" title="Start with your master resume" action={<Link to="/master" className={buttonClass('primary', 'sm')}>Add it now</Link>}>Every tailored resume is built from it, so add everything you have done.</Notice>}
      <Loaded state={state}>{({ stats: s, applications, resumes, jobs, versions }) => {
        const applied = Object.entries(s.applicationsByStatus).reduce((n, [k, v]) => (k === 'saved' ? n : n + v), 0);
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Stat label="Resumes generated" value={s.totalResumes} note={plural(s.savedVersions, 'saved version')} />
              <Stat label="Applications" value={s.totalApplications} note={`${applied} submitted`} />
              <Stat label="Average ATS estimate" value={s.averageAtsScore === null ? '–' : `${s.averageAtsScore}%`} note={s.averageAtsScore === null ? 'No scored resumes yet' : 'Across tailored resumes'} />
              <Stat label="Interviews and offers" value={(s.applicationsByStatus.interviewing ?? 0) + (s.applicationsByStatus.offer ?? 0)} note="In progress now" />
            </div>
            <Card title="Recent applications" action={applications.length > 0 && <Link className="text-sm font-semibold underline underline-offset-2" to="/applications">See all</Link>}>
              {applications.length ? (
                <div className="relative -mx-5 overflow-x-auto"><table className="w-full min-w-[760px] text-sm">
                  <thead><tr className="border-b border-line text-left text-[13px] text-muted">{['Company', 'Job title', 'Resume version', 'ATS score', 'Date created', 'Status'].map((h) => <th key={h} className="px-5 pb-2 font-medium">{h}</th>)}</tr></thead>
                  <tbody>{applications.map((a) => (
                    <tr key={a.id} className="border-b border-line last:border-0">
                      <td className="px-5 py-3 font-semibold">{a.company || '–'}</td><td className="px-5 py-3">{a.jobTitle}</td>
                      <td className="px-5 py-3">{a.resumeId ? <Link className="underline underline-offset-2" to={`/resumes/${a.resumeId}`}>{a.resumeName}</Link> : <span className="text-muted">None yet</span>}</td>
                      <td className="px-5 py-3 tabular-nums">{a.atsScore === null ? '–' : `${a.atsScore}%`}</td><td className="px-5 py-3 whitespace-nowrap">{formatDate(a.createdAt)}</td>
                      <td className="px-5 py-3"><StatusSelect application={a} onChanged={state.reload} /></td>
                    </tr>))}</tbody>
                </table></div>
              ) : <Empty icon={Briefcase} title="No applications yet">Create a tailored resume or save a job description, and it will be tracked here.</Empty>}
            </Card>
            <div className="grid gap-6 lg:grid-cols-2">
              <Card title="Recent resume activity">{resumes.length ? <ul>{resumes.map((r) => <Row key={r.id} to={`/resumes/${r.id}`} title={r.name} detail={r.atsScore === null ? r.company : `${r.company ? `${r.company}, ` : ''}${r.atsScore}% estimate`} right={timeAgo(r.updatedAt)} />)}</ul> : <Empty icon={FileText} title="No resumes yet" />}</Card>
              <Card title="Recent job descriptions">{jobs.length ? <ul>{jobs.map((j) => <Row key={j.id} to={`/jobs/${j.id}`} title={j.jobTitle} detail={j.company || 'Company not given'} right={timeAgo(j.createdAt)} />)}</ul> : <Empty icon={ScanSearch} title="No job descriptions yet" />}</Card>
              <Card title="Saved resume versions">{versions.length ? <ul>{versions.map((v) => <Row key={v.id} to={`/resumes/${v.resumeId}?tab=versions`} title={v.resumeName} detail={`Version ${v.number}${v.label ? `: ${v.label}` : ''}`} right={timeAgo(v.createdAt)} />)}</ul> : <Empty icon={History} title="No saved versions yet" />}</Card>
              <Card title="Application tracking">
                {s.totalApplications ? <div className="space-y-3.5">{APPLICATION_STATUSES.map((k) => { const n = s.applicationsByStatus[k] ?? 0; return <Meter key={k} label={capitalise(k)} note={`(${n})`} value={Math.round((n / s.totalApplications) * 100)} />; })}</div> : <Empty icon={Briefcase} title="Nothing to track yet" />}
              </Card>
            </div>
          </div>
        );
      }}</Loaded>
    </>
  );
}
