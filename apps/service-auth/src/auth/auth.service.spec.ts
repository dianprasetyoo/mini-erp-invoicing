import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { AccessTokenPayload } from '@mini-erp/contracts';
import bcrypt from 'bcryptjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env.validation.js';
import type { AuthRepository, SessionWithUser, UserWithPermissions } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { TokenService } from './token.service.js';

const jwt = new JwtService({ secret: 'test-secret-that-is-long-enough-123' });
const config = {
  get: (key: string) => ({ ACCESS_TOKEN_TTL_SEC: 900, REFRESH_TOKEN_TTL_SEC: 604800 })[key],
} as unknown as ConfigService<Env, true>;
const tokens = new TokenService(jwt, config);

const user = {
  id: 'user-1',
  email: 'staff@minierp.test',
  passwordHash: bcrypt.hashSync('Staff123!', 4),
  isActive: true,
  role: {
    code: 'STAFF',
    permissions: [
      { permission: { code: 'invoice.read' } },
      { permission: { code: 'invoice.write' } },
    ],
  },
} as unknown as UserWithPermissions;

const repository = {
  findUserByEmail: vi.fn(),
  createSession: vi.fn(),
  findSessionByTokenHash: vi.fn(),
  findSessionByPreviousHash: vi.fn(),
  rotateSession: vi.fn(),
  revokeSession: vi.fn(),
  revokeUserSessionByHash: vi.fn(),
  findUserById: vi.fn(),
};
const service = new AuthService(repository as unknown as AuthRepository, tokens);

beforeEach(() => {
  vi.resetAllMocks();
  repository.findUserByEmail.mockResolvedValue(user);
  repository.createSession.mockResolvedValue({ id: 'session-1' });
});

describe('AuthService.login', () => {
  it('issues an access token with the user, session and permissions', async () => {
    const result = await service.login({ email: 'staff@minierp.test', password: 'Staff123!' });
    const payload = await jwt.verifyAsync<AccessTokenPayload>(result.accessToken);

    expect(payload).toMatchObject({
      sub: 'user-1',
      sid: 'session-1',
      role: 'STAFF',
      permissions: ['invoice.read', 'invoice.write'],
    });
    expect(result.accessTokenExpiresInSec).toBe(900);
    expect(result.refreshTokenExpiresInSec).toBe(604800);
  });

  it('stores only the hash of the refresh token', async () => {
    const result = await service.login({ email: 'staff@minierp.test', password: 'Staff123!' });
    const saved = repository.createSession.mock.calls[0]?.[0] as { tokenHash: string };

    expect(saved.tokenHash).toBe(tokens.hash(result.refreshToken));
    expect(saved.tokenHash).not.toBe(result.refreshToken);
  });

  it('looks the email up in lowercase', async () => {
    await service.login({ email: '  Staff@MiniERP.test ', password: 'Staff123!' });

    expect(repository.findUserByEmail).toHaveBeenCalledWith('staff@minierp.test');
  });

  it('rejects a wrong password', async () => {
    await expect(service.login({ email: user.email, password: 'nope' })).rejects.toThrow(
      UnauthorizedException,
    );
    expect(repository.createSession).not.toHaveBeenCalled();
  });

  it('rejects an unknown email with the same error', async () => {
    repository.findUserByEmail.mockResolvedValue(null);

    await expect(service.login({ email: 'who@minierp.test', password: 'x' })).rejects.toThrow(
      'Email or password is incorrect',
    );
  });

  it('rejects an inactive user even with the right password', async () => {
    repository.findUserByEmail.mockResolvedValue({ ...user, isActive: false });

    await expect(service.login({ email: user.email, password: 'Staff123!' })).rejects.toThrow(
      UnauthorizedException,
    );
  });
});

const NOW = new Date('2027-01-05T10:00:00Z');
const seconds = (n: number) => new Date(NOW.getTime() + n * 1000);

// the session as it looks right after the last rotation: "current" is live, "old" was just replaced
const session = (changes: Partial<SessionWithUser> = {}): SessionWithUser =>
  ({
    id: 'session-1',
    userId: 'user-1',
    tokenHash: tokens.hash('current'),
    previousHash: tokens.hash('old'),
    expiresAt: seconds(3 * 24 * 60 * 60),
    lastUsedAt: seconds(-10),
    revokedAt: null,
    user,
    ...changes,
  }) as SessionWithUser;

const errorCode = (promise: Promise<unknown>) =>
  promise.then(
    () => 'resolved',
    (error: UnauthorizedException) => (error.getResponse() as { code: string }).code,
  );

