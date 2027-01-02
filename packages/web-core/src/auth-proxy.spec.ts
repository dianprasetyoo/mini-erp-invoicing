import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeAccessToken, inSeconds } from '../test/tokens.js';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from './auth-cookies.js';
import { authProxy } from './auth-proxy.js';

function request(
  path: string,
  cookies: Record<string, string> = {},
  method = 'GET',
  headers: Record<string, string> = {},
) {
  const req = new NextRequest(`http://localhost:3002${path}`, { method, headers });
  for (const [name, value] of Object.entries(cookies)) req.cookies.set(name, value);
  return req;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const freshToken = () => fakeAccessToken({ exp: inSeconds(600) });
const expiredToken = () => fakeAccessToken({ exp: inSeconds(-60) });

describe('authProxy', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.stubEnv('GATEWAY_URL', 'http://gateway.test/api/v1');
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const isPassThrough = (response: Response) => response.headers.get('x-middleware-next') === '1';

  it('lets a valid session through without calling the gateway', async () => {
    const response = await authProxy(request('/invoices', { [ACCESS_TOKEN_COOKIE]: freshToken() }));

    expect(isPassThrough(response)).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('skips public paths', async () => {
    const response = await authProxy(request('/login'), { publicPaths: ['/login'] });

    expect(isPassThrough(response)).toBe(true);
  });

  it('sends a visitor without tokens to the login page, remembering where they were', async () => {
    const response = await authProxy(request('/invoices/abc?tab=items'));

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(
      'http://localhost:3002/login?next=%2Finvoices%2Fabc%3Ftab%3Ditems',
    );
  });

  it('redirects to the origin the browser used when the shell forwarded the request', async () => {
    const response = await authProxy(
      request('/invoices', {}, 'GET', {
        'x-forwarded-host': 'localhost:3000',
        'x-forwarded-proto': 'http',
      }),
    );

    expect(response.headers.get('location')).toBe('http://localhost:3000/login?next=%2Finvoices');
  });

  it('remembers the root of a zone with a basePath without a trailing slash', async () => {
    const req = new NextRequest('http://localhost:3001/customers', {
      nextConfig: { basePath: '/customers' },
    });
    const response = await authProxy(req);

    expect(response.headers.get('location')).toBe('http://localhost:3001/login?next=%2Fcustomers');
  });

  it('does not add ?next= for the dashboard itself', async () => {
    const response = await authProxy(request('/'));

    expect(response.headers.get('location')).toBe('http://localhost:3002/login');
  });

  it('refreshes an expired access token and hands the new one to this request too', async () => {
    const newAccess = freshToken();
    fetchMock.mockResolvedValue(
      json(200, {
        accessToken: newAccess,
        accessTokenExpiresInSec: 900,
        refreshToken: 'new-refresh',
        refreshTokenExpiresInSec: 604800,
      }),
    );

    const response = await authProxy(
      request('/invoices', {
        [ACCESS_TOKEN_COOKIE]: expiredToken(),
        [REFRESH_TOKEN_COOKIE]: 'old',
      }),
    );

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://gateway.test/api/v1/auth/refresh');
    expect(init.body).toBe('{"refreshToken":"old"}');
    expect(isPassThrough(response)).toBe(true);
    expect(response.cookies.get(ACCESS_TOKEN_COOKIE)?.value).toBe(newAccess);
    expect(response.cookies.get(REFRESH_TOKEN_COOKIE)?.value).toBe('new-refresh');
    // Next copies these request headers onto the request the page renders with
    expect(response.headers.get('x-middleware-request-cookie')).toContain(newAccess);
  });

  it('refreshes when there is only a refresh token left', async () => {
    fetchMock.mockResolvedValue(
      json(200, { accessToken: freshToken(), accessTokenExpiresInSec: 900 }),
    );

    const response = await authProxy(request('/invoices', { [REFRESH_TOKEN_COOKIE]: 'r' }));

    expect(isPassThrough(response)).toBe(true);
    expect(response.cookies.get(REFRESH_TOKEN_COOKIE)).toBeUndefined();
  });

  it('signs out when the refresh token is rejected', async () => {
    fetchMock.mockResolvedValue(
      json(401, { statusCode: 401, code: 'SESSION_REVOKED', message: 'Session revoked' }),
    );

    const response = await authProxy(
      request('/invoices', { [ACCESS_TOKEN_COOKIE]: expiredToken(), [REFRESH_TOKEN_COOKIE]: 'r' }),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3002/login?next=%2Finvoices');
    expect(response.headers.getSetCookie().join('\n')).toContain(`${REFRESH_TOKEN_COOKIE}=;`);
  });

  it('redirects a POST with 303 so the browser loads the login page with GET', async () => {
    const response = await authProxy(request('/invoices/new', {}, 'POST'));

    expect(response.status).toBe(303);
  });

  it('keeps the session when the gateway is down', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    const response = await authProxy(
      request('/invoices', { [ACCESS_TOKEN_COOKIE]: expiredToken(), [REFRESH_TOKEN_COOKIE]: 'r' }),
    );

    expect(isPassThrough(response)).toBe(true);
    expect(response.headers.getSetCookie()).toEqual([]);
  });
});
