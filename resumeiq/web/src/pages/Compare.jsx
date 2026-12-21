import { useSearchParams } from 'react-router';
import { GitCompare } from 'lucide-react';
import { compareResumes } from '@resumeiq/shared';
import { useApi, useTitle } from '../lib/hooks.js';
import { Card, cx, Empty, Field, Loaded, Loading, LoadError, PageHeader, Select } from '../components/ui.jsx';

const endpoint = (ref) => {
  if (ref === 'master') return '/resume/master';
  const [kind, id] = (ref ?? '').split(':');
  return id && { resume: `/resume/${id}`, version: `/version/${id}` }[kind];
};
const contentOf = (ref, data) => (ref === 'master' ? data.resume : data.content);
const scoreOf = (d) => (Number.isInteger(d?.atsScore) ? `${d.atsScore}% estimate` : null);

function Picker({ label, value, onChange, resumes, versions }) {
  return (
    <Field label={label} className="flex-1">{(p) => (
      <Select {...p} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled>Choose a resume</option>
        <option value="master">Master resume</option>
        <optgroup label="Current resumes">{resumes.map((r) => <option key={r.id} value={`resume:${r.id}`}>{r.name}</option>)}</optgroup>
        <optgroup label="Saved versions">{versions.map((v) => <option key={v.id} value={`version:${v.id}`}>{v.resumeName}, version {v.number}{v.label && ` (${v.label})`}</option>)}</optgroup>
      </Select>)}</Field>
  );
}

function Result({ a, b }) {
  if (!a || !b) return <Card><Empty title="Your master resume is empty" /></Card>;
  const rows = compareResumes(a, b);
  const changed = rows.filter((r) => r.onlyA.length || r.onlyB.length);
  if (!changed.length) return <Card><Empty icon={GitCompare} title="These two have the same content" /></Card>;
  const col = (items, sign, tone) => (items.length ? <ul className="space-y-1.5">{items.map((l) => <li key={l} className={cx('flex gap-2 rounded-lg px-3 py-2 text-sm', tone)}><span aria-hidden className="font-bold">{sign}</span>{l}</li>)}</ul> : <p className="px-3 py-2 text-sm text-muted">Nothing unique</p>);
  return (
    <div className="space-y-4">{changed.map((r) => (
      <Card key={r.section} title={r.section} action={<span className="text-[13px] text-muted">{r.same.length} the same</span>}><div className="grid gap-4 md:grid-cols-2"><div><p className="mb-2 text-[13px] font-semibold">Only in the first</p>{col(r.onlyA, '−', 'bg-danger-soft')}</div><div><p className="mb-2 text-[13px] font-semibold">Only in the second</p>{col(r.onlyB, '+', 'bg-leaf')}</div></div></Card>))}
    </div>
  );
}

export default function Compare() {
  useTitle('Compare Resumes');
  const [params, setParams] = useSearchParams();
  const [a, b] = [params.get('a'), params.get('b')];
  const resumes = useApi('/resumes');
  const versions = useApi('/versions');
  const left = useApi(endpoint(a));
  const right = useApi(endpoint(b));
  const set = (k) => (v) => setParams({ ...Object.fromEntries(params), [k]: v }, { replace: true });
  return (
    <>
      <PageHeader title="Compare Resumes" description="See what differs between two resumes or saved versions." />
      <Loaded state={resumes}>{(r) => <Loaded state={versions}>{(v) => <div className="mb-6 flex flex-col gap-4 md:flex-row">{[['First', a, 'a', left], ['Second', b, 'b', right]].map(([label, value, k, s]) => <div key={k} className="flex-1"><Picker label={label} value={value} onChange={set(k)} resumes={r.resumes} versions={v.versions} />{scoreOf(s.data) && <p className="mt-1 text-[13px] text-muted">{scoreOf(s.data)}</p>}</div>)}</div>}</Loaded>}</Loaded>
      {left.error || right.error ? <LoadError error={left.error ?? right.error} /> : left.loading || right.loading ? <Loading /> : left.data && right.data ? <Result a={contentOf(a, left.data)} b={contentOf(b, right.data)} /> : <Card><Empty icon={GitCompare} title="Choose two resumes to compare" /></Card>}
    </>
  );
}
