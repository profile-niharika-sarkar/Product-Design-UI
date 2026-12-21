/** An error that is safe to show to the caller. Anything else becomes a generic 500. */
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    Object.assign(this, { status, code, details });
  }
}
export const badRequest = (message, details) => new ApiError(400, 'invalid_request', message, details);
export const notFound = (what) => new ApiError(404, 'not_found', `${what} was not found.`);
