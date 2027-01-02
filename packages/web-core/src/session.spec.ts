import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeAccessToken, inSeconds } from '../test/tokens.js';

const cookieStore = new Map<string, { value: string }>();
vi.mock('next/headers', () => ({ cookies: () => Promise.resolve(cookieStore) }));

const { getSession, requireSession } = await import('./session.js');

describe('getSession', () => {
  beforeEach(() => {
    cookieStore.clear();
  });

  it('builds the session from the access token cookie', async () => {
    const exp = inSeconds(600);
    cookieStore.set('mini_erp_access', {
      value: fakeAccessToken({ exp, permissions: ['invoice.read'] }),
    });

    expect(await getSession()).toEqual({
      userId: 'u1',
      sessionId: 's1',
      role: 'ADMIN',
      permissions: ['invoice.read'],
      expiresAt: new Date(exp * 1000),
    });
  });

  it('is null without a cookie or with an expired token', async () => {
    expect(await getSession()).toBeNull();

    cookieStore.set('mini_erp_access', { value: fakeAccessToken({ exp: inSeconds(-1) }) });
    expect(await getSession()).toBeNull();
  });

  it('requireSession throws a 401 the error page can recognise', async () => {
    await expect(requireSession()).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' });
  });
});