describe('AuthService.refresh', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    repository.rotateSession.mockResolvedValue(true);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('rotates the current token into a new one', async () => {
    repository.findSessionByTokenHash.mockResolvedValue(session());

    const result = await service.refresh('current');

    expect(result.refreshToken).toBeDefined();
    expect(result.refreshToken).not.toBe('current');
    expect(repository.rotateSession).toHaveBeenCalledWith('session-1', tokens.hash('current'), {
      tokenHash: tokens.hash(result.refreshToken ?? ''),
      expiresAt: seconds(604800),
    });
  });

  it('puts the latest permissions in the new access token', async () => {
    const promoted = {
      ...user,
      role: { code: 'ADMIN', permissions: [{ permission: { code: 'invoice.status.settle' } }] },
    } as unknown as UserWithPermissions;
    repository.findSessionByTokenHash.mockResolvedValue(session({ user: promoted }));

    const { accessToken } = await service.refresh('current');

    await expect(jwt.verifyAsync<AccessTokenPayload>(accessToken)).resolves.toMatchObject({
      sid: 'session-1',
      role: 'ADMIN',
      permissions: ['invoice.status.settle'],
    });
  });

  it('gives only an access token when a parallel refresh rotated first', async () => {
    repository.findSessionByTokenHash.mockResolvedValue(session());
    repository.rotateSession.mockResolvedValue(false);

    const result = await service.refresh('current');

    expect(result.accessToken).toBeDefined();
    expect(result.refreshToken).toBeUndefined();
  });

  it('refuses a session that was signed out', async () => {
    repository.findSessionByTokenHash.mockResolvedValue(session({ revokedAt: seconds(-60) }));

    await expect(errorCode(service.refresh('current'))).resolves.toBe('SESSION_REVOKED');
    expect(repository.rotateSession).not.toHaveBeenCalled();
  });

  it('refuses a session that has expired', async () => {
    repository.findSessionByTokenHash.mockResolvedValue(session({ expiresAt: seconds(-1) }));

    await expect(errorCode(service.refresh('current'))).resolves.toBe('SESSION_REVOKED');
  });

  it('signs out a user who was deactivated', async () => {
    const inactive = { ...user, isActive: false } as UserWithPermissions;
    repository.findSessionByTokenHash.mockResolvedValue(session({ user: inactive }));

    await expect(errorCode(service.refresh('current'))).resolves.toBe('SESSION_REVOKED');
    expect(repository.revokeSession).toHaveBeenCalledWith('session-1');
  });

  describe('when the token was already rotated away', () => {
    beforeEach(() => {
      repository.findSessionByTokenHash.mockResolvedValue(null);
    });

    it('still gives an access token within 30 seconds, without rotating again', async () => {
      repository.findSessionByPreviousHash.mockResolvedValue(session({ lastUsedAt: seconds(-30) }));

      const result = await service.refresh('old');

      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeUndefined();
      expect(repository.rotateSession).not.toHaveBeenCalled();
      expect(repository.revokeSession).not.toHaveBeenCalled();
    });

    it('treats it as stolen after 30 seconds and signs the whole session out', async () => {
      repository.findSessionByPreviousHash.mockResolvedValue(session({ lastUsedAt: seconds(-31) }));

      await expect(errorCode(service.refresh('old'))).resolves.toBe('SESSION_REVOKED');
      expect(repository.revokeSession).toHaveBeenCalledWith('session-1');
    });

    it('gives nothing within the grace period if the session was signed out', async () => {
      repository.findSessionByPreviousHash.mockResolvedValue(
        session({ lastUsedAt: seconds(-5), revokedAt: seconds(-1) }),
      );

      await expect(errorCode(service.refresh('old'))).resolves.toBe('SESSION_REVOKED');
    });
  });

  it('rejects a token it has never seen', async () => {
    repository.findSessionByTokenHash.mockResolvedValue(null);
    repository.findSessionByPreviousHash.mockResolvedValue(null);

    await expect(errorCode(service.refresh('made-up'))).resolves.toBe('UNAUTHORIZED');
    expect(repository.revokeSession).not.toHaveBeenCalled();
  });
});

describe('AuthService.logout', () => {
  it("revokes only the caller's session for that token", async () => {
    await service.logout('user-1', 'current');

    expect(repository.revokeUserSessionByHash).toHaveBeenCalledWith(
      'user-1',
      tokens.hash('current'),
    );
  });
});

describe('AuthService.me', () => {
  it('returns the profile with permissions, without the password hash', async () => {
    repository.findUserById.mockResolvedValue({ ...user, fullName: 'Budi Santoso' });

    const profile = await service.me('user-1');

    expect(profile).toEqual({
      id: 'user-1',
      fullName: 'Budi Santoso',
      email: 'staff@minierp.test',
      role: 'STAFF',
      permissions: ['invoice.read', 'invoice.write'],
    });
  });

  it('refuses a deactivated account', async () => {
    repository.findUserById.mockResolvedValue({ ...user, isActive: false });

    await expect(service.me('user-1')).rejects.toThrow(UnauthorizedException);
  });
});
