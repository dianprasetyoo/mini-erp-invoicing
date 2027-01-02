import { ErrorCode } from '@mini-erp/contracts';
import { gatewayUrl } from '../config.js';
import { ApiError, isErrorPayload } from './api-error.js';
import { type QueryValue, toQueryString } from './query-string.js';

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface RequestOptions {
  query?: Record<string, QueryValue>;
  body?: unknown;
  // Next.js data cache settings, e.g. { tags: ['invoice-counts'], revalidate: 60 }
  next?: { tags?: string[]; revalidate?: number | false };
  cache?: RequestCache;
}

export interface GatewayRequestOptions extends RequestOptions {
  method?: HttpMethod;
  accessToken?: string;
}

const TIMEOUT_MS = 10_000;

export async function gatewayRequest<T>(
  path: string,
  { method = 'GET', query, body, accessToken, next, cache }: GatewayRequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { accept: 'application/json' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (accessToken) headers.authorization = `Bearer ${accessToken}`;

  // outside the try: a missing GATEWAY_URL is a config mistake, not a network error
  const url = `${gatewayUrl()}${path}${toQueryString(query)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next,
      cache,
    });
  } catch {
    throw new ApiError({
      statusCode: 503,
      code: ErrorCode.SERVICE_UNAVAILABLE,
      message: 'The server could not be reached. Please try again.',
    });
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const data: unknown = text ? safeJson(text) : undefined;

  if (!response.ok) {
    throw new ApiError(
      isErrorPayload(data)
        ? data
        : {
            statusCode: response.status,
            code: ErrorCode.INTERNAL_ERROR,
            message: 'Something went wrong. Please try again.',
          },
    );
  }
  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
