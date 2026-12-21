import { useEffect, useRef, useState } from 'react';
import { Download, Eye, FileUp, PenLine, Save, Undo2 } from 'lucide-react';
import { emptyResume } from '@resumeiq/shared';
import { api, exportDocument, saveBlob } from '../lib/api.js';
import { uploadResume } from '../lib/files.js';
import { formatDate } from '../lib/format.js';
import { useAction, useApi, useTitle } from '../lib/hooks.js';
import ResumeForm from '../components/ResumeForm.jsx';
import ResumePreview from '../components/ResumePreview.jsx';
import { Button, Card, Loaded, Loading, Modal, Notice, PageHeader, useFeedback } from '../components/ui.jsx';

function Page({ initial }) {
  const { toast, fail, confirm } = useFeedback();
  const [saved, setSaved] = useState(initial);
  const [resume, setResume] = useState(initial.resume);
  const [pending, setPending] = useState(null); // upload awaiting the user's review
  const [preview, setPreview] = useState(false);
  const file = useRef(null);
  const dirty = resume !== saved.resume;

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const [upload, uploading] = useAction(async (f) => {
    if (saved.resume && !await confirm({ title: 'Replace your profile with this file?', body: 'You will review the new content before anything is saved. Until you save, your current master resume stays as it is.', action: 'Read the file', danger: false })) return;
    const r = await uploadResume(f);
    setPending(r);
    setResume(r.draft);
  }, fail);
  const [save, saving] = useAction(async () => {
    const r = await api.put('/resume/master', { resume, sourceFile: pending?.sourceFile });
    setSaved(r);
    setResume(r.resume);
    setPending(null);
    toast('Master resume saved.');
  }, fail);
  const [download, downloading] = useAction((format) => exportDocument(format, { source: 'master' }), fail);
  const [original] = useAction(async () => saveBlob((await api.file('GET', `/files/master-resumes/${saved.sourceFile.path}`)).blob, saved.sourceFile.name), fail);
  const discard = () => { setResume(saved.resume); setPending(null); };

  const picker = <input ref={file} type="file" hidden accept=".pdf,.docx,.txt" onChange={(e) => { if (e.target.files[0]) upload(e.target.files[0]); e.target.value = ''; }} />;
  if (uploading) return <><PageHeader title="Master Resume" /><Card><Loading label="Reading your resume. This can take up to a minute" /></Card></>;
  if (!resume) {
    return (
      <>
        <PageHeader title="Master Resume" description="The complete record of your career. Tailored resumes draw from it and never change it." />
        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Upload a resume"><p className="mb-4 text-sm text-muted">PDF, DOCX or TXT, up to 4 MB. AI sorts it into sections, and you check the result before it is saved.</p><Button icon={FileUp} onClick={() => file.current.click()}>Choose a file</Button>{picker}</Card>
          <Card title="Write it yourself"><p className="mb-4 text-sm text-muted">Fill in each section by hand. You can upload a file later.</p><Button variant="secondary" icon={PenLine} onClick={() => setResume(emptyResume())}>Start from blank</Button></Card>
        </div>
      </>
    );
  }
  return (
    <>
      <PageHeader title="Master Resume" description="The complete record of your career. Tailored resumes draw from it and never change it.">
        <Button variant="secondary" icon={FileUp} onClick={() => file.current.click()}>Upload new file</Button>{picker}
        <Button variant="secondary" icon={Eye} onClick={() => setPreview(true)}>Preview</Button>
      </PageHeader>
      {pending && (
        <Notice tone="warn" className="mb-4" title="Check this before you save">
          We read {pending.sourceFile.name}. Compare it with your file and correct anything that is wrong, because every tailored resume relies on it.
          {pending.unverified.length > 0 && <p className="mt-2">These values do not match the file word for word: <b>{pending.unverified.join(', ')}</b></p>}
        </Notice>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <ResumeForm resume={resume} onChange={setResume} />
        <Card title="Your profile" className="xl:sticky xl:top-8">
          <div className="flex flex-col gap-2">
            <p className="mb-2 text-sm text-muted">{dirty ? 'You have unsaved changes.' : `Last saved ${formatDate(saved.updatedAt)}.`}</p>
            <Button icon={Save} busy={saving} disabled={!dirty} onClick={save}>Save master resume</Button>
            {dirty && <Button variant="secondary" icon={Undo2} onClick={discard}>Discard changes</Button>}
            {saved.resume && <>
              <Button variant="secondary" icon={Download} busy={downloading} disabled={dirty} onClick={() => download('pdf')}>Download PDF</Button>
              <Button variant="secondary" icon={Download} busy={downloading} disabled={dirty} onClick={() => download('docx')}>Download DOCX</Button>
            </>}
            {saved.sourceFile && <button type="button" onClick={original} className="mt-2 truncate text-left text-sm font-semibold underline underline-offset-2" title={saved.sourceFile.name}>Original file: {saved.sourceFile.name}</button>}
          </div>
        </Card>
      </div>
      <Modal open={preview} onClose={() => setPreview(false)} title="Master resume preview" wide><ResumePreview resume={resume} template="classic" className="mx-auto max-w-3xl border border-line" /></Modal>
    </>
  );
}

export default function MasterResume() {
  useTitle('Master Resume');
  const state = useApi('/resume/master');
  return <Loaded state={state}>{(d) => <Page initial={d} />}</Loaded>;
}
