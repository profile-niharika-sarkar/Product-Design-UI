import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { ArrowLeft, RotateCcw, Save, ScanSearch, Sparkles } from 'lucide-react';
import { applyReviewChoice, calculateATSCompatibility, CAREER_PROFILES, isResumeEmpty, TEMPLATES } from '@resumeiq/shared';
import { api } from '../lib/api.js';
import { useAction, useApi, useTitle } from '../lib/hooks.js';
import { emptyJob, JobForm, jobPayload, SkillMatch } from '../components/Job.jsx';
import ResumePreview from '../components/ResumePreview.jsx';
import ReviewList from '../components/ReviewList.jsx';
import { Button, buttonClass, Card, cx, Empty, Field, Input, Loaded, Loading, Notice, PageHeader, ScoreRing, Select, useFeedback } from '../components/ui.jsx';

const DRAFT = 'resumeiq-draft'; // survives a reload; cleared on save and on sign-out
const readDraft = () => { try { return JSON.parse(sessionStorage.getItem(DRAFT)); } catch { return null; } };
const STEPS = ['Job description', 'Match and options', 'Review and approve'];

function Steps({ current }) {
  return (
    <ol className="mb-6 flex flex-wrap gap-x-6 gap-y-2">{STEPS.map((s, i) => (
      <li key={s} aria-current={i === current ? 'step' : undefined} className={cx('flex items-center gap-2 text-sm', i === current ? 'font-bold' : 'text-muted')}>
        <span className={cx('flex size-6 items-center justify-center rounded-full text-[13px] font-semibold', i <= current ? 'bg-granite text-white' : 'bg-line text-ink')}>{i + 1}</span>{s}
      </li>))}</ol>
  );
}

function ConfirmSkills({ missing, value, onChange }) {
  if (!missing.length) return <Notice tone="good">Your profile covers every skill this job names.</Notice>;
  const at = (name) => value.find((c) => c.name === name);
  return (
    <div>
      <p className="mb-3 text-sm">The job asks for these, and your master resume does not mention them. Tick only what you have really done. Anything you leave unticked stays off the resume.</p>
      <ul className="space-y-2">{missing.map((name) => (
        <li key={name} className="rounded-lg border border-line p-3">
          <label className="flex items-center gap-2.5 text-sm font-medium"><input type="checkbox" className="size-4 accent-granite" checked={Boolean(at(name))} disabled={!at(name) && value.length >= 20} onChange={(e) => onChange(e.target.checked ? [...value, { name, note: '' }] : value.filter((c) => c.name !== name))} />{name}</label>
          {at(name) && <Input className="mt-2" aria-label={`Where you used ${name}`} placeholder="Where and how did you use it? (optional)" maxLength={300} value={at(name).note} onChange={(e) => onChange(value.map((c) => (c.name === name ? { ...c, note: e.target.value } : c)))} />}
        </li>))}</ul>
    </div>
  );
}

