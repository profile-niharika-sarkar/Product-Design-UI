// Typed domain errors. The HTTP layer maps `status`; the bot and UI show `message`.
export class DomainError extends Error {
  constructor(code, message, status = 400, extra = {}) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.status = status;
    Object.assign(this, extra);
  }
}

export const invalid = (message, extra) => new DomainError('invalid', message, 400, extra);
export const forbidden = (message = 'You do not have permission to do that.') => new DomainError('forbidden', message, 403);
export const notFound = (message = 'Not found.') => new DomainError('not_found', message, 404);
export const conflict = (message, extra) => new DomainError('conflict', message, 409, extra);
export const unauthenticated = (message = 'Please sign in.') => new DomainError('unauthenticated', message, 401);
