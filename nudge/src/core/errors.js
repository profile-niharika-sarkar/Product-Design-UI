/* core/errors */

const STATUS = { VALIDATION: 422, FORBIDDEN: 403, UNAUTHENTICATED: 401, NOT_FOUND: 404, CONFLICT: 409, TOO_LARGE: 413, RATE_LIMITED: 429, NETWORK: 503 };
class NudgeError extends Error {
  constructor(code, message, details = {}) { super(message); this.name = 'NudgeError'; this.code = code; this.details = details; }
  get status() { return STATUS[this.code] || 500; }
  toJSON() { return { error: { code: this.code, message: this.message, details: this.details } }; }
}
export default {
  NudgeError, STATUS,
  validation: (msg, details) => new NudgeError('VALIDATION', msg, details),
  forbidden: (perm, what) => new NudgeError('FORBIDDEN', `Your role can't ${what || perm}.`, { perm }),
  unauthenticated: () => new NudgeError('UNAUTHENTICATED', 'Please sign in to continue.'),
  notFound: what => new NudgeError('NOT_FOUND', `${what} not found.`),
  conflict: (msg, details) => new NudgeError('CONFLICT', msg, details),
  fromJSON: (json, status) => json && json.error
    ? new NudgeError(json.error.code, json.error.message, json.error.details)
    : new NudgeError('NETWORK', `Request failed (${status}).`),
  isNudgeError: e => e instanceof NudgeError,
};
