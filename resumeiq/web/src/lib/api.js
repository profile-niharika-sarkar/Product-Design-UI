import { API_URL, supabase } from './supabase.js';

export class RequestError extends Error {
  constructor(message, code, status) { super(message); this.code = code; this.status = status; }
}

async function request(method, path, body) {
  const { data } = await supabase.auth.getSession();
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers: { Authorization: `Bearer ${data.session?.access_token ?? ''}`, ...(body && !isForm && { 'Content-Type': 'application/json' }) },
      body: body && !isForm ? JSON.stringify(body) : body,
    });
  } catch {
    throw new RequestError('ResumeIQ could not be reached. Check your connection and try again.', 'network', 0);
  }
  if (!res.ok) {
    const { error } = await res.json().catch(() => ({}));
    if (res.status === 401) await supabase.auth.signOut({ scope: 'local' });
    throw new RequestError(error?.message ?? 'Something went wrong. Try again.', error?.code ?? 'unknown', res.status);
  }
  return res;
}
const asJson = async (res) => (res.status === 204 ? null : res.json());

export const api = {
  get: (p) => request('GET', p).then(asJson),
  post: (p, b = {}) => request('POST', p, b).then(asJson),
  put: (p, b) => request('PUT', p, b).then(asJson),
  patch: (p, b) => request('PATCH', p, b).then(asJson),
  del: (p, b) => request('DELETE', p, b).then(asJson),
  /** Returns { blob, name } for a file response. */
  async file(method, path, body) {
    const res = await request(method, path, body);
    const name = res.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1];
    return { blob: await res.blob(), name };
  },
};

export function saveBlob(blob, name) {
  const href = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 10000);
}
/** Exports a saved document. format: 'pdf' | 'docx'; request: { source, resumeId, versionId, template, pageSize } */
export async function exportDocument(format, body) {
  const { blob, name } = await api.file('POST', `/resume/export/${format}`, { pageSize: localStorage.getItem('pageSize') ?? 'a4', ...body });
  saveBlob(blob, name ?? `resume.${format}`);
}
