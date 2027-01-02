import { NextResponse } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ACCESS_TOKEN_COOKIE,
  clearAuthCookies,
  readAuthCookies,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from './auth-cookies.js';

const tokens = {
  accessToken: 'access',
  accessTokenExpiresInSec: 900,
  refreshToken: 'refresh',
  refreshTokenExpiresInSec: 604800,
};

describe('auth cookies', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('stores both tokens as httpOnly, SameSite=Lax cookies for the whole origin', () => {
    const response = NextResponse.next();

    setAuthCookies(response.cookies, tokens);

    expect(response.cookies.get(ACCESS_TOKEN_COOKIE)).toMatchObject({
      value: 'access',
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 900,
      secure: false,
    });
    expect(response.cookies.get(REFRESH_TOKEN_COOKIE)).toMatchObject({
      value: 'refresh',
      maxAge: 604800,
    });
  });

  it('marks them Secure in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const response = NextResponse.next();

    setAuthCookies(response.cookies, tokens);

    expect(response.cookies.get(ACCESS_TOKEN_COOKIE)?.secure).toBe(true);
  });

  it('keeps the stored refresh token when a refresh returns none', () => {
    const response = NextResponse.next();

    setAuthCookies(response.cookies, { accessToken: 'new', accessTokenExpiresInSec: 900 });

    expect(response.cookies.get(ACCESS_TOKEN_COOKIE)?.value).toBe('new');
    expect(response.cookies.get(REFRESH_TOKEN_COOKIE)).toBeUndefined();
  });

  it('clears both cookies', () => {
    const response = NextResponse.next();
    setAuthCookies(response.cookies, tokens);

    clearAuthCookies(response.cookies);

    expect(response.headers.getSetCookie().join('\n')).toContain(`${ACCESS_TOKEN_COOKIE}=;`);
    expect(response.headers.getSetCookie().join('\n')).toContain(`${REFRESH_TOKEN_COOKIE}=;`);
  });

  it('reads both tokens', () => {
    const store = new Map([
      [ACCESS_TOKEN_COOKIE, { value: 'a' }],
      [REFRESH_TOKEN_COOKIE, { value: 'r' }],
    ]);

    expect(readAuthCookies(store)).toEqual({ accessToken: 'a', refreshToken: 'r' });
  });
});
