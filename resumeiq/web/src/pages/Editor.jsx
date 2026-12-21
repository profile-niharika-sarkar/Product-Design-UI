import { useDeferredValue, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { AlertTriangle, Check, Copy, Download, Eye, GitCompare, LoaderCircle, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { calculateATSCompatibility, TEMPLATES, templateSectionOrder, validateResumeContent } from '@resumeiq/shared';
import { api, exportDocument } from '../lib/api.js';
import { timeAgo } from '../lib/format.js';
import { useAction, useApi, useAutosave, useTitle } from '../lib/hooks.js';
import AtsResult from '../components/Ats.jsx';
import ResumeForm from '../components/ResumeForm.jsx';
import ResumePreview from '../components/ResumePreview.jsx';
import ReviewList from '../components/ReviewList.jsx';
import { Button, cx, Field, IconButton, Input, Loaded, Loading, Modal, Notice, Select, Tabs, useFeedback } from '../components/ui.jsx';

function SaveStatus({ status, onRetry }) {
  const map = {
    saved: [Check, 'All changes saved'], dirty: [LoaderCircle, 'Unsaved changes'], saving: [LoaderCircle, 'Saving…'],
    error: [AlertTriangle, 'Not saved'], conflict: [AlertTriangle, 'Not saved'],
  };
  const [Icon, label] = map[status.state];
  const bad = status.state === 'error' || status.state === 'conflict';
  return <span role="status" className={cx('inline-flex items-center gap-1.5 text-[13px]', bad ? 'font-semibold text-danger' : 'text-muted')}><Icon size={15} className={cx(status.state === 'saving' && 'animate-spin')} aria-hidden />{label}{status.state === 'error' && <button type="button" className="underline" onClick={onRetry}>Retry</button>}</span>;
}

function Regenerate({ target, resumeId, content, onClose, onAccept }) {
  const { fail } = useFeedback();
  const [request, setRequest] = useState('');
  const [result, setResult] = useState(null);
  const [run, busy] = useAction(async () => setResult(await api.post(`/resume/${resumeId}/regenerate`, { section: target.section, itemId: target.item?.id, request, content })), fail);
  const usable = result?.review.some((r) => r.status !== 'blocked');
  return (
    <Modal open onClose={onClose} title={`Rewrite ${target.section === 'summary' ? 'your summary' : target.item.title || target.item.name || 'this entry'}`} wide={Boolean(result)}
      footer={<><Button variant={result ? 'secondary' : 'primary'} icon={Sparkles} busy={busy} onClick={run}>{result ? 'Try again' : 'Rewrite'}</Button>{result && <Button disabled={!usable || busy} onClick={() => onAccept(result)}>Use this version</Button>}</>}>
      <div className="space-y-4">
        <Field label="What should change?" optional hint="For example: shorter, or lead with API testing.">{(p) => <Input {...p} value={request} maxLength={300} onChange={(e) => setRequest(e.target.value)} />}</Field>
        {result && (result.review.length ? <ReviewList review={result.review} /> : <Notice>The AI had nothing better to suggest.</Notice>)}
        {!result && <p className="text-sm text-muted">The rewrite uses only facts from your master resume. You see it before anything changes.</p>}
      </div>
    </Modal>
  );
}

function Versions({ resumeId, flush, revision, onRestored }) {
  const { toast, fail, confirm } = useFeedback();
  const navigate = useNavigate();
  const state = useApi(`/resume/${resumeId}/versions`);
  const [label, setLabel] = useState('');
  const [create, creating] = useAction(async () => { if (!await flush()) return; await api.post(`/resume/${resumeId}/versions`, { label }); setLabel(''); state.reload(); toast('Version saved.'); }, fail);
  const [restore, restoring] = useAction(async (v) => {
    if (!await confirm({ title: `Restore version ${v.number}?`, body: 'Your current resume is saved as a version first, so you can come back to it.', action: 'Restore', danger: false })) return;
    if (!await flush()) return;
    onRestored(await api.post(`/resume/${resumeId}/restore`, { versionId: v.id, revision: revision() }));
    state.reload();
    toast(`Version ${v.number} restored.`);
  }, fail);
  const [download, downloading] = useAction((v) => exportDocument('pdf', { resumeId, versionId: v.id }), fail);
  return (
    <div className="space-y-4">
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); create(); }}>
        <Field label="Save the current resume as a version" className="flex-1">{(p) => <Input {...p} value={label} maxLength={200} placeholder="Name, such as Shorter summary" onChange={(e) => setLabel(e.target.value)} />}</Field>
        <Button type="submit" busy={creating}>Save version</Button>
      </form>
      <Loaded state={state}>{({ versions }) => <ul className="divide-y divide-line rounded-xl border border-line">{versions.map((v) => (
        <li key={v.id} className="flex items-center gap-2 px-4 py-3">
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">Version {v.number}{v.label && `: ${v.label}`}</p><p className="text-[13px] text-muted">{[timeAgo(v.createdAt), v.atsScore !== null && `${v.atsScore}% estimate`, TEMPLATES[v.template].name].filter(Boolean).join(', ')}</p></div>
          <IconButton icon={GitCompare} label="Compare with current" onClick={async () => { if (await flush()) navigate(`/compare?a=version:${v.id}&b=resume:${resumeId}`); }} />
          <IconButton icon={Download} label="Download PDF" disabled={downloading} onClick={() => download(v)} />
          <IconButton icon={RotateCcw} label="Restore" disabled={restoring} onClick={() => restore(v)} />
        </li>))}</ul>}</Loaded>
    </div>
  );
}

