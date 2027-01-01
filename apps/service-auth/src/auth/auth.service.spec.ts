import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { AccessTokenPayload } from '@mini-erp/contracts';
import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env.validation.js';
import type { AuthRepository, UserWithPermissions } from './auth.repository.js';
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
