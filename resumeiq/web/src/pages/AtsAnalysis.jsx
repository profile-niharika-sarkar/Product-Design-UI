import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Download, Gauge, PenLine, RefreshCw } from 'lucide-react';
import { api, exportDocument } from '../lib/api.js';
import { formatDate, timeAgo } from '../lib/format.js';
import { useAction, useApi, useTitle } from '../lib/hooks.js';
import AtsResult from '../components/Ats.jsx';
import { Button, buttonClass, Card, Empty, Field, Loaded, Loading, Notice, PageHeader, Select, useFeedback } from '../components/ui.jsx';

function Analysis({ id }) {
  const { fail } = useFeedback();
  const [result, setResult] = useState(null);
  const history = useApi(`/resume/${id}/analyses`);
  const [run, busy] = useAction(async () => { setResult(await api.post('/resume/ats-score', { resumeId: id })); history.reload(); }, fail);
  const [download, downloading] = useAction((f) => exportDocument(f, { source: 'ats', resumeId: id }), fail);
  if (!result) {
    return busy ? <Loading label="Scoring" /> : (
      <Card><Empty icon={Gauge} title="Compare this resume with its job description" action={<Button icon={Gauge} onClick={run}>Run analysis</Button>}>Scoring runs on our server with fixed rules. It does not use your AI allowance.</Empty>
        {history.data?.analyses.length > 0 && <p className="text-center text-sm text-muted">Last analyzed {timeAgo(history.data.analyses[0].createdAt)}: {history.data.analyses[0].score}%</p>}</Card>
    );
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" icon={RefreshCw} busy={busy} onClick={run}>Run again</Button>
        <Button variant="secondary" icon={Download} busy={downloading} onClick={() => download('pdf')}>Report as PDF</Button>
        <Button variant="secondary" icon={Download} busy={downloading} onClick={() => download('docx')}>Report as DOCX</Button>
        <Link className={buttonClass()} to={`/resumes/${id}`}><PenLine size={16} aria-hidden />Edit resume</Link>
      </div>
      {result.factCheck.length > 0 && <Notice tone="warn" title="Different from your master resume"><ul className="list-disc pl-5">{result.factCheck.map((f) => <li key={f}>{f}</li>)}</ul></Notice>}
      <AtsResult ats={result.ats} />
      {history.data?.analyses.length > 1 && <Card title="Previous analyses"><ul className="space-y-1 text-sm">{history.data.analyses.map((a) => <li key={a.id} className="flex max-w-xs justify-between"><span>{formatDate(a.createdAt)}, {new Date(a.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><b className="tabular-nums">{a.score}%</b></li>)}</ul></Card>}
    </div>
  );
}

export default function AtsAnalysis() {
  useTitle('ATS Analysis');
  const state = useApi('/resumes');
  const [params, setParams] = useSearchParams();
  const id = params.get('resume');
  const first = state.data?.resumes[0]?.id;
  useEffect(() => { if (!id && first) setParams({ resume: first }, { replace: true }); }, [id, first]);
  return (
    <>
      <PageHeader title="ATS Analysis" description="An estimate of how well a resume covers the job it was written for." />
      <Loaded state={state}>{({ resumes }) => (resumes.length ? (
        <>
          <Field label="Resume" className="mb-6 max-w-lg">{(p) => <Select {...p} value={id ?? ''} onChange={(e) => setParams({ resume: e.target.value })}>{resumes.map((r) => <option key={r.id} value={r.id}>{r.name}{r.atsScore !== null ? ` (${r.atsScore}%)` : ''}</option>)}</Select>}</Field>
          {id && <Analysis key={id} id={id} />}
        </>
      ) : <Card><Empty icon={Gauge} title="No resumes to analyze yet" action={<Link className={buttonClass()} to="/create">Create tailored resume</Link>} /></Card>)}</Loaded>
    </>
  );
}
