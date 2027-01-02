import 'server-only';
import { cookies } from 'next/headers';
import { readAuthCookies } from '../auth-cookies.js';
import { gatewayRequest, type HttpMethod, type RequestOptions } from './gateway-request.js';

// for server components and server actions: sends the access token from the httpOnly cookie,
// so tokens never reach client code
async function send<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T> {
  const { accessToken } = readAuthCookies(await cookies());
  return gatewayRequest<T>(path, { ...options, method, accessToken });
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => send<T>('GET', path, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    send<T>('POST', path, { ...options, body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    send<T>('PATCH', path, { ...options, body }),
  delete: <T>(path: string, options?: RequestOptions) => send<T>('DELETE', path, options),
};
