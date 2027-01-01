import { Injectable, UnauthorizedException } from '@nestjs/common';
import {
  type AuthTokens,
  ErrorCode,
  type Permission,
  type RefreshedTokens,
  type UserProfile,
} from '@mini-erp/contracts';
import bcrypt from 'bcryptjs';
import {
  AuthRepository,
  type SessionWithUser,
  type UserWithPermissions,
} from './auth.repository.js';
import type { LoginDto } from './dto/login.dto.js';
import { TokenService } from './token.service.js';

// compared against when the email is unknown, so a wrong email takes as long as a wrong password
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

// two tabs refreshing at the same moment both send the same token, the slower one lands here
const REUSE_GRACE_MS = 30_000;

@Injectable()
export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly tokens: TokenService,
  ) {}

  async login({ email, password }: LoginDto): Promise<AuthTokens> {
    const user = await this.repository.findUserByEmail(email.trim().toLowerCase());
    const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

    if (!user || !passwordMatches || !user.isActive) {
      throw new UnauthorizedException({
        code: ErrorCode.INVALID_CREDENTIALS,
        message: 'Email or password is incorrect',
      });
    }

    const refresh = this.tokens.createRefreshToken();
    const session = await this.repository.createSession({
      userId: user.id,
      tokenHash: refresh.hash,
      expiresAt: this.tokens.refreshExpiry(),
    });

    return {
      ...(await this.accessTokenFor(user, session.id)),
      refreshToken: refresh.token,
      refreshTokenExpiresInSec: this.tokens.refreshTtlSec,
    };
  }

  async refresh(refreshToken: string): Promise<RefreshedTokens> {
    const hash = this.tokens.hash(refreshToken);
    const session = await this.repository.findSessionByTokenHash(hash);

    if (session) {
      await this.ensureUsable(session);
      const next = this.tokens.createRefreshToken();
      const rotated = await this.repository.rotateSession(session.id, hash, {
        tokenHash: next.hash,
        expiresAt: this.tokens.refreshExpiry(),
      });

      // a parallel request rotated it first, it already handed out the new refresh token
      if (!rotated) return this.accessTokenFor(session.user, session.id);

      return {
        ...(await this.accessTokenFor(session.user, session.id)),
        refreshToken: next.token,
        refreshTokenExpiresInSec: this.tokens.refreshTtlSec,
      };
    }

    const rotatedAway = await this.repository.findSessionByPreviousHash(hash);
    if (!rotatedAway) {
      throw new UnauthorizedException({
        code: ErrorCode.UNAUTHORIZED,
        message: 'Invalid refresh token',
      });
    }

    const rotatedAt = rotatedAway.lastUsedAt?.getTime() ?? 0;
    if (!rotatedAway.revokedAt && Date.now() - rotatedAt <= REUSE_GRACE_MS) {
      await this.ensureUsable(rotatedAway);
      return this.accessTokenFor(rotatedAway.user, rotatedAway.id);
    }

    // an old token came back after it was replaced, so someone else has a copy of it
    await this.repository.revokeSession(rotatedAway.id);
    throw sessionRevoked('This session was signed out because an old refresh token was reused');
  }

  // only the caller's own session, the refresh token alone isn't enough to sign someone else out
  async logout(userId: string, refreshToken: string): Promise<void> {
    await this.repository.revokeUserSessionByHash(userId, this.tokens.hash(refreshToken));
  }

  async me(userId: string): Promise<UserProfile> {
    const user = await this.repository.findUserById(userId);

    if (!user?.isActive) {
      throw new UnauthorizedException({
        code: ErrorCode.UNAUTHORIZED,
        message: 'This account no longer exists or has been deactivated',
      });
    }

    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role.code,
      permissions: permissionsOf(user),
    };
  }

  private async ensureUsable(session: SessionWithUser): Promise<void> {
    if (session.revokedAt) throw sessionRevoked('This session has been signed out');
    if (session.expiresAt.getTime() <= Date.now()) throw sessionRevoked('This session has expired');

    if (!session.user.isActive) {
      await this.repository.revokeSession(session.id);
      throw sessionRevoked('This account has been deactivated');
    }
  }

  // permissions are read fresh every time, so role changes reach the user on the next refresh
  private async accessTokenFor(
    user: UserWithPermissions,
    sessionId: string,
  ): Promise<Pick<AuthTokens, 'accessToken' | 'accessTokenExpiresInSec'>> {
    return {
      accessToken: await this.tokens.signAccessToken({
        sub: user.id,
        sid: sessionId,
        role: user.role.code,
        permissions: permissionsOf(user),
      }),
      accessTokenExpiresInSec: this.tokens.accessTtlSec,
    };
  }
}

function sessionRevoked(message: string): UnauthorizedException {
  return new UnauthorizedException({ code: ErrorCode.SESSION_REVOKED, message });
}

export function permissionsOf(user: UserWithPermissions): Permission[] {
  return user.role.permissions.map(({ permission }) => permission.code as Permission);
}
