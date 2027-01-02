import { describe, expect, it } from 'vitest';
import { fakeAccessToken, inSeconds } from '../test/tokens.js';
import { decodeAccessToken, expiresWithin } from './jwt.js';

describe('decodeAccessToken', () => {
  it('reads the claims', () => {
    const exp = inSeconds(900);

    expect(decodeAccessToken(fakeAccessToken({ exp, permissions: ['invoice.read'] }))).toEqual({
      sub: 'u1',
      sid: 's1',
      role: 'ADMIN',
      permissions: ['invoice.read'],
      exp,
    });
  });

  it.each(['', 'not-a-jwt', 'a.%%%.c', `a.${Buffer.from('{"exp":1}').toString('base64url')}.c`])(
    'returns null for %s',
    (token) => {
      expect(decodeAccessToken(token)).toBeNull();
    },
  );
});

describe('expiresWithin', () => {
  it('is true once the token is inside the window', () => {
    const token = decodeAccessToken(fakeAccessToken({ exp: inSeconds(20) }))!;

    expect(expiresWithin(token, 30)).toBe(true);
    expect(expiresWithin(token, 10)).toBe(false);
  });
});
