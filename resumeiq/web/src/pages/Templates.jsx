import { Link } from 'react-router';
import { Check, Download } from 'lucide-react';
import { isResumeEmpty, normalizeResume, TEMPLATES, templateSectionOrder } from '@resumeiq/shared';
import { api, exportDocument } from '../lib/api.js';
import { useAction, useApi, useTitle } from '../lib/hooks.js';
import ResumePreview from '../components/ResumePreview.jsx';
import { Badge, Button, Loaded, Notice, PageHeader, useFeedback } from '../components/ui.jsx';

// Placeholder shown only until the user has a master resume, and labelled as a sample.
const SAMPLE = normalizeResume({
  contact: { fullName: 'Sample Name', email: 'name@example.com', phone: '000 000 0000', location: 'City, Country' }, headline: 'Your professional title',
  summary: 'Your professional summary appears here: a few sentences on what you do, where you have done it, and what you are known for.',
  experiences: [{ title: 'Job title', company: 'Company', location: 'City', startDate: 'Jan 2022', isCurrent: true, responsibilities: ['A responsibility from this role', 'Another responsibility'], achievements: ['An achievement you can support'] }, { title: 'Earlier job title', company: 'Earlier company', startDate: 'Mar 2019', endDate: 'Dec 2021', responsibilities: ['What you were responsible for'] }],
  projects: [{ name: 'Project name', technologies: ['Tool', 'Language'], description: 'What the project was for.' }],
  skills: [{ name: 'Skill one' }, { name: 'Skill two' }, { name: 'Skill three' }, { name: 'Communication', category: 'soft' }], education: [{ degree: 'Degree', field: 'Field', institution: 'University', endDate: '2018' }],
});

function Gallery({ master, profile, setProfile }) {
  const { toast, fail } = useFeedback();
  const own = master && !isResumeEmpty(master);
  const resume = own ? master : SAMPLE;
  const [choose, saving] = useAction(async (id) => {
    const r = await api.put('/profile', { fullName: profile.fullName, defaultCareerProfile: profile.defaultCareerProfile, defaultTemplate: id });
    setProfile((p) => ({ ...p, ...r }));
    toast(`${TEMPLATES[id].name} is now your default.`);
  }, fail);
  const [download, downloading] = useAction((format, template) => exportDocument(format, { source: 'master', template }), fail);
  return (
    <>
      {!own && <Notice className="mb-6" title="Showing sample text">Add your <Link className="font-semibold underline" to="/master">master resume</Link> to see your own content here.</Notice>}
      <ul className="grid gap-6 md:grid-cols-2 2xl:grid-cols-4">{Object.values(TEMPLATES).map((t) => (
        <li key={t.id} className="flex flex-col overflow-hidden rounded-xl border border-line">
          <div className="border-b border-line bg-mist p-5"><div className="aspect-[1/1.15] overflow-hidden rounded shadow-sm ring-1 ring-line" inert><ResumePreview resume={{ ...resume, sectionOrder: templateSectionOrder(t.id, resume.sectionOrder) }} template={t.id} /></div></div>
          <div className="flex flex-1 flex-col p-5">
            <div className="flex items-center justify-between gap-2"><h2 className="font-bold">{t.name}</h2>{profile.defaultTemplate === t.id && <Badge tone="good"><Check size={13} aria-hidden />Default</Badge>}</div>
            <p className="mt-1 mb-4 flex-1 text-sm text-muted">{t.description}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={profile.defaultTemplate === t.id} busy={saving} onClick={() => choose(t.id)}>Set as default</Button>
              {own && <><Button size="sm" variant="secondary" icon={Download} busy={downloading} onClick={() => download('pdf', t.id)}>PDF</Button><Button size="sm" variant="secondary" icon={Download} busy={downloading} onClick={() => download('docx', t.id)}>DOCX</Button></>}
            </div>
          </div>
        </li>))}</ul>
    </>
  );
}

export default function Templates() {
  useTitle('Resume Templates');
  const master = useApi('/resume/master');
  const profile = useApi('/profile');
  return (
    <>
      <PageHeader title="Resume Templates" description="All four are single-column, use standard headings and export as selectable text. You can switch at any time in the editor." />
      <Loaded state={master}>{(m) => <Loaded state={profile}>{(p) => <Gallery master={m.resume} profile={p} setProfile={profile.setData} />}</Loaded>}</Loaded>
    </>
  );
}
