import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Download, Trash2 } from 'lucide-react';
import { CAREER_PROFILES, TEMPLATES } from '@resumeiq/shared';
import { api, saveBlob } from '../lib/api.js';
import { fileSize, formatDate } from '../lib/format.js';
import { useAction, useApi, useTitle } from '../lib/hooks.js';
import { supabase } from '../lib/supabase.js';
import { Button, Card, Empty, Field, IconButton, Input, Loaded, Meter, Modal, Notice, PageHeader, Select, useFeedback } from '../components/ui.jsx';

function Profile({ state, profile }) {
  const { toast, fail } = useFeedback();
  const [p, setP] = useState(profile);
  const set = (k) => (e) => setP({ ...p, [k]: e.target.value });
  const [save, busy] = useAction(async () => { const r = await api.put('/profile', p); state.setData((d) => ({ ...d, ...r })); toast('Profile saved.'); }, fail);
  return (
    <Card title="Profile">
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Full name">{(f) => <Input {...f} value={p.fullName} maxLength={200} autoComplete="name" onChange={set('fullName')} />}</Field>
        <Field label="Email">{(f) => <Input {...f} value={profile.email} disabled />}</Field>
        <Field label="Default career profile">{(f) => <Select {...f} value={p.defaultCareerProfile} onChange={set('defaultCareerProfile')}>{CAREER_PROFILES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</Select>}</Field>
        <Field label="Default template">{(f) => <Select {...f} value={p.defaultTemplate} onChange={set('defaultTemplate')}>{Object.values(TEMPLATES).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>}</Field>
        <div className="sm:col-span-2"><Button type="submit" busy={busy}>Save profile</Button></div>
      </form>
    </Card>
  );
}

function Password() {
  const { toast, fail } = useFeedback();
  const [password, setPassword] = useState('');
  const [save, busy] = useAction(async () => { const { error } = await supabase.auth.updateUser({ password }); if (error) throw error; setPassword(''); toast('Password changed.'); }, fail);
  return <Card title="Password"><form className="flex flex-wrap items-start gap-3" onSubmit={(e) => { e.preventDefault(); save(); }}><Field label="New password" hint="At least 8 characters." className="min-w-56 flex-1">{(f) => <Input {...f} type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />}</Field><Button type="submit" className="mt-[1.6rem]" busy={busy}>Change password</Button></form></Card>;
}

function Files() {
  const { fail, confirm, toast } = useFeedback();
  const state = useApi('/files');
  const [download, busy] = useAction(async (f) => saveBlob((await api.file('GET', `/files/${f.bucket}/${f.name}`)).blob, f.label.replace(/[\\/:*?"<>|]/g, '-')), fail);
  const [remove] = useAction(async (f) => { if (!await confirm({ title: 'Delete this file?', body: `“${f.label}” will be removed from storage. Your resume content is not affected.`, action: 'Delete' })) return; await api.del(`/files/${f.bucket}/${f.name}`); state.reload(); toast('File deleted.'); }, fail);
  return (
    <Card title="Stored files"><p className="mb-3 text-sm text-muted">Your uploaded resume and the latest export of each document. Only you can open them.</p>
      <Loaded state={state}>{({ files }) => (files.length ? <ul className="divide-y divide-line">{files.map((f) => <li key={f.bucket + f.name} className="flex items-center gap-2 py-2"><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{f.label}</p><p className="text-[13px] text-muted">{fileSize(f.size)}, {formatDate(f.updatedAt)}</p></div><IconButton icon={Download} label={`Download ${f.label}`} disabled={busy} onClick={() => download(f)} /><IconButton icon={Trash2} label={`Delete ${f.label}`} danger onClick={() => remove(f)} /></li>)}</ul> : <Empty title="No stored files" />)}</Loaded>
    </Card>
  );
}

function DeleteAccount() {
  const { fail, toast } = useFeedback();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [remove, busy] = useAction(async () => { await api.del('/account', { confirm: typed }); await supabase.auth.signOut({ scope: 'local' }); toast('Your account was deleted.'); navigate('/login'); }, fail);
  return (
    <Card title="Delete account"><p className="mb-4 text-sm text-muted">Permanently deletes your profile, resumes, job descriptions, applications and files.</p><Button variant="danger" onClick={() => setOpen(true)}>Delete my account</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Delete your account?" footer={<Button variant="danger" busy={busy} disabled={typed !== 'DELETE'} onClick={remove}>Delete everything</Button>}><Notice tone="bad" className="mb-4">This cannot be undone. Download anything you want to keep first.</Notice><Field label="Type DELETE to confirm">{(f) => <Input {...f} autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />}</Field></Modal>
    </Card>
  );
}

export default function Settings() {
  useTitle('Settings');
  const state = useApi('/profile');
  return (
    <>
      <PageHeader title="Settings" />
      <Loaded state={state}>{(p) => (
        <div className="max-w-3xl space-y-6">
          <Profile state={state} profile={p} />
          <Card title="AI use in the last 24 hours">{p.ai.configured ? <><Meter label={`${p.ai.usedToday} of ${p.ai.dailyLimit} requests`} value={Math.min(100, Math.round((p.ai.usedToday / p.ai.dailyLimit) * 100))} /><p className="mt-3 text-[13px] text-muted">{p.ai.tokensToday.toLocaleString()} tokens used. ATS scoring, editing and exports do not count.</p></> : <Notice tone="warn">No OpenAI API key is set on the server, so AI features are off. Editing, scoring and exports still work.</Notice>}</Card>
          <Password /><Files /><DeleteAccount />
        </div>
      )}</Loaded>
    </>
  );
}