function Flow({ master, profile, start }) {
  const { toast, fail, confirm } = useFeedback();
  const navigate = useNavigate();
  const saved = useMemo(() => (start ? null : readDraft()), [start]);
  const [w, setW] = useState(() => saved ?? {
    step: start?.analysis ? 1 : 0, job: start?.job ?? emptyJob, jobId: start?.jobId ?? null, analysis: start?.analysis ?? null, match: start?.match ?? null,
    confirmed: [], careerProfile: profile.defaultCareerProfile, template: profile.defaultTemplate, draft: null, choices: {}, restored: [], approved: false, name: '',
  });
  const patch = (p) => setW((x) => ({ ...x, ...p }));
  useEffect(() => { if (w.draft) sessionStorage.setItem(DRAFT, JSON.stringify(w)); }, [w]);

  const [analyse, analysing] = useAction(async () => patch({ ...(await api.post('/job/analyze', jobPayload(w.job))), step: 1, confirmed: [] }), fail);
  const [generate, generating] = useAction(async () => {
    const draft = await api.post('/resume/generate', { job: { ...jobPayload(w.job), analysis: w.analysis }, careerProfile: w.careerProfile, template: w.template, confirmedSkills: w.confirmed });
    patch({ draft, choices: {}, restored: [], approved: false, step: 2, name: w.name || [w.job.jobTitle, w.job.company].filter(Boolean).join(' at ').slice(0, 200) });
  }, fail);
  const [save, saving] = useAction(async () => {
    const { id } = await api.post('/resumes', { job: { ...jobPayload(w.job), analysis: w.analysis }, jobDescriptionId: w.jobId, content: w.draft.draft, name: w.name, template: w.template, careerProfile: w.careerProfile, confirmedSkills: w.confirmed });
    sessionStorage.removeItem(DRAFT);
    toast('Resume saved.');
    navigate(`/resumes/${id}`);
  }, fail);
  const restart = async () => {
    if (w.draft && !await confirm({ title: 'Start over?', body: 'The draft you are reviewing has not been saved and will be lost.', action: 'Start over' })) return;
    sessionStorage.removeItem(DRAFT);
    navigate('/create', { replace: true, state: { fresh: Date.now() } });
  };
  const setContent = (draft, more) => patch({ draft: { ...w.draft, draft }, approved: false, ...more });
  const choose = (i, keep) => setContent(applyReviewChoice(w.draft.draft, w.draft.review[i], keep), { choices: { ...w.choices, [i]: keep } });
  const putBack = (o) => {
    const key = o.section === 'experience' ? 'experiences' : 'projects';
    const have = new Map(w.draft.draft[key].map((x) => [x.id, x]));
    // Rebuilt in master order, so employment stays chronological.
    setContent({ ...w.draft.draft, [key]: master[key].filter((x) => have.has(x.id) || x.id === o.id).map((x) => have.get(x.id) ?? x) }, { restored: [...w.restored, o.id] });
  };
  const ats = useMemo(() => w.draft && calculateATSCompatibility(w.draft.draft, w.analysis, { master }), [w.draft, w.analysis, master]);

  if (generating) return <><Steps current={2} /><Card><Loading label="Writing your resume and checking it against your profile. This can take up to a minute" /></Card></>;
  const flagged = w.draft ? w.draft.review.filter((r, i) => r.status === 'review' && !w.choices[i]).length : 0;
  const blocked = w.draft ? w.draft.review.filter((r) => r.status === 'blocked').length : 0;
  return (
    <>
      <Steps current={w.step} />
      {w.step === 0 && (
        <Card><JobForm job={w.job} onChange={(job) => patch({ job, jobId: null })} onSubmit={analyse} busy={analysing} submitIcon={ScanSearch} submitLabel="Analyze and continue" /></Card>
      )}
      {w.step === 1 && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="space-y-4">
            <Card title={[w.job.jobTitle, w.job.company].filter(Boolean).join(' at ')}><p className="mb-5 max-w-prose text-[15px]">{w.analysis.overview}</p>{w.match && <SkillMatch match={w.match} />}</Card>
            <Card title="Skills to confirm"><ConfirmSkills missing={w.match ? [...w.match.required.missing, ...w.match.preferred.missing] : []} value={w.confirmed} onChange={(confirmed) => patch({ confirmed })} /></Card>
          </div>
          <Card title="Resume options" className="space-y-4 xl:sticky xl:top-8">
            <Field label="Career profile" hint="Sets which side of your experience to lead with.">{(p) => <Select {...p} value={w.careerProfile} onChange={(e) => patch({ careerProfile: e.target.value })}>{CAREER_PROFILES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</Select>}</Field>
            <Field label="Template" hint={TEMPLATES[w.template].description}>{(p) => <Select {...p} value={w.template} onChange={(e) => patch({ template: e.target.value })}>{Object.values(TEMPLATES).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>}</Field>
            <Button icon={Sparkles} className="w-full" onClick={generate}>Generate resume</Button>
            <Button variant="ghost" icon={ArrowLeft} className="w-full" onClick={() => patch({ step: 0 })}>Back to the job</Button>
          </Card>
        </div>
      )}
      {w.step === 2 && w.draft && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
          <div className="space-y-4">
            <Notice tone={blocked || flagged ? 'warn' : 'good'} title="Nothing is saved yet">
              {[blocked && `${blocked} suggestion${blocked === 1 ? ' was' : 's were'} removed because your resume does not support ${blocked === 1 ? 'it' : 'them'}.`, flagged && `${flagged} line${flagged === 1 ? ' needs' : 's need'} your check.`, !blocked && !flagged && 'Every rewritten line is supported by your master resume.'].filter(Boolean).join(' ')}
            </Notice>
            <ReviewList review={w.draft.review} choices={w.choices} onChoose={choose} />
            {w.draft.omitted.length > 0 && (
              <Card title="Left out as not relevant"><ul className="space-y-2">{w.draft.omitted.map((o) => <li key={o.id} className="flex items-center justify-between gap-3 text-sm">{o.label}<Button size="sm" variant="secondary" disabled={w.restored.includes(o.id)} onClick={() => putBack(o)}>{w.restored.includes(o.id) ? 'Added back' : 'Put back'}</Button></li>)}</ul></Card>
            )}
            {ats.gaps.length > 0 && <Card title="Requirements your profile does not show"><p className="text-sm">{ats.gaps.join(', ')}. These were left off the resume.</p></Card>}
          </div>
          <div className="space-y-4 xl:sticky xl:top-8">
            <Card>
              <div className="mb-5 flex items-center gap-4"><ScoreRing score={ats.overall} size={84} /><p className="text-sm"><b>Estimated ATS compatibility.</b> <span className="text-muted">ResumeIQ's own estimate, not a score from an external system.</span></p></div>
              <div className="space-y-4">
                <Field label="Resume name">{(p) => <Input {...p} value={w.name} maxLength={200} onChange={(e) => patch({ name: e.target.value })} />}</Field>
                <label className="flex items-start gap-2.5 text-sm"><input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-granite" checked={w.approved} onChange={(e) => patch({ approved: e.target.checked })} />I have read this resume{flagged > 0 && ', including the lines marked “Please check”,'} and it is accurate.</label>
                <Button icon={Save} className="w-full" busy={saving} disabled={!w.approved || !w.name.trim()} onClick={save}>Approve and save</Button>
                <div className="flex justify-between"><Button size="sm" variant="ghost" icon={ArrowLeft} onClick={() => patch({ step: 1 })}>Change options</Button><Button size="sm" variant="ghost" icon={RotateCcw} onClick={restart}>Start over</Button></div>
              </div>
            </Card>
            <ResumePreview resume={w.draft.draft} template={w.template} className="overflow-hidden rounded-lg border border-line" />
          </div>
        </div>
      )}
    </>
  );
}