function PdfPreview({ url, onClose }) {
  return <Modal open onClose={onClose} title="PDF preview" wide>{url ? <iframe title="PDF preview" src={url} className="h-[72dvh] w-full rounded-lg border border-line" /> : <Loading label="Preparing the PDF" />}</Modal>;
}

function EditorView({ initial, master }) {
  const { toast, fail, confirm } = useFeedback();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [doc, setDoc] = useState({ content: initial.content, template: initial.template, name: initial.name });
  const [target, setTarget] = useState(null);
  const [pdf, setPdf] = useState(null);
  const [pane, setPane] = useState('edit'); // small screens show one pane at a time
  const [pageSize, setPageSize] = useState(localStorage.getItem('pageSize') ?? 'a4');
  const save = useAutosave(initial.id, initial.revision, () => {});
  useTitle(doc.name);
  const tab = params.get('tab') ?? 'preview';

  const change = (patch) => { setDoc((d) => ({ ...d, ...patch })); if (patch.name === undefined || patch.name.trim()) save.queue(patch); };
  const setContent = (content) => change({ content });
  const setTemplate = (template) => change({ template, content: { ...doc.content, sectionOrder: templateSectionOrder(template, doc.content.sectionOrder) } });

  const deferred = useDeferredValue(doc.content);
  const ats = useMemo(() => calculateATSCompatibility(deferred, initial.job.analysis, { master }), [deferred, initial, master]);
  const facts = useMemo(() => (master ? validateResumeContent(deferred, master, { confirmed: initial.confirmedSkills }) : []), [deferred, initial, master]);

  const [download, downloading] = useAction(async (format) => { if (await save.flush()) await exportDocument(format, { resumeId: initial.id, pageSize }); }, fail);
  const [showPdf, previewing] = useAction(async () => {
    if (!await save.flush()) return;
    const { blob } = await api.file('POST', '/resume/export/pdf', { resumeId: initial.id, pageSize, preview: true });
    setPdf(URL.createObjectURL(blob));
  }, fail);
  const [duplicate, duplicating] = useAction(async () => { if (!await save.flush()) return; const { id } = await api.post(`/resume/${initial.id}/duplicate`); toast('Copy created. You are now editing the copy.'); navigate(`/resumes/${id}`); }, fail);
  const [remove] = useAction(async () => {
    if (!await confirm({ title: 'Delete this resume?', body: 'The resume, all its versions and its exported files will be deleted. This cannot be undone.', action: 'Delete' })) return;
    await save.flush();
    await api.del(`/resume/${initial.id}`);
    toast('Resume deleted.');
    navigate('/applications?tab=resumes');
  }, fail);
  const accept = (r) => {
    if (r.section === 'summary') setContent({ ...doc.content, summary: r.proposal });
    else { const key = r.section === 'experience' ? 'experiences' : 'projects'; setContent({ ...doc.content, [key]: doc.content[key].map((x) => (x.id === r.itemId ? { ...x, ...(r.section === 'experience' ? { responsibilities: r.proposal.responsibilities, achievements: r.proposal.achievements } : { bullets: r.proposal.bullets }) } : x)) }); }
    setTarget(null);
  };
  const canRewrite = (section, item) => master?.[section === 'experience' ? 'experiences' : 'projects'].some((x) => x.id === item.id);
  const closePdf = () => { URL.revokeObjectURL(pdf); setPdf(null); };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-60 flex-1 basis-full 2xl:basis-0">
          <input aria-label="Resume name" value={doc.name} maxLength={200} onChange={(e) => change({ name: e.target.value })} className="-mx-2 w-full max-w-xl rounded-lg border border-transparent px-2 text-2xl font-bold tracking-tight hover:border-line" />
          <p className="mt-0.5 flex flex-wrap items-center gap-x-4 text-sm text-muted"><span>{[initial.targetTitle, initial.targetCompany].filter(Boolean).join(' at ')}</span><SaveStatus status={save.status} onRetry={save.flush} /></p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select aria-label="Template" className="w-48!" value={doc.template} onChange={(e) => setTemplate(e.target.value)}>{Object.values(TEMPLATES).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>
          <Select aria-label="Page size" className="w-28!" value={pageSize} onChange={(e) => { setPageSize(e.target.value); localStorage.setItem('pageSize', e.target.value); }}><option value="a4">A4</option><option value="letter">US Letter</option></Select>
          <Button variant="secondary" icon={Copy} busy={duplicating} onClick={duplicate}>Duplicate</Button>
          <Button variant="secondary" icon={Eye} busy={previewing} onClick={showPdf}>Preview PDF</Button>
          <Button icon={Download} busy={downloading} onClick={() => download('pdf')}>PDF</Button>
          <Button icon={Download} busy={downloading} onClick={() => download('docx')}>DOCX</Button>
          <IconButton icon={Trash2} label="Delete resume" danger onClick={remove} />
        </div>
      </div>
      {save.status.state === 'conflict' && <Notice tone="bad" className="mb-4" title="This resume was changed in another tab or device" action={<Button size="sm" onClick={() => window.location.reload()}>Load latest</Button>}>Your latest edits here were not saved. Copy anything you need, then load the latest version.</Notice>}
      {save.status.state === 'error' && <Notice tone="bad" className="mb-4">{save.status.error.message} Your edits are still here.</Notice>}
      {!doc.name.trim() && <Notice tone="warn" className="mb-4">Give the resume a name. The previous name stays until you do.</Notice>}

      <div className="mb-4 lg:hidden"><Tabs label="View" value={pane} onChange={setPane} tabs={[{ id: 'edit', label: 'Edit' }, { id: 'view', label: 'Preview and score' }]} /></div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className={cx(pane !== 'edit' && 'max-lg:hidden')}>
          <ResumeForm resume={doc.content} onChange={setContent}
            sectionAction={(key) => key === 'summary' && master && <Button size="sm" variant="ghost" icon={Sparkles} onClick={() => setTarget({ section: 'summary' })}>Rewrite</Button>}
            itemAction={(section, item) => ['experience', 'projects'].includes(section) && canRewrite(section, item) && <Button size="sm" variant="secondary" icon={Sparkles} onClick={() => setTarget({ section, item })}>Rewrite bullets with AI</Button>} />
        </div>
        <div className={cx('lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto', pane !== 'view' && 'max-lg:hidden')}>
          <Tabs label="Resume panel" value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })} tabs={[{ id: 'preview', label: 'Preview' }, { id: 'ats', label: 'ATS estimate', count: `${ats.overall}%` }, { id: 'versions', label: 'Versions' }]} />
          <div className="pt-4">
            {tab === 'preview' && <>{facts.length > 0 && <Notice tone="warn" className="mb-4" title="Different from your master resume"><ul className="list-disc pl-5">{facts.map((f) => <li key={f}>{f}</li>)}</ul></Notice>}<ResumePreview resume={deferred} template={doc.template} className="overflow-hidden rounded-lg border border-line" /></>}
            {tab === 'ats' && <AtsResult ats={ats} compact />}
            {tab === 'versions' && <Versions resumeId={initial.id} flush={save.flush} revision={save.revision} onRestored={(r) => { setDoc({ content: r.content, template: r.template, name: r.name }); save.reset(r.revision); }} />}
          </div>
        </div>
      </div>
      {target && <Regenerate target={target} resumeId={initial.id} content={doc.content} onClose={() => setTarget(null)} onAccept={accept} />}
      {pdf && <PdfPreview url={pdf} onClose={closePdf} />}
    </>
  );
}

export default function Editor() {
  const { id } = useParams();
  const resume = useApi(`/resume/${id}`);
  const master = useApi('/resume/master');
  return <Loaded state={resume}>{(r) => <Loaded state={master}>{(m) => <EditorView key={r.id} initial={r} master={m.resume} />}</Loaded>}</Loaded>;
}
