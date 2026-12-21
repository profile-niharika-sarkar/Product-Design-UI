import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ExternalLink, Save, ScanSearch, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatDate } from '../lib/format.js';
import { useAction, useApi, useTitle } from '../lib/hooks.js';
import { AnalysisCards, emptyJob, JobForm, jobPayload } from '../components/Job.jsx';
import { Button, buttonClass, Card, Empty, Loaded, Loading, PageHeader, useFeedback } from '../components/ui.jsx';

function NewJob() {
  const { toast, fail } = useFeedback();
  const navigate = useNavigate();
  const history = useApi('/jobs');
  const [job, setJob] = useState(emptyJob);
  const [result, setResult] = useState(null);
  const [analyse, busy] = useAction(async () => { setResult(null); setResult(await api.post('/job/analyze', jobPayload(job))); }, fail);
  const [save, saving] = useAction(async () => {
    const r = await api.post('/jobs', { ...jobPayload(job), analysis: result.analysis });
    toast('Saved to your job descriptions and application tracking.');
    navigate(`/jobs/${r.id}`);
  }, fail);
  const change = (j) => { setJob(j); if (j.description !== job.description) setResult(null); };
  return (
    <>
      <PageHeader title="JD Analyzer" description="See what a job really asks for, and how your profile measures up." />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Card><JobForm job={job} onChange={change} onSubmit={analyse} busy={busy} submitIcon={ScanSearch} submitLabel="Analyze job" /></Card>
        <Card title="Saved job descriptions">
          <Loaded state={history}>{({ jobs }) => (jobs.length
            ? <ul className="max-h-[32rem] overflow-y-auto">{jobs.map((j) => <li key={j.id}><Link to={`/jobs/${j.id}`} className="-mx-2 block rounded-lg px-2 py-2 hover:bg-mist"><span className="block truncate text-sm font-semibold">{j.jobTitle}</span><span className="block truncate text-[13px] text-muted">{[j.company, formatDate(j.createdAt)].filter(Boolean).join(', ')}</span></Link></li>)}</ul>
            : <Empty title="Nothing saved yet" />)}</Loaded>
        </Card>
      </div>
      {busy && <Loading label="Analyzing the job description" />}
      {result && (
        <div className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Analysis</h2>
            <div className="flex flex-wrap gap-2"><Button variant="secondary" icon={Save} busy={saving} onClick={save}>Save job</Button><Button icon={Sparkles} onClick={() => navigate('/create', { state: { job, analysis: result.analysis, match: result.match } })}>Create tailored resume</Button></div>
          </div>
          <AnalysisCards analysis={result.analysis} match={result.match} />
        </div>
      )}
    </>
  );
}

function SavedJob({ id }) {
  const { fail, confirm, toast } = useFeedback();
  const navigate = useNavigate();
  const state = useApi(`/jobs/${id}`);
  const [analyse, busy] = useAction(async () => {
    const job = jobPayload(state.data);
    const r = await api.post('/job/analyze', job);
    await api.put(`/jobs/${id}`, { ...job, analysis: r.analysis });
    state.setData((d) => ({ ...d, analysis: r.analysis, match: r.match }));
  }, fail);
  const [remove, removing] = useAction(async () => {
    if (!await confirm({ title: 'Delete this job description?', body: 'Resumes and applications made for it are kept.', action: 'Delete' })) return;
    await api.del(`/jobs/${id}`);
    toast('Job description deleted.');
    navigate('/jobs');
  }, fail);
  return (
    <Loaded state={state}>{(j) => (
      <>
        <PageHeader title={j.jobTitle} description={[j.company, `saved ${formatDate(j.createdAt)}`].filter(Boolean).join(', ')}>
          {j.url && <a className={buttonClass('secondary')} href={j.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} aria-hidden />Open posting</a>}
          <Button variant="secondary" icon={Trash2} busy={removing} onClick={remove}>Delete</Button>
          <Link className={buttonClass()} to={`/create?job=${id}`}><Sparkles size={16} aria-hidden />Create tailored resume</Link>
        </PageHeader>
        {busy ? <Loading label="Analyzing the job description" /> : j.analysis ? <AnalysisCards analysis={j.analysis} match={j.match} /> : <Card><Empty icon={ScanSearch} title="Not analyzed yet" action={<Button onClick={analyse}>Analyze job</Button>} /></Card>}
        <details className="mt-4 rounded-xl border border-line"><summary className="p-5 font-bold">Full description</summary><p className="max-w-prose px-5 pb-5 text-sm leading-relaxed whitespace-pre-wrap">{j.description}</p></details>
        <p className="mt-6"><Link className="text-sm font-semibold underline underline-offset-2" to="/jobs">Analyze another job</Link></p>
      </>
    )}</Loaded>
  );
}

export default function JobAnalyzer() {
  useTitle('JD Analyzer');
  const { id } = useParams();
  return id ? <SavedJob key={id} id={id} /> : <NewJob />;
}