function Ready({ profile, master }) {
  const [params] = useSearchParams();
  const { state, key } = useLocation();
  const jobId = params.get('job');
  const job = useApi(jobId ? `/jobs/${jobId}` : null);
  if (!master.resume || isResumeEmpty(master.resume)) {
    return <Card><Empty icon={Sparkles} title="Add your master resume first" action={<Link className={buttonClass()} to="/master">Add master resume</Link>}>Tailored resumes are built only from what is in it.</Empty></Card>;
  }
  if (!profile.ai.configured) return <Notice tone="warn" title="AI is not set up on this server">Creating a tailored resume needs an OpenAI API key. The steps are in docs/DEPLOYMENT.md.</Notice>;
  if (jobId) return <Loaded state={job}>{(j) => <Flow key={jobId} master={master.resume} profile={profile} start={{ job: j, jobId, analysis: j.analysis, match: j.match }} />}</Loaded>;
  return <Flow key={key} master={master.resume} profile={profile} start={state?.job ? state : undefined} />;
}

export default function CreateResume() {
  useTitle('Create Tailored Resume');
  const master = useApi('/resume/master');
  const profile = useApi('/profile');
  return (
    <>
      <PageHeader title="Create Tailored Resume" description="Match your master resume to one job. You approve every change before it is saved." />
      <Loaded state={master}>{(m) => <Loaded state={profile}>{(p) => <Ready master={m} profile={p} />}</Loaded>}</Loaded>
    </>
  );
}
