import { AppError, errorLogSchema, InternalError, InvalidRequestError, NotFoundError, UnauthorizedError } from 'contract';

function describe(request: Request, error: AppError) {
  return errorLogSchema.parse({ method: request.method, path: new URL(request.url).pathname, error });
}

export function respondWithError(request: Request, error: unknown, code: string | number = 'UNKNOWN'): Response {
  const Fallback = code === 'NOT_FOUND' ? NotFoundError : code === 'PARSE' ? InvalidRequestError : InternalError;
  const failure = error instanceof AppError ? error : new Fallback({ cause: error });
  if (failure.loggable) {
    if (failure.status >= 500) console.error(describe(request, failure));
    else console.warn(describe(request, failure));
  }
  return Response.json({ error: failure.code }, { status: failure.status });
}

export async function logAuthFailure(request: Request, response: Response): Promise<void> {
  if (response.status < 400) return;
  const cause = { status: response.status, body: await response.clone().text() };
  const error = response.status === 401 ? new UnauthorizedError({ cause }) : new InternalError({ cause });
  if (error.loggable) console.error(describe(request, error));
}
