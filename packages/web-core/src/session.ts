import 'server-only';
import { ErrorCode, type UserProfile } from '@mini-erp/contracts';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { ApiError } from './api/api-error.js';
import { api } from './api/server-api.js';
import { readAuthCookies } from './auth-cookies.js';
import { decodeAccessToken } from './jwt.js';
import type { Session } from './permissions.js';

// cache(): a layout and a page asking in the same render share one answer
export const getSession = cache(async (): Promise<Session | null> => {
  const { accessToken } = readAuthCookies(await cookies());
  const token = accessToken ? decodeAccessToken(accessToken) : null;
  if (!token || token.exp * 1000 <= Date.now()) return null;
  return {
    userId: token.sub,
    sessionId: token.sid,
    role: token.role,
    permissions: token.permissions,
    expiresAt: new Date(token.exp * 1000),
  };
});

// proxy.ts has already sent signed-out visitors to /login, so this only fails in odd cases
// (e.g. the gateway was down during the refresh); each zone's error.tsx shows a sign-in link
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) {
    throw new ApiError({
      statusCode: 401,
      code: ErrorCode.UNAUTHORIZED,
      message: 'Your session has ended. Please sign in again.',
    });
  }
  return session;
}

// the token has no name or email, so the shell's top bar asks the gateway once per render
export const getCurrentUser = cache(() => api.get<UserProfile>('/auth/me'));
