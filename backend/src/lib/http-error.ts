export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const unauthorized = (message = 'Please sign in again.', code = 'unauthorized') => new HttpError(401, code, message);
export const notFound = (what: string) => new HttpError(404, 'not_found', `${what} not found.`);
