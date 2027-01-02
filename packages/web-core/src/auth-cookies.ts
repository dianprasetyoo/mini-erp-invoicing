import type { RefreshedTokens } from '@mini-erp/contracts';
import { isProduction } from './config.js';

export const ACCESS_TOKEN_COOKIE = 'mini_erp_access';
export const REFRESH_TOKEN_COOKIE = 'mini_erp_refresh';

export interface AuthCookieOptions {
  httpOnly: boolean;
  sameSite: 'lax';
  secure: boolean;
  path: string;
  maxAge: number;
}

// matches both `await cookies()` in a server action and `response.cookies` in the proxy
export interface CookieWriter {
  set(name: string, value: string, options: AuthCookieOptions): unknown;
  delete(name: string): unknown;
}

export interface CookieReader {
  get(name: string): { value: string } | undefined;
}

function options(maxAge: number): AuthCookieOptions {
  // path / so every zone under the shell's origin gets them; browsers allow Secure on localhost
  return { httpOnly: true, sameSite: 'lax', secure: isProduction(), path: '/', maxAge };
}

// a refresh that lost a race comes back without a refresh token; the stored one stays
export function setAuthCookies(cookies: CookieWriter, tokens: RefreshedTokens): void {
  cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, options(tokens.accessTokenExpiresInSec));
  if (tokens.refreshToken && tokens.refreshTokenExpiresInSec) {
    cookies.set(
      REFRESH_TOKEN_COOKIE,
      tokens.refreshToken,
      options(tokens.refreshTokenExpiresInSec),
    );
  }
}

export function clearAuthCookies(cookies: CookieWriter): void {
  cookies.delete(ACCESS_TOKEN_COOKIE);
  cookies.delete(REFRESH_TOKEN_COOKIE);
}

export function readAuthCookies(cookies: CookieReader): {
  accessToken?: string;
  refreshToken?: string;
} {
  return {
    accessToken: cookies.get(ACCESS_TOKEN_COOKIE)?.value,
    refreshToken: cookies.get(REFRESH_TOKEN_COOKIE)?.value,
  };
}
