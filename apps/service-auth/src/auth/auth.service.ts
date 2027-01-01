import { Injectable, UnauthorizedException } from '@nestjs/common';
import { type AuthTokens, ErrorCode, type Permission } from '@mini-erp/contracts';
import bcrypt from 'bcryptjs';
import { AuthRepository, type UserWithPermissions } from './auth.repository.js';
import type { LoginDto } from './dto/login.dto.js';
import { TokenService } from './token.service.js';

// compared against when the email is unknown, so a wrong email takes as long as a wrong password
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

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
      accessToken: await this.tokens.signAccessToken({
        sub: user.id,
        sid: session.id,
        role: user.role.code,
        permissions: permissionsOf(user),
      }),
      accessTokenExpiresInSec: this.tokens.accessTtlSec,
      refreshToken: refresh.token,
      refreshTokenExpiresInSec: this.tokens.refreshTtlSec,
    };
  }
}

export function permissionsOf(user: UserWithPermissions): Permission[] {
  return user.role.permissions.map(({ permission }) => permission.code as Permission);
}
