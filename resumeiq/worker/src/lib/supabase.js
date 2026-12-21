import { ApiError } from './errors.js';

const CLIENT_ERRORS = {
  '23514': [400, 'invalid_request', 'A value is outside the allowed range or length.'],
  '22P02': [400, 'invalid_request', 'A value has the wrong format.'],
  '22007': [400, 'invalid_request', 'A date is not valid.'],
  '22008': [400, 'invalid_request', 'A date is not valid.'],
  '23502': [400, 'invalid_request', 'A required value is missing.'],
  '23503': [400, 'invalid_request', 'A linked record does not exist.'],
  '23505': [409, 'conflict', 'That record already exists.'],
  P0002: [404, 'not_found', 'That record was not found.'],
};

/**
 * Supabase access on behalf of one user. Every call carries the user's own
 * token, so Row Level Security applies to the backend too. The API never holds
 * a service-role key.
 */
export class UserDb {
  constructor(env, token, userId) {
    this.url = env.SUPABASE_URL.replace(/\/$/, '');
    this.headers = { apikey: env.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${token}` };
    this.userId = userId;
  }

  async rest(method, path, { body, prefer } = {}) {
    const res = await fetch(`${this.url}/rest/v1/${path}`, {
      method,
      headers: { ...this.headers, 'Content-Type': 'application/json', ...(prefer && { Prefer: prefer }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const known = CLIENT_ERRORS[err.code];
      if (known) throw new ApiError(...known);
      if (res.status === 401) throw new ApiError(401, 'unauthorized', 'Your session has expired. Sign in again.');
      console.error(JSON.stringify({ at: 'database', status: res.status, code: err.code, method, table: path.split('?')[0] }));
      throw new ApiError(502, 'database_error', 'The database could not complete the request. Try again.');
    }
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  select(path) { return this.rest('GET', path); }
  async one(path) { return (await this.rest('GET', `${path}&limit=1`))[0] ?? null; }
  async insert(table, row, select = '*') {
    return (await this.rest('POST', `${table}?select=${select}`, { body: row, prefer: 'return=representation' }))[0];
  }
  /** Returns the updated row, or null if the filter matched nothing. */
  async update(table, filter, patch, select = '*') {
    return (await this.rest('PATCH', `${table}?${filter}&select=${select}`, { body: patch, prefer: 'return=representation' }))[0] ?? null;
  }
  async remove(table, id) {
    return (await this.rest('DELETE', `${table}?id=eq.${id}&select=id`, { prefer: 'return=representation' })).length > 0;
  }
  rpc(name, args = {}) { return this.rest('POST', `rpc/${name}`, { body: args }); }

  async storage(method, path, { body, headers } = {}) {
    const res = await fetch(`${this.url}/storage/v1/object/${path}`, {
      method, headers: { ...this.headers, ...headers }, body, signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      // Storage reports a missing object as HTTP 400 with statusCode 404 in the body.
      if (res.status === 404 || String(err.statusCode) === '404') throw new ApiError(404, 'not_found', 'That file was not found.');
      console.error(JSON.stringify({ at: 'storage', status: res.status, code: err.error, method }));
      throw new ApiError(502, 'storage_error', 'File storage could not complete the request. Try again.');
    }
    return res;
  }
  putFile(bucket, name, bytes, type) {
    return this.storage('POST', `${bucket}/${this.userId}/${name}`, { body: bytes, headers: { 'Content-Type': type, 'x-upsert': 'true' } });
  }
  getFile(bucket, name) { return this.storage('GET', `authenticated/${bucket}/${this.userId}/${name}`); }
  async listFiles(bucket) {
    const res = await this.storage('POST', `list/${bucket}`, {
      body: JSON.stringify({ prefix: `${this.userId}/`, limit: 1000 }), headers: { 'Content-Type': 'application/json' },
    });
    return (await res.json()).filter((f) => f.id);
  }
  async deleteFiles(bucket, names) {
    if (!names.length) return;
    await this.storage('DELETE', bucket, {
      body: JSON.stringify({ prefixes: names.map((n) => `${this.userId}/${n}`) }), headers: { 'Content-Type': 'application/json' },
    });
  }
}
