import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, EyeOff, Plus, Trash2, X } from 'lucide-react';
import { DEFAULT_SECTION_ORDER, emptyItem, sectionTitle, STANDARD_SECTIONS } from '@resumeiq/shared';
import { Button, cx, Field, IconButton, Input, Select, Textarea, useFeedback } from './ui.jsx';

const move = (list, i, d) => { const n = [...list]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; };
const isBlank = (item) => Object.entries(item).every(([k, v]) => k === 'id' || v === false || v.length === 0);

function AutoTextarea({ value, ...p }) {
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; }, [value]);
  return <Textarea ref={ref} rows={1} value={value} className="resize-none overflow-hidden" {...p} />;
}

/** One field per bullet. Enter adds a line below; Backspace on an empty line removes it. */
function Bullets({ label, items, onChange, addLabel = 'Add bullet' }) {
  const box = useRef(null);
  const focus = useRef(null);
  useEffect(() => {
    if (focus.current === null) return;
    box.current.querySelectorAll('textarea')[focus.current]?.focus();
    focus.current = null;
  });
  const insert = (i) => { focus.current = i; onChange(items.toSpliced(i, 0, '')); };
  const remove = (i) => { focus.current = Math.max(0, i - 1); onChange(items.toSpliced(i, 1)); };
  return (
    <fieldset ref={box}>
      <legend className="mb-1.5 text-[13px] font-semibold">{label}</legend>
      <div className="space-y-1.5">
        {items.map((b, i) => (
          <div key={i} className="flex items-start gap-1">
            <AutoTextarea aria-label={`${label} ${i + 1}`} value={b} maxLength={600} onChange={(e) => onChange(items.with(i, e.target.value.replace(/\n/g, ' ')))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); insert(i + 1); }
                if (e.key === 'Backspace' && !b) { e.preventDefault(); remove(i); }
              }} />
            <IconButton icon={ArrowUp} label="Move up" disabled={i === 0} onClick={() => onChange(move(items, i, -1))} className="mt-1" />
            <IconButton icon={X} label="Remove line" danger onClick={() => remove(i)} className="mt-1" />
          </div>
        ))}
      </div>
      <Button variant="ghost" size="sm" icon={Plus} className="mt-1" onClick={() => insert(items.length)}>{addLabel}</Button>
    </fieldset>
  );
}

const Text = ({ label, value, onChange, className, max = 200, ...p }) => (
  <Field label={label} className={className}>{(f) => <Input {...f} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} {...p} />}</Field>
);

/** Keeps the raw text while typing, so commas and spaces are not rewritten under the cursor. */
function ListInput({ label, items, onChange }) {
  const [text, setText] = useState(null);
  return <Text label={label} value={text ?? items.join(', ')} max={1000} onBlur={() => setText(null)} onChange={(v) => { setText(v); onChange(v.split(',').map((x) => x.trim()).filter(Boolean)); }} />;
}

