import { ErrorCode } from '@mini-erp/contracts';
import { ApiError, isErrorPayload } from '../api/api-error.js';

// for useQuery: calls a route handler of the same zone, the httpOnly cookie goes along by itself
export async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal, headers: { accept: 'application/json' } });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError({
      statusCode: 503,
      code: ErrorCode.SERVICE_UNAVAILABLE,
      message: 'The server could not be reached. Please try again.',
    });
  }

  // an expired session makes the zone's proxy redirect to /login; reloading lets it do that for the page
  if (response.redirected || response.status === 401) {
    window.location.reload();
    throw new ApiError({
      statusCode: 401,
      code: ErrorCode.UNAUTHORIZED,
      message: 'Your session has ended. Please sign in again.',
    });
  }

  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    throw new ApiError(
      isErrorPayload(body)
        ? body
        : {
            statusCode: response.status,
            code: ErrorCode.INTERNAL_ERROR,
            message: 'Something went wrong. Please try again.',
          },
    );
  }
  return body as T;
}
