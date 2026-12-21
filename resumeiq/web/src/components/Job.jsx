import { useRef, useState } from 'react';
import { Check, FileUp, X } from 'lucide-react';
import { LIMITS } from '@resumeiq/shared';
import { useAction } from '../lib/hooks.js';
import { readJobDocument } from '../lib/files.js';
import { Badge, Button, Card, Field, Input, Textarea, useFeedback } from './ui.jsx';

export const emptyJob = { jobTitle: '', company: '', url: '', description: '' };
export const jobPayload = ({ jobTitle, company, url, description }) => ({ jobTitle, company, url, description });

export function JobForm({ job, onChange, onSubmit, busy, submitLabel, submitIcon, children }) {
  const { fail, toast } = useFeedback();
  const file = useRef(null);
  const [tried, setTried] = useState(false);
  const [read, reading] = useAction(async (f) => { onChange({ ...job, description: (await readJobDocument(f)).slice(0, LIMITS.jobTextChars) }); toast(`Added the text of ${f.name}.`); }, fail);
  const set = (k) => (e) => onChange({ ...job, [k]: e.target.value });
  const short = job.description.trim().length < LIMITS.jobTextMin;
  const badUrl = job.url && !/^https?:\/\/\S+\.\S+/i.test(job.url);
  const submit = (e) => { e.preventDefault(); setTried(true); if (job.jobTitle.trim() && !short && !badUrl) onSubmit(); };
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Job title" error={tried && !job.jobTitle.trim() && 'Enter the job title.'}>{(p) => <Input {...p} value={job.jobTitle} maxLength={200} onChange={set('jobTitle')} />}</Field>
        <Field label="Company" optional>{(p) => <Input {...p} value={job.company} maxLength={200} onChange={set('company')} />}</Field>
      </div>
      <Field label="Application link" optional error={tried && badUrl && 'Enter a full link starting with https://'}>{(p) => <Input {...p} type="url" value={job.url} maxLength={1000} placeholder="https://" onChange={set('url')} />}</Field>
      <Field label="Job description" hint={`${job.description.length.toLocaleString()} of ${LIMITS.jobTextChars.toLocaleString()} characters`} error={tried && short && `Paste the full description, at least ${LIMITS.jobTextMin} characters.`}>
        {(p) => <Textarea {...p} rows={12} value={job.description} maxLength={LIMITS.jobTextChars} placeholder="Paste the job description here" onChange={set('description')} />}
      </Field>
      {children}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" busy={busy} icon={submitIcon}>{submitLabel}</Button>
        <Button variant="secondary" icon={FileUp} busy={reading} onClick={() => file.current.click()}>Use a file instead</Button>
        <input ref={file} type="file" hidden accept=".pdf,.docx,.txt" onChange={(e) => { if (e.target.files[0]) read(e.target.files[0]); e.target.value = ''; }} />
      </div>
    </form>
  );
}

const Chips = ({ items, tone }) => <div className="flex flex-wrap gap-1.5">{items.map((s) => <Badge key={s} tone={tone}>{s}</Badge>)}</div>;
const Bulleted = ({ items }) => <ul className="list-disc space-y-1.5 pl-5 text-sm marker:text-sea">{items.map((s) => <li key={s}>{s}</li>)}</ul>;

export function SkillMatch({ match }) {
  const row = (label, { matched, missing }) => (matched.length + missing.length > 0) && (
    <div>
      <p className="mb-2 text-sm font-semibold">{label} <span className="font-normal text-muted">{matched.length} of {matched.length + missing.length} in your profile</span></p>
      <div className="flex flex-wrap gap-1.5">
        {matched.map((s) => <Badge key={s} tone="good"><Check size={13} aria-label="In your profile:" />{s}</Badge>)}
        {missing.map((s) => <Badge key={s} tone="warn"><X size={13} aria-label="Not in your profile:" />{s}</Badge>)}
      </div>
    </div>
  );
  return <div className="space-y-4">{row('Required', match.required)}{row('Preferred', match.preferred)}</div>;
}

export function AnalysisCards({ analysis: a, match }) {
  const card = (title, items, List, tone) => items.length > 0 && <Card title={title}><List items={items} tone={tone} /></Card>;
  return (
    <div className="space-y-4">
      <Card title="Overview" action={<div className="flex flex-wrap justify-end gap-1.5">{a.seniority && <Badge tone="dark">{a.seniority}</Badge>}{a.minYearsExperience && <Badge tone="good">{a.minYearsExperience}+ years</Badge>}</div>}>
        <p className="max-w-prose text-[15px]">{a.overview}</p>
      </Card>
      {match && <Card title="Match with your master resume"><SkillMatch match={match} /></Card>}
      <div className="columns-1 gap-4 *:mb-4 *:break-inside-avoid xl:columns-2">
        {!match && card('Required skills', a.requiredSkills, Chips, 'good')}
        {!match && card('Preferred skills', a.preferredSkills, Chips)}
        {card('Technical requirements', a.technicalRequirements, Chips)}
        {card('Responsibilities', a.responsibilities, Bulleted)}
        {card('Experience requirements', a.experienceRequirements, Bulleted)}
        {card('Qualifications', a.qualifications, Bulleted)}
        {card('ATS keywords', a.atsKeywords, Chips)}
        {card('Core competencies', a.coreCompetencies, Chips)}
        {card('Industry terms', a.industryTerms, Chips)}
      </div>
    </div>
  );
}