function Skills({ items, onChange }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('technical');
  const add = () => {
    const have = new Set(items.map((s) => s.name.toLowerCase()));
    const fresh = [...new Set(name.split(',').map((s) => s.trim()).filter((s) => s && !have.has(s.toLowerCase())))];
    if (fresh.length) onChange([...items, ...fresh.map((n) => emptyItem.skills(n.slice(0, 100), category))]);
    setName('');
  };
  return (
    <div className="space-y-4">
      {[['technical', 'Technical'], ['soft', 'Professional']].map(([cat, label]) => {
        const list = items.filter((s) => s.category === cat);
        return list.length > 0 && (
          <div key={cat}>
            <p className="mb-1.5 text-[13px] font-semibold">{label}</p>
            <ul className="flex flex-wrap gap-1.5">
              {list.map((s) => (
                <li key={s.id} className="inline-flex items-center rounded-full border border-line bg-mist pl-3 text-sm">{s.name}
                  <button type="button" aria-label={`Remove ${s.name}`} className="flex size-7 items-center justify-center rounded-full text-muted hover:text-danger" onClick={() => onChange(items.filter((x) => x.id !== s.id))}><X size={14} /></button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Add skills" className="min-w-48 flex-1">{(f) => <Input {...f} value={name} placeholder="Selenium, Postman" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />}</Field>
        <Select aria-label="Skill type" className="w-36!" value={category} onChange={(e) => setCategory(e.target.value)}><option value="technical">Technical</option><option value="soft">Professional</option></Select>
        <Button variant="secondary" icon={Plus} onClick={add} disabled={!name.trim()}>Add</Button>
      </div>
    </div>
  );
}

const ENTRY = {
  experience: {
    key: 'experiences', add: 'Add role', noun: 'role', title: (x) => [x.title, x.company].filter(Boolean).join(', '),
    render: (x, set) => (
      <>
        <div className="grid gap-3 sm:grid-cols-2">
          <Text label="Job title" value={x.title} onChange={(v) => set({ title: v })} /><Text label="Company" value={x.company} onChange={(v) => set({ company: v })} />
          <Text label="Location" value={x.location} onChange={(v) => set({ location: v })} />
          <div className="grid grid-cols-2 gap-3"><Text label="Start" value={x.startDate} max={40} placeholder="Jan 2021" onChange={(v) => set({ startDate: v })} /><Text label="End" value={x.isCurrent ? 'Present' : x.endDate} max={40} placeholder="Mar 2024" disabled={x.isCurrent} onChange={(v) => set({ endDate: v })} /></div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-granite" checked={x.isCurrent} onChange={(e) => set({ isCurrent: e.target.checked })} />I work here now</label>
        <Bullets label="Responsibilities" items={x.responsibilities} onChange={(v) => set({ responsibilities: v })} addLabel="Add responsibility" />
        <Bullets label="Achievements" items={x.achievements} onChange={(v) => set({ achievements: v })} addLabel="Add achievement" />
      </>
    ),
  },
  projects: {
    key: 'projects', add: 'Add project', noun: 'project', title: (x) => x.name,
    render: (x, set) => (
      <>
        <div className="grid gap-3 sm:grid-cols-2"><Text label="Project name" value={x.name} onChange={(v) => set({ name: v })} /><Text label="Your role" value={x.role} onChange={(v) => set({ role: v })} /></div>
        <Text label="Link" value={x.url} max={500} onChange={(v) => set({ url: v })} />
        <Field label="Description">{(f) => <AutoTextarea {...f} maxLength={2000} value={x.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
        <ListInput label="Technologies, separated by commas" items={x.technologies} onChange={(v) => set({ technologies: v })} />
        <Bullets label="Details" items={x.bullets} onChange={(v) => set({ bullets: v })} addLabel="Add detail" />
      </>
    ),
  },
  education: {
    key: 'education', add: 'Add education', noun: 'entry', title: (x) => [x.degree, x.institution].filter(Boolean).join(', '),
    render: (x, set) => (
      <div className="grid gap-3 sm:grid-cols-2">
        <Text label="Degree" value={x.degree} onChange={(v) => set({ degree: v })} /><Text label="Field of study" value={x.field} onChange={(v) => set({ field: v })} />
        <Text label="Institution" value={x.institution} onChange={(v) => set({ institution: v })} />
        <div className="grid grid-cols-2 gap-3"><Text label="Start" value={x.startDate} max={40} onChange={(v) => set({ startDate: v })} /><Text label="End" value={x.endDate} max={40} onChange={(v) => set({ endDate: v })} /></div>
        <Text label="Details" className="sm:col-span-2" max={1000} value={x.details} onChange={(v) => set({ details: v })} />
      </div>
    ),
  },
  certifications: {
    key: 'certifications', add: 'Add certification', noun: 'certification', title: (x) => x.name,
    render: (x, set) => (
      <div className="grid gap-3 sm:grid-cols-2">
        <Text label="Name" value={x.name} onChange={(v) => set({ name: v })} /><Text label="Issuer" value={x.issuer} onChange={(v) => set({ issuer: v })} />
        <Text label="Issued" value={x.issueDate} max={40} onChange={(v) => set({ issueDate: v })} /><Text label="Expires" value={x.expiryDate} max={40} onChange={(v) => set({ expiryDate: v })} />
        <Text label="Link" className="sm:col-span-2" max={500} value={x.url} onChange={(v) => set({ url: v })} />
      </div>
    ),
  },
};

function Entries({ section, resume, onChange, itemAction }) {
  const { confirm } = useFeedback();
  const [added, setAdded] = useState(null);
  const cfg = ENTRY[section];
  const items = resume[cfg.key];
  const setItems = (v) => onChange({ ...resume, [cfg.key]: v });
  const remove = async (x) => {
    if (isBlank(x) || await confirm({ title: `Delete this ${cfg.noun}?`, body: `“${cfg.title(x) || 'Untitled'}” will be removed from this resume.`, action: 'Delete' })) setItems(items.filter((y) => y.id !== x.id));
  };
  return (
    <div className="space-y-2">
      {items.map((x, i) => (
        <div key={x.id} className="relative rounded-lg border border-line">
          <details open={x.id === added || undefined}>
            <summary className="rounded-lg py-3 pr-28 pl-4 text-sm font-semibold marker:text-muted">{cfg.title(x) || `New ${cfg.noun}`}</summary>
            <div className="space-y-4 border-t border-line p-4">{itemAction?.(section, x)}{cfg.render(x, (patch) => setItems(items.map((y) => (y.id === x.id ? { ...y, ...patch } : y))))}</div>
          </details>
          <div className="absolute top-1.5 right-1.5 flex">
            <IconButton icon={ArrowUp} label="Move up" disabled={i === 0} onClick={() => setItems(move(items, i, -1))} />
            <IconButton icon={ArrowDown} label="Move down" disabled={i === items.length - 1} onClick={() => setItems(move(items, i, 1))} />
            <IconButton icon={Trash2} label="Delete" danger onClick={() => remove(x)} />
          </div>
        </div>
      ))}
      <Button variant="secondary" size="sm" icon={Plus} onClick={() => { const x = emptyItem[cfg.key](); setAdded(x.id); setItems([...items, x]); }}>{cfg.add}</Button>
    </div>
  );
}

function SectionBody({ section, resume, onChange, itemAction }) {
  if (section === 'summary') return <Field label="Summary text">{(f) => <AutoTextarea {...f} maxLength={4000} value={resume.summary} onChange={(e) => onChange({ ...resume, summary: e.target.value })} />}</Field>;
  if (section === 'skills') return <Skills items={resume.skills} onChange={(skills) => onChange({ ...resume, skills })} />;
  if (ENTRY[section]) return <Entries section={section} resume={resume} onChange={onChange} itemAction={itemAction} />;
  const s = resume.customSections.find((x) => `custom:${x.id}` === section);
  const set = (patch) => onChange({ ...resume, customSections: resume.customSections.map((x) => (x.id === s.id ? { ...x, ...patch } : x)) });
  return <div className="space-y-4"><Text label="Section title" value={s.title} max={100} onChange={(v) => set({ title: v })} /><Bullets label="Items" items={s.items} onChange={(v) => set({ items: v })} addLabel="Add item" /></div>;
}

/**
 * Edits any resume, master or tailored.
 * sectionAction(section) and itemAction(section, item) let the page add controls.
 */
export default function ResumeForm({ resume, onChange, sectionAction, itemAction }) {
  const { confirm } = useFeedback();
  const order = resume.sectionOrder;
  const hidden = DEFAULT_SECTION_ORDER.filter((k) => !order.includes(k));
  const setContact = (k) => (v) => onChange({ ...resume, contact: { ...resume.contact, [k]: v } });
  const c = resume.contact;

  const removeSection = async (key) => {
    if (STANDARD_SECTIONS[key]) { onChange({ ...resume, sectionOrder: order.filter((k) => k !== key) }); return; }
    if (!await confirm({ title: 'Delete this section?', body: `“${sectionTitle(resume, key)}” and its items will be removed from this resume.`, action: 'Delete' })) return;
    onChange({ ...resume, sectionOrder: order.filter((k) => k !== key), customSections: resume.customSections.filter((s) => `custom:${s.id}` !== key) });
  };
  const addCustom = () => {
    const s = emptyItem.customSections();
    onChange({ ...resume, customSections: [...resume.customSections, s], sectionOrder: [...order, `custom:${s.id}`] });
  };

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-line p-5">
        <h2 className="mb-4 font-bold">Contact details</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Text label="Full name" value={c.fullName} max={120} onChange={setContact('fullName')} /><Text label="Professional title" value={resume.headline} onChange={(v) => onChange({ ...resume, headline: v })} />
          <Text label="Email" type="email" value={c.email} onChange={setContact('email')} /><Text label="Phone" type="tel" max={60} value={c.phone} onChange={setContact('phone')} />
          <Text label="Location" value={c.location} onChange={setContact('location')} /><Text label="LinkedIn" value={c.linkedin} max={500} onChange={setContact('linkedin')} />
          <Text label="Website or portfolio" value={c.website} max={500} onChange={setContact('website')} />
        </div>
      </section>
      {order.map((key, i) => (
        <section key={key} className="rounded-xl border border-line p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">{sectionTitle(resume, key)}</h2>
            <div className="flex items-center">
              {sectionAction?.(key)}
              <IconButton icon={ArrowUp} label="Move section up" disabled={i === 0} onClick={() => onChange({ ...resume, sectionOrder: move(order, i, -1) })} />
              <IconButton icon={ArrowDown} label="Move section down" disabled={i === order.length - 1} onClick={() => onChange({ ...resume, sectionOrder: move(order, i, 1) })} />
              <IconButton icon={STANDARD_SECTIONS[key] ? EyeOff : Trash2} label={STANDARD_SECTIONS[key] ? 'Remove section from resume' : 'Delete section'} danger={!STANDARD_SECTIONS[key]} onClick={() => removeSection(key)} />
            </div>
          </div>
          <SectionBody section={key} resume={resume} onChange={onChange} itemAction={itemAction} />
        </section>
      ))}
      <div className={cx('flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-sage p-4')}>
        <span className="mr-1 text-sm font-semibold">Add a section</span>
        {hidden.map((k) => <Button key={k} variant="secondary" size="sm" icon={Plus} onClick={() => onChange({ ...resume, sectionOrder: [...order, k] })}>{STANDARD_SECTIONS[k]}</Button>)}
        <Button variant="secondary" size="sm" icon={Plus} disabled={resume.customSections.length >= 10} onClick={addCustom}>Custom section</Button>
      </div>
    </div>
  );
}
