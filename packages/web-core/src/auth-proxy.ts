import type { RefreshedTokens } from '@mini-erp/contracts';
import { type NextRequest, NextResponse } from 'next/server';
import { ApiError } from './api/api-error.js';
import { gatewayRequest } from './api/gateway-request.js';
import {
  ACCESS_TOKEN_COOKIE,
  clearAuthCookies,
  readAuthCookies,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from './auth-cookies.js';
import { decodeAccessToken, expiresWithin } from './jwt.js';
import { zonePaths } from './zones.js';

export interface AuthProxyOptions {
  // paths inside this zone that work without a session, e.g. ['/login'] in web-shell
  publicPaths?: string[];
}

// refresh a bit early so a token doesn't expire between this check and the gateway call
const REFRESH_EARLY_SEC = 30;

// call from each zone's proxy.ts: lets valid sessions through, silently refreshes an expired
// access token, and sends everyone else to the login page
export async function authProxy(
  request: NextRequest,
  { publicPaths = [] }: AuthProxyOptions = {},
): Promise<NextResponse> {
  const path = request.nextUrl.pathname;
  if (publicPaths.some((publicPath) => path === publicPath || path.startsWith(`${publicPath}/`))) {
    return NextResponse.next();
  }

  const { accessToken, refreshToken } = readAuthCookies(request.cookies);
  const decoded = accessToken ? decodeAccessToken(accessToken) : null;
  if (decoded && !expiresWithin(decoded, REFRESH_EARLY_SEC)) return NextResponse.next();
  if (!refreshToken) return redirectToLogin(request);

  let tokens: RefreshedTokens;
  try {
    tokens = await gatewayRequest<RefreshedTokens>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      cache: 'no-store',
    });
  } catch (error) {
    // the gateway being down is no reason to sign someone out; the page will show the error
    if (error instanceof ApiError && error.status >= 500) return NextResponse.next();
    return redirectToLogin(request);
  }

  // the server components of this same request read the request cookies, not the response
  request.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken);
  if (tokens.refreshToken) request.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken);
  const response = NextResponse.next({ request: { headers: request.headers } });
  setAuthCookies(response.cookies, tokens);
  return response;
}

function redirectToLogin(request: NextRequest): NextResponse {
  const { basePath, pathname, search } = request.nextUrl;
  // a zone's own root is "/" after its basePath; send people back to /customers, not /customers/
  const next = `${basePath}${basePath && pathname === '/' ? '' : pathname}${search}`;
  const login = new URL(zonePaths.login, publicOrigin(request));
  if (next !== zonePaths.dashboard) login.searchParams.set('next', next);

  // 303 turns a POST (server action) into a GET of the login page
  const response = NextResponse.redirect(login, request.method === 'GET' ? 307 : 303);
  clearAuthCookies(response.cookies);
  return response;
}

// behind the shell's rewrites a zone sees its own host (localhost:3002); the origin the browser
// uses comes in the x-forwarded-* headers the shell adds
function publicOrigin(request: NextRequest): string {
  const host = request.headers.get('x-forwarded-host');
  if (!host) return request.nextUrl.origin;
  const proto =
    request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '');
  return `${proto}://${host}`;
}
