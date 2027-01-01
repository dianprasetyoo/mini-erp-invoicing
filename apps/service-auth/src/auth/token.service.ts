import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { AccessTokenPayload } from '@mini-erp/contracts';
import type { Env } from '../config/env.validation.js';

@Injectable()
export class TokenService {
  readonly accessTtlSec: number;
  readonly refreshTtlSec: number;

  constructor(
    private readonly jwt: JwtService,
    config: ConfigService<Env, true>,
  ) {
    this.accessTtlSec = config.get('ACCESS_TOKEN_TTL_SEC', { infer: true });
    this.refreshTtlSec = config.get('REFRESH_TOKEN_TTL_SEC', { infer: true });
  }

  signAccessToken(payload: AccessTokenPayload): Promise<string> {
    return this.jwt.signAsync(payload, { expiresIn: this.accessTtlSec });
  }

  // the refresh token is a random string, not a JWT, so it means nothing without the database row
  createRefreshToken(): { token: string; hash: string } {
    const token = randomBytes(32).toString('base64url');
    return { token, hash: this.hash(token) };
  }

  hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  refreshExpiry(from = new Date()): Date {
    return new Date(from.getTime() + this.refreshTtlSec * 1000);
  }
}
